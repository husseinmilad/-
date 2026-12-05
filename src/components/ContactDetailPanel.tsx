import React, { useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Check,
  Copy,
  Edit3,
  Hash,
  MapPin,
  Phone,
  Plus,
  Star,
  StickyNote,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { Contact } from '../types';
import {
  formatPhoneDisplay,
  formatShamsiDate,
  getAvatarTone,
  getInitials,
  PHONE_TYPE_LABELS,
  toPersianDigits,
} from '../utils/persian';

interface ContactDetailPanelProps {
  contact: Contact | null;
  onClose: () => void;
  onEdit: (contact: Contact) => void;
  onToggleStar: (id: string) => void;
  onToggleArchive: (id: string) => void;
  onDeletePermanent: (id: string) => void;
  onCopyText: (text: string, label: string) => void;
  onAddNote: (contactId: string, content: string) => void;
  onUpdateNote: (contactId: string, noteId: string, content: string) => void;
  onDeleteNote: (contactId: string, noteId: string) => void;
}

export const ContactDetailPanel: React.FC<ContactDetailPanelProps> = ({
  contact,
  onClose,
  onEdit,
  onToggleStar,
  onToggleArchive,
  onDeletePermanent,
  onCopyText,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
}) => {
  const [newNoteText, setNewNoteText] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!contact) return null;

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newNoteText.trim();
    if (!trimmed) return;
    onAddNote(contact.id, trimmed);
    setNewNoteText('');
  };

  const handleSaveEditedNote = (noteId: string) => {
    const trimmed = editingNoteText.trim();
    if (!trimmed) return;
    onUpdateNote(contact.id, noteId, trimmed);
    setEditingNoteId(null);
    setEditingNoteText('');
  };

  const hasOfficeManager = Boolean(
    contact.officeManager && contact.officeManager.trim() && contact.officeManager.trim() !== '—'
  );
  const hasAddress = Boolean(contact.address && contact.address.trim());

  return (
    <div className="no-print fixed inset-0 z-40 flex justify-end bg-slate-950/35 backdrop-blur-[1px]">
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <aside
        className="relative w-full max-w-md bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl"
        aria-label="جزئیات مخاطب"
      >
        {/* Top bar */}
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
            <span>پرونده مخاطب</span>
            {contact.isArchived && (
              <>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  در بایگانی
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleStar(contact.id)}
              className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title={contact.isStarred ? 'حذف از برگزیده‌ها' : 'افزودن به برگزیده‌ها'}
            >
              <Star
                className={`w-4 h-4 ${
                  contact.isStarred
                    ? 'fill-amber-400 text-amber-500'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
            </button>
            <button
              type="button"
              onClick={() => onEdit(contact)}
              className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-blue-400 dark:hover:bg-slate-800 transition-colors"
              title="ویرایش مخاطب"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="بستن پنل جزئیات"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Identity Block */}
          <div className="flex items-start gap-4">
            <div
              className={`w-14 h-14 rounded-xl border flex items-center justify-center text-lg font-bold shrink-0 ${getAvatarTone(
                contact.organization || contact.fullName
              )}`}
            >
              {getInitials(contact.fullName)}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
                {contact.fullName}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                {contact.organization && (
                  <span className="font-semibold text-blue-700 dark:text-blue-400">
                    {contact.organization}
                  </span>
                )}
                {contact.organization && contact.jobTitle && (
                  <span aria-hidden="true">·</span>
                )}
                {contact.jobTitle && (
                  <span className="text-slate-700 dark:text-slate-300">
                    {contact.jobTitle}
                  </span>
                )}
              </div>
              <div className="mt-2 text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                آخرین ویرایش: {formatShamsiDate(contact.updatedAt)}
              </div>
            </div>
          </div>

          {/* Office Metadata: Extension, Office Manager & Address */}
          {(contact.extension || hasOfficeManager || hasAddress) && (
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 divide-y divide-slate-200/70 dark:divide-slate-700/60">
              {contact.extension && (
                <div className="flex items-center justify-between py-3 px-4">
                  <div className="flex items-center gap-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Hash className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span>شماره داخلی</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCopyText(contact.extension, `داخلی ${contact.extension}`)}
                    className="inline-flex items-center gap-2 font-mono-num text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                    title="کپی شماره داخلی"
                  >
                    <span dir="ltr">{contact.extension}</span>
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                </div>
              )}

              {hasOfficeManager && (
                <div className="flex items-center justify-between gap-3 py-3 px-4">
                  <div className="flex items-center gap-2.5 text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
                    <UserCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span>مسئول دفتر</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCopyText(contact.officeManager, contact.officeManager)}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-left cursor-pointer"
                    title="کپی نام مسئول دفتر"
                  >
                    <span>{contact.officeManager}</span>
                    <Copy className="w-3 h-3 text-slate-400 shrink-0" />
                  </button>
                </div>
              )}

              {hasAddress && (
                <div className="py-3 px-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>آدرس</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCopyText(contact.address, 'آدرس مخاطب')}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                      title="کپی آدرس"
                    >
                      <Copy className="w-3 h-3" />
                      <span>کپی</span>
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed pr-6">
                    {contact.address}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Phone Numbers Section */}
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                شماره‌های تماس ({toPersianDigits(contact.phones.length)})
              </h4>
            </div>
            {contact.phones.length === 0 ? (
              <p className="text-sm text-slate-400 dark:text-slate-500">
                شماره تلفنی ثبت نشده است.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {contact.phones.map((phone) => (
                  <li
                    key={phone.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div
                        dir="ltr"
                        className="text-sm font-mono-num font-semibold text-slate-900 dark:text-slate-100 text-right"
                      >
                        {formatPhoneDisplay(phone.number)}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{PHONE_TYPE_LABELS[phone.type]}</span>
                        {phone.isPrimary && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                              شماره اصلی
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onCopyText(phone.number, phone.number)}
                        className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-blue-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        title="کپی شماره"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <a
                        href={`tel:${phone.number}`}
                        className="p-2 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-emerald-400 dark:hover:bg-slate-800 transition-colors"
                        title="برقراری تماس"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Notes Section */}
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <h4 className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <StickyNote className="w-3.5 h-3.5" />
                <span>یادداشت‌ها ({toPersianDigits(contact.notes.length)})</span>
              </h4>
            </div>

            {/* Add Note Form */}
            <form onSubmit={handleCreateNote} className="mb-4">
              <textarea
                rows={2}
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
                placeholder="ثبت یادداشت جدید برای این مخاطب (مثلاً پیگیری نامه، زمان پاسخگویی...)"
                className="w-full p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 outline-none resize-none transition-colors"
              />
              <div className="mt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={!newNoteText.trim()}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>ثبت یادداشت</span>
                </button>
              </div>
            </form>

            {/* Notes List */}
            {contact.notes.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-slate-500 py-3">
                هنوز یادداشتی برای این مخاطب ثبت نشده است.
              </p>
            ) : (
              <div className="space-y-3">
                {contact.notes.map((note) => {
                  const isEditing = editingNoteId === note.id;
                  return (
                    <div
                      key={note.id}
                      className="py-3 px-3.5 rounded-lg bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800"
                    >
                      {isEditing ? (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            value={editingNoteText}
                            onChange={(e) => setEditingNoteText(e.target.value)}
                            className="w-full p-2.5 rounded-md bg-white dark:bg-slate-900 border border-blue-400 text-sm text-slate-900 dark:text-slate-100 outline-none resize-none"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingNoteId(null)}
                              className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400"
                            >
                              انصراف
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEditedNote(note.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 text-white text-xs font-medium"
                            >
                              <Check className="w-3 h-3" />
                              <span>ذخیره</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                            {note.content}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                            <span className="tabular-nums">
                              {formatShamsiDate(note.updatedAt || note.createdAt, true)}
                              {note.updatedAt ? ' · ویرایش‌شده' : ''}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingNoteId(note.id);
                                  setEditingNoteText(note.content);
                                }}
                                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                              >
                                ویرایش
                              </button>
                              <span aria-hidden="true">·</span>
                              <button
                                type="button"
                                onClick={() => onDeleteNote(contact.id, note.id)}
                                className="hover:text-red-600 dark:hover:text-red-400 transition-colors"
                              >
                                حذف
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Actions Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 shrink-0 space-y-2.5">
          {confirmDelete ? (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900">
              <span className="text-xs font-medium text-red-700 dark:text-red-300">
                حذف دائم بدون بازگشت انجام شود؟
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-1 rounded text-xs text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800"
                >
                  خیر
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeletePermanent(contact.id);
                    setConfirmDelete(false);
                    onClose();
                  }}
                  className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-xs font-medium"
                >
                  بله، حذف دائم
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onToggleArchive(contact.id)}
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                {contact.isArchived ? (
                  <>
                    <ArchiveRestore className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>بازگردانی از بایگانی</span>
                  </>
                ) : (
                  <>
                    <Archive className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>انتقال به بایگانی</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف دائم</span>
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
