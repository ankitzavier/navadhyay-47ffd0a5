// Route guards and helpers shared by the files in src/routes (moved from the old src/App.tsx).
import React, { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { Navigate, useLocation } from "@/lib/router-compat";
import { useAuth } from "@/contexts/AuthContext";
import { useLibrary } from "@/hooks/useLibrary";
import { useAdminSubscription } from "@/hooks/useAdminSubscription";
import RouteErrorBoundary from "@/components/RouteErrorBoundary";
import Onboarding from "@/pages/Onboarding";
import { MASTER_EMAIL } from "@/lib/constants";
import { DISCOVERY_RETURN_KEY, safeDiscoveryReturnPath } from "@/lib/publicDiscovery";
import { pendingOAuthReturn } from "@/lib/oauth-return-path";

// Future-facing /business/* links map onto existing protected /admin/* tools.
export const BusinessAlias = () => {
  const loc = useLocation();
  return <Navigate to={loc.pathname.replace(/^\/business/, '/admin') + loc.search + loc.hash} replace />;
};

export const MarketplaceRedirect = () => {
  const location = useLocation();
  return <Navigate to={`/student/explore${location.search}`} replace />;
};


export const LoadingScreen = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <Loader2 className="w-8 h-8 animate-spin text-accent" />
  </div>
);

export const RouteSkeleton = () => (
  <div className="min-h-screen bg-background">
    <div className="h-14 border-b border-border bg-card" />
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-3">
      <div className="h-8 w-48 rounded-md bg-muted animate-pulse" />
      <div className="h-24 rounded-xl bg-muted animate-pulse" />
      <div className="h-24 rounded-xl bg-muted animate-pulse" />
      <div className="h-24 rounded-xl bg-muted animate-pulse" />
    </div>
  </div>
);

export const SuspenseWrapper = ({ children }: { children: React.ReactNode }) => (
  <RouteErrorBoundary>
    <Suspense fallback={<RouteSkeleton />}>{children}</Suspense>
  </RouteErrorBoundary>
);

export const LegacyTheme = ({ children }: { children: React.ReactNode }) => {
  React.useEffect(() => {
    document.documentElement.classList.add("legacy-theme");
    return () => document.documentElement.classList.remove("legacy-theme");
  }, []);
  return <>{children}</>;
};

export const NeedsRoleCheck = ({ children }: { children: React.ReactNode }) => {
  const { user, role, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/auth" replace />;
  if (!role) return <Navigate to="/select-role" replace />;
  return <>{children}</>;
};

// Subscription is now non-blocking — admins can use the full dashboard,
// and manage / cancel from More → Subscription. Kept as a no-op wrapper for
// minimal diff in AdminRoute below.
export const AdminSubscriptionGate = ({ children }: { children: React.ReactNode }) => <>{children}</>;

// Premium owner tools (analytics, QR attendance, billing) need an active Owner Plan.
export const PremiumGate = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const { isActive, loading } = useAdminSubscription();
  if (user?.email === MASTER_EMAIL) return <>{children}</>;
  if (loading) return <RouteSkeleton />;
  if (!isActive) return <Navigate to="/admin/subscription?locked=1" replace />;
  return <>{children}</>;
};

export const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, role, profile, loading: authLoading } = useAuth();
  const { data: library, isLoading: libLoading, isFetched } = useLibrary();

  if (authLoading) return <RouteSkeleton />;
  if (!user) return <Navigate to="/auth" replace />;
  if (!role) return <Navigate to="/select-role" replace />;
  if (role !== 'admin') return <Navigate to="/student/home" replace />;

  // Master admin bypasses approval gate

  const isMaster = user.email === MASTER_EMAIL;

  // Frictionless admin login — only hard-blocked accounts are gated.
  // Master approval is no longer required; admins work freely on signup.
  // ⭐ trust badge (profiles.is_verified) is the separate trust signal.
  const isBlocked = (profile as any)?.is_blocked;
  if (!isMaster && isBlocked) {
    return <Navigate to="/admin/pending" replace />;
  }

  // If we have any cached library, render immediately and let it refresh in background
  if (!library && libLoading && !isFetched) return <RouteSkeleton />;

  // Library fetched but not found
  if (isFetched && !library) {
    if (profile?.onboarding_complete) {
      return <SuspenseWrapper><AdminSubscriptionGate>{children}</AdminSubscriptionGate></SuspenseWrapper>;
    }
    return <Navigate to="/onboarding" replace />;
  }

  return <SuspenseWrapper><AdminSubscriptionGate>{children}</AdminSubscriptionGate></SuspenseWrapper>;
};

export const StudentRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, role, loading, profile } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/auth" replace />;
  if (!role) return <Navigate to="/select-role" replace />;
  if (role !== 'student') return <Navigate to="/dashboard" replace />;
  if (profile?.is_blocked) return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="text-center max-w-sm">
        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
          <Loader2 className="w-8 h-8 text-destructive" />
        </div>
        <h2 className="text-lg font-bold text-foreground mb-2">Account Blocked</h2>
        <p className="text-sm text-muted-foreground">Your account has been blocked by the administrator. Please contact support for more information.</p>
      </div>
    </div>
  );
  return <SuspenseWrapper>{children}</SuspenseWrapper>;
};

// Permissive guard — any signed-in user (admin OR student) can access.
// Used for cross-role discovery pages so teachers/admins can also browse
// libraries, room rentals, and marketplace listings.
export const AuthedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, role, loading, profile } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/auth" replace />;
  if (!role) return <Navigate to="/select-role" replace />;
  if (profile?.is_blocked) return <Navigate to={role === 'admin' ? '/admin/pending' : '/student/home'} replace />;
  return <SuspenseWrapper>{children}</SuspenseWrapper>;
};

export const AdminOnboardingRoute = () => {
  const { user, role, loading: authLoading } = useAuth();
  const { data: library, isLoading: libLoading } = useLibrary();
  if (authLoading || libLoading) return <LoadingScreen />;
  if (!user) return <Navigate to="/auth" replace />;
  if (!role) return <Navigate to="/select-role" replace />;
  if (role !== 'admin') return <Navigate to="/student/home" replace />;
  if (library) return <Navigate to="/dashboard" replace />;
  return <Onboarding />;
};

// Where a signed-in visitor goes from the landing, sign-in and role pages.
export const useAuthRedirect = () => {
  const { user, role } = useAuth();
  const isMaster = user?.email === MASTER_EMAIL;
  return () => {
    if (!role) return <Navigate to="/select-role" replace />;
    // An AI assistant connection in progress returns to its consent page; that page clears the marker.
    const pendingConsent = pendingOAuthReturn();
    if (pendingConsent) return <Navigate to={pendingConsent} replace />;
    if (isMaster) return <Navigate to="/master-admin" replace />;
    const pendingDiscovery = safeDiscoveryReturnPath(localStorage.getItem(DISCOVERY_RETURN_KEY));
    if (pendingDiscovery) {
      localStorage.removeItem(DISCOVERY_RETURN_KEY);
      return <Navigate to={pendingDiscovery} replace />;
    }
    if (role === 'student') return <Navigate to="/student/home" replace />;
    return <Navigate to="/dashboard" replace />;
  };
};
