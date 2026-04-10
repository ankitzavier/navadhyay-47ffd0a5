

# Comprehensive Improvements Plan

## Overview
Multiple improvements across Master Admin panel, Student onboarding, Scanner, Profile, Earn section, Admin dashboard, and general fixes.

---

## 1. Master Admin Panel Enhancements (`src/pages/admin/MasterAdmin.tsx`)

**Logout + Back buttons**: Add a proper `LogOut` button and working `Back` button in the header.

**Earn Apps inline CRUD**: Replace the "Manage Apps" link with full inline CRUD directly in the Master Admin panel:
- Add `+` button to create new apps inline
- Each app card gets Edit, Delete, and Live toggle (is_active on/off) buttons
- Live toggle updates `is_active` in real-time; students only see active apps
- Add/Edit dialog with fields: name, description, logo_url, play_store_link, category (browser/apk/18+), tags

**Delete user accounts**: Add delete button on student cards (removes profile + role).

**Manage reviews**: Show and delete earn app reviews from the panel.

**RLS migration needed**: Add DELETE policy on `profiles` and `user_roles` for master admin, and master admin CRUD policies on `earn_apps`.

---

## 2. Improved Student Onboarding (`src/pages/student/StudentHome.tsx`)

Replace the simple dialog with a **multi-step professional onboarding flow** (3 steps):
- **Step 1 - Personal Info**: Display name
- **Step 2 - Education**: Class/category, course, college name
- **Step 3 - Address**: City, pin code, mohalla/locality

Include proper progress bar and back/next navigation. On completion, triggers the success dialog.

Also ensure the onboarding shows for both Student and Admin roles when first logging in. Add a "by mistake" role correction option: if someone picks Student but meant Admin (or vice versa), show a small link "Wrong account type? Switch to Admin/Student" during onboarding.

---

## 3. Student Profile Improvements (`src/pages/student/StudentProfile.tsx`)

- **Remove ID Card section** entirely (button + dialog)
- **Show all onboarding details** (name, class, course, college, city, pin code, locality) with edit capability
- **Hide email** for privacy — replace with a "Privacy" note
- **Add a motivational section**: "Navadhyay helps students grow — find ebooks, connect locally, and discover opportunities"

---

## 4. Earn Money Section on Student Home (`src/pages/student/StudentHome.tsx`)

Replace the "Coming Soon" locked section with a real **Earning section**:
- Heading: "💰 Earning"
- Show 3-4 earn app cards (fetched from `earn_apps` where `is_active = true`)
- "View All" button navigates to `/student/earn`
- Each card shows app icon, name, short description
- Category filters shown as small tabs: Browser, APK, 18+
- **18+ warning**: Small text "⚠️ 18+ apps — play at your own risk" below the 18+ category

---

## 5. Admin Scanner Entry/Exit Toggle (`src/pages/Scanner.tsx`)

Replace the two separate Entry/Exit buttons with a **single toggle switch**:
- Default: Entry mode (first scan = entry)
- After successful entry scan, auto-switch to Exit mode
- Visual toggle with Entry/Exit labels
- Cleaner UX for admin

---

## 6. Admin Dashboard PC Improvements (`src/pages/Dashboard.tsx`)

- Better desktop layout with wider cards
- Improved spacing and typography for PC view
- Stats cards in a 4-column grid on desktop

---

## 7. Help & Support + Privacy for Admin

Add routes for admin Help & Support and Privacy pages, or make existing student pages accessible to admins too. Add links in admin sidebar/settings.

---

## 8. Referral Link Fix

Ensure the referral link format works: `https://navadhyay.lovable.app/auth?ref=CODE` — add logic in Auth page to read the `ref` query param and store it so after signup, the referred_by field gets set.

---

## Database Migration

```sql
-- Allow master admin to delete profiles
CREATE POLICY "Master admin can delete profiles"
ON public.profiles FOR DELETE TO authenticated
USING (public.is_master_admin());

-- Allow master admin to delete user roles
CREATE POLICY "Master admin can delete user roles"
ON public.user_roles FOR DELETE TO authenticated
USING (public.is_master_admin());

-- Allow master admin full access to earn_apps
CREATE POLICY "Master admin can manage earn apps"
ON public.earn_apps FOR ALL TO authenticated
USING (public.is_master_admin())
WITH CHECK (public.is_master_admin());

-- Allow master admin to delete reviews
CREATE POLICY "Master admin can delete reviews"
ON public.earn_app_reviews FOR DELETE TO authenticated
USING (public.is_master_admin());
```

## Files

| Action | File |
|--------|------|
| Migration | Master admin DELETE policies on profiles, user_roles, earn_apps, earn_app_reviews |
| Rewrite | `src/pages/admin/MasterAdmin.tsx` — full CRUD, logout, delete users, manage reviews |
| Modify | `src/pages/student/StudentHome.tsx` — multi-step onboarding + real earn section |
| Modify | `src/pages/student/StudentProfile.tsx` — remove ID card, hide email, show all details |
| Modify | `src/pages/Scanner.tsx` — entry/exit toggle switch |
| Modify | `src/pages/Dashboard.tsx` — improve PC layout |
| Modify | `src/pages/Auth.tsx` — handle referral code from URL |
| Modify | `src/App.tsx` — add admin help/privacy routes |

