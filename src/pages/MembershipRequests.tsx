import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AdminLayout from '@/components/AdminLayout';
import MemberProfileSheet from '@/components/admin/MemberProfileSheet';
import { CheckCircle, XCircle, Loader2, UserCheck, Clock, ArrowLeft, MapPin, GraduationCap, MessageCircle, BookOpen, UserPlus, ChevronRight } from 'lucide-react';
import UsernameLabel from '@/components/UsernameLabel';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const MembershipRequests = () => {
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [addStudentDialog, setAddStudentDialog] = useState(false);
  const [selectedReq, setSelectedReq] = useState<any>(null);
  const [profileMember, setProfileMember] = useState<any>(null);
  const [profileTab, setProfileTab] = useState<'profile' | 'chat'>('profile');
  const [addForm, setAddForm] = useState({ name: '', phone: '', subscription_type: 'monthly', batch: '', payment_now: '', dues: '' });
  const [addLoading, setAddLoading] = useState(false);

  const openMemberProfile = async (req: any, tab: 'profile' | 'chat' = 'profile') => {
    if (!library) return;
    const { data } = await supabase
      .from('members')
      .select('*')
      .eq('library_id', library.id)
      .eq('unique_code', req.unique_code)
      .maybeSingle();
    if (data) {
      setProfileTab(tab);
      setProfileMember(data);
    } else {
      toast.error('Member record not found yet');
    }
  };

  const { data: requests, isLoading } = useQuery({
    queryKey: ['membership-requests', library?.id],
    queryFn: async () => {
      if (!library) return [];
      const { data, error } = await supabase.from('student_memberships').select('*').eq('library_id', library.id).order('created_at', { ascending: false });
      if (error) return [];
      const userIds = [...new Set(data.map((r: any) => r.student_user_id))];
      const { data: profiles } = await supabase.from('profiles').select('user_id, display_name, avatar_url, username, city, class_name, course, college_name').in('user_id', userIds);
      const profileMap: Record<string, any> = {};
      profiles?.forEach((p: any) => { profileMap[p.user_id] = p; });
      return data.map((r: any) => ({ ...r, profile: profileMap[r.student_user_id] || {} }));
    },
    enabled: !!library,
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ id, studentUserId, libraryName }: { id: string; studentUserId: string; libraryName: string }) => {
      const { error } = await supabase.from('student_memberships').update({ status: 'rejected' }).eq('id', id);
      if (error) throw error;
      await supabase.from('notifications').insert({
        user_id: studentUserId,
        title: 'Membership Rejected',
        message: `Your membership request at ${libraryName} was not approved.`,
        type: 'membership_rejected',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['membership-requests'] });
      toast.success('Rejected');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const handleApproveClick = (req: any) => {
    setSelectedReq(req);
    setAddForm({
      name: req.profile?.display_name || '',
      phone: 'N/A',
      subscription_type: req.subscription_type || 'monthly',
      batch: '',
      payment_now: '',
      dues: '',
    });
    setAddStudentDialog(true);
  };

  const handleAddAndApprove = async () => {
    if (!library || !selectedReq || !addForm.name) return;
    setAddLoading(true);
    try {
      // Approve membership
      const updates: any = {
        status: 'approved',
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      };
      await supabase.from('student_memberships').update(updates).eq('id', selectedReq.id);

      // Add as member with structured code (XXXX-MM-NNNNN). Reuse if member already exists for this code.
      const { data: existingMember } = await supabase.from('members').select('id, unique_code').eq('unique_code', selectedReq.unique_code).eq('library_id', library.id).maybeSingle();
      if (!existingMember) {
        let structuredCode: string = selectedReq.unique_code;
        try {
          const { data: codeRes } = await supabase.rpc('generate_member_code', { _library_id: library.id });
          if (codeRes && typeof codeRes === 'string') structuredCode = codeRes;
        } catch {}
        await supabase.from('members').insert({
          library_id: library.id,
          name: addForm.name,
          phone: addForm.phone || 'N/A',
          unique_code: structuredCode,
          subscription_type: addForm.subscription_type,
        });
        // Sync membership row to use the same structured code so attendance keeps working
        await supabase.from('student_memberships').update({ unique_code: structuredCode } as any).eq('id', selectedReq.id);
      }

      // Also create student record with details
      await supabase.from('students').insert({
        library_id: library.id,
        name: addForm.name,
        mobile: addForm.phone || null,
        college_name: selectedReq.profile?.college_name || null,
        course: selectedReq.profile?.course || null,
        class_name: selectedReq.profile?.class_name || null,
      });

      // Notify student
      await supabase.from('notifications').insert({
        user_id: selectedReq.student_user_id,
        title: 'Membership Approved! 🎉',
        message: `Your membership at ${library.name} has been approved. You can now check in using your QR code.`,
        type: 'membership_approved',
      });

      queryClient.invalidateQueries({ queryKey: ['membership-requests'] });
      queryClient.invalidateQueries({ queryKey: ['members'] });
      toast.success('Student approved and added!');
      setAddStudentDialog(false);
      setSelectedReq(null);
    } catch (err: any) {
      toast.error(err.message);
    }
    setAddLoading(false);
  };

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
                            <div className="flex flex-col items-center gap-1 shrink-0 max-w-[64px]">
                              <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center text-sm font-bold text-accent overflow-hidden">
                                {req.profile?.avatar_url
                                  ? <img src={req.profile.avatar_url} alt="" className="w-full h-full object-cover" />
                                  : (req.profile?.display_name || 'S')[0].toUpperCase()}
                              </div>
                              <UsernameLabel username={req.profile?.username} className="max-w-[64px]" />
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
                              onClick={() => rejectMutation.mutate({ id: req.id, studentUserId: req.student_user_id, libraryName: library?.name || 'Library' })} disabled={rejectMutation.isPending}>
                              <XCircle className="w-4 h-4" />
                            </Button>
                            <Button size="sm" className="h-9 gap-1"
                              onClick={() => handleApproveClick(req)}>
                              <UserPlus className="w-4 h-4" /> Approve & Add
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
                  {processed.map((req: any) => {
                    const clickable = req.status === 'approved';
                    return (
                      <Card
                        key={req.id}
                        className={`border-0 shadow-sm ${clickable ? 'cursor-pointer hover:shadow-md transition-shadow' : 'opacity-75'}`}
                        onClick={clickable ? () => openMemberProfile(req, 'profile') : undefined}
                      >
                        <CardContent className="p-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground overflow-hidden shrink-0">
                                {req.profile?.avatar_url
                                  ? <img src={req.profile.avatar_url} alt="" className="w-full h-full object-cover" />
                                  : (req.profile?.display_name || 'S')[0].toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-foreground truncate">{req.profile?.display_name || 'Student'}</p>
                                <UsernameLabel username={req.profile?.username} />
                                {req.profile?.class_name && <p className="text-[10px] text-muted-foreground">{req.profile.class_name} {req.profile.course ? `· ${req.profile.course}` : ''}</p>}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <Badge variant={req.status === 'approved' ? 'default' : 'destructive'} className="text-[10px]">{req.status}</Badge>
                              {clickable && (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7"
                                  onClick={(e) => { e.stopPropagation(); openMemberProfile(req, 'chat'); }}
                                  aria-label="Chat"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                </Button>
                              )}
                              {clickable && <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}

        {/* Add Student Dialog (pre-filled from inquiry) */}
        <Dialog open={addStudentDialog} onOpenChange={setAddStudentDialog}>
          <DialogContent className="max-w-sm">
            <DialogHeader><DialogTitle>Approve & Add Student</DialogTitle></DialogHeader>
            <div className="space-y-3 mt-2">
              <div><Label>Name *</Label><Input value={addForm.name} onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} className="mt-1" /></div>
              <div><Label>Phone</Label><Input value={addForm.phone} onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })} className="mt-1" /></div>
              <div>
                <Label>Subscription</Label>
                <Select value={addForm.subscription_type} onValueChange={(v) => setAddForm({ ...addForm, subscription_type: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Batch (optional)</Label><Input value={addForm.batch} onChange={(e) => setAddForm({ ...addForm, batch: e.target.value })} className="mt-1" placeholder="e.g., Morning" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label className="text-green-600">Paid (₹)</Label><Input type="number" value={addForm.payment_now} onChange={(e) => setAddForm({ ...addForm, payment_now: e.target.value })} className="mt-1" /></div>
                <div><Label className="text-destructive">Dues (₹)</Label><Input type="number" value={addForm.dues} onChange={(e) => setAddForm({ ...addForm, dues: e.target.value })} className="mt-1" /></div>
              </div>
              {selectedReq?.profile && (
                <div className="p-3 rounded-lg bg-muted/50 text-xs space-y-1">
                  <p className="font-semibold text-foreground">Student Profile</p>
                  {selectedReq.profile.college_name && <p>College: {selectedReq.profile.college_name}</p>}
                  {selectedReq.profile.course && <p>Course: {selectedReq.profile.course}</p>}
                  {selectedReq.profile.class_name && <p>Class: {selectedReq.profile.class_name}</p>}
                  {selectedReq.profile.city && <p>City: {selectedReq.profile.city}</p>}
                </div>
              )}
              <Button className="w-full" onClick={handleAddAndApprove} disabled={addLoading || !addForm.name}>
                {addLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle className="w-4 h-4 mr-2" />}
                Approve & Add Student
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <MemberProfileSheet
          open={!!profileMember}
          onOpenChange={(o) => { if (!o) setProfileMember(null); }}
          member={profileMember}
          libraryId={library?.id}
          initialTab={profileTab}
        />
      </div>
    </AdminLayout>
  );
};

export default MembershipRequests;
