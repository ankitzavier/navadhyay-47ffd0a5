

## Plan — Master Admin: moderation, requests, coaching wizard, feedback inbox polish

Six tight fixes for the master admin dashboard based on your screenshot + message:

---

### 1. Moderation Queue → tabbed + searchable + auto-approve safe content 🛡️
Currently every listing waits for master approval — at scale (1000s/day) this is impossible. New behavior in `MasterAdmin.tsx` Moderation Queue:

- **Auto-approve by default**: All new listings/libraries publish instantly with `approval_status='approved'`. Only items the auto-scanner flags (`flagged=true` via existing `scan_listing_content` / `scan_library_content` triggers — already catches 18+, drugs, escort etc.) land in the master queue.
- **Tabs (horizontal pill row)** at top of Moderation Queue:
  - **Pending** (flagged, awaiting review)
  - **Approved** (recently approved, last 30d)
  - **Rejected** (rejected with reason)
- **Search bar** above the list: searches by **title**, **description**, **listing code**, and **owner @username** (client-side filter over fetched rows).
- Each row has **Approve / Reject / Delete** buttons. Delete removes the listing entirely (with confirmation).
- Master admin no longer has to approve normal content — only adult/banned-keyword content reaches the queue.

---

### 2. Admin Requests → searchable + verified trust badge ✅
In the **Admin Requests** list (`MasterAdmin.tsx`):
- **Search bar** above the list: search by **name** or **@username** (debounced 200ms client-side).
- Verify toggle (already shipped) now writes `profiles.is_verified=true` (new column).
- Verified admins get a small ⭐ **Verified** badge that shows on **every public surface**: their library card on `/student/explore`, their listings, their chat name, their profile. Drives trust → users can buy/contact verified-only.
- Subscribe to `profiles` row updates so the badge appears in real time everywhere without refresh.

---

### 3. Coaching Center wizard polish 🎓
Improvements to `AddListingWizard.tsx` (4-step → 4-step refined):

| Step | Fields |
|---|---|
| 1 · Category | Coaching / Hostel / PG / School (unchanged) |
| 2 · Identity | **Logo upload** (new — drop into `library-images` bucket), Name, Specialty, Description |
| 3 · **Class & Course** (new) | Multi-select chips: Class 9 / 10 / 11 / 12 / Drop / UG / PG · Stream chips: Science / Commerce / Arts / Engineering / Medical / Other · Free-text "Other course" |
| 4 · Address & Pricing | Address, Pin, City, Locality, Monthly fee, Total seats, **Timing** (open–close time pickers), **Active toggle** (live/paused) |

- Logo stored at `library-images/coaching-logos/<id>.png` and shown as round thumbnail in the listing card.
- Master-created listings auto-mark `verified_by_admin=true` so they show the ⭐ badge from day one.
- New columns added to `libraries` table: `logo_url`, `classes` (text[]), `streams` (text[]), `open_time`, `close_time`, `is_active`, `verified_by_admin`.

---

### 4. Feedback inbox shows real-time student + admin feedback 📬
The **Feedback** sidebar item currently only shows old admin reviews. Refactor to show:
- All rows from `community_messages` where `type='feedback'`, regardless of sender role (student or admin).
- Live updates via `postgres_changes` subscription — new feedback appears in master inbox the moment it's submitted.
- Each row: avatar · @username · role chip (Student/Admin) · ⭐ rating · category · message · timestamp · "Mark resolved" button.
- Search bar on top + filter chips: **All / Bug / Idea / Praise / Other**.

---

### 5. City + role filter on listings tabs 🔍
The existing `ListingFilters.tsx` (Name + Pin + City) gets one more chip:
- **Posted by**: All / Student / Admin (3-state toggle).
- Applied uniformly across Coaching / Hostel / PG / School / Listings tabs in master admin.
- Same filter strip reused in `/student/explore` so students benefit too.

---

### 6. DB migration

```sql
-- Verified trust badge column (single source of truth for the ⭐ tag)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_verified boolean DEFAULT false;

-- Coaching wizard new fields on libraries
ALTER TABLE public.libraries
  ADD COLUMN IF NOT EXISTS logo_url text,
  ADD COLUMN IF NOT EXISTS classes text[],
  ADD COLUMN IF NOT EXISTS streams text[],
  ADD COLUMN IF NOT EXISTS open_time text,
  ADD COLUMN IF NOT EXISTS close_time text,
  ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS verified_by_admin boolean DEFAULT false;

-- Auto-approve safe listings: change default so only flagged items become 'pending'
ALTER TABLE public.listings ALTER COLUMN approval_status SET DEFAULT 'approved';
ALTER TABLE public.libraries ALTER COLUMN approval_status SET DEFAULT 'approved';
```

The existing `scan_listing_content` / `scan_library_content` triggers already flip flagged items back to `approval_status='pending'`, so the safety net stays intact.

---

### 7. Files

| File | Change |
|---|---|
| `supabase/migrations/<new>.sql` | Add `is_verified`, coaching fields on libraries, change default `approval_status` to 'approved' |
| `src/pages/admin/MasterAdmin.tsx` | Moderation Queue tabs + search + delete; Admin Requests search + write `is_verified`; Feedback inbox refactor with realtime + search/filter; mount expanded `ListingFilters` everywhere |
| `src/components/master/ListingFilters.tsx` | Add "Posted by" 3-state chip (All/Student/Admin) |
| `src/components/master/AddListingWizard.tsx` | Add logo upload to Step 2; new Step 3 (Class/Stream chips); add timing + active toggle in Step 4; auto-set `verified_by_admin=true` |
| `src/components/UsernameLabel.tsx` (or new `VerifiedBadge.tsx`) | Render ⭐ Verified chip whenever `profile.is_verified` true; reused on student explore cards, chat, listings |
| `src/pages/student/Explore.tsx` | Show ⭐ Verified badge on coaching/library cards driven by owner `is_verified` |

---

### Out of scope (next round)
- Bulk approve/reject in moderation queue (single-row only this round).
- Logo cropper UI (uploads stay raw).
- Verified application form for admins to "request verification" — for now only master can toggle directly.
- Public verified directory page.

