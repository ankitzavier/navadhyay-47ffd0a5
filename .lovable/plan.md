

# Earn Money Tasks, Requests/Contact, Chatbot AI, Notes, Discovery & Home Improvements

## Overview
8 changes: (1) Functional Earn Money micro-tasks, (2) Requests/Contact section in More for students & admin, (3) Profile save success popup, (4) StudentHome layout fixes (rename heading, remove Survey, add Earn section with Server+Task icons), (5) Notes tool functional, (6) Chatbot uses Gemini AI instead of admin chat, (7) Community shows "Coming Soon", (8) Discovery filter toggle for Student/Admin moved to right side with proper select dropdown.

---

## 1. Earn Money: Micro-Task System

**Database migration**: Create `micro_tasks` table:
```sql
CREATE TABLE public.micro_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  reward numeric NOT NULL DEFAULT 0,
  type text NOT NULL DEFAULT 'task',
  status text DEFAULT 'open',
  created_by uuid,
  claimed_by uuid,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.micro_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view open tasks" ON public.micro_tasks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can claim tasks" ON public.micro_tasks FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Admins can create tasks" ON public.micro_tasks FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
```

**New file: `src/pages/student/EarnMoney.tsx`**
- List available micro-tasks (surveys, small tasks) with reward amounts
- Students can claim/complete tasks
- Two tabs: "Server" (data entry type tasks) and "Tasks" (surveys, reviews)
- Add route `/student/earn` in App.tsx

## 2. Requests/Contact Section

**`src/pages/student/StudentMore.tsx`**:
- Below "My Listings", add "Requests / Contact" card
- Query notifications where type='contact_request' for the student's listings
- Show count badge

**`src/pages/More.tsx` (admin)**:
- Add "Listing Inquiries" menu item showing contact requests from students on admin listings

## 3. Profile Save Success Popup
- In `StudentHome.tsx` onboarding dialog, after save show a success dialog/toast with checkmark: "Profile Completed!"
- Use a brief Dialog with success animation before closing

## 4. StudentHome Layout Fixes
**`src/pages/student/StudentHome.tsx`**:
- Rename "Browse" heading to **"Find Your Need"** (as section title for categories)
- Rename "Student Tools" — keep heading as **"Study Tools"**
- Remove "Survey" from studentTools array
- Replace with just: Notes, Chatbot, Community
- **Earn Money section**: Replace single card with a heading "Earn by Doing Small Tasks" and two icon cards side-by-side: Server (data tasks) and Task (surveys) — both link to `/student/earn`

## 5. Notes Tool Functional
**New file: `src/pages/student/StudentNotes.tsx`**
- Simple note-taking page with local storage persistence
- List of notes, create/edit/delete
- Add route `/student/notes` in App.tsx
- Update StudentHome and StudentMore to navigate to `/student/notes`

## 6. Chatbot = AI Chatbot (Gemini)
**Modify `src/pages/student/StudentChat.tsx`**:
- Replace the library admin chat with an AI chatbot powered by Gemini
- Create edge function `supabase/functions/ai-chat/index.ts` that calls Gemini via Lovable AI gateway
- ChatGPT-like UI: student sends message, gets AI response
- Keep conversation history in state (not persisted)
- Admin chat moves to a separate page if needed, or stays as secondary option

## 7. Discovery Filter Toggle Fix
**`src/pages/student/StudentSearch.tsx`**:
- Move the Student/Admin/Both toggle to be next to the Filter button on the right side
- Replace ToggleGroup with a Select dropdown: options "All Posts", "Student Only", "Admin Only"
- Show it for ALL listing types (not just listings/notes)
- Place it opposite the Filter button in the same row

## 8. Admin Requests Section
**`src/pages/More.tsx`**:
- Add "Listing Inquiries" in menuItems linking to a section showing contact requests

---

## Database Migration
```sql
CREATE TABLE public.micro_tasks (...);
```

## New Files
- `src/pages/student/EarnMoney.tsx` — micro-task listings
- `src/pages/student/StudentNotes.tsx` — simple notes tool
- `supabase/functions/ai-chat/index.ts` — Gemini AI chatbot edge function

## Modified Files
- `src/App.tsx` — add routes for EarnMoney, StudentNotes
- `src/pages/student/StudentHome.tsx` — layout fixes, heading renames, remove Survey, Earn section
- `src/pages/student/StudentChat.tsx` — convert to AI chatbot
- `src/pages/student/StudentMore.tsx` — add Requests/Contact card, update tool links
- `src/pages/student/StudentSearch.tsx` — move post filter to dropdown next to filters
- `src/pages/More.tsx` — add Listing Inquiries menu item

