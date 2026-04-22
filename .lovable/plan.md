

## Plan — Username in onboarding, gender field, primary chat reorder, founder section private

Six tight fixes based on your message:

---

### 1. Username field added to student onboarding 🪪
In `StudentOnboarding.tsx` Step 2 ("You are?"), add a **Username (@handle)** input directly under the Name field with:
- Live exact-match availability check (debounced 300ms) — same logic already shipped in `StudentProfile.tsx` (`.eq('username', handle)`).
- ✓ Available / ✗ Taken / Checking… chip right under input.
- **Next** button disabled while `taken / invalid / checking`.
- On finish, save to `profiles.username` (lowercased) along with display_name, education_level, etc.
- This guarantees every new student has a working `@handle` from day one (fixes the "username not real-time" issue).

---

### 2. Gender field (Male / Female / Other) for safety 👥
- Add `gender` column to `profiles` table (text, nullable: 'male' | 'female' | 'other' | 'prefer_not').
- New step in `StudentOnboarding.tsx` between Goal and Address: **3 emoji cards** (👨 Male / 👩 Female / ⚧ Other) + "Prefer not to say" link — used for safer matching (e.g. female-only library shifts later).
- Surfaced in `StudentProfile.tsx` edit wizard Step 1 (Personal Info) so users can edit later.
- Read-only chip on profile shows gender icon next to display name.

---

### 3. Chat tab order — Primary Chat first 💬
Reorder tabs in **both** `StudentChatHub.tsx` and `AdminChat.tsx` (via shared `ChatTabBar`) to:

| Order | Tab | Icon | Purpose |
|---|---|---|---|
| 1 | **Chat** | `MessageCircle` | Primary 1-on-1 DMs (current "Library" + "Marketplace" merged into one inbox — no more split, just one normal chat list) |
| 2 | **My Hub** | `Megaphone` | Library broadcasts/announcements — when admin posts, every joined student gets a notification |
| 3 | **Community** | `Users` | Public community feed + **"Create my community"** button (any student can spin up a topic-based community room) |
| 4 | **Requests** | `Inbox` | Membership + listing inquiries (unchanged) |

- `LibraryChatTab` + `MarketplaceChatTab` collapse into one `PrimaryChatTab` (single conversation list across both contexts — already share the same `messages` table and `ConversationList` component, so this is a merge, not a rewrite).
- `My Hub` tab fetches `community_messages` where `type='announcement'` filtered by libraries the student has joined; admin composer in My Hub inserts with `type='announcement'` + `library_id` and triggers a notification fan-out to all members of that library.
- `Community` tab gets a small "+ New community" sheet that creates a row in a new `communities` table (name, description, owner_id, created_at) and posts go into `community_messages` with a new `community_id` column.

---

### 4. My Hub broadcast → notification fan-out 🔔
- When admin posts a `My Hub` announcement, an after-insert client side fan-out (or simple loop) inserts a row into `notifications` for every approved `student_memberships.student_user_id` of that library, so students see the bell light up in real time.
- Notification deep-links to `/student/chat?tab=hub`.

---

### 5. Founder note step is **private to founder only** 🔒
Currently every student sees the "A note from Ankit" step (5/5) in `StudentOnboarding.tsx`. Change to:
- Show this step **only when** `user.email === 'ankitzavier@gmail.com'` (master admin / founder personal account).
- For everyone else, onboarding ends after Step 4 (Address) with a friendly "Welcome to Navadhyay 💙 — Let's go 🚀" success card.
- All other onboarding info (name, username, education, goals, address, gender) stays editable later from `StudentProfile.tsx` edit wizard — no behavior change there.

---

### 6. DB migration

```sql
-- Add gender to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS gender text;

-- New communities table for student-created communities
CREATE TABLE IF NOT EXISTS public.communities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  owner_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authenticated can view communities" ON public.communities FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create their own communities" ON public.communities FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners can update/delete own communities" ON public.communities FOR ALL TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

-- Add community_id to community_messages (nullable; null = global feed)
ALTER TABLE public.community_messages ADD COLUMN IF NOT EXISTS community_id uuid;
ALTER TABLE public.community_messages ADD COLUMN IF NOT EXISTS library_id uuid;
```

---

### 7. Files

| File | Change |
|---|---|
| `supabase/migrations/<new>.sql` | Add `gender` to profiles, create `communities` table + RLS, add `community_id` & `library_id` to `community_messages` |
| `src/components/student/StudentOnboarding.tsx` | Add username field (Step 2) with live check, add Gender step, hide Founder Note step except for founder email, save new fields |
| `src/pages/student/StudentProfile.tsx` | Add Gender select to Edit wizard Step 1; show gender chip in read-only view |
| `src/components/chat/ChatTabBar.tsx` | (already exists) — labels updated by callers; no schema change |
| `src/pages/student/StudentChatHub.tsx` | Reorder tabs to Chat / My Hub / Community / Requests; merge Library+Marketplace into single `PrimaryChatTab`; new `MyHubTab` (announcement feed); upgrade `CommunityTab` with "New community" sheet & community switcher |
| `src/pages/AdminChat.tsx` | Reorder tabs same way; My Hub gets the broadcast composer + notification fan-out on send |

---

### Out of scope (next round)
- Female-only library shift filtering (gender field is added now, filtering UI later).
- Push notifications for My Hub broadcasts (in-app bell only this round).
- Threaded community discussions / community search.
- Migrating existing community messages into specific communities (all stay in global feed).

