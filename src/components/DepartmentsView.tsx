import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  Edit3,
  FileText,
  Landmark,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Contact } from '../types';
import { normalizePersian, toPersianDigits } from '../utils/persian';

interface DepartmentsViewProps {
  contacts: Contact[];
  customOrganizations: string[];
  customDepartments: string[];
  searchQuery: string;
  onAddOrganization: (name: string) => void;
  onRenameOrganization: (oldName: string, newName: string) => void;
  onDeleteOrganization: (name: string) => void;
  onOpenOrganizationContacts: (name: string) => void;
  onOpenOrganizationPdf: (name: string) => void;
  onAddDepartment: (name: string) => void;
  onRenameDepartment: (oldName: string, newName: string) => void;
  onDeleteDepartment: (name: string) => void;
  onOpenDepartmentContacts: (name: string) => void;
  onOpenDepartmentPdf: (name: string) => void;
}

type StructureTab = 'organizations' | 'departments';

export const DepartmentsView: React.FC<DepartmentsViewProps> = ({
  contacts,
  customOrganizations,
  customDepartments,
  searchQuery,
  onAddOrganization,
  onRenameOrganization,
  onDeleteOrganization,
  onOpenOrganizationContacts,
  onOpenOrganizationPdf,
  onAddDepartment,
  onRenameDepartment,
  onDeleteDepartment,
  onOpenDepartmentContacts,
  onOpenDepartmentPdf,
}) => {
  const [activeTab, setActiveTab] = useState<StructureTab>('organizations');
  const [newName, setNewName] = useState('');
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<string | null>(null);

  const organizationStats = useMemo(() => {
    const map = new Map<
      string,
      { name: string; active: number; archived: number; subCount: number; withExt: number }
    >();
    const orgDepts = new Map<string, Set<string>>();

    for (const o of customOrganizations) {
      const clean = o.trim();
      if (clean && !map.has(clean)) {
        map.set(clean, { name: clean, active: 0, archived: 0, subCount: 0, withExt: 0 });
        orgDepts.set(clean, new Set());
      }
    }

    for (const c of contacts) {
      const org = c.organization.trim();
      if (!org) continue;
      if (!map.has(org)) {
        map.set(org, { name: org, active: 0, archived: 0, subCount: 0, withExt: 0 });
        orgDepts.set(org, new Set());
      }
      const stat = map.get(org)!;
      if (c.department.trim()) orgDepts.get(org)!.add(c.department.trim());
      if (c.isArchived) {
        stat.archived++;
      } else {
        stat.active++;
        if (c.extension) stat.withExt++;
      }
    }

    for (const [org, depts] of orgDepts.entries()) {
      const stat = map.get(org);
      if (stat) stat.subCount = depts.size;
    }

    const q = normalizePersian(searchQuery);
    return Array.from(map.values())
      .filter((item) => !q || normalizePersian(item.name).includes(q))
      .sort((a, b) => b.active - a.active || a.name.localeCompare(b.name, 'fa'));
  }, [contacts, customOrganizations, searchQuery]);

  const departmentStats = useMemo(() => {
    const map = new Map<
      string,
      { name: string; active: number; archived: number; subCount: number; withExt: number }
    >();
    const deptOrgs = new Map<string, Set<string>>();

    for (const d of customDepartments) {
      const clean = d.trim();
      if (clean && !map.has(clean)) {
        map.set(clean, { name: clean, active: 0, archived: 0, subCount: 0, withExt: 0 });
        deptOrgs.set(clean, new Set());
      }
    }

    for (const c of contacts) {
      const dept = (c.department || 'عمومی').trim();
      if (!map.has(dept)) {
        map.set(dept, { name: dept, active: 0, archived: 0, subCount: 0, withExt: 0 });
        deptOrgs.set(dept, new Set());
      }
      const stat = map.get(dept)!;
      if (c.organization.trim()) deptOrgs.get(dept)!.add(c.organization.trim());
      if (c.isArchived) {
        stat.archived++;
      } else {
        stat.active++;
        if (c.extension) stat.withExt++;
      }
    }

    for (const [dept, orgs] of deptOrgs.entries()) {
      const stat = map.get(dept);
      if (stat) stat.subCount = orgs.size;
    }

    const q = normalizePersian(searchQuery);
    return Array.from(map.values())
      .filter((item) => !q || normalizePersian(item.name).includes(q))
      .sort((a, b) => b.active - a.active || a.name.localeCompare(b.name, 'fa'));
  }, [contacts, customDepartments, searchQuery]);

  const isOrgTab = activeTab === 'organizations';
  const items = isOrgTab ? organizationStats : departmentStats;
  const maxActive = Math.max(1, ...items.map((d) => d.active));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (isOrgTab) {
      onAddOrganization(trimmed);
    } else {
      onAddDepartment(trimmed);
    }
    setNewName('');
  };

  const handleSaveRename = (oldName: string) => {
    const trimmed = editingValue.trim();
    if (!trimmed || trimmed === oldName) {
      setEditingItem(null);
      return;
    }
    if (isOrgTab) {
      onRenameOrganization(oldName, trimmed);
    } else {
      onRenameDepartment(oldName, trimmed);
    }
    setEditingItem(null);
  };

  const handleConfirmDelete = (name: string) => {
    if (isOrgTab) {
      onDeleteOrganization(name);
    } else {
      onDeleteDepartment(name);
    }
    setConfirmDeleteItem(null);
  };

  return (
    <div className="space-y-6">
      {/* Header & Segmented Switch + Create Form */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              مدیریت سازمان‌ها و واحدهای سازمانی
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              ساختار سازمان‌ها و زیرواحدها را مدیریت کنید، مخاطبین هر بخش را ببینید یا مستقیماً گزارش PDF هر سازمان و واحد را دریافت کنید.
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 self-start lg:self-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('organizations');
                setEditingItem(null);
                setConfirmDeleteItem(null);
              }}
              className={`inline-flex items-center gap-2 h-8 px-3.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isOrgTab
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>سازمان‌ها ({toPersianDigits(organizationStats.length)})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('departments');
                setEditingItem(null);
                setConfirmDeleteItem(null);
              }}
              className={`inline-flex items-center gap-2 h-8 px-3.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                !isOrgTab
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>واحدهای سازمانی ({toPersianDigits(departmentStats.length)})</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={handleCreate}
          className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={
              isOrgTab
                ? 'نام سازمان یا اداره جدید (مثلاً شهرداری منطقه ۲)...'
                : 'نام واحد سازمانی جدید (مثلاً حراست، بازرسی)...'
            }
            className="h-9 flex-1 max-w-md px-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            <span>{isOrgTab ? 'افزودن سازمان' : 'افزودن واحد'}</span>
          </button>
        </form>
      </div>

      {/* Visual Distribution Chart */}
      {items.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isOrgTab
                ? 'نمودار فراوانی مخاطبین فعال بر اساس سازمان'
                : 'نمودار فراوانی مخاطبین فعال بر اساس واحد سازمانی'}
            </h3>
            <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
              {toPersianDigits(items.length)} {isOrgTab ? 'سازمان' : 'واحد'}
            </span>
          </div>

          <div className="space-y-3.5">
            {items.map((item) => {
              const pct = Math.round((item.active / maxActive) * 100);
              return (
                <div
                  key={item.name}
                  className="grid grid-cols-12 items-center gap-3 group"
                >
                  <button
                    type="button"
                    onClick={() =>
                      isOrgTab
                        ? onOpenOrganizationContacts(item.name)
                        : onOpenDepartmentContacts(item.name)
                    }
                    className="col-span-5 sm:col-span-3 text-right text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 truncate cursor-pointer transition-colors"
                  >
                    {item.name}
                  </button>
                  <div className="col-span-5 sm:col-span-7 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
                      style={{ width: `${item.active > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                  <div className="col-span-2 text-left text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                    {toPersianDigits(item.active)} نفر
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Cards Grid */}
      {items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-14 px-6 text-center text-sm text-slate-500 dark:text-slate-400">
          {isOrgTab
            ? 'هنوز سازمانی ثبت نشده است؛ از کادر بالا نخستین سازمان را اضافه کنید.'
            : 'هنوز واحد سازمانی ثبت نشده است؛ از کادر بالا نخستین واحد را اضافه کنید.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((item) => {
            const isEditing = editingItem === item.name;
            const isConfirmingDelete = confirmDeleteItem === item.name;

            return (
              <div
                key={item.name}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                        {isOrgTab ? (
                          <Landmark className="w-4 h-4" />
                        ) : (
                          <Building2 className="w-4 h-4" />
                        )}
                      </div>
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 flex-1 min-w-0">
                          <input
                            type="text"
                            value={editingValue}
                            onChange={(e) => setEditingValue(e.target.value)}
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveRename(item.name);
                              if (e.key === 'Escape') setEditingItem(null);
                            }}
                            className="h-8 px-2.5 w-full rounded-md bg-slate-50 dark:bg-slate-950 border border-blue-500 text-sm text-slate-900 dark:text-slate-100 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveRename(item.name)}
                            className="p-1.5 rounded-md bg-blue-600 text-white shrink-0 cursor-pointer"
                            title="ذخیره نام جدید"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingItem(null)}
                            className="p-1.5 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                            title="انصراف"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {item.name}
                        </h3>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(item.name);
                            setEditingValue(item.name);
                            setConfirmDeleteItem(null);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:text-blue-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title="تغییر نام"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {(isOrgTab || item.name !== 'عمومی') && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteItem(item.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
                            title="حذف"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Unboxed clean metadata stats */}
                  <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{toPersianDigits(item.active)} مخاطب فعال</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {toPersianDigits(item.subCount)} {isOrgTab ? 'واحد' : 'سازمان'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{toPersianDigits(item.withExt)} داخلی</span>
                    {item.archived > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{toPersianDigits(item.archived)} بایگانی</span>
                      </>
                    )}
                  </div>
                </div>

                {isConfirmingDelete ? (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <span className="text-red-600 dark:text-red-400">
                      {isOrgTab
                        ? 'نام سازمان از مخاطبین پاک شود؟'
                        : 'مخاطبین به «عمومی» منتقل شوند؟'}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteItem(null)}
                        className="px-2 py-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        انصراف
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(item.name)}
                        className="px-2.5 py-1 rounded bg-red-600 text-white font-medium cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        isOrgTab
                          ? onOpenOrganizationPdf(item.name)
                          : onOpenDepartmentPdf(item.name)
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>گزارش PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        isOrgTab
                          ? onOpenOrganizationContacts(item.name)
                          : onOpenDepartmentContacts(item.name)
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <span>مشاهده مخاطبین</span>
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
