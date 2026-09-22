import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { BookOpen, Home, School, GraduationCap, Hotel, Sparkles, NotebookPen, Users } from 'lucide-react';

export type ListingPickerType = 'library' | 'pg' | 'hostel' | 'school' | 'staff' | 'coaching' | 'notes_books' | 'room_rent';

const OPTIONS: { type: ListingPickerType; icon: any; title: string; desc: string; color: string }[] = [
  { type: 'notes_books', icon: NotebookPen, title: 'Books / Notes', desc: 'Sell or share study material', color: 'bg-amber-500/10 text-amber-600' },
  { type: 'staff', icon: GraduationCap, title: 'Teacher / Tuition', desc: 'Tutors, staff or coaching faculty', color: 'bg-emerald-500/10 text-emerald-600' },
  { type: 'room_rent', icon: Users, title: 'Find Room Partner', desc: 'Roommate / shared room listings', color: 'bg-blue-500/10 text-blue-600' },
];

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onPick: (type: ListingPickerType) => void;
}

export const ListingTypePicker = ({ open, onOpenChange, onPick }: Props) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>What do you want to list?</DialogTitle>
        <DialogDescription>Pick a category to start. You can edit details next.</DialogDescription>
      </DialogHeader>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
        {OPTIONS.map(opt => {
          const Icon = opt.icon;
          return (
            <button
              key={opt.type}
              onClick={() => { onPick(opt.type); onOpenChange(false); }}
              className="text-left p-4 rounded-2xl border border-border hover:border-accent hover:bg-accent/5 transition-all group"
            >
              <div className={`w-10 h-10 rounded-xl ${opt.color} flex items-center justify-center mb-2 group-hover:scale-110 transition-transform`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="font-semibold text-foreground text-sm">{opt.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{opt.desc}</p>
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-muted-foreground text-center mt-2">Coaching, libraries, PGs and hostels are added by the Super Admin.</p>
    </DialogContent>
  </Dialog>
);
