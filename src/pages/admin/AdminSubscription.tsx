import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from '@stripe/react-stripe-js';
import { motion } from 'framer-motion';
import { Check, Sparkles, ArrowLeft, Loader2, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { getStripe, getStripeEnvironment, ADMIN_SUBSCRIPTION_PRICE_ID } from '@/lib/stripe';
import { useAdminSubscription } from '@/hooks/useAdminSubscription';
import { PaymentTestModeBanner } from '@/components/PaymentTestModeBanner';

const FEATURES = [
  'Unlimited student management',
  'Real-time seat & attendance tracking',
  'Billing, fees & expense management',
  'QR code attendance system',
  'Analytics Pro dashboard',
  'Broadcast messages to all students',
  'Staff management',
  'Priority support',
];

export default function AdminSubscription() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { subscription, isActive, isTrial, trialDaysLeft, loading } = useAdminSubscription();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);

  const fetchClientSecret = async (): Promise<string> => {
    const { data, error } = await supabase.functions.invoke('create-checkout', {
      body: {
        priceId: ADMIN_SUBSCRIPTION_PRICE_ID,
        environment: getStripeEnvironment(),
        returnUrl: `${window.location.origin}/admin/subscription?status=success&session_id={CHECKOUT_SESSION_ID}`,
      },
    });
    if (error || !data?.clientSecret) {
      throw new Error(error?.message || 'Failed to start checkout');
    }
    return data.clientSecret;
  };

  const openPortal = async () => {
    setPortalLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-portal-session', {
        body: { environment: getStripeEnvironment(), returnUrl: window.location.href },
      });
      if (error || !data?.url) throw new Error(error?.message || 'Portal unavailable');
      window.open(data.url, '_blank');
    } catch (e: any) {
      toast.error(e.message || 'Could not open billing portal');
    } finally {
      setPortalLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
      <PaymentTestModeBanner />

      <header className="sticky top-0 z-20 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')} aria-label="Back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="font-bold text-foreground">Subscription</h1>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={signOut}>Sign Out</Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        {isActive && subscription && (
          <Card className="p-4 mb-6 border-green-500/30 bg-green-500/5">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="font-semibold text-foreground capitalize">
                    {isTrial ? `Free Trial Active — ${trialDaysLeft} days left` : 'Subscription Active'}
                  </span>
                </div>
                {subscription.current_period_end && (
                  <p className="text-xs text-muted-foreground">
                    {subscription.cancel_at_period_end ? 'Access until' : 'Next billing'}:{' '}
                    {new Date(subscription.current_period_end).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                )}
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button size="sm" variant="outline" onClick={openPortal} disabled={portalLoading}>
                  {portalLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><ExternalLink className="w-4 h-4 mr-1" /> Manage</>}
                </Button>
                {!subscription.cancel_at_period_end && (
                  <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={openPortal} disabled={portalLoading}>
                    Cancel Subscription
                  </Button>
                )}
              </div>
            </div>
          </Card>
        )}

        {!checkoutOpen ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid md:grid-cols-2 gap-6 items-start"
          >
            {/* Pricing card */}
            <Card className="p-6 border-2 border-accent/40 bg-gradient-to-br from-card to-accent/5 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-accent text-accent-foreground text-[10px] font-bold px-3 py-1 rounded-bl-lg">
                LAUNCH OFFER
              </div>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-5 h-5 text-accent" />
                <h2 className="font-bold text-lg text-foreground">Admin / Owner Plan</h2>
              </div>
              <p className="text-sm text-muted-foreground mb-5">
                Library, Hostel, PG ya Coaching — sab kuch ek dashboard se manage karo.
              </p>

              <div className="mb-2">
                <span className="text-5xl font-black text-foreground">₹99</span>
                <span className="text-muted-foreground ml-1">/month</span>
              </div>
              <div className="mb-6 inline-block px-3 py-1 rounded-full bg-green-500/10 text-green-600 text-xs font-semibold">
                🎁 First 3 months FREE
              </div>

              <ul className="space-y-2.5 mb-6">
                {FEATURES.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-foreground">
                    <Check className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              {!isActive ? (
                <Button
                  size="lg"
                  className="w-full bg-accent hover:bg-accent/90 text-accent-foreground font-bold"
                  onClick={() => setCheckoutOpen(true)}
                >
                  Start 3-Month Free Trial
                </Button>
              ) : (
                <Button size="lg" className="w-full" variant="outline" onClick={() => navigate('/dashboard')}>
                  Go to Dashboard
                </Button>
              )}
              <p className="text-[11px] text-muted-foreground text-center mt-3">
                No charge for 90 days. Cancel anytime from billing portal.
              </p>
            </Card>

            {/* Info card */}
            <div className="space-y-4">
              <Card className="p-5">
                <h3 className="font-semibold text-foreground mb-2">Kaise kaam karta hai?</h3>
                <ol className="space-y-2 text-sm text-muted-foreground list-decimal pl-4">
                  <li>Card details add karo (charge nahi hoga abhi).</li>
                  <li>3 mahine ka free trial activate — full access milega.</li>
                  <li>Trial khatm hone par auto ₹99/month deduct hoga.</li>
                  <li>Kabhi bhi cancel kar sakte ho, no questions asked.</li>
                </ol>
              </Card>
              <Card className="p-5 bg-muted/30">
                <h3 className="font-semibold text-foreground text-sm mb-2">🧪 Test Mode</h3>
                <p className="text-xs text-muted-foreground mb-2">
                  Abhi sab payments test mode me hain — real paisa nahi katega.
                </p>
                <p className="text-xs font-mono bg-background rounded px-2 py-1 border">
                  Card: 4242 4242 4242 4242
                </p>
                <p className="text-xs text-muted-foreground mt-1">Expiry: koi bhi future date · CVC: koi bhi 3 digit</p>
              </Card>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-card border border-border rounded-2xl p-2 sm:p-4 shadow-lg"
          >
            <div className="flex items-center justify-between mb-3 px-2">
              <h2 className="font-bold text-foreground">Complete Payment Setup</h2>
              <Button variant="ghost" size="sm" onClick={() => setCheckoutOpen(false)}>
                ← Back
              </Button>
            </div>
            <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}>
              <EmbeddedCheckout />
            </EmbeddedCheckoutProvider>
          </motion.div>
        )}
      </main>
    </div>
  );
}
