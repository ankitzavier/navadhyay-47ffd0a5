

## Plan — Bug fixes + Feedback + Profile/Onboarding parity + Admin Chat parity

Six concrete fixes from your message:

---

### 1. FAQ page builds & loads cleanly 📖
- The duplicate FAQ exists in two places (`student/FAQ.tsx` + `student/HelpSupport.tsx`) with different links from More menu — one path lands on a stale page. Consolidate:
  - `HelpSupport.tsx` becomes the single FAQ + Contact page. `FAQ.tsx` re-exports it (so any old `/student/faq` link still works).
  - Verify route is wired in `App.tsx` and the link in `StudentMore.tsx` works.

---

### 2. Add a Feedback section in More 💬
- New page `src/pages/student/Feedback.tsx`:
  - Single screen: 1-5 star rating + "What can we do better?" textarea + optional category dropdown (Bug / Idea / Praise / Other).
  - Submits as a row into `community_messages` with `type='feedback'` (table & RLS already allow user inserts) + a notification to master admin (`ankitzavier@gmail.com`'s user_id) so they see it instantly.
- New route `/student/feedback` in `App.tsx`.
- Add a **"Feedback"** card in `StudentMore.tsx` Support section (above Help & Support).
- Same feedback link surfaced on `StudentProfile.tsx` Support area (right under Help & Support row).

---

### 3. Real-time username availability + parity with onboarding 🔁
- `StudentProfile.tsx` already has live username check (`usernameStatus`), but it sometimes feels stale because the lookup uses `.ilike(handle)` without escaping wildcards. Fix:
  - Use `.eq('username', handle)` (column already lowercased on save) for an exact match, debounce 300ms, and disable the **Save** button while `usernameStatus === 'taken' | 'invalid' | 'checking'`.
  - Show the live status chip (✓ / ✗ / Checking…) right under the input — already partly there, polish copy.
- **Edit-profile structure now mirrors student onboarding** (3 steps: Personal → Education → Address). Same field labels, same icons, same step copy as `Onboarding.tsx`'s student flow so users feel "déjà vu" instead of "different form".
- The profile **read-only view** already shows Class / Course / College / City / Pin — confirmed correct order. We'll just make sure the Edit dialog only shows those exact fields (no extras), and after save the cards refresh immediately via `refreshProfile()` (already wired).

---

### 4. Admin approval flow renamed & surfaced live 🛡️
- The DB already has `profiles.admin_status` ('pending' | 'approved' | 'rejected') and `MasterAdmin.tsx` has an **"Admin Approvals"** sidebar item that lists pending admins and approves them in real time. We'll:
  - Rename the sidebar label from "Admin Approvals" → **"Admin Requests"** (clearer Hindi-friendly term).
  - Add a small **red dot + count badge** on the sidebar item when `pending_count > 0` (driven by an existing query), so master admin sees new requests instantly.
  - Subscribe to `postgres_changes` on `profiles` table filtered to `admin_status=pending` so the list + badge update live without refresh.
  - On approve/reject, the existing notification insert stays — admin gets notified instantly and is unblocked from `/admin/pending`.

---

### 5. Admin Chat UI = Student Chat Hub UI (4 tabs) 💬
Currently `AdminChat.tsx` has only 2 tabs (General / Broadcast). Refactor to mirror `StudentChatHub.tsx`'s 4-tab pattern (same icon row, same sticky header, same conversation list pattern):

| Tab | Admin behavior |
|---|---|
| **Library** (`MessageCircle`) | Direct chats with enrolled students of this library (current "General Chat" content) |
| **My Hub** (`Inbox`) | Library announcements outbox + Broadcast composer (current "Broadcast" tab moves here) |
| **Community** (`Users`) | Read-only feed of `community_messages` so admin sees what students discuss; admin can reply/post too |
| **Requests** (`Inbox`) | Membership requests + listing inquiries directed at this library — replaces the separate "Membership Requests" detour |

- Reuse the exact tab strip JSX/styles from `StudentChatHub.tsx` (extract a small shared `<ChatTabBar>` component into `src/components/chat/ChatTabBar.tsx` so both pages stay in lock-step).
- Mobile + desktop both show the 4 tabs identically to student.

---

### 6. Files

| File | Change |
|---|---|
| `src/pages/student/HelpSupport.tsx` | Tighten FAQ list; add "Contact support" mailto + link to Feedback |
| `src/pages/student/FAQ.tsx` | Re-export `HelpSupport` (single source of truth) |
| `src/pages/student/Feedback.tsx` (new) | Star rating + textarea + category → inserts into `community_messages` + notifies master admin |
| `src/App.tsx` | Add `/student/feedback` route |
| `src/pages/student/StudentMore.tsx` | Add Feedback card in Support section |
| `src/pages/student/StudentProfile.tsx` | Tighten username live check (exact eq, debounce, disable Save when not available); confirm 3-step edit mirrors onboarding |
| `src/pages/admin/MasterAdmin.tsx` | Rename "Admin Approvals" → "Admin Requests"; add live badge; realtime subscription on `profiles` |
| `src/components/chat/ChatTabBar.tsx` (new) | Shared 4-tab strip component |
| `src/pages/AdminChat.tsx` | Refactor to 4-tab layout (Library / My Hub / Community / Requests) using `ChatTabBar` |
| `src/pages/student/StudentChatHub.tsx` | Swap inline tab strip for shared `ChatTabBar` (no behavior change) |

---

### Out of scope (next round)
- Push notifications when new feedback / admin request arrives.
- Admin reply-from-notification deep links.
- Threaded community discussions (this round = flat feed).

