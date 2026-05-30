# Plan: Offline Mode + Notes/To-Do Switch + Flip-Clock Focus + Filter Fix

## 1. Offline support for Notes & Study Timer 📴

**Goal**: Notes aur Study Timer bina internet ke bhi 100% work karein.

- **Notes** — already localStorage me save hote hain ✅. Bas ensure karunga:
  - Page open ho offline bhi (no network blockers)
  - Toast: "Offline mode — saved locally" jab `navigator.onLine === false`
  - Auto-sync placeholder (notes pure local hi rahenge, koi cloud sync nahi — fast & private)
- **Study Timer** — already localStorage-backed hai. Add karunga:
  - Visible "Offline" pill jab net nahi
  - Timer tick, plant grow, coffee fill — sab offline kaam karega
  - Jab online wapas ho → queued sessions auto-flush (already `flushPending` hai, bas verify)
- **PWA hint**: agar PWA enabled nahi to manifest cache check + ensure routes `/student/notes` aur `/student/timer` offline-shell se accessible hain.

## 2. My Notes me Notes ↔ To-Do List switch 🔁

Header me ek **switch icon** (toggle) add karunga right side me, "New" button ke pehle:

```
[← back]  My Notes 📝  [📝 ⇄ ✅]  [+ New]
```

- Click karne par view switch ho jayega: **Notes** ↔ **To-Do List**
- Active mode `localStorage` me save (`student-view-mode`)
- **To-Do List** features (naya, local-only):
  - Add task (text + optional due date + priority)
  - Checkbox to mark done (strike-through animation)
  - Filter chips: All / Pending / Completed / Today
  - Drag handle for reorder (simple up/down)
  - Delete + edit
  - Same priority colors as notes (low/med/high)
  - Storage key: `student-todos`
- Same search bar + pull-to-refresh works for both

## 3. Focus Timer → Hidden Full-Screen Flip-Clock 🕒

Study Timer page ke **timer section heading ke right** me ek subtle expand/maximize icon (`Maximize2` from lucide). Click karne par:

- Full-screen overlay khulta hai (black bg, immersive)
- **Real-time flip-clock animation**:
  - 2-digit minutes + 2-digit seconds (HH:MM:SS for long sessions)
  - Har digit ek "card" jo top-half flip down karta hai jab number change ho (Framer Motion `rotateX` animation)
  - Smooth 3D perspective effect
- Bottom: phase label (Focus / Break), cycle progress, mini Pause/Resume button
- Exit button (top-right) ya `Esc` key se close
- Wake lock API se screen on rahe (jab supported)
- Pure CSS/Framer animation — no external deps

Same flip-clock kaam karega offline bhi (no API calls).

## 4. Marketplace Filters "no mapped result" fix 🛒

Explore page (`src/pages/student/Explore.tsx`) me filter combine logic me bug investigate karunga. Suspected issues:
- `posterType === 'admin'` filter `adminUserIds` empty hone par sab kuch hide kar deta hai
- City/pin/area `eq` queries case-sensitive ya extra-whitespace fail karte hain
- `priceRange` upper bound 0 hone par sab block

Fix approach:
- Empty filter arrays → skip filter (don't return zero rows)
- City/area: `ilike '%val%'` instead of strict equality
- Admin filter: agar `adminUserIds` load nahi hua to filter skip karein with loading state
- Empty state me **"Clear all filters"** button add karunga so user stuck na ho
- Counter: "X listings · filters active: Y"

## 📁 Files to change / create

| File | Action |
|---|---|
| `src/pages/student/StudentNotes.tsx` | Add view-mode toggle + render To-Do view |
| `src/components/student/TodoList.tsx` | **New** — to-do list component (local storage) |
| `src/pages/student/StudyTimer.tsx` | Add maximize icon + offline pill |
| `src/components/student/FlipClockOverlay.tsx` | **New** — full-screen flip-clock |
| `src/components/student/FlipDigit.tsx` | **New** — single flipping digit card |
| `src/pages/student/Explore.tsx` | Fix filter combine logic + "Clear filters" CTA |

## 🛠 Technical notes

- Flip-clock: Framer Motion `motion.div` with `rotateX: [0, -90]` on top half + `[90, 0]` on bottom half, keyed on digit value via `AnimatePresence`.
- Wake lock: `navigator.wakeLock.request('screen')` inside flip overlay, release on close.
- To-Do storage: `{ id, text, done, priority, dueAt, order, createdAt }[]` in `localStorage['student-todos']`.
- No backend / migration needed. No new dependencies (lucide + framer-motion already in project).

## ✅ Out of scope

- Cloud sync for notes/todos (user wants offline-first, keep it local)
- Payment / pricing changes
- Any other unrelated pages

Approve karo to main implement kar deta hu 🚀
