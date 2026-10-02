import { useState, type ComponentType } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, BookOpen, CalendarDays, Calculator, Flame, Lightbulb, MapPin,
  Megaphone, MessageCircle, Search, Sparkles, Timer, Trophy, Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  VecBed, VecBook, VecCap, VecChart, VecChat, VecCommunity, VecDoor, VecHouse,
  VecNote, VecPencil, VecTimer, VecTool, VecUsers,
} from '@/components/vectors';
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
type Action = { icon: ComponentType<{ className?: string }>; label: string; detail: string; path: string; tone: Tone; wide?: boolean };
type Tone = 'blue' | 'green' | 'orange' | 'yellow' | 'gray';

const discover: Action[] = [
  { icon: VecBook, label: 'Libraries', detail: 'Find a quiet study space', path: '/student/explore?type=library', tone: 'blue' },
  { icon: VecHouse, label: 'Hostels', detail: 'Explore student stays', path: '/student/explore?type=hostel', tone: 'green' },
  { icon: VecBed, label: 'PG / Rooms', detail: 'Places near your college', path: '/student/explore?type=pg', tone: 'gray' },
  { icon: VecPencil, label: 'Notes & Books', detail: 'Buy and sell study material', path: '/student/explore?type=notes', tone: 'yellow', wide: true },
  { icon: CalendarDays, label: 'Booking', detail: 'Reserve your study spot', path: '', tone: 'orange' },
  { icon: VecUsers, label: 'Find Partner', detail: 'Study with someone nearby', path: '/student/buddies', tone: 'blue' },
];

const studyTools: Action[] = [
  { icon: VecNote, label: 'Notes', detail: 'Capture what matters', path: '/student/notes', tone: 'yellow' },
  { icon: VecChat, label: 'Naina AI', detail: 'Ask a study question', path: '/student/chat', tone: 'blue' },
  { icon: VecTimer, label: 'Focus Timer', detail: 'Start a focused session', path: '/student/study-timer', tone: 'green' },
  { icon: VecChart, label: 'Study Tracker', detail: 'See your consistency', path: '/student/study-tracker', tone: 'orange' },
  { icon: Calculator, label: 'Calculator', detail: 'Solve it quickly', path: '/student/calculator', tone: 'gray' },
];

const earning: Action[] = [
  { icon: VecCap, label: 'Home Tuition', detail: 'Teach nearby students', path: '/student/create-listing?type=home_tuition', tone: 'blue' },
  { icon: VecPencil, label: 'Sell Books', detail: 'List books and notes', path: '/student/create-listing?type=notes_books', tone: 'yellow' },
  { icon: VecDoor, label: 'Room Rent', detail: 'Post an available room', path: '/student/create-listing?type=room_rent', tone: 'orange' },
  { icon: VecTool, label: 'Services', detail: 'Offer a useful skill', path: '/student/create-listing?type=service', tone: 'green' },
];

const community: Action[] = [
  { icon: VecUsers, label: 'Find Partner', detail: 'Meet study partners', path: '/student/buddies', tone: 'blue' },
  { icon: Trophy, label: 'Ranking', detail: 'See weekly progress', path: '/student/ranking', tone: 'yellow' },
  { icon: VecCommunity, label: 'Community', detail: 'Join the conversation', path: '/student/chat-hub?tab=community', tone: 'green' },
];

const tones: Record<Tone, { card: string; icon: string; action: string }> = {
  blue: { card: 'border-student-blue/25 bg-student-blue/10 hover:bg-student-blue/15', icon: 'bg-student-blue/15 text-student-blue ring-1 ring-student-blue/15', action: 'text-student-blue' },
  green: { card: 'border-student-green/25 bg-student-green/10 hover:bg-student-green/15', icon: 'bg-student-green/15 text-student-green ring-1 ring-student-green/15', action: 'text-student-green' },
  orange: { card: 'border-student-orange/25 bg-student-orange/10 hover:bg-student-orange/15', icon: 'bg-student-orange/15 text-student-orange ring-1 ring-student-orange/15', action: 'text-student-orange' },
  yellow: { card: 'border-student-yellow/35 bg-student-yellow/15 hover:bg-student-yellow/20', icon: 'bg-student-yellow/25 text-student-yellow-ink ring-1 ring-student-yellow/25', action: 'text-student-yellow-ink' },
  gray: { card: 'border-student-rim bg-student-gray/10 hover:bg-student-gray/15', icon: 'bg-student-gray/15 text-student-gray ring-1 ring-student-gray/15', action: 'text-student-gray' },
};

