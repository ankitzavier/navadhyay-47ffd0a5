import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronRight, MapPin } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useIsMobile } from '@/hooks/use-mobile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import HomeVectorScene, { type HomeScene } from './HomeVectorScene';
import NotificationBell from '@/components/NotificationBell';
import { toast } from 'sonner';
import LazyImage from '@/components/LazyImage';

type Announcement = { id: string; libraryName: string; created_at: string; text: string };
type Library = { id: string; name: string; address: string; monthly_rate: number | null };
type Membership = { id: string; libraries: { name: string; address: string } | null };
type Props = {
  name: string; goal?: string; greeting: string; quote: string; tip: string;
  announcements: Announcement[]; nearbyLibraries?: Library[]; memberships?: Membership[];
  streak?: { current: number; total: number }; avatarUrl?: string;
  accommodations?: { id: string; name: string; city: string | null; rent: number | null; images: string[] | null; kind: 'hostel' | 'pg' }[];
  placesLoading?: boolean; placesError?: boolean;
};
type Tone = 'blue' | 'green' | 'orange' | 'yellow' | 'gray';
type Action = { scene: HomeScene; label: string; detail: string; path: string; tone: Tone };

const daily: Action[] = [
  { scene: 'scanner', label: 'Scan', detail: 'Entry / exit', path: '/student/scanner', tone: 'blue' },
  { scene: 'timer', label: 'Focus', detail: '45 min', path: '/student/study-timer', tone: 'green' },
  { scene: 'notes', label: 'Notes', detail: 'Today', path: '/student/notes', tone: 'yellow' },
  { scene: 'ai', label: 'Naina AI', detail: 'Ask', path: '/student/chat', tone: 'orange' },
];

const discover: Action[] = [
  { scene: 'library', label: 'Libraries', detail: 'Quiet study spaces', path: '/student/explore?type=library', tone: 'blue' },
  { scene: 'hostel', label: 'Hostels', detail: 'Student stays', path: '/student/explore?type=hostel', tone: 'green' },
  { scene: 'room', label: 'PG / Rooms', detail: 'Near your college', path: '/student/explore?type=pg', tone: 'orange' },
  { scene: 'books', label: 'Notes & Books', detail: 'Buy & sell', path: '/student/explore?type=notes', tone: 'yellow' },
];

const more: Action[] = [
  { scene: 'tracker', label: 'Study Tracker', detail: 'See your consistency', path: '/student/study-tracker', tone: 'green' },
  { scene: 'partner', label: 'Find Partner', detail: 'Study with someone nearby', path: '/student/buddies', tone: 'blue' },
  { scene: 'sell', label: 'Sell Books', detail: 'List books and notes', path: '/student/create-listing?type=notes_books', tone: 'yellow' },
  { scene: 'tuition', label: 'Home Tuition', detail: 'Teach nearby students', path: '/student/create-listing?type=home_tuition', tone: 'orange' },
  { scene: 'ranking', label: 'Ranking', detail: 'Weekly leaderboard', path: '/student/ranking', tone: 'yellow' },
  { scene: 'community', label: 'Community', detail: 'Join the conversation', path: '/student/chat-hub?tab=community', tone: 'green' },
  { scene: 'calculator', label: 'Calculator', detail: 'Solve it quickly', path: '/student/calculator', tone: 'gray' },
];

const toneBg: Record<Tone, string> = {
  blue: 'bg-student-blue/12 text-student-blue', green: 'bg-student-green/12 text-student-green',
  orange: 'bg-student-orange/12 text-student-orange', yellow: 'bg-student-yellow/20 text-student-yellow-ink',
  gray: 'bg-student-gray/12 text-student-gray',
};
const coverBg: Record<Tone, string> = {
  blue: 'from-student-blue/30 to-student-blue/5', green: 'from-student-green/30 to-student-green/5',
  orange: 'from-student-orange/30 to-student-orange/5', yellow: 'from-student-yellow/40 to-student-yellow/5',
  gray: 'from-student-gray/25 to-student-gray/5',
};
const cycle: Tone[] = ['blue', 'green', 'orange'];

