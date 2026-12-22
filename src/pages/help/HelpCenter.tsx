import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from '@/lib/router-compat';
import { ArrowLeft, ChevronRight, LifeBuoy, Search, Rocket, GraduationCap, Building2, Wrench, MessageSquare, CalendarClock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import LandingFaq from '@/components/landing/LandingFaq';
import { helpCategories } from '@/lib/helpCenter';
import { useAuth } from '@/contexts/AuthContext';

const icons: Record<string, typeof Rocket> = { 'getting-started': Rocket, students: GraduationCap, owners: Building2, troubleshooting: Wrench };

export default function HelpCenter() {
  const { category } = useParams();
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const [q, setQ] = useState('');
  const active = helpCategories.find((c) => c.slug === category);
  const feedback = !user ? '/auth?mode=login' : role === 'admin' ? '/admin/feedback' : '/student/feedback';

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return helpCategories.flatMap((c) => c.articles.filter((a) => (a.title + a.steps.join(' ')).toLowerCase().includes(t)).map((a) => ({ c, a })));
  }, [q]);

  const allFaqs = helpCategories.flatMap((c) => c.faqs);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-primary text-primary-foreground">
        <div className="mx-auto max-w-5xl px-5 py-10 md:py-14">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-4 -ml-2 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><ArrowLeft className="mr-1 h-4 w-4" />Back</Button>
          <p className="flex items-center gap-2 text-sm opacity-80"><LifeBuoy className="h-4 w-4" />Navadhyay Help Center</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">{active ? active.title : 'Hum aapki kaise madad karein?'}</h1>
          {!active && <div className="relative mt-6 max-w-xl">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Problem likho, jaise: password, QR, PG…" className="h-12 rounded-full bg-background pl-11 text-foreground" aria-label="Search help" />
          </div>}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10">
        {q && !active && <section className="mb-10 space-y-3">
          <h2 className="text-lg font-semibold">{results.length} results</h2>
          {results.map(({ c, a }) => <Link key={a.title} to={`/help/${c.slug}`} className="block rounded-2xl border border-border bg-card p-4 transition hover:border-primary"><p className="font-medium">{a.title}</p><p className="text-sm text-muted-foreground">{c.title}</p></Link>)}
        </section>}

        {!active && <div className="grid gap-4 sm:grid-cols-2">
          {helpCategories.map((c) => { const Icon = icons[c.slug] ?? Rocket; return (
            <Link key={c.slug} to={`/help/${c.slug}`} className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-6 w-6" /></span>
              <span className="flex-1"><span className="block font-semibold">{c.title}</span><span className="text-sm text-muted-foreground">{c.summary} · {c.articles.length} guides</span></span>
              <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary" />
            </Link>); })}
        </div>}

        {active && <div className="space-y-4">
          {active.articles.map((a) => <article key={a.title} className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-semibold">{a.title}</h2>
            <ol className="mt-3 space-y-2">{a.steps.map((s, i) => <li key={s} className="flex gap-3 text-sm text-muted-foreground"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{i + 1}</span>{s}</li>)}</ol>
          </article>)}
          <Link to="/help" className="inline-block text-sm text-primary">← Saare topics</Link>
        </div>}

        <section className="mt-10 grid gap-4 rounded-2xl border border-border bg-card p-6 sm:grid-cols-2">
          <div><h2 className="font-semibold">Abhi bhi problem hai?</h2><p className="text-sm text-muted-foreground">Team ko likho ya call book karo.</p></div>
          <div className="flex flex-wrap gap-2 sm:justify-end">
            <Button asChild variant="outline"><Link to={feedback}><MessageSquare className="mr-2 h-4 w-4" />Message us</Link></Button>
            <Button asChild><Link to="/admin/book-meeting"><CalendarClock className="mr-2 h-4 w-4" />Book a call</Link></Button>
          </div>
        </section>
      </main>
      <LandingFaq items={active ? active.faqs : allFaqs} />
    </div>
  );
}
