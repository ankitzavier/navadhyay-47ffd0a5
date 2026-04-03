

# Major Platform Upgrade: Desktop Layout, Student Membership, Hostel/PG, UI Polish

This is a large-scale upgrade covering 8 areas. I'll break it down clearly.

---

## 1. Desktop-Responsive Admin Layout with Sidebar Navigation

**Current**: All admin pages use `max-w-lg` with bottom nav only.

**Change**: On screens >= 768px, show a left sidebar (like YouTube/Reddit/LinkedIn) with nav links. Hide bottom nav on desktop. On mobile, bottom nav auto-hides on scroll down, shows on scroll up.

- Create `src/components/AdminLayout.tsx` using SidebarProvider + Sidebar from shadcn
- Sidebar shows: Dashboard, Members, Scanner, Seats, Billing, Analytics, Attendance History, Settings
- Active route highlighted with NavLink
- All admin pages wrapped in AdminLayout instead of standalone BottomNav
- Mobile: custom scroll-direction hook to show/hide bottom nav
- Desktop: pages use wider `max-w-5xl` containers with multi-column layouts where appropriate

---

## 2. Hostel & PG Database Tables

**Migration**: Create `hostels` and `pgs` tables with fields like name, address, rent, amenities, images, contact, city. Add RLS allowing authenticated users to read, and owners to manage their own listings.

- Update `StudentSearch.tsx` to query hostels/pgs tables based on `type` param
- Remove "coming soon" placeholder for hostel/PG searches

---

## 3. Student Membership Feature

**Migration**: Create `student_memberships` table (student_user_id, library_id, status, unique_code, subscription_type, start_date, end_date).

- Each student gets a unique code upon registering for a library membership
- Student can browse library details and tap "Register for Membership"
- Library admin sees pending membership requests and can approve/reject
- After approval, student can use their unique code for entry/exit scanning

---

## 4. Auth Page Improvements

- Add email + password signup/login as alternative to Google OAuth
- Student signup form collects: name, email, password, city
- Admin signup stays as Google-only (or also email)
- Role toggle remains (Student / Library Admin)

---

## 5. Landing Page Clarity

Rewrite landing copy to clearly communicate:
- **Students**: Find libraries, PGs, hostels near you
- **Library admins**: Grow and manage your library easily
- Add stats/social proof section, clearer problem-solution messaging
- Better CTA differentiation between student and admin paths

---

## 6. Billing Page Professional Upgrade

- Add tabs: All, Pending, Paid, Overdue
- Add summary cards: Total Pending, Total Paid, Upcoming Payments
- Better card design with dates, member info, payment method
- Add "Upcoming Renewals" section for monthly subscriptions

---

## 7. Seats Real-Time Enhancement

- Click a seat to see who's sitting (name, phone, entry time)
- "+" button to manually assign a member to a seat (name + phone input)
- Real-time updates using Supabase realtime subscription on seats table
- Enable realtime for seats table via migration

---

## 8. Student UI & Profile Improvements

- **Student Profile**: Show membership details, unique code with QR, library name, subscription status, all in a polished card layout
- **Student Search**: Real-time search with debounce, better card UI with library images
- **Animations**: Add `framer-motion` for page transitions and card entrance animations
- Better visual hierarchy, micro-interactions on buttons and cards

---

## Technical Summary

### Database Migrations
1. `hostels` table (name, address, city, rent, amenities, images, contact_phone, owner_id)
2. `pgs` table (same structure as hostels)
3. `student_memberships` table (student_user_id, library_id, unique_code, status, subscription_type, start_date, end_date)
4. Enable realtime on `seats` table
5. RLS policies for all new tables

### New Files
- `src/components/AdminLayout.tsx` — sidebar + responsive wrapper
- `src/components/AdminSidebar.tsx` — sidebar nav items
- `src/hooks/useScrollDirection.ts` — scroll hide/show for mobile bottom nav
- `src/pages/student/LibraryDetail.tsx` — library detail + membership registration

### Modified Files
- All admin pages: wrap with AdminLayout, remove BottomNav import, widen containers
- `src/pages/Auth.tsx` — add email/password option, student signup fields
- `src/pages/Landing.tsx` — rewrite copy, add sections
- `src/pages/Billing.tsx` — add summary cards, upcoming payments, better tabs
- `src/pages/Seats.tsx` — click-to-view, add seat, realtime subscription
- `src/pages/student/StudentSearch.tsx` — query hostels/pgs, real-time search
- `src/pages/student/StudentProfile.tsx` — membership details, QR code display
- `src/components/BottomNav.tsx` — scroll-aware show/hide
- `src/components/StudentBottomNav.tsx` — scroll-aware show/hide
- `src/App.tsx` — add new routes (library detail)
- `src/contexts/AuthContext.tsx` — support email auth

### Dependencies
- `framer-motion` for animations

