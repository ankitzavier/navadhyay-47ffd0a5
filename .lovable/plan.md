

## Plan — Type-aware onboarding, Workspace in Admin sidebar, shareable invite links, username chat

Four focused upgrades:

---

### 1. Type-aware onboarding (Library / Coaching / Hostel / PG separate flows) 🎯

Right now `Onboarding.tsx` shows the same fields for every business type. Tailor steps per choice:

| Type | Step 2 — type-specific fields |
|---|---|
| **Library** | Total seats, opening/closing time, hourly + monthly rate, AC/Wifi/Parking |
| **Coaching** | Subjects (chips), Batches (chips with timing), Classes (6th–12th / Drop / UG), Streams (Sci/Com/Arts), monthly fee per batch |
| **Hostel** | Room types (Single/Double/Triple), rent/month, mess included toggle, gender (Boys/Girls/Co-ed), curfew time |
| **PG / Rooms** | Room count, rent/month, food included toggle, sharing type, gender preference |
| **School** | Existing simple flow stays |

- Step 1 (business type picker) and Step 3 (location: city/mohalla/area/pin) and Step 4 (photos) stay common.
- Conditional rendering inside Step 2 — no new pages, no extra routes.
- On submit, library row stores common fields; coaching adds `subjects`/`batches`/`classes`/`streams` (already columns). Hostel/PG insert into `hostels` / `pgs` tables (already exist).

---

### 2. Workspace section in Admin sidebar 🧰

Add a clearly grouped **"Workspace"** section to `AdminSidebar.tsx` with two items:
- **Staff** → `/staff` (existing `StaffManagement.tsx` — names, phones, addresses, internal staff records)
- **Team Access** → `/workspace` (existing `Workspace.tsx` — invite by email, role, login access)

Use `SidebarGroupLabel="Workspace"` to visually separate from the main ops items. Same icons as today (`UserCog` / `Users2`).

---

### 3. Shareable invite link + code (Workspace upgrade) 🔗

Right now invite is email-only. Upgrade `Workspace.tsx` so the owner can also generate a **link + 6-char code** that anyone can use to request access — no email required upfront.

**A. DB migration**
```sql
-- New columns on workspace_members for link/code based invites
ALTER TABLE public.workspace_members
  ADD COLUMN IF NOT EXISTS invite_code text UNIQUE,
  ADD COLUMN IF NOT EXISTS requested_name text,
  ADD COLUMN IF NOT EXISTS requested_phone text,
  ADD COLUMN IF NOT EXISTS requested_role text;

-- Make invited_email nullable now that link-based invites exist
ALTER TABLE public.workspace_members ALTER COLUMN invited_email DROP NOT NULL;

-- Public can read by code (so the join page resolves which workspace)
CREATE POLICY "Public can read invite by code"
  ON public.workspace_members FOR SELECT
  TO anon, authenticated
  USING (invite_code IS NOT NULL AND status = 'pending');

-- Anyone can claim a pending invite by attaching their user_id
CREATE POLICY "Anyone can claim invite by code"
  ON public.workspace_members FOR UPDATE
  TO authenticated
  USING (invite_code IS NOT NULL AND status = 'pending');
```

**B. Owner UI (in `Workspace.tsx`)**
- New top button: **"Generate invite link"** → creates one row with random `invite_code` (6 alphanumeric), `status='pending'`, no email.
- Each generated link card shows: `https://navadhyay.lovable.app/join/<code>`, **Copy** button, **Share** button (Web Share API), **Regenerate**, **Revoke**. Also visible: how many people have requested via that link.
- Pending requests with `requested_name`/`requested_phone` display under each link with **Approve / Reject** actions (Approve sets `status='active'`, role = `requested_role`).

**C. New `/join/:code` page**
- Public route. On open:
  1. Fetch workspace row by `invite_code` → show owner name + library name + "You're invited as Staff/Admin/Viewer".
  2. If not logged in: simple form — **Name, Mobile, Role requested (Staff / Admin / Viewer)**. Click "Continue" → redirects to `/auth?redirect=/join/<code>`. After auth, returns here and auto-claims the row (`invited_user_id = auth.uid()`, fills `requested_*` fields, status stays `pending` until owner approves).
  3. If logged in: same form pre-filled from profile, single click submits the request.
- Second time the same person opens the link they see: "Request submitted — waiting for owner approval" or "You're already a member ✅" (jump to dashboard).

**D. Master Admin → Workspace tab**
- The existing `workspace` tab in `MasterAdmin.tsx` gets the same generator (already lists workspace_members globally — extend with the same "Generate link" + code + pending-requests view). Master can spin up a personal admin invite link for any library and share it.

---

### 4. Username-based 1-to-1 chat ⚡

Today chat requires knowing a userId. Add a friendly entry:

- In `StudentChatHub.tsx` (and `AdminChat.tsx` Primary tab): a **"Start chat with @username"** input at the top of the conversation list.
- On submit → `select user_id from profiles where lower(username) = lower(?)`. If found → navigate to `/student/chat?to=<user_id>` (or `/admin/chat?to=<user_id>`). If not found → toast "No user with that handle".
- Also expose this on `UserProfile.tsx` (`/u/:username`) — already shows the profile, add a prominent **"Message @handle"** button that does the same redirect.

No DB change — uses existing `messages` table + RLS.

---

### 5. Files

| File | Change |
|---|---|
| `supabase/migrations/<new>.sql` | `invite_code`, `requested_*` columns + RLS for code-based join |
| `src/pages/Onboarding.tsx` | Conditional Step 2 fields per business type; insert into `hostels`/`pgs` when type=hostel/pg |
| `src/components/AdminSidebar.tsx` | New "Workspace" group → Staff + Team Access |
| `src/pages/admin/Workspace.tsx` | "Generate invite link" flow; link cards with copy/share/revoke; pending-requests panel with approve/reject |
| `src/pages/admin/MasterAdmin.tsx` | Workspace tab gets the same link generator + pending-requests view |
| `src/pages/JoinWorkspace.tsx` | **(new)** Public `/join/:code` page — name/mobile/role form, redirects through auth, auto-claims row |
| `src/App.tsx` | Register public route `/join/:code` |
| `src/pages/student/StudentChatHub.tsx` | "Start chat with @username" input → username → user_id lookup |
| `src/pages/AdminChat.tsx` | Same "@username" lookup in Primary tab |
| `src/pages/UserProfile.tsx` | "Message @handle" button → opens chat with that user |

---

### Out of scope (next round)
- Per-link expiry / max-uses cap.
- SMS/email notification when a request is approved (in-app notification only).
- Granular per-page permission editor for staff role.
- Group chat by username list.

