# Admin Polish — Listings, Fee List, Chat & Navigation

## 1. More page — focused header on mobile
File: `src/pages/More.tsx` (+ `src/components/AdminLayout.tsx`)

- On mobile, when route is `/more`, hide `BottomNav` and show only a small top bar with a single back arrow (no title clutter, no extra icons).
- Remove the "Manage Workspace" entry and replace it with **Staff Management** → `/staff` (rename label to "Staff Management"). Workspace stays accessible only via sidebar on desktop.
- Add a small `Compass` "Discover" entry that routes to `/student/explore` so admins can jump to the marketplace from More.

## 2. Restrict admin listing categories
Files: `src/components/ListingTypePicker.tsx`, `src/pages/admin/AdminListings.tsx`, `src/pages/More.tsx`

- Admins are limited to **3 categories only**: `notes_books` (Books / Notes), `staff` (Teacher / Tuition), `room_rent` (Find Room Partner / Room Rent).
- `library`, `coaching`, `pg`, `hostel`, `school` are **removed from the admin picker and quick-add chips**. Those remain master-admin only (the existing `AddListingWizard` accessed from `/admin/master`).
- Update `AdminListings.tsx`:
  - Quick-add chip row: Books/Notes, Teacher/Staff, Find Room Partner.
  - `CATEGORIES` filter trimmed to the same 3 + "All".
  - FAB and "+ Add Listing" open the trimmed `ListingTypePicker`.

## 3. Listing & chat UI parity with student
Files: `src/pages/admin/AdminListings.tsx`, `src/pages/AdminChat.tsx`

- Reuse the same card design as `StudentListings`: horizontal card with avatar/icon left, title + price right, subtle code/badge row, swipe-friendly spacing.
- Inquiries tab — match `StudentChatHub` conversation row visuals (avatar circle, name, @username, last message preview, timestamp on right, unread dot).
- Admin Chat (`AdminChat.tsx` Primary tab) — restyle bubbles, header and composer to match `StudentChatHub`'s `DMChat` (rounded WhatsApp-style bubbles, sticky header with back arrow + avatar, identical composer with paperclip + send).

## 4. Fee List improvements
File: `src/pages/admin/FeeList.tsx`

- Top toolbar: Month dropdown (left) + 3 status buttons (Paid / Pending / Dues with red text). Tapping a status filters the list below.
- Student rows become **horizontal**: name on the left, on the right show payment summary — full payment in **green text**, pending in **yellow**, dues/overdue in **red**. Tap to expand inline summary (existing behaviour kept).
- Inline summary: payment dates render in green (paid) / red (dues). Add a delete button per record (calls `supabase.from('billing_records').delete()`).
- Only show the **selected month's** records — no all-time mixing. Sticky month chip near top.
- "Add Payment" stays; after save, the visible list switches to the month the payment belongs to so the new entry is immediately visible.

## 5. Billing realtime sync
File: `src/pages/Billing.tsx`

- Already has a realtime channel — extend it to also `invalidateQueries(['fee-records'])` and `['dashboard-stats']` so Fee List and Dashboard refresh instantly on any insert/update/delete.
- Mirror the same realtime invalidation in `FeeList.tsx` for `['billing']`.

## 6. Dashboard "Discover" button works
File: `src/pages/Dashboard.tsx`

- The compass icon in the mobile header currently routes to `/student/explore` — confirm and add a fallback: if the route 404s for admins (depends on guards), switch to `/student/search` which is explicitly marketplace. Use `/student/search` (already used in the Quick Actions "Browse" tile) to guarantee it lands on the student discovery page.
- Same change in `AdminLayout.tsx` desktop header compass button.

## 7. Sidebar cleanup (desktop)
File: `src/components/AdminSidebar.tsx`

- Remove duplicate "Students" entry (one points to `/members`, the other to `/students` — keep `/members` only).
- Move "Team Access" (`/workspace`) under the existing Workspace group (already there) and ensure "Staff" leads to `/staff`.

## Technical notes
- No DB schema changes needed. All work is React/UI + existing Supabase tables (`listings`, `billing_records`, `messages`, `staff`).
- Realtime uses existing `supabase.channel(...).on('postgres_changes', ...)` pattern already present in `Billing.tsx` and `FeeList.tsx`.
- Mobile More-page chrome handled by checking `useLocation().pathname === '/more'` inside `AdminLayout` to suppress `BottomNav` and render the slim back bar.

## Files to edit
- `src/components/AdminLayout.tsx`
- `src/components/AdminSidebar.tsx`
- `src/components/BottomNav.tsx` (visibility hook only if needed)
- `src/components/ListingTypePicker.tsx`
- `src/pages/More.tsx`
- `src/pages/Dashboard.tsx`
- `src/pages/Billing.tsx`
- `src/pages/admin/AdminListings.tsx`
- `src/pages/admin/FeeList.tsx`
- `src/pages/AdminChat.tsx`
