

# Admin Chat View, Student Onboarding, Sell & Earn UI, Discovery Improvements, Listings Enhancement, Profile Editing

## Overview
This plan covers 7 areas: (1) Admin chat dashboard to reply to student messages, (2) Student onboarding flow for class/course/college, (3) Sell & Earn section redesign on StudentHome, (4) Discovery page with admin/student switch and explore mode, (5) CreateListing improvements with tags/images/address, (6) Help & Support and Privacy pages, (7) Student profile editing with all fields.

---

## 1. Admin Chat View
Create `src/pages/AdminChat.tsx`:
- Left panel: list of students who've messaged (query `messages` table grouped by sender, joined with `profiles` for names)
- Right panel: conversation view with selected student, realtime subscription
- Send reply (receiver_id = student's user_id, library_id from admin's library)
- Add route `/admin/chat` in `App.tsx` under AdminRoute
- Add "Messages" menu item in `More.tsx` menu list

## 2. Student Onboarding Flow
- When a student logs in for the first time and profile has no `class_name`/`course`/`college_name`, show a profile completion dialog on `StudentHome.tsx`
- Dialog collects: Display Name, Class, Course, College/School Name, City
- Updates `profiles` table on submit
- One-time only — once filled, never shown again

## 3. Sell & Earn Section on StudentHome
Replace the current single card with:
- "Sell & Earn" heading below search
- 4 horizontal icon buttons: Home Tuition, Notes & Books, Room Rent, Service
- Each navigates to `/student/create-listing?type=<type>`
- Below the Browse categories section, above Your Libraries

## 4. Discovery Page Improvements
**`StudentSearch.tsx`:**
- Add admin/student toggle switch at top next to "Discover" heading — switches between student listings and admin listings (filter by checking if poster has admin role via a simple query or just showing all)
- Add an "Explore" button next to filters — clicking it expands to a full-page grid view (like Flipkart/Amazon) with horizontal scroll sections for PG, Hostels, Coaching, etc.
- Show total post count next to admin/student toggle

## 5. CreateListing Improvements
**`CreateListing.tsx`:**
- Add "Address" field (full address text)
- Add "Tags" field — comma-separated tags or preset chips (Emergency, Urgent, Featured)
- Add "Image" upload — upload to `library-images` storage bucket, store URL in a new `image_url` column on `listings` table
- Add "Google Review Link" field for admin listings

**Database migration**: Add `image_url text`, `tags text[]`, `address text`, `google_review_link text` columns to `listings` table.

## 6. Help & Support and Privacy Pages
- Create `src/pages/student/HelpSupport.tsx` — FAQ accordion with common questions
- Create `src/pages/student/PrivacyTerms.tsx` — static privacy policy and terms text
- Add routes in `App.tsx`
- Link from `StudentMore.tsx` existing cards

## 7. Student Profile Editing
**`StudentProfile.tsx`:**
- Add "Edit Profile" button
- Editable fields: Display Name, Class, Course, College/School, City
- Save to `profiles` table
- Show all current profile info (class, course, college, city, member since)

---

## Database Migration
```sql
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}';
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS address text;
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS google_review_link text;
```

## Files to Create
- `src/pages/AdminChat.tsx` — admin chat dashboard
- `src/pages/student/HelpSupport.tsx` — FAQ page
- `src/pages/student/PrivacyTerms.tsx` — privacy/terms page

## Files to Modify
- `src/App.tsx` — add routes for AdminChat, HelpSupport, PrivacyTerms
- `src/pages/More.tsx` — add Messages menu item
- `src/pages/student/StudentHome.tsx` — Sell & Earn section with 4 icons, student onboarding dialog
- `src/pages/student/StudentSearch.tsx` — admin/student toggle, explore mode, post counts
- `src/pages/student/CreateListing.tsx` — address, tags, image upload, google review link fields
- `src/pages/student/StudentProfile.tsx` — edit profile with all fields
- `src/pages/student/StudentMore.tsx` — link Help & Privacy pages properly

