import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { BrowserRouter, Route, Routes, Navigate, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { useLibrary } from "@/hooks/useLibrary";
import { useProfilePresence } from "@/hooks/useProfilePresence";
import { useOwnPresence } from "@/hooks/usePresence";
import RoleSelection from "@/components/RoleSelection";
import LaunchBanner from "@/components/LaunchBanner";
import RouteErrorBoundary from "@/components/RouteErrorBoundary";
import { MASTER_EMAIL } from "@/lib/constants";
import { DISCOVERY_RETURN_KEY, safeDiscoveryReturnPath } from '@/lib/publicDiscovery';
import { pendingOAuthReturn } from '@/lib/oauth-return-path';
import React, { Suspense } from "react";

// Eager-loaded lightweight entry pages
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Onboarding from "./pages/Onboarding";
import NotFound from "./pages/NotFound";

// Lazy-loaded pages
const Dashboard = React.lazy(() => import("./pages/Dashboard"));
const Members = React.lazy(() => import("./pages/Members"));
const Scanner = React.lazy(() => import("./pages/Scanner"));
const Billing = React.lazy(() => import("./pages/Billing"));
const Seats = React.lazy(() => import("./pages/Seats"));
const Analytics = React.lazy(() => import("./pages/Analytics"));
const More = React.lazy(() => import("./pages/More"));
const Settings = React.lazy(() => import("./pages/Settings"));
const AttendanceHistory = React.lazy(() => import("./pages/AttendanceHistory"));
const MembershipRequests = React.lazy(() => import("./pages/MembershipRequests"));
const AdminChat = React.lazy(() => import("./pages/AdminChat"));
const StudentHome = React.lazy(() => import("./pages/student/StudentHome"));
const StudentProfile = React.lazy(() => import("./pages/student/StudentProfile"));
const MyLibrary = React.lazy(() => import("./pages/student/MyLibrary"));
const StudentMore = React.lazy(() => import("./pages/student/StudentMore"));
const LibraryDetail = React.lazy(() => import("./pages/student/LibraryDetail"));
const StudentScanner = React.lazy(() => import("./pages/student/StudentScanner"));
const StudentListings = React.lazy(() => import("./pages/student/StudentListings"));
const ListingDetail = React.lazy(() => import("./pages/student/ListingDetail"));
const PlaceDetail = React.lazy(() => import("./pages/student/PlaceDetail"));
const CreateListing = React.lazy(() => import("./pages/student/CreateListingWizard"));
const StudentChat = React.lazy(() => import("./pages/student/StudentChat"));
const Leaderboard = React.lazy(() => import("./pages/student/Leaderboard"));
const StaffManagement = React.lazy(() => import("./pages/StaffManagement"));
const Students = React.lazy(() => import("./pages/Students"));
const ConnectAgents = React.lazy(() => import("./pages/ConnectAgents"));
const OAuthConsent = React.lazy(() => import("./pages/OAuthConsent"));
const HelpCenter = React.lazy(() => import("./pages/help/HelpCenter"));
const UpcomingFeature = React.lazy(() => import("./pages/admin/UpcomingFeature"));
const HelpSupport = React.lazy(() => import("./pages/student/HelpSupport"));
const PrivacyTerms = React.lazy(() => import("./pages/student/PrivacyTerms"));
const EarnMoney = React.lazy(() => import("./pages/student/EarnMoney"));
const ManageEarnApps = React.lazy(() => import("./pages/admin/ManageEarnApps"));
const AdminListings = React.lazy(() => import("./pages/admin/AdminListings"));
const Expenses = React.lazy(() => import("./pages/admin/Expenses"));
const BrandMeeting = React.lazy(() => import("./pages/admin/BrandMeeting"));
const MasterAdmin = React.lazy(() => import("./pages/admin/MasterAdmin"));
const StudentNotes = React.lazy(() => import("./pages/student/StudentNotes"));
const InviteFriends = React.lazy(() => import("./pages/student/InviteFriends"));
const AboutNavadhyay = React.lazy(() => import("./pages/student/AboutNavadhyay"));
const StudyTracker = React.lazy(() => import("./pages/student/StudyTracker"));
const StudyTimer = React.lazy(() => import("./pages/student/StudyTimer"));
const StudentChatHub = React.lazy(() => import("./pages/student/StudentChatHub"));
const SendFeedback = React.lazy(() => import("./pages/admin/SendFeedback"));
const FAQ = React.lazy(() => import("./pages/student/FAQ"));
const Feedback = React.lazy(() => import("./pages/student/Feedback"));
const FeeList = React.lazy(() => import("./pages/admin/FeeList"));
const UserProfile = React.lazy(() => import("./pages/UserProfile"));
const Workspace = React.lazy(() => import("./pages/admin/Workspace"));
const AdminPending = React.lazy(() => import("./pages/AdminPending"));
const Timetable = React.lazy(() => import("./pages/admin/Timetable"));
const Explore = React.lazy(() => import("./pages/student/Explore"));
const PublicDiscovery = React.lazy(() => import("./pages/PublicDiscovery"));
const ListingUnderReview = React.lazy(() => import("./pages/student/ListingUnderReview"));
const ResetPassword = React.lazy(() => import("./pages/ResetPassword"));
const JoinWorkspace = React.lazy(() => import("./pages/JoinWorkspace"));
const AdminSubscription = React.lazy(() => import("./pages/admin/AdminSubscription"));
const StudentSaves = React.lazy(() => import("./pages/student/StudentSaves"));
const StudyBuddies = React.lazy(() => import("./pages/student/StudyBuddies"));
const Calculator = React.lazy(() => import("./pages/student/Calculator"));
const OwnersLanding = React.lazy(() => import("./pages/OwnersLanding"));
const BlogIndex = React.lazy(() => import("./pages/Blog").then(m => ({ default: m.BlogIndex })));
const BlogPostPage = React.lazy(() => import("./pages/Blog").then(m => ({ default: m.BlogPostPage })));
const MyListings = React.lazy(() => import("./pages/owner/MyListings"));
const ListingEditor = React.lazy(() => import("./pages/owner/ListingEditor"));
const Ranking = React.lazy(() => import("./pages/student/Ranking"));

// Future-facing /business/* links map onto existing protected /admin/* tools.
const BusinessAlias = () => {
  const loc = useLocation();
  return <Navigate to={loc.pathname.replace(/^\/business/, '/admin') + loc.search + loc.hash} replace />;
};

const MarketplaceRedirect = () => {
  const location = useLocation();
  return <Navigate to={`/student/explore${location.search}`} replace />;
};

import { useAdminSubscription } from "@/hooks/useAdminSubscription";

import { Loader2 } from "lucide-react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Offline-first feel: keep data fresh in cache for 5min, retain for 30min,
      // and hydrate from localStorage on next open so revisits are instant.
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 30,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const persister = typeof window !== "undefined"
  ? createSyncStoragePersister({
      storage: window.localStorage,
      key: "navadhyay-query-cache-v1",
      throttleTime: 1500,
    })
  : undefined;

const LoadingScreen = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <Loader2 className="w-8 h-8 animate-spin text-accent" />
  </div>
);

