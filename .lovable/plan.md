

# Enhanced Analytics, Onboarding Types, Coaching Category, and Discovery Filters

## Overview
This upgrade adds: (1) Pro-level analytics with occupancy/growth/revenue charts, (2) Business type selection in onboarding (Library, Hostel, PG, Coaching, School), (3) Coaching as a new discoverable category, (4) Login page back button, (5) City/area/location filters in Discover, (6) Student listing system with access codes for rooms/services.

---

## 1. Pro Analytics (`src/pages/Analytics.tsx`)
Add new chart sections with tabs:
- **Occupancy Rate**: Daily occupancy % (occupied seats / total seats) as area chart
- **Member Growth**: Monthly new members trend as line chart
- **Revenue Breakdown**: Pie/donut chart showing revenue by billing type
- **Retention Rate**: Members who renewed vs churned
- Summary cards with animated counters and gradient backgrounds
- Time range filter (7 days / 30 days / 90 days)

## 2. Onboarding Business Type Selection
Add a **Step 0** before current Step 1 in `src/pages/Onboarding.tsx`:
- "What type of business do you run?"
- Options: Library, Hostel, PG, Coaching Center, School
- Store selection in a new `business_type` column on `libraries` table
- Adjust subsequent steps based on type (e.g., coaching doesn't need "seats", hostel doesn't need "hourly rate")

**Database migration**: Add `business_type text default 'library'` to `libraries` table.

## 3. Coaching Category
- Add "Coaching" to student home categories grid and discover search
- Query `libraries` table where `business_type = 'coaching'`
- No new table needed — reuse `libraries` with business_type filter

## 4. Auth Page Back Button
- Add `ArrowLeft` back button at top-left of `src/pages/Auth.tsx` that navigates to `/` (landing)

## 5. Discovery Filters (`src/pages/student/StudentSearch.tsx`)
- Add filter bar below search: City dropdown, Area input, type tabs (All, Library, Hostel, PG, Coaching)
- Filter results by city/area using `.ilike()` queries
- Horizontal scrollable filter chips

## 6. Student Listings & Access Codes
- New `listings` table: id, user_id, type (room_rent, coaching, service), title, description, price, access_code (6-digit), contact, city, area, created_at
- Student home gets a `+` FAB button to create listings
- New page `src/pages/student/StudentListings.tsx` showing own listings with access codes
- Other students can find listings in Discover section
- Access code displayed prominently on each listing card

**Database migration**:
```sql
CREATE TABLE public.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL DEFAULT 'room_rent',
  title text NOT NULL,
  description text,
  price numeric,
  access_code text DEFAULT lpad(floor(random()*999999)::text, 6, '0'),
  contact text,
  city text,
  area text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view listings" ON public.listings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can manage own listings" ON public.listings FOR ALL USING (auth.uid() = user_id);
```

## 7. Tab UI Consistency
- Ensure all tab components use the same rounded-xl mobile-style toggle on both mobile and desktop (match the auth page role toggle style)

## 8. Reviews with Google Links
- Add `google_maps_link` column to `libraries` table
- Show Google Maps link on library detail page
- Reviews already exist — ensure they show in real-time

---

## Files to Modify
- `src/pages/Analytics.tsx` — complete rewrite with pro charts, tabs, time filters
- `src/pages/Onboarding.tsx` — add business type step, adapt fields per type
- `src/pages/Auth.tsx` — add back button
- `src/pages/student/StudentHome.tsx` — add Coaching category, + FAB button
- `src/pages/student/StudentSearch.tsx` — add city/area filter bar, coaching type
- `src/components/StudentBottomNav.tsx` — no change needed

## Files to Create
- `src/pages/student/StudentListings.tsx` — create/view own listings with access codes
- `src/pages/student/CreateListing.tsx` — form to create a new listing

## Database Migrations
1. Add `business_type` column to `libraries`
2. Add `google_maps_link` column to `libraries`
3. Create `listings` table with RLS

