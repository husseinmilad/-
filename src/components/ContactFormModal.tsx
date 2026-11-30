import React, { useEffect, useState } from 'react';
import { Plus, Star, Trash2, X } from 'lucide-react';
import { Contact, PhoneEntry, PhoneType } from '../types';
import { createId, PHONE_TYPE_LABELS, toEnglishDigits } from '../utils/persian';

interface ContactFormModalProps {
  isOpen: boolean;
  editingContact: Contact | null;
  organizations: string[];
  departments: string[];
  onClose: () => void;
  onSave: (contactData: {
    id?: string;
    fullName: string;
    organization: string;
    department: string;
    jobTitle: string;
    extension: string;
    phones: PhoneEntry[];
    initialNote?: string;
    isStarred: boolean;
  }) => void;
}

const PHONE_TYPE_OPTIONS: PhoneType[] = ['mobile', 'office', 'direct', 'fax', 'home', 'other'];

export const ContactFormModal: React.FC<ContactFormModalProps> = ({
  isOpen,
  editingContact,
  organizations,
  departments,
  onClose,
  onSave,
}) => {
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [isAddingNewOrg, setIsAddingNewOrg] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');

  const [department, setDepartment] = useState('');
  const [isAddingNewDept, setIsAddingNewDept] = useState(false);
  const [newDeptName, setNewDeptName] = useState('');

  const [jobTitle, setJobTitle] = useState('');
  const [extension, setExtension] = useState('');
  const [isStarred, setIsStarred] = useState(false);
  const [phones, setPhones] = useState<PhoneEntry[]>([
    { id: createId('ph'), number: '', type: 'mobile', isPrimary: true },
  ]);
  const [initialNote, setInitialNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setIsAddingNewOrg(false);
    setNewOrgName('');
    setIsAddingNewDept(false);
    setNewDeptName('');
    setInitialNote('');

    if (editingContact) {
      setFullName(editingContact.fullName);
      setOrganization(editingContact.organization || '');
      setDepartment(editingContact.department);
      setJobTitle(editingContact.jobTitle);
      setExtension(editingContact.extension);
      setIsStarred(editingContact.isStarred);
      setPhones(
        editingContact.phones.length > 0
          ? editingContact.phones.map((p) => ({ ...p }))
          : [{ id: createId('ph'), number: '', type: 'mobile', isPrimary: true }]
      );
    } else {
      setFullName('');
      setOrganization(organizations[0] || '');
      setDepartment(departments[0] || '');
      setJobTitle('');
      setExtension('');
      setIsStarred(false);
      setPhones([{ id: createId('ph'), number: '', type: 'mobile', isPrimary: true }]);
    }
  }, [isOpen, editingContact, organizations, departments]);

  if (!isOpen) return null;

  const handleAddPhoneRow = () => {
    setPhones((prev) => [
      ...prev,
      {
        id: createId('ph'),
        number: '',
        type: prev.some((p) => p.type === 'mobile') ? 'office' : 'mobile',
        isPrimary: prev.length === 0,
      },
    ]);
  };

  const handleUpdatePhone = (id: string, patch: Partial<PhoneEntry>) => {
    setPhones((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const handleSetPrimary = (id: string) => {
    setPhones((prev) => prev.map((p) => ({ ...p, isPrimary: p.id === id })));
  };

  const handleRemovePhone = (id: string) => {
    setPhones((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (next.length > 0 && !next.some((p) => p.isPrimary)) {
        next[0].isPrimary = true;
      }
      return next.length > 0
        ? next
        : [{ id: createId('ph'), number: '', type: 'mobile', isPrimary: true }];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setError('وارد کردن نام و نام خانوادگی الزامی است.');
      return;
    }

    const cleanedPhones = phones
      .map((p) => ({ ...p, number: toEnglishDigits(p.number).trim() }))
      .filter((p) => p.number.length > 0);

    const cleanedExt = toEnglishDigits(extension).trim();

    if (cleanedPhones.length === 0 && !cleanedExt) {
      setError('حداقل یک شماره تلفن یا شماره داخلی باید وارد شود.');
      return;
    }

    if (cleanedPhones.length > 0 && !cleanedPhones.some((p) => p.isPrimary)) {
      cleanedPhones[0].isPrimary = true;
    }

    const resolvedOrganization = isAddingNewOrg ? newOrgName.trim() : organization.trim();
    const resolvedDepartment = isAddingNewDept
      ? newDeptName.trim() || 'عمومی'
      : department.trim() || 'عمومی';

    onSave({
      id: editingContact?.id,
      fullName: trimmedName,
      organization: resolvedOrganization,
      department: resolvedDepartment,
      jobTitle: jobTitle.trim(),
      extension: cleanedExt,
      phones: cleanedPhones,
      initialNote: !editingContact ? initialNote.trim() : undefined,
      isStarred,
    });
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <h2
            id="contact-modal-title"
            className="text-base font-bold text-slate-900 dark:text-slate-100"
          >
            {editingContact ? 'ویرایش اطلاعات مخاطب' : 'ثبت مخاطب جدید'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
            aria-label="بستن"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="px-4 py-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Row 1: Full Name & Star */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-9">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                نام و نام خانوادگی / عنوان مخاطب *
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: مهندس علیرضا احمدی یا دبیرخانه مرکزی"
                autoFocus
                className="w-full h-10 px-3.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
              />
            </div>
            <div className="sm:col-span-3 flex items-end">
              <button
                type="button"
                onClick={() => setIsStarred((s) => !s)}
                className={`w-full h-10 px-3 rounded-lg border text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                  isStarred
                    ? 'bg-amber-50 border-amber-300 text-amber-800 dark:bg-amber-950/50 dark:border-amber-700 dark:text-amber-300'
                    : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Star className={`w-4 h-4 ${isStarred ? 'fill-amber-500 text-amber-500' : ''}`} />
                <span>برگزیده</span>
              </button>
            </div>
          </div>

          {/* Row 2: Organization & Department */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  سازمان / اداره / شرکت
                </label>
                <button
                  type="button"
                  onClick={() => setIsAddingNewOrg((v) => !v)}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  {isAddingNewOrg ? 'انتخاب از فهرست' : '+ سازمان جدید'}
                </button>
              </div>
              {isAddingNewOrg ? (
                <input
                  type="text"
                  value={newOrgName}
                  onChange={(e) => setNewOrgName(e.target.value)}
                  placeholder="نام سازمان جدید را بنویسید..."
                  className="w-full h-10 px-3.5 rounded-lg bg-white dark:bg-slate-950 border border-blue-400 dark:border-blue-600 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500/20 outline-none"
                />
              ) : (
                <select
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                >
                  <option value="">بدون سازمان (شخصی / مستقل)</option>
                  {organizations.map((org) => (
                    <option key={org} value={org}>
                      {org}
                    </option>
                  ))}
                  {organization && !organizations.includes(organization) && (
                    <option value={organization}>{organization}</option>
                  )}
                </select>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  واحد سازمانی / بخش
                </label>
                <button
                  type="button"
                  onClick={() => setIsAddingNewDept((v) => !v)}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  {isAddingNewDept ? 'انتخاب از فهرست' : '+ واحد جدید'}
                </button>
              </div>
              {isAddingNewDept ? (
                <input
                  type="text"
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="نام واحد جدید را بنویسید..."
                  className="w-full h-10 px-3.5 rounded-lg bg-white dark:bg-slate-950 border border-blue-400 dark:border-blue-600 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500/20 outline-none"
                />
              ) : (
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                >
                  <option value="">عمومی / بدون واحد</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                  {department && !departments.includes(department) && (
                    <option value={department}>{department}</option>
                  )}
                </select>
              )}
            </div>
          </div>

          {/* Row 3: Job Title & Extension */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-8">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                سمت شغلی
              </label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="مثال: کارشناس ارشد، مدیر بخش"
                className="w-full h-10 px-3.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                شماره داخلی
              </label>
              <input
                type="text"
                dir="ltr"
                value={extension}
                onChange={(e) => setExtension(e.target.value)}
                placeholder="مثلاً 205"
                className="w-full h-10 px-3.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono-num text-left text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
              />
            </div>
          </div>

          {/* Row 4: Dynamic Multiple Phone Numbers */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                شماره‌های تماس (امکان ثبت چند شماره)
              </span>
              <button
                type="button"
                onClick={handleAddPhoneRow}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن شماره دیگر</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {phones.map((entry) => (
                <div
                  key={entry.id}
                  className="grid grid-cols-12 gap-2.5 items-center"
                >
                  <div className="col-span-6 sm:col-span-6">
                    <input
                      type="text"
                      dir="ltr"
                      value={entry.number}
                      onChange={(e) =>
                        handleUpdatePhone(entry.id, { number: e.target.value })
                      }
                      placeholder="0912... یا 021-8874..."
                      className="w-full h-10 px-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono-num text-left text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-3">
                    <select
                      value={entry.type}
                      onChange={(e) =>
                        handleUpdatePhone(entry.id, {
                          type: e.target.value as PhoneType,
                        })
                      }
                      className="w-full h-10 px-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none"
                    >
                      {PHONE_TYPE_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {PHONE_TYPE_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2 sm:col-span-3 flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(entry.id)}
                      className={`hidden sm:inline-flex px-2.5 h-9 items-center rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        entry.isPrimary
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                          : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                      }`}
                    >
                      {entry.isPrimary ? 'اصلی' : 'انتخاب اصلی'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemovePhone(entry.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
                      aria-label="حذف این شماره"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Initial Note (when creating new contact) */}
          {!editingContact && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                یادداشت اولیه (اختیاری)
              </label>
              <textarea
                rows={3}
                value={initialNote}
                onChange={(e) => setInitialNote(e.target.value)}
                placeholder="توضیحات تکمیلی، ساعات پاسخگویی، آدرس اتاق یا نکات مهم پیگیری..."
                className="w-full p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none"
              />
            </div>
          )}

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              {editingContact ? 'ذخیره تغییرات' : 'ثبت مخاطب'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
