import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { useLibrary } from "@/hooks/useLibrary";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Onboarding from "./pages/Onboarding";
import Dashboard from "./pages/Dashboard";
import Members from "./pages/Members";
import Scanner from "./pages/Scanner";
import Billing from "./pages/Billing";
import Seats from "./pages/Seats";
import Analytics from "./pages/Analytics";
import More from "./pages/More";
import Settings from "./pages/Settings";
import AttendanceHistory from "./pages/AttendanceHistory";
import MembershipRequests from "./pages/MembershipRequests";
import AdminChat from "./pages/AdminChat";
import StudentHome from "./pages/student/StudentHome";
import StudentSearch from "./pages/student/StudentSearch";
import StudentProfile from "./pages/student/StudentProfile";
import MyLibrary from "./pages/student/MyLibrary";
import StudentMore from "./pages/student/StudentMore";
import LibraryDetail from "./pages/student/LibraryDetail";
import StudentScanner from "./pages/student/StudentScanner";
import StudentListings from "./pages/student/StudentListings";
import CreateListing from "./pages/student/CreateListing";
import StudentChat from "./pages/student/StudentChat";
import Leaderboard from "./pages/student/Leaderboard";
import StaffManagement from "./pages/StaffManagement";
import Students from "./pages/Students";
import HelpSupport from "./pages/student/HelpSupport";
import PrivacyTerms from "./pages/student/PrivacyTerms";
import EarnMoney from "./pages/student/EarnMoney";
import ManageEarnApps from "./pages/admin/ManageEarnApps";
import MasterAdmin from "./pages/admin/MasterAdmin";
import StudentNotes from "./pages/student/StudentNotes";
import InviteFriends from "./pages/student/InviteFriends";
import AboutNavadhyay from "./pages/student/AboutNavadhyay";
import StudyTracker from "./pages/student/StudyTracker";
import StudentChatHub from "./pages/student/StudentChatHub";
import NotFound from "./pages/NotFound";
import { Loader2 } from "lucide-react";

const queryClient = new QueryClient();

const LoadingScreen = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <Loader2 className="w-8 h-8 animate-spin text-accent" />
  </div>
);

const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, role, loading: authLoading } = useAuth();
  const { data: library, isLoading: libLoading } = useLibrary();
  if (authLoading || libLoading) return <LoadingScreen />;
  if (!user) return <Navigate to="/auth" replace />;
  if (role !== 'admin') return <Navigate to="/auth" replace />;
  if (!library) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
};

const StudentRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, role, loading, profile } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/auth" replace />;
  if (role !== 'student') return <Navigate to="/auth" replace />;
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
  return <>{children}</>;
};

const AdminOnboardingRoute = () => {
  const { user, role, loading: authLoading } = useAuth();
  const { data: library, isLoading: libLoading } = useLibrary();
  if (authLoading || libLoading) return <LoadingScreen />;
  if (!user) return <Navigate to="/auth" replace />;
  if (role !== 'admin') return <Navigate to="/auth" replace />;
  if (library) return <Navigate to="/dashboard" replace />;
  return <Onboarding />;
};

const AppRoutes = () => {
  const { user, role, loading } = useAuth();
  if (loading) return <LoadingScreen />;

  const MASTER_EMAIL = 'ankitzavier@gmail.com';
  const isMaster = user?.email === MASTER_EMAIL;

  const getRedirect = () => {
    if (isMaster) return <Navigate to="/master-admin" replace />;
    if (role === 'student') return <Navigate to="/student/home" replace />;
    return <Navigate to="/dashboard" replace />;
  };

  return (
    <Routes>
      <Route path="/" element={user ? getRedirect() : <Landing />} />
      <Route path="/auth" element={user ? getRedirect() : <Auth />} />
      <Route path="/onboarding" element={<AdminOnboardingRoute />} />

      {/* Admin */}
      <Route path="/dashboard" element={<AdminRoute><Dashboard /></AdminRoute>} />
      <Route path="/members" element={<AdminRoute><Members /></AdminRoute>} />
      <Route path="/scanner" element={<AdminRoute><Scanner /></AdminRoute>} />
      <Route path="/billing" element={<AdminRoute><Billing /></AdminRoute>} />
      <Route path="/seats" element={<AdminRoute><Seats /></AdminRoute>} />
      <Route path="/analytics" element={<AdminRoute><Analytics /></AdminRoute>} />
      <Route path="/more" element={<AdminRoute><More /></AdminRoute>} />
      <Route path="/settings" element={<AdminRoute><Settings /></AdminRoute>} />
      <Route path="/attendance-history" element={<AdminRoute><AttendanceHistory /></AdminRoute>} />
      <Route path="/membership-requests" element={<AdminRoute><MembershipRequests /></AdminRoute>} />
      <Route path="/staff" element={<AdminRoute><StaffManagement /></AdminRoute>} />
      <Route path="/students" element={<AdminRoute><Students /></AdminRoute>} />
      <Route path="/admin/chat" element={<AdminRoute><AdminChat /></AdminRoute>} />
      <Route path="/admin/earn-apps" element={<AdminRoute><ManageEarnApps /></AdminRoute>} />
      <Route path="/admin/help" element={<AdminRoute><HelpSupport /></AdminRoute>} />
      <Route path="/admin/privacy" element={<AdminRoute><PrivacyTerms /></AdminRoute>} />
      <Route path="/master-admin" element={user ? <MasterAdmin /> : <Navigate to="/auth" replace />} />

      {/* Student */}
      <Route path="/student/home" element={<StudentRoute><StudentHome /></StudentRoute>} />
      <Route path="/student/search" element={<StudentRoute><StudentSearch /></StudentRoute>} />
      <Route path="/student/profile" element={<StudentRoute><StudentProfile /></StudentRoute>} />
      <Route path="/student/my-library" element={<StudentRoute><MyLibrary /></StudentRoute>} />
      <Route path="/student/scanner" element={<StudentRoute><StudentScanner /></StudentRoute>} />
      <Route path="/student/more" element={<StudentRoute><StudentMore /></StudentRoute>} />
      <Route path="/student/library/:id" element={<StudentRoute><LibraryDetail /></StudentRoute>} />
      <Route path="/student/listings" element={<StudentRoute><StudentListings /></StudentRoute>} />
      <Route path="/student/create-listing" element={<StudentRoute><CreateListing /></StudentRoute>} />
      <Route path="/student/chat" element={<StudentRoute><StudentChat /></StudentRoute>} />
      <Route path="/student/help" element={<StudentRoute><HelpSupport /></StudentRoute>} />
      <Route path="/student/privacy" element={<StudentRoute><PrivacyTerms /></StudentRoute>} />
      <Route path="/student/earn" element={<StudentRoute><EarnMoney /></StudentRoute>} />
      <Route path="/student/notes" element={<StudentRoute><StudentNotes /></StudentRoute>} />
      <Route path="/student/leaderboard" element={<StudentRoute><Leaderboard /></StudentRoute>} />
      <Route path="/student/invite" element={<StudentRoute><InviteFriends /></StudentRoute>} />
      <Route path="/student/about" element={<StudentRoute><AboutNavadhyay /></StudentRoute>} />
      <Route path="/student/study-tracker" element={<StudentRoute><StudyTracker /></StudentRoute>} />
      <Route path="/student/chat-hub" element={<StudentRoute><StudentChatHub /></StudentRoute>} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ThemeProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
