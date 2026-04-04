

# Comprehensive Upgrade: Landing Page, Auth, Student Scanner, Push Notifications

## Overview
This plan covers 5 areas: (1) Landing page with AI-generated images and animated counters, (2) Auth page UI redesign, (3) Student self-scanner for entry/exit, (4) Student UI improvements, (5) Push notification system for membership approvals and billing reminders.

---

## 1. Landing Page Overhaul with AI Images

**Changes to `src/pages/Landing.tsx`**:

- **AI-Generated Hero Images**: Use an edge function calling Lovable AI (gemini-2.5-flash-image) to generate hero illustrations at build time. Store generated images in the `library-images` storage bucket. Display as hero background with gradient overlay.
- **Animated Counters**: Replace static stats with `useInView` + `useEffect` counter animation that counts up from 0 to target number when scrolled into view.
- **Expanded Problem/Solution Sections**:
  - Student problems: "Can't find good study spaces", "No idea about nearby hostels/PGs", "Manual registration hassle"
  - Library admin problems: "Paper registers", "No attendance tracking", "Manual billing errors"
  - Each problem paired with SmartLib solution, with AI-generated illustration per section
- **How It Works**: 3-step visual flow (Sign Up → Set Up → Grow)
- **Hostel/PG Section**: Dedicated section explaining student discovery for hostels and PGs
- **Footer**: Product, Support, Contact links
- **All copy rewritten** for clarity and conversion

---

## 2. Auth Page Redesign

**Changes to `src/pages/Auth.tsx`**:

```text
┌─────────────────────────┐
│      SmartLib Logo       │
│                         │
│  [🎓 Student] [🏢 Admin] │  ← role toggle
│  "Library Owner & Manager"│  ← subtitle under Admin
│  "Hostel & PG Manager"   │  ← additional admin context
│                         │
│  [🔵 Continue with Google]│  ← RIGHT AFTER role toggle
│                         │
│  ─── or use email ───    │
│                         │
│  [Log In] [Sign Up]     │
│  Name (signup only)     │
│  City (student signup)  │
│  Email                  │
│  Password               │
│  [Submit]               │
└─────────────────────────┘
```

- Google button moves to RIGHT BELOW the role toggle (most prominent)
- Both student and admin can use Google OR email
- Admin label shows "Admin" with subtitle "Library Owner, Hostel & PG Manager"
- Email signup requires email verification before login (already configured)
- After Google OAuth or email verification, redirect to appropriate dashboard based on role

---

## 3. Student Self-Scanner for Entry/Exit

**New page: `src/pages/student/StudentScanner.tsx`**

The student's Scanner tab shows their QR code from their approved membership. When a student opens this page:
- If they have an approved membership, show their QR code prominently with "Show this to the admin" instruction
- Add a "Self Check-in" button that the student taps when at the library — this creates an attendance log entry automatically
- When student taps "Check-out", it records exit time and duration
- This works alongside the admin scanner (admin can still scan student codes)

**Route**: `/student/scanner` (already in StudentBottomNav)

**Logic**:
- Query `student_memberships` for approved memberships
- On "Check-in": Insert into `attendance_logs` using the membership's library_id and a member lookup by unique_code
- On "Check-out": Update the open attendance log with exit_time

**RLS consideration**: Need a new RLS policy on `attendance_logs` allowing students to insert/update their own attendance (via a member record linked to their unique_code). Will need a database migration to add student self-service policies.

---

## 4. Student UI Improvements

**`StudentHome.tsx`**:
- Sticky header: Name (left), search icon + profile avatar (right)
- "Your Library" section showing joined library with animation
- Click library card → shows unique QR code card with barcode
- Tips and featured libraries section

**`MyLibrary.tsx`**:
- Better animation on library cards
- Click on approved membership → expands to show full QR code, entry history, membership details
- Show recent attendance logs for the student

**`StudentMore.tsx`** — already looks good, keep as is

---

## 5. Push Notifications (In-App Toast System)

Since this is a web app without native push notification infrastructure, implement an **in-app notification system**:

**Database Migration**: Create `notifications` table:
- `id`, `user_id`, `title`, `message`, `type` (membership_approved, membership_rejected, billing_reminder), `read`, `created_at`

**Triggers**:
- When admin approves/rejects membership → insert notification for student
- Billing reminder: Edge function (cron job) checks upcoming subscription_end dates and creates reminder notifications

**UI**:
- Bell icon in student header and admin sidebar showing unread count
- Notification dropdown/page listing recent notifications
- Mark as read on click

**Edge Function**: `send-billing-reminders` — runs daily via pg_cron, checks members with subscription_end within 3 days, inserts notification records

---

## Database Migrations Required

1. **notifications table**:
   ```sql
   CREATE TABLE public.notifications (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     user_id uuid NOT NULL,
     title text NOT NULL,
     message text NOT NULL,
     type text NOT NULL DEFAULT 'info',
     read boolean NOT NULL DEFAULT false,
     created_at timestamptz NOT NULL DEFAULT now()
   );
   ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
   CREATE POLICY "Users can view own notifications" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
   CREATE POLICY "Users can update own notifications" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
   CREATE POLICY "Authenticated can insert notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (true);
   ```

2. **Student self-attendance RLS**: Add INSERT and UPDATE policies on `attendance_logs` for students who have approved memberships at that library.

3. **Enable realtime** on `notifications` table for live bell icon updates.

---

## Files Summary

### New Files
- `src/pages/student/StudentScanner.tsx` — student self check-in/out with QR display
- `src/components/NotificationBell.tsx` — bell icon with unread count dropdown
- `supabase/functions/send-billing-reminders/index.ts` — daily cron for billing reminders

### Modified Files
- `src/pages/Landing.tsx` — complete rewrite with AI images, animated counters, problem/solution sections, hostel/PG section, footer
- `src/pages/Auth.tsx` — Google button after role toggle, admin subtitle, better layout
- `src/pages/student/StudentHome.tsx` — sticky header, your library section, profile avatar
- `src/pages/student/MyLibrary.tsx` — expandable cards, attendance history
- `src/App.tsx` — add `/student/scanner` route
- `src/components/AdminSidebar.tsx` — add notification bell
- `src/components/StudentBottomNav.tsx` — scanner already exists, no change needed
- `src/pages/MembershipRequests.tsx` — on approve/reject, insert notification for student

### Edge Function
- `send-billing-reminders`: Cron job checking subscription end dates, inserting notification records

