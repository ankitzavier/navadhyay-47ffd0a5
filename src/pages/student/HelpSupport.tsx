import { useLocation, useNavigate } from '@/lib/router-compat';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import StudentBottomNav from '@/components/StudentBottomNav';
import { ArrowLeft, HelpCircle, Mail, MessageSquare } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const FAQS = [
  { q: 'How do I join a library?', a: 'Open the library from Discover, tap "Register for Membership", fill in your details and pick a shift. The admin will approve your request.' },
  { q: 'What is a Master QR code?', a: 'A Master QR is shown by the library at the entrance. Scan it from your Scanner tab to mark entry. Scan again when you leave to mark exit.' },
  { q: 'How do shifts work?', a: 'Each library can offer multiple shifts (e.g., Morning, Evening). Choose your preferred shift when requesting membership; the admin can change it later.' },
  { q: 'How do I track my study hours?', a: 'Use the Study Tracker in More → Study Tools. Log your daily hours, set a weekly goal, and see your progress on charts.' },
  { q: 'Can I earn money on Navadhyay?', a: 'Yes! Visit the Earn section to see verified earning apps and tasks. Some include a referral bonus through us.' },
  { q: 'How do I message the library admin?', a: 'Open My Hub → Messages, tap your library, and start chatting. Admins also send broadcasts that appear here.' },
  { q: 'Is my personal info private?', a: 'Yes. Your phone number and full address are never shown publicly. All listing inquiries go through internal chat.' },
  { q: 'How do I create a listing?', a: 'Tap "Sell & Earn" on the home page, then "Create Listing". Note: Hostel, PG, and Coaching listings can only be added by verified admins.' },
  { q: 'Why is my account blocked?', a: 'Your account may have been blocked by the platform admin for policy violations. Contact support via the Feedback page.' },
  { q: "I can't find my library", a: 'Search by your area pin code or library name in Discover. If still missing, ask the admin to create their library on Navadhyay.' },
  { q: 'How do I edit my profile?', a: 'Go to Profile from the bottom navigation, then tap "Edit Profile" to update your name, class, course, and college details.' },
  { q: 'I forgot my password', a: 'On the login page, use the "Forgot Password" option, or send us a message via Feedback and we will help you out.' },
];

const HelpSupport = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { role } = useAuth();
  const isAdminContext = role === 'admin' || location.pathname.startsWith('/admin');
  const feedbackRoute = isAdminContext ? '/admin/feedback' : '/student/feedback';

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground">Help & FAQ</h1>
        </div>

        <Card className="border-0 shadow-xs mb-4">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
              <HelpCircle className="w-5 h-5 text-accent" />
            </div>
            <div>
              <p className="font-semibold text-foreground">Common Questions</p>
              <p className="text-xs text-muted-foreground">Quick answers to help you get started</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xs mb-4">
          <CardContent className="p-2">
            <Accordion type="single" collapsible defaultValue="item-0" className="w-full">
              {FAQS.map((f, i) => (
                <AccordionItem key={i} value={`item-${i}`} className="border-b last:border-b-0">
                  <AccordionTrigger className="text-sm font-medium text-left py-3 px-3 hover:no-underline">
                    {f.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground px-3 pb-3">
                    {f.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>

        {/* Contact / Feedback */}
        <Card className="border-0 shadow-xs mb-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate(feedbackRoute)}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-accent" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">Send us feedback</p>
              <p className="text-xs text-muted-foreground">Bug, idea, or just a hi 👋</p>
            </div>
          </CardContent>
        </Card>

        <a href="mailto:help@studyspot.app" className="block">
          <Card className="border-0 shadow-xs mb-4 cursor-pointer hover:shadow-md transition-shadow">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <Mail className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">Email support</p>
                <p className="text-xs text-muted-foreground">help@studyspot.app</p>
              </div>
            </CardContent>
          </Card>
        </a>

        <p className="text-center text-xs text-muted-foreground mt-4">Made with ❤️ for students</p>
      </div>
      {!isAdminContext && <StudentBottomNav />}
    </div>
  );
};

export default HelpSupport;
