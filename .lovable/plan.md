# Plan

## 1. Study Buddies — pagination + better empty + category
File: `src/pages/student/StudyBuddies.tsx`
- Add **Category** chip row in search area (All / Study Partner / Room / Work / Project / Exam Prep / Casual). Store on buddy profile as `category` (client-side filter on existing `bio`/`goal` for now — no DB change; new joiners pick category in profile form, saved into `goal` prefix like `[Room] …` so it works without migration). Add `category` filter chip.
- **Load‑more pagination**: render first 12 from `visibleBuddies`, "Load more" button reveals next 12. Reset on search/filter change.
- **Zero‑result empty state**: dedicated card with icon, "No buddies match these filters" + prominent **Clear filters** button (already partly there — make it the primary CTA and always one tap).

## 2. Auto‑hide bottom nav on scroll
File: `src/components/StudentBottomNav.tsx` (+ reuse `src/hooks/useScrollDirection.ts`)
- Hide nav when scrolling **down**, show when scrolling **up**. Smooth `translate-y` transition. Applies app‑wide (single component).

## 3. Marketplace Map — color‑coded real markers + distance
File: `src/pages/student/Explore.tsx` + `src/components/maps/MarkerMap.tsx`
- When user toggles **Map** view, render real markers (Google Maps via existing connector) instead of the empty placeholder, only for listings/libraries with `lat/lng` AND owner opted‑in (`show_on_map = true`).
- Marker colors by type:
  - **Red** → Library / Coaching / PG / Hostel
  - **Green** → Book listings
  - **Yellow** → Room rent
  - **Blue** → Find Partner (study buddies opted‑in)
- Compute **live distance from user** using existing `src/lib/geo.ts` `distanceKm` + `requestGeolocation`. Show distance badge on marker popup + in list cards.
- If geolocation denied → markers still render, distance hidden.

## 4. Chat — remove call, add block
File: `src/pages/student/StudentChat.tsx` (+ chat header)
- Remove **Call** button entirely.
- Add **Block user** action in chat overflow menu (private reason). Blocked users → chats hidden + new messages rejected. Needs tiny DB table `chat_blocks (blocker_id, blocked_id)` with RLS (blocker can insert/delete/select own rows; messages query filters out blocked).

## 5. Reorder: Trending & Recently Viewed below "Community & Grow"
File: `src/pages/student/StudentHome.tsx`
- Move `<TrendingAndRecentStrip />` section to render **after** the Community & Grow block.

## 6. Earn Money page — restructure
File: `src/pages/student/EarnMoney.tsx`
- Top heading: **Earning**.
- Section **Tools** = Browser apps + an **18+** sub‑section (gated with confirm dialog before reveal).
- Bottom: small chill **character illustration** (person lying on bed relaxing) + caption: *"Just relax — you're using Navadhyay."* Use existing `RotatingCharacters`/`AnimatedVector` or a new lightweight SVG.

## 7. Listings — Tags below title/price/description
Files: `src/pages/student/CreateListingWizard.tsx`, `src/pages/student/ListingDetail.tsx`, `src/components/MarketplaceSearchBar.tsx` (suggestion source)
- In create wizard, after description, add **Tags** input (same UX as Student Notes tags) with a **Category dropdown** (Book → SSC / UPSC / JEE / NEET / Class 10 / Class 12 / Novel / Other; Room → 1BHK / PG‑shared / etc.; etc.).
- Save tags into existing `tags text[]` on listings (add column if missing).
- Search suggestions: when user picks a category in search, only that category's listings show first.

## Out of scope
- No redesign of Library/Coaching/PG pages.
- No new chat UI beyond block/remove‑call.
- Community tab stays "Coming Soon".

## Files touched
- `src/pages/student/StudyBuddies.tsx`
- `src/components/StudentBottomNav.tsx`
- `src/pages/student/Explore.tsx`, `src/components/maps/MarkerMap.tsx`
- `src/pages/student/StudentChat.tsx`
- `src/pages/student/StudentHome.tsx`
- `src/pages/student/EarnMoney.tsx`
- `src/pages/student/CreateListingWizard.tsx`, `src/pages/student/ListingDetail.tsx`, `src/components/MarketplaceSearchBar.tsx`

## DB migrations (small)
- `chat_blocks` table + RLS.
- `listings.tags text[]` + `listings.category text` if not present.
- Optional `listings.show_on_map boolean default false` (if missing) for map opt‑in filter.
