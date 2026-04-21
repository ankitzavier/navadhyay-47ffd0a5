

## Plan — OG share cards + cloud-synced study sessions + Discover/Explore page

Three things this round:

1. **Dynamic OG share card image** — branded preview card with title, price, photo overlay (richer WhatsApp/Twitter previews).
2. **Persist plant timer session count to DB** — `profiles.study_sessions` instead of localStorage, syncs across devices + shows on leaderboard.
3. **Discover page upgrade** — add **Explore** button (top-right opposite "Discover"), Admin/Student toggle pill, full-page Marketplace-style Explore page, sticky online search, polished product detail page with Share / Buy Now / Flip actions.

---

### A. Branded OG share card image 🖼️

**New edge function** `supabase/functions/og-listing-card/index.ts` (`verify_jwt = false`, public so social crawlers can fetch):
- Accepts `?id=<listing_id>` as query param.
- Fetches listing (title, price, first photo, type emoji, area, city) from DB using service role.
- Renders a 1200×630 PNG using `@vercel/og` (Satori under the hood) — works in Deno edge runtime.
- Layout (Navadhyay branded):
  - Deep navy background with subtle gold gradient corner.
  - Left half: listing photo (rounded, with shadow). Falls back to category emoji on dark tile if no photo.
  - Right half: category badge → big bold title (2 lines max) → price chip (₹ or "Free") → area · city → small Navadhyay logo + tagline at bottom.
- Cache headers `Cache-Control: public, max-age=3600` so WhatsApp re-fetches reasonably.

**Wire-up in `ListingDetail.tsx`**:
- Replace the static fallback `og:image` with `https://<project>.functions.supabase.co/og-listing-card?id=<listing_id>`.
- Keep the existing dynamic title/description meta logic.

**`supabase/config.toml`**: register `og-listing-card` with `verify_jwt = false`.

---

### B. Cloud-synced study sessions 🌱☁️

**Migration**:
- Add `study_sessions integer not null default 0` to `profiles`.

**`PlantTimer.tsx` changes**:
- On mount: fetch `profiles.study_sessions` for current user → seed local counter.
- On 100% completion (existing confetti moment): call `supabase.from('profiles').update({ study_sessions: study_sessions + 1 }).eq('user_id', user.id)`.
- Keep `localStorage` only for **in-progress timer state** (start time, paused flag) — completed count lives in DB.
- Show "Synced ✅" microcopy under the session counter.

**`Leaderboard.tsx`**:
- Add a 2nd tab/toggle: "Streak 🔥" (existing) and "Focus Sessions 🌹" (new) — sorted by `profiles.study_sessions` desc, shows top 50.
- Crown / medal icons reused for top 3.

---

### C. Discover page revamp 🔍

**Current**: `StudentSearch.tsx` (the "Discover" page). Has search but no Explore CTA, no clear role toggle at top, and tapping a listing card doesn't open a polished detail page.

**Changes to `StudentSearch.tsx`**:
- **Top header bar** (sticky):
  - Left: "Discover" title.
  - Right: **"Explore →"** button → navigates to `/student/explore` (new page, full marketplace).
- **Below header**: full-width sticky search input (online live search across listings, libraries, hostels, PGs, coaching).
- **Toggle pill row** (3 states): `🏫 Admin posts` · `🎓 Student posts` · `🤝 Both` (default Both). Already exists in some form per `mem://features/discovery-filters` — make it more prominent and pill-styled at top.
- Cards link to the existing detail page (already wired in last round).

**New page `src/pages/student/Explore.tsx`** (route `/student/explore`):
- Full-screen marketplace grid — like Flipkart/Amazon catalogue.
- Top: big online search bar + filter chips (Books, Rooms, Tuition, Coaching, PG, Hostel, Free items, Under ₹500).
- Infinite-scroll grid of listing cards (2 cols mobile, 3-4 cols desktop).
- Empty state with friendly emoji + "Be the first to post 🚀" CTA → `/student/create-listing`.
- Pull-to-refresh on mobile (use existing `usePullToRefresh` hook).

**Listing detail polish (`ListingDetail.tsx`)**:
- Add a **"flip" mini-gallery interaction** — tap on the main photo → opens fullscreen lightbox with swipe between the up-to-3 photos (uses existing carousel deps).
- **Sticky bottom CTA bar gets 3 buttons**:
  - 🛒 **Buy Now / Interested** (opens chat thread with seller, pre-filled "Hi! Is this still available?")
  - 💬 **Message** (opens chat hub directly)
  - 📤 **Share on WhatsApp** (uses `https://wa.me/?text=...&url=...` with the new branded OG link).
- Title, full description, contact (masked per privacy), area · city · pin already render — verify spacing/typography is professional (bigger title, clear price chip, divider between sections).

---

### D. Files

| File | Change |
|---|---|
| `supabase/functions/og-listing-card/index.ts` (new) | Renders 1200×630 branded PNG with photo + title + price |
| `supabase/config.toml` | Register `og-listing-card` with `verify_jwt = false` |
| `src/pages/student/ListingDetail.tsx` | Use og-listing-card URL for og:image; add Buy Now + WhatsApp share buttons; fullscreen photo flip |
| Migration | Add `profiles.study_sessions integer default 0` |
| `src/components/student/PlantTimer.tsx` | Read & write session count to DB on completion |
| `src/pages/student/Leaderboard.tsx` | Add "Focus Sessions" tab sorted by `study_sessions` |
| `src/pages/student/StudentSearch.tsx` | Sticky header with Discover title + Explore button, prominent role toggle, sticky live search |
| `src/pages/student/Explore.tsx` (new) | Full-page marketplace grid, filters, infinite scroll, pull-to-refresh |
| `src/App.tsx` | Add `/student/explore` route |

---

### Out of scope (next round)
- True checkout / payment flow for "Buy Now" (this round = chat-based intent only)
- Server-side image optimization for uploaded listing photos
- Push notifications when someone messages on your listing
- Saved / wishlist for listings

