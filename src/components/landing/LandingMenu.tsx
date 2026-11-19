import { Link } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

type L = { label: string; to: string };
const groups: Record<'student' | 'owner', { title: string; links: L[] }[]> = {
  student: [
    { title: 'Students', links: [{ label: 'Library dhoondho', to: '/student/explore?q=library' }, { label: 'PG / Hostel room', to: '/student/explore?q=pg' }, { label: 'Books buy & sell', to: '/student/explore?type=books' }] },
    { title: 'Business', links: [{ label: 'Owners ke liye', to: '/admin' }, { label: 'Listing add karo', to: '/auth?role=admin&mode=signup' }, { label: 'Book a meeting', to: '/admin/book-meeting' }] },
    { title: 'Company', links: [{ label: 'About Navadhyay', to: '/blog' }, { label: 'Study guides (Blog)', to: '/blog' }, { label: 'Explore', to: '/student/explore' }] },
    { title: 'Support', links: [{ label: 'Help Center', to: '/help' }, { label: 'Student guide', to: '/help/students' }, { label: 'Basic problems', to: '/help/troubleshooting' }, { label: 'Privacy & Terms', to: '/privacy' }] },
  ],
  owner: [
    { title: 'Business', links: [{ label: 'Library / PG / Hostel listing', to: '/auth?role=admin&mode=signup' }, { label: 'Book a meeting', to: '/admin/book-meeting' }] },
    { title: 'Students', links: [{ label: 'Student app', to: '/' }, { label: 'Explore places', to: '/student/explore' }] },
    { title: 'Company', links: [{ label: 'About & Blog', to: '/blog' }] },
    { title: 'Support', links: [{ label: 'Help Center', to: '/help' }, { label: 'Owner guide', to: '/help/owners' }, { label: 'Basic problems', to: '/help/troubleshooting' }, { label: 'Privacy & Terms', to: '/privacy' }] },
  ],
};

export default function LandingMenu({ audience }: { audience: 'student' | 'owner' }) {
  return (
    <Sheet>
      <SheetTrigger asChild><Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></Button></SheetTrigger>
      <SheetContent side="right" className="w-[85vw] max-w-sm overflow-y-auto">
        <SheetHeader><SheetTitle>Menu</SheetTitle></SheetHeader>
        <nav className="mt-6 space-y-6">
          {groups[audience].map((g) => (
            <div key={g.title}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">{g.title}</p>
              <ul className="space-y-1">{g.links.map((l) => <li key={l.label}><SheetClose asChild><Link to={l.to} className="block rounded-xl px-3 py-2.5 font-medium hover:bg-muted">{l.label}</Link></SheetClose></li>)}</ul>
            </div>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
