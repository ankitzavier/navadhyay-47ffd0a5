# Plan

Four independent improvements across the student app + admin subscription flow.

## 1. Admin Subscription — non-blocking, easy to cancel

**Problem:** Right now `/admin/subscription` blocks the dashboard. User wants normal access after login + a clean "Manage / Cancel" entry in **More**.

- Remove the hard subscription gate from the admin login redirect. After login, admin lands on `/dashboard` normally (a small "Trial: X days left" / "Subscribe" pill stays in the header).
- In `src/pages/More.tsx` add a **Subscription** row (icon: CreditCard) → opens `/admin/subscription`.
- In `AdminSubscription.tsx`:
  - Always show the **Back** button (not only when active).
  - Add a visible **Cancel Subscription** button for active subs (calls Stripe portal `cancel` flow via existing `create-portal-session` function, or shows the portal directly).
  - Show clear status: Trial / Active / Cancelled-but-valid-until-X.

No DB changes.

## 2. Study Timer — full-page, configurable, animated

Replace current `PlantTimer` UX inside `src/pages/student/StudyTimer.tsx`.

- **Full-page layout** (already routed, just expand content area, remove the info card clutter).
- **Mode toggle** (top, segmented control): **Study** ☕ / **Work** 💼 — changes default cycle length + accent color.
- **Configurable session**:
  - Focus minutes (slider 15 / 25 / 45 / 60 / 90)
  - Break minutes (slider 5 / 10 / 15)
  - Number of cycles (1–6)
  - Saved to `localStorage` per mode.
- **Animation**:
  - **Study mode** → existing plant SVG that grows stage-by-stage as the focus bar fills (seedling → sprout → bud → bloom).
  - **Work mode** → new **coffee cup SVG** with rising steam (Framer Motion loop on the steam path, cup fills as the timer progresses).
- Background keeps ticking (already implemented via timestamp diff — keep that).
- Completion: confetti + log to `study_logs` (already wired through `flushPending`).

Files: `src/pages/student/StudyTimer.tsx`, `src/components/student/PlantTimer.tsx` (refactor → `FocusTimer.tsx` with `mode` prop), new `src/components/student/CoffeeTimer.tsx` SVG.

## 3. Real Calculator — full page

- New route `/student/calculator` → `src/pages/student/Calculator.tsx`.
- Full-page calculator UI: display, 0–9, + − × ÷ % . = C ⌫, parentheses, basic scientific row (sin/cos/√/x²) collapsible.
- Pure client-side, no deps (use `mathjs`-free simple parser or `Function` with sanitization).
- Wire the existing "Calculator" tile in Student Tools (StudentMore / StudentHome) to this route instead of the current modal/placeholder.

## 4. New "Connect & Grow" hub on Student Home

Add a new section on `StudentHome.tsx`, placed **just below Student Tools**, titled **"Connect & Grow"** with 3 cards:

1. **Find Study Partner** → existing `/student/study-buddies`
2. **Ranking** → new `/student/ranking`
3. **Community** → existing chat/community tab (`/student/chat?tab=community`)

### Ranking page (`src/pages/student/Ranking.tsx`)
- Top segmented toggle: **My Area** (pin_code match) / **My State** / **All India**
- Ranks **by current study streak** (from `profiles.current_streak` + `study_logs`), tie-break by total focus minutes this week.
- Crown / silver / bronze for top 3, then list with avatar, username, streak 🔥, weekly minutes.
- Highlights "You: rank #N" row.

Data: single query on `profiles_public` view + join on `study_logs` weekly sum, filtered by `pin_code` / `state` when needed. No new tables — just a `ranking_view` SQL view (read-only).

### Streak ↔ Ranking sync
Streak is already updated by the study timer flush logic. Ranking page just reads the same `profiles.current_streak` value, so they stay in sync automatically.

## 5. Study Tracker cleanup
- Remove the embedded focus-timer card from `src/pages/student/StudyTracker.tsx` (it now lives only at `/student/study-timer`).
- Replace with a "Open Focus Timer" CTA button → routes to `/student/study-timer`.
- Both pages share the same `study_logs` source, so weekly/monthly charts already reflect timer sessions.

---

## Technical summary

| Area | Files touched | New files | DB |
|---|---|---|---|
| Subscription | `More.tsx`, `AdminSubscription.tsx`, login redirect in `AuthContext`/router | — | none |
| Study Timer | `StudyTimer.tsx`, refactor `PlantTimer.tsx` | `CoffeeTimer.tsx`, `FocusTimer.tsx` | none |
| Calculator | `StudentMore.tsx`/`StudentHome.tsx` tile link, `App.tsx` route | `Calculator.tsx` | none |
| Connect & Grow | `StudentHome.tsx`, `App.tsx` route | `Ranking.tsx` | 1 SQL view `ranking_view` (read-only) |
| Tracker cleanup | `StudyTracker.tsx` | — | none |

No breaking changes to existing data. One small migration only for the `ranking_view`.

Confirm and I'll build it.
