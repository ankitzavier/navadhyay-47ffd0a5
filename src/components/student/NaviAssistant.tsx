import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Compass, Send, Loader2, ArrowRight, Sparkles, Plus, History, MessageSquarePlus, ImagePlus } from 'lucide-react';
import { useNavigate } from '@/lib/router-compat';
import ReactMarkdown from 'react-markdown';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

type Msg = { role: 'user' | 'assistant'; content: string };
type ChatSession = { id: string; title: string; messages: Msg[]; updated_at: number };

const SUGGESTIONS = [
  '📚 Class 12 physics notes ₹200 ke andar',
  '🏛️ Library near me under ₹800/mo',
  '🏠 Best PG in my city',
  '🎯 UPSC books suggest karo',
];

const HISTORY_KEY = 'navadhyay_naina_history_v1';

interface Props {
  open: boolean;
  onClose: () => void;
  initialQuery?: string;
}

const NaviAssistant = ({ open, onClose, initialQuery }: Props) => {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<ChatSession[]>([]);
  const [currentId, setCurrentId] = useState<string>(() => crypto.randomUUID());
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const firedInitial = useRef(false);

  // Load history once
  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw) setHistory(JSON.parse(raw));
    } catch {}
  }, []);

  // Persist current chat into history (debounced via messages change)
  useEffect(() => {
    if (messages.length === 0) return;
    const title = messages.find(m => m.role === 'user')?.content.slice(0, 60) || 'New chat';
    setHistory(prev => {
      const others = prev.filter(s => s.id !== currentId);
      const next = [{ id: currentId, title, messages, updated_at: Date.now() }, ...others].slice(0, 30);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, [messages, currentId]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, busy]);

  useEffect(() => {
    if (open && initialQuery && !firedInitial.current) {
      firedInitial.current = true;
      send(initialQuery);
    }
    if (!open) firedInitial.current = false;
    if (open) {
      // Land directly on the composer so the user can type / paste immediately
      setTimeout(() => inputRef.current?.focus(), 60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialQuery]);

  const newChat = () => {
    setMessages([]);
    setInput('');
    setCurrentId(crypto.randomUUID());
    setShowHistory(false);
  };

  const loadChat = (s: ChatSession) => {
    setMessages(s.messages);
    setCurrentId(s.id);
    setShowHistory(false);
  };

  const deleteChat = (id: string) => {
    setHistory(prev => {
      const next = prev.filter(s => s.id !== id);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const parseGo = (text: string): { clean: string; path?: string; label?: string } => {
    const m = text.match(/\[GO:([^\]]+)\]\s*([^\n]+)\s*$/);
    if (!m) return { clean: text };
    return { clean: text.slice(0, m.index).trim(), path: m[1].trim(), label: m[2].trim() };
  };

  const uploadImage = async (file: File) => {
    setUploading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        toast.error('Login karo image upload ke liye');
        return;
      }
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${session.user.id}/naina-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      // Send as user message describing image, then ask Naina to analyze
      send(`Image uploaded: ${data.publicUrl}\n\nIs image ko dekh ke batao — yeh kya hai aur Navadhyay marketplace me iska best use kya hai?`);
    } catch (e: any) {
      toast.error(e.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || busy) return;
    setInput('');
    const next: Msg[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setBusy(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const authToken = session?.access_token || import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];

      const url = `${import.meta.env["VITE_SUPABASE_URL"]}/functions/v1/navi-chat`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          apikey: import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"],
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
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] bg-background flex flex-col"
        >
          {/* Header — ChatGPT style */}
          <div className="flex items-center justify-between px-3 py-3 border-b border-border bg-card">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-accent/60 flex items-center justify-center shadow-soft shrink-0">
                <Compass className="w-5 h-5 text-accent-foreground" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground leading-tight flex items-center gap-1.5">
                  Naina <Sparkles className="w-3 h-3 text-accent" />
                </p>
                <p className="text-[10px] text-muted-foreground truncate">Navadhyay shopping assistant</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={newChat}
                className="p-2 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted"
                aria-label="New chat"
                title="New chat"
              >
                <MessageSquarePlus className="w-5 h-5" />
              </button>
              <button
                onClick={() => setShowHistory(s => !s)}
                className={`p-2 rounded-full hover:bg-muted ${showHistory ? 'text-accent bg-accent/10' : 'text-muted-foreground hover:text-foreground'}`}
                aria-label="History"
                title="Chat history"
              >
                <History className="w-5 h-5" />
              </button>
              <button onClick={onClose} className="flex items-center gap-1 px-2.5 h-9 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted text-xs font-semibold" aria-label="Close Naina" title="Close">
                <X className="w-4 h-4" />
                <span className="hidden xs:inline sm:inline">Close</span>
              </button>
            </div>
          </div>

          {/* History sidebar (overlay on mobile) */}
          <AnimatePresence>
            {showHistory && (
              <motion.div
                initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="absolute top-[60px] bottom-0 left-0 w-[85%] max-w-sm bg-card border-r border-border z-10 flex flex-col"
              >
                <div className="p-3 border-b border-border flex items-center justify-between">
                  <p className="text-sm font-semibold text-foreground">Chat history</p>
                  <button onClick={newChat} className="text-xs px-2.5 py-1 rounded-full bg-accent text-accent-foreground font-semibold">+ New</button>
                </div>
                <div className="flex-1 overflow-y-auto p-2">
                  {history.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-8">No previous chats yet</p>
                  ) : (
                    history.map(s => (
                      <div key={s.id} className={`group flex items-center gap-2 p-2 rounded-lg hover:bg-muted ${s.id === currentId ? 'bg-accent/10' : ''}`}>
                        <button onClick={() => loadChat(s)} className="flex-1 text-left min-w-0">
                          <p className="text-sm text-foreground truncate">{s.title}</p>
                          <p className="text-[10px] text-muted-foreground">{new Date(s.updated_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</p>
                        </button>
                        <button onClick={() => deleteChat(s.id)} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive p-1" aria-label="Delete">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {messages.length === 0 && (
              <div className="space-y-3 max-w-2xl mx-auto w-full">
                <div className="p-4 rounded-2xl bg-muted/50 text-sm text-foreground">
                  Namaste! 🧭 Main <span className="font-semibold">Naina</span> hun — books, notes, library, hostel ya PG dhundhne me madad karungi. Try karo:
                </div>
                <div className="flex flex-col gap-1.5">
                  {SUGGESTIONS.map(s => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="text-left text-sm px-3.5 py-2.5 rounded-xl bg-secondary/60 hover:bg-secondary text-foreground border border-border/60 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="max-w-2xl mx-auto w-full space-y-3">
              {messages.map((m, i) => {
                if (m.role === 'user') {
                  return (
                    <div key={i} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-br-md px-3.5 py-2 text-sm bg-accent text-accent-foreground whitespace-pre-wrap break-words">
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
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => { e.preventDefault(); send(); }}
            className="p-3 border-t border-border bg-card pb-[max(0.75rem,env(safe-area-inset-bottom))]"
          >
            <div className="max-w-2xl mx-auto flex items-center gap-2">
              {/* + Upload image (book / item) */}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0])}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading || busy}
                className="h-11 w-11 rounded-full bg-muted hover:bg-muted/80 text-foreground flex items-center justify-center disabled:opacity-50 shrink-0"
                aria-label="Upload book image"
                title="Upload book / item image"
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-5 h-5" />}
              </button>
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Naina se puchho — kya dhundh rahe ho?"
                autoFocus
                className="flex-1 bg-muted rounded-full px-4 h-11 text-sm outline-hidden border border-transparent focus:border-accent transition-colors"
              />

              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="h-11 w-11 rounded-full bg-accent text-accent-foreground flex items-center justify-center disabled:opacity-50 shrink-0"
                aria-label="Send"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default NaviAssistant;
