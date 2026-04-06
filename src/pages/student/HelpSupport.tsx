import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import StudentBottomNav from '@/components/StudentBottomNav';
import { ArrowLeft, HelpCircle } from 'lucide-react';

const faqs = [
  { q: 'How do I join a library?', a: 'Search for a library in the Discover tab, open its details, and tap "Request Membership". The library admin will approve your request.' },
  { q: 'How does attendance work?', a: 'Once your membership is approved, go to the Scanner page and scan the library QR code to check in. Scan again to check out.' },
  { q: 'How do I sell notes or books?', a: 'Go to Home → Sell & Earn section, pick "Notes & Books", fill in the details and create your listing. Other students can find it in the Discover tab.' },
  { q: 'How do I contact the library admin?', a: 'Open the Chat section from the More menu. You can send messages directly to your library admin.' },
  { q: 'My membership request is pending for a long time?', a: 'Library admins review requests manually. You can try messaging them through the Chat feature or contact them via the phone number on the library detail page.' },
  { q: 'How do I edit my profile?', a: 'Go to Profile from the bottom navigation, then tap "Edit Profile" to update your name, class, course, and college details.' },
  { q: 'I forgot my password', a: 'On the login page, use the "Forgot Password" option (if available) or contact support at help@studyspot.app.' },
];

const HelpSupport = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground">Help & Support</h1>
        </div>

        <div className="flex items-center gap-3 mb-6 p-4 rounded-2xl bg-accent/5 border border-accent/10">
          <HelpCircle className="w-8 h-8 text-accent" />
          <div>
            <p className="font-semibold text-foreground">Need help?</p>
            <p className="text-xs text-muted-foreground">Browse our frequently asked questions below</p>
          </div>
        </div>

        <Accordion type="single" collapsible className="space-y-2">
          {faqs.map((faq, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="border rounded-xl px-4 bg-card">
              <AccordionTrigger className="text-sm font-medium text-foreground hover:no-underline">{faq.q}</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">{faq.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <div className="mt-8 text-center">
          <p className="text-xs text-muted-foreground">Still need help?</p>
          <p className="text-xs text-accent font-medium mt-1">help@studyspot.app</p>
        </div>
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default HelpSupport;
