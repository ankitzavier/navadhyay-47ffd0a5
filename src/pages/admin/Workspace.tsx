import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLibrary } from '@/hooks/useLibrary';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Users, Plus, Trash2, Mail, Loader2, Shield, UserCog } from 'lucide-react';
import { toast } from 'sonner';

const Workspace = () => {
  const { user } = useAuth();
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ email: '', role: 'staff' });
  const [submitting, setSubmitting] = useState(false);

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['workspace-members', library?.id],
    enabled: !!library?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('workspace_members' as any)
        .select('*')
        .eq('library_id', library!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const inviteMutation = useMutation({
    mutationFn: async () => {
      if (!library || !user) throw new Error('No library');
      const { error } = await supabase.from('workspace_members' as any).insert({
        library_id: library.id,
        owner_id: user.id,
        invited_email: form.email.trim().toLowerCase(),
        role: form.role,
        status: 'pending',
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(`Invite sent to ${form.email}`);
      setForm({ email: '', role: 'staff' });
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: ['workspace-members'] });
    },
    onError: (e: any) => {
      if (e.code === '23505') toast.error('Already invited');
      else toast.error(e.message || 'Failed to invite');
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, role }: { id: string; role: string }) => {
      const { error } = await supabase.from('workspace_members' as any).update({ role }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Role updated');
      queryClient.invalidateQueries({ queryKey: ['workspace-members'] });
    },
    onError: () => toast.error('Failed'),
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('workspace_members' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Member removed');
      queryClient.invalidateQueries({ queryKey: ['workspace-members'] });
    },
    onError: () => toast.error('Failed'),
  });

  const handleInvite = async () => {
    if (!form.email.trim() || !form.email.includes('@')) {
      toast.error('Enter a valid email');
      return;
    }
    setSubmitting(true);
    try {
      await inviteMutation.mutateAsync();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout title="Workspace">
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-accent/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Manage Workspace</h1>
              <p className="text-xs text-muted-foreground">Invite teammates to help run {library?.name || 'your business'}</p>
            </div>
          </div>
          <Button onClick={() => setOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Invite
          </Button>
        </div>

        {isLoading ? (
          <Card><CardContent className="p-8 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-accent" /></CardContent></Card>
        ) : members.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-10 text-center">
              <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="font-medium text-foreground mb-1">No team members yet</p>
              <p className="text-xs text-muted-foreground mb-4">Invite admins or staff to collaborate.</p>
              <Button onClick={() => setOpen(true)} variant="outline" size="sm" className="gap-2">
                <Plus className="w-4 h-4" /> Invite First Member
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {members.map((m: any) => (
              <Card key={m.id}>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{m.invited_email}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge variant={m.status === 'active' ? 'default' : 'outline'} className="text-[10px]">
                        {m.status}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground capitalize flex items-center gap-1">
                        {m.role === 'admin' ? <Shield className="w-3 h-3" /> : <UserCog className="w-3 h-3" />}
                        {m.role}
                      </span>
                    </div>
                  </div>
                  <Select value={m.role} onValueChange={(role) => updateRoleMutation.mutate({ id: m.id, role })}>
                    <SelectTrigger className="h-8 w-24 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="staff">Staff</SelectItem>
                      <SelectItem value="viewer">Viewer</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"
                    onClick={() => removeMutation.mutate(m.id)} disabled={removeMutation.isPending}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Invite Team Member</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <Label>Email</Label>
              <Input type="email" placeholder="teammate@example.com" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label>Role</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin — full access</SelectItem>
                  <SelectItem value="staff">Staff — operate daily</SelectItem>
                  <SelectItem value="viewer">Viewer — read-only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full" onClick={handleInvite} disabled={submitting || !form.email}>
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send Invite'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default Workspace;
