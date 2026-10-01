import { useState, type ComponentType } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Flame, Lightbulb, MapPin, Megaphone, MessageCircle, Search, Sparkles } from 'lucide-react';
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
type Action = { icon: ComponentType<{ className?: string }>; label: string; path: string };
type Tone = 'blue' | 'green' | 'orange' | 'gray';

const browse: Action[] = [
  { icon: VecBook, label: 'Libraries', path: '/student/explore?type=library' },
  { icon: VecHouse, label: 'Hostels', path: '/student/explore?type=hostel' },
  { icon: VecBed, label: 'PG / Rooms', path: '/student/explore?type=pg' },
  { icon: VecPencil, label: 'Notes & Books', path: '/student/explore?type=notes' },
  { icon: VecCalendar, label: 'Booking', path: '' },
  { icon: VecUsers, label: 'Find Partner', path: '/student/buddies' },
];
const tools: Action[] = [
  { icon: VecNote, label: 'Notes', path: '/student/notes' },
  { icon: VecChat, label: 'Chatbot', path: '/student/chat' },
  { icon: VecTimer, label: 'Study Timer', path: '/student/study-timer' },
  { icon: VecChart, label: 'Study Tracker', path: '/student/study-tracker' },
  { icon: Calculator, label: 'Calculator', path: '/student/calculator' },
];
const extras: Action[] = [
  { icon: VecCap, label: 'Home Tuition', path: '/student/create-listing?type=home_tuition' },
  { icon: VecPencil, label: 'Notes & Books', path: '/student/create-listing?type=notes_books' },
  { icon: VecDoor, label: 'Room Rent', path: '/student/create-listing?type=room_rent' },
  { icon: VecTool, label: 'Service', path: '/student/create-listing?type=service' },
];
const community: Action[] = [
  { icon: VecUsers, label: 'Find Partner', path: '/student/buddies' },
  { icon: Trophy, label: 'Ranking', path: '/student/ranking' },
  { icon: VecCommunity, label: 'Community', path: '/student/chat-hub?tab=community' },
];
const tones: Record<Tone, { icon: string; line: string; text: string }> = {
  blue: { icon: 'bg-student-blue/10 text-student-blue', line: 'bg-student-blue', text: 'text-student-blue' },
  green: { icon: 'bg-student-green/10 text-student-green', line: 'bg-student-green', text: 'text-student-green' },
  orange: { icon: 'bg-student-orange/10 text-student-orange', line: 'bg-student-orange', text: 'text-student-orange' },
  gray: { icon: 'bg-student-gray/10 text-student-gray', line: 'bg-student-gray', text: 'text-student-gray' },
};

function ActionSection({ title, description, items, tone }: { title: string; description: string; items: Action[]; tone: Tone }) {
  const navigate = useNavigate();
  const color = tones[tone];
  return <section className="min-w-0 border-t border-student-rim pt-6 sm:pt-8">
    <div className="mb-5 flex items-start gap-3">
      <span className={`mt-1 h-8 w-1 shrink-0 rounded-full ${color.line}`} />
      <div><h2 className="student-heading text-lg font-semibold sm:text-xl">{title}</h2><p className="mt-0.5 text-sm text-muted-foreground">{description}</p></div>
    </div>
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
      {items.map(({ icon: Icon, label, path }) => <Button key={label} variant="outline" onClick={() => path ? navigate(path) : toast.info('Coming soon!')}
        className="group h-[94px] min-w-0 flex-col items-start justify-between whitespace-normal rounded-lg border-student-rim bg-card p-3.5 text-left shadow-none hover:border-student-blue/40 hover:bg-card">
        <span className={`flex h-9 w-9 items-center justify-center rounded-md ${color.icon}`}><Icon className="h-5 w-5" /></span>
        <span className="w-full text-xs font-semibold leading-snug text-student-ink sm:text-sm">{label}</span>
      </Button>)}
    </div>
  </section>;
}

