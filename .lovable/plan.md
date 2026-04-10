

# Study Tracker + Admin Onboarding Fix

## 1. Database: Study Tracker Table

Create a `study_logs` table:
```sql
CREATE TABLE public.study_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  hours numeric NOT NULL DEFAULT 0,
  subject text,
  notes text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, date)
);
```
With RLS policies so students can manage their own logs.

## 2. Study Tracker Page (`src/pages/student/StudyTracker.tsx`)

New page with:
- **Daily log form**: Input hours studied today, optional subject/notes
- **Weekly chart**: Bar chart showing hours per day (last 7 days) using Recharts
- **Monthly chart**: Toggle to see last 30 days as a line/area chart
- **Stats cards**: Total hours this week, average daily hours, streak count
- **Quick log**: Tap to log today's hours with a simple number input

## 3. Student Home Integration

Add a "Study Tracker" card/icon in the student tools section, linking to `/student/study-tracker`.

## 4. Admin Onboarding Fix

The current onboarding already navigates to `/dashboard` on completion (line 114). The issue is likely that after form submission, the query cache invalidation + navigation happens but the `AdminRoute` guard redirects back because the library data hasn't loaded yet. Fix: ensure `navigate('/dashboard')` fires only after the query cache has been updated and the library data is confirmed available.

## Files

| Action | File |
|--------|------|
| Migration | Create `study_logs` table with RLS |
| Create | `src/pages/student/StudyTracker.tsx` — full tracker with charts |
| Modify | `src/pages/student/StudentHome.tsx` — add Study Tracker to tools |
| Modify | `src/App.tsx` — add `/student/study-tracker` route |
| Modify | `src/pages/Onboarding.tsx` — ensure reliable redirect to dashboard |

