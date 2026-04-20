

## Plan — Listing detail page + AI photo magic + Plant timer polish

Three things in this round:

1. **Real product detail page** for every student listing (click card → full page with title, description, gallery, contact CTA).
2. **AI-powered photo upload** in the Create Listing wizard — auto-generate title + description from the photo, allow up to 3 images.
3. **Study timer growing-plant flow** — fix multiple plant stages with a 2-hour achievement milestone, smoother red-rose final bloom.

Also fixes the current build error (missing `ModerationQueue`, `AdminApprovalsList`, `SettingsPanel`) so the app compiles.

---

### A. Fix build error first 🛠️

`MasterAdmin.tsx` references 3 components that don't exist yet. Add them inline in the same file (keeps scope tight):

- **`ModerationQueue`** — fetches `listings` + `libraries` where `approval_status='pending'` OR `flagged=true`. Each card: image, title, owner, full text, ✅ Approve / ❌ Decline buttons. Decline opens a small dialog with preset reasons → writes `rejection_reason`, sets `approval_status='rejected'`, drops a row in `notifications` for the owner. Flagged-only filter chip.
- **`AdminApprovalsList`** — fetches `profiles` where `role='admin'` AND `admin_status='pending'`. Approve → `admin_status='approved'` + notification. Decline → `admin_status='rejected'` + reason.
- **`SettingsPanel`** — single input bound to `app_settings.admin_access_code` with Save + Rotate (random 6-digit) + Clear buttons.

---

### B. Listing detail page 📄

Currently tapping a student listing card does nothing meaningful. Add:

- **New route** `/student/listings/:id` → new page `src/pages/student/ListingDetail.tsx`.
- **Layout**:
  - Top: back button + share + report (3-dot menu).
  - Image gallery (swipeable, up to 3 photos via embla-carousel that's already in deps).
  - Title (big), category badge, price.
  - Full description (no clamp).
  - Location chip: `area · city · pin code` (respects `hide_address`).
  - Posted by → username + avatar (tap → seller profile).
  - **Sticky bottom bar**: "Message in chat" (always) + "Call" button (only if `hide_contact=false`).
- Wire `StudentListings.tsx` cards: clicking opens this detail page.
- RLS: only show if `approval_status='approved'` OR `user_id = auth.uid()`.

---

### C. AI photo magic in Create Listing ✨

In `CreateListingWizard.tsx` step 3:

- **Up to 3 photos** (replace single image with array `image_urls text[]`):
  - Migration: add `image_urls text[]` to `listings`. Keep old `image_url` as fallback for existing rows.
  - Show 3 upload slots in a row; tap to add, X to remove.
- **"✨ Auto-fill from photo" button** below the first uploaded photo:
  - New edge function `ai-listing-helper` calls Lovable AI Gateway (`google/gemini-2.5-flash`, multimodal) with the image URL.
  - Returns `{ title, description, suggested_category }` via tool calling.
  - On click → loads → pre-fills step 2 fields (user can still edit).
  - Friendly toast: "AI ne dekha — ye details theek hain?"
- Camera mode: existing `<input type="file" accept="image/*" capture="environment">` stays, just supports multiple now.

Edge function: `supabase/functions/ai-listing-helper/index.ts`. `verify_jwt = true`. Returns `{title, description, category}`.

---

### D. Study timer plant flow 🌱

Current timer: 45/5 Pomodoro with single growing plant. Upgrade:

- **Fixed 2-hour total session** = 4 cycles of 25 min focus + 5 min break (configurable later).
- **Plant stages** (CSS/SVG, no extra deps):
  - 0–25%: 🌱 sprout
  - 25–50%: 🌿 small plant with 2 leaves
  - 50–75%: 🌳 bigger plant with branches
  - 75–99%: 🌹 rosebud forming
  - 100%: 🌹 **red rose blooms** with confetti burst + haptic + "2 hour achievement unlocked!" badge
- Smooth Framer Motion transitions between stages.
- Each completed 2-hour session adds 1 to `study_sessions` count → milestone badges (5, 10, 25, 50 sessions).
- Pause/resume with persistent state in `localStorage` so refresh doesn't reset.

File: edit `src/pages/student/StudyTracker.tsx` (timer lives here).

---

### E. Files

| File | Change |
|---|---|
| `src/pages/admin/MasterAdmin.tsx` | Add inline `ModerationQueue`, `AdminApprovalsList`, `SettingsPanel` → fixes build |
| `src/pages/student/ListingDetail.tsx` (new) | Full detail page with gallery + sticky CTA bar |
| `src/pages/student/StudentListings.tsx` | Cards become `<Link to={`/student/listings/${id}`}>` |
| `src/App.tsx` | Add `/student/listings/:id` route |
| `src/pages/student/CreateListingWizard.tsx` | 3-photo grid, ✨ AI auto-fill button, save `image_urls[]` |
| `supabase/functions/ai-listing-helper/index.ts` (new) | Vision call to Lovable AI, returns title/desc/category |
| `supabase/config.toml` | Register `ai-listing-helper` function with `verify_jwt = true` |
| Migration | Add `image_urls text[]` to `listings` |
| `src/pages/student/StudyTracker.tsx` | New 2-hour flow, 5-stage plant, rose bloom finale |

---

### Out of scope (next round if you want)
- Editing existing listings via wizard
- AI image enhancement / background removal
- Social share preview cards (OG tags) for listing detail
- Custom session length picker (1 hr / 2 hr / 4 hr)

