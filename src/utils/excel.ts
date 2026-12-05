import * as XLSX from 'xlsx';
import {
  Contact,
  DuplicateStrategy,
  ExcelColumnRole,
  ImportReport,
  PhoneEntry,
  PhoneType,
} from '../types';
import {
  createId,
  formatShamsiDate,
  normalizePersian,
  normalizePhoneDigits,
  PHONE_TYPE_LABELS,
  toEnglishDigits,
} from './persian';

export interface ParsedExcelSheet {
  name: string;
  rows: string[][];
}

export interface ParsedExcelWorkbook {
  fileName: string;
  sheets: ParsedExcelSheet[];
}

export const EXCEL_ROLE_OPTIONS: { value: ExcelColumnRole; label: string }[] = [
  { value: 'fullName', label: 'نام و نام خانوادگی' },
  { value: 'firstName', label: 'نام (کوچک)' },
  { value: 'lastName', label: 'نام خانوادگی' },
  { value: 'organization', label: 'سازمان / اداره / شرکت' },
  { value: 'jobTitle', label: 'سمت شغلی' },
  { value: 'officeManager', label: 'مسئول دفتر' },
  { value: 'address', label: 'آدرس / نشانی' },
  { value: 'extension', label: 'شماره داخلی' },
  { value: 'phone_mobile', label: 'شماره همراه (موبایل)' },
  { value: 'phone_office', label: 'تلفن ثابت / اداری' },
  { value: 'phone_direct', label: 'تلفن مستقیم' },
  { value: 'phone_fax', label: 'شماره فکس' },
  { value: 'phone_other', label: 'سایر شماره تلفن' },
  { value: 'note', label: 'یادداشت / توضیحات' },
  { value: 'ignore', label: 'نادیده گرفتن ستون' },
];

export async function parseExcelFile(file: File): Promise<ParsedExcelWorkbook> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', raw: false });

  const sheets: ParsedExcelSheet[] = workbook.SheetNames.map((sheetName) => {
    const worksheet = workbook.Sheets[sheetName];
    const rawRows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      defval: '',
      blankrows: false,
    });

    const maxCols = rawRows.reduce((max, row) => Math.max(max, Array.isArray(row) ? row.length : 0), 0);
    const rows = rawRows
      .map((row) => {
        const arr = Array.isArray(row) ? row : [];
        const normalized: string[] = [];
        for (let c = 0; c < maxCols; c++) {
          const val = arr[c];
          normalized.push(val === null || val === undefined ? '' : String(val).trim());
        }
        return normalized;
      })
      .filter((row) => row.some((cell) => cell.length > 0));

    return { name: sheetName, rows };
  }).filter((s) => s.rows.length > 0);

  return {
    fileName: file.name,
    sheets,
  };
}

/**
 * Heuristically determines whether row 0 looks like a header row vs direct data.
 */
export function detectHasHeaderRow(rows: string[][]): boolean {
  if (rows.length <= 1) return false;
  const firstRow = rows[0];
  let headerHits = 0;
  let phoneLikeHits = 0;

  for (const cell of firstRow) {
    const norm = normalizePersian(cell);
    if (!norm) continue;
    if (
      /(نام|فامیل|نام خانوادگی|شماره|تلفن|موبایل|همراه|سازمان|اداره|شرکت|سمت|پست|داخلی|مسئول دفتر|رئیس دفتر|منشی|آدرس|نشانی|توضیح|یادداشت|فکس|name|phone|mobile|tel|org|company|title|role|ext|extension|manager|secretary|address|note|fax)/.test(
        norm
      )
    ) {
      headerHits++;
    }
    const digits = normalizePhoneDigits(cell);
    if (digits.length >= 7 && /^0?\d+$/.test(digits)) {
      phoneLikeHits++;
    }
  }

  if (phoneLikeHits >= 1 && headerHits === 0) return false;
  return headerHits >= 1;
}

