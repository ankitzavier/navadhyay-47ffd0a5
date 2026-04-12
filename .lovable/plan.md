

# Comprehensive Flow Fixes & UI Restructuring

## Summary
Fix onboarding flows (both admin & student), restructure navigation so Chat is only in the header (not bottom nav), move settings items to Profile page, add star ratings to libraries/listings, make Study Tracker full-page, and fix real-time chat.

---

## 1. Fix Student Bottom Nav — Remove Chat, Replace with "My Hub"

**File:** `src/components/StudentBottomNav.tsx`

Change the 5 tabs from `[Home, Discover, Scanner, Chat, More]` to `[Home, Discover, Scanner, My Hub, More]`. "My Hub" links to `/student/my-library` (existing membership/attendance page). Chat access moves to the header icon only.

---

## 2. Chat Access Only via Header

**File:** `src/pages/student/StudentHome.tsx`

The message icon in the header already links to `/student/chat-hub`. Just remove the bottom nav chat entry (step 1) — chat is now header-only.

---

## 3. Restructure Student Profile Page

**File:** `src/pages/student/StudentProfile.tsx`

New layout order:
1. Profile card (avatar, name, edit button, privacy note)
2. Profile details cards (Class, Course, College, City, Pin Code)
3. "Navadhyay helps students grow" motivational card
4. **Share with Friends** (referral code + copy link)
5. **Dark Mode** toggle
6. **Help & Support** → links to `/student/help`
7. **Privacy & Terms** → links to `/student/privacy`
8. **Sign Out** button

Remove: separate Dark Mode, Help, Privacy, About from the "More" page.

---

## 4. Simplify Student "More" Page

**File:** `src/pages/student/StudentMore.tsx`

Remove: About Navadhyay, Dark Mode, Help & Support, Privacy & Terms (all moved to Profile). Keep only:
- Profile card (link to profile)
- Tools section (Notes, Chatbot, Community, Earn Money)
- My Listings
- Invite Friends
- Sign Out

---

## 5. Fix Student Onboarding — Complete Profile Not Working

**File:** `src/pages/student/StudentHome.tsx`

The student onboarding dialog triggers via `needsOnboarding` check but uses `useState(() => ...)` incorrectly (should be `useEffect`). Fix:
- Change to `useEffect` to properly trigger onboarding dialog
- Ensure the 3-step form saves correctly and reloads profile data without full page reload (use `queryClient.invalidateQueries` instead of `window.location.reload`)

---

## 6. Fix Admin Onboarding → Dashboard Flow

**File:** `src/pages/Onboarding.tsx`

The current flow uses `setTimeout(() => navigate('/dashboard'), 500)` which races with the `AdminRoute` guard. Fix:
- After `refetchQueries`, wait for the library data to be available before navigating
- Use `queryClient.fetchQuery` to confirm data exists, then navigate immediately

---

## 7. Real-time Chat — Users Can Message Each Other

**File:** `src/pages/student/StudentChatHub.tsx`

The Messages tab currently shows conversation list but clicking goes to `/student/chat` (AI chatbot). Fix:
- Create a proper DM view: clicking a conversation opens a chat thread with that user
- Add real-time subscription on `messages` table for live updates
- Allow sending messages (insert into `messages` table with proper sender/receiver IDs)

---

## 8. Student Listings — Switch Between Student & Admin Listings

**File:** `src/pages/student/StudentListings.tsx`

Add a toggle/switch at the top: "Student Listings" | "Business Listings". Student listings show user-created listings. Business listings show libraries/coaching from the `libraries` table. Both with a "+" button to create new.

---

## 9. Star Ratings on Libraries & Listings

**Files:** `src/pages/student/LibraryDetail.tsx`, `src/pages/student/StudentSearch.tsx`

Show average star rating on library cards and listing cards using existing `reviews` table. Display `⭐ 4.2` badge on each card.

---

## 10. Study Tracker — Full Page Layout

**File:** `src/pages/student/StudyTracker.tsx`

Remove the bottom nav from StudyTracker and make it a full-page experience (remove `pb-20`, remove `StudentBottomNav` component). Add a proper back button header.

---

## Files to Modify

| Action | File |
|--------|------|
| Modify | `src/components/StudentBottomNav.tsx` — replace Chat with My Hub |
| Rewrite | `src/pages/student/StudentProfile.tsx` — add Help, Privacy, Dark Mode, About |
| Simplify | `src/pages/student/StudentMore.tsx` — remove items moved to Profile |
| Fix | `src/pages/student/StudentHome.tsx` — fix onboarding useEffect |
| Fix | `src/pages/Onboarding.tsx` — fix dashboard redirect race |
| Enhance | `src/pages/student/StudentChatHub.tsx` — real DM chat with realtime |
| Modify | `src/pages/student/StudentListings.tsx` — student/admin toggle |
| Modify | `src/pages/student/StudyTracker.tsx` — full page, no bottom nav |
| Modify | `src/pages/student/StudentSearch.tsx` — star ratings on cards |

