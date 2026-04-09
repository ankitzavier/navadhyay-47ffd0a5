

# Landing Page Footer + Master Admin + Earn App Reviews

## Overview
Three changes: (1) enhanced footer with social media icons, (2) master admin login icon on landing page with full management capabilities, (3) user reviews on earn apps.

---

## 1. Enhanced Landing Page Footer (`src/pages/Landing.tsx`)
- Add social media icons row (Instagram, Twitter/X, YouTube, LinkedIn) using Lucide icons
- Add "Download App" or "Connect" section
- Keep existing structure but add social links row above copyright

## 2. Master Admin Section on Landing Page (`src/pages/Landing.tsx`)
- Add a small, subtle admin icon (Shield/Lock) at the very bottom of the page (after footer copyright) that links to `/auth?role=admin&master=true`
- Clicking opens the normal auth page — master admin uses hardcoded credentials checked in code

## 3. Master Admin Dashboard (`src/pages/admin/MasterAdmin.tsx`)
- New page at `/master-admin`
- Protected route: only accessible when logged in with the master email (`ankitzavier@gmail.com`)
- **Top toggle switch**: Student view / Admin view
- **Student view**: Lists all students from `profiles` table with search
- **Admin view**: Lists all library admins from `user_roles` + `profiles`
- **Earn Apps section**: Same CRUD as `ManageEarnApps` but embedded or linked
- Auth check: `useAuth()` → verify `user.email === 'ankitzavier@gmail.com'`

## 4. Earn App Reviews (`src/pages/student/EarnMoney.tsx`)
- Add a `reviews` display per app (star rating + comment)
- Students can submit a review (rating 1-5 + text) for any earn app
- New table `earn_app_reviews` with columns: id, app_id (uuid), user_id (uuid), rating (int), text, created_at

## Database Migration
```sql
CREATE TABLE public.earn_app_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  app_id uuid NOT NULL REFERENCES earn_apps(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  rating integer NOT NULL DEFAULT 5,
  review_text text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.earn_app_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view reviews"
  ON public.earn_app_reviews FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert own reviews"
  ON public.earn_app_reviews FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own reviews"
  ON public.earn_app_reviews FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own reviews"
  ON public.earn_app_reviews FOR DELETE TO authenticated USING (auth.uid() = user_id);
```

## Files
| Action | File |
|--------|------|
| Create | `src/pages/admin/MasterAdmin.tsx` |
| Modify | `src/pages/Landing.tsx` (footer + master admin icon) |
| Modify | `src/pages/student/EarnMoney.tsx` (add review UI per app) |
| Modify | `src/App.tsx` (add `/master-admin` route) |
| Migration | `earn_app_reviews` table |

## Security Note
Master admin access is gated by checking `user.email` server-side via the auth context. No role escalation — just an email check for the specific master account.

