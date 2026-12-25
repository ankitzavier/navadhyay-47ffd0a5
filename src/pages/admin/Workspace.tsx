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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AvatarListSkeleton } from '@/components/ContentSkeleton';
import {
  Users, Plus, Trash2, Mail, Loader2, Shield, UserCog, Eye, Sparkles,
  Link2, Copy, Share2, RefreshCw, CheckCircle2, XCircle,
} from 'lucide-react';
import { toast } from 'sonner';

const ROLE_META: Record<string, { label: string; desc: string; icon: any; color: string }> = {
  admin: { label: 'Admin', desc: 'Full access — manage everything', icon: Shield, color: 'text-accent' },
  staff: { label: 'Staff', desc: 'Daily ops — attendance, members, billing', icon: UserCog, color: 'text-blue-600' },
  viewer: { label: 'Viewer', desc: 'Read-only access', icon: Eye, color: 'text-muted-foreground' },
};

// Random 6-char alphanumeric (no confusing chars)
const generateCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
};

const Workspace = () => {
  const { user } = useAuth();
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ email: '', role: 'staff' });
  const [submitting, setSubmitting] = useState(false);
  const [generating, setGenerating] = useState(false);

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

  // Split into email-invites, link-invites (open) and link-claims (someone requested)
  const emailInvites = (members as any[]).filter((m) => !m.invite_code);
  const linkInvites = (members as any[]).filter((m) => m.invite_code);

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
      toast.success(`Invite added for ${form.email}`);
      setForm({ email: '', role: 'staff' });
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: ['workspace-members'] });
    },
    onError: (e: any) => {
      if (e.code === '23505') toast.error('This email is already invited');
      else toast.error(e.message || 'Failed to invite');
    },
  });

  const generateLinkMutation = useMutation({
    mutationFn: async (role: string) => {
      if (!library || !user) throw new Error('No library');
      const code = generateCode();
      const { error } = await supabase.from('workspace_members' as any).insert({
        library_id: library.id,
        owner_id: user.id,
        invited_email: null,
        invite_code: code,
        role,
        status: 'pending',
      });
      if (error) throw error;
      return code;
    },
    onSuccess: () => {
      toast.success('Invite link created!');
      queryClient.invalidateQueries({ queryKey: ['workspace-members'] });
    },
    onError: (e: any) => toast.error(e.message || 'Failed to create link'),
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
      toast.success('Removed');
      queryClient.invalidateQueries({ queryKey: ['workspace-members'] });
    },
    onError: () => toast.error('Failed'),
  });

  const approveMutation = useMutation({
    mutationFn: async (m: any) => {
      const { error } = await supabase
        .from('workspace_members' as any)
        .update({
          status: 'active',
          role: m.requested_role || m.role,
          accepted_at: new Date().toISOString(),
        })
        .eq('id', m.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Member approved ✅');
      queryClient.invalidateQueries({ queryKey: ['workspace-members'] });
    },
    onError: (e: any) => toast.error(e?.message || 'Failed'),
  });

  const handleInvite = async () => {
    if (!form.email.trim() || !form.email.includes('@')) return toast.error('Enter a valid email');
    setSubmitting(true);
    try { await inviteMutation.mutateAsync(); } finally { setSubmitting(false); }
    return undefined;
  };

  const handleGenerateLink = async () => {
    setGenerating(true);
    try { await generateLinkMutation.mutateAsync('staff'); } finally { setGenerating(false); }
  };

  const inviteUrl = (code: string) => `${window.location.origin}/join/${code}`;

  const copyLink = (code: string) => {
    navigator.clipboard.writeText(inviteUrl(code));
    toast.success('Link copied!');
  };

  const shareLink = async (code: string, role: string) => {
    const url = inviteUrl(code);
    const text = `Join ${library?.name || 'our team'} on Navadhyay as ${role}: ${url}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Join my workspace', text, url }); } catch {}
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    }
  };

  const initials = (s: string) => s.split('@')[0].slice(0, 2).toUpperCase();
  const activeCount = (members as any[]).filter((m) => m.status === 'active').length;
  const pendingCount = (members as any[]).length - activeCount;

  return (
    <AdminLayout title="Workspace">
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Header card */}
        <Card className="border-0 shadow-xs bg-gradient-to-br from-accent/5 to-primary/5 mb-6">
          <CardContent className="p-5 flex items-center gap-4 flex-wrap">
            <div className="w-14 h-14 rounded-2xl bg-accent/15 flex items-center justify-center shrink-0">
              <Users className="w-7 h-7 text-accent" />
            </div>
            <div className="flex-1 min-w-[180px]">
              <h1 className="text-xl font-bold text-foreground">Workspace</h1>
              <p className="text-xs text-muted-foreground">Collaborate on {library?.name || 'your business'}</p>
              <div className="flex gap-3 mt-2 text-[11px]">
                <span className="text-muted-foreground"><b className="text-foreground">{activeCount}</b> active</span>
                <span className="text-muted-foreground"><b className="text-foreground">{pendingCount}</b> pending</span>
                <span className="text-muted-foreground"><b className="text-foreground">{members.length}</b> total</span>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button variant="outline" onClick={handleGenerateLink} disabled={generating} className="gap-2">
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
                Invite link
              </Button>
              <Button onClick={() => setOpen(true)} className="gap-2">
                <Plus className="w-4 h-4" /> Invite by email
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Invite link cards */}
        {linkInvites.length > 0 && (
          <div className="mb-6">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
              Shareable invite links
            </p>
            <div className="space-y-2">
              {linkInvites.map((m: any) => {
                const meta = ROLE_META[m.requested_role || m.role] || ROLE_META["staff"];
                const url = inviteUrl(m.invite_code);
                const isClaimed = !!m.invited_user_id;
                const isApproved = m.status === 'active';
                return (
                  <Card key={m.id} className="border-accent/20">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                          <Link2 className="w-5 h-5 text-accent" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <code className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-foreground tracking-wider">
                              {m.invite_code}
                            </code>
                            <Badge variant="outline" className="text-[10px] capitalize">
                              <meta.icon className={`w-3 h-3 mr-1 ${meta.color}`} />
                              {meta.label}
                            </Badge>
                            {isApproved ? (
                              <Badge className="text-[10px] bg-green-500/15 text-green-700 dark:text-green-400 border-0">
                                ● Approved
                              </Badge>
                            ) : isClaimed ? (
                              <Badge variant="outline" className="text-[10px] border-amber-500 text-amber-700 dark:text-amber-400">
                                ⏳ Awaiting approval
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px]">
                                Open
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground truncate mt-1">{url}</p>
                          {isClaimed && (
                            <div className="mt-2 p-2 rounded-lg bg-muted/50 text-xs">
                              <p className="font-medium text-foreground">
                                {m.requested_name || 'Someone'} requested access
                              </p>
                              {m.requested_phone && (
                                <p className="text-[11px] text-muted-foreground">📞 {m.requested_phone}</p>
                              )}
                              {!isApproved && (
                                <div className="flex gap-2 mt-2">
                                  <Button size="sm" className="h-7 text-[11px] gap-1" onClick={() => approveMutation.mutate(m)}>
                                    <CheckCircle2 className="w-3 h-3" /> Approve
                                  </Button>
                                  <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1 text-destructive border-destructive/30"
                                    onClick={() => removeMutation.mutate(m.id)}>
                                    <XCircle className="w-3 h-3" /> Reject
                                  </Button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 mt-3 flex-wrap">
                        <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={() => copyLink(m.invite_code)}>
                          <Copy className="w-3.5 h-3.5" /> Copy
                        </Button>
                        <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={() => shareLink(m.invite_code, m.role)}>
                          <Share2 className="w-3.5 h-3.5" /> Share
                        </Button>
                        <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-xs text-destructive ml-auto"
                          onClick={() => { if (confirm('Revoke this invite link?')) removeMutation.mutate(m.id); }}>
                          <Trash2 className="w-3.5 h-3.5" /> Revoke
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Role legend */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-6">
          {Object.entries(ROLE_META).map(([key, meta]) => {
            const Icon = meta.icon;
            return (
              <div key={key} className="flex items-start gap-2 p-3 rounded-xl border border-border bg-card">
                <Icon className={`w-4 h-4 ${meta.color} mt-0.5 shrink-0`} />
                <div>
                  <p className="text-xs font-semibold text-foreground">{meta.label}</p>
                  <p className="text-[10px] text-muted-foreground">{meta.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Email-based members list */}
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
          Email invites & members
        </p>
        {isLoading ? (
          <AvatarListSkeleton count={4} />
        ) : emailInvites.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-accent/5 flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-7 h-7 text-accent" />
              </div>
              <p className="font-semibold text-foreground mb-1">Build your team</p>
              <p className="text-xs text-muted-foreground mb-5 max-w-xs mx-auto">
                Generate an invite link to share with anyone, or invite someone directly by email.
              </p>
              <Button onClick={() => setOpen(true)} className="gap-2">
                <Plus className="w-4 h-4" /> Invite by email
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {emailInvites.map((m: any) => {
              const meta = ROLE_META[m.role] || ROLE_META["staff"];
              return (
                <Card key={m.id} className="hover:shadow-xs transition-shadow">
                  <CardContent className="p-3.5 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-accent/20 to-primary/20 flex items-center justify-center shrink-0 text-xs font-bold text-accent">
                      {initials(m.invited_email || '?')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium text-foreground truncate">{m.invited_email}</p>
                        <Badge variant={m.status === 'active' ? 'default' : 'outline'} className="text-[9px] h-4">
                          {m.status === 'active' ? '● Active' : '○ Pending'}
                        </Badge>
                      </div>
                      <p className="text-[10px] text-muted-foreground capitalize flex items-center gap-1 mt-0.5">
                        <meta.icon className={`w-3 h-3 ${meta.color}`} />
                        {meta.label}
                      </p>
                    </div>
                    <Select value={m.role} onValueChange={(role) => updateRoleMutation.mutate({ id: m.id, role })}>
                      <SelectTrigger className="h-8 w-[88px] text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="staff">Staff</SelectItem>
                        <SelectItem value="viewer">Viewer</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/5"
                      onClick={() => removeMutation.mutate(m.id)} disabled={removeMutation.isPending}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Invite team member</DialogTitle>
            <DialogDescription>They'll get access when they sign in with this email.</DialogDescription>
          </DialogHeader>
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
                  <SelectItem value="staff">Staff — daily operations</SelectItem>
                  <SelectItem value="viewer">Viewer — read-only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full" onClick={handleInvite} disabled={submitting || !form.email}>
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Mail className="w-4 h-4 mr-2" /> Send invite</>}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default Workspace;
