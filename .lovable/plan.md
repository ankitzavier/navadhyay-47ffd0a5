

User wants 3 things:
1. **My Listings expansion** — admin-side `/admin/listings` add categories: Staff/Teacher, Books, Notes, Services, Equipment with category-specific add dialog
2. **Public @username profile** at `/u/:username` + username editing in Student Profile
3. **Bill Manage page** — clickable "View Fee List" full page, month selector, horizontal student list, click student → inline summary with payment edit

# Plan: Listings Categories, @Username Profiles & Fee List Manager

## 1. My Listings — Category Support (`src/pages/admin/AdminListings.tsx`)
- Add **"+ Add Listing"** button at top-right
- Dialog with category selector: **Staff/Teacher | Books | Notes | Services | Equipment | Coaching | Library | Hostel | PG**
- Category-specific fields:
  - Staff/Teacher: name, role (teacher/librarian/cleaner), phone, subject
  - Books: title, author, price, condition
  - Notes: subject, class, price, file/link
  - Services: title, type (printing/wifi/snacks), price
  - Equipment: name, type, price/rent, condition
- Saves into `listings` table using `type` column + tags/description for extra fields
- Filter chips at top to view by category

## 2. Public @Username Profile

**DB**: `username` column already exists in `profiles`. Add unique partial index.

**New page**: `src/pages/UserProfile.tsx` at `/u/:username`
- Loads profile by `username`, shows: avatar, display name, @username, city, college, course, referral count
- If user is library admin → show their library card with link to `/student/library/:id`
- If user has listings → show recent listings
- "Message" button → opens chat with this user

**Student Profile edit** (`src/pages/student/StudentProfile.tsx`):
- Add username input field (with @ prefix), validates uniqueness on save
- Show share link `navadhyay.app/u/{username}`

**Routing** (`src/App.tsx`): add `/u/:username` route

**Tap-to-open**: update chat avatars/names in `StudentChatHub.tsx` and `AdminChat.tsx` to navigate to `/u/:username` when tapped

## 3. Bill Manage — Fee List Full Page

**New page**: `src/pages/admin/FeeList.tsx` at `/admin/fee-list`
- Header: month selector (dropdown of last 12 months)
- **Horizontal scrollable list** of all students for selected month — each card: avatar, name, member code, status badge (Paid/Pending/Overdue)
- Click card → expands inline **summary box**: amount due, amount paid, dues, payment date, edit button
- Edit button → inline form to update paid amount, mark paid/pending, add note
- Saves to `billing_records` table with realtime sync
- "Send Reminder" quick action sends notification to student

**Billing page link** (`src/pages/Billing.tsx`):
- Add prominent **"View Full Fee List →"** card at top that navigates to `/admin/fee-list`

## Files Modified/Created
| File | Change |
|------|--------|
| `src/pages/admin/AdminListings.tsx` | + Add Listing dialog with category fields |
| `src/pages/UserProfile.tsx` (new) | Public @username profile page |
| `src/pages/student/StudentProfile.tsx` | Username edit field |
| `src/pages/StudentChatHub.tsx`, `AdminChat.tsx` | Tap-to-open profile |
| `src/pages/admin/FeeList.tsx` (new) | Full fee list with month + edit |
| `src/pages/Billing.tsx` | Link to fee list |
| `src/App.tsx` | `/u/:username` and `/admin/fee-list` routes |
| DB migration | Unique index on `profiles.username` |

