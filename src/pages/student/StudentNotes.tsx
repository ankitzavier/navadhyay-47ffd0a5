import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import StudentBottomNav from '@/components/StudentBottomNav';
import FloatingChatButton from '@/components/FloatingChatButton';
import { ArrowLeft, Plus, Trash2, Edit2, StickyNote } from 'lucide-react';
import { toast } from 'sonner';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = 'student-notes';

const timeFilters = [
  { key: 'all', label: 'All' },
  { key: 'today', label: 'Today' },
  { key: '1week', label: '1 Week' },
  { key: '2weeks', label: '2 Weeks' },
  { key: 'month', label: 'Month' },
];

const StudentNotes = () => {
  const navigate = useNavigate();
  const [notes, setNotes] = useState<Note[]>([]);
  const [showEditor, setShowEditor] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [form, setForm] = useState({ title: '', content: '' });
  const [activeFilter, setActiveFilter] = useState('all');

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setNotes(JSON.parse(saved));
  }, []);

  const saveNotes = (updated: Note[]) => {
    setNotes(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const filteredNotes = useMemo(() => {
    if (activeFilter === 'all') return notes;
    const now = new Date();
    const cutoff = new Date();
    if (activeFilter === 'today') { cutoff.setHours(0, 0, 0, 0); }
    else if (activeFilter === '1week') { cutoff.setDate(now.getDate() - 7); }
    else if (activeFilter === '2weeks') { cutoff.setDate(now.getDate() - 14); }
    else if (activeFilter === 'month') { cutoff.setMonth(now.getMonth() - 1); }
    return notes.filter(n => new Date(n.updatedAt) >= cutoff);
  }, [notes, activeFilter]);

  const handleSave = () => {
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    if (editingNote) {
      const updated = notes.map(n => n.id === editingNote.id ? { ...n, title: form.title, content: form.content, updatedAt: new Date().toISOString() } : n);
      saveNotes(updated);
      toast.success('Note updated!');
    } else {
      const newNote: Note = { id: crypto.randomUUID(), title: form.title, content: form.content, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      saveNotes([newNote, ...notes]);
      toast.success('Note created!');
    }
    setShowEditor(false);
    setEditingNote(null);
    setForm({ title: '', content: '' });
  };

  const handleEdit = (note: Note) => {
    setEditingNote(note);
    setForm({ title: note.title, content: note.content });
    setShowEditor(true);
  };

  const handleDelete = (id: string) => {
    saveNotes(notes.filter(n => n.id !== id));
    toast.success('Note deleted');
  };

  const openNew = () => {
    setEditingNote(null);
    setForm({ title: '', content: '' });
    setShowEditor(true);
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-lg mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-base font-bold text-foreground flex-1">My Notes 📝</h1>
          <Button size="sm" className="h-8 gap-1" onClick={openNew}><Plus className="w-3.5 h-3.5" /> New</Button>
        </div>
      </div>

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

      <div className="px-4 mt-3 max-w-lg mx-auto">
        {filteredNotes.length === 0 ? (
          <div className="text-center py-16">
            <StickyNote className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">{activeFilter === 'all' ? 'No notes yet' : 'No notes in this period'}</p>
            <p className="text-xs text-muted-foreground mt-1">Tap "New" to create your first note</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredNotes.map(note => (
              <Card key={note.id} className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-1">
                    <h3 className="font-semibold text-sm text-foreground flex-1">{note.title}</h3>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(note)}><Edit2 className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(note.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </div>
                  {note.content && <p className="text-xs text-muted-foreground line-clamp-3">{note.content}</p>}
                  <p className="text-[10px] text-muted-foreground mt-2">{new Date(note.updatedAt).toLocaleDateString('en-IN')}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showEditor} onOpenChange={setShowEditor}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editingNote ? 'Edit Note' : 'New Note'}</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <Input placeholder="Note title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            <Textarea placeholder="Write your note..." value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} rows={6} />
            <Button className="w-full" onClick={handleSave}>{editingNote ? 'Update Note' : 'Save Note'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <FloatingChatButton />
      <StudentBottomNav />
    </div>
  );
};

export default StudentNotes;
