import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Upload,
} from 'lucide-react';
import {
  Contact,
  DuplicateStrategy,
  ExcelColumnRole,
  ImportReport,
} from '../types';
import {
  autoDetectColumnRoles,
  buildContactsFromExcel,
  detectHasHeaderRow,
  EXCEL_ROLE_OPTIONS,
  exportContactsToExcel,
  ParsedExcelWorkbook,
  parseExcelFile,
} from '../utils/excel';
import { toPersianDigits } from '../utils/persian';

interface ExcelHubViewProps {
  contacts: Contact[];
  organizations: string[];
  departments: string[];
  onCommitImport: (
    incoming: Contact[],
    strategy: DuplicateStrategy,
    invalidRowCount: number
  ) => ImportReport;
  onNotify: (title: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
}

type ExcelTab = 'import' | 'export';
type ExportScope = 'active' | 'organization' | 'department' | 'starred' | 'archived' | 'all';

export const ExcelHubView: React.FC<ExcelHubViewProps> = ({
  contacts,
  organizations,
  departments,
  onCommitImport,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<ExcelTab>('import');

  // Import states
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [workbook, setWorkbook] = useState<ParsedExcelWorkbook | null>(null);
  const [selectedSheetIndex, setSelectedSheetIndex] = useState(0);
  const [hasHeader, setHasHeader] = useState(true);
  const [columnRoles, setColumnRoles] = useState<ExcelColumnRole[]>([]);
  const [duplicateStrategy, setDuplicateStrategy] = useState<DuplicateStrategy>('skip');
  const [parseError, setParseError] = useState('');
  const [lastReport, setLastReport] = useState<ImportReport | null>(null);

  // Export states
  const [exportScope, setExportScope] = useState<ExportScope>('active');
  const [exportOrg, setExportOrg] = useState<string>(organizations[0] || '');
  const [exportDept, setExportDept] = useState<string>(departments[0] || '');
  const [includeJobTitle, setIncludeJobTitle] = useState(true);
  const [includeExtension, setIncludeExtension] = useState(true);
  const [includeNotes, setIncludeNotes] = useState(true);
  const [includeStatus, setIncludeStatus] = useState(false);

  const currentSheet = workbook?.sheets[selectedSheetIndex] || null;

  const loadSheetState = (sheetRows: string[][]) => {
    const detectedHeader = detectHasHeaderRow(sheetRows);
    const detectedRoles = autoDetectColumnRoles(sheetRows, detectedHeader);
    setHasHeader(detectedHeader);
    setColumnRoles(detectedRoles);
  };

  const handleFile = async (file: File) => {
    setParseError('');
    setLastReport(null);
    try {
      const parsed = await parseExcelFile(file);
      if (parsed.sheets.length === 0) {
        setParseError('فایل اکسل خالی است یا هیچ ردیف داده‌ای در آن یافت نشد.');
        setWorkbook(null);
        return;
      }
      setWorkbook(parsed);
      setSelectedSheetIndex(0);
      loadSheetState(parsed.sheets[0].rows);
    } catch {
      setParseError(
        'خطا در خواندن فایل؛ لطفاً یک فایل اکسل معتبر (.xlsx، .xls یا .csv) انتخاب کنید.'
      );
      setWorkbook(null);
    }
  };

  const handleSheetChange = (index: number) => {
    if (!workbook) return;
    setSelectedSheetIndex(index);
    loadSheetState(workbook.sheets[index].rows);
  };

  const handleToggleHeader = (checked: boolean) => {
    setHasHeader(checked);
    if (currentSheet) {
      setColumnRoles(autoDetectColumnRoles(currentSheet.rows, checked));
    }
  };

  const handleRoleChange = (colIdx: number, role: ExcelColumnRole) => {
    setColumnRoles((prev) => prev.map((r, idx) => (idx === colIdx ? role : r)));
  };

  const previewBuild = useMemo(() => {
    if (!currentSheet || columnRoles.length === 0) {
      return { validContacts: [], invalidRowCount: 0 };
    }
    return buildContactsFromExcel(currentSheet.rows, hasHeader, columnRoles);
  }, [currentSheet, hasHeader, columnRoles]);

  const handleConfirmImport = () => {
    if (previewBuild.validContacts.length === 0) {
      onNotify('حداقل یک ستون نام و یک ستون شماره تلفن یا داخلی را مشخص کنید.', 'warning');
      return;
    }
    const report = onCommitImport(
      previewBuild.validContacts,
      duplicateStrategy,
      previewBuild.invalidRowCount
    );
    setLastReport(report);
    setWorkbook(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const exportCandidates = useMemo(() => {
    switch (exportScope) {
      case 'active':
        return contacts.filter((c) => !c.isArchived);
      case 'organization':
        return contacts.filter((c) => !c.isArchived && c.organization === exportOrg);
      case 'starred':
        return contacts.filter((c) => !c.isArchived && c.isStarred);
      case 'department':
        return contacts.filter((c) => !c.isArchived && c.department === exportDept);
      case 'archived':
        return contacts.filter((c) => c.isArchived);
      case 'all':
      default:
        return contacts;
    }
  }, [contacts, exportScope, exportOrg, exportDept]);

  const handleRunExport = () => {
    if (exportCandidates.length === 0) {
      onNotify('در دامنه انتخاب‌شده مخاطبی برای خروجی وجود ندارد.', 'warning');
      return;
    }
    exportContactsToExcel(exportCandidates, {
      includeJobTitle,
      includeExtension,
      includeNotes,
      includeStatus,
      fileNamePrefix:
        exportScope === 'archived'
          ? 'telefon-nama-archive'
          : exportScope === 'department'
          ? `telefon-nama-unit`
          : 'telefon-nama-contacts',
    });
    onNotify(
      `فایل اکسل شامل ${toPersianDigits(exportCandidates.length)} مخاطب دانلود شد.`,
      'success'
    );
  };

  const previewRows = currentSheet
    ? (hasHeader ? currentSheet.rows.slice(1, 7) : currentSheet.rows.slice(0, 6))
    : [];

  return (
    <div className="space-y-6">
      {/* Segmented Mode Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            مرکز ورود و خروج هوشمند اکسل
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            هر فایل اکسل یا CSV با هر ترتیب ستونی را بدون نیاز به قالب آماده وارد کنید، یا گزارش اکسل استاندارد بگیرید.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`inline-flex items-center gap-2 h-8 px-3.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'import'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>ورود از اکسل</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('export')}
            className={`inline-flex items-center gap-2 h-8 px-3.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'export'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>خروجی اکسل</span>
          </button>
        </div>
      </div>

      {activeTab === 'import' ? (
        <div className="space-y-5">
          {/* Import Result Report */}
          {lastReport && (
            <div className="bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-900 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                    ورود اطلاعات از اکسل با موفقیت انجام شد
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-emerald-800 dark:text-emerald-300 tabular-nums">
                    <span>افزوده‌شده: {toPersianDigits(lastReport.added)} مخاطب</span>
                    {lastReport.updated > 0 && (
                      <>
                        <span>·</span>
                        <span>به‌روزرسانی‌شده: {toPersianDigits(lastReport.updated)}</span>
                      </>
                    )}
                    {lastReport.skipped > 0 && (
                      <>
                        <span>·</span>
                        <span>تکراری ردشده: {toPersianDigits(lastReport.skipped)}</span>
                      </>
                    )}
                    {lastReport.invalid > 0 && (
                      <>
                        <span>·</span>
                        <span>ردیف ناقص: {toPersianDigits(lastReport.invalid)}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLastReport(null)}
                className="text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:underline self-end sm:self-center cursor-pointer"
              >
                بستن گزارش
              </button>
            </div>
          )}

          {parseError && (
            <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl p-4 flex items-center gap-3 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {/* Step 1: Dropzone */}
          {!workbook ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void handleFile(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`bg-white dark:bg-slate-900 border-2 border-dashed rounded-xl px-6 py-14 text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/20'
                  : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-600'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                }}
              />
              <div className="w-12 h-12 mx-auto rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                فایل اکسل خود را اینجا رها کنید یا برای انتخاب کلیک کنید
              </h3>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
                پشتیبانی کامل از فایل‌های XLSX، XLS و CSV با هر چیدمان دلخواه. سامانه به‌طور خودکار ستون‌های نام، واحد سازمانی، داخلی، موبایل، تلفن ثابت و یادداشت را تشخیص می‌دهد و قبل از ذخیره به شما پیش‌نمایش می‌دهد.
              </p>
              <div className="mt-5">
                <span className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-blue-600 text-white text-xs font-medium">
                  <Upload className="w-3.5 h-3.5" />
                  <span>انتخاب فایل از رایانه</span>
                </span>
              </div>
            </div>
          ) : (
            /* Step 2: Interactive Column Mapper & Live Preview */
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {/* File Toolbar */}
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span dir="ltr">{workbook.fileName}</span>
                  </div>
                  <span className="text-slate-300 dark:text-slate-600">·</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {toPersianDigits(
                      currentSheet
                        ? Math.max(0, currentSheet.rows.length - (hasHeader ? 1 : 0))
                        : 0
                    )}{' '}
                    ردیف داده
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {workbook.sheets.length > 1 && (
                    <select
                      value={selectedSheetIndex}
                      onChange={(e) => handleSheetChange(Number(e.target.value))}
                      className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 outline-none"
                    >
                      {workbook.sheets.map((s, idx) => (
                        <option key={s.name} value={idx}>
                          کاربرگ: {s.name}
                        </option>
                      ))}
                    </select>
                  )}

                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={hasHeader}
                      onChange={(e) => handleToggleHeader(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>ردیف اول عنوان ستون‌هاست</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setWorkbook(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>تغییر فایل</span>
                  </button>
                </div>
              </div>

              {/* Column Mapping Table */}
              <div className="p-5 border-b border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  ستون‌های فایل شما به‌طور هوشمند تشخیص داده شدند. در صورت نیاز می‌توانید نقش هر ستون را از منوی بالای آن تغییر دهید (مثلاً چند ستون شماره را به یک مخاطب اختصاص دهید یا ستون نام و نام خانوادگی را ترکیب کنید).
                </p>

                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full text-right border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800">
                        {columnRoles.map((role, colIdx) => {
                          const rawHeader =
                            hasHeader && currentSheet?.rows[0]?.[colIdx]
                              ? currentSheet.rows[0][colIdx]
                              : `ستون ${toPersianDigits(colIdx + 1)}`;
                          return (
                            <th
                              key={colIdx}
                              className="p-3 min-w-[165px] align-top border-l last:border-l-0 border-slate-200/70 dark:border-slate-800"
                            >
                              <div className="text-[11px] font-medium text-slate-400 dark:text-slate-500 mb-1.5 truncate">
                                {rawHeader}
                              </div>
                              <select
                                value={role}
                                onChange={(e) =>
                                  handleRoleChange(colIdx, e.target.value as ExcelColumnRole)
                                }
                                className={`w-full h-8 px-2 rounded-md border text-xs font-medium outline-none cursor-pointer ${
                                  role === 'ignore'
                                    ? 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                                    : 'bg-white dark:bg-slate-900 border-blue-400 dark:border-blue-600 text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {EXCEL_ROLE_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {previewRows.map((row, rowIdx) => (
                        <tr
                          key={rowIdx}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                        >
                          {columnRoles.map((role, colIdx) => (
                            <td
                              key={colIdx}
                              className={`p-3 border-l last:border-l-0 border-slate-100 dark:border-slate-800/70 max-w-[220px] truncate ${
                                role === 'ignore'
                                  ? 'text-slate-300 dark:text-slate-600'
                                  : 'text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              {row[colIdx] || '—'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Duplicate Strategy & Commit Footer */}
              <div className="p-5 bg-slate-50/60 dark:bg-slate-900/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      برخورد با مخاطبین تکراری:
                    </span>
                    {(
                      [
                        { id: 'skip', label: 'رد کردن تکراری‌ها' },
                        { id: 'update', label: 'ادغام و تکمیل اطلاعات' },
                        { id: 'add_all', label: 'افزودن همه' },
                      ] as { id: DuplicateStrategy; label: string }[]
                    ).map((opt) => (
                      <label
                        key={opt.id}
                        className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="duplicate-strategy"
                          checked={duplicateStrategy === opt.id}
                          onChange={() => setDuplicateStrategy(opt.id)}
                          className="text-blue-600 focus:ring-blue-500"
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    آماده ورود:{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {toPersianDigits(previewBuild.validContacts.length)} مخاطب معتبر
                    </strong>
                    {previewBuild.invalidRowCount > 0 && (
                      <span>
                        {' '}
                        · {toPersianDigits(previewBuild.invalidRowCount)} ردیف بدون نام یا شماره نادیده گرفته می‌شود
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={previewBuild.validContacts.length === 0}
                  className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Upload className="w-4 h-4" />
                  <span>
                    ورود {toPersianDigits(previewBuild.validContacts.length)} مخاطب به سامانه
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Export Panel */
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Scope Selection */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                ۱. انتخاب محدوده داده‌ها برای خروجی
              </h3>
              <div className="space-y-2">
                {(
                  [
                    { id: 'active', label: 'همه مخاطبین فعال' },
                    { id: 'organization', label: 'فقط یک سازمان خاص' },
                    { id: 'department', label: 'فقط یک واحد سازمانی خاص' },
                    { id: 'starred', label: 'فقط مخاطبین برگزیده (ستاره‌دار)' },
                    { id: 'archived', label: 'فقط مخاطبین بایگانی‌شده' },
                    { id: 'all', label: 'کل بانک اطلاعاتی (فعال + بایگانی)' },
                  ] as { id: ExportScope; label: string }[]
                ).map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                      exportScope === item.id
                        ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30 text-slate-900 dark:text-slate-100'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="export-scope"
                        checked={exportScope === item.id}
                        onChange={() => setExportScope(item.id)}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <span>{item.label}</span>
                    </span>
                  </label>
                ))}
              </div>

              {exportScope === 'organization' && (
                <div className="pt-1">
                  <select
                    value={exportOrg}
                    onChange={(e) => setExportOrg(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 outline-none"
                  >
                    {organizations.map((org) => (
                      <option key={org} value={org}>
                        {org}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {exportScope === 'department' && (
                <div className="pt-1">
                  <select
                    value={exportDept}
                    onChange={(e) => setExportDept(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 outline-none"
                  >
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Optional Columns */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                ۲. ستون‌های تکمیلی فایل اکسل
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ستون‌های نام، واحد سازمانی، شماره اصلی و سایر شماره‌ها به‌صورت پیش‌فرض در فایل اکسل قرار می‌گیرند.
              </p>
              <div className="space-y-2.5 pt-1">
                {[
                  {
                    label: 'سمت شغلی',
                    checked: includeJobTitle,
                    onChange: setIncludeJobTitle,
                  },
                  {
                    label: 'شماره داخلی',
                    checked: includeExtension,
                    onChange: setIncludeExtension,
                  },
                  {
                    label: 'یادداشت‌های ثبت‌شده برای هر مخاطب',
                    checked: includeNotes,
                    onChange: setIncludeNotes,
                  },
                  {
                    label: 'ستون وضعیت (فعال / برگزیده / بایگانی)',
                    checked: includeStatus,
                    onChange: setIncludeStatus,
                  },
                ].map((opt) => (
                  <label
                    key={opt.label}
                    className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={opt.checked}
                      onChange={(e) => opt.onChange(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">
              تعداد رکوردهای آماده خروجی:{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {toPersianDigits(exportCandidates.length)} مخاطب
              </strong>
            </div>
            <button
              type="button"
              onClick={handleRunExport}
              disabled={exportCandidates.length === 0}
              className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4" />
              <span>دانلود فایل اکسل (.xlsx)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
