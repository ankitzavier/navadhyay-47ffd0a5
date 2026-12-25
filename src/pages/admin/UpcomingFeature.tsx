import { useEffect, useState } from 'react';
import { Link, useParams } from '@/lib/router-compat';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import { ArrowLeft, BellRing, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import LandingFaq from '@/components/landing/LandingFaq';
import { upcomingFeatures } from '@/lib/helpCenter';

export default function UpcomingFeature() {
  const { slug } = useParams();
  const f = upcomingFeatures.find((x) => x.slug === slug) ?? upcomingFeatures[0];
  const { user } = useAuth();
  const [joined, setJoined] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!user) return;
    (supabase as any).from('feature_interest').select('id').eq('feature_slug', f.slug).eq('user_id', user.id).maybeSingle().then(({ data }: any) => setJoined(!!data));
  }, [user, f.slug]);
  const notify = async () => {
    setBusy(true);
    const { error } = await (supabase as any).from('feature_interest').insert({ feature_slug: f.slug });
    setBusy(false);
    if (error && error.code !== '23505') return toast.error('Save nahi hua, dobara try karo');
    setJoined(true);
    toast.success('Aap list mein ho — launch par notification milega');
    return undefined;
  };
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-4xl px-5 py-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2"><Link to="/more"><ArrowLeft className="mr-1 h-4 w-4" />Back</Link></Button>
        <div className="mt-6 grid items-center gap-10 md:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"><Lock className="h-3 w-3" />Abhi deactivated · {f.status}</span>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight">{f.title}</h1>
            <p className="mt-3 text-muted-foreground">{f.tagline}</p>
            <ul className="mt-6 space-y-3">{f.points.map((p) => <li key={p} className="flex gap-3 text-sm"><CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />{p}</li>)}</ul>
            <Button className="mt-8" disabled={joined || busy} onClick={notify}>{joined ? <><CheckCircle2 className="mr-2 h-4 w-4" />Aap list mein ho</> : <><BellRing className="mr-2 h-4 w-4" />Notify me</>}</Button>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} aria-hidden>
            <svg viewBox="0 0 320 260" className="w-full">
              <rect x="30" y="30" width="260" height="200" rx="24" className="fill-card stroke-border" strokeWidth="2" />
              <rect x="54" y="58" width="120" height="14" rx="7" className="fill-primary/30" />
              <rect x="54" y="84" width="80" height="10" rx="5" className="fill-muted" />
              {[0, 1, 2, 3].map((i) => <motion.rect key={i} x={60 + i * 52} width="34" rx="8" className="fill-primary" initial={{ height: 0, y: 200 }} animate={{ height: 40 + i * 22, y: 200 - (40 + i * 22) }} transition={{ delay: 0.3 + i * 0.12 }} opacity={0.35 + i * 0.2} />)}
              <circle cx="262" cy="46" r="22" className="fill-accent" />
              <path d="M262 36v20M252 46h20" className="stroke-accent-foreground" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground"><Sparkles className="h-3 w-3" />Preview — feature abhi build ho raha hai</p>
          </motion.div>
        </div>
      </div>
      <LandingFaq items={[
        { q: 'Ye feature abhi kyun band hai?', a: 'Hum ise kuch owners ke saath test kar rahe hain taaki launch par sab theek chale.' },
        { q: 'Kya iske paise lagenge?', a: 'Launch par pricing batayenge. Early access wale owners ko pehle offer milega.' },
        { q: 'Launch ka pata kaise chalega?', a: '"Notify me" dabao — app notification aur email se bata denge.' },
      ]} />
    </div>
  );
}
