import React, { useState, useEffect } from 'react';
import {
  X,
  StickyNote,
  Save,
  ChevronLeft,
  ChevronRight,
  Clock,
  Calendar,
  Trash2,
  CheckCircle2,
  AlertCircle,
  NotebookPen,
  History
} from 'lucide-react';
import { notesApi } from '../api';

// Helper: format "2026-08" → "August 2026"
function formatMonthYear(my) {
  if (!my) return '';
  const [year, month] = my.split('-');
  return new Date(year, month - 1, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
}

// Helper: get "YYYY-MM" for current month
function currentMonthYear() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

// Helper: get now as readable string "25 Aug 2026, 11:05 AM"
function nowReadable() {
  return new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

export default function MonthlyNoteModal({ isOpen, onClose }) {
  const [note, setNote] = useState(null);
  const [allNotes, setAllNotes] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [entryDateTime, setEntryDateTime] = useState('');
  const [monthYear, setMonthYear] = useState(currentMonthYear());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notification, setNotification] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [isNewMonth, setIsNewMonth] = useState(false);

  const showMsg = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3500);
  };

  const loadNote = async (my) => {
    setLoading(true);
    try {
      const res = await notesApi.getByMonth(my);
      if (res.note && res.exists) {
        setNote(res.note);
        setTitle(res.note.title || '');
        setContent(res.note.content || '');
        setEntryDateTime(res.note.entry_date_time || nowReadable());
        setIsNewMonth(false);
      } else {
        // New month — fresh template
        const label = formatMonthYear(my);
        setNote(null);
        setTitle(`Monthly Meeting & Savings Log — ${label}`);
        setContent('');
        setEntryDateTime(nowReadable());
        setIsNewMonth(true);
      }
    } catch {
      showMsg('Failed to load note.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadAllNotes = async () => {
    try {
      const res = await notesApi.getAll();
      setAllNotes(res.notes || []);
    } catch {}
  };

  useEffect(() => {
    if (isOpen) {
      setMonthYear(currentMonthYear());
      loadNote(currentMonthYear());
      loadAllNotes();
    }
  }, [isOpen]);

  // Navigate months
  const goToPrevMonth = () => {
    const [y, m] = monthYear.split('-').map(Number);
    const d = new Date(y, m - 2, 1);
    const my = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    setMonthYear(my);
    loadNote(my);
  };

  const goToNextMonth = () => {
    const [y, m] = monthYear.split('-').map(Number);
    const d = new Date(y, m, 1);
    const my = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    setMonthYear(my);
    loadNote(my);
  };

  const handleSave = async () => {
    if (!content.trim() && !title.trim()) {
      showMsg('Please write something in the note.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await notesApi.save({
        month_year: monthYear,
        title: title.trim(),
        content: content.trim(),
        entry_date_time: entryDateTime || nowReadable()
      });
      setNote(res.note);
      setIsNewMonth(false);
      showMsg(res.message || 'Note saved!');
      loadAllNotes();
    } catch (err) {
      showMsg(err.message || 'Failed to save note.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!note?.id) return;
    setDeleting(true);
    try {
      await notesApi.delete(note.id);
      setNote(null);
      setTitle(`Monthly Meeting & Savings Log — ${formatMonthYear(monthYear)}`);
      setContent('');
      setEntryDateTime(nowReadable());
      setIsNewMonth(true);
      showMsg('Note deleted.');
      loadAllNotes();
    } catch {
      showMsg('Failed to delete note.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (!isOpen) return null;

  const isCurrent = monthYear === currentMonthYear();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-white/20 flex items-center justify-center">
              <NotebookPen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold">Monthly Notes</h2>
              <p className="text-xs text-amber-100">Write your monthly savings group notes &amp; minutes</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setShowHistory(!showHistory); }}
              className={`p-2 rounded-xl transition-colors ${showHistory ? 'bg-white/30' : 'bg-white/10 hover:bg-white/20'}`}
              title="View all past notes"
            >
              <History className="h-4 w-4" />
            </button>
            <button onClick={onClose} className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Notification */}
        {notification && (
          <div className={`mx-5 mt-4 px-4 py-2.5 rounded-xl flex items-center gap-2 text-xs font-bold shrink-0 ${
            notification.type === 'error'
              ? 'bg-rose-50 border border-rose-200 text-rose-700'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-700'
          }`}>
            {notification.type === 'error'
              ? <AlertCircle className="h-4 w-4 shrink-0" />
              : <CheckCircle2 className="h-4 w-4 shrink-0" />}
            {notification.message}
          </div>
        )}

        {showHistory ? (
          /* ── History Panel ── */
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
              <History className="h-4 w-4 text-amber-500" /> All Monthly Notes
            </h3>
            {allNotes.length === 0 ? (
              <p className="text-center text-slate-400 text-sm py-8">No notes saved yet.</p>
            ) : (
              allNotes.map(n => (
                <button
                  key={n.id}
                  onClick={() => {
                    setMonthYear(n.month_year);
                    setNote(n);
                    setTitle(n.title || '');
                    setContent(n.content || '');
                    setEntryDateTime(n.entry_date_time || '');
                    setIsNewMonth(false);
                    setShowHistory(false);
                  }}
                  className="w-full text-left p-4 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-2xl transition-colors"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-bold text-slate-800">{formatMonthYear(n.month_year)}</span>
                    <span className="text-[11px] text-slate-500 font-mono">{n.entry_date_time}</span>
                  </div>
                  <p className="text-xs text-slate-600 font-medium truncate">{n.title}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{n.content}</p>
                </button>
              ))
            )}
          </div>
        ) : (
          /* ── Note Editor ── */
          <div className="flex-1 overflow-y-auto flex flex-col">
            {/* Month Navigator */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50/60 shrink-0">
              <button
                onClick={goToPrevMonth}
                className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <ChevronLeft className="h-4 w-4 text-slate-600" />
              </button>
              <div className="text-center">
                <span className="text-sm font-extrabold text-slate-800">{formatMonthYear(monthYear)}</span>
                {isCurrent && (
                  <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                    Current Month
                  </span>
                )}
                {isNewMonth && (
                  <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold">
                    New Note
                  </span>
                )}
              </div>
              <button
                onClick={goToNextMonth}
                className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <ChevronRight className="h-4 w-4 text-slate-600" />
              </button>
            </div>

            {loading ? (
              <div className="flex-1 flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-4 border-amber-400 border-t-transparent"></div>
              </div>
            ) : (
              <div className="flex-1 p-5 space-y-4">
                {/* Date & Time row */}
                <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                  <div className="flex-1">
                    <label className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block mb-0.5">
                      Entry Date &amp; Time
                    </label>
                    <input
                      type="text"
                      value={entryDateTime}
                      onChange={(e) => setEntryDateTime(e.target.value)}
                      className="w-full bg-transparent text-xs font-semibold text-amber-900 focus:outline-none"
                      placeholder="e.g. 25 Aug 2026, 11:00 AM"
                    />
                  </div>
                  <button
                    onClick={() => setEntryDateTime(nowReadable())}
                    title="Set to current date & time"
                    className="text-[10px] font-bold text-amber-600 hover:text-amber-800 bg-amber-100 hover:bg-amber-200 px-2 py-1 rounded-lg transition-colors shrink-0"
                  >
                    Now
                  </button>
                </div>

                {/* Note Title */}
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                    Note Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white transition-all"
                    placeholder="e.g. August 2026 – Monthly Meeting Minutes"
                  />
                </div>

                {/* Note Content */}
                <div className="flex-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                    Notes / Minutes
                  </label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={10}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white transition-all resize-none leading-relaxed font-medium"
                    placeholder={`Write your monthly group notes here...\n\nExample:\n• Total savings collected this month: ₹...\n• Members who paid: ...\n• Pending members: ...\n• Emergency aid given to: ...\n• Next meeting date: ...\n• Other decisions made: ...`}
                  />
                </div>

                {/* Saved info */}
                {note?.updated_at && (
                  <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Calendar className="h-3 w-3" />
                    Last saved: {note.updated_at?.replace('T', ' ').slice(0, 16)} IST
                    {note.author_name && ` · by ${note.author_name}`}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer Buttons */}
        {!showHistory && (
          <div className="p-4 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between gap-3 shrink-0">
            <div>
              {note?.id && (
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deleting ? 'Deleting...' : 'Delete Note'}
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-200 hover:bg-slate-300 rounded-xl transition-colors"
              >
                Close
              </button>
              <button
                onClick={handleSave}
                disabled={saving || loading}
                className="flex items-center gap-2 px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-md shadow-amber-300/30 transition-all disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : note?.id ? 'Update Note' : 'Save Note'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
