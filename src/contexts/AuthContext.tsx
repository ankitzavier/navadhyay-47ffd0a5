import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

type AppRole = 'admin' | 'student' | null;
type UserRole = Exclude<AppRole, null>;

interface Profile {
  display_name: string | null;
  avatar_url: string | null;
  class_name?: string | null;
  course?: string | null;
  college_name?: string | null;
  city?: string | null;
  pin_code?: string | null;
  area?: string | null;
  education_level?: string | null;
  goals?: string[] | null;
  wants_growth_help?: boolean | null;
  is_blocked?: boolean;
  onboarding_complete?: boolean;
  referral_code?: string | null;
  referred_by?: string | null;
  referral_count?: number | null;
  admin_status?: 'pending' | 'approved' | 'rejected' | null;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  role: AppRole;
  availableRoles: UserRole[];
  profile: Profile | null;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  activateRole: (role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  loading: true,
  role: null,
  availableRoles: [],
  profile: null,
  signOut: async () => {},
  refreshProfile: async () => {},
  activateRole: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export async function assignRole(role: 'admin' | 'student') {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  // Real-time onboarding: admins (library/coaching owners) get the role
  // immediately on sign-up. Their listings go live right away; Master Admin
  // can still un-verify or take items down later from the moderation queue.
  const { data: existing } = await supabase.from('user_roles').select('id').eq('user_id', user.id).eq('role', role).maybeSingle();
  if (!existing) {
    await supabase.from('user_roles').insert({ user_id: user.id, role });
  }
  if (role === 'admin') {
    await supabase
      .from('profiles')
      .update({ admin_status: 'approved' } as any)
      .eq('user_id', user.id);
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<AppRole>(null);
  const [availableRoles, setAvailableRoles] = useState<UserRole[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  // Holds the in-flight fetch so concurrent callers await the SAME promise
  // instead of returning early. Returning early used to let `.finally(setLoading(false))`
  // run while `role` was still null → guards bounced signed-in users to /select-role.
  const fetchPromise = useRef<Promise<void> | null>(null);
  const initializedRef = useRef(false);

  const fetchRoleAndProfile = useCallback(async (userId: string) => {
    if (fetchPromise.current) return fetchPromise.current;
    const run = (async () => {

      // Check for pending role from login flow
      const pendingRole = localStorage.getItem('navadhyay_pending_role');
      if (pendingRole === 'admin' || pendingRole === 'student') {
        localStorage.removeItem('navadhyay_pending_role');
        // Single-role rule: only assign if the user has no role yet,
        // or already has the same role. Skip if a different role exists.
        const { data: rolesNow } = await supabase.from('user_roles').select('role').eq('user_id', userId);
        const existing = (rolesNow || []).map((r: any) => r.role);
        if (existing.length === 0 || existing.includes(pendingRole)) {
          await assignRole(pendingRole);
        } else {
          const { toast } = await import('sonner');
          toast.error(`Yeh email pehle se "${existing[0]}" ke roop me registered hai. Naya role chahiye toh naya Gmail use karein.`);
        }
      }

      const [rolesRes, profileRes] = await Promise.all([
        supabase.from('user_roles').select('role').eq('user_id', userId),
        supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
      ]);

      const nextAvailableRoles = (rolesRes.data || [])
        .map(({ role }) => role as AppRole)
        .filter((value): value is Exclude<AppRole, null> => value === 'admin' || value === 'student');
      setAvailableRoles(nextAvailableRoles);

      const activeRole = localStorage.getItem('navadhyay_active_role');
      const preferredRole =
        pendingRole === 'admin' || pendingRole === 'student'
          ? pendingRole
          : activeRole === 'admin' || activeRole === 'student'
            ? activeRole
            : null;
      const nextRole = preferredRole && nextAvailableRoles.includes(preferredRole)
        ? preferredRole
        : nextAvailableRoles.length === 1
          ? nextAvailableRoles[0]
          : null;

      setRole(nextRole);

      if (nextRole) {
        localStorage.setItem('navadhyay_active_role', nextRole);
      } else {
        localStorage.removeItem('navadhyay_active_role');
      }

      setProfile((profileRes.data as any) || null);

      // Process referral code if present
      const referralCode = localStorage.getItem('navadhyay_referral');
      if (referralCode && profileRes.data && !(profileRes.data as any).referred_by) {
        localStorage.removeItem('navadhyay_referral');
        const { data: referrer } = await supabase.from('profiles').select('user_id, referral_count').eq('referral_code', referralCode).maybeSingle();
        if (referrer && referrer.user_id !== userId) {
          await supabase.from('profiles').update({ referred_by: referralCode } as any).eq('user_id', userId);
          await supabase.from('profiles').update({ referral_count: (referrer.referral_count || 0) + 1 } as any).eq('user_id', referrer.user_id);
        }
      }
    })();

    fetchPromise.current = run
      .catch((err) => { console.error('fetchRoleAndProfile error:', err); })
      .finally(() => { fetchPromise.current = null; });

    return fetchPromise.current;
  }, []);


  useEffect(() => {
    const safetyTimeout = setTimeout(() => {
      setLoading(prev => {
        if (prev) {
          // Surfaced instead of silently swallowed — a timeout here means the
          // role/profile fetch never resolved, which used to look like "logged out".
          console.warn('Auth loading safety timeout triggered after 8s');
          import('@/lib/observability').then(o =>
            (o as any).Sentry?.captureMessage?.('auth_init_timeout', 'warning')
          ).catch(() => {});
          return false;
        }
        return prev;
      });
    }, 8000);

    // Set up listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        import('@/lib/observability').then(o =>
          o.identifyUser(session.user.id, { email: session.user.email })
        );
        // Skip if getSession already handled initial load
        if (initializedRef.current) {
          fetchRoleAndProfile(session.user.id).finally(() => setLoading(false));
        }
      } else {
        import('@/lib/observability').then(o => o.resetUser());
        setRole(null);
        setAvailableRoles([]);
        setProfile(null);
        setLoading(false);
      }
    });

    // Then get session
    supabase.auth.getSession().then(({ data: { session } }) => {
      initializedRef.current = true;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchRoleAndProfile(session.user.id).then(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    return () => {
      clearTimeout(safetyTimeout);
      subscription.unsubscribe();
    };
  }, [fetchRoleAndProfile]);

  const refreshProfile = async () => {
    if (!user) return;
    await fetchRoleAndProfile(user.id);
  };

  const activateRole = async (nextRole: UserRole) => {
    if (!user) return;
    // Single-role rule: an email can only ever hold one role.
    // If the user already has a different role, block — they must use a new email.
    const { data: existingRoles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);
    const roles = (existingRoles || []).map((r: any) => r.role);
    if (roles.length > 0 && !roles.includes(nextRole)) {
      const { toast } = await import('sonner');
      toast.error(`Yeh email pehle se "${roles[0]}" ke roop me registered hai. Naya role chahiye toh naya Gmail use karein.`);
      return;
    }
    await assignRole(nextRole);
    localStorage.setItem('navadhyay_active_role', nextRole);
    setRole(nextRole);
    await fetchRoleAndProfile(user.id);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('navadhyay_active_role');
    localStorage.removeItem('navadhyay_pending_role');
    setRole(null);
    setAvailableRoles([]);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ session, user, loading, role, availableRoles, profile, signOut, refreshProfile, activateRole }}>
      {children}
    </AuthContext.Provider>
  );
};
