import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from '@/lib/router-compat';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Loader2, Users, CheckCircle2, Clock, BookOpen, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

const JoinWorkspace = () => {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, profile, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [invite, setInvite] = useState<any>(null);
  const [library, setLibrary] = useState<any>(null);
  const [ownerProfile, setOwnerProfile] = useState<any>(null);
  const [form, setForm] = useState({ name: '', phone: '', role: 'staff' });

  // Load invite by code
  useEffect(() => {
    const load = async () => {
      if (!code) return;
      setLoading(true);
      const { data: inv } = await supabase
        .from('workspace_members' as any)
        .select('*')
        .eq('invite_code', code)
        .maybeSingle();
      if (!inv) { setLoading(false); return; }
      setInvite(inv);

      const [{ data: lib }, { data: prof }] = await Promise.all([
        supabase.from('libraries').select('id, name, business_type').eq('id', (inv as any).library_id).maybeSingle(),
        supabase.from('profiles_public').select('display_name, username').eq('user_id', (inv as any).owner_id).maybeSingle(),
      ]);
      setLibrary(lib);
      setOwnerProfile(prof);
      setLoading(false);
    };
    load();
  }, [code]);

  // Pre-fill from profile when logged in
  useEffect(() => {
    if (profile) {
      setForm((f) => ({
        ...f,
        name: f.name || (profile as any).display_name || '',
      }));
    }
    if (invite?.requested_role && !form.role) {
      setForm((f) => ({ ...f, role: invite.requested_role }));
    }
  }, [profile, invite]);

  const isAlreadyMine = invite && user && invite.invited_user_id === user.id;
  const isActive = invite?.status === 'active';

  const handleSubmit = async () => {
    if (!form.name.trim()) return toast.error('Please enter your name');
    if (!form.phone.trim() || form.phone.replace(/\D/g, '').length < 10) return toast.error('Enter a valid phone number');
    if (!user) {
      // Stash form to sessionStorage so it survives auth redirect
      sessionStorage.setItem(`join-${code}`, JSON.stringify(form));
      navigate(`/auth?redirect=/join/${code}`);
      return;
    }
    if (!invite) return;
    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('workspace_members' as any)
        .update({
          invited_user_id: user.id,
          requested_name: form.name.trim(),
          requested_phone: form.phone.trim(),
          requested_role: form.role,
        })
        .eq('id', invite.id);
      if (error) throw error;
      sessionStorage.removeItem(`join-${code}`);
      toast.success('Request submitted! The owner will review it.');
      // Refresh
      const { data: updated } = await supabase
        .from('workspace_members' as any)
        .select('*')
        .eq('id', invite.id)
        .maybeSingle();
      setInvite(updated);
    } catch (e: any) {
      toast.error(e?.message || 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
    return undefined;
  };

  // Restore stashed form after auth
  useEffect(() => {
    const stash = sessionStorage.getItem(`join-${code}`);
    if (stash && user) {
      try { setForm(JSON.parse(stash)); } catch {}
    }
  }, [user, code]);

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!invite) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <Card className="max-w-sm w-full">
          <CardContent className="p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-7 h-7 text-destructive" />
            </div>
            <h2 className="text-lg font-bold text-foreground mb-2">Invite not found</h2>
            <p className="text-sm text-muted-foreground mb-4">This invite link is invalid or has been revoked.</p>
            <Button onClick={() => navigate('/')}>Go Home</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const roleLabel = (invite.requested_role || invite.role || 'staff').toString();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5 px-4 py-12">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-3">
            <Users className="w-8 h-8 text-accent" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">You're invited!</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Join <b className="text-foreground">{library?.name || 'a workspace'}</b> on Navadhyay
          </p>
        </div>

        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-accent" />
              {library?.name || 'Workspace'}
            </CardTitle>
            {ownerProfile && (
              <p className="text-xs text-muted-foreground">
                Invited by <b className="text-foreground">{ownerProfile.display_name || 'Owner'}</b>
                {ownerProfile.username && <span className="text-accent"> · @{ownerProfile.username}</span>}
              </p>
            )}
          </CardHeader>
          <CardContent>
            {isActive && isAlreadyMine ? (
              <div className="text-center py-6">
                <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
                <p className="font-semibold text-foreground">You're already a member ✅</p>
                <Button className="mt-4" onClick={() => navigate('/dashboard')}>Go to Dashboard</Button>
              </div>
            ) : isAlreadyMine && invite.status === 'pending' ? (
              <div className="text-center py-6">
                <Clock className="w-12 h-12 text-accent mx-auto mb-3" />
                <p className="font-semibold text-foreground">Request submitted</p>
                <p className="text-sm text-muted-foreground mt-1">Waiting for the owner to approve.</p>
                <Badge variant="outline" className="mt-3">Pending</Badge>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  Fill in your details to request access. The owner will review your request.
                </p>
                <div>
                  <Label>Your Name *</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Full name"
                    className="h-11 mt-1"
                  />
                </div>
                <div>
                  <Label>Mobile Number *</Label>
                  <Input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="h-11 mt-1"
                  />
                </div>
                <div>
                  <Label>Requested Role</Label>
                  <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                    <SelectTrigger className="h-11 mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin — full access</SelectItem>
                      <SelectItem value="staff">Staff — daily operations</SelectItem>
                      <SelectItem value="viewer">Viewer — read-only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button className="w-full h-11" onClick={handleSubmit} disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : !user ? (
                    'Continue → sign in to submit'
                  ) : (
                    'Submit request'
                  )}
                </Button>
                {!user && (
                  <p className="text-[10px] text-center text-muted-foreground">
                    You'll sign in or create an account, then return here automatically.
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default JoinWorkspace;
