## Goal
Split the admin Dashboard into three role-specific variants based on `libraries.business_type` (Library, PG/Hostel, Coaching) and replace static lucide icons in stat cards & quick actions with small animated SVG vectors.

## Detection
- Use existing `useLibrary()` → `library.business_type`.
- Map: `library` → LibraryDashboard, `pg` | `hostel` → PGDashboard, `coaching` → CoachingDashboard.
- Fallback: if missing/unknown → LibraryDashboard (current behavior).

## File structure
```
src/pages/Dashboard.tsx                  ← thin router: picks variant by business_type
src/pages/dashboards/LibraryDashboard.tsx
src/pages/dashboards/PGDashboard.tsx
src/pages/dashboards/CoachingDashboard.tsx
src/pages/dashboards/_shared/
  ├── DashboardHeader.tsx       (title + NotificationBell + Messages/Settings)
  ├── StatCard.tsx              (uses AnimatedVector instead of <Icon/>)
  ├── QuickActionTile.tsx       (animated vector tile)
  └── PendingRequestsBanner.tsx
src/components/vectors/                  ← inline animated SVGs (framer-motion)
  ├── VecSeat.tsx, VecRupee.tsx, VecUsers.tsx, VecTrend.tsx
  ├── VecScan.tsx, VecBell.tsx, VecCalendar.tsx, VecChart.tsx
  ├── VecBed.tsx, VecKey.tsx, VecBroom.tsx          (PG-specific)
  └── VecChalkboard.tsx, VecBatch.tsx, VecBook.tsx  (coaching-specific)
```
Each vector is a small inline SVG with a subtle framer-motion loop (draw-on stroke, gentle float, or pulse) — no lucide.

## Variant content

### LibraryDashboard (keeps current data shape)
- Stats: Active Now (seat), Seats Free (armchair vector), Today's Revenue (rupee), Total Members (users).
- Quick actions: Add Member, Scan Entry, Scan Exit, Attendance, Analytics, Requests, Add Listing.
- Chart: Today's Peak Hours (existing).

### PGDashboard
- Stats: Occupied Beds `occupied/total_seats`, Vacant Beds, This Month Revenue (sum paid billing this month), Active Tenants (members active).
- Quick actions: Add Tenant, Room/Bed Map (`/seats`), Billing, Maintenance Requests (reuse `/membership-requests` for now), Analytics, Add Listing.
- Chart: Monthly occupancy trend (last 6 months from `members.created_at`).
- Vectors: bed, key, rupee, users.

### CoachingDashboard
- Stats: Total Students (members active), Active Batches (`libraries.batches` array length), This Month Fees Collected, Pending Fees (overdue billing count).
- Quick actions: Add Student, Take Attendance (`/scanner?mode=entry`), Batches/Subjects (`/settings`), Fee Collection (`/billing`), Analytics, Requests, Add Listing.
- Chart: Attendance by batch today (group `attendance_logs` joined with members→batch).
- Vectors: chalkboard, batch group, book, rupee.

## Animated vector pattern
Each `Vec*.tsx` exports a component:
```tsx
<motion.svg viewBox="0 0 48 48" ...>
  <motion.path
    d="..."
    stroke="currentColor" fill="none" strokeWidth={2}
    initial={{ pathLength: 0, opacity: 0 }}
    animate={{ pathLength: 1, opacity: 1 }}
    transition={{ duration: 1.2, ease: 'easeOut' }}
  />
  {/* secondary element with subtle loop: y bounce / scale pulse */}
</motion.svg>
```
Colors via `currentColor` so `StatCard` can tint with `text-accent` etc. No emoji, no lucide in stat tiles/quick actions. (Sidebar nav & headers keep lucide — change is scoped to Dashboard surface.)

## Routing & layout
- `Dashboard.tsx` becomes:
```tsx
const { data: library, isLoading } = useLibrary();
if (isLoading) return <AdminLayout>…skeleton…</AdminLayout>;
const t = library?.business_type;
if (t === 'pg' || t === 'hostel') return <PGDashboard library={library}/>;
if (t === 'coaching') return <CoachingDashboard library={library}/>;
return <LibraryDashboard library={library}/>;
```
- Each variant renders inside the existing `<AdminLayout>` (preserves sidebar/bottom nav).
- No changes to routes, no DB migration (business_type already exists).

## Out of scope (ask before doing)
- New dedicated DB fields (rooms, beds, batches schema)
- Touching sidebar nav items per role
- Onboarding flow changes

## Runtime error note
The current `getBoundingClientRect` null error from the landing `FloatingAIButton` IntersectionObserver will be fixed quietly during this change (guard the ref before observing).
