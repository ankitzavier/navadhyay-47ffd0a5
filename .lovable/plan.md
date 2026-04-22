

## Plan — Coaching Step 4 polish, instant publishing, slide-panel-only nav, frictionless admin login

Four focused fixes:

---

### 1. Coaching wizard Step 4 → richer Pricing & Schedule 💰
Refine the existing Step 4 in `AddListingWizard.tsx` (Address & Pricing) into a more useful **Step 4 · Pricing & Schedule** + new **Step 5 · Links & Map**:

**Step 4 — Pricing & Schedule**
- Monthly fee (₹) + Total seats (existing)
- **Batches list** (new): repeatable rows of `{ batch_name, start_time, end_time, fee }` — e.g. "Morning JEE 6–9 AM ₹3000". Add / remove rows. Stored in existing `libraries.batches` jsonb column (already exists).
- **Open / Close time** pickers (already shipped — moves from generic "timing" into this group).
- **Active toggle** (live/paused).

**Step 5 — Links & Map (new)**
- Google Maps link (paste URL — stored in existing `libraries.google_maps_link`).
- Google Reviews link (existing `listings.google_review_link` pattern, add `google_review_link` column to `libraries`).
- Website (existing `libraries.website`).
- Optional contact phone.

Stepper grows to **5 steps** total: Category → Identity → Class & Course → Pricing & Schedule → Links & Map. "Save" button only on the last step.

---

### 2. Moderation Queue → truly real-time + visible to students 📡
Currently the master moderation queue refetches only on tab change. Two fixes:

- **Real-time subscription** in `MasterAdmin.tsx`: subscribe to `postgres_changes` on `libraries` and `listings` filtered by `flagged=true` so newly flagged items pop in/out of the master Pending tab instantly without refresh. Approved/rejected items move tabs live too.
- **Student-side visibility**: since default `approval_status` is now `'approved'`, every safe listing already shows up instantly on `/student/explore`. Add a small **"Under review"** chip on listing cards where `approval_status='pending'` and `flagged=true` so students see a transparency signal (item is being checked, not silently hidden). Owner of the listing also sees a yellow banner on their own card.

---

### 3. Slide-up sheets stay **inside** the slide panel 🎛️
The "Add Listing" wizard currently opens as a full-screen `Dialog` that escapes the master admin slide panel (Sheet). Fix:

- Wrap `AddListingWizard.tsx` content in a nested `Sheet` with `side="bottom"` that mounts inside the master admin's existing right-side `Sheet` content rather than as a top-level portal — keeps the slide-up animation contained within the admin panel.
- Same treatment for `ListingFormDialog` and any other dialog opened from inside the master panel.
- Result: when master clicks "+ Add Coaching" inside the slide panel, the wizard slides up from the bottom of the panel instead of taking over the whole screen.

---

### 4. Admins skip approval gate at login → straight to dashboard 🚪
Currently admins land in `AdminPending.tsx` until master flips `profiles.admin_status='approved'`. Change to **post-login frictionless flow**:

- On signup, set `profiles.admin_status='approved'` by default for the admin role (no waiting). The "verified" trust signal is now a **separate** axis (`profiles.is_verified` ⭐ badge) — admins can use the dashboard immediately, but only verified ones get the public ⭐ tag.
- Remove the `AdminPending` route gate from `App.tsx` for normal admins; keep the route only as a deep-link target for the rare manually-suspended account (`admin_status='rejected'` or `is_blocked=true`).
- Real-time: if master toggles `is_verified` while admin is logged in, badge appears instantly via existing profile subscription — no logout/login needed.
- Master Admin still sees every admin in **Admin Requests** list with the Verify slide toggle (so verification stays discretionary), but admins are no longer blocked from working while waiting.

---

### 5. DB migration

```sql
-- Google review link on libraries (parity with listings)
ALTER TABLE public.libraries ADD COLUMN IF NOT EXISTS google_review_link text;

-- Default new admins to "approved" so they reach the dashboard immediately
ALTER TABLE public.profiles ALTER COLUMN admin_status SET DEFAULT 'approved';
-- Backfill existing pending admins (verification stays opt-in via is_verified)
UPDATE public.profiles SET admin_status = 'approved' WHERE admin_status = 'pending';
```

---

### 6. Files

| File | Change |
|---|---|
| `supabase/migrations/<new>.sql` | Add `google_review_link` to libraries; default `admin_status='approved'`; backfill pending admins |
| `src/components/master/AddListingWizard.tsx` | Split Step 4 into Step 4 (Pricing & Schedule + Batches editor + Active toggle) and new Step 5 (Maps / Reviews / Website / Phone). Save only on Step 5 |
| `src/pages/admin/MasterAdmin.tsx` | Add real-time `postgres_changes` subscription on `libraries` + `listings` flagged rows; mount AddListingWizard inside the slide panel (nested bottom Sheet) |
| `src/pages/student/Explore.tsx` | Show "Under review" chip on cards where `flagged=true` and `approval_status='pending'`; same chip on owner's own listings as a yellow banner |
| `src/App.tsx` | Remove blanket admin-pending gate; admins go straight to `/dashboard`. Keep `/admin-pending` route only for `admin_status='rejected'` or `is_blocked=true` |
| `src/pages/AdminPending.tsx` | Repurpose to "Account suspended" view (only shown when explicitly rejected/blocked) |

---

### Out of scope (next round)
- Bulk batch import from CSV.
- In-app Google Maps embed (still link-only this round).
- Per-batch enrolment counts.
- Rejected-admin appeal flow.

