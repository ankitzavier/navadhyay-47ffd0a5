import { Sparkles, ArrowRight, Loader2 } from 'lucide-react';
import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const SUGGESTIONS = [
  'Library near Patna 800001 under ₹800/mo',
  'PG for girls in Kota with mess',
  'UPSC coaching in Delhi Mukherjee Nagar',
  'Sell my class 12 physics notes',
];

const AISearchBar = ({ autoFocus = false, compact = false }: { autoFocus?: boolean; compact?: boolean }) => {
  const [q, setQ] = useState('');
  const [sending, setSending] = useState(false);
  const navigate = useNavigate();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const query = q.trim();
    if (!query) {
      toast.error('Type a question to begin');
      return;
    }
    setSending(true);
    try {
      localStorage.setItem('pending_ai_query', query);
    } catch {}
    toast.success('Taking you in…');
    setTimeout(() => navigate('/auth'), 250);
  };

  return (
    <div className="w-full">
      <form
        onSubmit={submit}
        className={`group flex items-center gap-2 w-full rounded-full bg-card border border-border shadow-luxe pl-4 pr-1.5 ${
          compact ? 'h-12' : 'h-14'
        } focus-within:border-accent transition-colors`}
      >
        <Sparkles className={`w-4 h-4 text-accent shrink-0 ${sending ? 'animate-pulse' : ''}`} />
        <input
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask Navadhyay AI — library, PG, notes…"
          className="flex-1 bg-transparent outline-none text-sm sm:text-base placeholder:text-muted-foreground/70 min-w-0"
        />
        <button
          type="submit"
          disabled={sending}
          className={`shrink-0 inline-flex items-center justify-center rounded-full bg-gradient-indigo text-accent-foreground ${
            compact ? 'h-9 w-9' : 'h-11 w-11'
          } shadow-soft hover:opacity-90 transition-opacity disabled:opacity-60`}
          aria-label="Ask"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
        </button>
      </form>

      {!compact && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setQ(s)}
              className="text-[11px] sm:text-xs px-3 py-1.5 rounded-full bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors border border-border/60"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default AISearchBar;
