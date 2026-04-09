import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { assignRole } from '@/pages/Auth';

type AppRole = 'admin' | 'student' | null;

interface Profile {
  display_name: string | null;
  avatar_url: string | null;
  is_blocked?: boolean;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  role: AppRole;
  profile: Profile | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  loading: true,
  role: null,
  profile: null,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<AppRole>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const fetchRoleAndProfile = async (userId: string) => {
    // Check for pending role from login flow
    const pendingRole = localStorage.getItem('navadhyay_pending_role');
    if (pendingRole === 'admin' || pendingRole === 'student') {
      localStorage.removeItem('navadhyay_pending_role');
      await assignRole(pendingRole);
    }

    const [rolesRes, profileRes] = await Promise.all([
      supabase.from('user_roles').select('role').eq('user_id', userId),
      supabase.from('profiles').select('display_name, avatar_url, referral_code, referred_by, referral_count, is_blocked').eq('user_id', userId).maybeSingle(),
    ]);

    if (rolesRes.data && rolesRes.data.length > 0) {
      setRole(rolesRes.data[0].role as AppRole);
    } else {
      setRole(null);
    }

    setProfile(profileRes.data || null);

    // Process referral code if present
    const referralCode = localStorage.getItem('navadhyay_referral');
    if (referralCode && profileRes.data && !(profileRes.data as any).referred_by) {
      localStorage.removeItem('navadhyay_referral');
      // Find referrer
      const { data: referrer } = await supabase.from('profiles').select('user_id, referral_count').eq('referral_code', referralCode).maybeSingle();
      if (referrer && referrer.user_id !== userId) {
        // Mark this user as referred
        await supabase.from('profiles').update({ referred_by: referralCode } as any).eq('user_id', userId);
        // Increment referrer's count
        await supabase.from('profiles').update({ referral_count: (referrer.referral_count || 0) + 1 } as any).eq('user_id', referrer.user_id);
      }
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        // Defer to avoid Supabase auth deadlock
        setTimeout(() => fetchRoleAndProfile(session.user.id), 0);
      } else {
        setRole(null);
        setProfile(null);
        setLoading(false);
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchRoleAndProfile(session.user.id).then(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setRole(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ session, user, loading, role, profile, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
