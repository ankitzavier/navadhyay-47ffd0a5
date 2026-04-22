

## Plan — Forgot password, remove Admin Requests gate, restructure Admin Chat

Three focused fixes:

---

### 1. Forgot password flow 🔑
Add a complete password reset flow on the existing `Auth.tsx` page:

- **"Forgot password?"** link below the password field on the Login form.
- Clicking it switches the form into a small **Reset mode**: email input + "Send reset link" button → calls `supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/reset-password' })` and shows a toast "Check your inbox".
- New public route **`/reset-password`** → new page `src/pages/ResetPassword.tsx`:
  - Detects `type=recovery` in the URL hash (Supabase magic link).
  - Shows "New password" + "Confirm password" inputs.
  - Calls `supabase.auth.updateUser({ password })` then redirects to `/auth` with a success toast.
- Wired into `App.tsx` as a public route (no auth guard).

---

### 2. Remove Admin Requests gate completely 🚪
Coaching/library owners should self-serve — no master approval to operate.

- **Master Admin sidebar**: remove the **Admin Requests** menu item from `MasterAdmin.tsx` (the verification toggle moves into a new **"Verify Admins"** action inside the existing **Users** section — same toggle, just relocated, since master still needs to bestow the ⭐ verified badge).
- **Auth/Onboarding**: signup as admin already lands them on `/dashboard` (last round set `admin_status='approved'` by default). Remove any remaining "request submitted, please wait" copy in `Auth.tsx` / `RoleSelection.tsx` / `Onboarding.tsx`.
- **`AdminPending.tsx`**: keep file only for explicitly suspended accounts (`is_blocked=true`); remove from any "pending review" code paths.
- The Users tab in MasterAdmin gains a small **⭐ Verify** toggle column for every admin row — single source of truth for the trust badge.

---

### 3. Admin Chat restructure → Primary / Broadcast / Community / Requests 💬
Refactor `AdminChat.tsx` tab order and behavior to mirror the student chat model:

| # | Tab | Icon | Behavior |
|---|---|---|---|
| 1 | **Primary Chat** | `MessageCircle` | Normal 1-on-1 DMs (current "Library" inbox — search any @username, send, receive, real-time). Unchanged core. |
| 2 | **Your Broadcast** | `Megaphone` | Each admin gets one **named broadcast channel** auto-named after their library (e.g. "Aarav's Library · Broadcast"). UI lists members of the channel · "Invite member" button (search @username → adds row to new `broadcast_members` table) · realtime member list (joins/leaves appear live) · composer below sends a message that fans out as a notification + DM to every member. Members can also **self-join** from the student side (next plan). |
| 3 | **Community** | `Users` | Public community feed (existing) + **"+ New community"** sheet so admin can spin up a topic-based community room (writes to `communities` table — already exists). Same as student side. |
| 4 | **Requests** | `Inbox` | Pending membership requests (existing). Unchanged. |

---

### 4. DB migration

```sql
-- Broadcast channels (one per admin, auto-created on first send) + members
CREATE TABLE IF NOT EXISTS public.broadcast_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  library_id uuid,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.broadcast_channels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authenticated can view channels" ON public.broadcast_channels
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Owners manage own channels" ON public.broadcast_channels
  FOR ALL TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

CREATE TABLE IF NOT EXISTS public.broadcast_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid NOT NULL,
  member_id uuid NOT NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(channel_id, member_id)
);
ALTER TABLE public.broadcast_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authenticated can view broadcast members" ON public.broadcast_members
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Members and owners can join/leave" ON public.broadcast_members
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = member_id
    OR EXISTS (SELECT 1 FROM public.broadcast_channels c WHERE c.id = channel_id AND c.owner_id = auth.uid())
  );
CREATE POLICY "Members can leave / owners can remove" ON public.broadcast_members
  FOR DELETE TO authenticated USING (
    auth.uid() = member_id
    OR EXISTS (SELECT 1 FROM public.broadcast_channels c WHERE c.id = channel_id AND c.owner_id = auth.uid())
  );

ALTER PUBLICATION supabase_realtime ADD TABLE public.broadcast_members;
```

---

### 5. Files

| File | Change |
|---|---|
| `supabase/migrations/<new>.sql` | Add `broadcast_channels` + `broadcast_members` tables, RLS, realtime |
| `src/pages/Auth.tsx` | Add "Forgot password?" link + Reset email mode |
| `src/pages/ResetPassword.tsx` (new) | New password form using `supabase.auth.updateUser` |
| `src/App.tsx` | Register `/reset-password` public route |
| `src/pages/admin/MasterAdmin.tsx` | Remove **Admin Requests** sidebar item; move ⭐ Verify toggle into Users tab row actions |
| `src/pages/AdminChat.tsx` | Reorder tabs to Primary / Your Broadcast / Community / Requests; replace generic `BroadcastHub` with new `OwnerBroadcastChannel` (channel auto-create + invite + realtime member list + composer); add `+ New community` sheet to Community tab |
| `src/components/RoleSelection.tsx` / `src/pages/Onboarding.tsx` | Remove leftover "request submitted, awaiting approval" copy if any |

---

### Out of scope (next round)
- Student-side **"Join broadcast"** discovery list (channels exist DB-side, student UI to browse/join in next round).
- Multiple broadcast channels per admin (one channel per admin this round).
- Email/SMS reset code as alternate to magic link.
- Verified application form for admins (master toggle remains the only path).

