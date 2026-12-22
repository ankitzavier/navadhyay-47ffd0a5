import { useNavigate } from '@/lib/router-compat';
import { useLibrary } from '@/hooks/useLibrary';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CalendarClock, Clock, BookOpen, IndianRupee } from 'lucide-react';
import { Link } from '@/lib/router-compat';
import { motion } from 'framer-motion';
import EmptyState from '@/components/EmptyState';

interface Slot { name: string; start?: string; end?: string; subject?: string; price?: number | string; }

const Timetable = () => {
  const navigate = useNavigate();
  const { data: library } = useLibrary();

  const isCoaching = library?.business_type === 'coaching';
  const slots: Slot[] = isCoaching
    ? (Array.isArray((library as any)?.batches) ? (library as any).batches : [])
    : (Array.isArray((library as any)?.shifts) ? (library as any).shifts : []);
  const label = isCoaching ? 'Batch' : 'Shift';

  return (
    <AdminLayout title="Timetable">
      <div className="max-w-3xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-5">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-accent" /> Timetable
            </h1>
            <p className="text-xs text-muted-foreground">All {label.toLowerCase()}s for {library?.name}</p>
          </div>
        </div>

        {slots.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title={`No ${label.toLowerCase()}s yet`}
            description={`Add ${label.toLowerCase()}s in Library Settings to see your timetable here.`}
            actionLabel="Open Settings"
            onAction={() => navigate('/settings')}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {slots.map((s, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="border-0 shadow-xs overflow-hidden">
                  <div className="h-1.5 bg-gradient-to-r from-accent to-accent/40" />
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-foreground text-base truncate">{s.name || `${label} ${i + 1}`}</h3>
                      <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-accent/10 text-accent">{label}</span>
                    </div>
                    {(s.start || s.end) && (
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{s.start} – {s.end}</span>
                      </div>
                    )}
                    {isCoaching && s.subject && (
                      <div className="flex items-center gap-1.5 text-sm text-foreground">
                        <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
                        <span className="truncate">{s.subject}</span>
                      </div>
                    )}
                    {isCoaching && s.price && Number(s.price) > 0 && (
                      <div className="flex items-center gap-0.5 text-sm font-semibold text-green-600">
                        <IndianRupee className="w-3.5 h-3.5" />
                        <span>{s.price}/mo</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default Timetable;
