import { useNavigate } from '@/lib/router-compat';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Eye, Heart, MessageCircle, Pencil, Pause, Play, Trash2, Armchair, Users, CalendarCheck, Receipt, MapPin, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import ownerHeroImg from '@/assets/owner/owner-library.jpg';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { fetchOwnerPlaces, KIND_LABEL, tableFor, type OwnerPlace } from '@/lib/ownerPlaces';

const MyListings = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: places = [], isLoading } = useQuery({
    queryKey: ['owner-places', user?.id],
    queryFn: () => fetchOwnerPlaces(user!.id),
    enabled: !!user,
  });

  const { data: stats = {} } = useQuery({
    queryKey: ['owner-place-stats', user?.id, places.map((p) => p.id).join(',')],
    enabled: !!user && places.length > 0,
    queryFn: async () => {
      const db = supabase as any;
      const { data: msgs } = await db.from('messages').select('sender_id, library_id').eq('receiver_id', user!.id);
      const result: Record<string, { saves: number; enquiries: number }> = {};
      await Promise.all(places.map(async (p) => {
        const { data: saves } = await db.rpc('count_place_saves', { _id: p.id });
        const senders = new Set((msgs || []).filter((m: any) => m.library_id === p.id).map((m: any) => m.sender_id));
        result[p.id] = { saves: saves || 0, enquiries: senders.size };
      }));
      return result;
    },
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ['owner-places', user?.id] });

  const toggleActive = async (p: OwnerPlace) => {
    const { error } = await (supabase as any).from(tableFor(p.kind)).update({ is_active: !p.is_active }).eq('id', p.id);
    if (error) return toast.error('Could not update listing');
    toast.success(p.is_active ? 'Listing paused — hidden from students' : 'Listing is live again');
    refresh();
    return undefined;
  };

  const remove = async (p: OwnerPlace) => {
    const { error } = await (supabase as any).from(tableFor(p.kind)).delete().eq('id', p.id);
    if (error) return toast.error(p.kind === 'library' ? 'This library has members or records — pause it instead' : 'Could not delete listing');
    toast.success('Listing deleted');
    refresh();
    return undefined;
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-20 bg-background/90 backdrop-blur-sm border-b border-border">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center gap-3">
          <button onClick={() => navigate(-1)} aria-label="Back" className="p-2 -ml-2 rounded-full hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-bold text-lg flex-1">My listings</h1>
          <Button size="sm" onClick={() => navigate('/admin/my-listings/new')}>
            <Plus className="w-4 h-4 mr-1" /> Add listing
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-5 space-y-4">
        <section className="relative overflow-hidden rounded-3xl border border-border">
          <img src={ownerHeroImg} alt="Study library" width={1280} height={1024} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-background/10" />
          <div className="relative p-5 sm:p-7 max-w-md">
            <h2 className="text-xl sm:text-2xl font-bold">Aapki jagah, students ki pasand.</h2>
            <p className="mt-2 text-sm text-muted-foreground">Library, hostel aur PG listings post aur manage karo. Changes students ko turant dikhte hain.</p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-border/60 bg-background/70 px-3 py-2 text-sm font-semibold backdrop-blur-xl">
              <Building2 className="w-4 h-4 text-accent" /> {places.length} listing{places.length === 1 ? '' : 's'}
            </div>
          </div>
        </section>

        {isLoading ? (
          [0, 1].map((i) => <Skeleton key={i} className="h-40 w-full rounded-xl" />)
        ) : places.length === 0 ? (
          <div className="border border-dashed border-border rounded-xl p-10 text-center">
            <Building2 className="w-10 h-10 mx-auto text-muted-foreground" />
            <p className="mt-3 font-semibold">No listings yet</p>
            <p className="text-sm text-muted-foreground">Add your library, hostel or PG so students can find you.</p>
            <Button className="mt-4" onClick={() => navigate('/admin/my-listings/new')}><Plus className="w-4 h-4 mr-1" /> Add first listing</Button>
          </div>
        ) : (
          places.map((p) => {
            const s = stats[p.id] || { saves: 0, enquiries: 0 };
            return (
              <article key={p.id} className="border border-border rounded-xl bg-card overflow-hidden">
                <div className="flex gap-3 p-3">
                  <div className="w-24 h-24 rounded-lg bg-muted overflow-hidden shrink-0">
                    {p.images[0] ? <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" loading="lazy" /> :
                      <div className="w-full h-full flex items-center justify-center"><Building2 className="w-7 h-7 text-muted-foreground" /></div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="secondary">{KIND_LABEL[p.kind]}</Badge>
                      <Badge variant={p.is_active ? 'default' : 'outline'}>{p.is_active ? 'Live' : 'Paused'}</Badge>
                    </div>
                    <h2 className="font-semibold mt-1 truncate">{p.name}</h2>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 truncate"><MapPin className="w-3 h-3" />{[p.address, p.city].filter(Boolean).join(', ') || 'No address'}</p>
                    <p className="text-sm font-semibold mt-1">{p.price ? `₹${p.price}/month` : 'Price not set'}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 border-t border-border text-center text-xs">
                  <div className="py-2"><Eye className="w-4 h-4 mx-auto" /><b>{p.views}</b> views</div>
                  <div className="py-2 border-x border-border"><Heart className="w-4 h-4 mx-auto" /><b>{s.saves}</b> saves</div>
                  <button className="py-2 hover:bg-muted" onClick={() => navigate('/admin/chat')}><MessageCircle className="w-4 h-4 mx-auto" /><b>{s.enquiries}</b> enquiries</button>
                </div>
                {p.kind === 'library' && (
                  <div className="grid grid-cols-4 border-t border-border text-xs">
                    {[
                      { l: 'Seats', i: Armchair, to: '/seats' },
                      { l: 'Members', i: Users, to: '/members' },
                      { l: 'Attendance', i: CalendarCheck, to: '/attendance-history' },
                      { l: 'Billing', i: Receipt, to: '/billing' },
                    ].map(({ l, i: Icon, to }) => (
                      <button key={l} onClick={() => navigate(to)} className="py-2 hover:bg-muted flex flex-col items-center gap-0.5">
                        <Icon className="w-4 h-4" />{l}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 p-3 border-t border-border">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => navigate(`/admin/my-listings/${p.kind}/${p.id}`)}>
                    <Pencil className="w-4 h-4 mr-1" /> Edit
                  </Button>
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => toggleActive(p)}>
                    {p.is_active ? <><Pause className="w-4 h-4 mr-1" /> Pause</> : <><Play className="w-4 h-4 mr-1" /> Go live</>}
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="outline" aria-label="Delete"><Trash2 className="w-4 h-4 text-destructive" /></Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete "{p.name}"?</AlertDialogTitle>
                        <AlertDialogDescription>This removes the listing permanently. You can pause it instead to hide it temporarily.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove(p)}>Delete</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </article>
            );
          })
        )}
      </main>
    </div>
  );
};

export default MyListings;
