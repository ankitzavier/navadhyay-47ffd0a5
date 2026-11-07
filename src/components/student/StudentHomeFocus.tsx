import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, ChevronRight, MapPin, Search, ScanLine, Timer, NotebookPen, Sparkles,
  Library, Building2, BedDouble, BookOpen, LineChart, Users, Tag, GraduationCap,
  Trophy, MessagesSquare, Calculator, MessageCircle, Flame, Quote, Lightbulb, type LucideIcon,
} from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useIsMobile } from '@/hooks/use-mobile';
import { Button } from '@/components/ui/button';
import NotificationBell from '@/components/NotificationBell';
import LazyImage from '@/components/LazyImage';
import { StudentChoiceScene, StudentCategoryScene } from '@/components/landing/StudentCategoryScenes';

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
type Action = { icon: LucideIcon; label: string; detail: string; path: string; scene?: 'library' | 'stay' | 'coaching' | 'books' };

const daily: Action[] = [
  { icon: ScanLine, label: 'Scan', detail: 'Entry / exit', path: '/student/scanner' },
  { icon: Timer, label: 'Focus', detail: '45 min', path: '/student/study-timer' },
  { icon: NotebookPen, label: 'Notes', detail: 'Today', path: '/student/notes' },
  { icon: Sparkles, label: 'Naina AI', detail: 'Ask', path: '/student/chat' },
];
const discover: Action[] = [
  { icon: Library, label: 'Libraries', detail: 'Quiet study spaces', path: '/student/explore?type=library', scene: 'library' },
  { icon: Building2, label: 'Hostels', detail: 'Student stays', path: '/student/explore?type=hostel', scene: 'stay' },
  { icon: BedDouble, label: 'PG / Rooms', detail: 'Near your college', path: '/student/explore?type=pg', scene: 'stay' },
  { icon: BookOpen, label: 'Books', detail: 'Buy & sell', path: '/student/explore?type=notes', scene: 'books' },
];
const more: Action[] = [
  { icon: LineChart, label: 'Study Tracker', detail: 'See your consistency', path: '/student/study-tracker' },
  { icon: Users, label: 'Find Partner', detail: 'Study with someone nearby', path: '/student/buddies' },
  { icon: Tag, label: 'Sell Books', detail: 'List books and notes', path: '/student/create-listing?type=notes_books' },
  { icon: GraduationCap, label: 'Home Tuition', detail: 'Teach nearby students', path: '/student/create-listing?type=home_tuition' },
  { icon: Trophy, label: 'Ranking', detail: 'Weekly leaderboard', path: '/student/ranking' },
  { icon: MessagesSquare, label: 'Community', detail: 'Join the conversation', path: '/student/chat-hub?tab=community' },
  { icon: Calculator, label: 'Calculator', detail: 'Solve it quickly', path: '/student/calculator' },
];

function SectionTitle({ title, action }: { title: string; action?: { label: string; onClick: () => void } }) {
  return <div className="flex items-baseline justify-between gap-3 px-1">
    <h2 className="text-[20px] font-semibold tracking-tight text-foreground">{title}</h2>
    {action && <button type="button" onClick={action.onClick} className="text-[15px] font-medium text-accent">{action.label}</button>}
  </div>;
}

