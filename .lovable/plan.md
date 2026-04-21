

## Plan — Master Admin polish: Workspace, Add Coaching wizard, filters, verified badge

Six fixes for the master admin area based on your message:

---

### 1. Workspace = real-time entry in master admin sidebar 🏢
- The `Workspace` page already exists at `/workspace` but is buried under admin sidebar. Add it as a **first-class item in the Master Admin slide panel** (`MasterAdmin.tsx` left rail) with `Users2` icon.
- Live count badge (number of active workspace members) using `postgres_changes` subscription on the `workspace_members` table — same pattern as the Admin Requests badge we just shipped.

---

### 2. Remove "Share / People" from Admin sidebar 🚫
- The regular Admin sidebar (`AdminSidebar.tsx`) currently shows a "Workspace" / People entry. Remove it — workspace management is master-admin-only now.
- Also remove the "Admin Access Code" field from `Settings.tsx` (no longer needed since master approves admins directly).

---

### 3. "Add Coaching Center" → 4-step wizard 🎓
Replace the cramped single-form dialog (your screenshot) with a 4-step bottom-sheet stepper, same pattern as the Add Student wizard:

| Step | Fields |
|---|---|
| 1 · Category | Coaching / Hostel / PG / School radio cards |
| 2 · Specialty & Identity | Coaching name *, specialty (JEE/NEET/UPSC/SSC/Other), short description |
| 3 · Address | Full address, **Pin code**, **City**, area/locality |
| 4 · Pricing & Reviews | Monthly fee, total seats, optional Google Reviews link, Google Maps link |

- Sticky Back / Next CTA, only step 1 + name required to save.
- Lives inside `MasterAdmin.tsx`'s "Add Coaching Center" button (and reused for Hostel / PG / School from the same picker).

---

### 4. Discovery filters — name + pin + city 🔍
- On the master-admin **Listings / Coaching Centers** tab, add filter chips above the list: free-text **Name** search, **Pin code** input, **City** input.
- Filters are client-side over the already-fetched list (no extra DB cost). Applies to coaching, hostel, PG, school tabs uniformly.

---

### 5. Rename "Admin Reviews" → "Feedback" + auto-approve listings 💬
- In `MasterAdmin.tsx` sidebar, rename the "Admin Reviews" / review moderation item to **"Feedback"** so it matches the new student feedback inbox.
- Listings (coaching/hostel/PG/school) created by master admin auto-publish (`status = 'approved'`). Master only steps in when a listing is **flagged** by AI moderation or user reports — that's the only queue shown under Feedback → "Needs review" tab.

---

### 6. Admin Requests row polish + verified badge ⭐
- In the **Admin Requests** list (`MasterAdmin.tsx`):
  - Each row shows only **Name + Email** on the left (remove the extra metadata clutter).
  - **Verify toggle** moves to the right side as a slide switch.
  - When admin is verified, a **small ⭐ "Verified" tag** appears next to their name in real time (subscribe to `profiles` row updates filtered by that user_id).
- Filter chips above the list: search by **Name**, search by **Position/Role**.

---

### 7. Files

| File | Change |
|---|---|
| `src/pages/admin/MasterAdmin.tsx` | Add Workspace sidebar item with live badge; rename "Reviews" → "Feedback"; refactor Admin Requests rows (Name+Email, slide toggle, ⭐ verified tag, name/position filters); wire 4-step Add Coaching wizard |
| `src/components/AdminSidebar.tsx` | Remove "Workspace" / People entry |
| `src/pages/Settings.tsx` | Remove "Admin Access Code" field from wizard |
| `src/components/master/AddListingWizard.tsx` (new) | 4-step stepper (Category → Specialty → Address → Pricing/Reviews), reused for Coaching/Hostel/PG/School |
| `src/components/master/ListingFilters.tsx` (new) | Reusable Name + Pin + City filter strip |
| `src/pages/admin/Workspace.tsx` | Tighten header so it fits inside MasterAdmin shell when opened from sidebar |

---

### Out of scope (next round)
- Bulk approve / reject for admin requests.
- Map picker for listing address (still text-only this round).
- Workspace member roles editor.

