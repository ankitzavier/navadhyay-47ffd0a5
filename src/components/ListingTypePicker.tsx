import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { BookOpen, Home, School, GraduationCap, Hotel, Sparkles } from 'lucide-react';

export type ListingPickerType = 'library' | 'pg' | 'hostel' | 'school' | 'staff' | 'coaching';

const OPTIONS: { type: ListingPickerType; icon: any; title: string; desc: string; color: string }[] = [
  { type: 'library', icon: BookOpen, title: 'Library', desc: 'Promote a library, seat plan or membership', color: 'bg-accent/10 text-accent' },
  { type: 'pg', icon: Home, title: 'PG', desc: 'Paying guest accommodation', color: 'bg-blue-500/10 text-blue-600' },
  { type: 'hostel', icon: Hotel, title: 'Hostel', desc: 'Hostel rooms for students', color: 'bg-purple-500/10 text-purple-600' },
  { type: 'school', icon: School, title: 'School', desc: 'List a school or institution', color: 'bg-orange-500/10 text-orange-600' },
  { type: 'coaching', icon: Sparkles, title: 'Coaching Center', desc: 'JEE / NEET / UPSC / SSC coaching', color: 'bg-pink-500/10 text-pink-600' },
  { type: 'staff', icon: GraduationCap, title: 'Teacher / Tuition', desc: 'Tutors, staff or coaching faculty', color: 'bg-emerald-500/10 text-emerald-600' },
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
    </DialogContent>
  </Dialog>
);
