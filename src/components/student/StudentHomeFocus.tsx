import { useState, type ComponentType } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MessageCircle, Megaphone, ArrowRight, Flame, Lightbulb, Home, Compass, ScanLine, LayoutGrid, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { VecBook, VecHouse, VecBed, VecPencil, VecCalendar, VecUsers, VecNote, VecChat, VecTimer, VecChart, VecCap, VecDoor, VecTool, VecCommunity } from '@/components/vectors';
import { Calculator, Trophy } from 'lucide-react';
import NotificationBell from '@/components/NotificationBell';
import { toast } from 'sonner';

type Announcement = { id: string; libraryName: string; created_at: string; text: string };
type Library = { id: string; name: string; address: string; monthly_rate: number | null };
type Membership = { id: string; libraries: { name: string; address: string } | null };
type Props = {
  name: string; goal?: string; greeting: string; quote: string; tip: string;
  announcements: Announcement[]; nearbyLibraries?: Library[]; memberships?: Membership[];
  streak?: { current: number; total: number }; avatarUrl?: string;
};

const browse = [
  { icon: VecBook, label: 'Libraries', path: '/student/explore?type=library' },
  { icon: VecHouse, label: 'Hostels', path: '/student/explore?type=hostel' },
  { icon: VecBed, label: 'PG / Rooms', path: '/student/explore?type=pg' },
  { icon: VecPencil, label: 'Notes & Books', path: '/student/explore?type=notes' },
  { icon: VecCalendar, label: 'Booking', path: '' },
  { icon: VecUsers, label: 'Find Partner', path: '/student/buddies' },
];
const tools = [
  { icon: VecNote, label: 'Notes', path: '/student/notes' },
  { icon: VecChat, label: 'Chatbot', path: '/student/chat' },
  { icon: VecTimer, label: 'Study Timer', path: '/student/study-timer' },
  { icon: VecChart, label: 'Study Tracker', path: '/student/study-tracker' },
  { icon: Calculator, label: 'Calculator', path: '/student/calculator' },
];
const extras = [
  { icon: VecCap, label: 'Home Tuition', path: '/student/create-listing?type=home_tuition' },
  { icon: VecPencil, label: 'Notes & Books', path: '/student/create-listing?type=notes_books' },
  { icon: VecDoor, label: 'Room Rent', path: '/student/create-listing?type=room_rent' },
  { icon: VecTool, label: 'Service', path: '/student/create-listing?type=service' },
];
const community = [
  { icon: VecUsers, label: 'Find Partner', path: '/student/buddies' },
  { icon: Trophy, label: 'Ranking', path: '/student/ranking' },
  { icon: VecCommunity, label: 'Community', path: '/student/chat-hub?tab=community' },
];

type TileTone = 'blue' | 'green' | 'orange' | 'gray';

const toneStyles: Record<TileTone, { section: string; icon: string; eyebrow: string }> = {
  blue: { section: 'border-student-blue/20 bg-student-blue/5', icon: 'bg-student-blue/10 text-student-blue', eyebrow: 'text-student-blue' },
  green: { section: 'border-student-green/20 bg-student-green/5', icon: 'bg-student-green/10 text-student-green', eyebrow: 'text-student-green' },
  orange: { section: 'border-student-orange/20 bg-student-orange/5', icon: 'bg-student-orange/10 text-student-orange', eyebrow: 'text-student-orange' },
  gray: { section: 'border-student-gray/20 bg-student-gray/5', icon: 'bg-student-gray/10 text-student-gray', eyebrow: 'text-student-gray' },
};

function TileGroup({ title, items, tone }: { title: string; tone: TileTone; items: Array<{ icon: ComponentType<{ className?: string }>; label: string; path: string }> }) {
  const navigate = useNavigate();
  const styles = toneStyles[tone];
  return <section className={`min-w-0 rounded-[24px] border p-4 sm:p-5 ${styles.section}`}>
    <h3 className={`mb-4 text-xs font-bold uppercase ${styles.eyebrow}`}>{title}</h3>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {items.map(({ icon: Icon, label, path }) => <Button key={label} variant="outline" title={label} onClick={() => path ? navigate(path) : toast.info('Coming soon!')}
        className="group flex h-28 w-full flex-col gap-3 whitespace-normal rounded-[18px] border-student-rim/80 bg-card/85 px-2 py-4 text-center shadow-sm backdrop-blur-xl hover:-translate-y-0.5 hover:border-current">
        <span className={`flex h-11 w-11 items-center justify-center rounded-[14px] transition-transform group-hover:scale-105 ${styles.icon}`}><Icon className="h-5 w-5" /></span>
        <span className="text-xs font-semibold leading-tight text-student-ink">{label}</span>
      </Button>)}
    </div>
  </section>;
}

