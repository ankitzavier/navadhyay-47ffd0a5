

# Comprehensive UI Overhaul: Auth, Student, Admin, Attendance, Analytics, Notifications

## Overview
This is a large upgrade covering: (1) Auth page login/signup layout fix, (2) Library detail with inquiry form + reviews, (3) Student attendance calendar with color-coded days, (4) Student scanner direct scan, (5) My Library expanded details, (6) Admin master QR code, (7) Admin attendance UI with horizontal calendar + member selector + export, (8) Admin seat management with member list below, (9) Analytics as separate pro section in More, (10) Notice board for admin + student, (11) Back button on every page, (12) Student bottom nav with tools section.

---

## 1. Auth Page Fix
- Move Login/Signup toggle buttons **below** the main submit button (bottom of card)
- Keep role toggle at top, Google button next, email form, submit button, then auth mode toggle at very bottom

## 2. Library Detail Page (Student)
- Add "Register" button that opens a form: Name, Phone, Address, Preferred Time Shift (dropdown), Inquiry message
- Below Register: show student reviews section — students who joined can leave a text review
- Add filter button for reviews
- Show seat count, timings, pricing, address prominently
- Back button at top

## 3. Student Attendance Calendar (My Library)
- When student clicks a joined library card, expand to show:
  - Admission date, total payments, attendance count
  - A **horizontal scrollable calendar** (month view) where:
    - Green = attended that day
    - Red = absent/missed
  - Filter by month selector above calendar
  - List of attendance entries below calendar

## 4. Student Scanner — Direct QR Scan
- Remove the self check-in button approach
- Instead: show a camera scanner that reads the **admin's master QR code**
- When scanned, automatically creates entry/exit log (toggles)
- Show current status (checked in / not checked in)
- Keep QR code display for admin to scan as backup

## 5. Admin Master QR Code
- On the admin Scanner page, add a "My Library QR" section at top showing a **master QR code** (value = library ID)
- Students scan this QR to check in/out
- Below: keep existing camera/manual entry scanner for admin to scan student codes
- Camera viewfinder at top with clean UI

## 6. Admin Attendance UI Redesign
- Top: **Member selector dropdown** (select a member to view their history)
- Below: **Horizontal scrollable calendar** showing days, color-coded (green = present, red = absent)
- Below calendar: **Table/list** showing entry time, exit time, duration, seat number for selected date
- Name column and all details shown horizontally
- **Export buttons**: PDF, Excel, Google Sheets
- Date range filter

## 7. Admin Seat Management — Member List Below
- Keep existing seat grid
- Add a **member list** below seats showing: Name, Entry Time, Exit Time, Shift/Time, Join Date
- Export option (PDF + Excel)

## 8. Analytics as Separate Pro Section
- Move Analytics out of sidebar nav into **More** page as a premium-looking section
- Add more charts: occupancy rate, member growth, revenue breakdown, peak days
- Better card layouts with gradients

## 9. Notice Board
- **Admin More page**: Add "Notices" section where admin can create notices (title + message)
- Notices get stored in `notifications` table with type = 'notice' and sent to all students of that library
- **Student More page**: Add "Notices" section at top showing library-specific notices
  - Each notice shows which library it's from
  - Sorted by date

### Database: Need a migration to allow admin to insert notifications for all students of their library (batch insert)

## 10. Back Button on Every Page
- Add `ArrowLeft` back button at top-left of every inner page (not home/dashboard)
- Uses `navigate(-1)`

## 11. Student Bottom Nav Update
- Keep 5 tabs: Home, Discover, Scanner, My Library, More
- In between Discover and Scanner, the Scanner icon should be more prominent (slightly larger, centered)
- Add small tools/chat icons in the student More page (future tools heading)

## 12. Membership Approval → Real-time Library Add
- When admin approves membership, also auto-create a `members` record in the `members` table matching the student's info + unique_code
- This ensures the attendance system works (it queries `members` table)

---

## Database Migration Required

```sql
-- Add RLS policy for admin to batch-insert notices for their library students
-- No new tables needed - use existing notifications table
-- Need to ensure members record is created on membership approval
```

No new tables. The existing `notifications` table handles notices. A database function or app-level logic will handle batch-inserting notices.

---

## Files to Create
- None (all modifications to existing files)

## Files to Modify
- `src/pages/Auth.tsx` — move login/signup toggle below submit
- `src/pages/student/LibraryDetail.tsx` — inquiry form, reviews, back button
- `src/pages/student/MyLibrary.tsx` — attendance calendar, expanded library details
- `src/pages/student/StudentScanner.tsx` — camera scanner for master QR + auto check-in
- `src/pages/Scanner.tsx` — master QR code display, camera at top
- `src/pages/AttendanceHistory.tsx` — horizontal calendar, member selector, export
- `src/pages/Seats.tsx` — member list below seat grid, export
- `src/pages/Analytics.tsx` — enhanced charts
- `src/pages/More.tsx` — notices section, analytics link
- `src/pages/student/StudentMore.tsx` — notices section with library info
- `src/pages/MembershipRequests.tsx` — auto-create member record on approval
- `src/pages/Dashboard.tsx` — back button not needed (home page)
- `src/pages/Members.tsx` — back button
- `src/pages/Billing.tsx` — back button
- `src/pages/Settings.tsx` — back button
- `src/pages/student/StudentSearch.tsx` — back button
- `src/pages/student/StudentProfile.tsx` — back button

