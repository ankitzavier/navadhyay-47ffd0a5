

# Image Optimization + Earn Money Platform + Admin Management

## Overview
Three changes: (1) reusable lazy-loading image component with blur placeholders, (2) full Earn Money platform for students with app listings and category tabs, (3) admin page to manage earning apps.

---

## 1. LazyImage Component
**New file:** `src/components/LazyImage.tsx`
- Uses native `loading="lazy"`, blur gradient placeholder, fade-in on load
- Replace `<img>` tags in search/listing pages

## 2. Earn Money Page Rewrite (`src/pages/student/EarnMoney.tsx`)
- Tabs: **All** | **Browser** | **APK** | **18+**
- 18+ tab triggers warning dialog before showing content
- Each app card: logo (left), name + description + tags (right, 3 lines)
- Fetches from new `earn_apps` table
- Referral section at bottom

## 3. Admin Earn Apps Management
**New file:** `src/pages/admin/ManageEarnApps.tsx`
- CRUD: add/edit/delete apps with fields — name, logo URL, Play Store link, description, category (browser/apk/18+), tags
- Table view with edit/delete actions
- Add to admin sidebar with Coins icon

## 4. Database Migration
```sql
CREATE TABLE public.earn_apps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  logo_url text,
  description text,
  play_store_link text,
  category text NOT NULL DEFAULT 'browser',
  tags text[] DEFAULT '{}',
  meta_info text,
  is_active boolean DEFAULT true,
  created_by uuid NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
-- RLS: authenticated can view active, admins can manage all
```

## 5. Route & Nav Changes
- `App.tsx`: Add `/admin/earn-apps` route
- `AdminSidebar.tsx`: Add "Earn Apps" nav item

## Files
| Action | File |
|--------|------|
| Create | `src/components/LazyImage.tsx` |
| Create | `src/pages/admin/ManageEarnApps.tsx` |
| Modify | `src/pages/student/EarnMoney.tsx` |
| Modify | `src/pages/student/StudentSearch.tsx` |
| Modify | `src/components/AdminSidebar.tsx` |
| Modify | `src/App.tsx` |

