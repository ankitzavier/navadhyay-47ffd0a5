import brandLogo from '@/assets/navadhyay-logo.png';
import adminArt from '@/assets/vector-role-admin.png';
import studentArt from '@/assets/vector-role-student.png';

import { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const RoleSelection = () => {
  const { user, profile, activateRole, availableRoles, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<'admin' | 'student' | null>(null);
  const [saving, setSaving] = useState(false);
  const hasMultipleDashboards = availableRoles.length > 1;

  // If admin signup is awaiting (or was rejected by) master approval, push to the gate.
  useEffect(() => {
    const status = (profile as any)?.admin_status;
    if ((status === 'pending' || status === 'rejected') && !availableRoles.includes('admin')) {
      navigate('/admin/pending', { replace: true });
    }
  }, [profile, availableRoles, navigate]);

  const handleSelect = async () => {
    if (!selected || !user) return;
    setSaving(true);
    try {
      await activateRole(selected);
      if (selected === 'admin') {
        // Read the status straight from the DB — the `profile` in React state is
        // still the pre-activation snapshot right after refreshProfile() resolves.
        const { data: fresh } = await supabase
          .from('profiles')
          .select('admin_status, is_blocked')
          .eq('id', user.id)
          .maybeSingle();
        await refreshProfile();
        const status = (fresh as any)?.admin_status;
        const blocked = (fresh as any)?.is_blocked;
        if (blocked || status === 'pending' || status === 'rejected') {
          navigate('/admin/pending', { replace: true });
        } else {
          navigate('/onboarding', { replace: true });
        }
      }
    } catch (err: any) {
      toast.error(err.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };


  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <img src={brandLogo} alt="Navadhyay" className="w-16 h-16 rounded-2xl mb-4 shadow-lg" />
          <h1 className="text-2xl font-bold text-foreground">{hasMultipleDashboards ? 'Choose your dashboard' : 'Welcome to Navadhyay!'}</h1>
          <p className="text-muted-foreground text-sm mt-1">{hasMultipleDashboards ? 'Select where you want to continue right now' : 'How will you use this app?'}</p>
        </div>

        <div className="space-y-3">
          <button onClick={() => setSelected('admin')} className={`w-full p-4 rounded-2xl border-2 transition-all text-left flex items-center gap-4 ${selected === 'admin' ? 'border-accent bg-accent/5 shadow-md' : 'border-border hover:border-accent/30'}`}>
            <div className={`w-20 h-20 shrink-0 rounded-2xl flex items-center justify-center ${selected === 'admin' ? 'bg-accent/15' : 'bg-muted'}`}>
              <img src={adminArt} alt="" loading="lazy" width={768} height={768} className="w-16 h-16 object-contain" />
            </div>
            <div>
              <p className="font-semibold text-foreground text-base">I am an Admin</p>
              <p className="text-xs text-muted-foreground mt-0.5">Library, Coaching Center, or Hostel Owner</p>
            </div>
          </button>

          <button onClick={() => setSelected('student')} className={`w-full p-4 rounded-2xl border-2 transition-all text-left flex items-center gap-4 ${selected === 'student' ? 'border-accent bg-accent/5 shadow-md' : 'border-border hover:border-accent/30'}`}>
            <div className={`w-20 h-20 shrink-0 rounded-2xl flex items-center justify-center ${selected === 'student' ? 'bg-accent/15' : 'bg-muted'}`}>
              <img src={studentArt} alt="" loading="lazy" width={768} height={768} className="w-16 h-16 object-contain" />
            </div>
            <div>
              <p className="font-semibold text-foreground text-base">I am a Student</p>
              <p className="text-xs text-muted-foreground mt-0.5">Find libraries, track study, and connect</p>
            </div>
          </button>
        </div>


        <Button className="w-full h-12 mt-6 text-base" disabled={!selected || saving} onClick={handleSelect}>
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : hasMultipleDashboards ? 'Open Dashboard →' : 'Continue →'}
        </Button>
      </motion.div>
    </div>
  );
};

export default RoleSelection;
