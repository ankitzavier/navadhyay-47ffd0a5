

# Plan: Admin Panel Improvements — Round 2

## Summary
Multiple UI/UX improvements across admin panel: chat discover browse, bottom nav change, seats legend, attendance calendar, More page cleanup, membership approval flow, onboarding logo, student search from Members, and shifts/timing management.

---

## Changes

### 1. Admin Chat — Add "Browse" option under Discover tab
**File: `src/pages/AdminChat.tsx`**
- In the Discover/Marketplace tab, add a **"Browse All"** button that navigates to the student Discover page (`/student/search`) so admin can find libraries, listings, services, notes, etc.
- Show listings with type labels (coaching, library, hostel, PG, notes, services)

### 2. Admin Bottom Nav — Replace "My Hub" with "Bills"
**File: `src/components/BottomNav.tsx`**
- Change "My Hub" → **"Bills"** with `IndianRupee` icon, path `/billing`
- Final nav: `Home | Students | Scanner | Bills | More`

### 3. Seats Page — Clickable Legend with Counts + Real Colors
**File: `src/pages/Seats.tsx`**
- After the color legend, show counts: `Available (12) | Occupied (5) | Reserved (3)`
- Make legend items clickable to filter/highlight seats of that type
- Ensure green/red/yellow colors are vivid and clearly visible

### 4. Student Seat Selection — Easy seat pick in library
**File: `src/pages/student/StudentScanner.tsx` or related student attendance page**
- When student checks in, show available seats from their library for easy selection (grid view like admin seats)

### 5. Attendance History — Vertical Calendar (not horizontal)
**File: `src/pages/AttendanceHistory.tsx`**
- Replace horizontal scrollable calendar with a **vertical grid calendar** (standard month view, 7 columns for days)
- Mobile-friendly: compact cells, tap to select date
- Below calendar: student list with Entry (green), Exit (red), Seat columns
- Keep member selector at top

### 6. More Page — Remove Location & Special Offers sections
**File: `src/pages/More.tsx`**
- Remove Section 3 (Location/Address) and Section 4 (Special Offers/Discount) from the library board card
- Keep only: Section 1 (Identity) and Section 2 (Features)

### 7. Settings — Add Shifts & Timing Management
**File: `src/pages/Settings.tsx`**
- Add a **"Shifts & Timing"** section:
  - For Library: manage multiple shifts (Shift 1: 6AM-2PM, Shift 2: 2PM-10PM, etc.) — stored as JSON in library table
  - For Coaching: manage batch timings (Morning: 10AM-12PM, Evening: 4PM-6PM)
  - Select business type (Library / Coaching / PG) at top of settings
- Add **logo upload** option in settings (upload to `library-images` bucket)
- These shifts will be available for student onboarding selection

### 8. Onboarding — Logo Upload Option
**File: `src/pages/Onboarding.tsx`**
- Add **upload logo** field in the onboarding form (Step 1 or 2) — upload to `library-images` bucket

### 9. Membership Requests — Approval Opens Add Student Form
**File: `src/pages/MembershipRequests.tsx`**
- When admin clicks "Approve", instead of auto-adding, **open the Add Student dialog** (same as Members page) pre-filled with student's profile data (name, class, course, college, city)
- Admin fills remaining details (payment, batch, etc.) and submits to create member + approve membership
- This makes inquiries act as a funnel → proper student registration

### 10. Members Page — Find by User ID / Phone at Top
**File: `src/pages/Members.tsx`**
- Add a prominent search at top: **"Find by User ID or Phone"**
- If student already exists (by phone match), show their info and allow quick add to this library
- Remove Library/Coaching toggle (default from `library.business_type` automatically)

### 11. Admin Listings — Switch for "My Listings" / "Inquiries"
**File: `src/pages/admin/AdminListings.tsx`**
- Already has toggle from last update — verify it works correctly
- Inquiries tab shows listing contact requests with student info

---

## Database Migration
- Add `logo_url` column (text, nullable) to `libraries` table
- Add `shifts` column (jsonb, nullable, default '[]') to `libraries` table for shift/batch timing data

## Files Modified
| File | Change |
|------|--------|
| `src/pages/AdminChat.tsx` | Browse All button in Discover tab |
| `src/components/BottomNav.tsx` | My Hub → Bills |
| `src/pages/Seats.tsx` | Clickable legend with counts + colors |
| `src/pages/AttendanceHistory.tsx` | Vertical calendar grid |
| `src/pages/More.tsx` | Remove Location & Special Offers |
| `src/pages/Settings.tsx` | Shifts/timing management + logo upload |
| `src/pages/Onboarding.tsx` | Logo upload field |
| `src/pages/MembershipRequests.tsx` | Approve → opens add student form |
| `src/pages/Members.tsx` | Find by ID/phone, auto business type |
| DB migration | Add `logo_url` and `shifts` to `libraries` |

