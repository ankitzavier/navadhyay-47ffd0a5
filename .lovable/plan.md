## Goal

Bring the admin and student shells into the same "inner-page" pattern, give every inner student screen a slim back header (with the bottom nav hidden), make the admin "+ Student / Member" card open a chat-and-edit-friendly profile sheet after approval, and switch new member codes to a richer date-encoded format.

---

## 1. Shared inner-page convention

Create a single source of truth so both shells stay consistent.

- New file `src/lib/innerPages.ts`:
  - Export `ADMIN_INNER_PAGES` (current list in `AdminLayout.tsx`).
  - Export `STUDENT_INNER_PAGES` and `STUDENT_PRIMARY_TABS` (the 5 tabs already in `StudentBottomNav.tsx`).
  - Export helper `isInnerPath(pathname, list)` that matches exact path or `path + '/'` prefix (mirrors current admin logic).
- Update `src/components/AdminLayout.tsx` to import `ADMIN_INNER_PAGES` + `isInnerPath` instead of the inline array.
- Update `src/components/StudentBottomNav.tsx` to import `STUDENT_PRIMARY_TABS` and use the same `isInnerPath` so admin and student treat "primary vs. inner" the same way.

## 2. Slim student inner-page header

Add a reusable header so every student inner page (profile, notes, listings, chat, leaderboard, earn, help, privacy, about, study tracker/timer, library detail, listing detail, create-listing, scanner, search-results sub pages, etc.) gets a consistent 48px bar.

- New `src/components/student/StudentInnerHeader.tsx`:
  - Sticky `top-0 z-40 h-12`, `bg-background/95 backdrop-blur`, border bottom.
  - Left: back `ArrowLeft` button → `navigate(-1)`.
  - Center/left text: optional `title` prop.
  - Right slot for optional actions (passed as children).
- Wire it into the student inner pages that currently roll their own header (`StudentMore`, `StudentProfile`, `StudentNotes`, `Leaderboard`, `EarnMoney`, `HelpSupport`, `PrivacyTerms`, `AboutNavadhyay`, `Feedback`, `FAQ`, `InviteFriends`, `LibraryDetail`, `ListingDetail`, `StudentListings`, `StudentChat`, `StudentChatHub`, `StudyTracker`, `StudyTimer`). Replace just the existing back-arrow row, leave page bodies untouched.
- Bottom nav stays hidden on these pages because they're not in `STUDENT_PRIMARY_TABS` (already true).

## 3. Admin: open student profile + chat from the "+ Student" card

Once a membership request is approved (or a member already exists), tapping the member card should open a profile/chat sheet so the admin can edit details and start a conversation.

- In `src/pages/MembershipRequests.tsx` and `src/pages/Members.tsx`:
  - Make each approved-member card clickable.
  - On click open a new shared `MemberProfileSheet` dialog/sheet:
    - **Header**: avatar, name, `unique_code` (copyable), subscription status badge, "Chat" button.
    - **Edit tab**: inline edit of name, phone, batch/shift, subscription type, dues — saves to `members` table (admin RLS already allows update).
    - **Chat tab**: embed the existing 1-to-1 chat thread (reuse the message list/composer from `AdminChat.tsx`) scoped to `sender_id = admin`, `receiver_id = student_user_id`. The "Chat" button in the header switches to this tab.
  - Wire realtime invalidation (already in Members.tsx) so updates reflect instantly.
- New file: `src/components/admin/MemberProfileSheet.tsx` containing the above (uses `Sheet` from shadcn for mobile-friendly slide-up).

## 4. Structured unique-code generator

Replace the current `XXXX-MM-NNNNN` format with: **4-letter library prefix + YY + MM + DD + 3-digit serial** (e.g. `NAVA260504001`).

- New migration replacing `public.generate_member_code`:
  - Prefix: 4 uppercase letters from library name (pad with `X`).
  - Append `to_char(now(), 'YYMMDD')`.
  - Per-library + per-day sequence: `count(*) + 1` of members whose `unique_code` starts with `prefix || YYMMDD`, padded to 3 digits.
  - Total length: 4 + 6 + 3 = **13 chars**, no separators (clean for QR + display).
- Existing `members.unique_code` defaults stay (random fallback) so old members are unaffected; only new inserts get the new format via the RPC call already wired in `Members.tsx` and `MembershipRequests.tsx`.

## Technical notes

- Files added: `src/lib/innerPages.ts`, `src/components/student/StudentInnerHeader.tsx`, `src/components/admin/MemberProfileSheet.tsx`, one new migration for `generate_member_code`.
- Files edited: `src/components/AdminLayout.tsx`, `src/components/StudentBottomNav.tsx`, `src/pages/Members.tsx`, `src/pages/MembershipRequests.tsx`, plus the ~15 student inner pages listed in §2 (header swap only).
- No schema changes beyond the function replacement; RLS unchanged.
- Realtime channels already in place on `members` / `student_memberships` / `messages` — the new sheet just consumes them.

## Out of scope (call out, not building)

- Reworking the chat composer UI itself — we reuse what `AdminChat.tsx` already renders.
- Backfilling old member codes to the new format.
