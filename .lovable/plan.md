# Fix Bundle — Listings, Map Preview & Master Admin

Tackling 7 items from your message. Each one is small but they touch different screens.

## 1. Map preview on listings
**Currently:** Map preview shows on **Library Detail** (`LibraryDetail.tsx`) and on **Listing Detail** when the listing has an address. So end users *do* see it after a listing is published.
**What's missing:** No preview while the admin/master is *filling out* the listing form.
**Fix:** In `AddListingWizard` (Links & Map step) and `CreateListingWizard` (location step), render a live `MapPreview` below the address/Maps link input as soon as either field has text. Read-only preview, so the admin can confirm the pin is correct before saving.

## 2. Class & Course step shows for plain Library (should be Coaching only)
In `AddListingWizard.tsx` line 79:
```
const isCoaching = category === 'coaching' || category === 'school' || category === 'library';
```
Library is wrongly included, so listing a Library shows Step 3 "Class & Course". Remove `library` from that condition. Library will get 4 steps (Category → Identity → Pricing → Links). Coaching/School keep 5.

## 3. Users tab — add a third segment "Added by Master"
Master admin → Users currently toggles Students | Admins. Add a third pill **"Added by Master"** that lists libraries/coachings/PGs/hostels whose `admin_id` = master admin's user id (i.e. items created via the master "Add new listing" wizard). Same card style as Admins list, with edit/delete shortcuts.

## 4. Two-tone verified badge (yellow vs blue)
- **Yellow ⭐ star** — items verified/added by Master Admin (trusted, hand-curated).
- **Blue ✓ star** — real users who registered themselves and were later verified.
**How:** `VerifiedBadge` gains a `source?: 'master' | 'user'` prop. We derive it from whether the row's `admin_id` matches the master admin's id (or a new boolean column `added_by_master` — see Technical notes). Yellow = `text-amber-500 fill-amber-400`, blue = current sky color.

## 5. "Add new listing" wizard — better image/logo upload UX
Step 2 (Identity) currently has a plain upload button.
- Show a square preview tile with the uploaded logo.
- Add a **Crop / Reposition** button that opens the existing `ImageCropDialog` (square 1:1 ratio).
- Replace button states: *Upload logo* → preview + *Change* + *Crop*.
- Same treatment for cover photo if present.

## 6. New library registration is real-time (no admin approval)
**Current:** New admin sign-up sets `profiles.admin_status = 'pending'`; library only becomes visible after master approves.
**New rule:** When a real user registers a library, it goes live immediately and appears in student discovery. Master admin can still **un-verify / take down** later from the moderation queue.
- Remove the `admin_status = 'pending'` block in `AuthContext.assignRole` for admins — auto-grant the `admin` role.
- Default new libraries to `approval_status = 'approved'`, `is_verified = false` (blue-eligible once master toggles verify).
- Keep the "18+ / banned keyword" auto-flag trigger as-is — those still go to pending.
- Keep the Admin Approvals tab for legacy pending rows, but it should be mostly empty going forward.

## 7. Master Admin layout cleanup
- **Move the "Logout" button** out of the header right side. Put it inside the **More** section (bottom item, red destructive style).
- **Header right side** instead gets a compact **profile chip** (avatar + "Master").
- **More menu changes:**
  - Remove copyright/credits link.
  - Add **"Share with friends"** (uses Web Share API with the published URL, falls back to copy link).
- **Admin Approvals section** gets a filter bar with chips:
  - All requests · Approved · Verified libraries · Coaching centers · PGs · Hostels
  - Plus the existing search box.
- **Rename "Master Admin List" → "My listings"** (or "Listings I added") with subtitle "Items added directly by Master Admin".

## Technical notes

- **Schema:** Add `added_by_master boolean default false` to `libraries`, `hostels`, `pgs`, `listings`. Set `true` when created via `AddListingWizard` while the current user is master. This is more reliable than checking admin_id every read.
- **Migration:** single migration adding the column to 4 tables + backfill (`UPDATE ... SET added_by_master = true WHERE admin_id = '<master user id>'`).
- **`VerifiedBadge.tsx`:** accept `source` prop; pick amber vs sky tokens.
- **`AddListingWizard.tsx`:** fix `isCoaching` condition; integrate `ImageCropDialog`; add live `MapPreview` on Links step; set `added_by_master: true` on insert.
- **`AuthContext.tsx` + `assignRole`:** drop the pending gate for admins; insert `user_roles` row directly.
- **`MasterAdmin.tsx`:**
  - Header: replace Logout with profile chip.
  - More tab: append "Share with friends", remove copyright, append "Logout" at the bottom.
  - Users segmented control: add "Added by Master" + new `MasterListedPanel`.
  - Admin Approvals: add chip filter row.
  - Rename "Master Admin List" section title.
- **`CreateListingWizard.tsx` (student side):** add the same live `MapPreview` snippet.

## Out of scope (ask if you want these too)
- Changing the existing yellow/blue *exact* hex — using Tailwind `amber-500` / `sky-500`.
- Editing the published-domain Google Maps key (preview will still use the managed key).
