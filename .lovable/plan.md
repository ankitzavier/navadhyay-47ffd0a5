## Goal
Three focused upgrades on the student side:
1. Replace static Lucide icons on Home & bottom nav with **animated SVG vectors** (using existing `AnimatedVector` pattern).
2. Rebuild **ChatHub mobile UI** to feel WhatsApp-style (compact header, sticky tabs, message-thread bubbles already done).
3. Replace the floating **`+`** button with an **AI Assistant FAB** (primary, large) + small `+` attached for create-listing.

No DB or backend changes. All work is presentation-layer + one new edge-function call (reusing existing `ai-chat` function).

---

## 1. Animated icons across home

**New vectors needed** (add to `src/components/vectors/index.tsx`, follow existing `motion.path` + `drawTransition` pattern, use `currentColor` so existing `text-accent`/`text-blue-600` classes still tint them):

- `VecPencil` — Notes & Books (pencil drawing a line)
- `VecDoor` — Room Rent (door swinging open)
- `VecTool` — Service (wrench rotating slightly)
- `VecNote` — sticky-note (page fold animates)
- `VecChat` — chat bubble with typing dots
- `VecTimer` — clock with sweeping hand
- `VecCommunity` — three avatar circles popping in
- `VecHome` — house outline + roof draw-in (for bottom nav Home)
- `VecCompass` — Discover (needle rotating)
- `VecHub` — open book (already have `VecBook` — reuse)
- `VecDots` — More (3 dots bouncing)

**Wire them up**:
- `src/pages/student/StudentHome.tsx` — replace `icon: BookOpen` etc. in `categories`, `sellEarnItems`, `studentTools` arrays with the new vector components. Render `<Icon className="w-6 h-6" />` instead of the lucide pattern.
- `src/components/StudentBottomNav.tsx` — swap `Home/Search/ScanLine/BookOpen/MoreHorizontal` for animated counterparts. Scanner stays as the prominent center button (keep `VecScan` already in vectors file).

Existing `BROWSE` row already uses `VecBook/VecHouse/VecBed/VecCap` would also fit — for consistency we move those into `categories` too.

---

## 2. ChatHub WhatsApp-style polish

`src/pages/student/StudentChatHub.tsx`:
- **Header** — single row: back arrow + "Chats" title + search icon (right). Drop the extra padded second row.
- **Tabs** — convert pill row into thinner sticky segmented strip (`h-10`, underline-on-active instead of full pill fill). Sticky just below header.
- **Conversation list** — full-bleed rows (remove the `p-4` outer padding, use `divide-y divide-border/40`), 14px avatar gap, time top-right, unread badge bottom-right, single-line preview.
- **Empty states** — already exist, just smaller illustration.
- Inside DM view: no second header bar (already handled by `isFocusedDM`), keep input docked at bottom with `pb-[env(safe-area-inset-bottom)]`.

---

## 3. AI Assistant FAB (replaces `+`)

Rewrite `src/components/FloatingChatButton.tsx`:
- Big circular **AI button** (56×56) bottom-right, gradient bg, `Sparkles` icon, gentle pulse ring.
- Small **`+` chip** (28×28) sitting on its top-left corner, opens `/student/create-listing` (preserves old behavior).
- Tap AI button → opens a bottom-sheet chat panel (reuse the existing `FloatingAIButton.tsx` UX in `src/components/landing/`, but with student-specific system prompt).

**New file**: `src/components/student/StudentAIAssistant.tsx`
- Bottom-sheet dialog with chat thread + suggestion chips:
  - "Find me a library under ₹800"
  - "Best PG in my city"
  - "Explain photosynthesis"
  - "Help me make a study plan"
- Calls existing `supabase/functions/ai-chat` edge function (already deployed) with a system prompt focused on study help + Navadhyay discovery guidance.
- Markdown rendering via `react-markdown` (already in project).
- If AI returns a suggested route (e.g. "/student/search?type=library"), surface a "Open" button.

`StudentHome.tsx` keeps `<FloatingChatButton />` import — file is just rewritten.

---

## Technical notes (for reference)

- Vectors use `viewBox="0 0 48 48"` and `currentColor` — drop-in compatible with existing tile color classes.
- No package installs.
- Edge function `ai-chat` already supports streaming SSE; reuse the streaming pattern from `FloatingAIButton.tsx`.
- Bottom nav animated icons must still respect `useScrollDirection` hide/show and active color via `currentColor`.
- AI FAB hides itself when keyboard/DM is open (use existing `isStudentPrimaryTab` check from `innerPages.ts`).

---

## Files touched

Created:
- `src/components/student/StudentAIAssistant.tsx`

Edited:
- `src/components/vectors/index.tsx` (add ~11 new animated vectors)
- `src/components/FloatingChatButton.tsx` (AI primary + small `+`)
- `src/components/StudentBottomNav.tsx` (animated icons)
- `src/pages/student/StudentHome.tsx` (swap tile icons in 3 rows)
- `src/pages/student/StudentChatHub.tsx` (header + tabs + list polish)
