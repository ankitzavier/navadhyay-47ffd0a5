import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AdminLayout from '@/components/AdminLayout';
import { ListSkeleton } from '@/components/ListSkeleton';
import { UserPlus, Search, Phone, QrCode, Trash2, Edit, Loader2, ArrowLeft, BookOpen, GraduationCap } from 'lucide-react';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';

const Members = () => {
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [qrMember, setQrMember] = useState<any>(null);
  const [editMember, setEditMember] = useState<any>(null);
  const [viewMode, setViewMode] = useState<'library' | 'coaching'>('library');
  const [form, setForm] = useState({ name: '', phone: '', subscription_type: 'monthly' });

  const { data: members, isLoading } = useQuery({
    queryKey: ['members', library?.id],
    queryFn: async () => {
      if (!library) return [];
      const { data, error } = await supabase.from('members').select('*').eq('library_id', library.id).order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!library,
  });

  const addMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      if (!library) throw new Error('No library');
      const { error } = await supabase.from('members').insert({ library_id: library.id, name: data.name, phone: data.phone, subscription_type: data.subscription_type });
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['members'] }); setDialogOpen(false); setForm({ name: '', phone: '', subscription_type: 'monthly' }); toast.success('Member added!'); },
    onError: (err: any) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const { error } = await supabase.from('members').update({ name: data.name, phone: data.phone, subscription_type: data.subscription_type }).eq('id', data.id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['members'] }); setEditMember(null); toast.success('Member updated!'); },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('members').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['members'] }); toast.success('Member removed'); },
    onError: (err: any) => toast.error(err.message),
  });

  const filtered = members?.filter(m => m.name.toLowerCase().includes(search.toLowerCase()) || m.phone.includes(search) || m.unique_code.includes(search)) ?? [];

  return (
    <AdminLayout title="Members">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0"><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Members</h1>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button size="sm" className="gap-1"><UserPlus className="w-4 h-4" /> Add</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add New {viewMode === 'library' ? 'Member' : 'Student'}</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-2">
                <div><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1" /></div>
                <div><Label>Phone *</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1" type="tel" /></div>
                <div><Label>Subscription</Label><Select value={form.subscription_type} onValueChange={(v) => setForm({ ...form, subscription_type: v })}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="daily">Daily</SelectItem><SelectItem value="monthly">Monthly</SelectItem></SelectContent></Select></div>
                <Button className="w-full" onClick={() => addMutation.mutate(form)} disabled={addMutation.isPending || !form.name || !form.phone}>{addMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : `Add ${viewMode === 'library' ? 'Member' : 'Student'}`}</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Library / Coaching Toggle */}
        <div className="flex gap-2 mb-4">
          <button onClick={() => setViewMode('library')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all ${viewMode === 'library' ? 'bg-accent text-accent-foreground shadow-sm' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
            <BookOpen className="w-4 h-4" /> Library
          </button>
          <button onClick={() => setViewMode('coaching')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all ${viewMode === 'coaching' ? 'bg-accent text-accent-foreground shadow-sm' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
            <GraduationCap className="w-4 h-4" /> Coaching
          </button>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by name, phone, or ID..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-11" />
        </div>

        {isLoading ? (
          <ListSkeleton count={5} />
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No {viewMode === 'library' ? 'members' : 'students'} found</p>
            <p className="text-xs text-muted-foreground mt-1">Tap "Add" to add your first {viewMode === 'library' ? 'member' : 'student'}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((member) => (
              <Card key={member.id} className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <p className="font-semibold text-foreground">{member.name}</p>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground mt-0.5"><Phone className="w-3 h-3" /> {member.phone}</div>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${member.status === 'active' ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}`}>{member.status}</span>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-accent/10 text-accent">{member.subscription_type}</span>
                        <span className="text-[10px] text-muted-foreground font-mono">#{member.unique_code}</span>
                        {viewMode === 'coaching' && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600">Coaching</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setQrMember(member)}><QrCode className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditMember(member)}><Edit className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { if (confirm('Delete this member?')) deleteMutation.mutate(member.id); }}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Floating Add Button (mobile) */}
        <button
          onClick={() => setDialogOpen(true)}
          className="fixed bottom-20 right-4 w-14 h-14 rounded-full bg-accent text-accent-foreground shadow-lg flex items-center justify-center md:hidden z-40 hover:shadow-xl transition-shadow"
        >
          <UserPlus className="w-6 h-6" />
        </button>

        <Dialog open={!!qrMember} onOpenChange={() => setQrMember(null)}>
          <DialogContent className="max-w-xs">
            <DialogHeader><DialogTitle>{qrMember?.name}'s QR Code</DialogTitle></DialogHeader>
            <div className="flex flex-col items-center py-4">
              <QRCodeSVG value={qrMember?.unique_code ?? ''} size={200} />
              <p className="text-sm font-mono text-muted-foreground mt-3">#{qrMember?.unique_code}</p>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={!!editMember} onOpenChange={() => setEditMember(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Edit {viewMode === 'library' ? 'Member' : 'Student'}</DialogTitle></DialogHeader>
            {editMember && (
              <div className="space-y-4 mt-2">
                <div><Label>Name</Label><Input value={editMember.name} onChange={(e) => setEditMember({ ...editMember, name: e.target.value })} className="mt-1" /></div>
                <div><Label>Phone</Label><Input value={editMember.phone} onChange={(e) => setEditMember({ ...editMember, phone: e.target.value })} className="mt-1" /></div>
                <div><Label>Subscription</Label><Select value={editMember.subscription_type} onValueChange={(v) => setEditMember({ ...editMember, subscription_type: v })}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="daily">Daily</SelectItem><SelectItem value="monthly">Monthly</SelectItem></SelectContent></Select></div>
                <Button className="w-full" onClick={() => updateMutation.mutate(editMember)} disabled={updateMutation.isPending}>{updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}</Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default Members;
