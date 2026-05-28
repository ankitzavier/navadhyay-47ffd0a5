## Plan — Timer sync, Work-mode cup, ranking & polish

### 1. Cloud-synced Timer Settings (works offline)
- New DB table `user_timer_settings` (per-user): `mode` (`study`|`work`), `focus_minutes`, `break_minutes`, `cycles`, RLS scoped to `auth.uid()`.
- On `StudyTimer.tsx` mount: load both modes from Supabase → hydrate into local config; fall back to existing `localStorage` (`focus_timer_cfg_*`) when offline or row missing.
- On Save in the Settings sheet: write to localStorage immediately (offline-first), then `upsert` to Supabase. If offline, queue via a new `timer_settings_pending_v1` key in `localStorage`; flush in `flushPending()` (extend `src/lib/offlineStudy.ts`) when back online.
- Result: settings follow user across devices, never lost offline.

### 2. Animated Coffee Cup for Work Mode
- Replace the static cup image in `StudyTimer.tsx` Work mode with an inline SVG `<CoffeeCupSVG pct={overallPct} />`:
  - Liquid fill rises with progress (clip-path rect grows from bottom).
  - Soft steam wisps animate via `framer-motion` (looping y-translate + opacity) once timer is running.
  - Saucer + handle styled with currentColor / semantic tokens.
- Study mode keeps the existing plant SVG.

### 3. "See Your Rank" shortcut + Apple-style switch
- Move the existing "Synced with Study Tracker & Ranking" footer to the bottom of the page and convert it into a tappable row → navigates to `/student/ranking`.
- Add an iOS-style animated toggle (using shadcn `Switch` restyled with spring transition) labelled **"Show on Leaderboard"** — persisted in `profiles.show_on_leaderboard` (boolean default true). Used later by ranking query filter.

### 4. Mini dashboard + rotating motivational shayari
- Under the Focus Timer header, add a compact card:
  - "Hey {firstName}" + today's focused minutes + current streak (read from `study_logs` + existing `ranking` cache).
  - A rotating Hindi/English motivational shayari (curated array of ~12 lines) that changes every 8s with a fade transition (framer-motion `AnimatePresence`).
  - Refreshes after each completed cycle.

### 5. Free-form Listing Tags (YouTube-style)
- In `CreateListingWizard.tsx`:
  - Below current sub-category chips add a **"Add your own tags"** input (Enter or comma to add chip, backspace removes last, max 10, ≤20 chars each).
  - Suggested chips by category (Room → `roommate`, `furnished`, `near-college`; Partner → `morning-study`, `UPSC`, `silent`; etc.) shown as quick-add.
  - Existing `tags text[]` column already supports it — just merge sub-category tag + custom tags on save.
- In `ListingDetail.tsx`, render all tags as `#tag` chips under description (already partially done; ensure custom tags display).

### 6. Fix Marketplace Map empty state
- Issue: even when listings exist with lat/lng, the empty-state shows because `show_on_map` defaults false and filter requires it.
- Change in `Explore.tsx`: include listings where `lat/lng` are present even if `show_on_map` is null (treat null as opt-in for legacy rows). Keep the explicit opt-out (`show_on_map === false`).
- Improve empty-state copy + add **"Switch to List"** button when 0 markers.

### 7. Earning page — animated "chill" footer
- Replace static sleeping-character SVG at bottom of `EarnMoney.tsx` with the same vector style as the Earn-money chill character, but with new message:
  > "Chill & enjoy yourself ✨ — you're using Navadhyay"
- Add subtle floating animation (framer-motion `y: [0,-4,0]` loop).

### 8. Three extra improvements (suggested)
1. **Focus Streak Widget** on Student Home — shows current consecutive-days-with-focus-session count + flame icon (reads from `study_logs`). Drives habit retention.
2. **Background-sound picker** in Timer settings sheet — lofi / rain / cafe (free Pixabay loops), volume slider, persisted with timer settings. Big retention win.
3. **"Study with friend" invite link** — share a deep-link that starts a synchronized timer session in chat (uses existing realtime channel). Pure social hook.

### Files touched
- DB migration (new table + profile column)
- `src/lib/offlineStudy.ts` (timer-settings queue)
- `src/pages/student/StudyTimer.tsx` (sync, cup SVG, dashboard, rank row, toggle)
- `src/pages/student/CreateListingWizard.tsx` (custom tag input)
- `src/pages/student/ListingDetail.tsx` (render custom tags)
- `src/pages/student/Explore.tsx` (map filter fix + CTA)
- `src/pages/student/EarnMoney.tsx` (footer message + animation)
- `src/pages/student/StudentHome.tsx` (focus streak widget — optional #8.1)

### Out of scope
- Redesign of timer page beyond the listed additions.
- New chat features beyond shared-timer link stub.
- Changes to admin/master-admin sections.
