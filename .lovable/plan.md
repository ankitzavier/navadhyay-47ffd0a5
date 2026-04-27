# Admin Polish — Inner Pages, Expenses, Listings, Chat & Fee Cards

## 1. Hide bottom nav inside detail pages
File: `src/components/AdminLayout.tsx`

- Currently only `/more` hides `BottomNav`. Extend the "no bottom nav, show only back arrow header" treatment to every inner admin page accessed from More:
  - `/settings`, `/admin/expenses`, `/admin/listings`, `/admin/chat`, `/staff`, `/billing`, `/admin/feedback`, `/admin/help`, `/admin/privacy`, `/analytics`, `/attendance-history`, `/membership-requests`, `/seats`.
- Implementation: add `INNER_PAGES` whitelist (or check `location.pathname !== '/'` && not one of [`/`, `/students`, `/members`]). When matched on mobile: render the slim sticky back-arrow header and skip `<BottomNav/>`. The page's own internal headers stay (they already render their own back button + title; that's fine — but we suppress the duplicate AdminLayout one when the page provides its own).
- To avoid double back-arrows, keep AdminLayout's mobile header **only on `/more`** (already does). For other inner pages we just suppress `<BottomNav/>`; pages already have their own back arrow.
- Net change: on mobile, every inner admin page = no bottom nav, the page's own header is the only chrome.

## 2. Expenses — Upcoming Expenses toggle + Past/Future filter
File: `src/pages/admin/Expenses.tsx`

- Add an **`is_upcoming`** boolean column to `expenses` (migration). Defaults to false.
- In the Add Expense dialog: add a Switch labeled "Upcoming expense" — when ON, the expense is treated as a planned/future cost (does not affect today's totals; shows in the Upcoming section).
- Replace the date-from/to filter row with three quick-filter chips with icons:
  - **All** (`Calendar`)
  - **Past** (`History` icon) — `expense_date <= today` and `is_upcoming = false`
  - **Upcoming** (`CalendarClock` icon) — `is_upcoming = true` OR `expense_date > today`
- Keep category dropdown as a secondary filter.
- Totals card splits into two stacked rows when filter = All: "Spent so far" (past) and "Upcoming" (future) with separate ₹ values.
- Each row shows a small badge "Upcoming" in amber when applicable.

## 3. Admin Listings & Chat — copy student UI verbatim
Files: `src/pages/admin/AdminListings.tsx`, `src/pages/AdminChat.tsx`

**AdminListings**
- Mirror `StudentListings.tsx` card design exactly: rounded card, badge label, title, description (line-clamp-2), price + location row, Share button, three-dot menu (Mark as Sold / View / Delete).
- Keep the 3-category restriction (Books/Notes, Teacher/Staff, Find Room Partner).
- Add the same "Mark as Sold" action (uses existing `sold_at` column on `listings`).
- Inquiries tab visuals match `StudentListings` inquiries (avatar + name + last message preview + accept/block menu).

**AdminChat — Primary tab**
- Restyle `LibraryChat` to match `StudentChatHub`'s `DMChat`: WhatsApp-style rounded bubbles, sticky chat header with back arrow + avatar + name, composer with rounded pill input + send icon, conversation list rows with unread dot.
- Reuse the same conversation row layout (avatar + name + @username + last message + timestamp on right).

## 4. Dashboard Discover button works in real-time
File: `src/pages/Dashboard.tsx` (and `AdminLayout` desktop header — already done)

- Mobile header `Compass` button already routes to `/student/search`. Confirm that route renders for admin role (it does — student routes are not role-guarded for admins). Also add the same Compass icon next to the section heading in `More.tsx` so admins discover it from More too (already there as menu item — leave as-is).
- Add a small "Discover" tile to the Dashboard Quick Actions row so the button is immediately visible on the home screen, routing to `/student/search`.

## 5. Fee List — Year + Month picker, status cards, receipt + QR
File: `src/pages/admin/FeeList.tsx`

**Year + Month filter (toolbar)**
- Replace the single 12-month dropdown with two Selects: **Year** (current and prior 4 years) + **Month** (Jan-Dec). This supports multi-year coaching fees.
- Add an "All months" option in the Month dropdown — when selected, list shows the entire year aggregated and each member row's amounts roll up across all 12 months. Section header chip shows "Year YYYY (all months)".

**Better Paid / Pending / Dues UI**
- Replace the three small total cards with three large **status cards** (icon + big amount + count of members in that bucket). Tap = filters list to that status.
- Each member row gains a colored vertical strip on the left (green/yellow/red) for instant scanability.
- "View all" / inline expand: when a member row is tapped, the inline summary shows a clear "Paid for: Jan, Feb, Mar" green pill list and "Pending for: Apr" yellow pill list. So admin instantly sees which months are clear vs unpaid for that user.

**Receipt card + QR**
- Add a "Generate Receipt" button (icon: `Receipt`) on each paid record in the inline summary.
- Clicking opens a Dialog rendering a printable receipt card:
  - Library logo + name + address (top)
  - "Receipt" heading + receipt number (record id short)
  - Member name, code, period (month/year)
  - Amount paid, payment date, status
  - **QR code** (using `qrcode.react`) encoding a verify URL: `${VITE_SUPABASE_URL.replace('supabase.co','navadhyay.app')}/r/${recordId}` — or just `navadhyay.app/r/{id}` so any scan opens a verification page.
  - Two buttons: **Print** (`window.print()` on the dialog content) and **Share** (Web Share API → fallback copy link).
- Add `qrcode.react` dependency.

## 6. Backend changes
Migration:
- `ALTER TABLE public.expenses ADD COLUMN is_upcoming boolean NOT NULL DEFAULT false;`
- (No schema change needed for receipts — QR encodes the existing `billing_records.id`.)

## Files to edit
- `src/components/AdminLayout.tsx`
- `src/pages/admin/Expenses.tsx`
- `src/pages/admin/AdminListings.tsx`
- `src/pages/AdminChat.tsx`
- `src/pages/admin/FeeList.tsx`
- `src/pages/Dashboard.tsx`
- New migration: `add is_upcoming to expenses`
- Add dependency: `qrcode.react`

## Out of scope (not in this round)
- Master-admin only categories (already enforced).
- Notes/Privacy/FAQ navigation (already routed correctly).
