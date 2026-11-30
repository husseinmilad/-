import React from 'react';
import {
  Archive,
  Building2,
  DatabaseBackup,
  FileSpreadsheet,
  FileText,
  Moon,
  Star,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { NavSection } from '../types';
import { toPersianDigits } from '../utils/persian';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  counts: {
    active: number;
    starred: number;
    departments: number;
    archived: number;
  };
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  counts,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
}) => {
  const mainNav: { id: NavSection; label: string; icon: React.ReactNode; count?: number }[] = [
    {
      id: 'contacts',
      label: 'همه مخاطبین',
      icon: <Users className="w-[18px] h-[18px]" />,
      count: counts.active,
    },
    {
      id: 'starred',
      label: 'برگزیده‌ها',
      icon: <Star className="w-[18px] h-[18px]" />,
      count: counts.starred,
    },
    {
      id: 'departments',
      label: 'سازمان‌ها و واحدها',
      icon: <Building2 className="w-[18px] h-[18px]" />,
      count: counts.departments,
    },
    {
      id: 'archive',
      label: 'بایگانی شماره‌ها',
      icon: <Archive className="w-[18px] h-[18px]" />,
      count: counts.archived,
    },
  ];

  const toolsNav: { id: NavSection; label: string; icon: React.ReactNode }[] = [
    {
      id: 'pdf',
      label: 'گزارش گرافیکی PDF',
      icon: <FileText className="w-[18px] h-[18px]" />,
    },
    {
      id: 'excel',
      label: 'ورود و خروج اکسل',
      icon: <FileSpreadsheet className="w-[18px] h-[18px]" />,
    },
    {
      id: 'backup',
      label: 'پشتیبان‌گیری و بازیابی',
      icon: <DatabaseBackup className="w-[18px] h-[18px]" />,
    },
  ];

  const handleSelect = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const railContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800">
      {/* Brand header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800/80 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
              <path d="M14.5 2v4" />
              <path d="M18.5 4h-4" />
            </svg>
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            تلفن‌نما
          </span>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="بستن منو"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="منوی اصلی">
        <div>
          <p className="px-3 mb-2 text-xs font-medium text-slate-400 dark:text-slate-500">
            دفترچه و بایگانی
          </p>
          <ul className="space-y-1">
            {mainNav.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={
                          isActive
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }
                      >
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span
                        className={`text-xs tabular-nums ${
                          isActive
                            ? 'text-blue-600 dark:text-blue-300 font-semibold'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {toPersianDigits(item.count)}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="pt-4 border-t border-slate-200/70 dark:border-slate-800/70">
          <p className="px-3 mb-2 text-xs font-medium text-slate-400 dark:text-slate-500">
            ابزارهای داده
          </p>
          <ul className="space-y-1">
            {toolsNav.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                    }`}
                  >
                    <span
                      className={
                        isActive
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }
                    >
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Footer Theme Switch */}
      <div className="p-4 border-t border-slate-200/80 dark:border-slate-800/80 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100/80 hover:bg-slate-200/70 dark:bg-slate-800/80 dark:hover:bg-slate-800 transition-colors"
        >
          <span className="flex items-center gap-2.5 whitespace-nowrap">
            {theme === 'light' ? (
              <Moon className="w-4 h-4 text-slate-600" />
            ) : (
              <Sun className="w-4 h-4 text-amber-400" />
            )}
            <span>{theme === 'light' ? 'نمای تاریک' : 'نمای روشن'}</span>
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {theme === 'light' ? 'تغییر' : 'تغییر'}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Rail */}
      <aside className="no-print hidden lg:block w-[260px] shrink-0 h-screen sticky top-0">
        {railContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-2xl">
            {railContent}
          </aside>
        </div>
      )}
    </>
  );
};