const RouteSkeleton = () => (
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

const SuspenseWrapper = ({ children }: { children: React.ReactNode }) => (
  <RouteErrorBoundary>
    <Suspense fallback={<RouteSkeleton />}>{children}</Suspense>
  </RouteErrorBoundary>
);

const LegacyTheme = ({ children }: { children: React.ReactNode }) => {
  React.useEffect(() => {
    document.documentElement.classList.add("legacy-theme");
    return () => document.documentElement.classList.remove("legacy-theme");
  }, []);
  return <>{children}</>;
};

const NeedsRoleCheck = ({ children }: { children: React.ReactNode }) => {
  const { user, role, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/auth" replace />;
  if (!role) return <Navigate to="/select-role" replace />;
  return <>{children}</>;
};

// Subscription is now non-blocking — admins can use the full dashboard,
// and manage / cancel from More → Subscription. Kept as a no-op wrapper for
// minimal diff in AdminRoute below.
const AdminSubscriptionGate = ({ children }: { children: React.ReactNode }) => <>{children}</>;

// Premium owner tools (analytics, QR attendance, billing) need an active Owner Plan.
const PremiumGate = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const { isActive, loading } = useAdminSubscription();
  if (user?.email === MASTER_EMAIL) return <>{children}</>;
  if (loading) return <RouteSkeleton />;
  if (!isActive) return <Navigate to="/admin/subscription?locked=1" replace />;
  return <>{children}</>;
};

const AdminRoute = ({ children }: { children: React.ReactNode }) => {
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

const StudentRoute = ({ children }: { children: React.ReactNode }) => {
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
const AuthedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, role, loading, profile } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/auth" replace />;
  if (!role) return <Navigate to="/select-role" replace />;
  if (profile?.is_blocked) return <Navigate to={role === 'admin' ? '/admin/pending' : '/student/home'} replace />;
  return <SuspenseWrapper>{children}</SuspenseWrapper>;
};

const AdminOnboardingRoute = () => {
  const { user, role, loading: authLoading } = useAuth();
  const { data: library, isLoading: libLoading } = useLibrary();
  if (authLoading || libLoading) return <LoadingScreen />;
  if (!user) return <Navigate to="/auth" replace />;
  if (!role) return <Navigate to="/select-role" replace />;
  if (role !== 'admin') return <Navigate to="/student/home" replace />;
  if (library) return <Navigate to="/dashboard" replace />;
  return <Onboarding />;
};

const AppRoutes = () => {
  const { user, role, loading } = useAuth();
  // Realtime profile sync — username/avatar updates propagate instantly to every cached query
  useProfilePresence();
  // Track this user's own online presence so partners see correct online/offline state
  useOwnPresence();
  if (loading) return <LoadingScreen />;


  const isMaster = user?.email === MASTER_EMAIL;

  const getRedirect = () => {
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

  return (
    <Routes>
      <Route path="/" element={user ? getRedirect() : <Landing />} />
      <Route path="/help" element={<SuspenseWrapper><HelpCenter /></SuspenseWrapper>} />
      <Route path="/help/:category" element={<SuspenseWrapper><HelpCenter /></SuspenseWrapper>} />
      <Route path="/admin/feature/:slug" element={<AdminRoute><UpcomingFeature /></AdminRoute>} />
      <Route path="/.lovable/oauth/consent" element={<SuspenseWrapper><OAuthConsent /></SuspenseWrapper>} />
      <Route path="/connect" element={<SuspenseWrapper><ConnectAgents /></SuspenseWrapper>} />
      <Route path="/privacy" element={<SuspenseWrapper><PrivacyTerms /></SuspenseWrapper>} />
      <Route path="/business" element={<SuspenseWrapper><OwnersLanding /></SuspenseWrapper>} />
      <Route path="/business/*" element={<BusinessAlias />} />
      <Route path="/owners" element={<SuspenseWrapper><OwnersLanding /></SuspenseWrapper>} />
      <Route path="/blog" element={<SuspenseWrapper><BlogIndex /></SuspenseWrapper>} />
      <Route path="/blog/:slug" element={<SuspenseWrapper><BlogPostPage /></SuspenseWrapper>} />
      <Route path="/admin" element={<SuspenseWrapper><OwnersLanding /></SuspenseWrapper>} />

      <Route path="/auth" element={user ? getRedirect() : <Auth />} />
      <Route path="/select-role" element={user ? (role ? getRedirect() : <RoleSelection />) : <Navigate to="/auth" replace />} />
      <Route path="/reset-password" element={<SuspenseWrapper><ResetPassword /></SuspenseWrapper>} />
      <Route path="/onboarding" element={<AdminOnboardingRoute />} />


      {/* Admin */}
      <Route path="/dashboard" element={<AdminRoute><Dashboard /></AdminRoute>} />
      <Route path="/members" element={<AdminRoute><Members /></AdminRoute>} />
      <Route path="/scanner" element={<AdminRoute><PremiumGate><Scanner /></PremiumGate></AdminRoute>} />
      <Route path="/billing" element={<AdminRoute><PremiumGate><Billing /></PremiumGate></AdminRoute>} />
      <Route path="/seats" element={<AdminRoute><Seats /></AdminRoute>} />
      <Route path="/analytics" element={<AdminRoute><PremiumGate><Analytics /></PremiumGate></AdminRoute>} />
      <Route path="/more" element={<AdminRoute><More /></AdminRoute>} />
      <Route path="/settings" element={<AdminRoute><Settings /></AdminRoute>} />
      <Route path="/attendance-history" element={<AdminRoute><PremiumGate><AttendanceHistory /></PremiumGate></AdminRoute>} />
      <Route path="/membership-requests" element={<AdminRoute><MembershipRequests /></AdminRoute>} />
      <Route path="/staff" element={<AdminRoute><StaffManagement /></AdminRoute>} />
      <Route path="/students" element={<AdminRoute><Students /></AdminRoute>} />
      <Route path="/admin/chat" element={<AdminRoute><AdminChat /></AdminRoute>} />
      <Route path="/admin/earn-apps" element={<AdminRoute><ManageEarnApps /></AdminRoute>} />
      <Route path="/admin/my-listings" element={<AdminRoute><MyListings /></AdminRoute>} />
      <Route path="/admin/my-listings/new" element={<AdminRoute><ListingEditor /></AdminRoute>} />
      <Route path="/admin/my-listings/:kind/:id" element={<AdminRoute><ListingEditor /></AdminRoute>} />
      <Route path="/admin/listings" element={<AdminRoute><AdminListings /></AdminRoute>} />
      <Route path="/admin/expenses" element={<AdminRoute><PremiumGate><Expenses /></PremiumGate></AdminRoute>} />
      <Route path="/admin/book-meeting" element={<SuspenseWrapper><BrandMeeting /></SuspenseWrapper>} />
      <Route path="/admin/fee-list" element={<AdminRoute><PremiumGate><FeeList /></PremiumGate></AdminRoute>} />
      <Route path="/workspace" element={<AdminRoute><Workspace /></AdminRoute>} />
      <Route path="/admin/feedback" element={<AdminRoute><SendFeedback /></AdminRoute>} />
      <Route path="/admin/help" element={<Navigate to="/help/owners" replace />} />
      <Route path="/admin/privacy" element={<AdminRoute><PrivacyTerms /></AdminRoute>} />
      <Route path="/admin/timetable" element={<AdminRoute><Timetable /></AdminRoute>} />
      <Route path="/admin/pending" element={user ? <SuspenseWrapper><AdminPending /></SuspenseWrapper> : <Navigate to="/auth" replace />} />
      <Route path="/admin/subscription" element={user && role === 'admin' ? <SuspenseWrapper><AdminSubscription /></SuspenseWrapper> : <Navigate to="/auth" replace />} />
      <Route path="/master-admin" element={user ? <LegacyTheme><SuspenseWrapper><MasterAdmin /></SuspenseWrapper></LegacyTheme> : <Navigate to="/auth" replace />} />

      {/* Student */}
      <Route path="/student/home" element={<StudentRoute><StudentHome /></StudentRoute>} />
      <Route path="/student/search" element={<MarketplaceRedirect />} />
      <Route path="/student/profile" element={<StudentRoute><StudentProfile /></StudentRoute>} />
      <Route path="/student/my-library" element={<StudentRoute><MyLibrary /></StudentRoute>} />
      <Route path="/student/scanner" element={<StudentRoute><StudentScanner /></StudentRoute>} />
      <Route path="/student/more" element={<StudentRoute><StudentMore /></StudentRoute>} />
      <Route path="/student/library/:id" element={<AuthedRoute><LibraryDetail /></AuthedRoute>} />
      <Route path="/student/listings" element={<AuthedRoute><StudentListings /></AuthedRoute>} />
      <Route path="/student/listings/:id" element={<AuthedRoute><ListingDetail /></AuthedRoute>} />
      <Route path="/student/place/:kind/:id" element={<AuthedRoute><PlaceDetail /></AuthedRoute>} />
      <Route path="/student/create-listing" element={<StudentRoute><CreateListing /></StudentRoute>} />
      <Route path="/student/listings/under-review/:id" element={<StudentRoute><ListingUnderReview /></StudentRoute>} />
      <Route path="/student/chat" element={<StudentRoute><StudentChat /></StudentRoute>} />
      <Route path="/student/help" element={<Navigate to="/help/students" replace />} />
      <Route path="/student/privacy" element={<StudentRoute><PrivacyTerms /></StudentRoute>} />
      <Route path="/student/earn" element={<StudentRoute><EarnMoney /></StudentRoute>} />
      <Route path="/student/notes" element={<StudentRoute><StudentNotes /></StudentRoute>} />
      <Route path="/student/leaderboard" element={<StudentRoute><Leaderboard /></StudentRoute>} />
      <Route path="/student/invite" element={<StudentRoute><InviteFriends /></StudentRoute>} />
      <Route path="/student/about" element={<StudentRoute><AboutNavadhyay /></StudentRoute>} />
      <Route path="/student/study-tracker" element={<StudentRoute><StudyTracker /></StudentRoute>} />
      <Route path="/student/study-timer" element={<StudentRoute><StudyTimer /></StudentRoute>} />
      <Route path="/student/chat-hub" element={<StudentRoute><StudentChatHub /></StudentRoute>} />
      <Route path="/student/faq" element={<StudentRoute><FAQ /></StudentRoute>} />
      <Route path="/student/feedback" element={<StudentRoute><Feedback /></StudentRoute>} />
      <Route path="/student/explore" element={user ? <AuthedRoute><Explore /></AuthedRoute> : <SuspenseWrapper><PublicDiscovery /></SuspenseWrapper>} />
      <Route path="/student/saves" element={<StudentRoute><StudentSaves /></StudentRoute>} />
      <Route path="/student/buddies" element={<StudentRoute><StudyBuddies /></StudentRoute>} />
      <Route path="/student/calculator" element={<StudentRoute><Calculator /></StudentRoute>} />
      <Route path="/student/ranking" element={<StudentRoute><Ranking /></StudentRoute>} />

      {/* Public profile */}
      <Route path="/u/:username" element={<SuspenseWrapper><UserProfile /></SuspenseWrapper>} />

      {/* Public workspace invite link */}
      <Route path="/join/:code" element={<SuspenseWrapper><JoinWorkspace /></SuspenseWrapper>} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const App = () => (
  <PersistQueryClientProvider
    client={queryClient}
    persistOptions={{
      persister: persister!,
      maxAge: 1000 * 60 * 60 * 24, // keep cache up to 24h between visits
      buster: "v1",
    }}
  >
    <TooltipProvider>
      <ThemeProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <LaunchBanner />
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </TooltipProvider>
  </PersistQueryClientProvider>
);

export default App;
