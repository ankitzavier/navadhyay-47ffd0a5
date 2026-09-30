import { useState, type ComponentType } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MessageCircle, Megaphone, ArrowRight, Flame, Lightbulb } from 'lucide-react';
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

function TileGroup({ title, items }: { title: string; items: Array<{ icon: ComponentType<{ className?: string }>; label: string; path: string }> }) {
  const navigate = useNavigate();
  return <section className="min-w-0">
    <h3 className="mb-4 text-xs font-bold uppercase text-muted-foreground">{title}</h3>
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {items.map(({ icon: Icon, label, path }) => <Button key={label} variant="outline" title={label} onClick={() => path ? navigate(path) : toast.info('Coming soon!')}
        className="group flex aspect-square h-auto min-h-24 w-full flex-col gap-2 whitespace-normal rounded-lg border-student-rim bg-card px-1 py-3 text-center shadow-sm hover:border-student-blue/40 hover:bg-card hover:shadow-soft">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-student-blue/10 text-student-blue transition-transform group-hover:scale-105"><Icon className="h-5 w-5" /></span>
        <span className="text-[11px] font-semibold leading-tight text-student-ink">{label}</span>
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
  return <div className="student-home-design min-h-screen bg-student-surface pb-24 text-student-ink md:pb-12">
    <header className="sticky top-0 z-20 border-b border-student-rim bg-student-surface/90 px-5 py-4 backdrop-blur-xl md:px-8">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
        <nav aria-label="Quick navigation" className="flex min-w-0 gap-1 overflow-x-auto text-xs font-semibold sm:gap-3">
          {[
            ['Home', '/student/home'], ['Marketplace', '/student/explore'], ['My Library', '/student/my-library'], ['More', '/student/more'],
          ].map(([label, path]) => <Button key={path} variant="ghost" size="sm" onClick={() => navigate(path)} className={`shrink-0 px-2 text-xs ${path === '/student/home' ? 'text-student-ink' : 'text-muted-foreground'}`}>{label}</Button>)}
        </nav>
        <div className="flex shrink-0 items-center gap-1">
          <NotificationBell />
          <Button variant="ghost" size="icon" title="Chat" aria-label="Chat" onClick={() => navigate('/student/chat-hub')}><MessageCircle className="h-5 w-5" /></Button>
          <Button variant="ghost" size="icon" title="Profile" aria-label="Profile" onClick={() => navigate('/student/profile')}>
            {avatarUrl ? <img src={avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" /> : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-student-blue/10 text-xs font-bold text-student-blue">{name.charAt(0).toUpperCase()}</span>}
          </Button>
        </div>
      </div>
    </header>

    <div className="mx-auto max-w-4xl space-y-10 px-5 pt-8 md:px-8 md:pt-10">
      <section className="space-y-5">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{greeting}</p>
          <h1 className="student-heading mt-1 text-2xl font-semibold leading-snug sm:text-3xl">{goal ? `Ready for your ${goal} grind, ${name}?` : `Hi, ${name}. Ready to study?`}</h1>
        </div>
        <div className="space-y-2">
          <div className="flex items-start gap-3 rounded-lg border border-student-blue/10 bg-student-blue/5 p-4 text-sm italic leading-relaxed"><Flame className="mt-0.5 h-4 w-4 shrink-0 text-student-blue" /><p>{quote.replace(/^\S+\s/, '')}</p></div>
          <div className="flex items-start gap-3 rounded-lg border border-student-rim bg-card p-4 text-sm leading-relaxed"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-student-blue" /><p>{tip.replace(/^\S+\s/, '')}</p></div>
        </div>
        <form onSubmit={submitSearch} role="search" className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search libraries, hostels, coaching" placeholder="Search libraries, hostels, coaching..." value={search} onChange={event => setSearch(event.target.value)} className="h-14 rounded-lg border-student-rim bg-card pl-12 pr-20 shadow-sm" />
          <Button type="submit" size="sm" className="absolute right-2 top-1/2 h-9 -translate-y-1/2 bg-student-blue text-primary-foreground hover:bg-student-blue/90">Search</Button>
        </form>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <TileGroup title="Browse" items={browse} />
        <TileGroup title="Study tools" items={tools} />
      </div>

      {(announcements.length > 0 || (memberships?.length ?? 0) > 0 || (nearbyLibraries?.length ?? 0) > 0 || (streak?.current ?? 0) > 0) && <section className="grid gap-6 lg:grid-cols-2">
        {announcements.length > 0 && <div><h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase text-muted-foreground"><Megaphone className="h-4 w-4" />From your library</h3><div className="space-y-2">{announcements.map(a => <div key={a.id} className="rounded-lg border border-student-rim bg-card p-4"><p className="text-sm font-semibold">{a.libraryName} <span className="ml-2 text-xs font-normal text-muted-foreground">{new Date(a.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span></p><p className="mt-1 text-sm text-muted-foreground">{a.text.replace('📢 ', '')}</p></div>)}</div></div>}
        {(memberships?.length ?? 0) > 0 && <div><h3 className="mb-3 text-xs font-bold uppercase text-muted-foreground">Your libraries</h3><div className="space-y-2">{memberships?.map(m => <Button key={m.id} variant="outline" onClick={() => navigate('/student/my-library')} className="h-auto w-full justify-between rounded-lg border-student-rim bg-card p-4 text-left"><span className="min-w-0 truncate">{m.libraries?.name || 'My Library'}</span><ArrowRight /></Button>)}</div></div>}
        {(nearbyLibraries?.length ?? 0) > 0 && <div><h3 className="mb-3 text-xs font-bold uppercase text-muted-foreground">Near you</h3><div className="space-y-2">{nearbyLibraries?.map(lib => <Button key={lib.id} variant="outline" onClick={() => navigate(`/student/library/${lib.id}`)} className="h-auto w-full justify-between gap-3 rounded-lg border-student-rim bg-card p-4 text-left"><span className="min-w-0"><span className="block truncate">{lib.name}</span><span className="block truncate text-xs font-normal text-muted-foreground">{lib.address}</span></span>{lib.monthly_rate && <span className="shrink-0 text-xs text-student-blue">₹{lib.monthly_rate}/mo</span>}</Button>)}</div></div>}
        {(streak?.current ?? 0) > 0 && <div className="rounded-lg border border-student-rim bg-card p-4"><p className="text-xs font-bold uppercase text-muted-foreground">Your streak</p><p className="mt-2 text-2xl font-semibold">{streak?.current} days</p><p className="mt-1 text-xs text-muted-foreground">{streak?.total} attendance days this month</p></div>}
      </section>}

      <div className="grid gap-10 lg:grid-cols-2">
        <TileGroup title="Sell & earn" items={extras} />
        <TileGroup title="Connect & grow" items={community} />
      </div>
    </div>
  </div>;
}