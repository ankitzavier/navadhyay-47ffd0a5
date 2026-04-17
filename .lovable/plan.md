

User wants a large batch of admin/student polish. Let me parse:

1. **Welcome screen post-signup** — show auto-generated @username with "Customize your handle" CTA
2. **Profile section** — photo upload + username edit (with uniqueness validation, no duplicates)
3. **Admin Settings disarranged** — needs reorganization
4. **FAQ page broken** — not opening, fix route/import
5. **More section top** — show library icon + name (tappable to view/edit library profile)
6. **Admin should also have a username**
7. **Dark mode placement** — move dark mode toggle above "About" under "General Tools" section
8. **Library Settings reorder** — match onboarding flow: Name → Facilities → Details → About → Address (last) → Save
9. **Remove floating "+" Add Shift FAB** — instead put Shift/Batch timing inside Library section
10. **Expense chart needs description option** — add description field to expenses
11. **Settings → remove "Shift Time" option** (now in Library section)
12. **Address in admin onboarding** — full details: Flat/House → Area → Pin Code (Flipkart/e-com style)

Let me check a few files to confirm structure.

# Plan: Profile, Settings & Onboarding Polish

## 1. Welcome screen with @username CTA
**File**: `src/pages/Onboarding.tsx` (or new step) — after signup completes, show a welcome card displaying:
- "Welcome, @{username}! 🎉"
- "Your public profile is live at navadhyay.app/u/{username}"
- Buttons: **"Customize handle"** → opens username editor, **"Continue"** → proceeds

Apply for both Student and Admin onboarding flows (admin also gets a username).

## 2. Profile photo upload + username edit (no duplicates)
**Files**: `src/pages/student/StudentProfile.tsx`, `src/pages/UserProfile.tsx` (admin profile equivalent)
- Add **avatar upload** (uses existing `library-images` bucket or new `avatars` bucket) → stores URL in `profiles.avatar_url`
- Username field: live debounced uniqueness check via `select count from profiles where lower(username)=lower(input) and user_id<>me`
- Show inline ✓ Available / ✗ Taken indicator
- Save only when unique

**DB**: Add `avatars` storage bucket (public).

## 3. Fix FAQ page not opening
**File**: `src/App.tsx` — verify `/student/faq` route imports `FAQ` correctly. Likely missing lazy import or route. Add link from About page → FAQ.

## 4. More page redesign
**File**: `src/pages/More.tsx` (admin) and `src/pages/student/StudentMore.tsx`
- **Top header card**: Library logo + name + "Tap to edit" → navigates to Settings
- **Section: General Tools**: Dark mode toggle, Notifications, Language
- **Section: About**: About Navadhyay, FAQ, Privacy, Send Feedback
- Remove the floating "+" Add Shift button (FAB)

## 5. Admin gets username
Already covered by trigger; ensure admin's `StudentProfile`-equivalent page exists. Add username display in admin sidebar header.

## 6. Library Settings reorder (`Settings.tsx`)
New order matching onboarding:
1. **Library Name & Type** (business_type, name)
2. **Facilities & Capacity** (total_seats, pricing, rates, opening/closing)
3. **Shifts & Batches** (custom names + timings — moved here from FAB)
4. **About / Description** (new field — description text)
5. **Address** (flat/house, area, city, pin code — split fields, Flipkart-style)
6. **Save** button at bottom

Remove `/admin/shifts` FAB route from More page.

## 7. Expense description field
**File**: `src/pages/admin/Expenses.tsx`
- Add **description** textarea to add-expense dialog
- Show description under each expense card
- **DB migration**: `ALTER TABLE expenses ADD COLUMN description text;`

## 8. Admin onboarding address — split address fields
**File**: `src/pages/Onboarding.tsx`
- Replace single `address` input with: **Flat/House No.**, **Area/Locality**, **City**, **State**, **Pin Code** (6-digit)
- Concatenated into `address` string on save; pin_code stored separately in `libraries` (need to add column)
- **DB migration**: `ALTER TABLE libraries ADD COLUMN pin_code text, area text, city text;` (if missing)

## Files Modified / Created
| File | Change |
|------|--------|
| `src/pages/Onboarding.tsx` | Welcome step + split address fields |
| `src/pages/student/StudentProfile.tsx` | Avatar upload + username uniqueness check |
| `src/pages/UserProfile.tsx` | Same controls for owner/admin self-view |
| `src/App.tsx` | Verify/fix FAQ route |
| `src/pages/More.tsx` | Library header card, General Tools section, remove FAB |
| `src/pages/student/StudentMore.tsx` | Same restructure for student side |
| `src/pages/Settings.tsx` | Reorder sections, add description, split address |
| `src/pages/admin/Expenses.tsx` | Add description field + show on cards |
| `src/components/AdminSidebar.tsx` | Show admin @username |
| DB migration | `expenses.description`, `libraries.pin_code/area/city`, `avatars` bucket |

