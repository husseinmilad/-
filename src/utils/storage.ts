import { BackupSnapshot, Contact, PhoneEntry, PhoneType } from '../types';
import {
  SAMPLE_CONTACTS,
  SAMPLE_DEPARTMENTS,
  SAMPLE_ORGANIZATIONS,
} from '../data/sampleContacts';
import { createId, normalizePersian, normalizePhoneDigits } from './persian';

const STORAGE_KEY_CONTACTS = 'telefon_nama_contacts_v1';
const STORAGE_KEY_ORGANIZATIONS = 'telefon_nama_organizations_v1';
const STORAGE_KEY_DEPARTMENTS = 'telefon_nama_departments_v1';
const STORAGE_KEY_THEME = 'telefon_nama_theme_v1';
const STORAGE_KEY_LAST_BACKUP = 'telefon_nama_last_backup_v1';

export const CURRENT_SCHEMA_VERSION = 2;

export interface LoadedState {
  contacts: Contact[];
  customOrganizations: string[];
  customDepartments: string[];
  lastBackupAt: string | null;
}

const SAMPLE_ORG_BY_ID = new Map(SAMPLE_CONTACTS.map((c) => [c.id, c.organization]));

export function loadAppState(): LoadedState {
  try {
    const rawContacts = localStorage.getItem(STORAGE_KEY_CONTACTS);
    const rawOrganizations = localStorage.getItem(STORAGE_KEY_ORGANIZATIONS);
    const rawDepartments = localStorage.getItem(STORAGE_KEY_DEPARTMENTS);
    const lastBackupAt = localStorage.getItem(STORAGE_KEY_LAST_BACKUP);

    if (rawContacts === null) {
      localStorage.setItem(STORAGE_KEY_CONTACTS, JSON.stringify(SAMPLE_CONTACTS));
      localStorage.setItem(
        STORAGE_KEY_ORGANIZATIONS,
        JSON.stringify(SAMPLE_ORGANIZATIONS)
      );
      localStorage.setItem(STORAGE_KEY_DEPARTMENTS, JSON.stringify(SAMPLE_DEPARTMENTS));
      return {
        contacts: SAMPLE_CONTACTS,
        customOrganizations: SAMPLE_ORGANIZATIONS,
        customDepartments: SAMPLE_DEPARTMENTS,
        lastBackupAt: null,
      };
    }

    const parsedContacts = JSON.parse(rawContacts);
    const contacts: Contact[] = Array.isArray(parsedContacts)
      ? parsedContacts.map((c: Contact) => ({
          ...c,
          organization:
            typeof c.organization === 'string' && c.organization.trim()
              ? c.organization
              : c.isSample && SAMPLE_ORG_BY_ID.has(c.id)
              ? SAMPLE_ORG_BY_ID.get(c.id) || ''
              : '',
        }))
      : [];

    const parsedOrgs = rawOrganizations
      ? JSON.parse(rawOrganizations)
      : contacts.some((c) => c.isSample)
      ? SAMPLE_ORGANIZATIONS
      : [];
    const parsedDepts = rawDepartments ? JSON.parse(rawDepartments) : [];

    return {
      contacts,
      customOrganizations: Array.isArray(parsedOrgs) ? parsedOrgs : [],
      customDepartments: Array.isArray(parsedDepts) ? parsedDepts : [],
      lastBackupAt,
    };
  } catch {
    return {
      contacts: SAMPLE_CONTACTS,
      customOrganizations: SAMPLE_ORGANIZATIONS,
      customDepartments: SAMPLE_DEPARTMENTS,
      lastBackupAt: null,
    };
  }
}

export function saveContacts(contacts: Contact[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_CONTACTS, JSON.stringify(contacts));
  } catch {
    // Storage quota exceeded or unavailable
  }
}

export function saveOrganizations(organizations: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_ORGANIZATIONS, JSON.stringify(organizations));
  } catch {
    // Ignore storage write failure
  }
}

export function saveDepartments(departments: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_DEPARTMENTS, JSON.stringify(departments));
  } catch {
    // Ignore storage write failure
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_THEME);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(STORAGE_KEY_THEME, theme);
  } catch {
    // Ignore
  }
}

export function markBackupTimestamp(): string {
  const iso = new Date().toISOString();
  try {
    localStorage.setItem(STORAGE_KEY_LAST_BACKUP, iso);
  } catch {
    // Ignore
  }
  return iso;
}

