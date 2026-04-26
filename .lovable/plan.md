## Plan

I’ll fix this as one admin polish pass focused on persistence, navigation, listings UI, and admin identity.

### What I’ll change

1. Make saved details stay permanently after re-entering
- Treat the backend as the single source of truth for admin profile + library data.
- Update the admin onboarding/settings flow so saved values reload correctly when the user comes back.
- Prevent form state from getting reset by late-loading profile/library data after the user has already edited fields.
- Add resume-friendly behavior for admin setup so partial progress is easier to continue instead of feeling lost.

2. Fix broken FAQ / Privacy / Policy pages for admin
- Repair the admin links that currently point to student routes.
- Make the Help/FAQ and Privacy/Terms screens work correctly for both admin and student users.
- Remove student-only bottom navigation from admin versions of those pages.
- Ensure back navigation behaves correctly on mobile admin screens.

3. Fix admin library identity area (logo + navigation buttons)
- Improve the admin Settings identity step so the current logo is always visible clearly.
- Keep the Back / Next / Save controls consistent and visible on mobile.
- Make the library identity card in admin “More” reflect saved changes immediately after editing.

4. Add admin personal username in onboarding and settings
- Add an admin username field during admin onboarding, with the same live validation/availability rules used for students.
- Add the same username editing ability inside admin settings / admin identity management.
- Save that username to the profile so admins also get a personal public handle.
- Show that username consistently in admin surfaces like the sidebar and identity card.

5. Improve admin “My Listings” to match the student experience better
- Upgrade the admin listings list UI to be closer to the student listing experience: clearer cards, better actions, stronger empty states, and smoother inquiry handling.
- Improve the inquiry/messages section so it feels more like the student UI and is easier to scan.
- Keep delete, view, and inquiry actions reliable and obvious.

6. Add better payment/expense navigation
- Surface analytics more clearly in the admin mobile flow.
- Add an “Upcoming Payments” entry/summary using billing data so admins can quickly jump to pending dues.
- Keep Expenses as a separate management screen, but make it easier to reach from admin More/Billing.

## Files I expect to update
- `src/pages/Onboarding.tsx`
- `src/pages/Settings.tsx`
- `src/pages/More.tsx`
- `src/pages/student/HelpSupport.tsx`
- `src/pages/student/PrivacyTerms.tsx`
- `src/pages/admin/AdminListings.tsx`
- `src/components/AdminSidebar.tsx`
- possibly `src/App.tsx` for cleaner admin/student route handling

## Key issues already identified
- Admin legal/help links currently point to student routes in `src/pages/More.tsx`.
- `HelpSupport` and `PrivacyTerms` are hardcoded with `StudentBottomNav`, so they don’t behave properly for admin pages.
- Admin onboarding currently saves the library only at final submit, so the flow does not feel persistent enough.
- Admin settings currently handle library logo, but not admin personal username.
- Admin listings UI is simpler than the student version and needs parity improvements.

## Technical details
- Reuse the existing profile `username` column and the same validation pattern already used in student profile/onboarding.
- Keep admin identity split correctly:
  - personal username on `profiles`
  - business/library branding on `libraries`
- Preserve route protection and existing role rules.
- Prefer shared role-aware page components instead of duplicating FAQ/privacy screens.
- Keep all changes mobile-first since your screenshots show phone usage.

## Expected result
After this pass:
- saved admin/profile details won’t feel lost when reopening pages
- FAQ and privacy/policy pages will work properly for admin
- library logo and back/next navigation will be clearer
- admin will have a personal username during onboarding/settings
- admin listings and messages will feel closer to the student UI
- analytics and upcoming payments will be easier to access

<lov-actions>
  <lov-open-history>View History</lov-open-history>
</lov-actions>

<lov-actions>
<lov-link url="https://docs.lovable.dev/tips-tricks/troubleshooting">Troubleshooting docs</lov-link>
</lov-actions>