export default function StudentHomeFocus({ name, goal, greeting, quote, tip, announcements, nearbyLibraries, memberships, streak, avatarUrl }: Props) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    if (search.trim()) navigate(`/student/explore?q=${encodeURIComponent(search.trim())}`);
  };
  const mobileNav = [
    { icon: Home, label: 'Home', path: '/student/home' },
    { icon: Compass, label: 'Explore', path: '/student/explore' },
    { icon: ScanLine, label: 'Scan', path: '/student/scanner' },
    { icon: LayoutGrid, label: 'My Hub', path: '/student/my-library' },
    { icon: User, label: 'Profile', path: '/student/profile' },
  ];
  return <div className="student-home-design min-h-screen bg-student-surface pb-32 text-student-ink md:pb-12">
    <header className="sticky top-0 z-20 border-b border-student-rim bg-student-surface/90 px-5 py-4 backdrop-blur-xl md:px-8">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <p className="student-heading text-lg font-bold text-student-blue md:hidden">Navadhyay<span className="text-student-orange">.</span></p>
        <div className="flex shrink-0 items-center gap-1">
          <NotificationBell />
          <Button variant="ghost" size="icon" title="Chat" aria-label="Chat" onClick={() => navigate('/student/chat-hub')}><MessageCircle className="h-5 w-5" /></Button>
          <Button variant="ghost" size="icon" title="Profile" aria-label="Profile" onClick={() => navigate('/student/profile')}>
            {avatarUrl ? <img src={avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" /> : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-student-blue/10 text-xs font-bold text-student-blue">{name.charAt(0).toUpperCase()}</span>}
          </Button>
        </div>
      </div>
    </header>

    <div className="mx-auto max-w-6xl space-y-10 px-5 pt-8 md:px-8 md:pt-10">
      <section className="space-y-5">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{greeting}</p>
          <h1 className="student-heading mt-1 text-2xl font-semibold leading-snug sm:text-3xl">{goal ? `Ready for your ${goal} grind, ${name}?` : `Hi, ${name}. Ready to study?`}</h1>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="flex items-start gap-3 rounded-[20px] border border-student-orange/20 bg-student-orange/5 p-4 text-sm italic leading-relaxed"><Flame className="mt-0.5 h-4 w-4 shrink-0 text-student-orange" /><p>{quote}</p></div>
          <div className="flex items-start gap-3 rounded-[20px] border border-student-green/20 bg-student-green/5 p-4 text-sm leading-relaxed"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-student-green" /><p>{tip}</p></div>
        </div>
        <form onSubmit={submitSearch} role="search" className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search libraries, hostels, coaching" placeholder="Search libraries, hostels, coaching..." value={search} onChange={event => setSearch(event.target.value)} className="h-14 rounded-lg border-student-rim bg-card pl-12 pr-20 shadow-sm" />
          <Button type="submit" size="sm" className="absolute right-2 top-1/2 h-9 -translate-y-1/2 bg-student-blue text-primary-foreground hover:bg-student-blue/90">Search</Button>
        </form>
      </section>

      <div className="space-y-10">
        <TileGroup title="Browse" items={browse} tone="blue" />
        <TileGroup title="Study tools" items={tools} tone="green" />
      </div>

      {(announcements.length > 0 || (memberships?.length ?? 0) > 0 || (nearbyLibraries?.length ?? 0) > 0 || (streak?.current ?? 0) > 0) && <section className="grid gap-6 lg:grid-cols-2">
        {announcements.length > 0 && <div><h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase text-muted-foreground"><Megaphone className="h-4 w-4" />From your library</h3><div className="space-y-2">{announcements.map(a => <div key={a.id} className="rounded-lg border border-student-rim bg-card p-4"><p className="text-sm font-semibold">{a.libraryName} <span className="ml-2 text-xs font-normal text-muted-foreground">{new Date(a.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span></p><p className="mt-1 text-sm text-muted-foreground">{a.text.replace('📢 ', '')}</p></div>)}</div></div>}
        {(memberships?.length ?? 0) > 0 && <div><h3 className="mb-3 text-xs font-bold uppercase text-muted-foreground">Your libraries</h3><div className="space-y-2">{memberships?.map(m => <Button key={m.id} variant="outline" onClick={() => navigate('/student/my-library')} className="h-auto w-full justify-between rounded-lg border-student-rim bg-card p-4 text-left"><span className="min-w-0 truncate">{m.libraries?.name || 'My Library'}</span><ArrowRight /></Button>)}</div></div>}
        {(nearbyLibraries?.length ?? 0) > 0 && <div><h3 className="mb-3 text-xs font-bold uppercase text-muted-foreground">Near you</h3><div className="space-y-2">{nearbyLibraries?.map(lib => <Button key={lib.id} variant="outline" onClick={() => navigate(`/student/library/${lib.id}`)} className="h-auto w-full justify-between gap-3 rounded-lg border-student-rim bg-card p-4 text-left"><span className="min-w-0"><span className="block truncate">{lib.name}</span><span className="block truncate text-xs font-normal text-muted-foreground">{lib.address}</span></span>{lib.monthly_rate && <span className="shrink-0 text-xs text-student-blue">₹{lib.monthly_rate}/mo</span>}</Button>)}</div></div>}
        {(streak?.current ?? 0) > 0 && <div className="rounded-lg border border-student-rim bg-card p-4"><p className="text-xs font-bold uppercase text-muted-foreground">Your streak</p><p className="mt-2 text-2xl font-semibold">{streak?.current} days</p><p className="mt-1 text-xs text-muted-foreground">{streak?.total} attendance days this month</p></div>}
      </section>}

      <div className="space-y-10">
        <TileGroup title="Sell & earn" items={extras} tone="orange" />
        <TileGroup title="Connect & grow" items={community} tone="gray" />
      </div>
    </div>
    <nav aria-label="Student navigation" className="student-mobile-dock fixed inset-x-4 bottom-[max(14px,env(safe-area-inset-bottom))] z-40 grid grid-cols-5 items-center rounded-[28px] border border-student-rim/70 px-2 py-2 shadow-xl md:hidden">
      {mobileNav.map(({ icon: Icon, label, path }) => {
        const active = path === '/student/home';
        return <Button key={path} variant="ghost" onClick={() => navigate(path)} aria-label={label} className={`h-14 min-w-0 flex-col gap-1 rounded-[20px] px-1 ${active ? 'bg-student-blue text-primary-foreground hover:bg-student-blue hover:text-primary-foreground' : 'text-muted-foreground hover:bg-card/60 hover:text-student-ink'}`}>
          <Icon className="h-5 w-5" /><span className="max-w-full truncate text-[10px] font-semibold">{label}</span>
        </Button>;
      })}
    </nav>
  </div>;
}