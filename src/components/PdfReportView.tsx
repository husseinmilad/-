import React, { useEffect, useMemo, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import { domToJpeg } from 'modern-screenshot';
import {
  Download,
  FileText,
  Filter,
  Loader2,
  Printer,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { Contact } from '../types';
import {
  formatPhoneDisplay,
  formatShamsiDate,
  normalizePersian,
  normalizePhoneDigits,
  PHONE_TYPE_LABELS,
  toPersianDigits,
} from '../utils/persian';

export interface PdfInitialFilters {
  organization?: string;
  department?: string;
  scope?: 'active' | 'starred' | 'archived' | 'all';
  searchQuery?: string;
}

interface PdfReportViewProps {
  contacts: Contact[];
  organizations: string[];
  departments: string[];
  initialFilters?: PdfInitialFilters | null;
  onNotify: (title: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
}

type ReportScope = 'active' | 'starred' | 'archived' | 'all';
type GroupMode = 'org_dept' | 'dept' | 'flat';
type Orientation = 'portrait' | 'landscape';
type ThemePresetId = 'navy' | 'cobalt' | 'slate' | 'emerald';

interface ThemePreset {
  id: ThemePresetId;
  label: string;
  primary: string;
  primaryDark: string;
  accentSoft: string;
  accentText: string;
  borderTint: string;
}

const THEME_PRESETS: Record<ThemePresetId, ThemePreset> = {
  navy: {
    id: 'navy',
    label: 'سرمه‌ای رسمی',
    primary: '#1E3A8A',
    primaryDark: '#172554',
    accentSoft: '#EFF6FF',
    accentText: '#1E40AF',
    borderTint: '#BFDBFE',
  },
  cobalt: {
    id: 'cobalt',
    label: 'آبی مدرن',
    primary: '#2563EB',
    primaryDark: '#1D4ED8',
    accentSoft: '#EFF6FF',
    accentText: '#1D4ED8',
    borderTint: '#BFDBFE',
  },
  slate: {
    id: 'slate',
    label: 'ذغالی مینیمال',
    primary: '#0F172A',
    primaryDark: '#020617',
    accentSoft: '#F1F5F9',
    accentText: '#334155',
    borderTint: '#CBD5E1',
  },
  emerald: {
    id: 'emerald',
    label: 'زمردی اداری',
    primary: '#065F46',
    primaryDark: '#064E3B',
    accentSoft: '#ECFDF5',
    accentText: '#047857',
    borderTint: '#A7F3D0',
  },
};

type PageBlock =
  | { type: 'groupHeader'; title: string; subtitle?: string; count: number }
  | { type: 'row'; contact: Contact; index: number; isAlt: boolean };

interface PaginatedSheet {
  pageNumber: number;
  isFirstPage: boolean;
  blocks: PageBlock[];
}

export const PdfReportView: React.FC<PdfReportViewProps> = ({
  contacts,
  organizations,
  departments,
  initialFilters,
  onNotify,
}) => {
  const [selectedOrg, setSelectedOrg] = useState<string>(
    initialFilters?.organization || 'all'
  );
  const [selectedDept, setSelectedDept] = useState<string>(
    initialFilters?.department || 'all'
  );
  const [scope, setScope] = useState<ReportScope>(initialFilters?.scope || 'active');
  const [filterText, setFilterText] = useState<string>(initialFilters?.searchQuery || '');
  const [groupMode, setGroupMode] = useState<GroupMode>('org_dept');
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [themeId, setThemeId] = useState<ThemePresetId>('navy');

  const [customTitle, setCustomTitle] = useState('');
  const [subtitle, setSubtitle] = useState('فهرست رسمی شماره‌های تماس، داخلی‌ها و واحدهای سازمانی');

  const [showJobTitle, setShowJobTitle] = useState(true);
  const [showExtension, setShowExtension] = useState(true);
  const [showExtraPhones, setShowExtraPhones] = useState(true);
  const [showNotes, setShowNotes] = useState(false);
  const [showChart, setShowChart] = useState(true);

  const [isGenerating, setIsGenerating] = useState(false);
  const sheetRefs = useRef<(HTMLDivElement | null)[]>([]);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(0.75);

  useEffect(() => {
    if (!initialFilters) return;
    if (initialFilters.organization !== undefined) setSelectedOrg(initialFilters.organization);
    if (initialFilters.department !== undefined) setSelectedDept(initialFilters.department);
    if (initialFilters.scope !== undefined) setScope(initialFilters.scope);
    if (initialFilters.searchQuery !== undefined) setFilterText(initialFilters.searchQuery);
  }, [initialFilters]);

  const sheetWidthPx = orientation === 'portrait' ? 794 : 1123;
  const sheetHeightPx = orientation === 'portrait' ? 1123 : 794;

  // Responsive preview scaling so the A4 graphic sheet always fits cleanly inside desktop/tablet pane
  useEffect(() => {
    const updateScale = () => {
      const container = previewContainerRef.current;
      if (!container) return;
      const available = container.clientWidth - 32;
      const next = Math.min(1, Math.max(0.32, available / sheetWidthPx));
      setPreviewScale(next);
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [sheetWidthPx]);

  // Available departments narrowed by selected organization
  const availableDepartments = useMemo(() => {
    if (selectedOrg === 'all') return departments;
    const set = new Set<string>();
    for (const c of contacts) {
      if ((c.organization || 'بدون سازمان') === selectedOrg && c.department.trim()) {
        set.add(c.department.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fa'));
  }, [contacts, departments, selectedOrg]);

  // Filtered contacts for the PDF report
  const filteredContacts = useMemo(() => {
    const normQ = normalizePersian(filterText);
    const digitQ = normalizePhoneDigits(filterText);

    return contacts
      .filter((c) => {
        if (scope === 'active' && c.isArchived) return false;
        if (scope === 'starred' && (c.isArchived || !c.isStarred)) return false;
        if (scope === 'archived' && !c.isArchived) return false;

        if (selectedOrg !== 'all') {
          const orgVal = c.organization.trim() || 'بدون سازمان';
          if (orgVal !== selectedOrg) return false;
        }
        if (selectedDept !== 'all' && (c.department.trim() || 'عمومی') !== selectedDept) {
          return false;
        }
        if (!normQ) return true;

        return (
          normalizePersian(c.fullName).includes(normQ) ||
          normalizePersian(c.organization).includes(normQ) ||
          normalizePersian(c.department).includes(normQ) ||
          normalizePersian(c.jobTitle).includes(normQ) ||
          normalizePersian(c.extension).includes(normQ) ||
          (digitQ.length >= 2 &&
            c.phones.some((p) => normalizePhoneDigits(p.number).includes(digitQ))) ||
          c.notes.some((n) => normalizePersian(n.content).includes(normQ))
        );
      })
      .sort((a, b) => {
        if (groupMode === 'org_dept') {
          const orgCmp = (a.organization || 'بدون سازمان').localeCompare(
            b.organization || 'بدون سازمان',
            'fa'
          );
          if (orgCmp !== 0) return orgCmp;
          const deptCmp = (a.department || 'عمومی').localeCompare(b.department || 'عمومی', 'fa');
          if (deptCmp !== 0) return deptCmp;
        } else if (groupMode === 'dept') {
          const deptCmp = (a.department || 'عمومی').localeCompare(b.department || 'عمومی', 'fa');
          if (deptCmp !== 0) return deptCmp;
        }
        return a.fullName.localeCompare(b.fullName, 'fa');
      });
  }, [contacts, scope, selectedOrg, selectedDept, filterText, groupMode]);

  // Summary metrics & chart distribution
  const summaryStats = useMemo(() => {
    const orgSet = new Set<string>();
    const deptCounts = new Map<string, number>();
    let extCount = 0;

    for (const c of filteredContacts) {
      if (c.organization.trim()) orgSet.add(c.organization.trim());
      const key = c.department.trim() || 'عمومی';
      deptCounts.set(key, (deptCounts.get(key) || 0) + 1);
      if (c.extension.trim()) extCount++;
    }

    const chartData = Array.from(deptCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return {
      total: filteredContacts.length,
      orgCount: orgSet.size,
      deptCount: deptCounts.size,
      extCount,
      chartData,
    };
  }, [filteredContacts]);

  const autoReportTitle = useMemo(() => {
    if (selectedOrg !== 'all' && selectedDept !== 'all') {
      return `دفترچه تلفن ${selectedOrg} — واحد ${selectedDept}`;
    }
    if (selectedOrg !== 'all') {
      return `دفترچه راهنمای تلفن ${selectedOrg}`;
    }
    if (selectedDept !== 'all') {
      return `فهرست شماره‌های تماس واحد ${selectedDept}`;
    }
    if (scope === 'starred') return 'فهرست مخاطبین برگزیده و ضروری';
    if (scope === 'archived') return 'گزارش بایگانی شماره تلفن‌ها';
    return 'دفترچه راهنمای جامع شماره تلفن‌های سازمانی';
  }, [selectedOrg, selectedDept, scope]);

  const resolvedTitle = customTitle.trim() || autoReportTitle;
  const activeTheme = THEME_PRESETS[themeId];
  const shouldRenderChart = showChart && summaryStats.chartData.length >= 2;

  // Build ordered blocks & paginate cleanly onto A4 sheets
  const pages: PaginatedSheet[] = useMemo(() => {
    const blocks: PageBlock[] = [];
    let rowCounter = 0;

    if (groupMode === 'flat') {
      filteredContacts.forEach((contact, i) => {
        rowCounter++;
        blocks.push({ type: 'row', contact, index: rowCounter, isAlt: i % 2 === 1 });
      });
    } else {
      const groups = new Map<string, { title: string; subtitle?: string; items: Contact[] }>();
      for (const c of filteredContacts) {
        const orgLabel = c.organization.trim() || 'سایر / بدون سازمان';
        const deptLabel = c.department.trim() || 'عمومی';
        const key = groupMode === 'org_dept' ? `${orgLabel}|||${deptLabel}` : deptLabel;

        if (!groups.has(key)) {
          groups.set(key, {
            title: groupMode === 'org_dept' ? deptLabel : deptLabel,
            subtitle: groupMode === 'org_dept' ? orgLabel : undefined,
            items: [],
          });
        }
        groups.get(key)!.items.push(c);
      }

      for (const group of groups.values()) {
        blocks.push({
          type: 'groupHeader',
          title: group.title,
          subtitle: group.subtitle,
          count: group.items.length,
        });
        group.items.forEach((contact, idx) => {
          rowCounter++;
          blocks.push({ type: 'row', contact, index: rowCounter, isAlt: idx % 2 === 1 });
        });
      }
    }

    // Estimate visual units per block to guarantee crisp pagination without overflow
    const firstPageBudget =
      orientation === 'portrait'
        ? shouldRenderChart
          ? 560
          : 730
        : shouldRenderChart
        ? 300
        : 455;
    const nextPageBudget = orientation === 'portrait' ? 910 : 600;

    const estimateBlockHeight = (block: PageBlock): number => {
      if (block.type === 'groupHeader') return 42;
      const phoneLines = showExtraPhones ? Math.max(1, block.contact.phones.length) : 1;
      const noteBonus =
        showNotes && block.contact.notes.length > 0
          ? Math.min(48, Math.ceil(block.contact.notes[0].content.length / 36) * 16)
          : 0;
      return Math.max(42, 24 + phoneLines * 17 + noteBonus);
    };

    const paginated: PaginatedSheet[] = [];
    let currentBlocks: PageBlock[] = [];
    let used = 0;
    let isFirst = true;

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      const budget = isFirst ? firstPageBudget : nextPageBudget;
      const h = estimateBlockHeight(block);

      // Avoid orphaned groupHeader at the very bottom of a page
      const nextBlockHeight =
        block.type === 'groupHeader' && blocks[i + 1]
          ? estimateBlockHeight(blocks[i + 1])
          : 0;

      if (currentBlocks.length > 0 && used + h + nextBlockHeight > budget) {
        paginated.push({
          pageNumber: paginated.length + 1,
          isFirstPage: isFirst,
          blocks: currentBlocks,
        });
        currentBlocks = [];
        used = 0;
        isFirst = false;
      }

      currentBlocks.push(block);
      used += h;
    }

    if (currentBlocks.length > 0 || paginated.length === 0) {
      paginated.push({
        pageNumber: paginated.length + 1,
        isFirstPage: isFirst,
        blocks: currentBlocks,
      });
    }

    return paginated;
  }, [filteredContacts, groupMode, orientation, shouldRenderChart, showExtraPhones, showNotes]);

  const handleDownloadPdf = async () => {
    if (filteredContacts.length === 0) {
      onNotify('با فیلترهای فعلی مخاطبی برای تهیه گزارش PDF وجود ندارد.', 'warning');
      return;
    }

    setIsGenerating(true);
    try {
      // Wait for fonts to be fully ready before capturing
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      const pdf = new jsPDF({
        orientation,
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();

      const validRefs = sheetRefs.current.slice(0, pages.length);

      for (let i = 0; i < validRefs.length; i++) {
        const node = validRefs[i];
        if (!node) continue;

        const dataUrl = await domToJpeg(node, {
          scale: 2,
          quality: 0.95,
          backgroundColor: '#ffffff',
          width: sheetWidthPx,
          height: sheetHeightPx,
        });

        if (i > 0) {
          pdf.addPage('a4', orientation);
        }
        pdf.addImage(dataUrl, 'JPEG', 0, 0, pdfW, pdfH, undefined, 'FAST');
      }

      const now = new Date();
      const datePart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(now.getDate()).padStart(2, '0')}`;
      pdf.save(`telefon-nama-report-${datePart}.pdf`);

      onNotify(
        `گزارش گرافیکی PDF در ${toPersianDigits(pages.length)} صفحه ذخیره شد.`,
        'success'
      );
    } catch {
      onNotify(
        'خطا در تولید فایل PDF مستقیم؛ می‌توانید از دکمه «چاپ مستقیم» جهت ذخیره PDF استفاده کنید.',
        'error'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleResetFilters = () => {
    setSelectedOrg('all');
    setSelectedDept('all');
    setScope('active');
    setFilterText('');
    setCustomTitle('');
  };

  const scopeLabel =
    scope === 'active'
      ? 'مخاطبین فعال'
      : scope === 'starred'
      ? 'مخاطبین برگزیده'
      : scope === 'archived'
      ? 'بایگانی‌شده‌ها'
      : 'کل بانک اطلاعاتی';

  const generatedAtShamsi = formatShamsiDate(new Date().toISOString(), true);
  const maxChartVal = Math.max(1, ...summaryStats.chartData.map((d) => d.count));

  return (
    <div className="space-y-6">
      {/* Top Action & Header Bar (Hidden on Print) */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              گزارش‌ساز گرافیکی PDF دفترچه تلفن
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            مخاطبین را بر اساس سازمان، واحد سازمانی یا وضعیت فیلتر کنید، پیش‌نمایش صفحه‌بندی A4 را ببینید و خروجی PDF تمیز و آماده چاپ دریافت کنید.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            disabled={filteredContacts.length === 0}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
          >
            <Printer className="w-4 h-4" />
            <span>چاپ مستقیم</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            disabled={isGenerating || filteredContacts.length === 0}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>در حال ساخت PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>دانلود فایل PDF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Controls + Live A4 Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls Column (Hidden on Print) */}
        <div className="no-print xl:col-span-4 space-y-5">
          {/* Filters Box */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                <Filter className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>فیلترهای گزارش</span>
              </h3>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>بازنشانی</span>
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  سازمان
                </label>
                <select
                  value={selectedOrg}
                  onChange={(e) => {
                    setSelectedOrg(e.target.value);
                    setSelectedDept('all');
                  }}
                  className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                >
                  <option value="all">همه سازمان‌ها</option>
                  {organizations.map((org) => (
                    <option key={org} value={org}>
                      {org}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  واحد سازمانی
                </label>
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                >
                  <option value="all">همه واحدهای سازمانی</option>
                  {availableDepartments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  محدوده مخاطبین
                </label>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value as ReportScope)}
                  className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                >
                  <option value="active">فقط مخاطبین فعال</option>
                  <option value="starred">فقط مخاطبین برگزیده (ستاره‌دار)</option>
                  <option value="archived">فقط مخاطبین بایگانی‌شده</option>
                  <option value="all">کل بانک اطلاعاتی (فعال + بایگانی)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  فیلتر متنی تکمیلی (اختیاری)
                </label>
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="مثلاً مدیر، کارشناس، ۰۲۱..."
                  className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>نتیجه فیلتر:</span>
              <strong className="text-slate-900 dark:text-slate-100">
                {toPersianDigits(filteredContacts.length)} مخاطب · {toPersianDigits(pages.length)} صفحه A4
              </strong>
            </div>
          </div>

          {/* Graphic & Layout Customization Box */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>تنظیمات گرافیکی و چیدمان</span>
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  عنوان روی گزارش
                </label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder={autoReportTitle}
                  className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  زیرعنوان / توضیح سربرگ
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    دسته‌بندی جدول
                  </label>
                  <select
                    value={groupMode}
                    onChange={(e) => setGroupMode(e.target.value as GroupMode)}
                    className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 outline-none"
                  >
                    <option value="org_dept">سازمان و واحد</option>
                    <option value="dept">واحد سازمانی</option>
                    <option value="flat">فهرست الفبایی</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    جهت صفحه A4
                  </label>
                  <select
                    value={orientation}
                    onChange={(e) => setOrientation(e.target.value as Orientation)}
                    className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 outline-none"
                  >
                    <option value="portrait">عمودی (Portrait)</option>
                    <option value="landscape">افقی (Landscape)</option>
                  </select>
                </div>
              </div>

              {/* Color Theme Swatches */}
              <div>
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                  تم رنگی گزارش
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.values(THEME_PRESETS) as ThemePreset[]).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setThemeId(preset.id)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        themeId === preset.id
                          ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-slate-900 dark:text-slate-100'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-sm shrink-0"
                        style={{ backgroundColor: preset.primary }}
                      />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Column Toggles */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  بخش‌ها و ستون‌های قابل نمایش
                </span>
                {[
                  { label: 'نمایش سمت شغلی', checked: showJobTitle, set: setShowJobTitle },
                  { label: 'نمایش شماره داخلی', checked: showExtension, set: setShowExtension },
                  {
                    label: 'نمایش سایر شماره‌های هر فرد',
                    checked: showExtraPhones,
                    set: setShowExtraPhones,
                  },
                  { label: 'نمایش ستون یادداشت‌ها', checked: showNotes, set: setShowNotes },
                  {
                    label: 'نمودار گرافیکی توزیع واحدها در صفحه اول',
                    checked: showChart,
                    set: setShowChart,
                  },
                ].map((opt) => (
                  <label
                    key={opt.label}
                    className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={opt.checked}
                      onChange={(e) => opt.set(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Live Graphic A4 Preview Stage */}
        <div
          ref={previewContainerRef}
          className="pdf-print-stage xl:col-span-8 bg-slate-200/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 overflow-hidden"
        >
          <div className="no-print flex items-center justify-between mb-4 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-medium">
              پیش‌نمایش زنده گزارش گرافیکی ({orientation === 'portrait' ? 'A4 عمودی' : 'A4 افقی'})
            </span>
            <span className="tabular-nums">
              {toPersianDigits(pages.length)} صفحه · {toPersianDigits(filteredContacts.length)} مخاطب
            </span>
          </div>

          {filteredContacts.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-20 px-6 text-center">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                هیچ مخاطبی با فیلترهای انتخاب‌شده یافت نشد.
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                سازمان، واحد سازمانی یا محدوده مخاطبین را تغییر دهید تا پیش‌نمایش گزارش آماده شود.
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-6">
              {pages.map((sheet, sheetIdx) => (
                <div
                  key={sheet.pageNumber}
                  className="pdf-page-scale-wrap overflow-hidden"
                  style={{
                    width: `${Math.round(sheetWidthPx * previewScale)}px`,
                    height: `${Math.round(sheetHeightPx * previewScale)}px`,
                  }}
                >
                  <div
                    ref={(el) => {
                      sheetRefs.current[sheetIdx] = el;
                    }}
                    dir="rtl"
                    className="pdf-a4-sheet origin-top-right shadow-lg"
                    style={{
                      width: `${sheetWidthPx}px`,
                      height: `${sheetHeightPx}px`,
                      transform: `scale(${previewScale})`,
                      backgroundColor: '#FFFFFF',
                      color: '#0F172A',
                      fontFamily: "'Vazirmatn', system-ui, sans-serif",
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxSizing: 'border-box',
                      overflow: 'hidden',
                    }}
                  >
                    {/* Top Body */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                      {/* Page 1 Executive Graphic Header */}
                      {sheet.isFirstPage ? (
                        <div>
                          <div
                            style={{
                              background: `linear-gradient(135deg, ${activeTheme.primaryDark} 0%, ${activeTheme.primary} 100%)`,
                              color: '#FFFFFF',
                              padding: orientation === 'portrait' ? '28px 34px 24px' : '22px 34px 20px',
                              position: 'relative',
                              overflow: 'hidden',
                            }}
                          >
                            {/* Subtle Geometric Accent SVG */}
                            <svg
                              width="260"
                              height="150"
                              viewBox="0 0 260 150"
                              fill="none"
                              style={{
                                position: 'absolute',
                                left: 0,
                                top: 0,
                                opacity: 0.12,
                                pointerEvents: 'none',
                              }}
                              aria-hidden="true"
                            >
                              <circle cx="40" cy="30" r="95" stroke="#FFFFFF" strokeWidth="1.5" />
                              <circle cx="40" cy="30" r="62" stroke="#FFFFFF" strokeWidth="1" />
                              <line x1="0" y1="120" x2="220" y2="0" stroke="#FFFFFF" strokeWidth="1" />
                            </svg>

                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                justifyContent: 'space-between',
                                gap: '20px',
                                position: 'relative',
                              }}
                            >
                              <div style={{ flex: 1 }}>
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    marginBottom: '8px',
                                  }}
                                >
                                  <div
                                    style={{
                                      width: '32px',
                                      height: '32px',
                                      borderRadius: '8px',
                                      backgroundColor: 'rgba(255,255,255,0.16)',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    <svg
                                      width="18"
                                      height="18"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="#FFFFFF"
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    >
                                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                                    </svg>
                                  </div>
                                  <span style={{ fontSize: '12px', opacity: 0.85 }}>
                                    سامانه مدیریت تلفن «تلفن‌نما»
                                  </span>
                                </div>

                                <h1
                                  style={{
                                    margin: 0,
                                    fontSize: orientation === 'portrait' ? '20px' : '19px',
                                    fontWeight: 700,
                                    lineHeight: 1.4,
                                  }}
                                >
                                  {resolvedTitle}
                                </h1>
                                {subtitle && (
                                  <p
                                    style={{
                                      margin: '5px 0 0',
                                      fontSize: '11.5px',
                                      opacity: 0.86,
                                    }}
                                  >
                                    {subtitle}
                                  </p>
                                )}
                              </div>

                              <div
                                style={{
                                  textAlign: 'left',
                                  fontSize: '11px',
                                  lineHeight: 1.8,
                                  opacity: 0.9,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                <div>تاریخ تهیه: {generatedAtShamsi}</div>
                                <div>محدوده: {scopeLabel}</div>
                                {selectedOrg !== 'all' && <div>سازمان: {selectedOrg}</div>}
                                {selectedDept !== 'all' && <div>واحد: {selectedDept}</div>}
                              </div>
                            </div>
                          </div>

                          {/* Executive Summary Strip */}
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(4, 1fr)',
                              borderBottom: '1px solid #E2E8F0',
                              backgroundColor: '#F8FAFC',
                              padding: '10px 34px',
                              gap: '12px',
                            }}
                          >
                            <div>
                              <div style={{ fontSize: '10px', color: '#64748B' }}>تعداد مخاطبین</div>
                              <div style={{ fontSize: '15px', fontWeight: 700, color: '#0F172A' }}>
                                {toPersianDigits(summaryStats.total)} نفر
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '10px', color: '#64748B' }}>سازمان‌ها</div>
                              <div style={{ fontSize: '15px', fontWeight: 700, color: '#0F172A' }}>
                                {toPersianDigits(summaryStats.orgCount)} سازمان
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '10px', color: '#64748B' }}>واحدهای سازمانی</div>
                              <div style={{ fontSize: '15px', fontWeight: 700, color: '#0F172A' }}>
                                {toPersianDigits(summaryStats.deptCount)} واحد
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '10px', color: '#64748B' }}>دارای شماره داخلی</div>
                              <div style={{ fontSize: '15px', fontWeight: 700, color: '#0F172A' }}>
                                {toPersianDigits(summaryStats.extCount)} خط داخلی
                              </div>
                            </div>
                          </div>

                          {/* Compact Graphic Distribution Chart */}
                          {shouldRenderChart && (
                            <div
                              style={{
                                padding: '14px 34px 10px',
                                borderBottom: '1px solid #E2E8F0',
                                backgroundColor: '#FFFFFF',
                              }}
                            >
                              <div
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  color: '#475569',
                                  marginBottom: '8px',
                                }}
                              >
                                توزیع مخاطبین در واحدهای سازمانی
                              </div>
                              <div
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: 'repeat(2, 1fr)',
                                  gap: '7px 24px',
                                }}
                              >
                                {summaryStats.chartData.map((bar) => (
                                  <div
                                    key={bar.name}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                      fontSize: '10.5px',
                                    }}
                                  >
                                    <span
                                      style={{
                                        width: '105px',
                                        color: '#334155',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        flexShrink: 0,
                                      }}
                                    >
                                      {bar.name}
                                    </span>
                                    <div
                                      style={{
                                        flex: 1,
                                        height: '7px',
                                        backgroundColor: '#F1F5F9',
                                        borderRadius: '999px',
                                        overflow: 'hidden',
                                      }}
                                    >
                                      <div
                                        style={{
                                          width: `${Math.max(
                                            8,
                                            Math.round((bar.count / maxChartVal) * 100)
                                          )}%`,
                                          height: '100%',
                                          backgroundColor: activeTheme.primary,
                                          borderRadius: '999px',
                                        }}
                                      />
                                    </div>
                                    <span
                                      style={{
                                        width: '28px',
                                        textAlign: 'left',
                                        color: '#475569',
                                        fontWeight: 600,
                                        flexShrink: 0,
                                      }}
                                    >
                                      {toPersianDigits(bar.count)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        /* Continuation Page Compact Header */
                        <div
                          style={{
                            padding: '16px 34px 12px',
                            borderBottom: `2px solid ${activeTheme.primary}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            backgroundColor: '#FFFFFF',
                          }}
                        >
                          <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>
                            {resolvedTitle}
                          </div>
                          <div style={{ fontSize: '10.5px', color: '#64748B' }}>
                            ادامه فهرست · {generatedAtShamsi}
                          </div>
                        </div>
                      )}

                      {/* Paginated Table Content */}
                      <div style={{ padding: '16px 34px 12px', flex: 1 }}>
                        <table
                          style={{
                            width: '100%',
                            borderCollapse: 'collapse',
                            fontSize: '11px',
                            textAlign: 'right',
                          }}
                        >
                          <thead>
                            <tr
                              style={{
                                backgroundColor: '#F1F5F9',
                                borderTop: `1.5px solid ${activeTheme.primary}`,
                                borderBottom: '1px solid #CBD5E1',
                                color: '#334155',
                              }}
                            >
                              <th style={{ padding: '8px 6px', width: '28px', fontWeight: 600 }}>
                                #
                              </th>
                              <th style={{ padding: '8px 8px', fontWeight: 600 }}>
                                نام و نام خانوادگی
                              </th>
                              {groupMode === 'flat' && (
                                <th style={{ padding: '8px 8px', fontWeight: 600 }}>
                                  سازمان / واحد
                                </th>
                              )}
                              {showJobTitle && (
                                <th style={{ padding: '8px 8px', fontWeight: 600 }}>سمت شغلی</th>
                              )}
                              <th style={{ padding: '8px 8px', fontWeight: 600 }}>شماره تماس</th>
                              {showExtension && (
                                <th
                                  style={{
                                    padding: '8px 8px',
                                    width: '62px',
                                    fontWeight: 600,
                                    textAlign: 'center',
                                  }}
                                >
                                  داخلی
                                </th>
                              )}
                              {showNotes && (
                                <th style={{ padding: '8px 8px', fontWeight: 600 }}>یادداشت</th>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {sheet.blocks.map((block, bIdx) => {
                              const colSpan =
                                3 +
                                (groupMode === 'flat' ? 1 : 0) +
                                (showJobTitle ? 1 : 0) +
                                (showExtension ? 1 : 0) +
                                (showNotes ? 1 : 0);

                              if (block.type === 'groupHeader') {
                                return (
                                  <tr key={`grp_${bIdx}`}>
                                    <td
                                      colSpan={colSpan}
                                      style={{
                                        padding: '10px 10px 7px',
                                        backgroundColor: activeTheme.accentSoft,
                                        borderTop: `1px solid ${activeTheme.borderTint}`,
                                        borderBottom: `1px solid ${activeTheme.borderTint}`,
                                        color: activeTheme.accentText,
                                      }}
                                    >
                                      <div
                                        style={{
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'space-between',
                                        }}
                                      >
                                        <div style={{ fontWeight: 700, fontSize: '11.5px' }}>
                                          {block.subtitle ? (
                                            <>
                                              <span style={{ opacity: 0.78, fontWeight: 500 }}>
                                                {block.subtitle}
                                              </span>
                                              <span style={{ margin: '0 6px', opacity: 0.5 }}>
                                                /
                                              </span>
                                              <span>{block.title}</span>
                                            </>
                                          ) : (
                                            block.title
                                          )}
                                        </div>
                                        <span style={{ fontSize: '10px', opacity: 0.85 }}>
                                          {toPersianDigits(block.count)} مخاطب
                                        </span>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              }

                              const c = block.contact;
                              const primaryPhone =
                                c.phones.find((p) => p.isPrimary) || c.phones[0];
                              const extraPhones = showExtraPhones
                                ? c.phones.filter((p) => p.id !== primaryPhone?.id)
                                : [];

                              return (
                                <tr
                                  key={c.id}
                                  style={{
                                    backgroundColor: block.isAlt ? '#F8FAFC' : '#FFFFFF',
                                    borderBottom: '1px solid #E2E8F0',
                                  }}
                                >
                                  <td
                                    style={{
                                      padding: '7px 6px',
                                      color: '#64748B',
                                      fontSize: '10px',
                                    }}
                                  >
                                    {toPersianDigits(block.index)}
                                  </td>
                                  <td style={{ padding: '7px 8px', fontWeight: 600, color: '#0F172A' }}>
                                    <div>{c.fullName}</div>
                                    {groupMode === 'dept' && c.organization && (
                                      <div
                                        style={{
                                          fontSize: '9.5px',
                                          fontWeight: 400,
                                          color: '#64748B',
                                          marginTop: '1px',
                                        }}
                                      >
                                        {c.organization}
                                      </div>
                                    )}
                                  </td>
                                  {groupMode === 'flat' && (
                                    <td style={{ padding: '7px 8px', color: '#334155' }}>
                                      <div>{c.department || 'عمومی'}</div>
                                      {c.organization && (
                                        <div style={{ fontSize: '9.5px', color: '#64748B' }}>
                                          {c.organization}
                                        </div>
                                      )}
                                    </td>
                                  )}
                                  {showJobTitle && (
                                    <td style={{ padding: '7px 8px', color: '#475569' }}>
                                      {c.jobTitle || '—'}
                                    </td>
                                  )}
                                  <td style={{ padding: '7px 8px' }}>
                                    {primaryPhone ? (
                                      <div
                                        style={{
                                          display: 'flex',
                                          flexDirection: 'column',
                                          gap: '2px',
                                        }}
                                      >
                                        <div
                                          style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                          }}
                                        >
                                          <span
                                            dir="ltr"
                                            style={{
                                              fontFamily: "'JetBrains Mono', monospace",
                                              fontWeight: 600,
                                              color: '#0F172A',
                                              fontSize: '11px',
                                            }}
                                          >
                                            {formatPhoneDisplay(primaryPhone.number)}
                                          </span>
                                          <span style={{ fontSize: '9.5px', color: '#64748B' }}>
                                            ({PHONE_TYPE_LABELS[primaryPhone.type]})
                                          </span>
                                        </div>
                                        {extraPhones.map((ep) => (
                                          <div
                                            key={ep.id}
                                            style={{
                                              display: 'flex',
                                              alignItems: 'center',
                                              gap: '6px',
                                              color: '#475569',
                                            }}
                                          >
                                            <span
                                              dir="ltr"
                                              style={{
                                                fontFamily: "'JetBrains Mono', monospace",
                                                fontSize: '10.5px',
                                              }}
                                            >
                                              {formatPhoneDisplay(ep.number)}
                                            </span>
                                            <span style={{ fontSize: '9px', color: '#64748B' }}>
                                              ({PHONE_TYPE_LABELS[ep.type]})
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <span style={{ color: '#94A3B8' }}>—</span>
                                    )}
                                  </td>
                                  {showExtension && (
                                    <td
                                      style={{
                                        padding: '7px 8px',
                                        textAlign: 'center',
                                        fontFamily: "'JetBrains Mono', monospace",
                                        fontWeight: 600,
                                        color: c.extension ? activeTheme.primary : '#94A3B8',
                                      }}
                                    >
                                      {c.extension ? <span dir="ltr">{c.extension}</span> : '—'}
                                    </td>
                                  )}
                                  {showNotes && (
                                    <td
                                      style={{
                                        padding: '7px 8px',
                                        color: '#475569',
                                        fontSize: '10px',
                                        maxWidth: '175px',
                                        lineHeight: 1.5,
                                      }}
                                    >
                                      {c.notes.length > 0 ? c.notes[0].content : '—'}
                                    </td>
                                  )}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Clean Running Footer */}
                    <div
                      style={{
                        padding: '12px 34px',
                        borderTop: '1px solid #E2E8F0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: '10px',
                        color: '#64748B',
                        backgroundColor: '#FFFFFF',
                      }}
                    >
                      <span>تهیه‌شده در سامانه مدیریت و بایگانی تلفن «تلفن‌نما»</span>
                      <span style={{ fontWeight: 600, color: '#334155' }}>
                        صفحه {toPersianDigits(sheet.pageNumber)} از {toPersianDigits(pages.length)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
