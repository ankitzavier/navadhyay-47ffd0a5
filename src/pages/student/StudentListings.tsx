import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import StudentBottomNav from '@/components/StudentBottomNav';
import FloatingChatButton from '@/components/FloatingChatButton';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Plus, Trash2, Copy, Loader2, Share2, Star, MessageCircle, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const StudentListings = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [view, setView] = useState<'student' | 'business'>('student');

  const { data: listings, isLoading } = useQuery({
    queryKey: ['my-listings', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('listings').select('*').eq('user_id', user!.id).order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  const { data: businessListings = [], isLoading: bizLoading } = useQuery({
    queryKey: ['business-listings'],
    queryFn: async () => {
      const { data } = await supabase.from('libraries').select('id, name, address, monthly_rate, business_type').eq('approval_status', 'approved').order('created_at', { ascending: false }).limit(20);
      return data || [];
    },
    enabled: view === 'business',
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('listings').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['my-listings'] }); toast.success('Listing deleted'); },
  });

  const typeLabels: Record<string, string> = { room_rent: '🏠 Room Rent', coaching: '📚 Coaching', service: '🔧 Service', notes_books: '📖 Notes & Books', home_tuition: '🎓 Home Tuition', find_partner: '🤝 Find Partner' };
  const bizTypeLabels: Record<string, string> = { library: '📖 Library', coaching: '📚 Coaching', hostel: '🏨 Hostel', pg: '🏠 PG', school: '🏫 School' };

  const isLoaded = view === 'student' ? !isLoading : !bizLoading;

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-muted"><ArrowLeft className="w-5 h-5" /></button>
            <h1 className="text-xl font-bold text-foreground">My Listings</h1>
          </div>
          <Button size="sm" onClick={() => navigate('/student/create-listing')} className="rounded-xl gap-1">
            <Plus className="w-4 h-4" /> New
          </Button>
        </div>

        {/* Toggle */}
        <div className="flex gap-2 mb-4">
          <button onClick={() => setView('student')} className={`flex-1 py-2 rounded-xl text-xs font-medium transition-all ${view === 'student' ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'}`}>
            Student Listings
          </button>
          <button onClick={() => setView('business')} className={`flex-1 py-2 rounded-xl text-xs font-medium transition-all ${view === 'business' ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'}`}>
            Business Listings
          </button>
        </div>

        {!isLoaded ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : view === 'student' ? (
          !listings?.length ? (
            <div className="text-center py-16">
              <p className="text-muted-foreground mb-4">No listings yet</p>
              <Button onClick={() => navigate('/student/create-listing')}>Create Your First Listing</Button>
            </div>
          ) : (
            <div className="space-y-3">
              {listings.map((item: any, i: number) => (
                <motion.div key={item.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card className="border-0 shadow-sm">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <Badge variant="secondary" className="text-[10px] mb-1">{typeLabels[item.type] || item.type}</Badge>
                          <h3 className="font-semibold text-foreground">{item.title}</h3>
                        </div>
                        <button onClick={() => deleteMutation.mutate(item.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {item.description && <p className="text-sm text-muted-foreground mb-2 line-clamp-2">{item.description}</p>}
                      {/* Owner sees full info; toggles only affect public view */}
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground mb-2 flex-wrap">
                        {item.hide_address && <span className="inline-flex items-center gap-1 bg-accent/10 text-accent px-1.5 py-0.5 rounded"><Lock className="w-3 h-3" /> Address hidden</span>}
                        {item.hide_contact && <span className="inline-flex items-center gap-1 bg-accent/10 text-accent px-1.5 py-0.5 rounded"><Lock className="w-3 h-3" /> Phone hidden</span>}
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          {(item.price !== null && item.price !== undefined) && <span>{Number(item.price) === 0 ? 'Free 🎁' : `₹${item.price}`}</span>}
                          {[item.area, item.city, item.pin_code].filter(Boolean).length > 0 && (
                            <span>{[item.area, item.city, item.pin_code].filter(Boolean).join(' · ')}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <Button size="sm" variant="outline" className="gap-1 text-xs h-7" onClick={(e) => {
                            e.stopPropagation();
                            navigate('/student/chat-hub');
                            toast.info('Contact seller privately via Chat Hub');
                          }}>
                            <MessageCircle className="w-3 h-3" /> Chat
                          </Button>
                          <button onClick={() => {
                            const text = encodeURIComponent(`Check out "${item.title}" on Navadhyay!\n${item.description ? item.description + '\n' : ''}${item.price ? '💰 ₹' + item.price + '\n' : ''}${item.city ? '📍 ' + item.city : ''}`);
                            window.open(`https://wa.me/?text=${text}`, '_blank');
                          }} className="flex items-center gap-1 text-xs bg-green-500/10 text-green-600 px-2 py-1 rounded-lg">
                            <Share2 className="w-3 h-3" /> Share
                          </button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )
        ) : (
          businessListings.length === 0 ? (
            <div className="text-center py-16"><p className="text-muted-foreground">No business listings found</p></div>
          ) : (
            <div className="space-y-3">
              {businessListings.map((biz: any, i: number) => (
                <motion.div key={biz.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-1 cursor-pointer" onClick={() => navigate(`/student/library/${biz.id}`)}>
                        <div>
                          <Badge variant="secondary" className="text-[10px] mb-1">{bizTypeLabels[biz.business_type] || biz.business_type}</Badge>
                          <h3 className="font-semibold text-foreground">{biz.name}</h3>
                        </div>
                        <LibraryStarRating libraryId={biz.id} />
                      </div>
                      {biz.address && <p className="text-sm text-muted-foreground mb-1">{biz.address}</p>}
                      <div className="flex items-center justify-between mt-2">
                        {biz.monthly_rate > 0 && <p className="text-sm font-semibold text-accent">₹{biz.monthly_rate}/mo</p>}
                        <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/student/chat-hub`);
                          toast.info('Message the library admin from Chat Hub');
                        }}>
                          <MessageCircle className="w-3 h-3" /> Message
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )
        )}
      </div>
      <FloatingChatButton />
      <StudentBottomNav />
    </div>
  );
};

const LibraryStarRating = ({ libraryId }: { libraryId: string }) => {
  const { data: avg } = useQuery({
    queryKey: ['lib-rating', libraryId],
    queryFn: async () => {
      const { data } = await supabase.from('reviews').select('rating').eq('library_id', libraryId);
      if (!data || data.length === 0) return null;
      return (data.reduce((s, r) => s + r.rating, 0) / data.length).toFixed(1);
    },
    staleTime: 60000,
  });
  if (!avg) return null;
  return (
    <div className="flex items-center gap-0.5 text-xs text-yellow-600">
      <Star className="w-3 h-3 fill-yellow-500 text-yellow-500" />
      <span className="font-medium">{avg}</span>
    </div>
  );
};

export default StudentListings;
