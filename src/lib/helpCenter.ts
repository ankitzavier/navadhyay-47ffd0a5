import type { FaqItem } from '@/components/landing/LandingFaq';

export interface HelpArticle { title: string; steps: string[] }
export interface HelpCategory { slug: string; title: string; audience: 'student' | 'owner' | 'all'; summary: string; articles: HelpArticle[]; faqs: FaqItem[] }

export const helpCategories: HelpCategory[] = [
  { slug: 'getting-started', title: 'Getting started', audience: 'all', summary: 'Account, role aur pehla login',
    articles: [
      { title: 'Account kaise banayein', steps: ['navadhyay.lovable.app kholo (owners ke liye /admin).', '"Get started" ya "Register" dabao.', 'Google se ya naam, email, password daal kar Sign up karo.', 'Onboarding mein city, area aur pin code bharo — isi se aas-paas ki listings dikhti hain.', 'Home par pahunch gaye! Search box se library, PG ya books dhoondo.'] },
      { title: 'App ko phone par install karna', steps: ['Chrome/Safari mein site kholo.', 'Menu (⋮ ya Share) dabao.', '"Add to Home screen" chuno — app icon ban jaayega.'] },
      { title: 'Password reset karna', steps: ['Login page par "Forgot password?" dabao.', 'Wahi email daalo jisse account banaya tha.', 'Inbox (aur Spam folder) mein Navadhyay ka email kholo.', 'Link dabao — naya page khulega.', 'Naya password do baar likho aur Save karo.', 'Naye password se login karo. Google se banaya account ho to "Continue with Google" hi use karo.'] },
      { title: 'QR scan se library entry', steps: ['Library membership approve hone ka wait karo (notification aayega).', 'Neeche menu se Scanner kholo.', 'Pehli baar camera permission "Allow" karo.', 'Library ke gate par lage Master QR ko frame mein rakho.', '"Entry marked" dikhega. Bahar jaate waqt dobara scan karo — Exit mark ho jaayega.', 'Scan na ho to roshni badhao, camera lens saaf karo, ya page refresh karo.'] },
      { title: 'Listing inquiry ka status dekhna', steps: ['Library/PG page par "Contact via chat" ya membership request bhejo.', 'Upar Chat icon dabao → Requests tab kholo.', 'Status dikhega: Pending (owner ne abhi dekha nahi), Approved ya Rejected.', 'Owner reply kare to notification bell par alert aata hai.', '2-3 din tak reply na aaye to dusri listing try karo ya Help se message karo.'] },
    ],
    faqs: [
      { q: 'Kya Navadhyay free hai?', a: 'Students ke liye search, chat aur listing free hai. Owners ke liye basic listing free hai.' },
      { q: 'Galat role chun liya, kya karun?', a: 'Help page se feedback bhejo, team aapka role theek kar degi.' },
    ] },
  { slug: 'students', title: 'Student guide', audience: 'student', summary: 'Library, room, books aur QR entry',
    articles: [
      { title: 'Nearest library join karna', steps: ['Explore kholo aur Places tab chuno.', 'Library kholo, request bhejo.', 'Owner approve kare to member code milega.'] },
      { title: 'PG / hostel room dhoondhna', steps: ['Explore mein search karo "PG" ya apna area.', 'Map se nearest room dekho.', '"Contact via chat" se owner se baat karo.'] },
      { title: 'Books bechna ya khareedna', steps: ['Home par Sell dabao.', 'Photo, price aur condition daalo.', 'Khareedne wale chat se contact karenge.'] },
      { title: 'QR se entry', steps: ['Scanner tab kholo.', 'Library ka Master QR scan karo.', 'Bahar jaate waqt dobara scan karo.'] },
    ],
    faqs: [
      { q: 'Mera phone number dikhega?', a: 'Nahi. Saari baat app ki private chat mein hoti hai.' },
      { q: 'Camera QR scan nahi kar raha', a: 'Phone settings mein browser/app ko camera permission do, phir page refresh karo.' },
    ] },
  { slug: 'owners', title: 'Business owner guide', audience: 'owner', summary: 'Listing, seats, billing aur staff',
    articles: [
      { title: 'Listing add karna', steps: ['More → My Listings kholo.', 'Add listing dabao.', 'Photos, price, facilities bharo aur save karo.'] },
      { title: 'Membership request approve karna', steps: ['More → Student Inquiries kholo.', 'Request dekho, seat/shift chuno.', 'Approve dabao.'] },
      { title: 'Fees reminder', steps: ['Billing kholo.', 'Pending dues dekho.', 'Expiry se 3 din pehle reminder khud jaata hai.'] },
    ],
    faqs: [
      { q: 'Listing dikh kyun nahi rahi?', a: 'Check karo listing "Active" hai. Paused listings students ko nahi dikhti.' },
      { q: 'Staff ko access kaise dun?', a: 'More → Staff Management mein invite link bhejo.' },
    ] },
  { slug: 'troubleshooting', title: 'Basic problems', audience: 'all', summary: 'App slow, login error, page blank',
    articles: [
      { title: 'Page blank ya load nahi ho raha', steps: ['Internet check karo.', 'Page refresh karo.', 'App band karke dobara kholo.'] },
      { title: 'Login nahi ho raha', steps: ['Email/password dobara check karo.', 'Google se try karo.', 'Phir bhi na ho to feedback bhejo.'] },
      { title: 'Message nahi ja raha', steps: ['Internet check karo.', 'Chat band karke dobara kholo — messages khud sync hote hain.'] },
    ],
    faqs: [
      { q: 'Account blocked dikh raha hai', a: 'Policy violation par block ho sakta hai. Feedback se team ko likho.' },
      { q: 'Notification nahi aa rahe', a: 'Phone settings mein notifications allow karo.' },
    ] },
];

export interface UpcomingFeature { slug: string; title: string; tagline: string; points: string[]; status: string }
export const upcomingFeatures: UpcomingFeature[] = [
  { slug: 'promotion', title: 'Promotion Management', status: 'Coming soon', tagline: 'Apni listing ko area ke top par dikhao aur offers chalao.', points: ['Featured listing slot nearby search mein', 'Discount coupons aur festival offers', 'Views aur enquiries ka report'] },
  { slug: 'smart-attendance', title: 'Smart Attendance', status: 'Early access', tagline: 'Late entry alerts, monthly reports aur parents ko auto update.', points: ['Late / absent auto alert', 'Monthly attendance PDF', 'Parents ko weekly summary'] },
  { slug: 'marketing', title: 'Marketing Blast', status: 'Coming soon', tagline: 'Purane aur naye students ko ek click mein message bhejo.', points: ['Ek saath sabko announcement', 'Admission season templates', 'Kitne logon ne padha — report'] },
];
