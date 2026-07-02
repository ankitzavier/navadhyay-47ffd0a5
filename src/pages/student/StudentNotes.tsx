import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import StudentBottomNav from '@/components/StudentBottomNav';
import FloatingChatButton from '@/components/FloatingChatButton';
import PullToRefreshIndicator from '@/components/PullToRefreshIndicator';
import TodoList from '@/components/student/TodoList';
import NotesStatsStrip from '@/components/student/NotesStatsStrip';
import { ArrowLeft, Plus, Trash2, Edit2, StickyNote, CalendarIcon, Bell, AlertCircle, Tag, X, Search, ListTodo, WifiOff, Share2, FileDown, Paperclip, Image as ImageIcon, Link2, FileText } from 'lucide-react';
import { exportNotesToPdf, type ExportNote } from '@/lib/notesPdf';
import {
  MAX_ATTACHMENTS_PER_NOTE,
  bytesLabel,
  isImageMime,
  makeFileAttachment,
  makeImageAttachment,
  makeLinkAttachment,
  type NoteAttachment,
} from '@/lib/notesAttachments';
import { toast } from 'sonner';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { usePullToRefresh, triggerHaptic } from '@/hooks/usePullToRefresh';

type Priority = 'low' | 'med' | 'high';

interface Note {
  id: string;
  title: string;
  content: string;
  priority: Priority;
  remindAt: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  attachments?: NoteAttachment[];
}

const STORAGE_KEY = 'student-notes';

const timeFilters = [
  { key: 'all', label: 'All' },
  { key: 'today', label: 'Today' },
  { key: '1week', label: '1 Week' },
  { key: '2weeks', label: '2 Weeks' },
  { key: 'month', label: 'Month' },
];

const PRIORITY_OPTS: { key: Priority; label: string; dot: string; ring: string; border: string }[] = [
  { key: 'low',  label: 'Low',    dot: 'bg-muted-foreground/40', ring: 'ring-muted', border: 'border-l-muted-foreground/30' },
  { key: 'med',  label: 'Medium', dot: 'bg-amber-500',           ring: 'ring-amber-500/30', border: 'border-l-amber-500' },
  { key: 'high', label: 'High',   dot: 'bg-destructive',         ring: 'ring-destructive/30', border: 'border-l-destructive' },
];

const PRIORITY_RANK: Record<Priority, number> = { high: 0, med: 1, low: 2 };

const SUGGESTED_TAGS = ['Study', 'Exam', 'Homework', 'Idea', 'Personal', 'Important'];

