import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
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

interface OrganizationsViewProps {
  contacts: Contact[];
  customOrganizations: string[];
  searchQuery: string;
  onAddOrganization: (name: string) => void;
  onRenameOrganization: (oldName: string, newName: string) => void;
  onDeleteOrganization: (name: string) => void;
  onOpenOrganizationContacts: (name: string) => void;
  onOpenOrganizationPdf: (name: string) => void;
}

export const OrganizationsView: React.FC<OrganizationsViewProps> = ({
  contacts,
  customOrganizations,
  searchQuery,
  onAddOrganization,
  onRenameOrganization,
  onDeleteOrganization,
  onOpenOrganizationContacts,
  onOpenOrganizationPdf,
}) => {
  const [newName, setNewName] = useState('');
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<string | null>(null);

  const organizationStats = useMemo(() => {
    const map = new Map<
      string,
      { name: string; active: number; archived: number; withExt: number; withManager: number }
    >();

    for (const o of customOrganizations) {
      const clean = o.trim();
      if (clean && !map.has(clean)) {
        map.set(clean, { name: clean, active: 0, archived: 0, withExt: 0, withManager: 0 });
      }
    }

    for (const c of contacts) {
      const org = c.organization.trim();
      if (!org) continue;
      if (!map.has(org)) {
        map.set(org, { name: org, active: 0, archived: 0, withExt: 0, withManager: 0 });
      }
      const stat = map.get(org)!;
      if (c.isArchived) {
        stat.archived++;
      } else {
        stat.active++;
        if (c.extension.trim()) stat.withExt++;
        if (c.officeManager.trim() && c.officeManager.trim() !== '—') stat.withManager++;
      }
    }

    const q = normalizePersian(searchQuery);
    return Array.from(map.values())
      .filter((item) => !q || normalizePersian(item.name).includes(q))
      .sort((a, b) => b.active - a.active || a.name.localeCompare(b.name, 'fa'));
  }, [contacts, customOrganizations, searchQuery]);

  const maxActive = Math.max(1, ...organizationStats.map((d) => d.active));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddOrganization(trimmed);
    setNewName('');
  };

  const handleSaveRename = (oldName: string) => {
    const trimmed = editingValue.trim();
    if (!trimmed || trimmed === oldName) {
      setEditingItem(null);
      return;
    }
    onRenameOrganization(oldName, trimmed);
    setEditingItem(null);
  };

  return (
    <div className="space-y-6">
      {/* Header & Create Organization Form */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            مدیریت سازمان‌ها و توزیع مخاطبین
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            سازمان‌ها و ادارات جدید تعریف کنید، نام آن‌ها را یکجا ویرایش کنید، مخاطبین هر سازمان را ببینید یا مستقیماً گزارش PDF آن را دریافت کنید.
          </p>
        </div>

        <form onSubmit={handleCreate} className="flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="نام سازمان یا اداره جدید..."
            className="h-9 w-56 sm:w-64 px-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            <span>افزودن سازمان</span>
          </button>
        </form>
      </div>

      {/* Visual Distribution Chart */}
      {organizationStats.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              نمودار فراوانی مخاطبین فعال بر اساس سازمان
            </h3>
            <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
              {toPersianDigits(organizationStats.length)} سازمان
            </span>
          </div>

          <div className="space-y-3.5">
            {organizationStats.map((item) => {
              const pct = Math.round((item.active / maxActive) * 100);
              return (
                <div
                  key={item.name}
                  className="grid grid-cols-12 items-center gap-3 group"
                >
                  <button
                    type="button"
                    onClick={() => onOpenOrganizationContacts(item.name)}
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
      {organizationStats.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-14 px-6 text-center text-sm text-slate-500 dark:text-slate-400">
          هنوز سازمانی ثبت نشده است؛ از کادر بالا نخستین سازمان را اضافه کنید.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {organizationStats.map((item) => {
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
                        <Landmark className="w-4 h-4" />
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
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteItem(item.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
                          title="حذف سازمان"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Unboxed clean metadata stats */}
                  <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{toPersianDigits(item.active)} مخاطب فعال</span>
                    <span aria-hidden="true">·</span>
                    <span>{toPersianDigits(item.withExt)} داخلی</span>
                    {item.withManager > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{toPersianDigits(item.withManager)} مسئول دفتر</span>
                      </>
                    )}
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
                      نام سازمان از مخاطبین پاک شود؟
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
                        onClick={() => {
                          onDeleteOrganization(item.name);
                          setConfirmDeleteItem(null);
                        }}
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
                      onClick={() => onOpenOrganizationPdf(item.name)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>گزارش PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenOrganizationContacts(item.name)}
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
