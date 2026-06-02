import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { StickyNote, ListTodo, Paperclip, AlertCircle } from 'lucide-react';

interface NoteLike {
  id: string;
  priority?: 'low' | 'med' | 'high';
  attachments?: { kind: string }[];
}

interface TodoLike {
  id: string;
  done: boolean;
}

const TODO_KEY = 'student-todos';

/**
 * Compact metrics strip for the Notes page.
 * Shows: notes count, high-priority count, attachment count,
 * and tasks-done / total with a thin progress bar.
 */
const NotesStatsStrip = ({ notes }: { notes: NoteLike[] }) => {
  const [todos, setTodos] = useState<TodoLike[]>([]);

  // Read todos from localStorage and stay in sync across tabs
  useEffect(() => {
    const read = () => {
      try {
        const raw = localStorage.getItem(TODO_KEY);
        setTodos(raw ? (JSON.parse(raw) as TodoLike[]) : []);
      } catch {
        setTodos([]);
      }
    };
    read();
    const onStorage = (e: StorageEvent) => { if (e.key === TODO_KEY) read(); };
    window.addEventListener('storage', onStorage);
    // Light polling so same-tab edits also refresh the strip
    const id = window.setInterval(read, 1500);
    return () => { window.removeEventListener('storage', onStorage); window.clearInterval(id); };
  }, []);

  const stats = useMemo(() => {
    const high = notes.filter((n) => n.priority === 'high').length;
    const att = notes.reduce((s, n) => s + (n.attachments?.length || 0), 0);
    const done = todos.filter((t) => t.done).length;
    return { total: notes.length, high, att, done, todoTotal: todos.length };
  }, [notes, todos]);

  const pct = stats.todoTotal > 0 ? Math.round((stats.done / stats.todoTotal) * 100) : 0;

  return (
    <div className="px-4 mt-3 max-w-lg mx-auto">
      <div className="rounded-2xl bg-gradient-to-br from-primary/10 via-accent/5 to-transparent border border-border/60 p-3">
        <div className="grid grid-cols-4 gap-2 text-center">
          <Stat icon={<StickyNote className="w-3.5 h-3.5" />} label="Notes" value={stats.total} tone="text-foreground" />
          <Stat icon={<AlertCircle className="w-3.5 h-3.5" />} label="High" value={stats.high} tone="text-destructive" />
          <Stat icon={<Paperclip className="w-3.5 h-3.5" />} label="Attach" value={stats.att} tone="text-blue-600" />
          <Stat icon={<ListTodo className="w-3.5 h-3.5" />} label="Tasks" value={`${stats.done}/${stats.todoTotal}`} tone="text-emerald-600" />
        </div>
        {stats.todoTotal > 0 && (
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
              <span>Task progress</span>
              <span className="font-semibold text-foreground">{pct}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const Stat = ({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: number | string; tone: string }) => (
  <div className="flex flex-col items-center gap-0.5">
    <span className={`inline-flex items-center gap-1 ${tone}`}>{icon}<span className="text-sm font-bold tabular-nums">{value}</span></span>
    <span className="text-[10px] text-muted-foreground">{label}</span>
  </div>
);

export default NotesStatsStrip;
