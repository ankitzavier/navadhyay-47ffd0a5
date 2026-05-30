import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Plus, Trash2, ListTodo, ArrowUp, ArrowDown, CalendarIcon } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

type Priority = 'low' | 'med' | 'high';

interface Todo {
  id: string;
  text: string;
  done: boolean;
  priority: Priority;
  dueAt: string | null;
  order: number;
  createdAt: string;
}

const STORAGE_KEY = 'student-todos';

const PRIORITY_OPTS: { key: Priority; label: string; dot: string; border: string }[] = [
  { key: 'low', label: 'Low', dot: 'bg-muted-foreground/40', border: 'border-l-muted-foreground/30' },
  { key: 'med', label: 'Med', dot: 'bg-amber-500', border: 'border-l-amber-500' },
  { key: 'high', label: 'High', dot: 'bg-destructive', border: 'border-l-destructive' },
];

const filters = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'done', label: 'Done' },
  { key: 'today', label: 'Due today' },
];

const haptic = (p: number) => { try { navigator.vibrate?.(p); } catch {} };

const TodoList = ({ searchQuery = '' }: { searchQuery?: string }) => {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [text, setText] = useState('');
  const [priority, setPriority] = useState<Priority>('med');
  const [dueAt, setDueAt] = useState<Date | undefined>();
  const [active, setActive] = useState('all');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setTodos(JSON.parse(raw));
    } catch {}
  }, []);

  const persist = (next: Todo[]) => {
    setTodos(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
  };

  const add = () => {
    if (!text.trim()) return;
    const t: Todo = {
      id: crypto.randomUUID(),
      text: text.trim(),
      done: false,
      priority,
      dueAt: dueAt ? dueAt.toISOString() : null,
      order: Date.now(),
      createdAt: new Date().toISOString(),
    };
    persist([t, ...todos]);
    setText(''); setDueAt(undefined); setPriority('med');
    haptic(20);
    toast.success('Task added');
  };

  const toggle = (id: string) => {
    haptic(15);
    persist(todos.map(t => t.id === id ? { ...t, done: !t.done } : t));
  };
  const del = (id: string) => { persist(todos.filter(t => t.id !== id)); toast.success('Task deleted'); };
  const move = (id: string, dir: -1 | 1) => {
    const idx = todos.findIndex(t => t.id === id);
    if (idx < 0) return;
    const next = [...todos];
    const swap = idx + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    persist(next);
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = todos;
    if (q) list = list.filter(t => t.text.toLowerCase().includes(q));
    if (active === 'pending') list = list.filter(t => !t.done);
    else if (active === 'done') list = list.filter(t => t.done);
    else if (active === 'today') {
      const today = new Date(); today.setHours(0,0,0,0);
      const tmrw = new Date(today); tmrw.setDate(today.getDate() + 1);
      list = list.filter(t => t.dueAt && new Date(t.dueAt) >= today && new Date(t.dueAt) < tmrw);
    }
    return list;
  }, [todos, active, searchQuery]);

  const pending = todos.filter(t => !t.done).length;

  return (
    <div className="space-y-3">
      {/* Add bar */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-3 space-y-2">
          <div className="flex gap-2">
            <Input
              placeholder="Add a task… (e.g. revise physics ch.3)"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') add(); }}
              className="h-9 text-sm"
            />
            <Button size="sm" className="h-9 gap-1" onClick={add}><Plus className="w-3.5 h-3.5" /> Add</Button>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex gap-1">
              {PRIORITY_OPTS.map(p => (
                <button
                  key={p.key}
                  onClick={() => setPriority(p.key)}
                  className={cn(
                    'px-2 py-0.5 rounded-full text-[10px] font-medium border inline-flex items-center gap-1',
                    priority === p.key ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted-foreground'
                  )}
                >
                  <span className={cn('w-1.5 h-1.5 rounded-full', p.dot)} />
                  {p.label}
                </button>
              ))}
            </div>
            <Popover>
              <PopoverTrigger asChild>
                <button className="text-[11px] text-muted-foreground inline-flex items-center gap-1 hover:text-foreground">
                  <CalendarIcon className="w-3 h-3" />
                  {dueAt ? format(dueAt, 'd MMM') : 'Due date'}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={dueAt} onSelect={setDueAt} initialFocus className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>
            {dueAt && (
              <button onClick={() => setDueAt(undefined)} className="text-[10px] text-destructive">clear</button>
            )}
            <span className="text-[10px] text-muted-foreground ml-auto">{pending} pending</span>
          </div>
        </CardContent>
      </Card>

      {/* Filter chips */}
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-2 pb-2">
          {filters.map(f => (
            <button key={f.key} onClick={() => setActive(f.key)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                active === f.key ? 'bg-accent text-accent-foreground shadow-sm' : 'bg-muted text-muted-foreground'
              }`}>
              {f.label}
            </button>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <ListTodo className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">No tasks here</p>
          <p className="text-xs text-muted-foreground mt-1">Add your first task above ⬆️</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((t, idx) => {
            const prio = PRIORITY_OPTS.find(p => p.key === t.priority) || PRIORITY_OPTS[1];
            const overdue = t.dueAt && !t.done && new Date(t.dueAt) < new Date();
            return (
              <Card key={t.id} className={cn('border-0 shadow-sm border-l-4 bg-card', prio.border, t.done && 'opacity-60')}>
                <CardContent className="p-3 flex items-start gap-2">
                  <Checkbox checked={t.done} onCheckedChange={() => toggle(t.id)} className="mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className={cn('text-sm font-medium text-foreground break-words', t.done && 'line-through')}>{t.text}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {t.dueAt && (
                        <span className={cn('text-[10px] inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full',
                          overdue ? 'bg-destructive/10 text-destructive' : 'bg-accent/10 text-accent')}>
                          <CalendarIcon className="w-2.5 h-2.5" /> {format(new Date(t.dueAt), 'd MMM')}
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground">{prio.label}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-0.5 shrink-0">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => move(t.id, -1)} disabled={idx === 0}>
                      <ArrowUp className="w-3 h-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => move(t.id, 1)} disabled={idx === filtered.length - 1}>
                      <ArrowDown className="w-3 h-3" />
                    </Button>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive shrink-0" onClick={() => del(t.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TodoList;
