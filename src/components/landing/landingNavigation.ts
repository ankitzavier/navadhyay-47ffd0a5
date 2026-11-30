import {
  BarChart3,
  BedDouble,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  CircleHelp,
  GraduationCap,
  IndianRupee,
  Library,
  ListChecks,
  MapPin,
  Newspaper,
  NotebookPen,
  QrCode,
  Search,
  ShoppingBag,
  Timer,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';

export type LandingAudience = 'student' | 'owner';

export type LandingNavItem = {
  label: string;
  description: string;
  to: string;
  icon: LucideIcon;
};

export type LandingNavGroup = {
  label: string;
  items: LandingNavItem[];
  direct?: boolean;
};

export const landingNavigation: Record<LandingAudience, LandingNavGroup[]> = {
  student: [
    {
      label: 'Product',
      items: [
        { label: 'Study Libraries', description: 'Seats, timings, Wi-Fi aur facilities compare karo.', to: '/student/explore?q=library', icon: Library },
        { label: 'Hostels & PGs', description: 'College ke paas verified student stays dhoondo.', to: '/student/explore?q=hostel', icon: BedDouble },
        { label: 'Coaching Centers', description: 'Nearby batches, subjects aur institutes explore karo.', to: '/student/explore?q=coaching', icon: GraduationCap },
      ],
    },
    {
      label: 'Solution',
      items: [
        { label: 'Find quiet study spaces', description: 'Apne routine ke hisaab se shaant jagah choose karo.', to: '/student/explore?q=library', icon: Search },
        { label: 'Find a budget stay', description: 'Rent, location aur amenities ek jagah dekho.', to: '/student/explore?q=pg', icon: MapPin },
        { label: 'Prepare with confidence', description: 'Local options shortlist karke privately connect karo.', to: '/student/explore?q=coaching', icon: TrendingUp },
      ],
    },
    {
      label: 'Marketplace & Tools',
      items: [
        { label: 'Buy & Sell Books', description: 'Students se affordable books lo ya apni books becho.', to: '/student/explore?type=books', icon: ShoppingBag },
        { label: 'Study Tracker', description: 'Daily study hours aur weekly progress track karo.', to: '/student/study-tracker', icon: BarChart3 },
        { label: 'Study Timer', description: 'Focused Pomodoro sessions se padhai consistent rakho.', to: '/student/study-timer', icon: Timer },
        { label: 'Notes & Study Material', description: 'Apne notes save, filter aur revise karo.', to: '/student/notes', icon: NotebookPen },
      ],
    },
    {
      label: 'Resources',
      items: [
        { label: 'Blog', description: 'Study, local discovery aur student-life guides.', to: '/blog', icon: Newspaper },
        { label: 'How to Use', description: 'Navadhyay shuru karne ka step-by-step tutorial.', to: '/help/getting-started', icon: ListChecks },
        { label: 'Help Center', description: 'Common issues ke clear answers aur fixes.', to: '/help/troubleshooting', icon: CircleHelp },
        { label: 'Student Guides', description: 'Search, chat, bookings aur account help.', to: '/help/students', icon: BookOpen },
      ],
    },
  ],
  owner: [
    {
      label: 'Product',
      items: [
        { label: 'Library Management', description: 'Live seats, shifts, members aur QR attendance.', to: '#solutions', icon: QrCode },
        { label: 'Hostel & PG Tools', description: 'Rooms, facilities, rent aur enquiries manage karo.', to: '#businesses', icon: BedDouble },
        { label: 'Coaching Management', description: 'Batches, student records aur daily operations.', to: '#businesses', icon: GraduationCap },
      ],
    },
    {
      label: 'Solution',
      items: [
        { label: 'Automate Daily Operations', description: 'Paper register ki jagah fast digital workflows.', to: '#solutions', icon: QrCode },
        { label: 'Fill Vacant Seats & Beds', description: 'Hyperlocal discovery se nearby students tak pahuncho.', to: '#businesses', icon: MapPin },
        { label: 'Track Fees & Collections', description: 'Due dates, renewals aur income clearly dekho.', to: '#solutions', icon: BarChart3 },
      ],
    },
    {
      label: 'Business',
      items: [
        { label: 'For Library Owners', description: 'Reading rooms ke liye listings aur management.', to: '#businesses', icon: Library },
        { label: 'For Hostel & PG Owners', description: 'Stay listings aur private student enquiries.', to: '#businesses', icon: Building2 },
        { label: 'For Coaching Centers', description: 'Institute discovery aur organised student records.', to: '#businesses', icon: Users },
        { label: 'Book an Owner Demo', description: 'Navadhyay team ke saath live product walkthrough.', to: '/admin/book-meeting', icon: Briefcase },
      ],
    },
    {
      label: 'Pricing',
      direct: true,
      items: [
        { label: 'Pricing', description: '₹99/month Owner Plan with a 3-month free trial.', to: '#pricing', icon: IndianRupee },
      ],
    },
    {
      label: 'Resources',
      items: [
        { label: 'Owner Guides & Tutorials', description: 'Listing aur workspace setup, step by step.', to: '/help/owners', icon: ListChecks },
        { label: 'Help Center', description: 'QR, billing, account aur listing troubleshooting.', to: '/help/troubleshooting', icon: CircleHelp },
        { label: 'Book a 1:1 Google Meet', description: '30-minute free call with the Navadhyay team.', to: '/admin/book-meeting', icon: CalendarDays },
        { label: 'Business Blog', description: 'Local growth aur student-discovery tips.', to: '/blog', icon: Newspaper },
      ],
    },
  ],
};
