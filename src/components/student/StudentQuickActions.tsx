import { useNavigate } from 'react-router-dom';
import { BookOpen, BedDouble, Library, ChevronRight } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';

const actions = [
  { icon: Library, title: 'Library dhoondho', body: 'Nearest study library aur seat', to: '/student/explore?q=library' },
  { icon: BookOpen, title: 'Books sell & buy', body: 'Purani books becho ya sasti lo', to: '/student/explore?type=books' },
  { icon: BedDouble, title: 'Nearest room', body: 'PG aur hostel aapke paas', to: '/student/explore?q=pg' },
];

export default function StudentQuickActions({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const navigate = useNavigate();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="top" className="rounded-b-3xl">
        <SheetHeader><SheetTitle>Aaj kya chahiye?</SheetTitle></SheetHeader>
        <div className="mt-4 space-y-2">
          {actions.map(({ icon: Icon, title, body, to }) => (
            <button key={title} type="button" onClick={() => { onOpenChange(false); navigate(to); }} className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left transition active:scale-[0.98] hover:border-primary">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
              <span className="flex-1"><span className="block font-semibold">{title}</span><span className="text-sm text-muted-foreground">{body}</span></span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
