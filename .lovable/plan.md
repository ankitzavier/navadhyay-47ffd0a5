

# Student Home Redesign, Discovery Toggle Fix, Push Notifications, and More Section Updates

## Overview
This plan covers: (1) Push notifications for new messages to admins, (2) Student Home dashboard redesign with new layout order, (3) Discovery page toggle fix (3-state: Student/Admin/Both), (4) My Listings moved to More with Requests/Contact section, (5) Student tools update with Notes, Chatbot, Community, Earn Money options.

---

## 1. Push Notifications for Admin Messages
- Create a database trigger or insert a notification row when a student sends a message
- In `StudentChat.tsx`, after inserting a message, also insert a notification for the admin (receiver) with type `new_message`
- Admin's `NotificationBell` already picks up new notifications via realtime — no extra work needed
- Add `new_message: '💬'` to the typeIcon map in `NotificationBell.tsx`

## 2. Student Home Dashboard Redesign (`StudentHome.tsx`)
New layout order from top to bottom:
1. **Header** (same sticky header with welcome + notification bell + avatar)
2. **Search bar** — heading changed to "Find what you need" as section title above search
3. **Browse** — horizontal category icons (Libraries, Hostels, PG, Coaching) renamed heading to "Browse"
4. **Sell & Earn** — 4 horizontal icons (Home Tuition, Notes & Books, Room Rent, Service)
5. **Your Libraries** — existing membership cards
6. **Student Tools** — new horizontal scroll section with: Notes, Chatbot, Community, Survey icons
7. **Earn Money** — small card with Server + Task icons, "Complete small tasks and earn" tagline

## 3. Discovery Page Toggle Fix (`StudentSearch.tsx`)
Replace the current admin/student Switch with a 3-button toggle:
- **Student Posts** / **Admin Posts** / **Both** (default: Both)
- When "Both" is selected, show all listings regardless of poster type
- When "Student" is selected, filter listings by non-admin users
- When "Admin" is selected, filter listings by admin users
- Both icons should be toggle-off style when not selected, consistent UI

## 4. My Listings → More Section with Requests/Contact
- Keep "My Listings" in `StudentMore.tsx` as-is
- Add a new "Requests / Contact" card below My Listings that shows all incoming contact requests for the student's listings
- Query messages or a simple contact request count from notifications

## 5. Student More Section Tools Update
Update the tools grid in `StudentMore.tsx`:
- Notes (existing)
- Chatbot (link to chat)
- Community (placeholder)
- Earn Money (small tasks — placeholder)

---

## Files to Modify
- `src/pages/student/StudentChat.tsx` — insert notification on message send
- `src/components/NotificationBell.tsx` — add `new_message` icon
- `src/pages/student/StudentHome.tsx` — reorder sections, add Student Tools and Earn Money sections
- `src/pages/student/StudentSearch.tsx` — replace Switch with 3-state toggle (Student/Admin/Both)
- `src/pages/student/StudentMore.tsx` — update tools, add Requests/Contact card

## No Database Changes Needed
Notifications table already supports this. No new migrations required.

