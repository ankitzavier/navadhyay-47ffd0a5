

# Fix Plan: Admin Page Not Showing, Master Admin Improvements, Discovery Filters

## Problems Identified

1. **Admin page not showing after onboarding** — After completing admin details, the `AdminRoute` checks `useLibrary()` which may still have stale cache. The `queryClient.setQueryData` in Onboarding sets the data, but the `navigate('/dashboard')` may trigger before the query cache updates, causing `AdminRoute` to see `library = null` and redirect back to `/onboarding`.

2. **Master admin needs user management improvements** — Need ability to manage users (invite, help via email), and better admin filtering (city, area, pin code).

3. **Student Discover page missing proper filters** — The filter section exists but needs city/area/pincode filter to work properly for browsing libraries. The "Browse Library" category should show a full filter-enabled page, not just a horizontal scroll.

---

## Changes

### 1. Fix Admin Dashboard Access After Onboarding
**File: `src/App.tsx`**
- In `AdminRoute`, add a check: if `libLoading` is done and `library` is null but `profile?.onboarding_complete` is true, allow access (edge case where cache is stale)
- Add `refetchOnMount: true` to `useLibrary` so it always checks fresh data

**File: `src/hooks/useLibrary.ts`**
- Lower `staleTime` to 30 seconds and add `refetchOnMount: 'always'`

**File: `src/pages/Onboarding.tsx`**
- After insert, await `queryClient.invalidateQueries` before navigating
- Add a small delay to ensure cache is updated

### 2. Improve Master Admin Page
**File: `src/pages/admin/MasterAdmin.tsx`**
- **Admins tab**: Add city/area/pincode filter inputs above the admin list
- **Users tab**: Add "Send Help Email" button next to each user (opens mailto link)
- **Listings tab**: Add filter by city, area, pin code (not just search text)
- Fix the `StatsCards` component ref warning (convert to proper function component)
- Add a "Settings" option in the More dialog for mobile

### 3. Improve Student Discover Filters
**File: `src/pages/student/StudentSearch.tsx`**
- Make the filter panel always visible as a collapsible section (not hidden behind a button)
- Add proper City, Area, Pin Code filter inputs that actually filter library results
- When "Libraries" category is selected, show a full vertical grid with filters, not marketplace scroll

---

## Technical Details

| File | Change |
|------|--------|
| `src/hooks/useLibrary.ts` | Lower staleTime, add refetchOnMount |
| `src/App.tsx` | Handle stale cache edge case in AdminRoute |
| `src/pages/Onboarding.tsx` | Ensure cache invalidation completes before navigation |
| `src/pages/admin/MasterAdmin.tsx` | Add city/area/pincode filters to Admins & Listings tabs, fix ref warnings |
| `src/pages/student/StudentSearch.tsx` | Improve filter visibility and add proper location-based filtering |

