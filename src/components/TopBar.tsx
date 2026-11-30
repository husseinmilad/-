import React, { useEffect, useRef } from 'react';
import { Menu, Plus, Search, X } from 'lucide-react';
import { NavSection } from '../types';

interface TopBarProps {
  activeSection: NavSection;
  selectedOrganizationFilter: string;
  selectedDepartmentFilter: string;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onOpenNewContact: () => void;
  onOpenMobileMenu: () => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  contacts: 'دفترچه تلفن',
  starred: 'مخاطبین برگزیده',
  departments: 'سازمان‌ها و واحدها',
  archive: 'بایگانی شماره‌ها',
  pdf: 'گزارش گرافیکی PDF',
  excel: 'ورود و خروج اکسل',
  backup: 'پشتیبان‌گیری و بازیابی',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  selectedOrganizationFilter,
  selectedDepartmentFilter,
  searchQuery,
  onSearchChange,
  onOpenNewContact,
  onOpenMobileMenu,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <header className="no-print sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
      {/* Zone 1: Contextual Section Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -mr-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
          aria-label="باز کردن منو"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
          <span>{SECTION_TITLES[activeSection]}</span>
          {activeSection === 'contacts' && selectedOrganizationFilter !== 'all' && (
            <>
              <span className="text-slate-300 dark:text-slate-600 font-normal">/</span>
              <span className="text-blue-600 dark:text-blue-400 font-medium truncate max-w-[120px] sm:max-w-[170px]">
                {selectedOrganizationFilter}
              </span>
            </>
          )}
          {activeSection === 'contacts' && selectedDepartmentFilter !== 'all' && (
            <>
              <span className="text-slate-300 dark:text-slate-600 font-normal">/</span>
              <span className="text-slate-600 dark:text-slate-300 font-medium truncate max-w-[120px] sm:max-w-[160px]">
                {selectedDepartmentFilter}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Zone 2: Fast Global Search */}
      <div className="flex-1 max-w-xl">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3.5 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="جستجوی سریع نام، سازمان، واحد سازمانی، سمت، شماره یا داخلی..."
            className="w-full h-10 pr-10 pl-10 rounded-lg bg-slate-100/90 dark:bg-slate-800/90 border border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition-all"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute left-2.5 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              aria-label="پاک کردن جستجو"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center justify-center absolute left-3 px-1.5 h-5 text-[11px] font-mono text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-900 pointer-events-none">
              /
            </kbd>
          )}
        </div>
      </div>

      {/* Zone 3: Single Primary Action */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onOpenNewContact}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">مخاطب جدید</span>
          <span className="sm:hidden">جدید</span>
        </button>
      </div>
    </header>
  );
};
