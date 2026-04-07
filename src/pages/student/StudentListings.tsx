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
import { ArrowLeft, Plus, Trash2, Copy, Loader2, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const StudentListings = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: listings, isLoading } = useQuery({
    queryKey: ['my-listings', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('listings').select('*').eq('user_id', user!.id).order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('listings').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['my-listings'] }); toast.success('Listing deleted'); },
  });

  const typeLabels: Record<string, string> = { room_rent: '🏠 Room Rent', coaching: '📚 Coaching', service: '🔧 Service', notes_books: '📖 Notes & Books', home_tuition: '🎓 Home Tuition', find_partner: '🤝 Find Partner' };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-muted"><ArrowLeft className="w-5 h-5" /></button>
            <h1 className="text-xl font-bold text-foreground">My Listings</h1>
          </div>
          <Button size="sm" onClick={() => navigate('/student/create-listing')} className="rounded-xl gap-1">
            <Plus className="w-4 h-4" /> New
          </Button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : !listings?.length ? (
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
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        {item.price && <span>₹{item.price}</span>}
                        {item.city && <span>{item.city}</span>}
                      </div>
                      <button onClick={() => { navigator.clipboard.writeText(item.access_code); toast.success('Access code copied!'); }}
                        className="flex items-center gap-1 text-xs font-mono bg-accent/10 text-accent px-2 py-1 rounded-lg">
                        <Copy className="w-3 h-3" /> {item.access_code}
                      </button>
                      <button onClick={() => {
                        const text = encodeURIComponent(`Check out "${item.title}" on Navadhyay!\n${item.description ? item.description + '\n' : ''}${item.price ? '💰 ₹' + item.price + '\n' : ''}${item.city ? '📍 ' + item.city : ''}`);
                        window.open(`https://wa.me/?text=${text}`, '_blank');
                      }} className="flex items-center gap-1 text-xs bg-green-500/10 text-green-600 px-2 py-1 rounded-lg">
                        <Share2 className="w-3 h-3" /> Share
                      </button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
      <FloatingChatButton />
      <StudentBottomNav />
    </div>
  );
};

export default StudentListings;