function ActionCard({ item, featured = false }: { item: Action; featured?: boolean }) {
  const navigate = useNavigate();
  const color = tones[item.tone];
  const Icon = item.icon;
  return <Button variant="outline" onClick={() => item.path ? navigate(item.path) : toast.info('Booking is coming soon')}
    className={`group h-auto min-h-[142px] w-full min-w-0 flex-col items-start justify-between whitespace-normal !rounded-2xl border p-4 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-soft sm:min-h-[154px] sm:p-5 ${color.card} ${item.wide ? 'col-span-2 min-h-[116px] sm:min-h-[136px]' : ''} ${featured ? 'md:min-h-[182px]' : ''}`}>
    <span className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-transform group-hover:-translate-y-0.5 ${color.icon}`}><Icon className="h-6 w-6" /></span>
    <span className="mt-6 flex w-full min-w-0 items-end justify-between gap-2">
      <span className="min-w-0"><span className="block text-[15px] font-bold leading-tight text-student-ink sm:text-base">{item.label}</span><span className="mt-1 block text-xs font-normal leading-snug text-muted-foreground">{item.detail}</span></span>
      <ArrowRight className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${color.action}`} />
    </span>
  </Button>;
}

function ActionGroup({ title, kicker, items }: { title: string; kicker: string; items: Action[] }) {
  return <section className="space-y-4">
    <div><p className="text-xs font-bold uppercase text-muted-foreground">{kicker}</p><h2 className="student-heading mt-1 text-xl font-bold text-student-ink sm:text-2xl">{title}</h2></div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">{items.map(item => <ActionCard key={item.label} item={item} />)}</div>
  </section>;
}

