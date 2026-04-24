
## Plan — Stabilize broken flows first, then finish workspace, discovery, chat, and scan UX

I’ll fix this in a stability-first order so the app stops feeling random, laggy, and half-changed.

### 1. Stop the lag and “loading/offline” feeling first
Several heavy screens are fetching too much data and showing full-page loaders too often.

What to change:
- **Optimize large queries**
  - `src/pages/AdminChat.tsx`: stop loading the full message history just to build the left conversation list; fetch latest-per-user or recent-window only, then fetch full thread only for the selected chat.
  - `src/pages/admin/MasterAdmin.tsx`: reduce all-table scans in workspace/moderation panels and split expensive queries by tab.
  - `src/pages/student/Explore.tsx` and `src/pages/student/StudentSearch.tsx`: avoid multiple parallel broad queries on every keystroke unless filters really changed.
- **Reduce blocking loaders**
  - `src/App.tsx`: keep route skeletons, but stop replacing stable screens with full-screen spinners when cached data already exists.
  - `src/contexts/AuthContext.tsx`: preserve last known profile/role state during refresh instead of blanking the app feel.
- **Use lighter refresh behavior**
  - Keep realtime for live parts, but remove unnecessary invalidations and repeated full refetches.

Result:
- Much less lag on admin, master admin, discovery, and chat.
- Fewer “loading” interruptions when opening pages.

---

### 2. Fix Discover so posts actually show properly
Right now public feed rules are inconsistent:
- `Explore.tsx` shows listings that are “not rejected”
- `StudentSearch.tsx` shows only `approved`
- library/coaching/hostel/pg visibility is split differently between pages

What to change:
- Create one shared public feed rule:
  - **public discovery only shows approved content**
  - owner/admin preview stays separate on detail/manage screens
- Make **Explore** and **Discover** use the same entity mapping and filter logic for:
  - library
  - coaching
  - hostel
  - pg
  - student listings
- Keep the pro search/filter bar, but wire the same filter behavior across both pages.

Files:
- `src/pages/student/Explore.tsx`
- `src/pages/student/StudentSearch.tsx`
- optionally extract shared feed helpers into a small utility/hook

Result:
- Discovery stops hiding valid posts.
- Admin/business and student posts appear consistently.

---

### 3. Finish Workspace properly in both Admin and Master Admin
The normal admin workspace is partly implemented, but **Master Admin workspace is still the old read-only panel**.

What to change:
- Extract the working invite-link system from `src/pages/admin/Workspace.tsx` into shared workspace UI pieces.
- Replace `WorkspacePanel` inside `src/pages/admin/MasterAdmin.tsx` with the same full feature set:
  - generate invite code
  - copy link
  - share link
  - revoke link
  - pending approvals
  - approve/reject request
- Show target library clearly in Master Admin workspace actions.

Important backend follow-up:
- Realtime is already wired in code for `profiles` and `workspace_members`, but I didn’t find a migration enabling those tables for realtime publication.
- Add a migration to enable realtime for the tables that need live updates:
  - `profiles`
  - `workspace_members`
  - confirm `messages` if needed

Files:
- `src/pages/admin/Workspace.tsx`
- `src/pages/admin/MasterAdmin.tsx`
- `supabase/migrations/<new>.sql`

Result:
- Master Admin workspace finally matches Admin workspace instead of being a separate broken version.

---

### 4. Upgrade Staff Management into a proper workspace screen
`src/pages/StaffManagement.tsx` is still the simple old list. It needs to match the polished UI standard.

What to change:
- Redesign it as a premium mobile-first workspace page:
  - header stats
  - role filter chips
  - search
  - better role avatars/icons
  - call button
  - edit/delete row actions
- Keep it under the **Workspace** group in admin navigation.
- Match icon smoothness and visual language used in chat and modern cards.

Files:
- `src/pages/StaffManagement.tsx`
- `src/components/AdminSidebar.tsx`
- possibly `src/components/AdminLayout.tsx` for header consistency

Result:
- Staff management stops looking like an unfinished form page.

---

### 5. Add the missing Admin Discover entry
You asked for admin to open discovery easily. That is still missing.

