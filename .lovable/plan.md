

## Plan — Frictionless admin login + profile auto-fill from onboarding

Two tight fixes:

---

### 1. Admin login → no approval gate from master 🚪
Admins should land on the dashboard immediately after signup/login. No waiting on `ankitzavier@gmail.com` to approve.

- **`App.tsx` route guard**: remove any remaining check that redirects admins to `/admin-pending` based on `admin_status`. Only redirect when `is_blocked = true` (true suspension). Since `admin_status` already defaults to `'approved'` from a previous round, this just cleans up leftover gating logic.
- **`Auth.tsx` / `RoleSelection.tsx` / `Onboarding.tsx`**: strip any "request submitted, waiting for approval" copy or toast still shown to new admins.
- **`AdminPending.tsx`**: only renders for `is_blocked = true` accounts (already partially done — finalize the copy to "Account suspended — contact support" and remove "waiting for master approval" wording).
- Result: admin signs up → role selection → onboarding → dashboard. Zero approval friction.

---

### 2. Onboarding ↔ Profile edit fully synced + auto-filled 🔄
All onboarding fields must persist to `profiles` AND be pre-populated when the user opens Profile → Edit. Edits flow back so onboarding answers are never lost.

**Fields synced both ways** (single source of truth = `profiles` row):

| Field | Column |
|---|---|
| Display name | `display_name` |
| Username (@handle) | `username` |
| Gender | `gender` |
| Current study (class/course) | `class_name`, `course` |
| College | `college_name` |
| Goals / Target | `goals` (text[]) |
| Address | `area` (used as full address line) |
| City | `city` |
| Mohalla / Locality | new column `mohalla` |
| Pin code | `pin_code` |
| Education level | `education_level` |
| Avatar | `avatar_url` |

**Implementation:**

- **DB migration**: add `mohalla text` to `profiles` (everything else already exists — confirmed against the schema above).
- **`StudentOnboarding.tsx`**: 
  - On mount, fetch existing `profiles` row and **pre-fill every field** so a returning user re-entering onboarding sees their previous answers, not blank inputs.
  - On submit, `upsert` the full set of fields above into `profiles` (currently only writes a subset).
- **`Onboarding.tsx`** (admin onboarding): same pre-fill + same upsert pattern for admin-side fields (name, city, pin_code, mohalla, contact, business type already live in libraries).
- **`StudentProfile.tsx` Edit sheet**: 
  - Pull every field above from `profiles` into form state on open.
  - On save, upsert the same fields back. No subset writes — full round-trip so nothing gets dropped.
  - Add the missing **Mohalla** input directly under City (form currently doesn't have it).
- **`UserProfile.tsx`** (admin profile edit): same — pre-fill from `profiles` + write back the same column set so admin edits and onboarding answers stay in lockstep.

---

### 3. DB migration

```sql
-- Mohalla / locality field for hyper-local address
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS mohalla text;
```

---

### 4. Files

| File | Change |
|---|---|
| `supabase/migrations/<new>.sql` | Add `mohalla` column to `profiles` |
| `src/App.tsx` | Remove any leftover `admin_status='pending'` redirect; only `is_blocked` triggers `/admin-pending` |
| `src/pages/AdminPending.tsx` | Final copy → "Account suspended" only |
| `src/pages/Auth.tsx` | Drop "request submitted" toast/copy if present |
| `src/components/RoleSelection.tsx` | Drop any "approval pending" hint |
| `src/components/student/StudentOnboarding.tsx` | Pre-fill from existing `profiles` row; upsert full field set including `mohalla` |
| `src/pages/Onboarding.tsx` | Pre-fill admin onboarding from `profiles`; upsert full field set |
| `src/pages/student/StudentProfile.tsx` | Edit sheet pulls + writes the full field set; add Mohalla input |
| `src/pages/UserProfile.tsx` | Same full pre-fill + upsert for admin profile edit |

---

### Out of scope (next round)
- Pin-code → city/mohalla auto-lookup (manual entry this round).
- Profile change history / audit log.
- Avatar cropper.

