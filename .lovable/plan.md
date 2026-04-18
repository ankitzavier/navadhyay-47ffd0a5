
## Plan

User wants:
1. **Real email invites** via Resend when admin invites teammate from /workspace + a dedicated accept page with one-click flow
2. **Better workspace UI** matching Lovable's polished framework
3. **Remove "Coaching" listing option** from the listing-type chooser
4. **Improve listings**: replace simple "+" with a "Choose what to list" picker (Library / PG / Hostel / School — no Coaching) → after pick, show form with name, title, description, facilities, about, full address, pin code, city
5. **Master Admin listings**: same improved "+" flow there too
6. **Better discover/search**: search by category, city, pin code, name on a dedicated discover page
7. **Loading/skeleton polish**: YouTube / LinkedIn / Instagram-style content skeletons (not spinners)

### Approach

**A. Resend email invites + accept page**
- Use Resend (connector or `RESEND_API_KEY` secret). I'll request the secret if connector isn't connected.
- New edge function `send-workspace-invite`: takes `{member_id}`, generates a signed accept token, stores it on `workspace_members.accept_token` (new column + expiry), emails the invited user a link to `/workspace/accept?token=...`.
- New page `src/pages/WorkspaceAccept.tsx`: validates token, shows library + role + inviter name, "Accept invite" button → marks member `status='active'`, sets `invited_user_id = auth.uid()`. If not logged in, redirect to `/auth?redirect=/workspace/accept?token=...`.
- DB migration: add `accept_token text`, `token_expires_at timestamptz`, `accepted_at timestamptz` to `workspace_members`. Add RLS policy allowing invitee to update their own row (status only) when token matches.
- Update `Workspace.tsx` to call the edge function after insert, show "Invite sent" toast and "Resend invite" button per pending member.

**B. Workspace UI polish**
- Rebuild `Workspace.tsx` with: header card (library name, total members), role legend, member rows with avatar initials, status pills (Pending/Active), inline role select, "Resend invite" + "Remove" actions, empty state with illustration. Match `MasterAdmin` card density and spacing.

**C. Remove "Coaching" listing preset**
- In `AdminListings.tsx`: remove the Coaching preset chip + dialog entry. Keep Library / Teacher-Staff / PG-Hostel / School.
- Same in `MasterAdmin.tsx` listings tab if it exposes presets.

**D. "Choose what to list" picker**
- Replace single + button with a small dialog: 4 cards (Library offer, PG/Hostel, School, Teacher/Staff). Tapping a card opens the existing add-listing form, pre-filled with that `type` and a tailored field set:
  - Name / Title
  - Description
  - Facilities (chip multi-select; e.g., WiFi, AC, Parking, Mess for PG/Hostel; Library tags for Library)
  - About (longer text)
  - Full address
  - Pin code, City
- Save into `listings` (or `pgs`/`hostels` tables already in schema where appropriate — for now keep in `listings` and store extras in `tags` + `description`/`address` to avoid heavy schema churn). Add `facilities text[]` column to `listings` for clean storage.
- Apply same picker on `MasterAdmin` listings tab "+" button.

**E. Dedicated Discover page improvements**
- Enhance `StudentSearch.tsx` (or add a `Discover.tsx` if cleaner): top search bar searches across `name`/`title`, `city`, `pin_code`, `area`. Below it, horizontal category chips: All / Library / PG / Hostel / School / People. Results render as content cards.
- Debounced search (250ms), URL-synced query for sharing.

**F. Skeleton loading like YouTube/LinkedIn/Instagram**
- Add `src/components/ContentSkeleton.tsx` with variants: `feed-card` (LinkedIn-ish title+lines+image block), `media-tile` (YouTube thumbnail+title+meta), `avatar-row` (Instagram people row).
- Replace spinners on: Discover results, Workspace member list, AdminListings list, MasterAdmin lists, LibraryDetail, StudentChatHub conversation list.

### Files

| File | Change |
|---|---|
| `supabase/functions/send-workspace-invite/index.ts` | New — Resend send + token generation |
| `supabase/migrations/<new>.sql` | Add `accept_token`, `token_expires_at`, `accepted_at` to `workspace_members`; add `facilities text[]` to `listings`; new RLS for invitee accept |
| `src/pages/Workspace.tsx` | UI rebuild + call edge function + resend button |
| `src/pages/WorkspaceAccept.tsx` | New — token validation + accept UI |
| `src/App.tsx` | Add `/workspace/accept` route |
| `src/pages/admin/AdminListings.tsx` | Remove Coaching preset, add "What to list?" picker, expanded form fields |
| `src/pages/admin/MasterAdmin.tsx` | Same picker on listings tab "+" |
| `src/pages/student/StudentSearch.tsx` | Search by name/city/pin/category, chips, debounce |
| `src/components/ContentSkeleton.tsx` | New skeletons (feed, media, avatar-row) |
| Various pages | Swap spinners for skeletons |

### Secrets / Setup
- Need `RESEND_API_KEY` secret. I will request it via `add_secret` once we move to default mode (it's not in the current secrets list).
- Sender domain: I'll send from `onboarding@resend.dev` until the user verifies a domain — change later by editing the function.

### Out of scope this round
- Verified custom email domain (use Resend test sender for now)
- Hostel/PG separate tables wiring (keep using `listings` for unified flow)
- Real-time invite acceptance notification to owner

