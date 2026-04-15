

# Master Admin Redesign & Verified Badge Control

## What We're Building

1. **Master Admin page redesign** — Professional desktop layout with sidebar navigation and mobile bottom nav
2. **Verified badge control** — Only master admin can grant the verified star to libraries/hostels/PGs (not automatic)
3. **Listings management** — Search by unique code, block/delete bad listings
4. **Admin services tab** — View all admin-listed libraries with option to manage
5. **Mobile navigation** — Bottom nav with 4 tabs + "More" for master admin

---

## Changes

### 1. Database: Add `is_verified` column to `libraries` table
- Migration: `ALTER TABLE libraries ADD COLUMN is_verified boolean DEFAULT false;`
- Master admin toggles this flag; only verified libraries show the star badge in student search

### 2. Redesign Master Admin Page (`src/pages/admin/MasterAdmin.tsx`)
- **Desktop**: 2-column layout — left sidebar nav (Students, Admins, Listings, Apps, Reviews, More) + right content area
- **Mobile**: Keep current tab layout but add bottom nav with 4 main tabs + "More"
- **Tabs update**: Add "Listings" tab to manage all listings (search by `access_code`, block/delete)
- **Admins tab**: Add "Verify" toggle button next to each admin's library to grant/revoke verified star
- **Stats cards**: Add Libraries count and Listings count
- **Search**: Support searching by unique code (`access_code`) in listings tab

### 3. Verified Badge in Student Search (`src/pages/student/StudentSearch.tsx`)
- Change the star badge logic: only show if `library.is_verified === true` (fetched from DB)
- Remove the current automatic star that shows on all libraries

### 4. Listings Management Tab (inside MasterAdmin)
- Fetch all listings with user info
- Show `access_code` prominently for each listing
- Search by code, title, or city
- Actions: View details dialog, Delete listing
- Show listing owner info

### 5. Admin Libraries Management
- In "Admins" tab, show each admin's libraries
- Add a toggle to mark library as verified/unverified
- Master admin can also add coaching centers directly (insert into `libraries` with `business_type = 'coaching'`)

### 6. Mobile Bottom Nav for Master Admin
- Only shows when user is master admin on `/master-admin`
- 4 tabs: Students, Admins, Listings, More
- "More" opens Apps, Reviews, Settings sub-options

---

## Technical Details

| File | Change |
|------|--------|
| Migration | Add `is_verified boolean DEFAULT false` to `libraries` table |
| `src/pages/admin/MasterAdmin.tsx` | Full redesign: desktop sidebar + mobile bottom nav, add Listings tab, verified toggle in Admins tab |
| `src/pages/student/StudentSearch.tsx` | Show verified star only when `is_verified = true` |

