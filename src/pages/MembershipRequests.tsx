import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import AdminLayout from '@/components/AdminLayout';
import { CheckCircle, XCircle, Loader2, UserCheck, Clock, ArrowLeft, MapPin, GraduationCap, MessageCircle, BookOpen } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const MembershipRequests = () => {
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: requests, isLoading } = useQuery({
    queryKey: ['membership-requests', library?.id],
    queryFn: async () => {
      if (!library) return [];
      const { data, error } = await supabase.from('student_memberships').select('*').eq('library_id', library.id).order('created_at', { ascending: false });
      if (error) return [];
      const userIds = [...new Set(data.map((r: any) => r.student_user_id))];
      const { data: profiles } = await supabase.from('profiles').select('user_id, display_name, avatar_url, city, class_name, course, college_name').in('user_id', userIds);
      const profileMap: Record<string, any> = {};
      profiles?.forEach((p: any) => { profileMap[p.user_id] = p; });
      return data.map((r: any) => ({ ...r, profile: profileMap[r.student_user_id] || {} }));
    },
    enabled: !!library,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, status, studentUserId, libraryName, uniqueCode }: { id: string; status: string; studentUserId: string; libraryName: string; uniqueCode: string }) => {
      const updates: any = { status };
      if (status === 'approved') {
        updates.start_date = new Date().toISOString().split('T')[0];
        updates.end_date = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      }
      const { error } = await supabase.from('student_memberships').update(updates).eq('id', id);
      if (error) throw error;

      if (status === 'approved' && library) {
        const { data: profile } = await supabase.from('profiles').select('display_name').eq('user_id', studentUserId).maybeSingle();
        const memberName = profile?.display_name || 'Student';
        const { data: existingMember } = await supabase.from('members').select('id').eq('unique_code', uniqueCode).eq('library_id', library.id).maybeSingle();
        if (!existingMember) {
          await supabase.from('members').insert({ library_id: library.id, name: memberName, phone: 'N/A', unique_code: uniqueCode, subscription_type: 'monthly' });
        }
      }

      await supabase.from('notifications').insert({
        user_id: studentUserId,
        title: status === 'approved' ? 'Membership Approved! 🎉' : 'Membership Rejected',
        message: status === 'approved'
          ? `Your membership at ${libraryName} has been approved. You can now check in using your QR code.`
          : `Your membership request at ${libraryName} was not approved.`,
        type: status === 'approved' ? 'membership_approved' : 'membership_rejected',
      });
    },
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries({ queryKey: ['membership-requests'] });
      queryClient.invalidateQueries({ queryKey: ['members'] });
      toast.success(status === 'approved' ? 'Approved!' : 'Rejected');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const pending = requests?.filter((r: any) => r.status === 'pending') || [];
  const processed = requests?.filter((r: any) => r.status !== 'pending') || [];

  return (
    <AdminLayout title="Student Inquiries">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-5">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0"><ArrowLeft className="w-5 h-5" /></Button>
          <div>
            <h1 className="text-xl font-bold text-foreground">Student Inquiries</h1>
            <p className="text-sm text-muted-foreground">{pending.length} pending requests</p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : pending.length === 0 && processed.length === 0 ? (
          <div className="text-center py-16">
            <UserCheck className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground">No student inquiries yet</p>
          </div>
        ) : (
          <>
            {pending.length > 0 && (
              <>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Pending ({pending.length})</h2>
                <div className="space-y-3 mb-8">
                  {pending.map((req: any, i: number) => (
                    <motion.div key={req.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                      <Card className="border-0 shadow-sm border-l-4 border-l-yellow-500">
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center text-sm font-bold text-accent shrink-0">
                              {(req.profile?.display_name || 'S')[0].toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-foreground text-base">{req.profile?.display_name || 'Student'}</p>
                              <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5">
                                {req.profile?.college_name && (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1"><BookOpen className="w-3 h-3" />{req.profile.college_name}</span>
                                )}
                                {req.profile?.class_name && (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1"><GraduationCap className="w-3 h-3" />{req.profile.class_name}</span>
                                )}
                                {req.profile?.course && (
                                  <span className="text-xs text-accent bg-accent/10 px-2 py-0.5 rounded-full">{req.profile.course}</span>
                                )}
                                {req.profile?.city && (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="w-3 h-3" />{req.profile.city}</span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-2">
                                <Badge variant="secondary" className="text-[10px]"><Clock className="w-3 h-3 mr-1" />{req.subscription_type}</Badge>
                                <span className="text-[10px] text-muted-foreground">{new Date(req.created_at).toLocaleDateString('en-IN')}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2 mt-3 justify-end">
                            <Button size="sm" variant="ghost" className="h-9 gap-1 text-accent" onClick={() => navigate('/admin/chat')}>
                              <MessageCircle className="w-4 h-4" /> Contact
                            </Button>
                            <Button size="sm" variant="outline" className="text-destructive border-destructive/20 hover:bg-destructive/5 h-9"
                              onClick={() => updateMutation.mutate({ id: req.id, status: 'rejected', studentUserId: req.student_user_id, libraryName: library?.name || 'Library', uniqueCode: req.unique_code })} disabled={updateMutation.isPending}>
                              <XCircle className="w-4 h-4" />
                            </Button>
                            <Button size="sm" className="h-9 gap-1"
                              onClick={() => updateMutation.mutate({ id: req.id, status: 'approved', studentUserId: req.student_user_id, libraryName: library?.name || 'Library', uniqueCode: req.unique_code })} disabled={updateMutation.isPending}>
                              <CheckCircle className="w-4 h-4" /> Approve
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </>
            )}

            {processed.length > 0 && (
              <>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">History</h2>
                <div className="space-y-2">
                  {processed.map((req: any) => (
                    <Card key={req.id} className="border-0 shadow-sm opacity-75">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground">
                              {(req.profile?.display_name || 'S')[0].toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-foreground">{req.profile?.display_name || 'Student'}</p>
                              {req.profile?.class_name && <p className="text-[10px] text-muted-foreground">{req.profile.class_name} {req.profile.course ? `· ${req.profile.course}` : ''}</p>}
                            </div>
                          </div>
                          <Badge variant={req.status === 'approved' ? 'default' : 'destructive'} className="text-[10px]">{req.status}</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </AdminLayout>
  );
};

export default MembershipRequests;
