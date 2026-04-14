

# Fix Plan: Admin Flow, Auth UX, and Google Login

## Problems Identified

1. **App stuck on loading spinner** — The session replay shows an infinite loading spinner at `/`. The `AppRoutes` component waits for `loading` from `AuthContext`, which may never resolve if `fetchRoleAndProfile` fails silently or hangs.

2. **Role selection toggle is too small and easy to miss** — The "I am a Student / Admin" toggle at the top of the Auth page is a tiny pill that users overlook. They sign up without noticing it, end up as the wrong role.

3. **Admin dashboard not loading on desktop** — `AdminRoute` waits for both `authLoading` AND `libLoading` (useLibrary). If the library query takes too long or errors, users see an infinite spinner.

4. **Google login issues on some devices** — The OAuth flow uses `lovable.auth.signInWithOAuth` but the redirect may fail on certain browsers/devices.

---

## Changes

### 1. Fix Loading State — Add Timeout & Error Handling
**File: `src/contexts/AuthContext.tsx`**
- Add a safety timeout (8 seconds) to `fetchRoleAndProfile` — if it doesn't resolve, stop loading and show the app anyway
- Add try/catch around the fetch so errors don't leave the app stuck on loading forever
- Log errors to console for debugging

### 2. Redesign Auth Page — Make Role Selection Unmissable
**File: `src/pages/Auth.tsx`**
- Move the role selection ABOVE the card, make it full-width with large cards (not a tiny toggle)
- Show two big tappable cards: 🎓 "I'm a Student" and 🏢 "I'm an Admin/Owner" with clear descriptions
- Only show the login/signup form AFTER a role is selected
- Make the selected role visually prominent with a colored border and checkmark
- Add a "Login" vs "Sign Up" toggle that's more visible (currently at bottom, easy to miss)

### 3. Fix Admin Route Loading
**File: `src/App.tsx`**
- In `AdminRoute`: if `useLibrary` errors out (not just loading), redirect to onboarding instead of showing infinite spinner
- Add error state handling to `useLibrary` query

### 4. Fix Google Login Reliability
**File: `src/pages/Auth.tsx`**
- Add error handling around the Google OAuth call with user-friendly error messages
- Ensure `redirect_uri` uses `window.location.origin` correctly
- Add a retry mechanism if the OAuth popup/redirect fails

### 5. Admin Dashboard Desktop — Fix Sidebar Navigation
**File: `src/components/AdminSidebar.tsx`**
- Verify all nav links match actual routes in App.tsx
- Ensure the sidebar renders properly on desktop (not collapsed by default)

---

## Technical Details

| File | Change |
|------|--------|
| `src/contexts/AuthContext.tsx` | Add timeout + try/catch to `fetchRoleAndProfile` to prevent infinite loading |
| `src/pages/Auth.tsx` | Redesign: large role cards above form, clearer Login/Signup toggle, better error handling for Google |
| `src/App.tsx` | Handle `useLibrary` error state in `AdminRoute`, not just loading |
| `src/components/AdminSidebar.tsx` | Verify all route links are correct |
| `src/hooks/useLibrary.ts` | Add retry: false and proper error handling |

