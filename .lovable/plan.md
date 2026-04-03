

# Two-Role Auth System: Admin & Student with Separate Experiences

## Overview
Replace the current phone OTP login with a Google-based auth system that has a **role switch toggle** (Student / Library Admin) on the login page. Each role gets a completely separate app experience after login.

## Auth Flow
```text
Landing Page → "Get Started" → Auth Page
  ├─ Toggle: [Student] / [Library Admin]
  ├─ "Sign in with Google" button
  └─ After Google sign-in:
       ├─ Student → user_roles table entry → Student Home (direct, no onboarding)
       └─ Admin → user_roles table entry → has library? → Dashboard : Onboarding
```

## What Gets Built

### 1. Database Migration
- **`user_roles` table**: `user_id` (uuid, references auth.users), `role` (enum: admin/student), unique constraint
- **`profiles` table**: `user_id`, `display_name`, `avatar_url`, auto-created via trigger on signup
- **`has_role()` security definer function** for RLS policies
- RLS policies on both tables

### 2. Landing Page (`/`)
- Hero section with "Get Started" CTA button
- Features overview, clean Deep Blue design
- Desktop-responsive layout

### 3. Auth Page Rewrite (`/auth`)
- **Role toggle/switch** at the top: "Student" and "Library Admin" tabs
- **Google Sign In** button (using `lovable.auth.signInWithOAuth("google")`)
- Remove phone OTP entirely
- On successful login, insert role into `user_roles` table, then redirect based on role

### 4. Student Pages (New)
- **`/student/home`** — Welcome screen with search bar, category cards (Libraries, Hostels, PGs)
- **`/student/search`** — Search/browse libraries with filters
- **`/student/profile`** — Student profile page
- **`StudentBottomNav`** component — Home, Search, Profile tabs

### 5. Attendance History Page (`/attendance-history`)
- Table of check-in/check-out logs
- Filters: date range picker, member name search
- Shows entry time, exit time, duration, seat number

### 6. Updated Routing (`App.tsx`)
- After login, check `user_roles` table to determine role
- Admin routes stay as-is (dashboard, members, scanner, etc.)
- Student routes: `/student/home`, `/student/search`, `/student/profile`
- Role stored in AuthContext for global access

### 7. Desktop Responsive
- All pages get max-width containers
- Admin pages: sidebar nav on desktop, bottom nav on mobile
- Student pages: same pattern

## Files to Create
- `src/pages/Landing.tsx`
- `src/pages/student/StudentHome.tsx`
- `src/pages/student/StudentSearch.tsx`
- `src/pages/student/StudentProfile.tsx`
- `src/pages/AttendanceHistory.tsx`
- `src/components/StudentBottomNav.tsx`

## Files to Modify
- `src/pages/Auth.tsx` — complete rewrite with role toggle + Google login
- `src/contexts/AuthContext.tsx` — add role detection from `user_roles` table
- `src/App.tsx` — add landing page route, student routes, role-based routing
- `src/components/BottomNav.tsx` — desktop responsive updates

## Tools Required
- Configure Social Auth tool (for Google OAuth)
- Database migration tool (for user_roles, profiles tables)

