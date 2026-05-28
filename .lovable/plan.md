## What I'll build

### 1. Study Buddies — better discovery
On `/student/study-buddies`:
- Add a **segmented top toggle** with two icons: **Find Partner** (default) and **My Profile** (replaces the small "Join/Edit" button in the header).
- Below the toggle: **search bar** (search by name, goal, subject, city) + a compact **Filters** chip row (City, Pin Code, Subject, Time). Filters apply client-side over the already-loaded buddies list.
- "Join as Study Buddy" becomes a clear **primary CTA card** at the top when the user hasn't created a profile yet, plus the same action in the "My Profile" tab. Editing happens inline on the My Profile tab.
- Empty/loading states use the existing skeleton + EmptyState patterns.

### 2. Study Timer — garden + fully custom time
On `/student/study-timer` (Study mode only; Work/coffee mode is untouched):
- Replace the single plant with a **growing garden floor** under the timer. Every completed **1 hour of focus = +1 rose tree** added to the garden row. As hours grow (1h, 2h, 3h…) the garden fills left-to-right and wraps to a 2nd row after 6 trees. Each new tree pops in with a Framer Motion scale/fade.
- Streak indicator: small "🔥 +1 streak" badge appears next to the newest tree when a focus block completes.
- **Custom timer** — remove fixed 25/5 etc. Replace the focus slider with **direct numeric inputs**: Focus min (1–180), Break min (0–60), Cycles (1–10). Plus quick presets row (25/5, 45/15, 50/10, 90/20, Custom). User-entered values are saved per-mode in `localStorage`.

### 3. Chat → Community tab = "Coming Soon"
In `src/pages/student/StudentChatHub.tsx`, the **Community** tab renders a centered "Community — Coming Soon 🚧" empty state with a short copy line and a disabled CTA. List queries for that tab are skipped.

### 4. Admin desktop — remove "Add App"
On `src/pages/admin/ManageEarnApps.tsx`, remove the **"+ Add App"** button from the header (and the corresponding editor open path). Master Admin still manages earn apps from `/master-admin`, so admins lose only the create entry point on this page; existing rows remain editable/toggleable (or we can make the page read-only — please confirm if you'd prefer that).

## Out of scope
- No DB / schema changes.
- No changes to Work (coffee) timer animation or to ranking/leaderboard.
- No backend changes for Community — purely a "coming soon" placeholder.

## Files touched
- `src/pages/student/StudyBuddies.tsx` — toggle, search, filters, inline editor
- `src/pages/student/StudyTimer.tsx` — garden render, custom-minute inputs, presets
- `src/pages/student/StudentChatHub.tsx` — Community tab placeholder
- `src/pages/admin/ManageEarnApps.tsx` — remove Add App button