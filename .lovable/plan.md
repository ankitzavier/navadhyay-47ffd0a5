

# Fix Plan: My Hub Page, Popup Conflicts, Onboarding Loop, Landing Dark Mode

## Problems Identified (from screenshot + description)

1. **Both popups showing simultaneously** — The OnboardingTour (user guide) and the profile completion Dialog both appear at the same time, overlapping each other
2. **Onboarding loop** — After filling all details, the page redirects back to the same screen instead of staying on the dashboard
3. **No dedicated My Hub page** — Currently "My Hub" in bottom nav points to `/student/my-library` which only shows memberships, not announcements/activity
4. **Landing page not in dark mode** — Landing page doesn't respect the dark mode theme
5. **Gmail login issues on some devices** — Need to verify auth redirect configuration

---

## Changes

### 1. Fix Popup Conflict (OnboardingTour vs Profile Dialog)
**File:** `src/components/OnboardingTour.tsx`
- Check if `onboarding_complete` is false — if so, do NOT show the tour (let profile completion dialog take priority)
- Only show the tour AFTER onboarding is complete

**File:** `src/pages/student/StudentHome.tsx`
- Remove the `<OnboardingTour />` from rendering when `showOnboarding` dialog is active
- Or better: OnboardingTour checks a flag and defers

### 2. Fix Onboarding Loop
**File:** `src/pages/student/StudentHome.tsx` (lines 215-236)
- The `needsOnboarding` check forces the dialog open every render because it checks if ANY field is empty
- After `saveOnboarding` succeeds and sets `onboarding_complete = true`, the `refreshProfile` call updates the profile — but the `needsOnboarding` check still fires because it checks individual fields, not `onboarding_complete`
- Fix: Change `needsOnboarding` to check `profile.onboarding_complete === false` instead of checking individual fields
- Once `onboarding_complete` is true, never show the dialog again regardless of empty fields

### 3. Create Dedicated My Hub Page
**File:** `src/pages/student/MyLibrary.tsx` — Redesign as the full "My Hub" page with sections:
- **Announcements** (broadcasts from admins)
- **Memberships** (current approved + pending, with QR codes and attendance calendar — already exists)
- **Quick Actions** (Scan QR, View Listings, Study Timer)
- All libraries, PGs, coaching centers the student is associated with — tap to see details

**File:** `src/components/StudentBottomNav.tsx` — Already points to `/student/my-library` for "My Hub", no change needed

### 4. Landing Page Dark Mode
**File:** `src/pages/Landing.tsx`
- The landing page likely uses hardcoded light colors (white backgrounds, dark text)
- Update to use Tailwind theme tokens (`bg-background`, `text-foreground`, etc.) so it respects the dark class on `<html>`

### 5. Prevent Tour + Onboarding Overlap
**File:** `src/components/OnboardingTour.tsx`
- Add a check: read `onboarding_complete` from profile context or check localStorage
- If profile onboarding is not complete, skip the tour entirely

---

## Technical Details

| File | Change |
|------|--------|
| `src/pages/student/StudentHome.tsx` | Fix `needsOnboarding` to use `onboarding_complete` flag; suppress OnboardingTour when dialog is open |
| `src/components/OnboardingTour.tsx` | Don't show tour if `onboarding_complete` is false |
| `src/pages/student/MyLibrary.tsx` | Add announcements section and quick actions to make it a true "My Hub" |
| `src/pages/Landing.tsx` | Replace hardcoded colors with Tailwind theme tokens for dark mode support |
| `src/contexts/AuthContext.tsx` | No changes needed — already fetches `onboarding_complete` |