What to change:
- Add a **Discover/Compass** icon in admin header.
- On mobile admin surfaces, add the same quick open entry.
- Route it to the unified marketplace page.

Files:
- `src/components/AdminLayout.tsx`
- `src/pages/Dashboard.tsx`
- optionally `src/components/BottomNav.tsx` if admin mobile nav needs one more shortcut

Result:
- Admin can open discovery directly without hunting for it.

---

### 6. Make chat feel like one polished system
Right now admin and student chat are visually and structurally inconsistent.

What to change:
- Use the shared `ChatTabBar` in student chat too, so tabs behave identically.
- Add `?to=<userId>` auto-open handling in `StudentChatHub.tsx` so profile/message buttons land directly in the correct DM.
- Upgrade conversation rows and message bubbles to a smoother Instagram-like style:
  - bigger avatars
  - cleaner last-message preview
  - unread pill
  - relative timestamps
  - grouped bubbles
  - better composer
- Keep broadcasts in the student “My Hub” experience, but polish the visual presentation instead of splitting it awkwardly.

Files:
- `src/pages/student/StudentChatHub.tsx`
- `src/pages/AdminChat.tsx`
- `src/components/chat/ChatTabBar.tsx`
- `src/pages/UserProfile.tsx`

Result:
- Chat becomes consistent, smoother, and easier to open from profiles and listings.

---

### 7. Finish the photo scan / autofill UX properly
The AI autofill exists in `CreateListingWizard.tsx`, but it doesn’t yet feel like a real “scan book/photo and preview result” flow.

What to change:
- Keep current upload flow, but add a proper scan result panel after photo upload:
  - preview image
  - scanning state
  - suggested title
  - suggested description
  - suggested price/tags
  - one-tap “Apply suggestions”
- If unsafe content is detected, show a stronger inline warning before publish.
- Reuse the same image-preview style for profile/avatar safety feedback where helpful.

Files:
- `src/pages/student/CreateListingWizard.tsx`
- optionally shared preview card component

Result:
- “Scan photo and fill title/description” finally feels visible and intentional.

---

### 8. Business-type-aware admin home
You also asked for different admin experiences for library, coaching, hostel, and PG. Onboarding already supports much of this, but dashboard still looks mostly library-first.

What to change:
- Branch dashboard cards and quick actions by `library.business_type`
  - **Library**: seats, active now, attendance
  - **Coaching**: batches, students, fee actions
  - **Hostel/PG**: rooms/beds, occupancy, resident-style actions
- Keep one code path, but swap labels, KPIs, and quick actions per business type.

Files:
- `src/pages/Dashboard.tsx`
- `src/hooks/useLibrary.ts` if extra fields are needed consistently

Result:
- Coaching/library/hostel/PG admins stop seeing the wrong home screen language.

---

## Technical details
- Reuse existing patterns instead of building more separate versions.
- Shared logic should be extracted for:
  - discovery feed filtering
  - workspace invite cards/actions
  - conversation list rendering
- Add realtime publication only where needed so instant updates actually work.
- Public discovery should use **approved-only** data.
- Heavy list queries should be limited/windowed to remove lag.

## Files likely involved
- `src/App.tsx`
- `src/contexts/AuthContext.tsx`
- `src/components/AdminLayout.tsx`
- `src/components/AdminSidebar.tsx`
- `src/components/chat/ChatTabBar.tsx`
- `src/pages/Dashboard.tsx`
- `src/pages/StaffManagement.tsx`
- `src/pages/admin/Workspace.tsx`
- `src/pages/admin/MasterAdmin.tsx`
- `src/pages/AdminChat.tsx`
- `src/pages/student/StudentChatHub.tsx`
- `src/pages/student/Explore.tsx`
- `src/pages/student/StudentSearch.tsx`
- `src/pages/student/CreateListingWizard.tsx`
- `src/pages/UserProfile.tsx`
- `supabase/migrations/<new>.sql`

## Implementation order
1. Stabilize lag/loading behavior
2. Fix Discover visibility rules
3. Finish Master Admin workspace with shared invite-link system
4. Upgrade Staff Management UI
5. Add Admin Discover entry
6. Polish chat and DM auto-open
7. Add scan-preview autofill UX
8. Make dashboard business-type aware