const Row = ({ icon: Icon, title, sub, onClick, trailing }: { icon?: LucideIcon; title: string; sub?: string; onClick: () => void; trailing?: React.ReactNode }) => (
  <button type="button" onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-muted">
    {Icon && <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10"><Icon className="h-[18px] w-[18px] text-accent" strokeWidth={1.8} /></span>}
    <span className="min-w-0 flex-1 border-b-0">
      <span className="block truncate text-[16px] text-foreground">{title}</span>
      {sub && <span className="block truncate text-[13px] text-muted-foreground">{sub}</span>}
    </span>
    {trailing ?? <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" />}
  </button>
);

export default function StudentHomeFocus({ name, goal, greeting, quote, tip, announcements, nearbyLibraries, memberships, streak, avatarUrl, accommodations = [], placesLoading, placesError }: Props) {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const isMobile = useIsMobile();
  const [search, setSearch] = useState('');
  const firstName = name.trim().split(' ')[0] || 'Student';
  const myLibrary = memberships?.[0]?.libraries;
  const today = new Date();
  const reveal = reduce ? {} : { initial: { opacity: 0, y: 12 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.15 }, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const } };
  const tap = reduce ? {} : { whileTap: { scale: 0.97 } };
  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(search.trim() ? `/student/explore?q=${encodeURIComponent(search.trim())}` : '/student/explore');
  };
  const group = 'overflow-hidden rounded-2xl border border-border/60 bg-card divide-y divide-border/60 shadow-sm';

  return <div className="min-h-screen bg-muted/40 pb-32 text-foreground md:pb-16">
    <header className="sticky top-0 z-20 bg-background/70 px-4 backdrop-blur-xl sm:px-6">
      <div className="mx-auto flex h-12 max-w-3xl items-center justify-between">
        <span className="text-[13px] text-muted-foreground">{today.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        <div className="flex items-center gap-1">
          <NotificationBell />
          <Button variant="ghost" size="icon" aria-label="Chat" onClick={() => navigate('/student/chat-hub')} className="rounded-full"><MessageCircle className="h-5 w-5" strokeWidth={1.7} /></Button>
          <button type="button" aria-label="Profile" onClick={() => navigate('/student/profile')} className="ml-1 h-8 w-8 overflow-hidden rounded-full">
            {avatarUrl ? <img src={avatarUrl} alt="" className="h-8 w-8 object-cover" /> : <span className="flex h-8 w-8 items-center justify-center bg-foreground text-[13px] font-semibold text-background">{firstName.charAt(0).toUpperCase()}</span>}
          </button>
        </div>
      </div>
    </header>

    <main className="mx-auto max-w-3xl space-y-8 px-4 pt-2 sm:px-6">
      <motion.section {...reveal} className="space-y-1 px-1">
        <p className="text-[15px] text-muted-foreground">{greeting}</p>
        <h1 className="text-[34px] font-bold leading-tight tracking-tight">{firstName}</h1>
        {goal && <p className="text-[15px] text-muted-foreground">Goal · {goal}</p>}
      </motion.section>

      <motion.section {...reveal} className="flex items-center gap-2 overflow-hidden rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold uppercase text-accent">Aapke paas</p>
          <p className="mt-1 text-[18px] font-semibold leading-snug">Sahi library ya PG, ek tap mein</p>
          <motion.button {...tap} type="button" onClick={() => navigate('/student/explore')} className="mt-3 inline-flex h-9 items-center gap-1 rounded-full bg-success px-4 text-[14px] font-semibold text-success-foreground">Explore<ArrowRight className="h-4 w-4" /></motion.button>
        </div>
        <div className="w-36 shrink-0 sm:w-48"><StudentChoiceScene /></div>
      </motion.section>

      <form onSubmit={submitSearch} role="search" className="flex h-12 items-center gap-2 rounded-full border border-border/60 bg-card px-4 shadow-sm focus-within:ring-2 focus-within:ring-accent/40">
        <Search className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.8} />
        <input aria-label="Search libraries, hostels, coaching" placeholder="Search library, PG, books" value={search} onChange={e => setSearch(e.target.value)} className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-muted-foreground" />
      </form>

      {/* Compact horizontal rail */}
      <section className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none]">
        {daily.map(a => <motion.button {...tap} key={a.label} type="button" onClick={() => navigate(a.path)} className="flex h-10 shrink-0 items-center gap-2 rounded-full border border-border/70 bg-card px-4 text-[14px] font-medium shadow-sm">
          <a.icon className="h-[18px] w-[18px] text-primary" strokeWidth={1.8} />{a.label}
        </motion.button>)}
      </section>

      {/* Today summary */}
      <motion.section {...reveal} className={group}>
        <Row icon={Flame} title={`${streak?.current ?? 0} day streak`} sub={`${streak?.total ?? 0} total visits`} onClick={() => navigate('/student/study-tracker')} />
        <Row icon={myLibrary ? Library : MapPin} title={myLibrary?.name || 'Find a library near you'} sub={myLibrary ? 'Your library' : 'Start nearby'} onClick={() => navigate(myLibrary ? '/student/my-library' : '/student/explore?type=library')} />
      </motion.section>

      <motion.section {...reveal} className="space-y-3">
        <SectionTitle title="Discover" action={{ label: 'See all', onClick: () => navigate('/student/explore') }} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {discover.map(a => <motion.button {...tap} key={a.label} type="button" onClick={() => navigate(a.path)} className="flex flex-col items-start gap-2 overflow-hidden rounded-2xl border border-border/60 bg-card p-3 text-left shadow-sm transition-shadow hover:shadow-lg">
            <div className="w-full rounded-xl bg-accent/5">{a.scene ? <StudentCategoryScene kind={a.scene} /> : <a.icon className="h-6 w-6 text-accent" />}</div>
            <span><span className="block text-[16px] font-semibold">{a.label}</span><span className="block text-[13px] text-muted-foreground">{a.detail}</span></span>
          </motion.button>)}
        </div>
      </motion.section>

      <motion.section {...reveal} className="space-y-3">
        <SectionTitle title="Near you" />
        {announcements.length === 0 && (nearbyLibraries?.length ?? 0) === 0
          ? <div className="rounded-2xl bg-card p-6 text-center"><p className="text-[15px] font-medium">Nothing nearby yet</p><p className="mt-1 text-[13px] text-muted-foreground">Updates from libraries near you will show here.</p></div>
          : <div className={group}>
            {announcements.slice(0, 2).map(a => {
              const d = new Date(a.created_at);
              return <div key={a.id} className="flex gap-3 px-4 py-3">
                <div className="w-10 shrink-0 text-center"><p className="text-[11px] font-semibold uppercase text-destructive">{d.toLocaleDateString('en-IN', { month: 'short' })}</p><p className="text-[20px] font-semibold leading-none">{d.getDate()}</p></div>
                <div className="min-w-0"><p className="truncate text-[16px]">{a.libraryName}</p><p className="line-clamp-2 text-[13px] text-muted-foreground">{a.text.replace('📢 ', '')}</p></div>
              </div>;
            })}
            {nearbyLibraries?.slice(0, 3).map(lib => <Row key={lib.id} icon={Library} title={lib.name} sub={lib.address} onClick={() => navigate(`/student/library/${lib.id}`)}
              trailing={<span className="shrink-0 rounded-full bg-success px-3 py-1 text-[13px] font-semibold text-success-foreground">{lib.monthly_rate ? `Book · ₹${lib.monthly_rate}` : 'Book'}</span>} />)}
          </div>}
      </motion.section>

      {isMobile && <motion.section {...reveal} className="space-y-3">
        <SectionTitle title="PGs & hostels" action={{ label: 'See all', onClick: () => navigate('/student/explore?type=pg') }} />
        {placesLoading ? <div role="status" className="h-24 animate-pulse rounded-2xl bg-card" aria-label="Loading places" />
          : placesError ? <p role="alert" className="px-1 text-[15px] text-destructive">Places could not load. Pull down to try again.</p>
          : accommodations.length === 0 ? <div className="rounded-2xl bg-card p-5"><p className="text-[15px]">No PGs or hostels listed here yet</p><button type="button" className="mt-2 flex items-center gap-1 text-[15px] text-primary" onClick={() => navigate('/student/explore')}>Explore all places<ArrowRight className="h-4 w-4" /></button></div>
          : <div className={group}>
            {accommodations.map(place => <button key={`${place.kind}-${place.id}`} type="button" onClick={() => navigate(`/student/place/${place.kind}/${place.id}`)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-muted">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                {place.images?.[0] ? <LazyImage src={place.images[0]} alt={place.name} className="h-full w-full object-cover" /> : (place.kind === 'pg' ? <BedDouble className="h-6 w-6 text-muted-foreground" strokeWidth={1.6} /> : <Building2 className="h-6 w-6 text-muted-foreground" strokeWidth={1.6} />)}
              </span>
              <span className="min-w-0 flex-1"><span className="block truncate text-[16px]">{place.name}</span><span className="block text-[13px] text-muted-foreground">{place.kind === 'pg' ? 'PG' : 'Hostel'} · {place.city || 'Location not added'}</span>{place.rent != null && <span className="block text-[13px] font-semibold text-success">₹{place.rent.toLocaleString('en-IN')} / month</span>}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground/60" />
            </button>)}
          </div>}
      </motion.section>}

      <motion.section {...reveal} className="space-y-3">
        <SectionTitle title="Tools" />
        <div className={group}>{more.map(a => <Row key={a.label} icon={a.icon} title={a.label} sub={a.detail} onClick={() => navigate(a.path)} />)}</div>
      </motion.section>

      <motion.section {...reveal} className={group}>
        <div className="flex gap-3 px-4 py-3"><Quote className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.6} /><p className="text-[15px] text-muted-foreground">{quote}</p></div>
        <div className="flex gap-3 px-4 py-3"><Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.6} /><p className="text-[15px] text-muted-foreground">{tip}</p></div>
      </motion.section>
    </main>
  </div>;
}
