
User wants:
1. Remove + icon for hostel/PG/coaching from student-side (admin-only adds these)
2. Admin "+" click should directly open Add Student dialog (real-time)
3. More section: add 2 buttons - "Expense" and "Shift In Time" (library shift selection with custom names like "Special Batch")
4. Seat numbers shown at corner/middle for easy student identification
5. Bills page: + button to add student payment in real-time, showing name/payment/dues, syncing new students with bills

# Plan: Admin Quick Actions, Bills Sync & Shift Naming

## Changes

### 1. Restrict listing creation to admins only
**File: `src/pages/student/CreateListing.tsx`** (and entry points)
- Remove/hide "+" Create Listing button for `hostel`, `pg`, `coaching` types from student side
- Restrict student listings to only `room_rent`, `notes`, `services` (peer-to-peer)
- Admin side keeps full create access via `/admin/listings`

### 2. Admin "+" → Opens Add Student dialog directly
**File: `src/pages/Dashboard.tsx` / `src/components/FloatingChatButton.tsx` (admin context)**
- Replace any admin-context "+" FAB with one that opens the Add Student dialog from `Members.tsx`
- Lift Add Student dialog to be reusable (extract to `src/components/AddStudentDialog.tsx`)
- Real-time: on submit, invalidate `members` and `billing` queries

### 3. More page: Add "Expense" & "Shift In Time" buttons
**File: `src/pages/More.tsx`**
- Add 2 quick-action buttons in the admin More page:
  - **Expense** → navigates to new `/admin/expenses` page (track library expenses)
  - **Shift In Time** → opens shift management dialog (uses `libraries.shifts` jsonb)
- Each shift has: custom name (e.g. "Special Batch", "Morning"), start_time, end_time

### 4. Shift naming in Settings
**File: `src/pages/Settings.tsx`**
- Update Shifts & Timing section to allow **custom name field** per shift (already jsonb, just add `name` key)
- Format: `{ name: "Special Batch", start: "06:00", end: "10:00" }`

### 5. Seat number display position
**File: `src/pages/Seats.tsx`**
- Move seat number badge to **center** of each seat tile (currently corner)
- Larger font, bold, easy to read for students

### 6. Bills real-time sync with students
**File: `src/pages/Billing.tsx`**
- Add **"+" button** at top → opens "Add Payment" dialog
- Dialog: select student (dropdown from members), enter amount paid, dues amount, description
- Inserts into `billing_records` (status `paid` for paid amount, `pending` for dues)
- Show columns: Student Name | Paid | Dues | Status
- When new student added via Members, auto-create initial billing record (subscription fee)
- Realtime: subscribe to `billing_records` channel for live updates

### 7. New Expense tracking (optional minimal)
**File: `src/pages/admin/Expenses.tsx`** (new)
- Simple list + add form: title, amount, date, category
- Requires new `expenses` table

---

## Database Migration
```sql
CREATE TABLE public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  library_id uuid NOT NULL,
  title text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  category text DEFAULT 'general',
  expense_date date DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage own expenses" ON public.expenses
  FOR ALL USING (library_id IN (SELECT get_admin_library_ids(auth.uid())))
  WITH CHECK (library_id IN (SELECT get_admin_library_ids(auth.uid())));
```

## Files Modified
| File | Change |
|------|--------|
| `src/pages/student/CreateListing.tsx` | Restrict types to peer-to-peer only |
| `src/components/AddStudentDialog.tsx` (new) | Extracted reusable dialog |
| `src/pages/Members.tsx` | Use extracted dialog |
| `src/pages/Dashboard.tsx` | Admin "+" FAB → opens Add Student |
| `src/pages/More.tsx` | Add Expense & Shift In Time buttons |
| `src/pages/Settings.tsx` | Shift name field |
| `src/pages/Seats.tsx` | Seat number centered, larger |
| `src/pages/Billing.tsx` | + Add Payment dialog, realtime sync, dues column |
| `src/pages/admin/Expenses.tsx` (new) | Expense tracking page |
| `src/App.tsx` | Add `/admin/expenses` route |
| DB migration | Create `expenses` table |
