export type PhoneType = 'mobile' | 'office' | 'direct' | 'fax' | 'home' | 'other';

export interface PhoneEntry {
  id: string;
  number: string;
  type: PhoneType;
  isPrimary?: boolean;
}

export interface ContactNote {
  id: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Contact {
  id: string;
  fullName: string;
  organization: string;
  department: string;
  jobTitle: string;
  extension: string;
  phones: PhoneEntry[];
  notes: ContactNote[];
  isStarred: boolean;
  isArchived: boolean;
  archivedAt?: string;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

export interface BackupSnapshot {
  appName: 'telefon-nama';
  schemaVersion: number;
  exportedAt: string;
  contacts: Contact[];
  customOrganizations?: string[];
  customDepartments: string[];
}

export type NavSection =
  | 'contacts'
  | 'starred'
  | 'departments'
  | 'archive'
  | 'pdf'
  | 'excel'
  | 'backup';

export type ViewMode = 'table' | 'grid';

export type SortOption = 'name' | 'organization' | 'department' | 'extension' | 'newest';

export type ExcelColumnRole =
  | 'ignore'
  | 'fullName'
  | 'firstName'
  | 'lastName'
  | 'organization'
  | 'department'
  | 'jobTitle'
  | 'extension'
  | 'phone_mobile'
  | 'phone_office'
  | 'phone_direct'
  | 'phone_fax'
  | 'phone_other'
  | 'note';

export type DuplicateStrategy = 'skip' | 'update' | 'add_all';

export interface ImportReport {
  added: number;
  updated: number;
  skipped: number;
  invalid: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}