export default function StudentHomeFocus({ name, goal, greeting, quote, tip, announcements, nearbyLibraries, memberships, streak, avatarUrl }: Props) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const firstName = name.trim().split(' ')[0] || 'Student';
  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    if (search.trim()) navigate(`/student/explore?q=${encodeURIComponent(search.trim())}`);
    else navigate('/student/explore');
  };
  return <div className="student-home-design min-h-screen bg-student-surface pb-32 text-student-ink md:pb-16">
    <header className="sticky top-0 z-20 border-b border-student-rim bg-student-surface/95 px-4 backdrop-blur-xl sm:px-6 lg:px-10">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3">
        <p className="student-heading text-lg font-bold text-student-blue md:hidden">Navadhyay<span className="text-student-orange">.</span></p>
        <p className="hidden text-sm font-semibold text-student-ink md:block">Student home</p>
        <div className="flex items-center gap-1">
          <NotificationBell />
          <Button variant="ghost" size="icon" title="Chat" aria-label="Chat" onClick={() => navigate('/student/chat-hub')}><MessageCircle className="h-5 w-5" /></Button>
          <Button variant="ghost" size="icon" title="Profile" aria-label="Profile" onClick={() => navigate('/student/profile')}>
            {avatarUrl ? <img src={avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" /> : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-student-blue/10 text-xs font-bold text-student-blue">{firstName.charAt(0).toUpperCase()}</span>}
          </Button>
        </div>
      </div>
    </header>

    <main className="mx-auto max-w-6xl space-y-8 px-4 pt-7 sm:px-6 lg:space-y-10 lg:px-10 lg:pt-10">
      <section>
        <p className="text-sm font-medium text-muted-foreground">{greeting}{goal ? ` · ${goal}` : ''}</p>
        <h1 className="student-heading mt-1 text-[26px] font-semibold leading-tight sm:text-3xl">What are you looking for, {firstName}?</h1>
        <form onSubmit={submitSearch} role="search" className="relative mt-6 flex items-center rounded-lg border border-student-rim bg-card p-1.5 shadow-sm focus-within:ring-2 focus-within:ring-student-blue/25">
          <Search className="ml-3 h-5 w-5 shrink-0 text-student-blue" />
          <Input aria-label="Search libraries, hostels, coaching" placeholder="Libraries, PGs, books..." value={search} onChange={event => setSearch(event.target.value)} className="h-11 min-w-0 flex-1 border-0 bg-transparent px-3 shadow-none focus-visible:ring-0" />
          <Button type="submit" size="icon" aria-label="Search" className="h-10 w-10 shrink-0 rounded-md bg-student-blue text-primary-foreground hover:bg-student-blue/90"><ArrowRight className="h-5 w-5" /></Button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {[{ label: 'Library', path: '/student/explore?type=library' }, { label: 'PG / Room', path: '/student/explore?type=pg' }, { label: 'Books', path: '/student/explore?type=notes' }].map(item => <Button key={item.label} variant="outline" size="sm" onClick={() => navigate(item.path)} className="h-9 rounded-full border-student-rim bg-card px-4 text-xs text-student-ink hover:border-student-blue hover:bg-student-blue/5">{item.label}</Button>)}
        </div>
      </section>

      {(memberships?.length || streak?.current) ? <section className="grid gap-2.5 sm:grid-cols-2">
        {(memberships?.length ?? 0) > 0 && <Button variant="outline" onClick={() => navigate('/student/my-library')} className="h-auto min-h-[90px] justify-start gap-3 rounded-lg border-student-green/20 bg-student-green/5 p-4 text-left hover:bg-student-green/10">
          <BookOpen className="h-6 w-6 shrink-0 text-student-green" /><span className="min-w-0"><span className="block text-xs text-muted-foreground">Your library</span><span className="block truncate text-sm font-semibold text-student-ink">{memberships?.[0]?.libraries?.name || 'My Library'}</span></span><ArrowRight className="ml-auto h-4 w-4 text-student-green" />
        </Button>}
        {(streak?.current ?? 0) > 0 && <div className="flex min-h-[90px] items-center gap-3 rounded-lg border border-student-orange/20 bg-student-orange/5 p-4"><Flame className="h-6 w-6 text-student-orange" /><div><p className="text-sm font-semibold">{streak?.current}-day streak</p><p className="text-xs text-muted-foreground">{streak?.total} attendance days this month</p></div></div>}
      </section> : null}

      <ActionSection title="Explore nearby" description="Find your next place to study or stay." items={browse} tone="blue" />
      <ActionSection title="Study tools" description="Keep your learning in motion." items={tools} tone="green" />

      {(announcements.length > 0 || (nearbyLibraries?.length ?? 0) > 0) && <section className="grid gap-6 border-t border-student-rim pt-6 lg:grid-cols-2">
        {announcements.length > 0 && <div><h2 className="student-heading mb-3 flex items-center gap-2 text-lg font-semibold"><Megaphone className="h-5 w-5 text-student-orange" />From your library</h2><div className="space-y-2">{announcements.map(a => <div key={a.id} className="border-b border-student-rim py-3"><p className="text-sm font-semibold">{a.libraryName} <span className="ml-2 text-xs font-normal text-muted-foreground">{new Date(a.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span></p><p className="mt-1 text-sm text-muted-foreground">{a.text.replace('📢 ', '')}</p></div>)}</div></div>}
        {(nearbyLibraries?.length ?? 0) > 0 && <div><h2 className="student-heading mb-3 flex items-center gap-2 text-lg font-semibold"><MapPin className="h-5 w-5 text-student-blue" />Near you</h2><div className="space-y-2">{nearbyLibraries?.map(lib => <Button key={lib.id} variant="outline" onClick={() => navigate(`/student/library/${lib.id}`)} className="h-auto min-h-16 w-full justify-between gap-3 rounded-lg border-student-rim bg-card px-4 py-3 text-left"><span className="min-w-0"><span className="block truncate text-sm font-semibold">{lib.name}</span><span className="block truncate text-xs font-normal text-muted-foreground">{lib.address}</span></span>{lib.monthly_rate && <span className="shrink-0 text-xs text-student-blue">₹{lib.monthly_rate}/mo</span>}</Button>)}</div></div>}
      </section>}

      <ActionSection title="Sell & earn" description="Share what you know and what you no longer need." items={extras} tone="orange" />
      <ActionSection title="Connect & grow" description="Good company makes progress easier." items={community} tone="gray" />
      <section className="grid gap-3 border-t border-student-rim pt-6 text-sm text-muted-foreground sm:grid-cols-2">
        <p className="flex items-start gap-2"><Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-student-orange" />{quote}</p>
        <p className="flex items-start gap-2"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-student-green" />{tip}</p>
      </section>
    </main>
  </div>;
}