export function createBackupFile(
  contacts: Contact[],
  customOrganizations: string[],
  customDepartments: string[]
): string {
  const exportedAt = markBackupTimestamp();
  const snapshot: BackupSnapshot = {
    appName: 'telefon-nama',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt,
    contacts,
    customOrganizations,
    customDepartments,
  };

  const json = JSON.stringify(snapshot, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const now = new Date();
  const datePart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  const link = document.createElement('a');
  link.href = url;
  link.download = `telefon-nama-backup-${datePart}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return exportedAt;
}

const VALID_PHONE_TYPES: PhoneType[] = ['mobile', 'office', 'direct', 'fax', 'home', 'other'];

function sanitizeContact(raw: unknown): Contact | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const fullName = typeof obj.fullName === 'string' ? obj.fullName.trim() : '';
  if (!fullName) return null;

  const rawPhones = Array.isArray(obj.phones) ? obj.phones : [];
  const phones: PhoneEntry[] = rawPhones
    .map((p): PhoneEntry | null => {
      if (!p || typeof p !== 'object') return null;
      const po = p as Record<string, unknown>;
      const num = typeof po.number === 'string' ? po.number.trim() : '';
      if (!num) return null;
      const type = VALID_PHONE_TYPES.includes(po.type as PhoneType)
        ? (po.type as PhoneType)
        : 'mobile';
      return {
        id: typeof po.id === 'string' && po.id ? po.id : createId('ph'),
        number: num,
        type,
        isPrimary: Boolean(po.isPrimary),
      };
    })
    .filter((p): p is PhoneEntry => p !== null);

  if (phones.length > 0 && !phones.some((p) => p.isPrimary)) {
    phones[0].isPrimary = true;
  }

  const rawNotes = Array.isArray(obj.notes) ? obj.notes : [];
  const notes = rawNotes
    .map((n) => {
      if (!n || typeof n !== 'object') return null;
      const no = n as Record<string, unknown>;
      const content = typeof no.content === 'string' ? no.content.trim() : '';
      if (!content) return null;
      return {
        id: typeof no.id === 'string' && no.id ? no.id : createId('nt'),
        content,
        createdAt: typeof no.createdAt === 'string' ? no.createdAt : new Date().toISOString(),
        updatedAt: typeof no.updatedAt === 'string' ? no.updatedAt : undefined,
      };
    })
    .filter((n): n is NonNullable<typeof n> => n !== null);

  const nowIso = new Date().toISOString();
  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : createId('ct'),
    fullName,
    organization: typeof obj.organization === 'string' ? obj.organization.trim() : '',
    department: typeof obj.department === 'string' ? obj.department.trim() : '',
    jobTitle: typeof obj.jobTitle === 'string' ? obj.jobTitle.trim() : '',
    extension: typeof obj.extension === 'string' ? obj.extension.trim() : '',
    phones,
    notes,
    isStarred: Boolean(obj.isStarred),
    isArchived: Boolean(obj.isArchived),
    archivedAt: typeof obj.archivedAt === 'string' ? obj.archivedAt : undefined,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : nowIso,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : nowIso,
    isSample: Boolean(obj.isSample),
  };
}

export interface ParsedBackupResult {
  valid: boolean;
  error?: string;
  snapshot?: BackupSnapshot;
}

export function parseBackupJson(rawText: string): ParsedBackupResult {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: 'ساختار فایل JSON معتبر نیست.' };
    }

    const rawList = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.contacts)
      ? parsed.contacts
      : null;

    if (!rawList) {
      return {
        valid: false,
        error: 'این فایل شامل فهرست مخاطبین معتبر سامانه تلفن‌نما نیست.',
      };
    }

    const contacts: Contact[] = (rawList as unknown[])
      .map(sanitizeContact)
      .filter((c: Contact | null): c is Contact => c !== null);

    if (contacts.length === 0 && rawList.length > 0) {
      return {
        valid: false,
        error: 'هیچ رکورد مخاطب معتبری در فایل پشتیبان شناسایی نشد.',
      };
    }

    const customOrganizations = Array.isArray(parsed.customOrganizations)
      ? parsed.customOrganizations.filter(
          (o: unknown): o is string => typeof o === 'string' && o.trim().length > 0
        )
      : [];

    const customDepartments = Array.isArray(parsed.customDepartments)
      ? parsed.customDepartments.filter(
          (d: unknown): d is string => typeof d === 'string' && d.trim().length > 0
        )
      : [];

    return {
      valid: true,
      snapshot: {
        appName: 'telefon-nama',
        schemaVersion: typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 1,
        exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
        contacts,
        customOrganizations,
        customDepartments,
      },
    };
  } catch {
    return {
      valid: false,
      error: 'خطا در خواندن فایل؛ لطفاً مطمئن شوید فایل پشتیبان JSON سالم است.',
    };
  }
}

export function mergeContactsFromBackup(
  existing: Contact[],
  incoming: Contact[]
): { merged: Contact[]; addedCount: number; updatedCount: number } {
  const result = [...existing];
  let addedCount = 0;
  let updatedCount = 0;

  for (const item of incoming) {
    const itemName = normalizePersian(item.fullName);
    const itemPhones = new Set(item.phones.map((p) => normalizePhoneDigits(p.number)).filter(Boolean));

    const matchIndex = result.findIndex((ex) => {
      if (ex.id === item.id) return true;
      const sameName = normalizePersian(ex.fullName) === itemName;
      if (!sameName) return false;
      if (itemPhones.size === 0) return true;
      return ex.phones.some((p) => itemPhones.has(normalizePhoneDigits(p.number)));
    });

    if (matchIndex === -1) {
      result.unshift({ ...item, id: createId('ct') });
      addedCount++;
    } else {
      const prev = result[matchIndex];
      const existingPhoneDigits = new Set(prev.phones.map((p) => normalizePhoneDigits(p.number)));
      const extraPhones = item.phones.filter(
        (p) => !existingPhoneDigits.has(normalizePhoneDigits(p.number))
      );
      const existingNoteTexts = new Set(prev.notes.map((n) => normalizePersian(n.content)));
      const extraNotes = item.notes.filter(
        (n) => !existingNoteTexts.has(normalizePersian(n.content))
      );

      result[matchIndex] = {
        ...prev,
        organization: prev.organization || item.organization,
        department: prev.department || item.department,
        jobTitle: prev.jobTitle || item.jobTitle,
        extension: prev.extension || item.extension,
        phones: [...prev.phones, ...extraPhones],
        notes: [...prev.notes, ...extraNotes],
        updatedAt: new Date().toISOString(),
      };
      updatedCount++;
    }
  }

  return { merged: result, addedCount, updatedCount };
}
