import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BackupSnapshot,
  Contact,
  DuplicateStrategy,
  ImportReport,
  NavSection,
  PhoneEntry,
  SortOption,
  ToastMessage,
  ViewMode,
} from './types';
import {
  createBackupFile,
  loadAppState,
  loadTheme,
  mergeContactsFromBackup,
  saveContacts,
  saveDepartments,
  saveOrganizations,
  saveTheme,
} from './utils/storage';
import {
  createId,
  normalizePersian,
  normalizePhoneDigits,
  toPersianDigits,
} from './utils/persian';
import { applyExcelImport, exportContactsToExcel } from './utils/excel';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ContactListView } from './components/ContactListView';
import { ContactDetailPanel } from './components/ContactDetailPanel';
import { ContactFormModal } from './components/ContactFormModal';
import { DepartmentsView } from './components/DepartmentsView';
import { PdfInitialFilters, PdfReportView } from './components/PdfReportView';
import { ExcelHubView } from './components/ExcelHubView';
import { BackupRestoreView } from './components/BackupRestoreView';
import { ToastContainer } from './components/ToastContainer';

export default function App() {
  const [initialLoaded] = useState(() => loadAppState());
  const [contacts, setContacts] = useState<Contact[]>(initialLoaded.contacts);
  const [customOrganizations, setCustomOrganizations] = useState<string[]>(
    initialLoaded.customOrganizations
  );
  const [customDepartments, setCustomDepartments] = useState<string[]>(
    initialLoaded.customDepartments
  );
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(
    initialLoaded.lastBackupAt
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());

  // Navigation & filter UI states
  const [activeSection, setActiveSection] = useState<NavSection>('contacts');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrganization, setSelectedOrganization] = useState<string>('all');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('name');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Pre-filled filters when jumping from a list/org/dept into PDF Report Builder
  const [pdfInitialFilters, setPdfInitialFilters] = useState<PdfInitialFilters | null>(
    null
  );

  // Inspector & modal states
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (title: string, variant: ToastMessage['variant'] = 'success') => {
      const id = createId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, title, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist contacts, organizations & departments
  useEffect(() => {
    saveContacts(contacts);
  }, [contacts]);

  useEffect(() => {
    saveOrganizations(customOrganizations);
  }, [customOrganizations]);

  useEffect(() => {
    saveDepartments(customDepartments);
  }, [customDepartments]);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Merged lists of all organizations and departments
  const allOrganizations = useMemo(() => {
    const set = new Set<string>();
    for (const o of customOrganizations) {
      if (o.trim()) set.add(o.trim());
    }
    for (const c of contacts) {
      if (c.organization?.trim()) set.add(c.organization.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fa'));
  }, [contacts, customOrganizations]);

  const allDepartments = useMemo(() => {
    const set = new Set<string>();
    for (const d of customDepartments) {
      if (d.trim()) set.add(d.trim());
    }
    for (const c of contacts) {
      if (c.department.trim()) set.add(c.department.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fa'));
  }, [contacts, customDepartments]);

  const counts = useMemo(() => {
    let active = 0;
    let starred = 0;
    let archived = 0;
    let withExtension = 0;

    for (const c of contacts) {
      if (c.isArchived) {
        archived++;
      } else {
        active++;
        if (c.isStarred) starred++;
        if (c.extension.trim()) withExtension++;
      }
    }

    return {
      active,
      starred,
      archived,
      withExtension,
      organizations: allOrganizations.length,
      departments: allDepartments.length,
    };
  }, [contacts, allOrganizations, allDepartments]);

  const hasSampleData = useMemo(() => contacts.some((c) => c.isSample), [contacts]);

  // Filtered & sorted contacts for Contacts / Starred / Archive views
  const visibleContacts = useMemo(() => {
    const normQuery = normalizePersian(searchQuery);
    const digitQuery = normalizePhoneDigits(searchQuery);

    const filtered = contacts.filter((c) => {
      if (activeSection === 'archive') {
        if (!c.isArchived) return false;
      } else if (activeSection === 'starred') {
        if (c.isArchived || !c.isStarred) return false;
      } else {
        if (c.isArchived) return false;
      }

      if (selectedOrganization !== 'all' && c.organization !== selectedOrganization) {
        return false;
      }

      if (selectedDepartment !== 'all' && c.department !== selectedDepartment) {
        return false;
      }

      if (!normQuery) return true;

      if (normalizePersian(c.fullName).includes(normQuery)) return true;
      if (normalizePersian(c.organization).includes(normQuery)) return true;
      if (normalizePersian(c.department).includes(normQuery)) return true;
      if (normalizePersian(c.jobTitle).includes(normQuery)) return true;
      if (c.extension && normalizePersian(c.extension).includes(normQuery)) return true;
      if (
        digitQuery.length >= 2 &&
        c.phones.some((p) => normalizePhoneDigits(p.number).includes(digitQuery))
      ) {
        return true;
      }
      if (c.phones.some((p) => normalizePersian(p.number).includes(normQuery))) {
        return true;
      }
      if (c.notes.some((n) => normalizePersian(n.content).includes(normQuery))) {
        return true;
      }

      return false;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'organization') {
        const orgCmp = (a.organization || 'zzz').localeCompare(
          b.organization || 'zzz',
          'fa'
        );
        if (orgCmp !== 0) return orgCmp;
        const deptCmp = (a.department || '').localeCompare(b.department || '', 'fa');
        return deptCmp !== 0 ? deptCmp : a.fullName.localeCompare(b.fullName, 'fa');
      }
      if (sortBy === 'department') {
        const cmp = (a.department || '').localeCompare(b.department || '', 'fa');
        return cmp !== 0 ? cmp : a.fullName.localeCompare(b.fullName, 'fa');
      }
      if (sortBy === 'extension') {
        const extA = a.extension ? Number(a.extension) : Number.MAX_SAFE_INTEGER;
        const extB = b.extension ? Number(b.extension) : Number.MAX_SAFE_INTEGER;
        if (!Number.isNaN(extA) && !Number.isNaN(extB) && extA !== extB) {
          return extA - extB;
        }
        return (a.extension || 'zzz').localeCompare(b.extension || 'zzz');
      }
      if (sortBy === 'newest') {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
      return a.fullName.localeCompare(b.fullName, 'fa');
    });
  }, [
    contacts,
    activeSection,
    selectedOrganization,
    selectedDepartment,
    searchQuery,
    sortBy,
  ]);

  const selectedContact = useMemo(
    () => contacts.find((c) => c.id === selectedContactId) || null,
    [contacts, selectedContactId]
  );

  // Handlers
  const handleCopyText = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        notify(`«${label}» در حافظه کپی شد.`, 'info');
      } catch {
        notify('امکان کپی خودکار در این مرورگر وجود نداشت.', 'warning');
      }
    },
    [notify]
  );

  const handleSaveContact = (data: {
    id?: string;
    fullName: string;
    organization: string;
    department: string;
    jobTitle: string;
    extension: string;
    phones: PhoneEntry[];
    initialNote?: string;
    isStarred: boolean;
  }) => {
    const nowIso = new Date().toISOString();

    if (data.organization && !customOrganizations.includes(data.organization)) {
      setCustomOrganizations((prev) => [...prev, data.organization]);
    }
    if (data.department && !customDepartments.includes(data.department)) {
      setCustomDepartments((prev) => [...prev, data.department]);
    }

    if (data.id) {
      setContacts((prev) =>
        prev.map((c) =>
          c.id === data.id
            ? {
                ...c,
                fullName: data.fullName,
                organization: data.organization,
                department: data.department,
                jobTitle: data.jobTitle,
                extension: data.extension,
                phones: data.phones,
                isStarred: data.isStarred,
                updatedAt: nowIso,
                isSample: false,
              }
            : c
        )
      );
      notify(`اطلاعات «${data.fullName}» به‌روزرسانی شد.`);
    } else {
      const newContact: Contact = {
        id: createId('ct'),
        fullName: data.fullName,
        organization: data.organization,
        department: data.department,
        jobTitle: data.jobTitle,
        extension: data.extension,
        phones: data.phones,
        notes: data.initialNote
          ? [{ id: createId('nt'), content: data.initialNote, createdAt: nowIso }]
          : [],
        isStarred: data.isStarred,
        isArchived: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setContacts((prev) => [newContact, ...prev]);
      setSelectedContactId(newContact.id);
      if (
        activeSection === 'archive' ||
        activeSection === 'pdf' ||
        activeSection === 'excel' ||
        activeSection === 'backup'
      ) {
        setActiveSection('contacts');
      }
      notify(`مخاطب «${data.fullName}» با موفقیت ثبت شد.`);
    }
  };

  const handleToggleStar = (id: string) => {
    setContacts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isStarred: !c.isStarred } : c))
    );
  };

  const handleToggleArchive = (id: string) => {
    const target = contacts.find((c) => c.id === id);
    if (!target) return;
    const nextArchived = !target.isArchived;
    const nowIso = new Date().toISOString();

    setContacts((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              isArchived: nextArchived,
              archivedAt: nextArchived ? nowIso : undefined,
              updatedAt: nowIso,
            }
          : c
      )
    );
    notify(
      nextArchived
        ? `«${target.fullName}» به بایگانی منتقل شد.`
        : `«${target.fullName}» از بایگانی بازگردانی شد.`,
      nextArchived ? 'warning' : 'success'
    );
  };

  const handleDeletePermanent = (id: string) => {
    const target = contacts.find((c) => c.id === id);
    setContacts((prev) => prev.filter((c) => c.id !== id));
    if (selectedContactId === id) setSelectedContactId(null);
    if (target) {
      notify(`«${target.fullName}» به‌طور دائم حذف شد.`, 'info');
    }
  };

  const handleAddNote = (contactId: string, content: string) => {
    const nowIso = new Date().toISOString();
    setContacts((prev) =>
      prev.map((c) =>
        c.id === contactId
          ? {
              ...c,
              notes: [{ id: createId('nt'), content, createdAt: nowIso }, ...c.notes],
              updatedAt: nowIso,
            }
          : c
      )
    );
    notify('یادداشت جدید ثبت شد.');
  };

  const handleUpdateNote = (contactId: string, noteId: string, content: string) => {
    const nowIso = new Date().toISOString();
    setContacts((prev) =>
      prev.map((c) =>
        c.id === contactId
          ? {
              ...c,
              notes: c.notes.map((n) =>
                n.id === noteId ? { ...n, content, updatedAt: nowIso } : n
              ),
              updatedAt: nowIso,
            }
          : c
      )
    );
    notify('یادداشت ویرایش شد.');
  };

  const handleDeleteNote = (contactId: string, noteId: string) => {
    const nowIso = new Date().toISOString();
    setContacts((prev) =>
      prev.map((c) =>
        c.id === contactId
          ? {
              ...c,
              notes: c.notes.filter((n) => n.id !== noteId),
              updatedAt: nowIso,
            }
          : c
      )
    );
    notify('یادداشت حذف شد.', 'info');
  };

  // Organization management
  const handleAddOrganization = (name: string) => {
    if (allOrganizations.some((o) => normalizePersian(o) === normalizePersian(name))) {
      notify('سازمانی با این نام از قبل وجود دارد.', 'warning');
      return;
    }
    setCustomOrganizations((prev) => [...prev, name]);
    notify(`سازمان «${name}» ایجاد شد.`);
  };

  const handleRenameOrganization = (oldName: string, newName: string) => {
    setCustomOrganizations((prev) => {
      const updated = prev.map((o) => (o === oldName ? newName : o));
      return Array.from(new Set(updated));
    });
    setContacts((prev) =>
      prev.map((c) =>
        c.organization === oldName
          ? { ...c, organization: newName, updatedAt: new Date().toISOString() }
          : c
      )
    );
    if (selectedOrganization === oldName) {
      setSelectedOrganization(newName);
    }
    notify(`نام سازمان از «${oldName}» به «${newName}» تغییر یافت.`);
  };

  const handleDeleteOrganization = (name: string) => {
    setCustomOrganizations((prev) => prev.filter((o) => o !== name));
    setContacts((prev) =>
      prev.map((c) =>
        c.organization === name
          ? { ...c, organization: '', updatedAt: new Date().toISOString() }
          : c
      )
    );
    if (selectedOrganization === name) {
      setSelectedOrganization('all');
    }
    notify(`سازمان «${name}» حذف شد.`, 'info');
  };

  // Department management
  const handleAddDepartment = (name: string) => {
    if (allDepartments.some((d) => normalizePersian(d) === normalizePersian(name))) {
      notify('واحد سازمانی با این نام از قبل وجود دارد.', 'warning');
      return;
    }
    setCustomDepartments((prev) => [...prev, name]);
    notify(`واحد «${name}» ایجاد شد.`);
  };

  const handleRenameDepartment = (oldName: string, newName: string) => {
    setCustomDepartments((prev) => {
      const updated = prev.map((d) => (d === oldName ? newName : d));
      return Array.from(new Set(updated));
    });
    setContacts((prev) =>
      prev.map((c) =>
        c.department === oldName
          ? { ...c, department: newName, updatedAt: new Date().toISOString() }
          : c
      )
    );
    if (selectedDepartment === oldName) {
      setSelectedDepartment(newName);
    }
    notify(`نام واحد از «${oldName}» به «${newName}» تغییر یافت.`);
  };

  const handleDeleteDepartment = (name: string) => {
    setCustomDepartments((prev) => prev.filter((d) => d !== name));
    setContacts((prev) =>
      prev.map((c) =>
        c.department === name
          ? { ...c, department: 'عمومی', updatedAt: new Date().toISOString() }
          : c
      )
    );
    if (selectedDepartment === name) {
      setSelectedDepartment('all');
    }
    notify(`واحد «${name}» حذف و مخاطبین آن به «عمومی» منتقل شدند.`, 'info');
  };

  // Excel import / quick export
  const handleCommitExcelImport = (
    incoming: Contact[],
    strategy: DuplicateStrategy,
    invalidRowCount: number
  ): ImportReport => {
    const { contacts: nextContacts, report } = applyExcelImport(
      contacts,
      incoming,
      strategy,
      invalidRowCount
    );
    setContacts(nextContacts);

    const newOrgs = new Set(customOrganizations);
    const newDepts = new Set(customDepartments);
    for (const c of incoming) {
      if (c.organization?.trim()) newOrgs.add(c.organization.trim());
      if (c.department && c.department !== 'عمومی') newDepts.add(c.department);
    }
    setCustomOrganizations(Array.from(newOrgs));
    setCustomDepartments(Array.from(newDepts));

    notify(
      `${toPersianDigits(report.added)} مخاطب جدید از اکسل وارد شد.`,
      'success'
    );
    return report;
  };

  const handleQuickExport = () => {
    if (visibleContacts.length === 0) return;
    exportContactsToExcel(visibleContacts, {
      includeJobTitle: true,
      includeExtension: true,
      includeNotes: true,
      includeStatus: activeSection === 'archive',
      fileNamePrefix:
        activeSection === 'archive' ? 'telefon-nama-archive' : 'telefon-nama-list',
    });
    notify(
      `فایل اکسل شامل ${toPersianDigits(visibleContacts.length)} مخاطب دانلود شد.`
    );
  };

  const handleOpenPdfForCurrentList = () => {
    setPdfInitialFilters({
      organization: selectedOrganization,
      department: selectedDepartment,
      scope:
        activeSection === 'archive'
          ? 'archived'
          : activeSection === 'starred'
          ? 'starred'
          : 'active',
      searchQuery,
    });
    setActiveSection('pdf');
  };

  // Backup / Restore / Cleanup
  const handleDownloadBackup = () => {
    const ts = createBackupFile(contacts, allOrganizations, allDepartments);
    setLastBackupAt(ts);
    notify('فایل پشتیبان کامل (JSON) با موفقیت دانلود شد.');
  };

  const handleRestoreBackup = (snapshot: BackupSnapshot, mode: 'merge' | 'replace') => {
    if (mode === 'replace') {
      setContacts(snapshot.contacts);
      const orgs = new Set(snapshot.customOrganizations || []);
      const depts = new Set(snapshot.customDepartments);
      snapshot.contacts.forEach((c) => {
        if (c.organization) orgs.add(c.organization);
        if (c.department) depts.add(c.department);
      });
      setCustomOrganizations(Array.from(orgs));
      setCustomDepartments(Array.from(depts));
      setSelectedContactId(null);
      notify(
        `بازیابی کامل انجام شد (${toPersianDigits(snapshot.contacts.length)} مخاطب).`
      );
    } else {
      const { merged, addedCount, updatedCount } = mergeContactsFromBackup(
        contacts,
        snapshot.contacts
      );
      setContacts(merged);
      const orgs = new Set([
        ...customOrganizations,
        ...(snapshot.customOrganizations || []),
      ]);
      const depts = new Set([...customDepartments, ...snapshot.customDepartments]);
      snapshot.contacts.forEach((c) => {
        if (c.organization) orgs.add(c.organization);
        if (c.department) depts.add(c.department);
      });
      setCustomOrganizations(Array.from(orgs));
      setCustomDepartments(Array.from(depts));
      notify(
        `ادغام هوشمند انجام شد: ${toPersianDigits(addedCount)} جدید، ${toPersianDigits(
          updatedCount
        )} تکمیل‌شده.`
      );
    }
  };

  const handleClearSampleData = () => {
    const remaining = contacts.filter((c) => !c.isSample);
    setContacts(remaining);
    if (remaining.length === 0) {
      setCustomOrganizations([]);
      setCustomDepartments([]);
    }
    setSelectedContactId(null);
    setSelectedOrganization('all');
    setSelectedDepartment('all');
    notify('داده‌های نمونه اولیه با موفقیت پاکسازی شدند.', 'info');
  };

  const handleResetAllData = () => {
    setContacts([]);
    setCustomOrganizations([]);
    setCustomDepartments([]);
    setSelectedContactId(null);
    setSelectedOrganization('all');
    setSelectedDepartment('all');
    notify('تمام اطلاعات دفترچه تلفن پاکسازی شد.', 'warning');
  };

  const handleSelectSection = (section: NavSection) => {
    setActiveSection(section);
    if (section !== 'contacts') {
      setSelectedOrganization('all');
      setSelectedDepartment('all');
    }
    if (section === 'pdf') {
      setPdfInitialFilters(null);
    }
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (
      val.trim() &&
      (activeSection === 'excel' || activeSection === 'backup' || activeSection === 'pdf')
    ) {
      setActiveSection('contacts');
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Right-Side Workspace Sidebar */}
      <Sidebar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        counts={{
          active: counts.active,
          starred: counts.starred,
          departments: counts.organizations + counts.departments,
          archived: counts.archived,
        }}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <TopBar
          activeSection={activeSection}
          selectedOrganizationFilter={selectedOrganization}
          selectedDepartmentFilter={selectedDepartment}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          onOpenNewContact={() => {
            setEditingContact(null);
            setIsFormOpen(true);
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {(activeSection === 'contacts' ||
            activeSection === 'starred' ||
            activeSection === 'archive') && (
            <ContactListView
              section={activeSection}
              contacts={visibleContacts}
              totalStats={{
                activeCount: counts.active,
                organizationsCount: counts.organizations,
                departmentsCount: counts.departments,
                withExtensionCount: counts.withExtension,
                archivedCount: counts.archived,
              }}
              organizations={allOrganizations}
              selectedOrganization={selectedOrganization}
              onSelectOrganization={setSelectedOrganization}
              departments={allDepartments}
              selectedDepartment={selectedDepartment}
              onSelectDepartment={setSelectedDepartment}
              sortBy={sortBy}
              onSortChange={setSortBy}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery('')}
              selectedContactId={selectedContactId}
              onSelectContact={(c) => setSelectedContactId(c.id)}
              onEditContact={(c) => {
                setEditingContact(c);
                setIsFormOpen(true);
              }}
              onToggleStar={handleToggleStar}
              onToggleArchive={handleToggleArchive}
              onCopyText={handleCopyText}
              onQuickExport={handleQuickExport}
              onOpenPdfReport={handleOpenPdfForCurrentList}
              onOpenNewContact={() => {
                setEditingContact(null);
                setIsFormOpen(true);
              }}
              hasSampleData={hasSampleData}
              onClearSampleData={handleClearSampleData}
            />
          )}

          {activeSection === 'departments' && (
            <DepartmentsView
              contacts={contacts}
              customOrganizations={customOrganizations}
              customDepartments={customDepartments}
              searchQuery={searchQuery}
              onAddOrganization={handleAddOrganization}
              onRenameOrganization={handleRenameOrganization}
              onDeleteOrganization={handleDeleteOrganization}
              onOpenOrganizationContacts={(orgName) => {
                setSelectedOrganization(orgName);
                setSelectedDepartment('all');
                setSearchQuery('');
                setActiveSection('contacts');
              }}
              onOpenOrganizationPdf={(orgName) => {
                setPdfInitialFilters({
                  organization: orgName,
                  department: 'all',
                  scope: 'active',
                  searchQuery: '',
                });
                setActiveSection('pdf');
              }}
              onAddDepartment={handleAddDepartment}
              onRenameDepartment={handleRenameDepartment}
              onDeleteDepartment={handleDeleteDepartment}
              onOpenDepartmentContacts={(deptName) => {
                setSelectedOrganization('all');
                setSelectedDepartment(deptName);
                setSearchQuery('');
                setActiveSection('contacts');
              }}
              onOpenDepartmentPdf={(deptName) => {
                setPdfInitialFilters({
                  organization: 'all',
                  department: deptName,
                  scope: 'active',
                  searchQuery: '',
                });
                setActiveSection('pdf');
              }}
            />
          )}

          {activeSection === 'pdf' && (
            <PdfReportView
              contacts={contacts}
              organizations={allOrganizations}
              departments={allDepartments}
              initialFilters={pdfInitialFilters}
              onNotify={notify}
            />
          )}

          {activeSection === 'excel' && (
            <ExcelHubView
              contacts={contacts}
              organizations={allOrganizations}
              departments={allDepartments}
              onCommitImport={handleCommitExcelImport}
              onNotify={notify}
            />
          )}

          {activeSection === 'backup' && (
            <BackupRestoreView
              contacts={contacts}
              organizations={allOrganizations}
              departments={allDepartments}
              lastBackupAt={lastBackupAt}
              hasSampleData={hasSampleData}
              onDownloadBackup={handleDownloadBackup}
              onRestoreBackup={handleRestoreBackup}
              onClearSampleData={handleClearSampleData}
              onResetAllData={handleResetAllData}
            />
          )}
        </main>
      </div>

      {/* Contact Detail & Notes Slide-over Inspector */}
      <ContactDetailPanel
        contact={selectedContact}
        onClose={() => setSelectedContactId(null)}
        onEdit={(c) => {
          setEditingContact(c);
          setIsFormOpen(true);
        }}
        onToggleStar={handleToggleStar}
        onToggleArchive={handleToggleArchive}
        onDeletePermanent={handleDeletePermanent}
        onCopyText={handleCopyText}
        onAddNote={handleAddNote}
        onUpdateNote={handleUpdateNote}
        onDeleteNote={handleDeleteNote}
      />

      {/* Add / Edit Contact Modal */}
      <ContactFormModal
        isOpen={isFormOpen}
        editingContact={editingContact}
        organizations={allOrganizations}
        departments={allDepartments}
        onClose={() => {
          setIsFormOpen(false);
          setEditingContact(null);
        }}
        onSave={handleSaveContact}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
