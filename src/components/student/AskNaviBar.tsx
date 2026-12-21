import { Compass, ArrowRight } from 'lucide-react';
import { useState, FormEvent } from 'react';
import NaviAssistant from './NaviAssistant';
import { motion } from 'framer-motion';

interface Props {
  placeholder?: string;
}

const AskNaviBar = ({ placeholder = 'Ask Naina — books, notes, library, hostel…' }: Props) => {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [initial, setInitial] = useState<string | undefined>(undefined);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = q.trim();
    setInitial(text || undefined);
    setOpen(true);
    setQ('');
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-3"
      >
        <form
          onSubmit={submit}
          className="flex items-center gap-2 w-full rounded-2xl bg-gradient-to-r from-accent/10 via-card to-card border border-accent/30 shadow-soft pl-3 pr-1.5 h-12 focus-within:border-accent transition-colors"
        >
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-accent to-accent/70 flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4 text-accent-foreground" />
          </div>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            className="flex-1 bg-transparent outline-hidden text-sm placeholder:text-muted-foreground/80 min-w-0"
          />
          <button
            type="submit"
            className="shrink-0 inline-flex items-center justify-center rounded-xl bg-accent text-accent-foreground h-9 px-3 text-xs font-semibold hover:opacity-90 gap-1"
          >
            Naina <ArrowRight className="w-3 h-3" />
          </button>
        </form>
      </motion.div>
      <NaviAssistant open={open} onClose={() => setOpen(false)} initialQuery={initial} />
    </>
  );
};

export default AskNaviBar;
