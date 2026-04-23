

## Plan — Pro search bar everywhere, instant username sync, Landing page upgrade

Three focused upgrades:

---

### 1. Pro-level search bar — shared component, used on Explore + Discover 🔎

Create one **`MarketplaceSearchBar`** component (`src/components/MarketplaceSearchBar.tsx`) and reuse it on both `Explore.tsx` and `StudentSearch.tsx` so the search experience is identical.

**UI**
- Rounded glassy search input with a `Search` icon left, `SlidersHorizontal` filter button right (badge dot when any filter is active).
- Below the input: horizontal scroll row of **active filter chips** (e.g. "📍 Pune", "💰 ₹0–₹2k", "⭐ Verified") each with an `X` to remove, plus a "Clear all" link when 2+ chips are present.
- Tapping the filter button opens a bottom `Sheet` titled **"Refine results"** containing:
  - **Location** — City (text), Pin code (6-digit numeric), Mohalla / Area (text)
  - **Price** — Dual-thumb `Slider` ₹0–₹10000 (uses existing `@radix-ui/react-slider`)
  - **Sort by** — Newest / Price low → high / Price high → low / Most reviewed (radio chips)
  - **Quality filters** — `Verified only ⭐` switch, `Has photo` switch
  - **Posted within** — Anytime / 24h / 7 days / 30 days (chip group)
  - "Apply" + "Reset" buttons at bottom.

**Behavior**
- All state lifted to the parent via `value` + `onChange` props (controlled). No internal fetching — parent applies filters to its query.
- Debounced text input (250 ms) so typing doesn't thrash the feed.
- Filter state is persisted to `sessionStorage` per page key (so going to a detail page and back keeps your filters).

**Wiring**
- `Explore.tsx`: replaces the existing inline search + filter sheet built last round. The marketplace mode picker (All / Student / Business) stays directly above the new bar.
- `StudentSearch.tsx`: replaces the current plain search input. Filters apply to the merged libraries + listings + hostels + PG result set already produced by the page.

---

### 2. Instant username sync everywhere ⚡

Today, when a user updates their `@username` in Profile → Edit, other users' open feeds keep showing the old handle (or none) until a hard refresh. Fix:

**A. Realtime profile broadcast**
- New small hook `src/hooks/useProfilePresence.ts` that, on app mount, opens **one** `postgres_changes` subscription to `profiles` (filter `event=UPDATE`) and on every payload calls `queryClient.invalidateQueries({ queryKey: ['profile', payload.new.user_id] })` and `['listing-poster', payload.new.user_id]`.
- Mounted once inside `App.tsx` so every authenticated session listens.

**B. Centralized poster query key**
- Audit `ListingPoster` (in `StudentSearch.tsx`), `Explore.tsx` card poster lookup, `UsernameLabel` consumers, and `UserProfile.tsx`. Standardize them all to fetch via `useQuery(['profile', userId], …)` (currently mixed: some use `['listing-poster', id]`, some inline `useEffect` + `useState`). Single key = single invalidation point.

**C. Optimistic local update**
- In `StudentProfile.tsx` save handler (and admin `UserProfile.tsx` edit), after the `profiles` upsert succeeds, also call `refreshProfile()` from `AuthContext` AND `queryClient.setQueryData(['profile', user.id], newProfile)` so the user sees the change instantly in the header — no wait for the realtime round-trip.

**D. Username uniqueness pre-check**
- Before writing, run a quick `select 1 from profiles where username = ? and user_id != ?`. If taken, show an inline error "Handle already taken — try another" instead of failing on the unique index. Friendlier UX.

Result: change your handle → header updates instantly → every open Explore/Discover/UserProfile tab on every device updates within ~1 s via realtime.

---

### 3. Landing page upgrade ✨

Refresh `src/pages/Landing.tsx` to feel more premium and conversion-driven:

| Section | Upgrade |
|---|---|
| **Hero** | Bigger animated gradient blob background (slow drift), tagline rewrite → **"Find your library, your room, your tribe — all in one app."** Subline highlights the 3 user types (Student / Library Owner / Coaching). Two CTA buttons: **"Get started free"** (→ `/role-selection`) and **"Browse marketplace"** (→ `/auth?guest=1`) |
| **Live stats strip** | Replace static counters with **realtime-fetched** numbers from Supabase (count of `libraries`, `listings`, `profiles`, `attendance_logs` in last 7 days) — cached 60 s. Animated count-up on viewport enter. |
| **"How it works"** | New 3-step row with icons: 1️⃣ Sign up & pick role · 2️⃣ Discover near you (pin-code) · 3️⃣ Connect via in-app chat. |
| **Feature grid** | Refresh existing cards into a 2×3 grid with new icons and tighter copy: Marketplace · Library finder · Attendance QR · Study tracker · Earn money · Community chat. |
| **Trust strip** | New section showing 4 logos/badges: "Made in India 🇮🇳" · "Privacy-first 🔒" · "PWA Installable 📲" · "Free forever 🎁". |
| **Testimonials** | Add a horizontally-scrolling row of 3 mock testimonials (admin / student / coaching owner) with avatar + 5-star + 1-line quote. |
| **Footer CTA banner** | Full-width gradient card "Ready to grow?" with a single big "Create free account" button. |
| **Hidden master Shield** | Keep the existing shield-icon footer entry point untouched (5-tap → master OTP). |

All animations via Framer Motion (already in use) — `whileInView` + `viewport={{ once: true }}` for performance.

---

### 4. Files

| File | Change |
|---|---|
| `src/components/MarketplaceSearchBar.tsx` | **(new)** Shared search + filter sheet component |
| `src/hooks/useProfilePresence.ts` | **(new)** Single realtime listener that invalidates profile queries app-wide |
| `src/App.tsx` | Mount `useProfilePresence()` once for authenticated sessions |
| `src/pages/student/Explore.tsx` | Replace inline search/filter UI with `MarketplaceSearchBar`; standardize poster lookups to `['profile', userId]` |
| `src/pages/student/StudentSearch.tsx` | Add `MarketplaceSearchBar` above the merged feed; standardize `ListingPoster` to `['profile', userId]` query key |
| `src/pages/student/StudentProfile.tsx` | Username uniqueness pre-check; optimistic `setQueryData` after save; call `refreshProfile()` |
| `src/pages/UserProfile.tsx` | Same query-key standardization so it auto-updates from realtime |
| `src/pages/Landing.tsx` | Hero rewrite, realtime stats strip, How-it-works, refreshed feature grid, trust strip, testimonials, footer CTA banner |

No DB migration needed — every column required (`username`, `pin_code`, `mohalla`, `is_verified`, `image_urls`) already exists.

---

### Out of scope (next round)
- Saved searches / favourite filters.
- Search suggestions / autocomplete dropdown.
- Multi-language landing page.
- Map view of marketplace results.

