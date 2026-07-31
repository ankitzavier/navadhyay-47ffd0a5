## Landing page: Get Started CTA, simpler Hinglish, public Terms, Buy/Sell section

### 1. Big "Get Started" CTA above "Kahaan dhundna hai?"
- In `src/pages/Landing.tsx`, insert a full-width primary button right before the location-mode block (line ~226).
- Style: tall (h-14), rounded-full, `bg-gradient-indigo`, bold text, arrow icon, subtle hover lift.
- Label in simple bold Hinglish: **"Get Started — Free hai"**, with a small line under it: "30 second mein account banao."
- Click → `goToAuth('signup', 'Get Started')` (same handler already used for Sign in).
- Demote current secondary CTA row slightly so hierarchy is clear (Get Started → location buttons → AI search → text links).

### 2. Simpler, bolder Hinglish copy
- Hero sub-lines rewritten shorter and bolder:
  - Accent line: "Dhoondo. Seekho. Kamao."
  - Body: "Library, PG, hostel — poore India mein. Books becho, notes share karo, paisa kamao."
- Section label "Kahaan dhundna hai?" → "Kahaan dhoondna hai?" in slightly larger, bolder type (drop the ultra-wide letterspacing so it reads easily on mobile).

### 3. Terms & Privacy readable before signup
- Today `/student/privacy` is behind the student route guard, so a guest can't open it.
- Add a public route `/privacy` in `src/App.tsx` rendering the existing `PrivacyTerms` page (no guard). The page already hides the student bottom nav when in admin context; it will also hide it for guests.
- Point the landing footer "Privacy" and "Terms" links to `/privacy`.
- Add a small line under the Get Started button: "Sign up karne se pehle **Terms & Privacy** padh lo" with the link to `/privacy`, and the same link on the Auth page above the signup form.

### 4. Easy-to-find "Browse & Sell" section using the referral illustration
- Add a new section on the landing page (placed right after the hero / before "How it works") titled **"Browse karo, Sell karo"**.
- Uses the already-uploaded referral vector (`src/assets/refer-friends.png.asset.json`) as a soft, low-opacity background image inside a rounded card (navy tint overlay so text stays readable), matching the Soft Navy look.
- Two clear actions inside: "Browse Marketplace" and "Sell / List karo" — both route guests to signup, keeping the existing flow.
- Section gets an `id` so it can be reached from the hero text links, and the hero link "Browse libraries" is joined by "Sell something" pointing to it.

### Technical notes
- Files touched: `src/pages/Landing.tsx`, `src/App.tsx`, `src/pages/Auth.tsx` (one link), plus a small new component `src/components/landing/BrowseSellSection.tsx`.
- No backend or business-logic changes; presentation only, all colors via existing semantic tokens.