export default function StudentHomeFocus({ name, goal, greeting, quote, tip, announcements, nearbyLibraries, memberships, streak, avatarUrl }: Props) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const firstName = name.trim().split(' ')[0] || 'Student';
  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    navigate(search.trim() ? `/student/explore?q=${encodeURIComponent(search.trim())}` : '/student/explore');
  };

  return <div className="student-home-design min-h-screen bg-student-surface pb-32 text-student-ink md:pb-16">
    <header className="sticky top-0 z-20 border-b border-student-rim/70 bg-student-surface/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3">
        <div><p className="student-heading text-xl font-bold text-student-ink md:text-base">Navadhyay<span className="text-student-orange">.</span></p><p className="hidden text-xs text-muted-foreground md:block">Student workspace</p></div>
        <div className="flex items-center gap-1.5">
          <NotificationBell />
          <Button variant="ghost" size="icon" title="Chat" aria-label="Chat" onClick={() => navigate('/student/chat-hub')} className="rounded-full"><MessageCircle className="h-5 w-5" /></Button>
          <Button variant="ghost" size="icon" title="Profile" aria-label="Profile" onClick={() => navigate('/student/profile')} className="rounded-full">
            {avatarUrl ? <img src={avatarUrl} alt="" className="h-9 w-9 rounded-full object-cover ring-2 ring-card" /> : <span className="flex h-9 w-9 items-center justify-center rounded-full bg-student-blue/10 text-xs font-bold text-student-blue ring-2 ring-card">{firstName.charAt(0).toUpperCase()}</span>}
          </Button>
        </div>
      </div>
    </header>

    <main className="mx-auto max-w-6xl space-y-10 px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      <section className="grid items-stretch gap-3 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="rounded-2xl border border-student-blue/20 bg-card p-5 shadow-soft sm:p-7">
          <p className="text-sm font-semibold text-muted-foreground">{greeting}{goal ? ` · ${goal}` : ''}</p>
          <h1 className="student-heading mt-1 max-w-2xl text-2xl font-bold leading-tight sm:text-4xl">What do you need today, {firstName}?</h1>
          <form onSubmit={submitSearch} role="search" className="mt-6 flex items-center rounded-xl border border-student-blue/20 bg-student-blue/5 p-1.5 focus-within:border-student-blue/50 focus-within:ring-4 focus-within:ring-student-blue/10">
            <Search className="ml-3 h-5 w-5 shrink-0 text-student-blue" />
            <Input aria-label="Search libraries, hostels, coaching" placeholder="Library, PG, books, coaching..." value={search} onChange={event => setSearch(event.target.value)} className="h-11 min-w-0 flex-1 border-0 bg-transparent px-3 shadow-none focus-visible:ring-0" />
            <Button type="submit" size="icon" aria-label="Search" className="h-10 w-10 shrink-0 rounded-lg bg-student-blue text-primary-foreground hover:bg-student-blue/90"><ArrowRight className="h-5 w-5" /></Button>
          </form>
        </div>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-1">
          {(memberships?.length ?? 0) > 0 ? <Button variant="outline" onClick={() => navigate('/student/my-library')} className="h-auto min-h-24 justify-start gap-3 !rounded-2xl border-student-green/25 bg-student-green/10 p-4 text-left shadow-soft hover:bg-student-green/15">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-student-green/15 text-student-green"><BookOpen className="h-6 w-6" /></span><span className="min-w-0"><span className="block text-xs text-muted-foreground">Your library</span><span className="block truncate text-sm font-bold">{memberships?.[0]?.libraries?.name || 'My Library'}</span></span>
          </Button> : <Button variant="outline" onClick={() => navigate('/student/explore?type=library')} className="h-auto min-h-24 justify-start gap-3 !rounded-2xl border-student-green/25 bg-student-green/10 p-4 text-left shadow-soft hover:bg-student-green/15"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-student-green/15 text-student-green"><MapPin className="h-6 w-6" /></span><span><span className="block text-xs text-muted-foreground">Start nearby</span><span className="block text-sm font-bold">Find a library</span></span></Button>}
          <Button variant="outline" onClick={() => navigate('/student/study-tracker')} className="h-auto min-h-24 justify-start gap-3 !rounded-2xl border-student-orange/25 bg-student-orange/10 p-4 text-left shadow-soft hover:bg-student-orange/15">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-student-orange/15 text-student-orange"><Flame className="h-6 w-6" /></span><span><span className="block text-xs text-muted-foreground">Study streak</span><span className="block text-sm font-bold">{streak?.current ?? 0} days · {streak?.total ?? 0} this month</span></span>
          </Button>
        </div>
      </section>

      <section className="space-y-4">
        <div><p className="text-xs font-bold uppercase text-student-blue">Discover nearby</p><h2 className="student-heading mt-1 text-xl font-bold sm:text-2xl">Find your next place</h2></div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {discover.map((item, index) => <div key={item.label} className={`${item.wide ? 'col-span-2' : ''} ${index < 2 ? 'md:row-span-2' : ''}`}><ActionCard item={item} featured={index < 2} /></div>)}
        </div>
      </section>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1.25fr)_minmax(300px,.75fr)]">
        <ActionGroup title="Keep learning in motion" kicker="Study tools" items={studyTools} />
        <section className="space-y-4">
          <div><p className="text-xs font-bold uppercase text-student-orange">Your area</p><h2 className="student-heading mt-1 text-xl font-bold sm:text-2xl">What’s happening</h2></div>
          <div className="space-y-3 rounded-2xl border border-student-rim bg-card p-4">
            {announcements.length > 0 ? announcements.slice(0, 2).map(a => <div key={a.id} className="border-b border-student-rim pb-3 last:border-0 last:pb-0"><p className="flex items-center gap-2 text-sm font-bold"><Megaphone className="h-4 w-4 text-student-orange" />{a.libraryName}</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{a.text.replace('📢 ', '')}</p></div>) : null}
            {(nearbyLibraries?.length ?? 0) > 0 ? nearbyLibraries?.slice(0, 3).map(lib => <Button key={lib.id} variant="ghost" onClick={() => navigate(`/student/library/${lib.id}`)} className="h-auto w-full justify-start gap-3 rounded-xl p-2.5 text-left"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-student-blue/10"><MapPin className="h-4 w-4 text-student-blue" /></span><span className="min-w-0"><span className="block truncate text-sm font-bold">{lib.name}</span><span className="block truncate text-xs font-normal text-muted-foreground">{lib.monthly_rate ? `₹${lib.monthly_rate}/month` : lib.address}</span></span></Button>) : null}
            {announcements.length === 0 && (nearbyLibraries?.length ?? 0) === 0 && <div className="py-4 text-center"><MapPin className="mx-auto h-6 w-6 text-student-blue" /><p className="mt-2 text-sm font-bold">Explore your neighbourhood</p><p className="mt-1 text-xs text-muted-foreground">Nearby updates will appear here.</p></div>}
          </div>
        </section>
      </div>

      <ActionGroup title="Turn what you have into value" kicker="Sell & earn" items={earning} />
      <ActionGroup title="Progress is better together" kicker="Connect & grow" items={community} />

      <section className="grid gap-3 border-t border-student-rim pt-6 sm:grid-cols-2">
        <div className="flex gap-3 rounded-2xl bg-student-yellow/10 p-4 text-sm"><Sparkles className="h-5 w-5 shrink-0 text-student-yellow-ink" /><p className="text-muted-foreground">{quote}</p></div>
        <div className="flex gap-3 rounded-2xl bg-student-green/5 p-4 text-sm"><Lightbulb className="h-5 w-5 shrink-0 text-student-green" /><p className="text-muted-foreground">{tip}</p></div>
      </section>
    </main>
  </div>;
}