# Two landing pages + real Owner Dashboard

## What you get
1. **Student landing page** (`/`) — stays focused only on students: find library, PG, hostel, coaching near you; books/notes; earn. A small "Are you an owner? List your place" link at the bottom.
2. **Owner landing page** (`/owners`) — new page only for library, hostel and PG owners: "Apni library / PG / hostel list karo — free", benefits (more students, seat management, billing, chat enquiries), how it works in 4 steps, and a "Start listing" button that opens sign-up with the Owner role already picked.
3. **Owner Dashboard** (`/admin/my-listings`, linked from the owner Home and bottom nav):
   - **My listings** — every library, hostel and PG the owner has, in cards with photo, price, status (Live / Paused) and views.
   - **Add listing** — one guided form: type (Library / Hostel / PG), name, photos with crop, price/rent, facilities, timings, address + pin code + map pin, contact kept private.
   - **Edit / Pause / Delete** — change any detail, hide a listing temporarily, bring it back, or remove it.
   - **Enquiries & views** — per listing: views count, times saved, and chat requests with a button to open the chat.
   - **Members & seats** — for libraries, quick links into the existing Seats, Members, Attendance and Billing tools, scoped to the selected listing.
4. **Goes live instantly** — new listings appear to students right away; Super Admin can still flag or remove them. 18+/flagged content scanning stays on.

## Privacy
- Owner phone numbers stay hidden from students (existing protected lookups remain).
- Owners can only see and change their own listings.

## Technical details
- New pages: `src/pages/OwnersLanding.tsx`, `src/pages/owner/MyListings.tsx`, `src/pages/owner/ListingEditor.tsx`, `src/pages/owner/ListingStats.tsx`; routes in `App.tsx` (`/owners` public with SuspenseWrapper; owner pages under `AdminRoute`).
- Role preselect: `/auth?role=admin` read by RoleSelection.
- Data: reuse `libraries`, `hostels`, `pgs` tables. Verify existing owner RLS (admin_id / owner_id = auth.uid()) for insert/update/delete and add missing policies/grants in one migration; add `is_active boolean default true` to hostels and pgs; libraries get `approval_status='approved'` on owner insert (instant live) while keep flag scanning triggers.
- Views: add `views integer default 0` to libraries/hostels/pgs plus a security-definer `increment_place_views(kind, id)` RPC called from detail pages. Saves counted from `saved_items`; enquiries from `messages` where receiver = owner.
- Student search/explore filters `is_active = true`.
- Update Landing footer link, owner Home quick action, and sitemap with `/owners`.
