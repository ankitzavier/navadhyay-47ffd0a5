## Master Admin — Mobile-first redesign

Scope is presentation-only for `src/pages/admin/MasterAdmin.tsx` plus a polished `Workspace` panel. No schema changes; existing queries/realtime stay.

### 1. Header (mobile)
- Remove the shield/app-logo tile and the standalone "+" icon.
- Show a 2-line greeting:
  - Line 1: "Welcome 👋" (small, muted)
  - Line 2: **"Master"** (bold, display font) — with `ankitzavier@gmail.com` as a tiny line under it.
- Keep the red **Logout** pill on the right (unchanged behavior).

### 2. Bottom navigation (5 slots, center FAB)
Replace the current 4-tab bar with:

```
[ Home ]  [ Users ]   ( + )   [ Mod ]  [ More ]
```

- **Home** → new overview screen (section 3).
- **Users** → single page with a segmented toggle at top: **Students / Admins** (reuses existing `StudentsList` + `AdminsList`). Lets the master find anyone from one place.
- **Center "+"** → raised circular FAB that opens the existing `AddListingWizard`.
- **Mod** → moderation queue (section 4).
- **More** → navigates to a dedicated full page `/master-admin/more` (not a dialog) listing: Listings, Workspace, Earn Apps, Feedback, Coaching Centers, Invite People, Copy Invite Link. Each row is a large tappable card; tapping routes back into the master admin with that tab active.

Admin-approvals pending badge stays on the Users tab.

### 3. Home tab — overview
A new `HomeOverview` panel (mobile + desktop):
- Top: existing 5 stat cards (Students / Admins / Libraries / Listings / Apps).
- "Recent Students" — last 5 signups, avatar + name + city, tap → opens that user (existing detail).
- "Recent Admins" — last 5 admin signups with pending badge.
- "Latest Listings" — last 5 listings with thumbnail + status chip.
- Each section has a "View all →" link that switches to the matching tab.
- Clean cards, generous spacing, no dense tables on mobile.

### 4. Moderation — pending-only + approved history
- Mod tab shows **only flagged content** (18+/safety-scanner flagged posts). Default tab = **Pending**; second tab = **Approved** (history of items the master cleared). Rejected tab kept but de-emphasized.
- Pending cards get a clearer "Flag reason" chip, full media preview, and prominent Approve / Reject buttons.
- Approved tab shows the same card style with a green "Approved on …" badge so the master can audit decisions.
- Logic already exists in `ModerationQueue`; this is a visual + filter tightening.

### 5. Listings — professional layout
- Replace dense rows with a card grid (image, title, owner, price, status chip, type pill).
- Sticky filter bar (type, status, city) using existing `ListingFilters`.
- Row actions in an overflow menu (Edit / Delete / Mark verified).
- Empty + loading states use existing skeletons.

### 6. Workspace — Lovable-style
Rework the Workspace panel inside MasterAdmin (separate from owner-level `src/pages/admin/Workspace.tsx`):
- Header: "Team" with description "Invite editors, admins, and staff to help run Navadhyay."
- **Roles segmented control**: Admin · Editor · Staff · Viewer.
- **Invite form** (single card): Name, Phone, Email, Password (optional pre-set), Role → creates a pending request in `workspace_members`.
- **Requests inbox**: when a staff/admin registers via the invite link, their request appears here with Accept / Reject buttons. Accept assigns the chosen role; Reject deletes the row.
- **Active members list**: avatar, name, email, role badge, remove button.
- Uses existing `workspace_members` table and the existing invite-code flow — no migration needed.

### 7. Desktop
Desktop sidebar keeps its current ChatGPT-style layout. Home/Users/Mod/More changes are mirrored as sidebar items so the IA stays consistent, but the FAB only appears on mobile (desktop already has the "Add Listing" button in the sidebar footer).

### Files touched
- `src/pages/admin/MasterAdmin.tsx` — header, bottom nav, Users toggle, Home overview, Mod tighten, Listings grid, Workspace rework.
- `src/pages/admin/MasterMore.tsx` *(new)* — full-page More menu.
- `src/App.tsx` — route for `/master-admin/more`.

### Out of scope
- No DB migrations, no auth changes, no edits to student-side pages.
- Existing approval flow, moderation logic, and invite tokens are reused as-is.
