import brandLogo from '@/assets/navadhyay-logo.png';
import adminArt from '@/assets/vector-role-admin.png';
import studentArt from '@/assets/vector-role-student.png';

import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from '@/lib/router-compat';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable/index';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Mail, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import AuthSlideshow from '@/components/auth/AuthSlideshow';
import { rememberOAuthReturn } from '@/lib/oauth-return-path';

const Auth = () => {
  const [searchParams] = useSearchParams();
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'reset'>(() => {
    const mode = searchParams.get('mode');
    return mode === 'signup' || mode === 'reset' ? mode : 'login';
  });
  const [selectedRole, setSelectedRole] = useState<'admin' | 'student' | null>(() => {
    const role = searchParams.get('role');
    return role === 'admin' || role === 'student' ? role : null;
  });
  const [email, setEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  // NOTE: the /auth route in App.tsx already redirects signed-in users
  // (see `getRedirect`), so no navigate() here — it caused a double redirect.


  useEffect(() => {
    rememberOAuthReturn(searchParams.get('next'));
    const ref = searchParams.get('ref');
    if (ref) localStorage.setItem('navadhyay_referral', ref);
    const modeParam = searchParams.get('mode');
    if (modeParam === 'login' || modeParam === 'signup' || modeParam === 'reset') {
      setAuthMode(modeParam);
    }
    const roleParam = searchParams.get('role');
    if (roleParam === 'admin' || roleParam === 'student') {
      setSelectedRole(roleParam);
    } else {
      setSelectedRole(null);
    }
  }, [searchParams]);

  const handleBack = () => {
    if (authMode === 'reset') {
      setAuthMode('login');
      return;
    }

    navigate(selectedRole === 'admin' ? '/admin' : '/');
  };

  const handleGoogleSignIn = async () => {
    if (authMode === 'signup' && selectedRole) {
      localStorage.setItem('navadhyay_pending_role', selectedRole);
    } else {
      localStorage.removeItem('navadhyay_pending_role');
    }
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error('Google sign in failed. Please try again.');
        setLoading(false);
        return;
      }
      if (result.redirected) return;
    } catch {
      toast.error('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  const handleEmailAuth = async () => {
    if (authMode === 'reset') {
      if (!email) { toast.error('Enter your email'); return; }
      setLoading(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + '/reset-password',
        });
        if (error) throw error;
        toast.success('Check your inbox for a reset link!');
        setAuthMode('login');
      } catch (err: any) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
      return;
    }
    if (!email || !password) { toast.error('Please fill all fields'); return; }
    if (authMode === 'signup' && !agreedTerms) { toast.error('Please agree to Terms & Privacy Policy'); return; }
    if (authMode === 'signup') {
      // Client-side check so users see the problem instantly instead of a raw server error.
      if (password.length < 8) { toast.error('Password kam se kam 8 characters ka hona chahiye'); return; }
      if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
        toast.error('Password mein ek letter aur ek number zaroori hai'); return;
      }
    }
    if (authMode === 'signup' && selectedRole) {
      localStorage.setItem('navadhyay_pending_role', selectedRole);
    } else {
      localStorage.removeItem('navadhyay_pending_role');
    }
    setLoading(true);
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: name, city }, emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        // Auto-confirm is enabled, so a session should be returned. If not, try sign-in.
        if (!data.session) {
          const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
          if (signInErr) {
            toast.success('Account created! Please log in.');
            setAuthMode('login');
            return;
          }
        }
        toast.success('Welcome to Navadhyay!');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Quick Google sign-in for already-registered users (no role chosen → AuthContext uses existing role)
  const handleQuickGoogleSignIn = async () => {
    localStorage.removeItem('navadhyay_pending_role');
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
      if (result.error) { toast.error('Google sign in failed.'); setLoading(false); return; }
      if (result.redirected) return;
    } catch {
      toast.error('Something went wrong.');
      setLoading(false);
    }
  };

  // Step 1: Role selection (only for first-time signup)
  if (authMode === 'signup' && !selectedRole) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 relative">
        <button onClick={() => navigate('/')} className="absolute top-4 left-4 p-2 rounded-xl hover:bg-muted transition-colors z-10">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <div className="flex flex-col items-center mb-8">
            <img src={brandLogo} alt="Navadhyay" className="w-16 h-16 rounded-2xl mb-4 shadow-lg" />
            <h1 className="text-2xl font-bold text-foreground">Welcome to Navadhyay</h1>
            <p className="text-muted-foreground text-sm mt-1">First time? Pick your role below.</p>
          </div>

          {/* Returning user shortcut — no role pick needed */}
          <Button onClick={handleQuickGoogleSignIn} disabled={loading} variant="outline" className="w-full h-12 mb-3 text-sm font-medium">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
              <>
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Already have an account? Sign in
              </>
            )}
          </Button>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
            <div className="relative flex justify-center text-xs uppercase"><span className="bg-background px-3 text-muted-foreground">or sign up new</span></div>
          </div>

          <div className="space-y-3">
            <button onClick={() => setSelectedRole('student')}
              className="w-full p-4 rounded-2xl border-2 border-border hover:border-accent/50 hover:shadow-md transition-all text-left flex items-center gap-4 active:scale-[0.98]">
              <div className="w-20 h-20 shrink-0 rounded-2xl bg-accent/10 flex items-center justify-center">
                <img src={studentArt} alt="" loading="lazy" width={768} height={768} className="w-16 h-16 object-contain" />
              </div>
              <div>
                <p className="font-semibold text-foreground text-base">I am a Student</p>
                <p className="text-xs text-muted-foreground mt-0.5">Find libraries, track study, and connect</p>
              </div>
            </button>

            <button onClick={() => setSelectedRole('admin')}
              className="w-full p-4 rounded-2xl border-2 border-border hover:border-accent/50 hover:shadow-md transition-all text-left flex items-center gap-4 active:scale-[0.98]">
              <div className="w-20 h-20 shrink-0 rounded-2xl bg-accent/10 flex items-center justify-center">
                <img src={adminArt} alt="" loading="lazy" width={768} height={768} className="w-16 h-16 object-contain" />
              </div>
              <div>
                <p className="font-semibold text-foreground text-base">I am an Admin / Owner</p>
                <p className="text-xs text-muted-foreground mt-0.5">Library, Coaching Center, or Hostel Owner</p>
              </div>
            </button>
          </div>


          <p className="text-[11px] text-center text-muted-foreground mt-4">
            ⚠️ One Gmail = one role. Pick carefully.
          </p>
        </motion.div>
      </div>
    );
  }

  // Step 2: Auth form
  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-2 lg:gap-6 lg:p-4">
      <div className="hidden lg:block lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)]">
        <AuthSlideshow role={selectedRole} />
      </div>
    <div className="min-h-screen lg:min-h-0 flex flex-col items-center justify-center px-4 py-10 relative">
      <button onClick={handleBack} className="absolute top-4 left-4 p-2 rounded-xl hover:bg-muted transition-colors z-10">
        <ArrowLeft className="w-5 h-5 text-foreground" />
      </button>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-6">
          <img src={brandLogo} alt="Navadhyay" className="w-14 h-14 rounded-2xl mb-3 shadow-lg" />
          <h1 className="text-2xl font-bold text-foreground">Navadhyay</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {selectedRole === 'student'
              ? 'Student account'
              : selectedRole === 'admin'
                ? 'Owner account'
                : authMode === 'reset'
                  ? 'Reset your password'
                  : 'Sign in to continue'}
          </p>
        </div>

        <Card className="shadow-xl border-0 overflow-hidden">
          <CardContent className="p-5 space-y-4">
            {/* Google button */}
            <Button onClick={authMode === 'login' ? handleQuickGoogleSignIn : handleGoogleSignIn} className="w-full h-12 text-base font-medium" disabled={loading} variant="outline">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                <>
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  Continue with Google
                </>
              )}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-3 text-muted-foreground">or use email</span></div>
            </div>

            <div className="space-y-3">
              {authMode === 'reset' ? (
                <>
                  <div>
                    <Label className="text-xs">Email</Label>
                    <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="mt-1 h-10" />
                  </div>
                  <p className="text-xs text-muted-foreground">We'll email you a link to reset your password.</p>
                </>
              ) : (
                <>
                  <AnimatePresence initial={false}>
                    {authMode === 'signup' && (
                      <motion.div key="signup-fields" className="space-y-3 overflow-hidden"
                        initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}>
                        <div><Label className="text-xs">Full Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="mt-1 h-10" /></div>
                        <div><Label className="text-xs">City</Label><Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Your city" className="mt-1 h-10" /></div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <div><Label className="text-xs">Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="mt-1 h-10" /></div>
                  <div>
                    <div className="flex items-center justify-between">
                      <Label className="text-xs">Password</Label>
                      {authMode === 'login' && (
                        <button type="button" onClick={() => setAuthMode('reset')} className="text-[11px] text-accent hover:underline">
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative mt-1">
                      <Input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="h-10 pr-10" />
                      <button type="button" onClick={() => setShowPassword(s => !s)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 grid place-items-center text-muted-foreground hover:text-foreground transition-colors active:scale-90">
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.span key={showPassword ? 'off' : 'on'} className="grid place-items-center"
                            initial={{ opacity: 0, scale: 0.6, rotate: -20 }} animate={{ opacity: 1, scale: 1, rotate: 0 }}
                            exit={{ opacity: 0, scale: 0.6, rotate: 20 }} transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}>
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </motion.span>
                        </AnimatePresence>
                      </button>
                    </div>
                  </div>

                  {authMode === 'signup' && (
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input type="checkbox" checked={agreedTerms} onChange={e => setAgreedTerms(e.target.checked)} className="rounded border-border mt-0.5" />
                      <span className="text-xs text-muted-foreground">I agree to the <a href="/privacy" className="text-accent underline">Terms & Privacy Policy</a></span>
                    </label>
                  )}
                </>
              )}

              <Button className="w-full h-11" onClick={handleEmailAuth} disabled={loading}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                  <>
                    <Mail className="w-4 h-4 mr-2" />
                    {authMode === 'signup' ? 'Sign Up' : authMode === 'reset' ? 'Send reset link' : 'Log In'}
                  </>
                )}
              </Button>

              {authMode === 'reset' && (
                <button type="button" onClick={() => setAuthMode('login')} className="w-full text-center text-xs text-muted-foreground hover:text-foreground">
                  ← Back to login
                </button>
              )}

              {/* Login / Signup toggle — below the main action button */}
              {authMode !== 'reset' && (
                <div className="relative flex rounded-full bg-muted p-1">
                  {(['login', 'signup'] as const).map((m) => (
                    <button key={m} type="button" onClick={() => setAuthMode(m)}
                      className={`relative flex-1 py-2.5 rounded-full text-sm font-semibold transition-colors duration-300 ${authMode === m ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
                      {authMode === m && (
                        <motion.span layoutId="auth-mode-thumb" className="absolute inset-0 rounded-full bg-primary shadow-xs"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
                      )}
                      <span className="relative z-10">{m === 'login' ? 'Log In' : 'Sign Up'}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground text-center mt-4">
          By continuing, you agree to our{' '}
          <a href="/privacy" className="text-accent underline">Terms & Privacy Policy</a>
        </p>
      </motion.div>
    </div>
    </div>
  );
};

export default Auth;
