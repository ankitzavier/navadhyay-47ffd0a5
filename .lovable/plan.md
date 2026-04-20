

## Plan — Confetti finale + Student listing flow rebuild (privacy-first)

Two things in this round:
1. **Confetti burst** on the final "Let's go" button of student onboarding.
2. **Rebuild the student "Create listing" flow** — make it short, fun, step-by-step (Amazon/Flipkart style), and add a **privacy toggle** so girls (and anyone) can hide their address/phone from public view.

---

### A. Confetti on onboarding finale 🎉
- Install `canvas-confetti`.
- In `src/components/student/StudentOnboarding.tsx`, when the user taps "Let's go →" on screen 5:
  - Fire a 2-burst confetti (center + sides), 120 particles, brand colors (navy, gold, white).
  - Then run the existing save + redirect flow.
- Respect `prefers-reduced-motion` — skip confetti if user has it on.

---

### B. Student "Create Listing" — new step-by-step flow

**Why change**: current single long form (`CreateListing.tsx`) scares students off. We'll break it into 4 short "wizard" steps with a progress bar, big tappable choices, and inline guidance — like Flipkart/OLX listing flow.

**New file**: `src/pages/student/CreateListingWizard.tsx` (replaces current `CreateListing.tsx` route).

**Step 1 — What are you listing? 🛍️** (no typing)
Big icon cards, single tap:
- 📚 Book / Notes
- 🪑 Room / Roommate
- 🎓 Tuition / Service
- 🤝 Find study partner

**Step 2 — Quick details ✍️**
Just 3 fields visible at once:
- Title (placeholder examples per category)
- Price (₹) — optional, with "Free" toggle
- Short description (1 line)

**Step 3 — Photo & location 📍**
- Optional photo upload (skippable)
- City + Pin code + Area
- **Privacy toggle (NEW, on by default for safety)**:
  - 🔒 "Hide my exact address — only show area & pin code publicly"
  - 🔒 "Hide my phone number — buyers must message me in chat first"
  - Friendly note: *"Tumhari safety first. Interested log tumhe app ke andar message karenge — phir tum decide karo kya share karna hai."*

**Step 4 — Review & post ✅**
- Preview card exactly as it will appear publicly (with masked address/phone if toggles on).
- Big "Post listing 🚀" button → confetti burst → redirect to `/student/listings`.

**Wizard polish**:
- Progress dots at top (●●●○).
- Back arrow on every step.
- Framer Motion slide between steps.
- "Save & exit" available after step 2 (saves as draft).

---

### C. Privacy in the data layer

- Add 2 columns to `listings`:
  - `hide_address boolean default true`
  - `hide_contact boolean default true`
- Update student-facing listing card components (`StudentListings.tsx`, `LibraryDetail.tsx` if it shows peer listings) to:
  - If `hide_address` → show only `city · area · pin_code`, hide full street address.
  - If `hide_contact` → hide phone, show "Message in chat" button instead (uses existing chat hub).
- Owner of the listing always sees full data.
- Admins (via MasterAdmin) always see full data for moderation — explain in helper text on toggle.

---

### D. Files

| File | Change |
|---|---|
| `package.json` | Add `canvas-confetti` + types |
| `src/components/student/StudentOnboarding.tsx` | Fire confetti before final save |
| `src/pages/student/CreateListingWizard.tsx` (new) | 4-step wizard with privacy toggles |
| `src/App.tsx` | Point `/student/create-listing` route to new wizard, remove old import |
| `src/pages/student/CreateListing.tsx` | Delete (replaced) |
| `src/pages/student/StudentListings.tsx` | Respect `hide_address` / `hide_contact` when rendering cards |
| Migration | Add `hide_address`, `hide_contact` boolean columns to `listings`, default true |

---

### Out of scope (next round if you want)
- Edit-listing wizard (this round = create only; edit still uses old form).
- In-app "report listing" button for safety.
- Auto-blur faces in uploaded photos.
- Saved drafts list page.

