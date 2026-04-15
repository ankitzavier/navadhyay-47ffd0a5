

# Fix Plan: Admin Redirect, Desktop UI, and Smoothness

## Problems Found

1. **Admin page not loading after onboarding** — `AdminRoute` (line 95) does `if (!libLoading && isFetched && !library) return Navigate to /onboarding`. After fresh onboarding, the library query cache can still be empty on reload, causing an infinite redirect loop back to onboarding. The `useLibrary` hook uses `maybeSingle()` which errors if multiple rows exist.

2. **Student Home has no desktop layout** — The entire `StudentHome.tsx` uses `max-w-lg mx-auto` (max 512px) and mobile-only bottom nav (`md:hidden`). On a 1256px desktop, it looks like a narrow phone column in the center with huge empty sides.

3. **Landing page missing hamburger menu items** — Mobile menu has About/Features/Contact but no "About Us" dedicated section or proper scroll anchors for desktop. The dark mode toggle and navigation work but the hamburger (3-line) menu is already present.

4. **Auth page has no role selection before login** — Users land on Auth.tsx with just email/password form, no Student vs Admin choice. After login they see `RoleSelection` but the flow is confusing.

5. **App feels laggy** — `AuthContext` has an 8-second safety timeout. The `onAuthStateChange` + `getSession` double-fires `fetchRoleAndProfile`, causing duplicate API calls. Multiple refetch intervals (30s each) across components add up.

---

## Changes

### 1. Fix Admin Dashboard Access (Core Bug)
**`src/App.tsx`** — Change `AdminRoute`:
- After `isFetched && !library`, check `profile?.onboarding_complete === true`. If true, refetch library once instead of redirecting. Only redirect to `/onboarding` if onboarding is genuinely incomplete.
- Add `retry: 2` to the library query inside AdminRoute.

**`src/hooks/useLibrary.ts`** — Change `maybeSingle()` to `.limit(1).single()` with error handling. This prevents the "multiple rows" edge case from crashing.

**`src/contexts/AuthContext.tsx`** — Fix the double-fire:
- Track whether `fetchRoleAndProfile` is already in progress with a ref. Skip duplicate calls.
- Reduce safety timeout from 8s to 5s.

### 2. Desktop Layout for Student Home
**`src/pages/student/StudentHome.tsx`**:
- Change `max-w-lg` to `max-w-6xl` on desktop with a responsive grid.
- Desktop layout: 2-column grid — left column (search, browse categories, sell & earn, nearby libraries) + right column (streak, level, study tools, earning apps).
- Keep the sticky header but make it full-width on desktop.
- Add a desktop sidebar or top nav for student pages (reuse StudentBottomNav items as horizontal nav on `md:` screens).

**`src/components/StudentBottomNav.tsx`**:
- Keep `md:hidden` for bottom nav.
- Add a companion `StudentDesktopNav` component or convert the header to include nav links on desktop.

### 3. Desktop Layout for Admin Pages
**`src/components/AdminLayout.tsx`** — Already has sidebar for desktop. Verify all admin pages render correctly inside it by checking that `AdminLayout` wraps content properly. No change needed here.

### 4. Auth Page: Add Role Cards Before Form
**`src/pages/Auth.tsx`**:
- Add two large cards at the top: "I'm a Student" and "I'm an Admin/Owner".
- Store selected role in `localStorage` as `navadhyay_pending_role`.
- Show the login/signup form only after role is selected.
- After successful auth, `AuthContext` picks up `pending_role` and assigns it automatically.

### 5. Performance / Smoothness
**`src/contexts/AuthContext.tsx`**:
- Deduplicate `fetchRoleAndProfile` calls using a `useRef` lock.
- Remove the `setTimeout(() => { fetchRoleAndProfile... }, 0)` wrapper — it adds unnecessary delay.

**`src/pages/student/StudentHome.tsx`**:
- Wrap heavy sections in `useMemo` where data hasn't changed.
- Reduce animation delays (currently `0.05s * N` adds up for many items).

### 6. Landing Page Polish
**`src/pages/Landing.tsx`**:
- Already has About, Features, Contact sections with scroll anchors.
- Already has mobile hamburger menu with 3-line icon and dark mode toggle.
- No changes needed — these features are already implemented.

---

## Technical Summary

| File | Change |
|------|--------|
| `src/App.tsx` | Fix AdminRoute to not redirect when onboarding is complete but cache is stale |
| `src/hooks/useLibrary.ts` | Replace `maybeSingle()` with safer query pattern |
| `src/contexts/AuthContext.tsx` | Deduplicate fetch calls, reduce timeout, remove setTimeout wrapper |
| `src/pages/Auth.tsx` | Add role selection cards (Student/Admin) before login form |
| `src/pages/student/StudentHome.tsx` | Add responsive 2-column desktop layout |
| `src/components/StudentBottomNav.tsx` | No change (already md:hidden) |

