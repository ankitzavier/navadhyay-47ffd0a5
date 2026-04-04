import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import StudentBottomNav from '@/components/StudentBottomNav';
import { ArrowLeft, MapPin, Clock, IndianRupee, Armchair, Loader2, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const LibraryDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showInquiry, setShowInquiry] = useState(false);
  const [inquiryForm, setInquiryForm] = useState({ name: '', phone: '', address: '', shift: 'morning', message: '' });

  const { data: library, isLoading } = useQuery({
    queryKey: ['library-detail', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('libraries').select('*').eq('id', id!).single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: membership } = useQuery({
    queryKey: ['my-membership', id, user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('student_memberships').select('*')
        .eq('library_id', id!).eq('student_user_id', user!.id).maybeSingle();
      return data;
    },
    enabled: !!id && !!user,
  });

  const { data: seatInfo } = useQuery({
    queryKey: ['library-seats', id],
    queryFn: async () => {
      const { data } = await supabase.from('seats').select('is_occupied').eq('library_id', id!);
      const total = data?.length ?? 0;
      const available = data?.filter(s => !s.is_occupied).length ?? 0;
      return { total, available };
    },
    enabled: !!id,
  });

  const registerMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('student_memberships').insert({
        student_user_id: user!.id, library_id: id!,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-membership'] });
      toast.success('Membership requested! Wait for admin approval.');
      setShowInquiry(false);
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!library) return null;

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="w-5 h-5" />
        </Button>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-0 shadow-lg overflow-hidden">
            <div className="h-40 bg-gradient-to-br from-primary to-accent flex items-end p-5">
              <h1 className="text-2xl font-bold text-white">{library.name}</h1>
            </div>
            <CardContent className="p-5 space-y-4">
              {library.address && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="w-4 h-4" /><span>{library.address}</span>
                </div>
              )}

              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                {library.opening_time && library.closing_time && (
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    <span>{String(library.opening_time).slice(0, 5)} - {String(library.closing_time).slice(0, 5)}</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <IndianRupee className="w-4 h-4" />
                  <span>{library.pricing_model === 'hourly' ? `₹${library.hourly_rate}/hr` : `₹${library.monthly_rate}/mo`}</span>
                </div>
              </div>

              {seatInfo && (
                <div className="flex items-center gap-2">
                  <Armchair className="w-4 h-4 text-accent" />
                  <span className="text-sm font-medium">{seatInfo.available} / {seatInfo.total} seats available</span>
                </div>
              )}

              <div className="pt-3 border-t border-border">
                {membership ? (
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-accent/5">
                    <CheckCircle className="w-5 h-5 text-accent" />
                    <div>
                      <p className="font-medium text-foreground">Membership {membership.status}</p>
                      <p className="text-xs text-muted-foreground">Code: #{membership.unique_code}</p>
                    </div>
                    <Badge variant="secondary" className="ml-auto">{membership.status}</Badge>
                  </div>
                ) : (
                  <Button className="w-full h-12" onClick={() => setShowInquiry(true)}>
                    Register for Membership
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Inquiry / Registration Dialog */}
        <Dialog open={showInquiry} onOpenChange={setShowInquiry}>
          <DialogContent className="max-w-sm">
            <DialogHeader><DialogTitle>Register at {library.name}</DialogTitle></DialogHeader>
            <div className="space-y-3 mt-2">
              <div><Label className="text-xs">Full Name</Label><Input value={inquiryForm.name} onChange={e => setInquiryForm({ ...inquiryForm, name: e.target.value })} placeholder="Your name" className="mt-1" /></div>
              <div><Label className="text-xs">Phone Number</Label><Input value={inquiryForm.phone} onChange={e => setInquiryForm({ ...inquiryForm, phone: e.target.value })} placeholder="Phone number" className="mt-1" type="tel" /></div>
              <div><Label className="text-xs">Address</Label><Input value={inquiryForm.address} onChange={e => setInquiryForm({ ...inquiryForm, address: e.target.value })} placeholder="Your address" className="mt-1" /></div>
              <div>
                <Label className="text-xs">Preferred Shift</Label>
                <Select value={inquiryForm.shift} onValueChange={v => setInquiryForm({ ...inquiryForm, shift: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="morning">Morning (6AM - 12PM)</SelectItem>
                    <SelectItem value="afternoon">Afternoon (12PM - 6PM)</SelectItem>
                    <SelectItem value="evening">Evening (6PM - 10PM)</SelectItem>
                    <SelectItem value="full_day">Full Day</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Message (optional)</Label><Textarea value={inquiryForm.message} onChange={e => setInquiryForm({ ...inquiryForm, message: e.target.value })} placeholder="Any questions or notes..." className="mt-1" rows={2} /></div>
              <Button className="w-full h-11" onClick={() => registerMutation.mutate()} disabled={registerMutation.isPending}>
                {registerMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Submit & Request Membership'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default LibraryDetail;
