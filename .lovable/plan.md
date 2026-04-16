

# Plan: Admin Panel Major UI/UX Upgrade

## Summary
Comprehensive upgrade of the admin panel covering navigation, members, seats, attendance, chat, staff, library board, and listings.

---

## Changes

### 1. Admin Bottom Nav — Rename & Reorder
**File: `src/components/BottomNav.tsx`**
- Change nav to: `Home | Students | Scanner | My Hub | More`
- "Members" → renamed to **"Students"** (same path `/members`, `Users` icon)
- "Students" → replaced with **"My Hub"** (`BookOpen` icon, path `/attendance-history`)

### 2. Admin Sidebar — Rename Members to Students
**File: `src/components/AdminSidebar.tsx`**
- Change `{ title: 'Members', url: '/members' }` → `{ title: 'Students', url: '/members' }`

### 3. Members/Students Page — Major Form Upgrade
**File: `src/pages/Members.tsx`**
- Add **subscription "yearly"** option alongside daily/monthly
- Add **"Batch"** option for coaching mode
- Add **"Payment Now"** and **"Dues"** amount fields in the add form
- Add **Photo upload** field for student photo
- Add **Generate ID** button that shows the auto-generated unique code prominently
- Library/Coaching toggle defaults to `library.business_type`
- Student detail page link from each card

### 4. Seat Management — Bulk Add/Delete & Horizontal View
**File: `src/pages/Seats.tsx`**
- Add **"Manage Seats"** section at top: horizontal scrollable row of seat numbers
- **Add seats** (input count → bulk create) and **delete seats** (select & remove)
- Edit seat number capability
- Keep existing color-coded grid below

### 5. Attendance History — Mobile Redesign
**File: `src/pages/AttendanceHistory.tsx`**
- Top: member selector dropdown (default "All Students")
- 30-day horizontal scrollable calendar (already exists, keep it)
- Below calendar: **horizontal scrollable table** with columns: Student Name | Entry Time (green text) | Exit Time (red text)
- Entry shown with green background/text, Exit with red background/text
- Responsive: same layout on mobile and desktop

### 6. Admin Chat — Student Chat Hub Style
**File: `src/pages/AdminChat.tsx`**
- Add **tab navigation**: Library Chat | Marketplace | Broadcast | Community
- Library Chat: existing conversation list
- Broadcast: existing broadcast feature (admin-only, create announcements)
- Community: link to community messages
- Marketplace: discover listings
- Add **quick Discover** button to browse libraries/listings

### 7. Staff Management — Full Details
**File: `src/pages/StaffManagement.tsx`**
- Add **address** field to staff add form
- Show full details (name, number, address) on staff cards
- Need DB migration to add `address` column to `staff` table

### 8. Library Board — Professional Info Display
**File: `src/pages/More.tsx` (or new section in Dashboard)**
- At top of More page, expand library card into a **4-section board**:
  1. Library name, owner name, short description
  2. Features/Facilities list
  3. Full address (Amazon/Flipkart style: pin code, area, location)
  4. Special discount section (if any)

### 9. Admin Listings — Toggle Switch
**File: `src/pages/admin/AdminListings.tsx`**
- Add **switch/toggle** at top: "My Listings" vs "Inquiries & Requests"
- Inquiries tab shows listing contact requests from students

### 10. Membership Requests — Inquiry Style
**File: `src/pages/MembershipRequests.tsx`**
- Show as **"Student Inquiries"** with full profile details
- Add easy **contact option** (open chat with student directly)
- Show student name, class, course, college, city prominently

---

## Database Migration
- Add `address` column (text, nullable) to `staff` table

## Files Modified
| File | Change |
|------|--------|
| `src/components/BottomNav.tsx` | Nav rename & reorder |
| `src/components/AdminSidebar.tsx` | Members → Students |
| `src/pages/Members.tsx` | Yearly sub, batch, payment fields, photo upload, generate ID |
| `src/pages/Seats.tsx` | Bulk add/delete seats, horizontal management |
| `src/pages/AttendanceHistory.tsx` | Horizontal entry/exit table with green/red colors |
| `src/pages/AdminChat.tsx` | Tab-based layout like student chat hub |
| `src/pages/StaffManagement.tsx` | Add address field, full detail cards |
| `src/pages/More.tsx` | Professional library board with 4 sections |
| `src/pages/admin/AdminListings.tsx` | Listings/Inquiries toggle |
| `src/pages/MembershipRequests.tsx` | Inquiry-style with contact option |
| DB migration | Add `address` to `staff` table |

