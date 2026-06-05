## Goal

Three tightly related changes for the Master Admin experience:

1. Any **18+ / adult** listing automatically lands in the **Pending** queue and stays hidden from everyone until the master approves it.
2. Every newly registered **library / admin / student** appears in Master Admin **in real time** (no refresh).
3. From the **Users** tab, tapping a student or admin opens a full profile view (name, info, reviews) — verified accounts show a **blue star ⭐ Verified** badge, same badge also shows on library cards.

No changes to student-facing flows beyond rendering the verified badge.

---

## 1. 18+ posts → always pending until approved

### Database (one migration)
- Extend the existing `scan_listing_content()` trigger so it also auto-flags when:
  - `type = '18+'`, OR
  - `'18+'` / `'adult'` is present in `tags`, OR
  - the existing banned-keyword scan matches.
- When flagged it sets `approval_status = 'pending'`, `flagged = true`, `flag_reason = '18+ content — awaiting master approval'`.
- The existing SELECT policy on `listings` already hides non-approved/flagged rows from everyone except the owner and master admin, so once the trigger fires the post is invisible to other users until approved. No policy change needed.
- Backfill: mark any existing `type = '18+'` or tag-includes-18+ rows as pending + flagged so they show up in the queue immediately.

### UI
- `ModerationQueue` already groups pending + flagged together — 18+ posts will appear automatically.
- Add a distinct **red "18+"** chip on the pending card (next to the existing Flag chip) when `type = '18+'` or tag contains `18+`, so the master can spot them at a glance.
- Approve action stays the same: clears `flagged`, sets `approval_status='approved'` → post becomes visible to everyone.

---

## 2. Real-time Users / Libraries / Listings in Master Admin

Master Admin already has a realtime subscription hook, but it does not cover every relevant table. Extend it so the Home overview and Users tab update instantly:

- Subscribe (via a single Supabase channel) to `postgres_changes` on:
  - `libraries` (INSERT / UPDATE)
  - `profiles` (INSERT for new students/admins, UPDATE for verification)
  - `user_roles` (INSERT for new admin approvals)
  - `listings` (INSERT / UPDATE)
- On any event, invalidate the matching React Query keys:
  - `['master-recent-students']`, `['master-recent-admins']`, `['master-recent-listings']`
  - `['master-students']`, `['master-admins']`, `['master-libraries']`
  - `['moderation-pending']`
- Enable the tables in `supabase_realtime` publication if any are missing (libraries, profiles, user_roles).
- Result: when an owner registers a library or a student signs up, the new row appears on the master's Home tab and Users list within ~1 second, and pending admin requests show their badge live.

---

## 3. Users tab → tap-through profile + Verified blue star

### Users tab (already segmented Students / Admins)
Each row becomes tappable and opens a **profile detail sheet** (`<Sheet>` on mobile, side panel on desktop):

- **Header**: avatar, display name, username, **blue-star Verified badge** (reuse existing `VerifiedBadge` component — already renders a `BadgeCheck` icon in `text-accent`; we'll tweak it to `text-sky-500 fill-sky-400/30` so it's clearly blue, with a tooltip "Verified by Navadhyay").
- **Info section**: city, course/class, college, bio, joined date, role chip (Student / Admin / Master), pending-approval badge if applicable.
- **For admins**: list of libraries they own (name + verified badge), with a "View library" link.
- **Reviews section**: pulls from `reviews` table for that user (admins) or reviews authored by the user (students), shown as a simple list with stars + text + date.
- **Master actions** (admins only, shown to master): "Mark verified" toggle (updates `profiles.is_verified` or `libraries.is_verified`), Block, Delete — reusing logic already in `MasterAdmin`.

### Where the blue star appears
- Users tab list rows (next to name) — `iconOnly` variant.
- Profile detail sheet header — full `Verified` pill.
- Library cards on `Home → Latest libraries` and inside `AdminListings` / student `LibraryDetail` (already wired — confirm it renders with the new blue color).

---

## Files

- `supabase/migrations/<timestamp>_pending_adult_and_realtime.sql` — extend `scan_listing_content` trigger; backfill existing 18+ rows; ensure `libraries`, `profiles`, `user_roles` are in `supabase_realtime` publication.
- `src/components/VerifiedBadge.tsx` — switch icon color to blue (`text-sky-500`) and add tooltip text.
- `src/pages/admin/MasterAdmin.tsx`
  - Extend the realtime subscription to the four tables above and invalidate the listed query keys.
  - In the moderation card, render a red **18+** chip when applicable.
  - Make Users tab rows tappable; render the Verified badge next to each name.
  - Add a new `UserDetailSheet` sub-component for the profile drill-down (header, info, owned libraries, reviews, master actions).

## Out of scope

- No changes to listing creation forms, student dashboards, chat, or auth flow.
- No new tables — reuses existing `listings`, `profiles`, `libraries`, `user_roles`, `reviews`.
- No change to the existing Mod tab tabs (Pending / Approved / Rejected) — only the chip and the trigger logic change.
