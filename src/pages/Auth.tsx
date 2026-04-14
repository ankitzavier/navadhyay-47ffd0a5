import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable/index';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { BookOpen, Loader2, Mail, ArrowLeft, GraduationCap, Building2, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth, assignRole } from '@/contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

const Auth = () => {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'student' ? 'student' : searchParams.get('role') === 'admin' ? 'admin' : null;
  const [selectedRole, setSelectedRole] = useState<'admin' | 'student' | null>(initialRole);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate('/', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    const ref = searchParams.get('ref');
    if (ref) {
      localStorage.setItem('navadhyay_referral', ref);
      setSelectedRole('student');
    }
  }, [searchParams]);

  const handleGoogleSignIn = async () => {
    if (!selectedRole) { toast.error('Please select your role first'); return; }
    setLoading(true);
    try {
      localStorage.setItem('navadhyay_pending_role', selectedRole);
      localStorage.setItem('navadhyay_active_role', selectedRole);
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error('Google sign in failed. Please try again.');
        localStorage.removeItem('navadhyay_pending_role');
        setLoading(false);
        return;
      }
      if (result.redirected) return;
      await assignRole(selectedRole);
    } catch {
      toast.error('Something went wrong. Please try again.');
      localStorage.removeItem('navadhyay_pending_role');
      setLoading(false);
    }
  };

  const handleEmailAuth = async () => {
    if (!selectedRole) { toast.error('Please select your role first'); return; }
    if (!email || !password) { toast.error('Please fill all fields'); return; }
    if (authMode === 'signup' && !agreedTerms) { toast.error('Please agree to Terms & Privacy Policy'); return; }
    setLoading(true);
    try {
      if (authMode === 'signup') {
        localStorage.setItem('navadhyay_pending_role', selectedRole);
        localStorage.setItem('navadhyay_active_role', selectedRole);
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: name, city }, emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast.success('Check your email to verify your account!');
      } else {
        localStorage.setItem('navadhyay_pending_role', selectedRole);
        localStorage.setItem('navadhyay_active_role', selectedRole);
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 relative">
      <button onClick={() => navigate('/')} className="absolute top-4 left-4 p-2 rounded-xl hover:bg-muted transition-colors z-10">
        <ArrowLeft className="w-5 h-5 text-foreground" />
      </button>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center mb-3 shadow-lg">
            <BookOpen className="w-7 h-7 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Navadhyay</h1>
          <p className="text-muted-foreground text-sm mt-1">Your campus life, simplified</p>
        </div>

        {/* Step 1: Role Selection — always visible, large cards */}
        <div className="mb-5">
          <p className="text-sm font-semibold text-foreground text-center mb-3">Who are you?</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setSelectedRole('student')}
              className={`relative p-4 rounded-xl border-2 transition-all text-left ${
                selectedRole === 'student'
                  ? 'border-accent bg-accent/10 shadow-md'
                  : 'border-border bg-card hover:border-accent/40'
              }`}
            >
              {selectedRole === 'student' && (
                <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-accent flex items-center justify-center">
                  <Check className="w-3 h-3 text-accent-foreground" />
                </div>
              )}
              <GraduationCap className={`w-8 h-8 mb-2 ${selectedRole === 'student' ? 'text-accent' : 'text-muted-foreground'}`} />
              <p className="font-semibold text-sm text-foreground">I'm a Student</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Find libraries, hostels & PGs</p>
            </button>

            <button
              onClick={() => setSelectedRole('admin')}
              className={`relative p-4 rounded-xl border-2 transition-all text-left ${
                selectedRole === 'admin'
                  ? 'border-accent bg-accent/10 shadow-md'
                  : 'border-border bg-card hover:border-accent/40'
              }`}
            >
              {selectedRole === 'admin' && (
                <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-accent flex items-center justify-center">
                  <Check className="w-3 h-3 text-accent-foreground" />
                </div>
              )}
              <Building2 className={`w-8 h-8 mb-2 ${selectedRole === 'admin' ? 'text-accent' : 'text-muted-foreground'}`} />
              <p className="font-semibold text-sm text-foreground">Admin / Owner</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Library · Coaching · Hostel · PG</p>
            </button>
          </div>
        </div>

        {/* Step 2: Auth form — only shown after role selection */}
        <AnimatePresence>
          {selectedRole && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
            >
              <Card className="shadow-xl border-0 overflow-hidden">
                <CardContent className="p-5 space-y-4">
                  {/* Login / Signup toggle — prominent at top */}
                  <div className="flex rounded-xl bg-muted p-1 gap-1">
                    <button onClick={() => setAuthMode('login')}
                      className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${authMode === 'login' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground'}`}>
                      Log In
                    </button>
                    <button onClick={() => setAuthMode('signup')}
                      className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${authMode === 'signup' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground'}`}>
                      Sign Up
                    </button>
                  </div>

                  {/* Google button */}
                  <Button onClick={handleGoogleSignIn} className="w-full h-12 text-base font-medium" disabled={loading} variant="outline">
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
                    {authMode === 'signup' && (
                      <>
                        <div><Label className="text-xs">Full Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="mt-1 h-10" /></div>
                        {selectedRole === 'student' && (
                          <div><Label className="text-xs">City</Label><Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Your city" className="mt-1 h-10" /></div>
                        )}
                      </>
                    )}
                    <div><Label className="text-xs">Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="mt-1 h-10" /></div>
                    <div><Label className="text-xs">Password</Label><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="mt-1 h-10" /></div>

                    {authMode === 'signup' && (
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input type="checkbox" checked={agreedTerms} onChange={e => setAgreedTerms(e.target.checked)} className="rounded border-border mt-0.5" />
                        <span className="text-xs text-muted-foreground">I agree to the <a href="/student/privacy" className="text-accent underline">Terms & Privacy Policy</a></span>
                      </label>
                    )}

                    <Button className="w-full h-11" onClick={handleEmailAuth} disabled={loading}>
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Mail className="w-4 h-4 mr-2" />{authMode === 'signup' ? 'Sign Up' : 'Log In'}</>}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <p className="text-xs text-muted-foreground text-center mt-4">
                By continuing, you agree to our{' '}
                <a href="/student/privacy" className="text-accent underline">Terms & Privacy Policy</a>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default Auth;
