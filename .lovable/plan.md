

# Comprehensive Feature Upgrade: Reviews, Listings, Chat, Discovery, Staff Management

## Overview
This plan covers: (1) Google Maps link + reviews on library detail, (2) Student entry with unique number for attendance, (3) Membership request with full student details, (4) Smarter analytics, (5) Student More section improvements with tools/chat/help, (6) Student listings restricted to room_rent/service/notes/books only, (7) Admin "+" FAB for adding coaching/library/PG/rooms, (8) Admin More with staff management, (9) Real-time chat section, (10) Student sell & earn section, (11) Discovery filters with city/district/area without Google Maps API, (12) Student onboarding with class/course details.

---

## 1. Library Detail: Google Maps + Reviews

**File: `src/pages/student/LibraryDetail.tsx`**
- Show Google Maps link (from `libraries.google_maps_link`) as a clickable "Get Directions" button below address
- Add reviews section below membership card:
  - Two tabs: "App Reviews" and "Google Reviews"
  - App Reviews: students with approved membership can post text reviews (1-5 star rating + text)
  - Google Reviews: show the Google Maps link with "View on Google Maps" button
  - Filter reviews by rating (All, 5, 4, 3, 2, 1)
  - Each review shows student name, rating stars, date, text

**Database migration needed**: Create `reviews` table:
```sql
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  library_id uuid NOT NULL,
  user_id uuid NOT NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  text text,
  created_at timestamptz DEFAULT now()
);
-- RLS: anyone authenticated can read, users can insert/update own
```

## 2. Student Entry with Unique Number

- In `StudentScanner.tsx`, when check-in happens, show the entry number (count of today's entries + 1) as a prominent display
- In attendance logs, the entry sequence number helps track order of arrival

## 3. Membership Requests: Full Student Details

**File: `src/pages/MembershipRequests.tsx`**
- Show expanded student details in pending cards: display_name, city, email, class/course (from profile), membership requested date
- Add student details from their profile (requires joining profiles table which is already done)

**Database migration**: Add `class_name`, `course` columns to `profiles` table for student details.

**File: `src/pages/Onboarding.tsx` (student equivalent)**
- During student signup/first login, collect: class/course, college name — store in profiles table

## 4. Smarter Analytics

**File: `src/pages/Analytics.tsx`**
- Add "Retention Rate" metric: members who have attendance in last 7 days / total active members
- Add "Average Session Duration" from attendance_logs duration_minutes
- Add "Today's Summary" card at top: entries today, exits today, currently inside
- Keep existing charts but make them more responsive

## 5. Student More Section Improvements

**File: `src/pages/student/StudentMore.tsx`**
- Add tools grid with more options:
  - Writing Notes (placeholder)
  - Home Tuition (placeholder — future listing type)
  - Sell & Earn (link to create listing with type=sell)
  - Chat (link to chat page)
- Add Help & Support page link (existing card, make it functional with basic FAQ accordion)
- Add Privacy & Terms page link (basic static content)
- Notices section: show which library each notice is from (already shows library name in message)

## 6. Student Listings: Restricted Types

**File: `src/pages/student/CreateListing.tsx`**
- Remove "Coaching" type from student listing options
- Student can only create: Room Rent, Service, Notes/Books (sell), Home Tuition
- Add "Notes & Books" type for sell & earn feature
- Add "Home Tuition" type

## 7. Admin "+" FAB for Adding Listings

**File: `src/pages/More.tsx` (admin)**
- Add a "+" FAB button on admin More page
- Opens a dialog to create admin listings: Coaching, Library branch, PG, Room, Hostel
- These get added to the `listings` table with user_id = admin's id
- Admin can list anything; students are restricted

## 8. Admin Staff Management

**File: `src/pages/More.tsx`**
- Add "Staff Management" menu item in More section
- Links to a new page `src/pages/StaffManagement.tsx`
- Simple CRUD: add staff name, role (Teacher, Manager, Receptionist, etc.), phone, status
- Store in a new `staff` table

**Database migration**: Create `staff` table:
```sql
CREATE TABLE public.staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  library_id uuid NOT NULL,
  name text NOT NULL,
  role text NOT NULL DEFAULT 'staff',
  phone text,
  status text DEFAULT 'active',
  created_at timestamptz DEFAULT now()
);
-- RLS: admins can CRUD on their library's staff
```

## 9. Real-time Chat (Basic)

**New page: `src/pages/student/StudentChat.tsx`**
- Simple chat interface between student and library admin
- Uses `notifications` table with type='chat' or a new `messages` table
- Real-time via Supabase Realtime subscription
- Minimalist ChatGPT-like UI: messages list + input at bottom

**Database migration**: Create `messages` table:
```sql
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL,
  receiver_id uuid NOT NULL,
  library_id uuid NOT NULL,
  text text NOT NULL,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
-- RLS: sender or receiver can read/insert
```

## 10. Student Sell & Earn

- Add "Notes & Books" and "Home Tuition" as listing types in CreateListing
- On StudentHome, change the tip card to "Sell & Earn" section promoting selling notes/books
- In Discover, add a "Notes" tab that filters listings by type='notes_books'

## 11. Discovery Filters: City/District/Area (No Google Maps API)

**File: `src/pages/student/StudentSearch.tsx`**
- Add Area input alongside City filter
- Add District/Mohalla input field
- All filtering done via `.ilike()` queries on address/city/area columns — no external API needed
- Horizontal filter chips showing active filters with clear buttons

## 12. Student Onboarding Details

- When student first signs up, show a simple profile completion dialog asking for: Display Name, City, Class/Course, College/School name
- Store in `profiles` table (new columns: `class_name`, `course`, `college_name`)
- This data shows in membership requests for admins

---

## Database Migrations Summary

1. **reviews table**: library_id, user_id, rating, text
2. **staff table**: library_id, name, role, phone, status
3. **messages table**: sender_id, receiver_id, library_id, text, read + realtime
4. **profiles table**: Add columns `class_name`, `course`, `college_name`

## New Files
- `src/pages/StaffManagement.tsx` — admin staff CRUD
- `src/pages/student/StudentChat.tsx` — real-time chat

## Modified Files
- `src/pages/student/LibraryDetail.tsx` — Google Maps link, reviews with tabs/filters
- `src/pages/student/StudentScanner.tsx` — entry number display
- `src/pages/MembershipRequests.tsx` — show full student details
- `src/pages/Analytics.tsx` — retention, avg duration, today summary
- `src/pages/student/StudentMore.tsx` — expanded tools, chat, sell & earn links
- `src/pages/student/CreateListing.tsx` — add Notes/Books + Home Tuition, remove Coaching
- `src/pages/More.tsx` — add FAB, staff management link
- `src/pages/student/StudentSearch.tsx` — area/district filters, Notes tab
- `src/pages/student/StudentHome.tsx` — sell & earn section, restrict FAB to student-only types
- `src/App.tsx` — add routes for StaffManagement, StudentChat
- `src/pages/student/StudentProfile.tsx` — show class/course info

