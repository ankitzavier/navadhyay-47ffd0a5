# Student UX: Image Optimization + Earn Money Platform + Master Admin

## 1. Lazy Loading Image Component
Create a reusable `LazyImage` component with:
- Native `loading="lazy"` attribute
- Blur placeholder (low-res gradient background) that fades out when image loads
- `onLoad` callback to transition from blur to sharp
- Used across listings, search results, and cards

**New file:** `src/components/LazyImage.tsx`
**Modified:** `StudentSearch.tsx`, `StudentListings.tsx`, `CreateListing.tsx` — replace `<img>` with `<LazyImage>`

---

## 2. Earn Money Platform (Student Side)
Replace the "Coming Soon" page with a real app listing platform:

**UI Layout:**
- Header with tabs: **All** | **Browser** | **APK** | **18+**
- 18+ tab shows a warning dialog: "This is only for 18+. Too risky, play at your own risk"
- Each app card: App icon/logo (left), App name + description (3 lines, right), referral tag
- "Install" or "Open" button per app
- Referral earning section at bottom

**Data source:** New `earn_apps` table managed by master admin

---

## 3. Master Admin: Earn Apps Management
Add a new admin page to manage earning apps:

**New page:** `src/pages/admin/ManageEarnApps.tsx`
- CRUD interface: Add/Edit/Delete earn apps
- Fields: App name, Logo URL, Play Store link, Description, Category tag (browser/apk/18+), Meta info
- View All toggle at top
- Only accessible by master admin (hardcoded check: specific user email or a `master_admin` role)

**Admin sidebar:** Add "Earn Apps" nav item with a `Coins` icon

---

## 4. Database Migration
```sql
CREATE TABLE public.earn_apps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  logo_url text,
  description text,
  play_store_link text,
  category text NOT NULL DEFAULT 'browser', -- 'browser', 'apk', '18+'
  tags text[] DEFAULT '{}',
  meta_info text,
  is_active boolean DEFAULT true,
  created_by uuid NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.earn_apps ENABLE ROW LEVEL SECURITY;

-- Everyone authenticated can view active apps
CREATE POLICY "Anyone can view active earn apps" ON public.earn_apps
  FOR SELECT TO authenticated USING (is_active = true);

-- Only master admin can manage (using has_role check for admin)
CREATE POLICY "Admins can manage earn apps" ON public.earn_apps
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'))
  WITH CHECK (has_role(auth.uid(), 'admin'));
```

---

## 5. Route Changes (App.tsx)
- Add `/admin/earn-apps` route → `ManageEarnApps` (AdminRoute)

## Files to Create
- `src/components/LazyImage.tsx`
- `src/pages/admin/ManageEarnApps.tsx`

## Files to Modify
- `src/pages/student/EarnMoney.tsx` (full rewrite — app listing UI with tabs)
- `src/pages/student/StudentSearch.tsx` (use LazyImage)
- `src/components/AdminSidebar.tsx` (add Earn Apps nav)
- `src/App.tsx` (add admin earn-apps route)

## Security Note
Master admin access is controlled via the existing `admin` role in `user_roles` table. All admins can manage earn apps. No hardcoded credentials are stored in code.