const normalizeTag = (s: string) => s.trim().replace(/^#+/, '').replace(/\s+/g, '-').toLowerCase();

interface FormState {
  title: string; content: string; priority: Priority;
  remindAt: Date | undefined; tags: string[]; tagInput: string;
  attachments: NoteAttachment[];
}
const blankForm = (): FormState => ({
  title: '', content: '', priority: 'med',
  remindAt: undefined, tags: [], tagInput: '', attachments: [],
});

const StudentNotes = () => {
  const navigate = useNavigate();
  const [notes, setNotes] = useState<Note[]>([]);
  const [showEditor, setShowEditor] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [form, setForm] = useState(blankForm());
  const [activeFilter, setActiveFilter] = useState('all');
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'notes' | 'todos'>(() => {
    try { return (localStorage.getItem('student-view-mode') as 'notes' | 'todos') || 'notes'; } catch { return 'notes'; }
  });
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    const onOn = () => setIsOnline(true);
    const onOff = () => { setIsOnline(false); toast.info('Offline mode — your notes save locally 📴'); };
    window.addEventListener('online', onOn);
    window.addEventListener('offline', onOff);
    return () => { window.removeEventListener('online', onOn); window.removeEventListener('offline', onOff); };
  }, []);

  const switchView = (m: 'notes' | 'todos') => {
    setViewMode(m);
    try { localStorage.setItem('student-view-mode', m); } catch {}
    triggerHaptic(20);
  };


  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved) as Partial<Note>[];
      const upgraded: Note[] = parsed.map((n) => ({
        id: n.id || crypto.randomUUID(),
        title: n.title || '',
        content: n.content || '',
        priority: (n.priority as Priority) || 'med',
        remindAt: n.remindAt ?? null,
        tags: Array.isArray(n.tags) ? n.tags.filter(Boolean).map(String) : [],
        createdAt: n.createdAt || new Date().toISOString(),
        updatedAt: n.updatedAt || n.createdAt || new Date().toISOString(),
        attachments: Array.isArray((n as any).attachments) ? ((n as any).attachments as NoteAttachment[]) : [],
      }));
      setNotes(upgraded);
    } catch { /* corrupt — start fresh */ }
  }, []);

  const saveNotes = (updated: Note[]) => {
    setNotes(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const allTags = useMemo(() => {
    const set = new Set<string>();
    notes.forEach(n => n.tags?.forEach(t => set.add(t)));
    return Array.from(set).sort();
  }, [notes]);

  const sortedNotes = useMemo(() => {
    const now = Date.now();
    return [...notes].sort((a, b) => {
      const aOver = a.remindAt && new Date(a.remindAt).getTime() < now ? 0 : 1;
      const bOver = b.remindAt && new Date(b.remindAt).getTime() < now ? 0 : 1;
      if (aOver !== bOver) return aOver - bOver;
      if (PRIORITY_RANK[a.priority] !== PRIORITY_RANK[b.priority]) {
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [notes]);

  const filteredNotes = useMemo(() => {
    let list = sortedNotes;
    const q = searchQuery.trim().toLowerCase();
    if (q) list = list.filter(n => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.tags?.some(t => t.toLowerCase().includes(q)));
    if (activeTags.length > 0) list = list.filter(n => n.tags?.some(t => activeTags.includes(t)));
    if (activeFilter === 'all') return list;
    const now = new Date();
    const cutoff = new Date();
    if (activeFilter === 'today') { cutoff.setHours(0, 0, 0, 0); }
    else if (activeFilter === '1week') { cutoff.setDate(now.getDate() - 7); }
    else if (activeFilter === '2weeks') { cutoff.setDate(now.getDate() - 14); }
    else if (activeFilter === 'month') { cutoff.setMonth(now.getMonth() - 1); }
    return list.filter(n => new Date(n.updatedAt) >= cutoff);
  }, [sortedNotes, activeFilter, activeTags, searchQuery]);

  const commitTagInput = () => {
    const raw = form.tagInput;
    if (!raw.trim()) return;
    const parts = raw.split(',').map(normalizeTag).filter(Boolean);
    const next = Array.from(new Set([...form.tags, ...parts])).slice(0, 8);
    setForm({ ...form, tags: next, tagInput: '' });
  };

  const toggleSuggested = (t: string) => {
    const tag = normalizeTag(t);
    const exists = form.tags.includes(tag);
    setForm({ ...form, tags: exists ? form.tags.filter(x => x !== tag) : [...form.tags, tag].slice(0, 8) });
  };

  const removeTag = (t: string) => setForm({ ...form, tags: form.tags.filter(x => x !== t) });

  const handleSave = () => {
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    const remindAtISO = form.remindAt ? form.remindAt.toISOString() : null;
    const pendingTags = form.tagInput.trim()
      ? Array.from(new Set([...form.tags, ...form.tagInput.split(',').map(normalizeTag).filter(Boolean)])).slice(0, 8)
      : form.tags;
    if (editingNote) {
      const updated = notes.map(n => n.id === editingNote.id
        ? { ...n, title: form.title, content: form.content, priority: form.priority, remindAt: remindAtISO, tags: pendingTags, attachments: form.attachments, updatedAt: new Date().toISOString() }
        : n);
      saveNotes(updated);
      toast.success('Note updated!');
    } else {
      const newNote: Note = {
        id: crypto.randomUUID(),
        title: form.title,
        content: form.content,
        priority: form.priority,
        remindAt: remindAtISO,
        tags: pendingTags,
        attachments: form.attachments,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      saveNotes([newNote, ...notes]);
      toast.success('Note created!');
    }
    setShowEditor(false);
    setEditingNote(null);
    setForm(blankForm());
  };

  const handleEdit = (note: Note) => {
    setEditingNote(note);
    setForm({
      title: note.title,
      content: note.content,
      priority: note.priority,
      remindAt: note.remindAt ? new Date(note.remindAt) : undefined,
      tags: note.tags || [],
      tagInput: '',
      attachments: note.attachments || [],
    });
    setShowEditor(true);
  };

  // ── Attachment handlers ───────────────────────────────────────────
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const addAttachments = (next: NoteAttachment[]) => {
    if (!next.length) return;
    setForm((prev) => {
      const merged = [...prev.attachments, ...next].slice(0, MAX_ATTACHMENTS_PER_NOTE);
      if (merged.length === MAX_ATTACHMENTS_PER_NOTE && prev.attachments.length + next.length > MAX_ATTACHMENTS_PER_NOTE) {
        toast.info(`Max ${MAX_ATTACHMENTS_PER_NOTE} attachments per note`);
      }
      return { ...prev, attachments: merged };
    });
  };

  const onPickImages = async (files: FileList | null) => {
    if (!files?.length) return;
    const ok: NoteAttachment[] = [];
    for (const f of Array.from(files)) {
      try { ok.push(await makeImageAttachment(f)); } catch { toast.error(`Couldn't add ${f.name}`); }
    }
    addAttachments(ok);
  };

  const onPickFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const ok: NoteAttachment[] = [];
    for (const f of Array.from(files)) {
      const r = await makeFileAttachment(f);
      if ('error' in r) toast.error(r.error);
      else ok.push(r);
    }
    addAttachments(ok);
  };

  const addLink = () => {
    const url = window.prompt('Paste a link (https://…)');
    if (!url) return;
    const label = window.prompt('Label for this link (optional)', '') || undefined;
    const a = makeLinkAttachment(url, label);
    if (!a) { toast.error('Not a valid URL'); return; }
    addAttachments([a]);
  };

  const removeAttachment = (id: string) =>
    setForm((prev) => ({ ...prev, attachments: prev.attachments.filter((a) => a.id !== id) }));




  const handleDelete = (id: string) => {
    saveNotes(notes.filter(n => n.id !== id));
    toast.success('Note deleted');
  };

  const openNew = () => {
    setEditingNote(null);
    setForm(blankForm());
    setShowEditor(true);
  };

  const handleExportOne = async (note: Note, share: boolean) => {
    try {
      const res = await exportNotesToPdf([note as ExportNote], {
        title: note.title || 'Untitled Note',
        subtitle: `A note from your Navadhyay notebook`,
        share,
      });
      toast.success(share && res.shared ? 'Note shared 📤' : `Saved: ${res.filename}`);
    } catch (e) {
      toast.error((e as Error).message || 'Export failed');
    }
  };

  const handleExportAll = async (share: boolean) => {
    if (filteredNotes.length === 0) { toast.error('No notes to export'); return; }
    try {
      const res = await exportNotesToPdf(filteredNotes as ExportNote[], {
        title: 'My Notebook',
        subtitle:
          (searchQuery || activeTags.length || activeFilter !== 'all')
            ? `Filtered selection (${filteredNotes.length} of ${notes.length})`
            : `Complete notebook (${notes.length} notes)`,
        share,
      });
      toast.success(share && res.shared ? 'Notebook shared 📤' : `Saved: ${res.filename}`);
    } catch (e) {
      toast.error((e as Error).message || 'Export failed');
    }
  };

  const handleRefresh = useCallback(async () => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try { setNotes(JSON.parse(saved)); } catch { /* ignore */ }
    }
    triggerHaptic(30);
  }, []);
  const { isRefreshing, pullDistance, threshold } = usePullToRefresh(handleRefresh);

  return (
    <div className="min-h-screen bg-background pb-20">
      <PullToRefreshIndicator pullDistance={pullDistance} isRefreshing={isRefreshing} threshold={threshold} />
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center gap-2 max-w-lg mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-base font-bold text-foreground flex-1 truncate">
            {viewMode === 'notes' ? 'My Notes 📝' : 'To-Do List ✅'}
          </h1>
          {!isOnline && (
            <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600">
              <WifiOff className="w-3 h-3" /> Offline
            </span>
          )}
          {/* Notes ⇄ To-Do switch */}
          <div className="inline-flex rounded-full border border-border bg-muted p-0.5">
            <button
              onClick={() => switchView('notes')}
              aria-label="Notes view"
              className={`px-2.5 py-1 rounded-full transition-all ${viewMode === 'notes' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'}`}
            >
              <StickyNote className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => switchView('todos')}
              aria-label="To-do list view"
              className={`px-2.5 py-1 rounded-full transition-all ${viewMode === 'todos' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'}`}
            >
              <ListTodo className="w-3.5 h-3.5" />
            </button>
          </div>
          {viewMode === 'notes' && (
            <>
              <Button size="sm" className="h-8 gap-1" onClick={openNew}><Plus className="w-3.5 h-3.5" /> New</Button>
            </>
          )}
        </div>
      </div>


      {/* Search bar (shared by both views) */}
      <div className="px-4 mt-3 max-w-lg mx-auto">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={viewMode === 'notes' ? 'Search notes by title, content, or tag…' : 'Search tasks…'}
            className="pl-9 h-9 text-sm"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-muted">
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Stats strip — quick at-a-glance progress */}
      <NotesStatsStrip notes={notes} />

      {viewMode === 'todos' ? (
        <div className="px-4 mt-3 max-w-lg mx-auto">
          <TodoList searchQuery={searchQuery} />
        </div>
      ) : (
      <>
      {/* Time filter chips */}


      <div className="px-4 mt-3 max-w-lg mx-auto">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex gap-2 pb-2">
            {timeFilters.map(f => (
              <button key={f.key} onClick={() => setActiveFilter(f.key)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                  activeFilter === f.key ? 'bg-accent text-accent-foreground shadow-sm' : 'bg-muted text-muted-foreground'
                }`}>
                {f.label}
              </button>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Tag filter chips */}
      {allTags.length > 0 && (
        <div className="px-4 mt-1 max-w-lg mx-auto">
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex gap-2 pb-2 items-center">
              <Tag className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <button
                onClick={() => setActiveTags([])}
                className={`px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all ${
                  activeTags.length === 0 ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground'
                }`}
              >
                All tags
              </button>
              {allTags.map(t => {
                const active = activeTags.includes(t);
                return (
                  <button
                    key={t}
                    onClick={() => setActiveTags(active ? activeTags.filter(x => x !== t) : [...activeTags, t])}
                    className={`px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all ${
                      active ? 'bg-accent text-accent-foreground shadow-sm' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    #{t}
                  </button>
                );
              })}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      )}

      <div className="px-4 mt-3 max-w-lg mx-auto">
        {filteredNotes.length === 0 ? (
          <div className="text-center py-16">
            <StickyNote className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">{searchQuery ? `No notes match "${searchQuery}"` : activeFilter === 'all' ? 'No notes yet' : 'No notes in this period'}</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">Capture ideas, reminders & tasks in one place</p>
            <Button size="sm" onClick={openNew} className="gap-1"><Plus className="w-3.5 h-3.5" /> Create your first note</Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredNotes.map(note => {
              const prio = PRIORITY_OPTS.find(p => p.key === note.priority) || PRIORITY_OPTS[1];
              const isOverdue = note.remindAt && new Date(note.remindAt).getTime() < Date.now();
              return (
                <Card key={note.id} className="border border-border shadow-sm bg-card rounded-2xl">
                  <div className={cn('h-0.5 rounded-t-2xl', prio.dot.replace('bg-', 'bg-'))} aria-hidden />

                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', prio.dot)} aria-hidden />
                        <h3 className="font-semibold text-[15px] text-foreground truncate">{note.title}</h3>
                        {isOverdue && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-destructive font-medium shrink-0">
                            <AlertCircle className="w-3 h-3" /> Due
                          </span>
                        )}
                      </div>
                      <div className="flex gap-0.5 shrink-0">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(note)}><Edit2 className="w-3.5 h-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(note.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div>
                    </div>
                    {note.content && <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{note.content}</p>}
                    {note.attachments && note.attachments.length > 0 && (
                      <div className="flex gap-1.5 mt-2 flex-wrap">
                        {note.attachments.slice(0, 4).map((a) => (
                          a.kind === 'image' || (a.kind === 'file' && isImageMime(a.mime)) ? (
                            <img key={a.id} src={a.url} alt={a.name} loading="lazy"
                              className="w-12 h-12 object-cover rounded-md border border-border" />
                          ) : (
                            <span key={a.id} className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-md bg-muted text-foreground/80 max-w-[140px]">
                              {a.kind === 'link' ? <Link2 className="w-3 h-3 shrink-0" /> : <FileText className="w-3 h-3 shrink-0" />}
                              <span className="truncate">{a.name}</span>
                            </span>
                          )
                        ))}
                        {note.attachments.length > 4 && (
                          <span className="text-[10px] px-2 py-1 rounded-md bg-muted text-muted-foreground">+{note.attachments.length - 4}</span>
                        )}
                      </div>
                    )}
                    {note.tags && note.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {note.tags.map(t => (
                          <button
                            key={t}
                            onClick={() => setActiveTags(activeTags.includes(t) ? activeTags : [...activeTags, t])}
                            className="text-[10px] px-1.5 py-0.5 rounded-full bg-accent/10 text-accent hover:bg-accent/20"
                          >
                            #{t}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      {note.remindAt && (
                        <span className={cn(
                          'inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full',
                          isOverdue ? 'bg-destructive/10 text-destructive' : 'bg-accent/10 text-accent'
                        )}>
                          <Bell className="w-2.5 h-2.5" /> {format(new Date(note.remindAt), 'd MMM, HH:mm')}
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground ml-auto">
                        {format(new Date(note.updatedAt), 'd MMM yyyy')}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
      </>
      )}



      <Dialog open={showEditor} onOpenChange={setShowEditor}>
        <DialogContent className="max-w-2xl p-0 gap-0 rounded-2xl border border-border shadow-sm overflow-hidden">
          <DialogHeader className="px-5 pt-4 pb-3 border-b border-border">
            <DialogTitle className="text-base font-semibold tracking-tight">
              {editingNote ? 'Edit note' : 'New note'}
            </DialogTitle>
          </DialogHeader>

          <div className="max-h-[75vh] overflow-y-auto">
            {/* Composer — borderless title + body */}
            <div className="px-5 pt-4 pb-3">
              <input
                placeholder="Untitled note"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                className="w-full bg-transparent border-0 outline-none text-xl font-semibold tracking-tight placeholder:text-muted-foreground/60 focus:ring-0"
              />
              <textarea
                placeholder="Start writing…"
                value={form.content}
                onChange={e => setForm({ ...form, content: e.target.value })}
                rows={6}
                className="mt-2 w-full bg-transparent border-0 outline-none resize-none text-[15px] leading-relaxed placeholder:text-muted-foreground/60 focus:ring-0"
              />
            </div>

            {/* Dedicated upload strip */}
            <div className="px-5 py-3 border-t border-border bg-muted/30">
              <div className="flex items-center gap-2 flex-wrap">
                <input ref={imageInputRef} type="file" accept="image/*" multiple hidden onChange={(e) => { onPickImages(e.target.files); e.target.value=''; }} />
                <input ref={fileInputRef} type="file" multiple hidden onChange={(e) => { onPickFiles(e.target.files); e.target.value=''; }} />
                <button type="button" onClick={() => imageInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-border bg-card text-xs font-medium text-foreground hover:border-accent/40 transition">
                  <ImageIcon className="w-3.5 h-3.5" /> Image
                </button>
                <button type="button" onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-border bg-card text-xs font-medium text-foreground hover:border-accent/40 transition">
                  <Paperclip className="w-3.5 h-3.5" /> File
                </button>
                <button type="button" onClick={addLink}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-border bg-card text-xs font-medium text-foreground hover:border-accent/40 transition">
                  <Link2 className="w-3.5 h-3.5" /> Link
                </button>
                <span className="ml-auto text-[11px] text-muted-foreground">
                  {form.attachments.length}/{MAX_ATTACHMENTS_PER_NOTE}
                </span>
              </div>
              {form.attachments.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {form.attachments.map((a) => (
                    <span key={a.id} className="inline-flex items-center gap-1 max-w-[200px] text-[11px] px-2 py-1 rounded-lg border border-border bg-card">
                      {a.kind === 'image' || (a.kind === 'file' && isImageMime(a.mime))
                        ? <img src={a.url} alt="" className="w-5 h-5 rounded object-cover" />
                        : a.kind === 'link'
                          ? <Link2 className="w-3 h-3" />
                          : <FileText className="w-3 h-3" />}
                      <span className="truncate">{a.name}</span>
                      {a.size ? <span className="text-muted-foreground">· {bytesLabel(a.size)}</span> : null}
                      <button type="button" onClick={() => removeAttachment(a.id)} className="ml-1 text-muted-foreground hover:text-destructive">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Meta — priority, reminder, tags */}
            <div className="px-5 py-4 border-t border-border space-y-4">
              {/* Priority */}
              <div>
                <p className="text-[11px] font-medium text-muted-foreground mb-1.5">Priority</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {PRIORITY_OPTS.map(p => {
                    const active = form.priority === p.key;
                    return (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => setForm({ ...form, priority: p.key })}
                        className={cn(
                          'h-9 rounded-full text-xs font-medium border transition-all inline-flex items-center justify-center gap-1.5',
                          active
                            ? 'border-accent bg-accent/10 text-accent'
                            : 'border-border text-muted-foreground hover:border-accent/30'
                        )}
                      >
                        <span className={cn('w-2 h-2 rounded-full', p.dot)} />
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reminder */}
              <div>
                <p className="text-[11px] font-medium text-muted-foreground mb-1.5">Remind me on</p>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full h-10 justify-start text-left font-normal text-xs rounded-xl border-border">
                      <CalendarIcon className="w-3.5 h-3.5 mr-2" />
                      {form.remindAt ? format(form.remindAt, 'EEE, d MMM yyyy') : 'Pick a date (optional)'}
                      {form.remindAt && (
                        <span
                          onClick={(e) => { e.stopPropagation(); e.preventDefault(); setForm({ ...form, remindAt: undefined }); }}
                          className="ml-auto text-[10px] text-muted-foreground hover:text-destructive"
                        >
                          Clear
                        </span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={form.remindAt}
                      onSelect={(d) => setForm({ ...form, remindAt: d })}
                      disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))}
                      initialFocus
                      className={cn('p-3 pointer-events-auto')}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Tags */}
              <div>
                <p className="text-[11px] font-medium text-muted-foreground mb-1.5">Tags</p>
                {form.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-1.5">
                    {form.tags.map(t => (
                      <span key={t} className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-accent/10 text-accent">
                        #{t}
                        <button type="button" onClick={() => removeTag(t)} className="hover:text-destructive">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="relative">
                  <Input
                    placeholder="Add tag and press Enter"
                    value={form.tagInput}
                    onChange={e => setForm({ ...form, tagInput: e.target.value })}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commitTagInput(); }
                    }}
                    onBlur={() => setTimeout(commitTagInput, 120)}
                    className="h-9 text-xs rounded-xl"
                  />
                  {(() => {
                    const q = normalizeTag(form.tagInput);
                    if (!q) return null;
                    const matches = allTags.filter(t => t.includes(q) && !form.tags.includes(t)).slice(0, 6);
                    if (matches.length === 0) return null;
                    return (
                      <div className="absolute z-50 left-0 right-0 mt-1 bg-popover border border-border rounded-xl shadow-sm p-1 max-h-40 overflow-auto">
                        {matches.map(t => (
                          <button
                            key={t}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              const next = Array.from(new Set([...form.tags, t])).slice(0, 8);
                              setForm({ ...form, tags: next, tagInput: '' });
                            }}
                            className="w-full text-left text-xs px-2 py-1 rounded-lg hover:bg-accent/10 text-foreground"
                          >
                            #{t}
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                </div>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {SUGGESTED_TAGS.map(t => {
                    const tag = normalizeTag(t);
                    const active = form.tags.includes(tag);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => toggleSuggested(t)}
                        className={cn(
                          'text-[10px] px-2 py-0.5 rounded-full border transition-all',
                          active ? 'bg-accent text-accent-foreground border-accent' : 'border-border text-muted-foreground hover:border-accent/40'
                        )}
                      >
                        #{tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Footer — sticky save */}
          <div className="px-5 py-3 border-t border-border bg-card flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={() => setShowEditor(false)} className="h-9 text-xs">Cancel</Button>
            <Button onClick={handleSave} className="h-9 text-xs px-5 rounded-full">
              {editingNote ? 'Update note' : 'Save note'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* FAB — flat indigo */}
      {viewMode === 'notes' && !showEditor && (
        <button
          onClick={openNew}
          aria-label="New note"
          className="fixed bottom-24 right-5 z-40 w-14 h-14 rounded-full bg-accent text-accent-foreground shadow-md hover:shadow-lg active:scale-95 transition flex items-center justify-center"
        >
          <Plus className="w-6 h-6" strokeWidth={2.5} />
        </button>
      )}


      <FloatingChatButton />
      <StudentBottomNav />
    </div>
  );
};

export default StudentNotes;
