

# Fix Master Admin Flow + Enhanced Management

## Problems to Fix

1. **ankitzavier@gmail.com currently redirects to `/dashboard`** (admin route) instead of `/master-admin` — it has both admin and student roles in the database
2. **Master Admin panel is too basic** — no student details, no block/unblock, no profile viewing
3. **RLS blocks master admin queries** — `user_roles` table only allows users to view their own roles, so the master admin can't fetch all students/admins from the client
4. **No way to block/manage students** from the master panel

## Plan

### 1. Database Changes

**Add a `is_blocked` column to `profiles` table** so master admin can block students:
```sql
ALTER TABLE profiles ADD COLUMN is_blocked boolean DEFAULT false;
```

**Add RLS policy on `user_roles`** so the master admin can read all roles. Create a security definer function `is_master_admin()` that checks if the current user's email matches `ankitzavier@gmail.com`, then use it in a new SELECT policy on `user_roles`.

**Add UPDATE policy on `profiles`** for master admin to block/unblock users.

### 2. Fix Routing (`src/App.tsx`)

Change the root redirect logic: when `user.email === 'ankitzavier@gmail.com'`, redirect to `/master-admin` instead of `/dashboard`. Same for `/auth` route.

### 3. Rebuild Master Admin Panel (`src/pages/admin/MasterAdmin.tsx`)

Complete rewrite with:
- **Header**: "Master Admin Panel" with master email shown
- **Stats cards**: Total students, total admins, total earn apps
- **3 tabs**: Students | Admins | Earn Apps
- **Students tab**:
  - Full profile cards: avatar, name, city, college, course, class, referral code
  - **Block/Unblock** toggle button per student (red for block, green for unblock)
  - Search by name, city, college
  - Show blocked status with badge
- **Admins tab**:
  - Admin profiles with their library names
  - Library count per admin
- **Earn Apps tab**:
  - Inline CRUD (embedded, not just a link) — or keep the link to `/admin/earn-apps`

### 4. Block Student Logic

When master admin blocks a student:
- Update `profiles.is_blocked = true`
- Blocked students see a "Your account has been blocked" screen when they log in (add check in `StudentRoute`)

## Files

| Action | File |
|--------|------|
| Migration | Add `is_blocked` to profiles, add master admin RLS policies |
| Modify | `src/App.tsx` — redirect master admin to `/master-admin` |
| Rewrite | `src/pages/admin/MasterAdmin.tsx` — full management UI |
| Modify | `src/contexts/AuthContext.tsx` — fetch `is_blocked` in profile |

