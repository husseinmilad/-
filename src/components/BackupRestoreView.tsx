import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { BackupSnapshot, Contact } from '../types';
import { formatShamsiDate, toPersianDigits } from '../utils/persian';
import { parseBackupJson } from '../utils/storage';

interface BackupRestoreViewProps {
  contacts: Contact[];
  organizations: string[];
  departments: string[];
  lastBackupAt: string | null;
  hasSampleData: boolean;
  onDownloadBackup: () => void;
  onRestoreBackup: (snapshot: BackupSnapshot, mode: 'merge' | 'replace') => void;
  onClearSampleData: () => void;
  onResetAllData: () => void;
}

export const BackupRestoreView: React.FC<BackupRestoreViewProps> = ({
  contacts,
  organizations,
  departments,
  lastBackupAt,
  hasSampleData,
  onDownloadBackup,
  onRestoreBackup,
  onClearSampleData,
  onResetAllData,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pendingSnapshot, setPendingSnapshot] = useState<BackupSnapshot | null>(null);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [error, setError] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const activeCount = contacts.filter((c) => !c.isArchived).length;
  const archivedCount = contacts.filter((c) => c.isArchived).length;
  const totalNotes = contacts.reduce((sum, c) => sum + c.notes.length, 0);

  const handleFileRead = async (file: File) => {
    setError('');
    setPendingSnapshot(null);
    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      if (!parsed.valid || !parsed.snapshot) {
        setError(parsed.error || 'فایل پشتیبان معتبر نیست.');
        return;
      }
      setPendingSnapshot(parsed.snapshot);
    } catch {
      setError('خواندن فایل با خطا مواجه شد.');
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingSnapshot) return;
    onRestoreBackup(pendingSnapshot, restoreMode);
    setPendingSnapshot(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Backup Creation Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <DatabaseBackup className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                پشتیبان‌گیری کامل از بانک اطلاعاتی
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
              یک فایل پشتیبان استاندارد شامل تمام مخاطبین فعال، بخش بایگانی، شماره‌های چندگانه، داخلی‌ها، واحدهای سازمانی و تاریخچه یادداشت‌ها روی رایانه شما ذخیره می‌شود.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              <span>{toPersianDigits(activeCount)} مخاطب فعال</span>
              <span aria-hidden="true">·</span>
              <span>{toPersianDigits(archivedCount)} بایگانی</span>
              <span aria-hidden="true">·</span>
              <span>{toPersianDigits(organizations.length)} سازمان</span>
              <span aria-hidden="true">·</span>
              <span>{toPersianDigits(departments.length)} واحد سازمانی</span>
              <span aria-hidden="true">·</span>
              <span>{toPersianDigits(totalNotes)} یادداشت</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-400 dark:text-slate-500">
                آخرین پشتیبان: {lastBackupAt ? formatShamsiDate(lastBackupAt, true) : 'ثبت نشده'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onDownloadBackup}
            className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>دانلود فایل پشتیبان (JSON)</span>
          </button>
        </div>
      </div>

      {/* Restore Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <RotateCcw className="w-5 h-5 text-slate-700 dark:text-slate-300" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            بازیابی از فایل پشتیبان
          </h3>
        </div>

        {error && (
          <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-center gap-2.5 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!pendingSnapshot ? (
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
              if (file) void handleFileRead(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl px-6 py-10 text-center transition-colors cursor-pointer ${
              isDragging
                ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20'
                : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-600'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileRead(file);
              }}
            />
            <Upload className="w-7 h-7 mx-auto text-slate-400 dark:text-slate-500 mb-3" />
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              فایل پشتیبان JSON را اینجا رها کنید یا برای انتخاب کلیک کنید
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              قبل از اعمال تغییرات، محتوای فایل اعتبارسنجی و خلاصه آن نمایش داده می‌شود.
            </p>
          </div>
        ) : (
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-5 bg-slate-50/70 dark:bg-slate-800/40 space-y-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  فایل پشتیبان معتبر شناسایی شد
                </h4>
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>
                    تاریخ ایجاد: {formatShamsiDate(pendingSnapshot.exportedAt, true)}
                  </span>
                  <span>·</span>
                  <span>
                    کل مخاطبین: {toPersianDigits(pendingSnapshot.contacts.length)}
                  </span>
                  <span>·</span>
                  <span>
                    فعال:{' '}
                    {toPersianDigits(
                      pendingSnapshot.contacts.filter((c) => !c.isArchived).length
                    )}
                  </span>
                  <span>·</span>
                  <span>
                    بایگانی:{' '}
                    {toPersianDigits(
                      pendingSnapshot.contacts.filter((c) => c.isArchived).length
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`p-3.5 rounded-lg border cursor-pointer transition-colors ${
                  restoreMode === 'merge'
                    ? 'border-blue-500 bg-white dark:bg-slate-900'
                    : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <input
                    type="radio"
                    name="restore-mode"
                    checked={restoreMode === 'merge'}
                    onChange={() => setRestoreMode('merge')}
                    className="text-blue-600"
                  />
                  <span>ادغام هوشمند (پیشنهادی)</span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  مخاطبین فعلی حفظ می‌شوند و رکوردها، شماره‌ها و یادداشت‌های جدید از فایل پشتیبان اضافه می‌گردند.
                </p>
              </label>

              <label
                className={`p-3.5 rounded-lg border cursor-pointer transition-colors ${
                  restoreMode === 'replace'
                    ? 'border-amber-500 bg-white dark:bg-slate-900'
                    : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <input
                    type="radio"
                    name="restore-mode"
                    checked={restoreMode === 'replace'}
                    onChange={() => setRestoreMode('replace')}
                    className="text-amber-600"
                  />
                  <span>جایگزینی کامل</span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  داده‌های فعلی مرورگر حذف شده و دقیقاً وضعیت ذخیره‌شده در فایل پشتیبان جایگزین می‌شود.
                </p>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPendingSnapshot(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="h-9 px-4 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmRestore}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>اجرای بازیابی</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Data Maintenance / Reset Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          مدیریت و پاکسازی داده‌های محلی
        </h3>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {hasSampleData && (
            <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  پاکسازی داده‌های نمونه اولیه
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  فقط مخاطبین نمونه پیش‌فرض حذف می‌شوند و مخاطبینی که خودتان ثبت کرده‌اید باقی می‌مانند.
                </p>
              </div>
              <button
                type="button"
                onClick={onClearSampleData}
                className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
              >
                حذف داده‌های نمونه
              </button>
            </div>
          )}

          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-red-700 dark:text-red-400">
                پاکسازی کامل تمام اطلاعات دفترچه
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                پیش از پاکسازی کامل، پیشنهاد می‌شود یک فایل پشتیبان JSON تهیه کنید.
              </p>
            </div>

            {confirmClearAll ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="h-9 px-3 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetAllData();
                    setConfirmClearAll(false);
                  }}
                  className="h-9 px-3.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium cursor-pointer"
                >
                  تأیید پاکسازی کامل
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-red-200 dark:border-red-900 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>پاکسازی کل اطلاعات</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