function detectRoleFromHeader(header: string): ExcelColumnRole | null {
  const norm = normalizePersian(header);
  if (!norm) return null;

  if (
    /^(نام و نام خانوادگی|نام کامل|نام شخص|مشخصات|مخاطب|full\s*name|contact\s*name|person)$/.test(norm) ||
    (norm.includes('نام') && norm.includes('خانواد'))
  ) {
    return 'fullName';
  }
  if (/^(نام خانوادگی|فامیل|فامیلی|شهرت|last\s*name|surname|family)$/.test(norm)) {
    return 'lastName';
  }
  if (/^(نام|نام کوچک|first\s*name|given\s*name)$/.test(norm)) {
    return 'firstName';
  }
  if (/(مسئول دفتر|رئیس دفتر|دفتر دار|منشی|office\s*manager|secretary|assistant)/.test(norm)) {
    return 'officeManager';
  }
  if (/(آدرس|نشانی|محل کار|نشانی محل|ساختمان|طبقه|اتاق|پلاک|address|location)/.test(norm)) {
    return 'address';
  }
  if (/(نام سازمان|سازمان|ارگان|شرکت|نهاد|وزارت|شهرداری|اداره|موسسه|معاونت|مدیریت|واحد|بخش|organization|org|company|institution|agency|dept|department)/.test(norm)) {
    return 'organization';
  }
  if (/(سمت|پست|عنوان شغلی|شغل|مسئولیت|رتبه|title|role|position|job)/.test(norm)) {
    return 'jobTitle';
  }
  if (/(داخلی|سانترال|کد داخلی|ext|extension|internal)/.test(norm)) {
    return 'extension';
  }
  if (/(فکس|دورنگار|نمابر|fax)/.test(norm)) {
    return 'phone_fax';
  }
  if (/(مستقیم|direct)/.test(norm)) {
    return 'phone_direct';
  }
  if (/(همراه|موبایل|تلفن همراه|mobile|cell)/.test(norm)) {
    return 'phone_mobile';
  }
  if (/(تلفن|ثابت|اداری|شماره|تماس|phone|tel|landline|number)/.test(norm)) {
    return 'phone_office';
  }
  if (/(یادداشت|توضیح|شرح|ملاحظات|ایمیل|note|comment|remark|desc)/.test(norm)) {
    return 'note';
  }
  if (/^(ردیف|شماره ردیف|کد|#|no|id|row)$/.test(norm)) {
    return 'ignore';
  }
  if (norm.includes('نام') || norm.includes('name')) {
    return 'fullName';
  }

  return null;
}

/**
 * Inspects column sample values when headers are unknown, missing, or generic.
 */
function detectRoleFromValues(values: string[], usedRoles: Set<ExcelColumnRole>): ExcelColumnRole {
  const nonEmpty = values.filter((v) => v.trim().length > 0);
  if (nonEmpty.length === 0) return 'ignore';

  let mobileCount = 0;
  let landlineCount = 0;
  let extCount = 0;
  let seqCount = 0;
  let textCount = 0;
  let addressHintCount = 0;

  nonEmpty.forEach((raw, idx) => {
    const clean = toEnglishDigits(raw).trim();
    const digits = normalizePhoneDigits(clean);

    if (/^\d+$/.test(clean) && Number(clean) === idx + 1) {
      seqCount++;
    }

    if (/^09\d{9}$/.test(digits) || /^9\d{9}$/.test(digits)) {
      mobileCount++;
    } else if (digits.length >= 7 && digits.length <= 12 && /^[\d\s+\-()]+$/.test(clean)) {
      landlineCount++;
    } else if (/^\d{2,5}$/.test(clean)) {
      extCount++;
    } else if (/[آ-یa-zA-Z]{2,}/.test(clean)) {
      textCount++;
      if (/(خیابان|بلوار|میدان|کوچه|پلاک|طبقه|اتاق|ساختمان|تهران|استان)/.test(clean)) {
        addressHintCount++;
      }
    }
  });

  const total = nonEmpty.length;
  if (seqCount / total >= 0.8 && total >= 3) return 'ignore';
  if (mobileCount / total >= 0.45) return 'phone_mobile';
  if (landlineCount / total >= 0.45) return 'phone_office';
  if (extCount / total >= 0.5 && !usedRoles.has('extension')) return 'extension';

  if (textCount / total >= 0.5) {
    if (addressHintCount / total >= 0.35 && !usedRoles.has('address')) return 'address';
    const uniqueRatio = new Set(nonEmpty.map(normalizePersian)).size / total;
    const avgLen = nonEmpty.reduce((acc, s) => acc + s.length, 0) / total;

    if (avgLen > 45 && !usedRoles.has('address')) return 'address';
    if (avgLen > 45) return 'note';
    if (!usedRoles.has('fullName') && uniqueRatio >= 0.55) return 'fullName';
    if (!usedRoles.has('organization') && (uniqueRatio <= 0.65 || total <= 4)) return 'organization';
    if (!usedRoles.has('jobTitle')) return 'jobTitle';
    if (!usedRoles.has('officeManager')) return 'officeManager';
    return 'note';
  }

  return 'ignore';
}

export function autoDetectColumnRoles(rows: string[][], hasHeader: boolean): ExcelColumnRole[] {
  if (rows.length === 0) return [];
  const colCount = rows[0].length;
  const roles: ExcelColumnRole[] = new Array(colCount).fill('ignore');
  const usedRoles = new Set<ExcelColumnRole>();
  const dataRows = hasHeader ? rows.slice(1, 26) : rows.slice(0, 25);

  // Pass 1: header keyword detection
  if (hasHeader) {
    for (let c = 0; c < colCount; c++) {
      const detected = detectRoleFromHeader(rows[0][c]);
      if (detected) {
        roles[c] = detected;
        if (detected !== 'ignore') usedRoles.add(detected);
      }
    }
  }

  // Pass 2: value pattern heuristics for columns still unmapped
  for (let c = 0; c < colCount; c++) {
    if (roles[c] !== 'ignore') continue;
    if (hasHeader && /^(ردیف|شماره ردیف|#|no|row|id)$/.test(normalizePersian(rows[0][c]))) {
      continue;
    }
    const sampleValues = dataRows.map((r) => r[c] || '');
    const inferred = detectRoleFromValues(sampleValues, usedRoles);
    roles[c] = inferred;
    if (inferred !== 'ignore') usedRoles.add(inferred);
  }

  return roles;
}

const ROLE_TO_PHONE_TYPE: Partial<Record<ExcelColumnRole, PhoneType>> = {
  phone_mobile: 'mobile',
  phone_office: 'office',
  phone_direct: 'direct',
  phone_fax: 'fax',
  phone_other: 'other',
};

function splitMultiNumbers(raw: string): string[] {
  return raw
    .split(/[،,;/|\n]+/)
    .map((s) => toEnglishDigits(s).trim())
    .filter((s) => s.length >= 3);
}

export function buildContactsFromExcel(
  rows: string[][],
  hasHeader: boolean,
  roles: ExcelColumnRole[]
): { validContacts: Contact[]; invalidRowCount: number } {
  const dataRows = hasHeader ? rows.slice(1) : rows;
  const validContacts: Contact[] = [];
  let invalidRowCount = 0;
  const nowIso = new Date().toISOString();

  for (const row of dataRows) {
    let fullName = '';
    let firstName = '';
    let lastName = '';
    let organization = '';
    let officeManager = '';
    let address = '';
    let jobTitle = '';
    let extension = '';
    const phones: PhoneEntry[] = [];
    const noteParts: string[] = [];

    roles.forEach((role, colIdx) => {
      const value = (row[colIdx] || '').trim();
      if (!value || role === 'ignore') return;

      switch (role) {
        case 'fullName':
          fullName = fullName ? `${fullName} ${value}` : value;
          break;
        case 'firstName':
          firstName = firstName ? `${firstName} ${value}` : value;
          break;
        case 'lastName':
          lastName = lastName ? `${lastName} ${value}` : value;
          break;
        case 'organization':
          organization = organization ? `${organization} - ${value}` : value;
          break;
        case 'officeManager':
          officeManager = officeManager ? `${officeManager}، ${value}` : value;
          break;
        case 'address':
          address = address ? `${address}، ${value}` : value;
          break;
        case 'jobTitle':
          jobTitle = jobTitle ? `${jobTitle}، ${value}` : value;
          break;
        case 'extension':
          extension = extension || toEnglishDigits(value).replace(/[^\d-]/g, '');
          break;
        case 'note':
          noteParts.push(value);
          break;
        default: {
          const phoneType = ROLE_TO_PHONE_TYPE[role];
          if (phoneType) {
            const parts = splitMultiNumbers(value);
            for (const part of parts) {
              const digits = normalizePhoneDigits(part);
              if (digits.length >= 3) {
                const formattedNumber =
                  digits.length === 10 && digits.startsWith('9') ? `0${digits}` : part;
                if (!phones.some((p) => normalizePhoneDigits(p.number) === normalizePhoneDigits(formattedNumber))) {
                  phones.push({
                    id: createId('ph'),
                    number: formattedNumber,
                    type: phoneType,
                    isPrimary: phones.length === 0,
                  });
                }
              }
            }
          }
        }
      }
    });

    const combinedName = fullName || [firstName, lastName].filter(Boolean).join(' ').trim();
    const resolvedName = combinedName || (jobTitle && (phones.length > 0 || extension) ? jobTitle : '');

    if (!resolvedName || (phones.length === 0 && !extension)) {
      invalidRowCount++;
      continue;
    }

    validContacts.push({
      id: createId('ct'),
      fullName: resolvedName,
      organization,
      officeManager,
      address,
      jobTitle,
      extension,
      phones,
      notes: noteParts.length
        ? [
            {
              id: createId('nt'),
              content: noteParts.join(' | '),
              createdAt: nowIso,
            },
          ]
        : [],
      isStarred: false,
      isArchived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  return { validContacts, invalidRowCount };
}

export function applyExcelImport(
  existingContacts: Contact[],
  incoming: Contact[],
  strategy: DuplicateStrategy,
  invalidRowCount: number
): { contacts: Contact[]; report: ImportReport } {
  const result = [...existingContacts];
  const report: ImportReport = {
    added: 0,
    updated: 0,
    skipped: 0,
    invalid: invalidRowCount,
  };

  for (const inc of incoming) {
    const incNormName = normalizePersian(inc.fullName);
    const incPhoneDigits = new Set(inc.phones.map((p) => normalizePhoneDigits(p.number)).filter(Boolean));

    const existingIdx =
      strategy === 'add_all'
        ? -1
        : result.findIndex((ex) => {
            const samePhone =
              incPhoneDigits.size > 0 &&
              ex.phones.some((p) => incPhoneDigits.has(normalizePhoneDigits(p.number)));
            const sameNameAndOrg =
              normalizePersian(ex.fullName) === incNormName &&
              normalizePersian(ex.organization) === normalizePersian(inc.organization);
            return samePhone || sameNameAndOrg;
          });

    if (existingIdx === -1) {
      result.unshift(inc);
      report.added++;
    } else if (strategy === 'skip') {
      report.skipped++;
    } else if (strategy === 'update') {
      const prev = result[existingIdx];
      const existingDigits = new Set(prev.phones.map((p) => normalizePhoneDigits(p.number)));
      const newPhones = inc.phones.filter((p) => !existingDigits.has(normalizePhoneDigits(p.number)));
      const existingNotes = new Set(prev.notes.map((n) => normalizePersian(n.content)));
      const newNotes = inc.notes.filter((n) => !existingNotes.has(normalizePersian(n.content)));

      result[existingIdx] = {
        ...prev,
        fullName: inc.fullName || prev.fullName,
        organization: inc.organization || prev.organization,
        officeManager: inc.officeManager || prev.officeManager,
        address: inc.address || prev.address,
        jobTitle: inc.jobTitle || prev.jobTitle,
        extension: inc.extension || prev.extension,
        phones: [...prev.phones, ...newPhones],
        notes: [...prev.notes, ...newNotes],
        updatedAt: new Date().toISOString(),
      };
      report.updated++;
    }
  }

  return { contacts: result, report };
}

export interface ExportOptions {
  includeJobTitle: boolean;
  includeOfficeManager: boolean;
  includeAddress: boolean;
  includeExtension: boolean;
  includeNotes: boolean;
  includeStatus: boolean;
  fileNamePrefix?: string;
}

export function exportContactsToExcel(contacts: Contact[], options: ExportOptions): void {
  const rows = contacts.map((contact, idx) => {
    const primaryPhone = contact.phones.find((p) => p.isPrimary) || contact.phones[0];
    const otherPhones = contact.phones
      .filter((p) => p.id !== primaryPhone?.id)
      .map((p) => `${PHONE_TYPE_LABELS[p.type]}: ${p.number}`)
      .join(' ، ');

    const row: Record<string, string | number> = {
      'ردیف': idx + 1,
      'نام و نام خانوادگی': contact.fullName,
      'سازمان': contact.organization || '—',
    };

    if (options.includeJobTitle) {
      row['سمت شغلی'] = contact.jobTitle || '—';
    }
    if (options.includeOfficeManager) {
      row['مسئول دفتر'] = contact.officeManager || '—';
    }
    if (options.includeExtension) {
      row['شماره داخلی'] = contact.extension || '—';
    }

    row['شماره اصلی'] = primaryPhone ? primaryPhone.number : '—';
    row['نوع شماره اصلی'] = primaryPhone ? PHONE_TYPE_LABELS[primaryPhone.type] : '—';
    row['سایر شماره‌ها'] = otherPhones || '—';

    if (options.includeAddress) {
      row['آدرس'] = contact.address || '—';
    }

    if (options.includeNotes) {
      row['یادداشت‌ها'] =
        contact.notes.length > 0
          ? contact.notes
              .map((n) => `[${formatShamsiDate(n.createdAt)}] ${n.content}`)
              .join(' | ')
          : '—';
    }

    if (options.includeStatus) {
      row['وضعیت'] = contact.isArchived ? 'بایگانی‌شده' : contact.isStarred ? 'برگزیده' : 'فعال';
    }

    return row;
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 6 },
    { wch: 24 },
    { wch: 22 },
    ...(options.includeJobTitle ? [{ wch: 22 }] : []),
    ...(options.includeOfficeManager ? [{ wch: 22 }] : []),
    ...(options.includeExtension ? [{ wch: 12 }] : []),
    { wch: 16 },
    { wch: 14 },
    { wch: 30 },
    ...(options.includeAddress ? [{ wch: 38 }] : []),
    ...(options.includeNotes ? [{ wch: 40 }] : []),
    ...(options.includeStatus ? [{ wch: 14 }] : []),
  ];

  const workbook = XLSX.utils.book_new();
  workbook.Workbook = {
    Views: [{ RTL: true }],
  };
  XLSX.utils.book_append_sheet(workbook, worksheet, 'دفترچه تلفن');

  const now = new Date();
  const datePart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const prefix = options.fileNamePrefix || 'telefon-nama-contacts';
  XLSX.writeFile(workbook, `${prefix}-${datePart}.xlsx`);
}
