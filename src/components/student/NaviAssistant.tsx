import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Compass, Send, Loader2, ArrowRight, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { supabase } from '@/integrations/supabase/client';

type Msg = { role: 'user' | 'assistant'; content: string };

const SUGGESTIONS = [
  '📚 Class 12 physics notes ₹200 ke andar',
  '🏛️ Library near me under ₹800/mo',
  '🏠 Best PG in my city',
  '🎯 UPSC coaching kit suggest karo',
];

interface Props {
  open: boolean;
  onClose: () => void;
  initialQuery?: string;
}

const NaviAssistant = ({ open, onClose, initialQuery }: Props) => {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);
  const firedInitial = useRef(false);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, busy]);

  useEffect(() => {
    if (open && initialQuery && !firedInitial.current) {
      firedInitial.current = true;
      send(initialQuery);
    }
    if (!open) firedInitial.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialQuery]);

  const parseGo = (text: string): { clean: string; path?: string; label?: string } => {
    const m = text.match(/\[GO:([^\]]+)\]\s*([^\n]+)\s*$/);
    if (!m) return { clean: text };
    return { clean: text.slice(0, m.index).trim(), path: m[1].trim(), label: m[2].trim() };
  };

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || busy) return;
    setInput('');
    const next: Msg[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setBusy(true);

    try {
      // Forward the user's session token so the edge function can build personal context.
      const { data: { session } } = await supabase.auth.getSession();
      const authToken = session?.access_token || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/navi-chat`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ messages: next }),
      });

      if (!resp.ok || !resp.body) {
        const fallback =
          resp.status === 429 ? 'Bahut requests — thodi der me try karo.' :
          resp.status === 402 ? 'AI temporarily unavailable.' :
          'Kuch gadbad ho gayi. Try again.';
        setMessages(m => [...m, { role: 'assistant', content: fallback }]);
        setBusy(false);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      let acc = '';
      setMessages(m => [...m, { role: 'assistant', content: '' }]);

      let done = false;
      while (!done) {
        const { done: d, value } = await reader.read();
        if (d) break;
        buf += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buf.indexOf('\n')) !== -1) {
          let line = buf.slice(0, idx);
          buf = buf.slice(idx + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (!line || line.startsWith(':') || !line.startsWith('data: ')) continue;
          const json = line.slice(6).trim();
          if (json === '[DONE]') { done = true; break; }
          try {
            const p = JSON.parse(json);
            const delta = p.choices?.[0]?.delta?.content as string | undefined;
            if (delta) {
              acc += delta;
              setMessages(m => m.map((msg, i) => (i === m.length - 1 ? { ...msg, content: acc } : msg)));
            }
          } catch {
            buf = line + '\n' + buf;
            break;
          }
        }
      }
    } catch {
      setMessages(m => [...m, { role: 'assistant', content: 'Network error. Connection check karo.' }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-foreground/40 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="fixed z-[81] left-0 right-0 bottom-0 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[440px] sm:rounded-2xl rounded-t-3xl bg-card border border-border shadow-2xl flex flex-col max-h-[88vh]"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-gradient-to-r from-accent/10 via-transparent to-transparent">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-accent/60 flex items-center justify-center shadow-soft">
                  <Compass className="w-5 h-5 text-accent-foreground" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground leading-tight flex items-center gap-1.5">
                    Navi <Sparkles className="w-3 h-3 text-accent" />
                  </p>
                  <p className="text-[10px] text-muted-foreground">Marketplace shopping assistant</p>
                </div>
              </div>
              <button onClick={onClose} className="p-1.5 -mr-1 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[280px]">
              {messages.length === 0 && (
                <div className="space-y-3">
                  <div className="p-3 rounded-2xl bg-muted/50 text-sm text-foreground">
                    Namaste! 🧭 Main <span className="font-semibold">Navi</span> hun — books, notes, coaching kit, library ya PG dhundhne me madad karunga. Try karo:
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {SUGGESTIONS.map(s => (
                      <button
                        key={s}
                        onClick={() => send(s)}
                        className="text-left text-xs px-3 py-2 rounded-xl bg-secondary/60 hover:bg-secondary text-foreground border border-border/60 transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, i) => {
                if (m.role === 'user') {
                  return (
                    <div key={i} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-br-md px-3.5 py-2 text-sm bg-accent text-accent-foreground">
                        {m.content}
                      </div>
                    </div>
                  );
                }
                const { clean, path, label } = parseGo(m.content);
                return (
                  <div key={i} className="flex justify-start">
                    <div className="max-w-[88%] space-y-2">
                      <div className="rounded-2xl rounded-bl-md px-3.5 py-2 text-sm bg-muted text-foreground">
                        <div className="prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1 dark:prose-invert">
                          <ReactMarkdown>{clean || '…'}</ReactMarkdown>
                        </div>
                      </div>
                      {path && label && (
                        <button
                          onClick={() => { onClose(); navigate(path); }}
                          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-accent text-accent-foreground hover:opacity-90"
                        >
                          {label} <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {busy && messages[messages.length - 1]?.role === 'user' && (
                <div className="flex justify-start">
                  <div className="bg-muted text-foreground rounded-2xl rounded-bl-md px-3.5 py-2 text-sm">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  </div>
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => { e.preventDefault(); send(); }}
              className="p-3 border-t border-border flex items-center gap-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Navi se puchho — kya dhundh rahe ho?"
                className="flex-1 bg-muted rounded-full px-4 h-10 text-sm outline-none border border-transparent focus:border-accent transition-colors"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="h-10 w-10 rounded-full bg-accent text-accent-foreground flex items-center justify-center disabled:opacity-50"
                aria-label="Send"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default NaviAssistant;
