# Fix Bundle v2 — Verify, Moderate, Earn, Listings

## 1. Map preview — verify both flows + fallback
**Verify:** Open both wizards and confirm `MapPreview` mounts when address OR map link has text, and that the branded fallback card renders when the iframe `onError` fires or `VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY` is empty.
- `AddListingWizard` (master) — Links & Map step
- `CreateListingWizard` (student) — Location step
- `ListingDetail` page — always show the map (real-time) using the saved address; fallback card when blocked.
- If any flow is missing the preview, wire it in. No business-logic changes.

## 2. Real-time verification colour rules
Today the colour is decided by `addedByMaster` only. New rule, applied everywhere `VerifiedBadge` is used:
- **Yellow ⭐** — row was created by Master Admin (`added_by_master = true`). User-tab + Master listings section.
- **Blue ✓** — row was created by a real signed-up user AND a master has flipped `is_verified = true`. Updates in real-time when master toggles verify from the moderation queue.
- Unverified user listings show **no badge**.
- Wire a Supabase Realtime subscription on `libraries / listings / hostels / pgs` so the badge re-renders the moment master verifies, blocks, or unblocks.

## 3. Moderation (More → Admin Approvals) revamp
Restructure into 4 clear tabs with counts:
```
[ Pending ] [ Approved ] [ Rejected ] [ 18+ / Flagged ]
```
- **Pending** — new submissions waiting for review.
- **Approved** — items master approved. Each row has *Un-verify* and *Take down* actions.
- **Rejected** — items master rejected; show reason, *Restore* action.
- **18+ / Flagged** — anything auto-flagged by `scan_listing_content` / `scan_library_content` (already sets `flagged=true, approval_status='pending'`). Master clicks **Approve** → moves to Approved; **Reject** → moves to Rejected with a reason field.
- Keep existing chip filter (All / Coaching / PG / Hostel) as a sub-filter inside each tab.
- Realtime refresh so new submissions pop in without manual reload.

## 4. Earn-money section polish
- **Admin → Manage Earn Apps:** add logo upload with `ImageCropDialog` (square 1:1). Show preview tile + Change + Crop.
- **Categories:** expand the picker beyond the current short list — add `Surveys`, `Microtasks`, `Cashback`, `Financial`, `Gaming`, `Freelance`, `Other`. Same enum used on student side filter chips.
- **Student → Earn Money page:** restyle to feel like a normal app store section:
  - Top: horizontal scrollable **app icons strip** (logo + name, big tap target).
  - Below: **"Browse by category"** horizontal chips → tap opens a category sheet with all apps.
  - "View all" link on each row.
- Keep existing 18+ warning, reviews, Live toggle untouched.

## 5. Master Admin small UX fixes
- **Back button** in More-section sub-pages (header gets a left chevron that returns to the More grid).
- **Listing row actions:** when master taps a listing, show a 3-dot menu with `View details`, `Mark verified / Un-verify`, `Temporarily block` (sets a new `is_blocked boolean` for 7 days), `Delete`.
- The header profile chip stays; Logout stays in More.

## 6. Block / unblock users — realtime
Master can already block users (`profiles.is_blocked`). Wire a Realtime channel so:
- Blocked user's session is forced to sign-out within seconds.
- Their listings disappear from student discovery instantly.
- Unblock restores access without the user needing to refresh.

## 7. Listing form — drop extra contact fields
Today the listing wizard collects name + full address + phone + alt phone + email + maps link + etc. Simplify:
- Keep: **Title, Category, Description, Price, Photos, Address, Map link, Phone**.
- Remove: alt phone, secondary email, owner-name duplicate (already on profile), any "WhatsApp number" if different from phone.
- Below the address input, render the live `MapPreview` so the seller sees the pin in real-time.

## 8. Notes dashboard cleanup
- Remove the **Export** button from the Notes dashboard.
- Remove the **Location** chip / field shown under each note card.

## Technical notes
- New column: `libraries.is_blocked boolean default false`, same for `listings`, `hostels`, `pgs`. Master Admin's "Temporary block" sets it + `blocked_until timestamptz`. RLS update so blocked rows are hidden from `anon`/`authenticated` reads unless `is_master_admin()`.
- Realtime: add the 4 listing tables + `profiles` to `supabase_realtime` publication if not already.
- `EarnApps` table: add `logo_url text`, widen `category` text values; backfill is fine.
- `VerifiedBadge`: change derivation — `source = added_by_master ? 'master' : 'user'`; only render when `(addedByMaster) || (is_verified && !added_by_master)`.
- Files touched: `MapPreview.tsx`, `AddListingWizard.tsx`, `CreateListingWizard.tsx`, `ListingDetail.tsx`, `LibraryDetail.tsx`, `VerifiedBadge.tsx`, `MasterAdmin.tsx`, `ManageEarnApps.tsx`, `EarnMoney.tsx`, `StudentNotes.tsx`, `AuthContext.tsx`, one migration for `is_blocked` columns + realtime publication.

## Out of scope
- Auto-moderation rules beyond the existing keyword + 18+ trigger.
- Per-category custom fields on listings (can be a follow-up).
