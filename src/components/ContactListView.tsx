import React from 'react';
import {
  Archive,
  ArchiveRestore,
  Copy,
  Download,
  Edit3,
  FileText,
  LayoutGrid,
  List,
  Plus,
  SearchX,
  Star,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { Contact, NavSection, SortOption, ViewMode } from '../types';
import {
  formatPhoneDisplay,
  getAvatarTone,
  getInitials,
  PHONE_TYPE_LABELS,
  toPersianDigits,
} from '../utils/persian';

interface ContactListViewProps {
  section: Extract<NavSection, 'contacts' | 'starred' | 'archive'>;
  contacts: Contact[];
  totalStats: {
    activeCount: number;
    organizationsCount: number;
    departmentsCount: number;
    withExtensionCount: number;
    archivedCount: number;
  };
  organizations: string[];
  selectedOrganization: string;
  onSelectOrganization: (org: string) => void;
  departments: string[];
  selectedDepartment: string;
  onSelectDepartment: (dept: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  searchQuery: string;
  onClearSearch: () => void;
  selectedContactId: string | null;
  onSelectContact: (contact: Contact) => void;
  onEditContact: (contact: Contact) => void;
  onToggleStar: (id: string) => void;
  onToggleArchive: (id: string) => void;
  onCopyText: (text: string, label: string) => void;
  onQuickExport: () => void;
  onOpenPdfReport: () => void;
  onOpenNewContact: () => void;
  hasSampleData: boolean;
  onClearSampleData: () => void;
}

export const ContactListView: React.FC<ContactListViewProps> = ({
  section,
  contacts,
  totalStats,
  organizations,
  selectedOrganization,
  onSelectOrganization,
  departments,
  selectedDepartment,
  onSelectDepartment,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  searchQuery,
  onClearSearch,
  selectedContactId,
  onSelectContact,
  onEditContact,
  onToggleStar,
  onToggleArchive,
  onCopyText,
  onQuickExport,
  onOpenPdfReport,
  onOpenNewContact,
  hasSampleData,
  onClearSampleData,
}) => {
  const getPrimaryPhone = (contact: Contact) =>
    contact.phones.find((p) => p.isPrimary) || contact.phones[0] || null;

  const hasActiveFilter =
    Boolean(searchQuery) ||
    selectedOrganization !== 'all' ||
    selectedDepartment !== 'all';

  return (
    <div className="space-y-6">
      {/* Subtle Sample Data Notice */}
      {hasSampleData && section === 'contacts' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/60 text-sm">
          <p className="text-slate-700 dark:text-slate-300">
            برای آشنایی سریع با امکانات، تعدادی مخاطب نمونه اداری بارگذاری شده است. هر زمان آماده ثبت اطلاعات واقعی بودید می‌توانید آن‌ها را پاک کنید.
          </p>
          <button
            type="button"
            onClick={onClearSampleData}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:underline whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>پاکسازی داده‌های نمونه</span>
          </button>
        </div>
      )}

      {/* Clean Single-Elevation 4-Column KPI Strip */}
      {section === 'contacts' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200 dark:divide-slate-800">
          <div className="p-4 sm:p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              مخاطبین فعال
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {toPersianDigits(totalStats.activeCount)}
            </div>
          </div>
          <div className="p-4 sm:p-5 border-r border-slate-200 dark:border-slate-800 lg:border-r-0">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              سازمان‌ها / واحدها
            </div>
            <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {toPersianDigits(totalStats.organizationsCount)}
              </span>
              <span className="text-xs text-slate-400 dark:text-slate-500">
                سازمان · {toPersianDigits(totalStats.departmentsCount)} واحد
              </span>
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              دارای شماره داخلی
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {toPersianDigits(totalStats.withExtensionCount)}
            </div>
          </div>
          <div className="p-4 sm:p-5 border-r border-slate-200 dark:border-slate-800 lg:border-r-0">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              بایگانی‌شده
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {toPersianDigits(totalStats.archivedCount)}
            </div>
          </div>
        </div>
      )}

      {/* Workspace Filter & Action Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Organization Filter */}
          <select
            value={selectedOrganization}
            onChange={(e) => onSelectOrganization(e.target.value)}
            aria-label="فیلتر بر اساس سازمان"
            className="h-9 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-blue-500 outline-none cursor-pointer"
          >
            <option value="all">همه سازمان‌ها</option>
            {organizations.map((org) => (
              <option key={org} value={org}>
                {org}
              </option>
            ))}
          </select>

          {/* Department Filter */}
          <select
            value={selectedDepartment}
            onChange={(e) => onSelectDepartment(e.target.value)}
            aria-label="فیلتر بر اساس واحد سازمانی"
            className="h-9 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-blue-500 outline-none cursor-pointer"
          >
            <option value="all">همه واحدهای سازمانی</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          {/* Sort Select */}
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            aria-label="مرتب‌سازی فهرست"
            className="h-9 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-blue-500 outline-none cursor-pointer"
          >
            <option value="name">مرتب‌سازی: حروف الفبا (نام)</option>
            <option value="organization">مرتب‌سازی: سازمان</option>
            <option value="department">مرتب‌سازی: واحد سازمانی</option>
            <option value="extension">مرتب‌سازی: شماره داخلی</option>
            <option value="newest">مرتب‌سازی: جدیدترین تغییرات</option>
          </select>

          <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums px-1">
            نمایش {toPersianDigits(contacts.length)} مورد
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-end xl:self-auto">
          {/* Open PDF Report with current filters */}
          <button
            type="button"
            onClick={onOpenPdfReport}
            disabled={contacts.length === 0}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
          >
            <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>گزارش PDF این فهرست</span>
          </button>

          {/* Export visible list to Excel */}
          <button
            type="button"
            onClick={onQuickExport}
            disabled={contacts.length === 0}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>خروجی اکسل</span>
          </button>

          {/* Segmented View Switch */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700">
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              aria-label="نمای جدولی"
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">جدول</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              aria-label="نمای کارتی"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">کارت</span>
            </button>
          </div>
        </div>
      </div>

      {/* Empty States */}
      {contacts.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-6 py-16 text-center">
          <div className="w-12 h-12 mx-auto rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mb-4">
            <SearchX className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {hasActiveFilter
              ? 'مخاطبی با این فیلتر پیدا نشد'
              : section === 'archive'
              ? 'بایگانی شماره‌ها خالی است'
              : section === 'starred'
              ? 'هنوز مخاطب برگزیده‌ای انتخاب نشده است'
              : 'هنوز مخاطبی در دفترچه تلفن ثبت نشده است'}
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {hasActiveFilter
              ? 'عبارت جستجو را تغییر دهید یا فیلتر سازمان و واحد سازمانی را پاک کنید.'
              : section === 'archive'
              ? 'مخاطبینی که از فهرست فعال بایگانی کنید بدون حذف شماره‌ها و یادداشت‌ها در این بخش نگهداری می‌شوند.'
              : 'می‌توانید نخستین مخاطب را به‌صورت دستی ثبت کنید یا از بخش اکسل فایل شماره‌های خود را وارد نمایید.'}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={() => {
                  onClearSearch();
                  onSelectOrganization('all');
                  onSelectDepartment('all');
                }}
                className="h-9 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                پاک کردن فیلترها
              </button>
            ) : section !== 'archive' ? (
              <button
                type="button"
                onClick={onOpenNewContact}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>ثبت نخستین مخاطب</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : viewMode === 'table' ? (
        /* High-Density Professional Data Grid */
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-5 pl-3 w-10"></th>
                  <th className="py-3 px-3">نام و سمت</th>
                  <th className="py-3 px-3">سازمان و واحد</th>
                  <th className="py-3 px-3">شماره تماس</th>
                  <th className="py-3 px-3">داخلی</th>
                  <th className="py-3 px-3">یادداشت</th>
                  <th className="py-3 pl-5 pr-3 text-left">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {contacts.map((contact) => {
                  const primaryPhone = getPrimaryPhone(contact);
                  const extraCount = Math.max(0, contact.phones.length - 1);
                  const isSelected = selectedContactId === contact.id;

                  return (
                    <tr
                      key={contact.id}
                      onClick={() => onSelectContact(contact)}
                      className={`group transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50/60 dark:bg-blue-950/30'
                          : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      {/* Star column */}
                      <td
                        className="py-3 pr-5 pl-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleStar(contact.id)}
                          className="p-1 rounded hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
                          title={contact.isStarred ? 'حذف از برگزیده‌ها' : 'افزودن به برگزیده‌ها'}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              contact.isStarred
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-slate-300 dark:text-slate-600 group-hover:text-slate-400'
                            }`}
                          />
                        </button>
                      </td>

                      {/* Name & Job Title */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3 min-w-[180px]">
                          <div
                            className={`w-9 h-9 rounded-lg border flex items-center justify-center text-xs font-bold shrink-0 ${getAvatarTone(
                              contact.organization || contact.department || contact.fullName
                            )}`}
                          >
                            {getInitials(contact.fullName)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {contact.fullName}
                            </div>
                            {contact.jobTitle && (
                              <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {contact.jobTitle}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Organization & Department */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                          {contact.department || 'عمومی'}
                        </div>
                        {contact.organization && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {contact.organization}
                          </div>
                        )}
                      </td>

                      {/* Primary Phone with instant copy */}
                      <td
                        className="py-3 px-3 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {primaryPhone ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onCopyText(primaryPhone.number, primaryPhone.number)
                              }
                              className="inline-flex items-center gap-1.5 font-mono-num text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                              title="کلیک برای کپی شماره"
                            >
                              <span dir="ltr">{formatPhoneDisplay(primaryPhone.number)}</span>
                              <Copy className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </button>
                            {extraCount > 0 && (
                              <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                                · +{toPersianDigits(extraCount)}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-600">—</span>
                        )}
                      </td>

                      {/* Extension */}
                      <td
                        className="py-3 px-3 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {contact.extension ? (
                          <button
                            type="button"
                            onClick={() =>
                              onCopyText(contact.extension, `داخلی ${contact.extension}`)
                            }
                            className="font-mono-num text-sm text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                            title="کپی شماره داخلی"
                          >
                            <span dir="ltr">{contact.extension}</span>
                          </button>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-600">—</span>
                        )}
                      </td>

                      {/* Notes indicator */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {contact.notes.length > 0 ? (
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 max-w-[170px]">
                            <StickyNote className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{contact.notes[0].content}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-300 dark:text-slate-600">—</span>
                        )}
                      </td>

                      {/* Quick Row Actions */}
                      <td
                        className="py-3 pl-5 pr-3 whitespace-nowrap text-left"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditContact(contact)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:text-blue-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            title="ویرایش"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleArchive(contact.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-slate-100 dark:hover:text-amber-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            title={contact.isArchived ? 'بازگردانی از بایگانی' : 'بایگانی کردن'}
                          >
                            {contact.isArchived ? (
                              <ArchiveRestore className="w-4 h-4" />
                            ) : (
                              <Archive className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Clean Graphic Card Grid View */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {contacts.map((contact) => {
            const primaryPhone = getPrimaryPhone(contact);
            const extraCount = Math.max(0, contact.phones.length - 1);
            const isSelected = selectedContactId === contact.id;

            return (
              <article
                key={contact.id}
                onClick={() => onSelectContact(contact)}
                className={`group bg-white dark:bg-slate-900 border rounded-xl p-5 transition-colors cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'border-blue-500 dark:border-blue-500'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-xl border flex items-center justify-center text-sm font-bold shrink-0 ${getAvatarTone(
                          contact.organization || contact.department || contact.fullName
                        )}`}
                      >
                        {getInitials(contact.fullName)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {contact.fullName}
                        </h3>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {contact.organization && (
                            <>
                              <span className="font-medium text-blue-700 dark:text-blue-400 truncate">
                                {contact.organization}
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span className="truncate">{contact.department || 'عمومی'}</span>
                          {contact.jobTitle && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{contact.jobTitle}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleStar(contact.id);
                      }}
                      className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                      aria-label="برگزیده"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          contact.isStarred
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Contact Numbers & Extension */}
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    {primaryPhone && (
                      <div
                        className="flex items-center justify-between gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {PHONE_TYPE_LABELS[primaryPhone.type]}
                          {extraCount > 0 && ` (+${toPersianDigits(extraCount)})`}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onCopyText(primaryPhone.number, primaryPhone.number)
                          }
                          className="inline-flex items-center gap-1.5 font-mono-num text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                        >
                          <span dir="ltr">{formatPhoneDisplay(primaryPhone.number)}</span>
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      </div>
                    )}

                    {contact.extension && (
                      <div
                        className="flex items-center justify-between gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          شماره داخلی
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onCopyText(contact.extension, `داخلی ${contact.extension}`)
                          }
                          className="font-mono-num text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                        >
                          <span dir="ltr">{contact.extension}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer: Note snippet & quick edit */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-400 dark:text-slate-500">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <StickyNote className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {contact.notes.length > 0
                        ? contact.notes[0].content
                        : 'بدون یادداشت'}
                    </span>
                  </div>
                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onEditContact(contact)}
                      className="p-1 rounded hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                      title="ویرایش"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleArchive(contact.id)}
                      className="p-1 rounded hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer"
                      title={contact.isArchived ? 'بازگردانی' : 'بایگانی'}
                    >
                      {contact.isArchived ? (
                        <ArchiveRestore className="w-3.5 h-3.5" />
                      ) : (
                        <Archive className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
