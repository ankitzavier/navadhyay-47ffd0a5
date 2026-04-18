

**What's wrong right now**
1. Console error: `Function components cannot be given refs. Check render method of ListingsList.` It's caused by `<DialogTrigger asChild>` wrapping a non-forwardRef component path inside `MasterAdmin → ListingsList` — but the real culprit pattern is that I render `<SkeletonList />` from inside places where React is mounting siblings into a Dialog. This warning re-renders constantly and contributes to the "lag".
2. Every nav click flashes a full-screen `<Loader2>` because every lazy route uses `LoadingScreen` as the Suspense fallback. With the slow Supabase hop on top, each click feels like a hard reload.
3. `useLibrary` has `refetchOnMount: 'always'` and `staleTime: 15s` → every admin page re-fetches the library every visit, blocking `AdminRoute` until it resolves (extra spinner).
4. `AdminChat` and `MasterAdmin` are 1000+ lines each → big chunks loaded on first click.
5. Workspace lives only at `/workspace` from More menu; no sidebar entry.
6. Admin "Add listing" is buried inside My Listings → users can't find a way to add a coaching/library/teacher/property post quickly.
7. FAQ button works but the Accordion feels broken because items are deeply nested inside `Card → CardContent p-2`. It's a styling issue, not a logic issue (verified — opens fine in code).

**Plan — single focused pass**

A. **Stability fixes (kills the warning + the laggy feel)**
- In `MasterAdmin.tsx`: replace `<DialogTrigger asChild><Button>…` patterns and any place where a forwardRef-less component is passed via `asChild`. Move `SkeletonList` to a top-level component (it already is, but it's recreated on every parent render — wrap in `React.memo`).
- Wrap each tab's list (`StudentsList`, `AdminsList`, `CoachingList`, `ListingsList`, `EarnAppsList`, `ReviewsList`) in `React.memo` so changing `search` doesn't re-mount everything.

B. **Faster perceived loading**
- Replace the global `LoadingScreen` Suspense fallback with a lightweight skeleton (header bar + 3 muted cards) so navigation feels instant.
- `useLibrary`: drop `refetchOnMount: 'always'`, raise `staleTime` to 5 min. The library row barely changes.
- In `AdminRoute`, render children immediately if we already have a cached library (use `placeholderData` / cached `data`) and let it refresh in the background.
- Pre-warm: on login, prefetch `library`, `members count`, and `notifications` once.

C. **Workspace easier to reach**
- Add `Workspace` (Users icon) to `AdminSidebar` nav list (desktop).
- Keep the existing card in `More.tsx` for mobile.

D. **Admin "Quick Add Listing" everywhere**
- In `AdminListings.tsx`, surface the existing **+ Add** dialog as a sticky FAB on mobile and as a primary button at the top on desktop.
- Pre-fill category presets so admin can pick: 📚 Coaching post, 📖 Library offer, 👨‍🏫 Teacher/Staff, 🏠 PG/Hostel/Room. Each preset auto-selects `type` + shows relevant placeholder text.
- Add a shortcut "Add Listing" tile on `Dashboard` so it's reachable in one tap.

E. **FAQ visibility fix**
- `Accordion` inside `CardContent p-2` works but trigger area is tight. Increase padding (`p-4`), add hover state, and ensure first item is open by default so users see it works.

F. **Misc polish observed in scan**
- `MasterAdmin` mobile bottom nav: no sign-out icon visible when scrolled — already covered by header logout, OK.
- Move sign-out also into the desktop sidebar footer (already there) — confirm it stays visible on collapse.

**Files touched**
| File | Change |
|---|---|
| `src/pages/admin/MasterAdmin.tsx` | Memoize list components, fix asChild ref warning, lazy-mount tabs |
| `src/App.tsx` | New `RouteSkeleton` Suspense fallback (replaces `LoadingScreen` for routes) |
| `src/hooks/useLibrary.ts` | `staleTime: 5 min`, drop forced refetch |
| `src/components/AdminSidebar.tsx` | Add `Workspace` nav item |
| `src/pages/admin/AdminListings.tsx` | Quick-add presets + sticky FAB on mobile |
| `src/pages/Dashboard.tsx` | Add "Add Listing" quick-action tile |
| `src/pages/student/FAQ.tsx` | Bigger trigger padding, default-open first item |

**Out of scope this round** (already shipped earlier or needs separate cycle): full ErrorBoundary rollout, splitting MasterAdmin into per-tab files, real email invites for workspace.

