

# UI Improvements: Earn Section, Notes Filters, Chat Fullscreen, Browse Updates, Listings, and App Naming

## Overview
This plan covers 9 changes: (1) "Earn by Doing Small Tasks" becomes "Coming Soon" with PubScale offerwall placeholder, (2) Chatbot goes full-page (hide bottom nav), (3) Notes get time-based filters with horizontal scroll, (4) Browse categories add Notes, Booking, Find Partner, (5) Student listings add "Find Partner" type, (6) Listings detail view when clicked in discovery, (7) Remove review option from student listings, (8) Rename "My Library" in bottom nav, (9) Suggest app names.

---

## 1. Earn by Doing Small Tasks → Coming Soon
**`StudentHome.tsx`**: Replace the Server/Task cards with a single "Coming Soon" card. Remove navigation to `/student/earn`. Show a lock icon with "Earn money by completing tasks — launching soon!" text.

**`EarnMoney.tsx`**: Show a coming soon state instead of task listings. Keep the page structure for future PubScale offerwall integration.

## 2. Chatbot Full Page (Hide Nav)
**`StudentChat.tsx`**: Remove the `<StudentBottomNav />` component. Make the chat input stick to actual bottom (change `bottom-16` to `bottom-0`). This gives a true full-page chat experience like ChatGPT.

## 3. Notes — Time Filters + Horizontal Scroll
**`StudentNotes.tsx`**:
- Add horizontal scrollable filter chips below header: "All", "Today", "This Week", "2 Weeks", "This Month"
- Filter notes by `updatedAt` date relative to current date
- Keep existing CRUD functionality

## 4. Browse Categories Update
**`StudentHome.tsx`**: Add 3 more items to the categories horizontal scroll:
- Notes & Books (links to `/student/search?type=notes`)
- Booking (coming soon placeholder)
- Find Partner (links to `/student/search?type=find_partner` or `/student/create-listing?type=find_partner`)

Change Browse from `grid-cols-4` to horizontal scroll to fit all items.

## 5. Student Listings — Add "Find Partner" Type
**`CreateListing.tsx`**: Add "Find Partner" as a listing type option alongside Room Rent, Notes & Books, Home Tuition, Service.
**`StudentSearch.tsx`**: Add "Find Partner" to typeOptions.
**`StudentListings.tsx`**: Add label for find_partner type.

## 6. Listing Detail View in Discovery
**`StudentSearch.tsx`**: When a listing card is clicked, open a Dialog/Sheet showing full details (title, description, price, contact, address, image, tags) instead of just showing a card.

## 7. Remove Review from Student Listings
This means the review system on library detail pages stays, but listing cards in discovery won't show a review option. Currently there's no review on listings, so this is already done — just confirm no review UI appears on listing cards.

## 8. Rename "My Library" in Bottom Nav
**`StudentBottomNav.tsx`**: Rename "My Library" to "My Hub" or "Dashboard" — this section will house more than just library info in the future.

## 9. App Name Suggestions
Short, catchy names for a student services platform:
- **StudyHub** — central hub for study needs
- **CampusBox** — all campus services in one box
- **StudyZen** — calm, focused study platform
- **UniSpot** — find your university spot
- **StudNest** — student's nest for everything

---

## Files to Modify
- `src/pages/student/StudentHome.tsx` — Browse horizontal scroll, Earn section → Coming Soon
- `src/pages/student/StudentChat.tsx` — remove bottom nav, full-page chat
- `src/pages/student/StudentNotes.tsx` — add time filter chips
- `src/pages/student/StudentSearch.tsx` — add Find Partner type, listing detail dialog
- `src/pages/student/CreateListing.tsx` — add find_partner type
- `src/pages/student/StudentListings.tsx` — add find_partner label
- `src/pages/student/EarnMoney.tsx` — coming soon state
- `src/components/StudentBottomNav.tsx` — rename "My Library"

## No Database Changes Needed

