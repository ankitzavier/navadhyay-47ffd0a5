

# Bug Fixes & Feature Improvements Plan

## Issues Identified

1. **Admin keeps seeing onboarding** — The `useLibrary` hook queries by `admin_id`, but the `AdminRoute` guard checks `if (!library)` which fails when the library query hasn't loaded yet or the query key doesn't match. The `Onboarding.tsx` uses `queryKey: ['library']` but `useLibrary` uses `queryKey: ['library', user?.id]` — cache key mismatch causes the redirect loop.

2. **AI Chat not working** — The `ai-chat` edge function is not deployed. Needs deployment.

3. **Student profile completion not saving properly** — The `needsOnboarding` check uses direct state mutation inside render (line 159-162 of StudentHome), which is a React anti-pattern.

4. **Profile section order wrong** — Need to add "About Navadhyay" after Dark Mode, before Help & Support. Remove "Share with Friends" from profile main view (keep in More page under Invite Friends).

5. **Chat Hub should be header-only** — Already done in bottom nav, but the Chat Hub header should just say "My Hub" not "Chat".

6. **Listings privacy** — Listings should allow "Contact via Chat" instead of showing phone numbers.

7. **Admin Settings missing features** — No Google Review link, no upload section for books/notes.

8. **Coaching should only add students, not teachers** — The admin Students page should clarify this is for student records only.

---

## Changes to Make

### 1. Fix Admin Onboarding Loop
**File:** `src/hooks/useLibrary.ts` + `src/pages/Onboarding.tsx`
- Fix query key mismatch: Onboarding uses `['library']` but useLibrary uses `['library', user?.id]`
- Update Onboarding to invalidate and fetch with correct key `['library', user?.id]`

### 2. Deploy AI Chat Edge Function
- Deploy `ai-chat` edge function so the student chatbot works

### 3. Fix Student Onboarding Trigger
**File:** `src/pages/student/StudentHome.tsx`
- Replace the render-time state mutation (lines 158-162) with a proper `useEffect`

### 4. Reorder Student Profile
**File:** `src/pages/student/StudentProfile.tsx`
New order:
1. Profile card + details
2. "Navadhyay helps students grow"
3. Dark Mode toggle
4. About Navadhyay (new — links to `/student/about`)
5. Help & Support
6. Privacy & Terms
7. Sign Out

Remove "Share with Friends" from profile (already in Invite Friends page).

### 5. Fix Chat Hub Header
**File:** `src/pages/student/StudentChatHub.tsx`
- Rename header from "Chat" to "My Hub"

### 6. Add "Contact via Chat" to Listings
**File:** `src/pages/student/StudentListings.tsx`
- For business listings, add a "Message" button that creates/opens a DM conversation instead of showing phone numbers

### 7. Enhance Admin Settings
**File:** `src/pages/Settings.tsx`
- Add Google Review Link field
- Add upload section for books/notes/documents (store in library-images bucket)

### 8. Admin Students Page — Clarify "Students Only"
**File:** `src/pages/Students.tsx`
- Update header/subtitle to clarify this manages student records (not teachers)
- Coaching centers only add students here

---

## Technical Details

| Action | File |
|--------|------|
| Fix | `src/hooks/useLibrary.ts` — no change needed, key is correct |
| Fix | `src/pages/Onboarding.tsx` — use `['library', user?.id]` for cache invalidation |
| Deploy | `supabase/functions/ai-chat/index.ts` — deploy edge function |
| Fix | `src/pages/student/StudentHome.tsx` — useEffect for onboarding trigger |
| Modify | `src/pages/student/StudentProfile.tsx` — reorder sections, add About |
| Modify | `src/pages/student/StudentChatHub.tsx` — rename header |
| Modify | `src/pages/student/StudentListings.tsx` — add Contact via Chat button |
| Modify | `src/pages/Settings.tsx` — add Google Review link + document uploads |
| Modify | `src/pages/Students.tsx` — clarify students-only |

