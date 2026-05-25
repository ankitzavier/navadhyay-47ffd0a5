# Student polish pass — 7 fixes

### 1. Distance chip — clear "Allow location" prompt + hide toggle
`ListingDetail.tsx` + `lib/geo.ts`:
- Replace silent geolocation request with an inline prompt card: 📍 *"Allow location to see distance from this listing"* + **Allow** button (calls `requestGeolocation`, caches coords in localStorage as `user_coords_v2`).
- Add a **"Hide distance"** Switch in the same chip area — when on, chip is suppressed locally (key `hide_distance_chip` in localStorage) **without** revoking the cached permission, so other listings still work.
- States: `unknown` → show prompt, `granted` → show chip, `denied` → show muted "Location off" + link to re-prompt, `hidden` → nothing.

### 2. Notes — simpler editor + reminder date + priority + professional cards
`StudentNotes.tsx`:
- Remove the unused "+" chart confusion. Editor fields: **Title**, **Write your note** (textarea), **Remind me on** (shadcn date picker, optional), **Priority** (Low / Medium / High pill selector).
- Persist `remindAt: string | null`, `priority: 'low'|'med'|'high'` on the existing localStorage shape (backward compatible — old notes default to `priority='med'`).
- Card redesign: colored left border per priority (`border-l-4` using `bg-muted` for low, `bg-amber-500/60` med, `bg-destructive` high), title 15px semibold, content clamp-2, footer row with 📅 reminder chip (if set) + updated date. Show ⏰ red dot if `remindAt < now` and unresolved.
- Sort: pinned high-priority + overdue reminders first, then by `updatedAt`.

### 3. Listings — real-time sync across all users
`Explore.tsx`:
- Add a Supabase realtime channel on `public.listings` (events: `INSERT`, `UPDATE`, `DELETE`) that calls `queryClient.invalidateQueries({ queryKey: ['discover-feed'] })` so a brand-new listing appears for every logged-in viewer within ~1s — no refresh needed.
- Same channel also invalidates the per-kind queries (`['listings-by-kind', kind]`).
- Confirm the listings select filter is `approval_status in ('approved','auto_approved')` so new ones flow in only after they pass the gate (no behaviour change to moderation, just realtime delivery).

### 4. Student profile — Library-style layout
`StudentProfile.tsx`:
- Adopt the library-detail visual structure:
  - Centered avatar (logo position), display name, @username, verified badge.
  - 3-stat strip below avatar: **Photos** (avatar set count), **Listings** (count from `listings` where `user_id=me`), **Referrals** (count from `referrals` if present, else streak days).
  - Tabbed body (scrollable pill chips, same style as Notes filters): **Listings • Referrals • Streak**.
  - "Listings" tab loads the user's own active listings as a 2-col grid (reuse existing listing card).
  - Privacy settings row keeps the switch-icon visual (Switch component) for `hide_address`, `hide_personal_details`, plus a new "Show on Discover" switch (writes existing `is_public` / fallback to a localStorage flag).
- Keep the existing edit dialog flow untouched; only the read view is restyled.

### 5. Discover — People section actually populates
`Explore.tsx`:
- The `people` filter currently doesn't fetch from `profiles_public`. Add a `useQuery(['discover-people', filters])` that:
  - selects `user_id, display_name, username, avatar_url, city, pin_code, bio, is_verified`
  - excludes `auth.user.id`, filters by city/pin/query text
  - orders by `created_at desc`, limit 60
- Render People as a 2-col card grid (avatar, name, @handle, city, bio clamp, **💬 Chat** button → `/student/chat-hub?to=<user_id>`).
- Ensure People results render even when the marketplace feed is empty (don't gate on `items.length`).
- Subscribe to `profiles` realtime so new signups appear live (same pattern as fix #3).

### 6. Chat UI — horizontal pill filter chips like Notes
`StudentChatHub.tsx`:
- Replace the current tab strip (General/Market/Hub/Community/Requests) with horizontally scrollable pill chips matching `StudentNotes.tsx` time filters: rounded-full, `bg-muted` default, `bg-accent text-accent-foreground shadow-sm` when active, `whitespace-nowrap` inside a `ScrollArea` with hidden scrollbar.
- Same chip style applied inside the Market tab's category sub-filter.

### 7. OTP / auth screens — show real name, photo, open profile
- `Auth.tsx` (OTP step) + master-admin OTP modal: when an email/phone matches an existing profile, fetch `display_name`, `avatar_url` from `profiles_public` and render an **avatar tile** above the OTP inputs ("Signing in as **Ankit** · @ankitzavier") with the real photo (fallback to initial).
- Make the tile **tappable** → opens `/student/profile/<user_id>` (public view) in a new route so the user can confirm identity before entering the code.
- If no match, fall back to current generic header.

---

## Files touched (frontend-only)
- `src/pages/student/ListingDetail.tsx` — location prompt + hide toggle
- `src/lib/geo.ts` — add `hide_distance_chip` helpers
- `src/pages/student/StudentNotes.tsx` — editor + cards + priority/reminder
- `src/pages/student/Explore.tsx` — realtime listings + People fetch + chip style
- `src/pages/student/StudentProfile.tsx` — library-style read view
- `src/pages/student/StudentChatHub.tsx` — pill chip nav
- `src/pages/Auth.tsx` — OTP profile preview tile

## Out of scope
- DB schema changes (reuses existing columns; reminders/priority stay in localStorage)
- Real push notifications for note reminders (visual ⏰ badge only)
- Maps/distance backend — still client-side haversine
