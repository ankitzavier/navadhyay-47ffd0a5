import { MessageCircle, X, Sparkles, Send, Loader2, UserPlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from '@/lib/router-compat';
import ReactMarkdown from 'react-markdown';

type Msg = { role: 'user' | 'assistant'; content: string };

const SYSTEM_PROMPT = `You are Navadhyay's friendly pre-signup assistant.
Navadhyay is a mobile-first Indian SaaS that helps students discover libraries, hostels, PGs and coaching, track study, and earn side income; and helps owners run their place with QR attendance, billing and analytics.
Answer FAQs about pricing, signup, what students/owners can do, supported cities, languages (Hindi+English mix is fine), privacy, and how to get started. Keep replies short, friendly, and useful. If a feature needs an account, say so and suggest signing up.`;

const SUGGESTIONS = [
  'What is Navadhyay?',
  'Is it free for students?',
  'How does library QR attendance work?',
  'Can I earn money as a student?',
];

const FloatingAIButton = () => {
  const [open, setOpen] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setShowHint(true), 1200);
    const t2 = setTimeout(() => setShowHint(false), 6000);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, []);

  useEffect(() => {
    let io: IntersectionObserver | null = null;
    let cancelled = false;
    const attach = () => {
      if (cancelled) return;
      const hero = document.getElementById('hero-ai');
      if (!hero) { window.setTimeout(attach, 200); return; }
      try {
        io = new IntersectionObserver(([e]) => setHidden(!!e?.isIntersecting), { threshold: 0.1 });
        io.observe(hero);
      } catch {}
    };
    attach();
    return () => { cancelled = true; if (io) io.disconnect(); };
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, busy]);

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || busy) return;
    setInput('');
    const next: Msg[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setBusy(true);

    try {
      const CHAT_URL = `${import.meta.env["VITE_SUPABASE_URL"]}/functions/v1/ai-chat`;
      const resp = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"]}`,
        },
        body: JSON.stringify({
          messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...next],
        }),
      });

      if (!resp.ok || !resp.body) {
        if (resp.status === 429) {
          setMessages(m => [...m, { role: 'assistant', content: 'Too many requests. Please try again in a moment.' }]);
        } else if (resp.status === 402) {
          setMessages(m => [...m, { role: 'assistant', content: 'AI service is temporarily unavailable. Please try again later.' }]);
        } else {
          setMessages(m => [...m, { role: 'assistant', content: 'Sorry, something went wrong. Please try again.' }]);
        }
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
    } catch (e) {
      console.error(e);
      setMessages(m => [...m, { role: 'assistant', content: 'Network error. Please check your connection.' }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[70] bg-foreground/40 backdrop-blur-xs"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              className="fixed z-[71] left-3 right-3 bottom-3 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[440px] rounded-2xl bg-card border border-border shadow-luxe flex flex-col max-h-[80vh]"
            >
              <div className="flex items-start justify-between p-4 border-b border-border">
                <div>
                  <div className="flex items-center gap-2 text-accent text-[0.65rem] uppercase tracking-[0.3em]">
                    <Sparkles className="w-3 h-3" /> Navadhyay AI
                  </div>
                  <div className="font-display italic text-lg mt-1 leading-tight">Ask anything — no signup needed.</div>
                </div>
                <button onClick={() => setOpen(false)} className="p-1 -m-1 text-muted-foreground hover:text-foreground" aria-label="Close">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[240px]">
                {messages.length === 0 && (
                  <div className="space-y-3">
                    <p className="text-xs text-muted-foreground">Try one of these:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {SUGGESTIONS.map(s => (
                        <button
                          key={s}
                          onClick={() => send(s)}
                          className="text-[11px] px-3 py-1.5 rounded-full bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground border border-border/60 transition-colors"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                      m.role === 'user'
                        ? 'bg-gradient-indigo text-accent-foreground rounded-br-md'
                        : 'bg-secondary/70 text-foreground rounded-bl-md'
                    }`}>
                      {m.role === 'assistant' ? (
                        <div className="prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1 dark:prose-invert">
                          <ReactMarkdown>{m.content || '…'}</ReactMarkdown>
                        </div>
                      ) : m.content}
                    </div>
                  </div>
                ))}
                {busy && messages[messages.length - 1]?.role === 'user' && (
                  <div className="flex justify-start">
                    <div className="bg-secondary/70 text-foreground rounded-2xl rounded-bl-md px-3.5 py-2 text-sm">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    </div>
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => { e.preventDefault(); send(); }}
                className="p-3 border-t border-border flex items-center gap-2"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about libraries, PGs, signup…"
                  className="flex-1 bg-secondary/40 rounded-full px-4 h-10 text-sm outline-hidden border border-transparent focus:border-accent transition-colors"
                />
                <button
                  type="submit"
                  disabled={busy || !input.trim()}
                  className="h-10 w-10 rounded-full bg-gradient-indigo text-accent-foreground flex items-center justify-center disabled:opacity-50"
                  aria-label="Send"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>

              {messages.length > 0 && (
                <button
                  onClick={() => { setOpen(false); navigate('/auth'); }}
                  className="mx-3 mb-3 inline-flex items-center justify-center gap-1.5 text-[11px] text-accent hover:underline"
                >
                  <UserPlus className="w-3 h-3" /> Sign up to unlock the full app
                </button>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!hidden && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            className="fixed z-[60] right-4 bottom-4 sm:right-6 sm:bottom-6 flex items-end gap-2"
          >
            <AnimatePresence>
              {showHint && !open && (
                <motion.div
                  initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}
                  className="mb-1 mr-1 hidden sm:block bg-card border border-border rounded-full px-3 py-1.5 text-xs shadow-soft"
                >
                  Ask anything — no signup →
                </motion.div>
              )}
            </AnimatePresence>

            <button
              onClick={() => setOpen(true)}
              className="relative h-14 w-14 rounded-full bg-gradient-indigo text-accent-foreground shadow-luxe flex items-center justify-center"
              aria-label="Open AI assistant"
            >
              <span className="absolute inset-0 rounded-full bg-accent/40 animate-ping" />
              <MessageCircle className="w-6 h-6 relative" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default FloatingAIButton;
