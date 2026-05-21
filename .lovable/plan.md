# Landing page rebuild — premium, animated, AI-first

## What changes (top to bottom)

### 1. Hero section — full rebuild
- **New headline (Cormorant display, balanced)**: "Your study seat. Your side income. **One app.**"
- **Marker-scribble erase animation** on the highlighted word ("One app.")
  - SVG `<path>` of a hand-drawn highlighter strip sits over the word
  - On mount, `pathLength` animates from 1 → 0 (left → right wipe) using framer-motion
  - Word underneath fades from muted → full color as patti erases
  - Repeats every ~6s on loop, so user always sees the effect
- **Sub-headline**: short Hinglish line — "Library dhundo, seat book karo, aur free time me kamao."
- **AI Search Bar (replaces the static "Open app" CTA as primary focal point)**
  - Rounded pill input: `Ask Navadhyay AI — "PG near Patna 800001 under ₹4000"`
  - Sparkles icon left, send button right (gradient-indigo)
  - On submit → toast "Taking you in…" → navigates to `/auth` with the query saved to `localStorage` (`pending_ai_query`) so post-login we can route to Explore with prefilled search
  - Secondary ghost links below: "Sign in · Browse libraries · For owners"
- **3 rotating mini characters** (right column on desktop, below search on mobile)
  - Replace the single `hero-students.jpg`
  - Three small SVG/Lottie-style scenes that cycle every 3.5s with framer-motion AnimatePresence (fade + slight slide):
    1. **Student** — reading at a desk, lamp glow pulse
    2. **Library owner** — standing by a seat grid with a QR badge
    3. **PG owner** — holding a "Room available" sign
  - Each scene gets a one-line caption that swaps with it ("For students" / "For library owners" / "For PG & coaching owners")
  - Built as inline SVG components with simple keyframe animations (no external Lottie dependency)

### 2. Structure (re-ordered for clarity)
```
1. Sticky masthead (logo, Sign in, Open app)
2. HERO — headline + marker erase + AI search + rotating characters
3. Trust strip — animated counters (Libraries · Students · Cities)
4. "How it works" — 3 steps with marker underlines (Find → Book → Earn)
5. For Students — feature spread (discovery, marketplace, study tools)
6. For Owners — 4-card grid (QR attendance, analytics, seat map, billing)
7. AI helper preview — screenshot of in-app AI chat with sample Q&A
8. Closing chapter — REBUILT (see #4 below)
9. Footer with hidden Shield icon (master admin) — keep as-is
```

### 3. Floating AI chat icon (global on landing)
- Bottom-right floating button, `bg-gradient-indigo`, `shadow-luxe`, MessageCircle icon with a soft pulsing ring
- Sits above LaunchBanner z-index conflicts (z-50)
- Tap → opens a bottom sheet (mobile) / popover (desktop) with the same AI input as hero; submit routes to `/auth` with query saved
- Tooltip on first 4 sec: "Ask anything →"
- Hides when user scrolls past the hero AI bar (so it doesn't duplicate), reappears after scrolling past the features

### 4. Closing "next chapter" section — new feeling
- Drop the current purple gradient text block
- New treatment: **dark canvas** (`bg-primary` in light mode flips to deep indigo), with a single line in serif:
  - "Turn the page." then beneath in smaller Karla: "Your next chapter opens here."
- Same **marker-erase** effect over "Turn the page." — but reversed direction (right → left) so it feels like a different beat from the hero
- Single CTA pill: "Start reading →" (goes to /auth)
- Subtle animated noise overlay + slow-drifting indigo glow blobs for premium feel
- No purple gradient text anywhere (user disliked it)

### 5. Heading text cleanup
- Remove generic phrasing like "Find your library." / "Volume I · Issue 01" masthead
- Replace eyebrows with concrete value props: "Discovery", "Earning", "Study tools", "For owners"
- Every section heading is short (3–5 words), serif, with one marker-erase accent word

## Technical details

**New files**
- `src/components/landing/MarkerErase.tsx` — wraps any text node, paints SVG highlighter strip over it, animates `pathLength` on a loop (props: `color`, `direction`, `loop`)
- `src/components/landing/RotatingCharacters.tsx` — AnimatePresence cycler with 3 inline SVG scenes + captions
- `src/components/landing/AISearchBar.tsx` — pill input with sparkles + send, stores query to localStorage, navigates to `/auth`
- `src/components/landing/FloatingAIButton.tsx` — bottom-right FAB with bottom-sheet/popover
- `src/components/landing/scenes/SceneStudent.tsx`, `SceneLibraryOwner.tsx`, `ScenePgOwner.tsx` — small animated SVG illustrations (pure SVG + framer-motion, no external assets so it stays lightweight)

**Edited**
- `src/pages/Landing.tsx` — replace hero, restructure sections, drop `heroImg` import, drop "Volume I · Issue 01" masthead, swap closing section
- `src/index.css` — add `.marker-stroke` utility (stroke style for the SVG patti)

**Kept untouched**
- Auth flow (`goToAuth` helper stays, just wired to new buttons + AI submit)
- Hidden Shield → master admin in footer
- LaunchBanner, NotificationBell, all other app pages

## Out of scope (will not touch)
- Real AI backend wiring — the AI search just routes to /auth with the query saved; we can wire it to the existing `ai-chat` edge function in a follow-up if you want actual responses on landing
- Other pages (Auth, StudentHome, etc.) — only Landing rebuild this round

## Open follow-up (optional)
If you want the landing AI bar to **actually answer** (not just redirect), I can wire it to a new public edge function `landing-ai` that gives a one-shot answer with a "Sign in to continue" CTA below. Tell me and I'll add it in the next pass.
