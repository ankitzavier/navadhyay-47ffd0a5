## Bhai, ek-ek karke fix karunga — yeh raha plan

### 1. Chat header cleanup (image 1)
**Problem:** Conversation list ke upar sirf "Chat / Market / Hub" pills hain, koi proper title nahi, layout adhoora dikhta hai.

**Fix in `StudentChatHub.tsx`:**
- Tabs strip ke saath ek thin top row add karunga: back-arrow + small title ("Messages") + 3-dot menu (Mark all read / Settings).
- Pills neeche row me jayenge with better spacing.
- DM screen pehle se WhatsApp-style hai — woh waise hi rakhunge.

---

### 2. "Failed to send" chat error fix (image 4) — **THE BIG BUG**
**Root cause found:** `messages.library_id` column is `NOT NULL` in the database, but jab koi listing/marketplace ya profile-page se DM bhejta hai, toh `library_id` empty string `""` jata hai → DB rejects → "Failed to send".

**Fix:**
- Database migration: make `messages.library_id` **nullable** (so peer-to-peer DMs without a library context work).
- Update `StudentChatHub.tsx` `sendMessage()`: pass `library_id: libraryId || null`.
- Update `UserProfile.tsx` `sendMessage()`: don't fake-attach a random library — send with `library_id: null`.
- Update `StudentSearch.tsx` "Chat with seller" handler (if it inserts) similarly.

After this fix, marketplace + people-to-people chat will actually deliver.

---

### 3. UserProfile redesign (image 2)
**Problem:**
- "2 Listings" stat is just a number — should open all listings of that user.
- Address + college + course shown publicly even if user wants privacy.

**Fix in `UserProfile.tsx`:**
- Make the **Listings stat clickable** → scrolls to / expands a vertical list showing **all** listings by that user (currently only 6, raise to all + tap → listing detail).
- Add a **privacy filter**: if the viewed profile has `hide_address = true` (new flag) → hide city/area/pin code from public view. Show only college + course (or hide those too if user opts).
- Add to the **owner's own profile edit screen** (`StudentProfile.tsx`) a new "Privacy" section with toggles:
  - Hide my address from public profile
  - Hide my personal details (college / course)
- Migration: add `hide_address boolean default false`, `hide_personal_details boolean default false` columns to `profiles`.

---

### 4. Explore page market-mode pills — smaller (image 3)
**Problem:** "All / Student / Business / People" 4-card pills are huge and take half the screen.

**Fix in `Explore.tsx`:**
- Replace the big stacked pills (icon + label + sub-hint) with a **compact horizontal pill row** — single line, icon + short label only, ~36 px tall, scrollable.
- Removes the "Everything / Peer posts / Verified businesses / Find users" sub-text to free up vertical space.

---

### 5. People section actually works
**Problem:** Clicking "People" mode loads but feels empty / broken.

**Fix:**
- When `marketMode === 'people'`, route the feed to render the **`StudentSearch` people view** inline (it already exists and queries profiles correctly), instead of trying to render a listings grid with zero results.
- Ensure people cards show: avatar, display_name, @username, city, "Message" button (which now works after fix #2).

---

### 6. Single Gmail = both Student + Admin role switcher
**Problem:** User wants one email to act as both Student and Admin (currently switching forces logout / re-login or is buggy).

**Fix:**
- Already partially supported via `availableRoles` + `activateRole` in `AuthContext.tsx`. Bug: when a user has both roles, the role switcher UI is missing from the More page.
- Add a **"Switch role"** button in `StudentMore.tsx` and `More.tsx` (admin) — visible only when `availableRoles.length > 1`. Tap → calls `activateRole('admin'|'student')` → routes to the matching dashboard.
- Add a "Become an Admin" / "Become a Student" CTA when the user has only one role, that calls `activateRole()` to add the second role.

---

### 7. Notification UI overhaul (chat-style)
**Problem:** Current notification bell list is plain. User wants chat-like rows with category filters: "Market", "By admin", "New feature".

**Fix in `NotificationBell.tsx`:**
- Convert dropdown into a sheet/page styled like the Chat Hub conversation list.
- Add horizontal pill filters at the top: **All · Market · By Admin · New Feature · System**.
- Each notification row: icon + title + body + timestamp + unread dot — same visual rhythm as chat conversations.
- Tap → marks read + navigates to the related entity (listing / announcement).

---

### Files to change
```text
supabase migration                          — messages.library_id nullable
                                              + profiles.hide_address, hide_personal_details
src/pages/student/StudentChatHub.tsx        — top title row, library_id || null fix
src/pages/UserProfile.tsx                   — clickable listings stat, vertical list,
                                              respect privacy flags, send w/ null lib
src/pages/student/StudentProfile.tsx        — Privacy toggles section
src/pages/student/Explore.tsx               — compact horizontal market-mode pills,
                                              render people view when mode=people
src/pages/student/StudentSearch.tsx         — chat-with-seller w/ null library_id
src/components/NotificationBell.tsx         — chat-style list + category filters
src/pages/student/StudentMore.tsx           — Switch-role / Add-role buttons
src/pages/More.tsx                          — same on admin side
src/contexts/AuthContext.tsx                — minor: ensure activateRole reroutes
```

### Out of scope
- Master Admin OTP system
- Push notifications (in-app only for now)
- Database schema beyond the two columns above

Bas "go ahead" bolo, ek-ek karke clean apply karunga aur har step ke baad bata dunga kya theek hua. 🙏