## Goal

Four things: (1) new brand line + Hinglish care line on the landing page, (2) Navadhyay AI search that shows real results instead of bouncing to login, (3) a nicer single-step launch popup, (4) hide QR-attendance UI from students who aren't library members, plus a cleaner desktop layout for Marketplace/Home.

---

## 1. Landing page copy & hero

- Tagline under the logo/eyebrow: **"Navadhyay — tumhara safar, humara saath"** with sub-line *(Find, learn, earn — all in Navadhyay)*.
- Replace the current hero paragraph with the care line: **"Library, PG, hostel dhoondo India mein kahin bhi — books becho, notes share karo, paisa kamao."**
- Keep the "Kahaan dhundna hai?" block but tighten it: one heading line, location buttons, then the AI bar directly under it (no competing CTA rows).
- Trim duplicated section headings so each section is one clean line + one sub-line (currently "How it works" appears twice — the `HowItWorksStrip` strip and the `#how` section; merge into one).

## 2. Ask Navadhyay AI — show results inline

Today `AISearchBar` just stores the query and redirects to `/auth`.

Change to:
- On submit, call the existing `navi-chat` backend function with the query.
- Render an inline results panel under the search bar: AI one-line answer + up to 6 real matched cards (listings / libraries / PGs / hostels) with image, title, city/pincode, price.
- Cards are clickable → sends guest to sign-in, signed-in users straight to the detail page.
- Loading state = skeleton cards; empty state = friendly "kuch nahi mila, try another pincode".
- Public/guest reads use only the safe columns already defined in `dbColumns.ts` (no contact/phone fields).

## 3. Launch popup — one step, better looking

Rework `LaunchBanner`:
- Single step only (no multi-screen): gradient header strip, rocket badge, headline **"Navadhyay is live — 30 June"**, the new tagline as sub-copy, then one primary **Continue** button and a small text link **Give feedback**.
- Rounded-2xl card, hairline border, soft shadow, matching the Soft Navy style; fully mobile-safe padding.
- Same dismiss + localStorage behaviour.

## 4. Student sections — show only what's relevant

- QR attendance entry points (scanner tab tile, home QR card, "Mark attendance" prompts) render **only** when the student has an active library/coaching membership.
- Non-members instead see a "Join a library to unlock attendance" card that links to discovery.
- Library-specific widgets (seat status, attendance streak, billing) move into a dedicated "My Library" section so the general student home stays universal.

## 5. Desktop layout cleanup

- **Marketplace (`Explore`)**: hide the left nav rail on desktop (`hideLeftRail`), use a clean 3-column split — filters row on top, wide feed grid in the middle, right rail for tips/earn. Grid becomes even `lg:grid-cols-3` cards with consistent height, one-line title, one-line meta.
- **Feed ordering**: score items by recency + verified + has-image + distance-to-pincode so good listings surface first, instead of plain `created_at`.
- **Headings**: every section header becomes a single line (title) + optional muted sub-line; remove the current multi-line stacked headings.

---

### Technical notes

- Files touched: `src/pages/Landing.tsx`, `src/components/landing/AISearchBar.tsx` (+ small results component), `src/components/LaunchBanner.tsx`, `src/pages/student/Explore.tsx`, `src/components/student/StudentDesktopShell.tsx`, `src/pages/student/StudentHome.tsx`, `src/components/StudentBottomNav.tsx`.
- No schema changes; AI search reuses the existing `navi-chat` function and safe column lists.
- All colors stay on existing semantic tokens (no hardcoded hex).
