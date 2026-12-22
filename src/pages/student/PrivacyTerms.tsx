import { useLocation, useNavigate } from '@/lib/router-compat';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import StudentBottomNav from '@/components/StudentBottomNav';
import { ArrowLeft, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const PrivacyTerms = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { role, user } = useAuth();
  const isAdminContext = role === 'admin' || location.pathname.startsWith('/admin');
  const isGuest = !user || location.pathname === '/privacy';

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground">Privacy & Terms</h1>
        </div>

        <Card className="border-0 shadow-xs mb-4">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-accent" />
              <h2 className="font-semibold text-foreground">Privacy Policy</h2>
            </div>
            <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
              <p>We value your privacy and are committed to protecting your personal information. This policy explains how we collect, use, and safeguard your data.</p>
              <p><strong className="text-foreground">Information We Collect:</strong> We collect your name, email, class, course, college details, and usage data to provide our services.</p>
              <p><strong className="text-foreground">How We Use It:</strong> Your information is used to manage your library memberships, track attendance, enable communication with library admins, and improve our platform.</p>
              <p><strong className="text-foreground">Data Security:</strong> We use industry-standard encryption and security measures to protect your data. We never sell your personal information to third parties.</p>
              <p><strong className="text-foreground">Your Rights:</strong> You can request access to, correction of, or deletion of your personal data at any time by contacting us.</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xs">
          <CardContent className="p-5">
            <h2 className="font-semibold text-foreground mb-4">Terms of Service</h2>
            <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
              <p>By using our platform, you agree to these terms. Please read them carefully.</p>
              <p><strong className="text-foreground">Account:</strong> You are responsible for maintaining the security of your account. You must provide accurate information during registration.</p>
              <p><strong className="text-foreground">Usage:</strong> Our platform is for educational purposes — finding libraries, study spaces, and related services. Misuse of the platform may result in account suspension.</p>
              <p><strong className="text-foreground">Listings:</strong> Users are responsible for the accuracy of their listings. We reserve the right to remove any content that violates our guidelines.</p>
              <p><strong className="text-foreground">Liability:</strong> We are not responsible for interactions between users outside our platform. Use caution when meeting in person for room rentals or tuition services.</p>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-6">Last updated: April 2026</p>
      </div>
      {!isAdminContext && !isGuest && <StudentBottomNav />}
    </div>
  );
};

export default PrivacyTerms;
