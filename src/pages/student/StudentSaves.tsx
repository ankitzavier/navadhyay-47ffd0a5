import { useNavigate } from '@/lib/router-compat';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useSavedItems } from '@/hooks/useSavedItems';
import { ArrowLeft, Bookmark, MapPin, BookOpen, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import LazyImage from '@/components/LazyImage';
import StudentBottomNav from '@/components/StudentBottomNav';
import { motion } from 'framer-motion';

const StudentSaves = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: saves = [], isLoading } = useSavedItems();

  const listingIds = saves.filter((s: any) => s.item_type === 'listing').map((s: any) => s.item_id);
  const libraryIds = saves.filter((s: any) => s.item_type === 'library').map((s: any) => s.item_id);

  const { data: listings = [] } = useQuery({
    queryKey: ['saved-listings', listingIds],
    enabled: listingIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase.from('listings').select('id,title,price,image_url,image_urls,type,city,area').in('id', listingIds);
      return data || [];
    },
  });

  const { data: libraries = [] } = useQuery({
    queryKey: ['saved-libraries', libraryIds],
    enabled: libraryIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase.from('libraries').select('id,name,city,area,logo_url,images').in('id', libraryIds);
      return data || [];
    },
  });

  if (!user) {
    return <div className="min-h-screen flex items-center justify-center"><p className="text-sm text-muted-foreground">Sign in to view saves</p></div>;
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-border px-3 py-2 flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
        <h1 className="text-base font-bold flex-1">My Saves 💾</h1>
        <span className="text-xs text-muted-foreground">{saves.length} item{saves.length === 1 ? '' : 's'}</span>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-3">
        {isLoading ? (
          <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : saves.length === 0 ? (
          <div className="text-center py-20">
            <Bookmark className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm font-semibold">No saves yet</p>
            <p className="text-xs text-muted-foreground mt-1">Tap the bookmark icon on any listing or library to save it here.</p>
            <Button className="mt-4" size="sm" onClick={() => navigate('/student/listings')}>Browse Marketplace</Button>
          </div>
        ) : (
          <Tabs defaultValue="listings">
            <TabsList className="w-full">
              <TabsTrigger value="listings" className="flex-1 gap-1"><BookOpen className="w-3.5 h-3.5" /> Listings ({listings.length})</TabsTrigger>
              <TabsTrigger value="libraries" className="flex-1 gap-1"><Home className="w-3.5 h-3.5" /> Libraries ({libraries.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="listings" className="mt-3 space-y-2">
              {listings.length === 0 ? <p className="text-xs text-muted-foreground text-center py-6">No saved listings</p> : listings.map((l: any, i: number) => (
                <motion.div key={l.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card className="border-0 shadow-xs cursor-pointer hover:bg-muted/30 transition" onClick={() => navigate(`/student/listings/${l.id}`)}>
                    <CardContent className="p-3 flex gap-3">
                      <div className="w-16 h-16 rounded-lg bg-muted overflow-hidden shrink-0">
                        {(l.image_urls?.[0] || l.image_url) ? <LazyImage src={l.image_urls?.[0] || l.image_url} alt={l.title} className="w-full h-full" /> : <div className="w-full h-full flex items-center justify-center text-2xl">📦</div>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{l.title}</p>
                        {l.price !== null && <p className="text-sm font-bold text-accent">{Number(l.price) === 0 ? 'Free' : `₹${l.price}`}</p>}
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5"><MapPin className="w-3 h-3" />{[l.area, l.city].filter(Boolean).join(', ') || '—'}</p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </TabsContent>
            <TabsContent value="libraries" className="mt-3 space-y-2">
              {libraries.length === 0 ? <p className="text-xs text-muted-foreground text-center py-6">No saved libraries</p> : libraries.map((l: any, i: number) => (
                <motion.div key={l.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card className="border-0 shadow-xs cursor-pointer hover:bg-muted/30 transition" onClick={() => navigate(`/student/library/${l.id}`)}>
                    <CardContent className="p-3 flex gap-3">
                      <div className="w-16 h-16 rounded-lg bg-muted overflow-hidden shrink-0">
                        {(l.logo_url || l.images?.[0]) ? <LazyImage src={l.logo_url || l.images[0]} alt={l.name} className="w-full h-full" /> : <div className="w-full h-full flex items-center justify-center text-2xl">📚</div>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{l.name}</p>
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5"><MapPin className="w-3 h-3" />{[l.area, l.city].filter(Boolean).join(', ') || '—'}</p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </TabsContent>
          </Tabs>
        )}
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default StudentSaves;