function SectionTitle({ kicker, title, action }: { kicker: string; title: string; action?: { label: string; onClick: () => void } }) {
  return <div className="flex items-end justify-between gap-3">
    <div><p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{kicker}</p><h2 className="student-heading mt-0.5 text-lg font-bold text-student-ink sm:text-xl">{title}</h2></div>
    {action && <Button variant="ghost" size="sm" onClick={action.onClick} className="h-8 rounded-full px-3 text-xs font-semibold text-student-blue">{action.label}<ChevronRight className="h-3.5 w-3.5" /></Button>}
  </div>;
}

export default function StudentHomeFocus({ name, goal, greeting, quote, tip, announcements, nearbyLibraries, memberships, streak, avatarUrl, accommodations = [], placesLoading, placesError }: Props) {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const [search, setSearch] = useState('');
  const firstName = name.trim().split(' ')[0] || 'Student';
  const myLibrary = memberships?.[0]?.libraries;
  const today = new Date();
  const go = (a: Action) => a.path ? navigate(a.path) : toast.info('Coming soon');
  const rise = (i: number) => reduce ? {} : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.05, duration: 0.35, ease: [0.22, 1, 0.36, 1] as const } };
  // Mobile/app-only Luma-style motion; desktop web stays unchanged.
  const isMobile = useIsMobile();
  const fluid = isMobile && !reduce;
  const spring = { type: 'spring' as const, stiffness: 380, damping: 28 };
  const reveal = fluid ? { initial: { opacity: 0, y: 24, scale: 0.98 }, whileInView: { opacity: 1, y: 0, scale: 1 }, viewport: { once: true, amount: 0.2 }, transition: { type: 'spring' as const, stiffness: 220, damping: 26 } } : {};
  const tap = fluid ? { whileTap: { scale: 0.95 }, transition: spring } : {};
  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    navigate(search.trim() ? `/student/explore?q=${encodeURIComponent(search.trim())}` : '/student/explore');
  };

  return <div className="student-home-design min-h-screen bg-student-surface pb-32 text-student-ink md:pb-16">
    <header className="sticky top-0 z-20 border-b border-student-rim/60 bg-student-surface/75 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Button variant="ghost" size="icon" aria-label="Profile" onClick={() => navigate('/student/profile')} className="h-9 w-9 rounded-full p-0">
            {avatarUrl ? <img src={avatarUrl} alt="" className="h-9 w-9 rounded-full object-cover" /> : <span className="flex h-9 w-9 items-center justify-center rounded-full bg-student-blue text-sm font-bold text-primary-foreground">{firstName.charAt(0).toUpperCase()}</span>}
          </Button>
          <div className="leading-tight"><p className="text-[11px] text-muted-foreground">{greeting}</p><p className="student-heading text-sm font-bold">{firstName}</p></div>
        </div>
        <div className="flex items-center gap-1">
          <NotificationBell />
          <Button variant="ghost" size="icon" aria-label="Chat" onClick={() => navigate('/student/chat-hub')} className="rounded-full"><HomeVectorScene kind="chat" className="h-6 w-6" /></Button>
        </div>
      </div>
    </header>

    <main className="mx-auto max-w-3xl space-y-8 px-4 pt-5 sm:px-6">
      {/* Today card */}
      <motion.section {...rise(0)} className="student-today-card relative overflow-hidden rounded-[28px] p-5 text-primary-foreground sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider opacity-80">{today.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</p>
            <h1 className="student-heading mt-1 text-2xl font-bold leading-tight sm:text-3xl">Your day, {firstName}</h1>
            {goal && <p className="mt-1 text-sm opacity-85">Goal · {goal}</p>}
          </div>
          <div className="rounded-2xl bg-primary-foreground/15 px-3 py-2 text-center backdrop-blur-md">
            <p className="student-heading text-2xl font-bold leading-none">{streak?.current ?? 0}</p>
            <p className="mt-1 text-[10px] font-semibold uppercase opacity-85">day streak</p>
          </div>
        </div>
        <button type="button" onClick={() => navigate(myLibrary ? '/student/my-library' : '/student/explore?type=library')} className="hig-press mt-5 flex w-full items-center gap-3 rounded-2xl bg-primary-foreground/15 p-3 text-left backdrop-blur-md transition-colors hover:bg-primary-foreground/20">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-foreground/90"><HomeVectorScene kind={myLibrary ? 'library' : 'location'} className="h-7 w-7" /></span>
          <span className="min-w-0 flex-1"><span className="block text-[11px] opacity-80">{myLibrary ? 'Your library' : 'Start nearby'}</span><span className="block truncate text-sm font-bold">{myLibrary?.name || 'Find a library near you'}</span></span>
          <ChevronRight className="h-4 w-4 opacity-80" />
        </button>
      </motion.section>

      {/* Daily quick actions */}
      <section className="grid grid-cols-4 gap-2.5">
        {daily.map((a, i) => <motion.button {...rise(i + 1)} {...(fluid ? { whileTap: { scale: 0.92 } } : {})} key={a.label} type="button" onClick={() => go(a)} className="hig-press flex flex-col items-center gap-1.5 rounded-[22px] border border-student-rim/70 bg-card px-1 py-3 shadow-soft transition-colors hover:bg-card/70">
          <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${toneBg[a.tone]}`}><HomeVectorScene kind={a.scene} className="h-8 w-8" /></span>
          <span className="text-xs font-bold">{a.label}</span>
          <span className="-mt-1 text-[10px] text-muted-foreground">{a.detail}</span>
        </motion.button>)}
      </section>

      {/* Search */}
      <form onSubmit={submitSearch} role="search" className="flex items-center gap-1 rounded-full border border-student-rim bg-card p-1.5 pl-3 shadow-soft focus-within:ring-4 focus-within:ring-student-blue/10">
        <HomeVectorScene kind="search" className="h-6 w-6 text-student-blue" />
        <Input aria-label="Search libraries, hostels, coaching" placeholder="Search library, PG, books…" value={search} onChange={e => setSearch(e.target.value)} className="h-10 min-w-0 flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0" />
        <Button type="submit" size="icon" aria-label="Search" className="h-10 w-10 shrink-0 rounded-full bg-student-blue text-primary-foreground hover:bg-student-blue/90"><ArrowRight className="h-4 w-4" /></Button>
      </form>

      {/* Discover rail */}
      <motion.section {...reveal} className="space-y-3">
        <SectionTitle kicker="Discover" title="Find your next place" action={{ label: 'See all', onClick: () => navigate('/student/explore') }} />
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0">
          {discover.map((a, i) => <motion.button {...tap} {...(fluid ? { initial: { opacity: 0, x: 40 }, whileInView: { opacity: 1, x: 0 }, viewport: { once: true }, transition: { ...spring, delay: i * 0.06 } } : {})} key={a.label} type="button" onClick={() => go(a)} className="hig-press w-36 shrink-0 snap-start overflow-hidden rounded-[22px] border border-student-rim/70 bg-card text-left shadow-soft sm:w-auto">
            <span className={`flex h-24 items-center justify-center bg-gradient-to-br ${coverBg[a.tone]}`}><HomeVectorScene kind={a.scene} className="h-14 w-14" /></span>
            <span className="block p-3"><span className="block text-sm font-bold">{a.label}</span><span className="block text-[11px] text-muted-foreground">{a.detail}</span></span>
          </motion.button>)}
        </div>
      </motion.section>

      {/* Nearby timeline (Luma style) */}
      <motion.section {...reveal} className="space-y-3">
        <SectionTitle kicker="Near you" title="Happening around you" />
        <div className="space-y-2.5">
          {announcements.slice(0, 2).map(a => {
            const d = new Date(a.created_at);
            return <div key={a.id} className="flex gap-3 rounded-[22px] border border-student-rim/70 bg-card p-3 shadow-soft">
              <div className="flex w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-student-orange/12 py-2 text-student-orange"><span className="text-[10px] font-bold uppercase">{d.toLocaleDateString('en-IN', { month: 'short' })}</span><span className="student-heading text-lg font-bold leading-none">{d.getDate()}</span></div>
              <div className="min-w-0 py-0.5"><p className="truncate text-sm font-bold">{a.libraryName}</p><p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{a.text.replace('📢 ', '')}</p></div>
            </div>;
          })}
          {nearbyLibraries?.slice(0, 3).map((lib, i) => <motion.button {...tap} key={lib.id} type="button" onClick={() => navigate(`/student/library/${lib.id}`)} className="hig-press flex w-full items-center gap-3 rounded-[22px] border border-student-rim/70 bg-card p-3 text-left shadow-soft">
            <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${coverBg[cycle[i % 3]]}`}><HomeVectorScene kind="library" className="h-9 w-9" /></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{lib.name}</span><span className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground"><MapPin className="h-3 w-3 shrink-0" />{lib.address}</span></span>
            {lib.monthly_rate ? <span className="shrink-0 rounded-full bg-student-green/12 px-2.5 py-1 text-[11px] font-bold text-student-green">₹{lib.monthly_rate}/mo</span> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
          </motion.button>)}
          {announcements.length === 0 && (nearbyLibraries?.length ?? 0) === 0 && <div className="rounded-[22px] border border-dashed border-student-rim p-6 text-center"><HomeVectorScene kind="location" className="mx-auto h-10 w-10 text-student-blue" /><p className="mt-2 text-sm font-bold">Nothing nearby yet</p><p className="mt-1 text-xs text-muted-foreground">Updates from libraries near you will show here.</p></div>}
        </div>
      </motion.section>

      {isMobile && <motion.section {...reveal} className="space-y-3">
        <SectionTitle kicker="Places to stay" title="PGs & hostels" action={{ label: 'See all', onClick: () => navigate('/student/explore?type=pg') }} />
        {placesLoading ? <div role="status" className="h-24 animate-pulse rounded-2xl bg-muted" aria-label="Loading places" /> : placesError ? <p role="alert" className="text-sm text-destructive">Places could not load. Pull down to try again.</p> : accommodations.length === 0 ? <div className="border-y border-student-rim py-5"><p className="text-sm font-semibold">No PGs or hostels listed here yet</p><Button variant="link" className="h-auto px-0 pt-2 text-student-blue" onClick={() => navigate('/student/explore')}>Explore all places<ArrowRight className="h-4 w-4" /></Button></div> : <div className="divide-y divide-student-rim">
          {accommodations.map(place => <Button key={`${place.kind}-${place.id}`} variant="ghost" onClick={() => navigate(`/student/place/${place.kind}/${place.id}`)} className="h-auto w-full justify-start gap-4 rounded-none px-0 py-4 text-left hover:bg-student-blue/5 hover:text-student-ink whitespace-normal">
            <span className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-student-green/12">
              {place.images?.[0] ? <LazyImage src={place.images[0]} alt={place.name} className="h-full w-full object-cover" /> : <HomeVectorScene kind={place.kind === 'pg' ? 'room' : 'hostel'} className="h-12 w-12" />}
            </span>
            <span className="min-w-0 flex-1"><span className="text-[10px] font-semibold uppercase text-student-green">{place.kind === 'pg' ? 'PG / Rooms' : 'Hostel'}</span><span className="mt-1 block text-sm font-bold">{place.name}</span><span className="mt-1 block text-xs text-muted-foreground">{place.city || 'Location not added'}</span>{place.rent != null && <span className="mt-1 block text-xs font-bold text-student-orange">₹{place.rent.toLocaleString('en-IN')} / month</span>}</span><ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Button>)}
        </div>}
      </motion.section>}

      {/* More list (iOS grouped list) */}
      <motion.section {...reveal} className="space-y-3">
        <SectionTitle kicker="Everyday tools" title="Study, earn & connect" />
        <div className="overflow-hidden rounded-[22px] border border-student-rim/70 bg-card shadow-soft">
          {more.map(a => <motion.button {...(fluid ? { whileTap: { scale: 0.98 } } : {})} key={a.label} type="button" onClick={() => go(a)} className="flex w-full items-center gap-3 border-b border-student-rim/60 px-3 py-2.5 text-left transition-colors last:border-0 hover:bg-student-surface">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneBg[a.tone]}`}><HomeVectorScene kind={a.scene} className="h-7 w-7" /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{a.label}</span><span className="block truncate text-xs text-muted-foreground">{a.detail}</span></span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </motion.button>)}
        </div>
      </motion.section>

      <motion.section {...reveal} className="grid gap-2.5 sm:grid-cols-2">
        <div className="flex gap-3 rounded-[22px] bg-student-yellow/12 p-4 text-sm"><HomeVectorScene kind="inspiration" className="h-8 w-8 shrink-0" /><p className="text-muted-foreground">{quote}</p></div>
        <div className="flex gap-3 rounded-[22px] bg-student-green/10 p-4 text-sm"><HomeVectorScene kind="tip" className="h-8 w-8 shrink-0" /><p className="text-muted-foreground">{tip}</p></div>
      </motion.section>
    </main>
  </div>;
}
