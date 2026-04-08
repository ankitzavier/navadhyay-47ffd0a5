

# Comprehensive Student UX Overhaul

This plan covers 8 distinct changes across the student-facing app.

---

## Changes Summary

### 1. Leaderboard Page (`src/pages/student/Leaderboard.tsx`)
New page showing top students by attendance streak. Uses `attendance_logs` to compute streaks per student, ranked with gold/silver/bronze badges (Trophy, Medal icons). Accessible from Student Home and bottom nav area.

### 2. Bottom Nav: Replace Chatbot FloatingButton with "+" Create Button
- In `FloatingChatButton.tsx`: Change icon from `MessageCircle` to `Plus`, navigate to `/student/create-listing` instead of `/student/chat`
- Chatbot remains accessible via Study Tools section on home page

### 3. Pin Code Field in Listings & Address
- Add `pin_code` column to `listings` table (DB migration)
- Add `pin_code` field in `CreateListing.tsx` form
- In `StudentSearch.tsx`: Add pin code filter — users in the same area see listings matching their pin code first
- In profiles: Add `pin_code` to profiles table for user's own pin code

### 4. Real-time Listings (Service Listings open like admin view)
- When clicking a listing in search results, open a full detail page (not just a dialog) at `/student/listing/:id` with complete info, images, contact, and rating
- Use Supabase Realtime subscription on `listings` table for live updates

### 5. Discover/Search Page Overhaul
- Add horizontal scroll sections per category (PG, Hostels, Libraries) on the search page — 3 sections with horizontal cards
- Add a "View All" link per section that opens a full-page filtered view
- Full-page view has pricing filters, sort options, and infinite scroll

### 6. Study Timer: 45/5 Split with Flow Animation
- Change `StudyTimerDialog` from 25/5 to 45/5 (45 min study, 5 min break)
- Add a small animated flower/plant that grows as the timer progresses (CSS animation using scale transform)
- Show current session count

### 7. Level System (10 Levels) on Student Home
- Add a "Your Level" section showing levels 1-10 based on total attendance days
- Level thresholds: L1=1day, L2=5, L3=10, L4=20, L5=35, L6=50, L7=75, L8=100, L9=150, L10=200
- Trophy/cup icon for current level with celebratory animation (confetti CSS)
- Levels displayed as a horizontal progress bar with milestone markers

### 8. My Hub Heading
- In `MyLibrary.tsx`: Change page heading from "My Library" to "My Hub"
- Already done in bottom nav label, just need page title consistency

---

## Database Migration

```sql
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS pin_code text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS pin_code text;
```

## Route Changes (`App.tsx`)
- Add `/student/leaderboard` route

## Files to Create
- `src/pages/student/Leaderboard.tsx`

## Files to Modify
- `src/pages/student/StudentHome.tsx` (levels section, timer 45/5, leaderboard link)
- `src/pages/student/StudentSearch.tsx` (horizontal scroll sections, pin code filter, full-page detail view)
- `src/pages/student/CreateListing.tsx` (pin code field)
- `src/pages/student/MyLibrary.tsx` (heading change)
- `src/components/FloatingChatButton.tsx` (+ icon, create-listing nav)
- `src/components/StudentBottomNav.tsx` (no change needed, already says "My Hub")
- `src/App.tsx` (add leaderboard route)

