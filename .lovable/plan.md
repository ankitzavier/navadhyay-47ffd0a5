## Plan — Launch banner, polished UX, Instagram-style chat, deep Discover, scan-autofill upload, and inquiry actions

This bundles all your asks into 7 focused changes. Order is by user impact.

---

### 1. Launch announcement banner (site-wide)
A dismissible top banner that appears for everyone on the public website (Landing + app shell after login).

- Message: **"🚀 Navadhyay officially launches on 17 May. Facing an issue? Share feedback — thanks for supporting us! 💙"**
- Includes a **"Send Feedback"** button → opens existing `/student/feedback` (or a small inline modal for non-logged-in users that posts to a new `feedback` row).
- Dismiss state stored in `localStorage` so it doesn't reappear in the same session.
- Mounted in `src/App.tsx` so it renders globally above all routes.

### 2. Landing page upgrades
- Replace generic feature blurbs with **AI-generated visual feature cards** for the 6 student features (Find Library, Hostels/PG, Sell Notes, AI Assistant, Coaching, QR Attendance) — each with a small illustrative image generated via Lovable AI image gen and stored in `src/assets/`.
- New short **"What's inside" preview strip** showing 3 mini screenshots (chat, discover, scanner) with captions — promotes the app visually.
- All copy stays in current English/Hindi mix.

Files: `src/pages/Landing.tsx`, new images in `src/assets/`.

### 3. Chat UI redesign — Instagram-style
Rebuild `StudentChatHub` + `StudentChat` (DM thread) inspired by the Instagram inbox screenshot:

- **Inbox list**: round avatars on the left, name + last-message preview, unread blue dot, time on the right, optional small camera icon. Story-style ring around avatar for unread.
- **Tab pills (Primary / Requests / General)** become smaller, pill-shaped, top-aligned — replacing the current wide underline tabs.
- **Student/Admin toggle**: shrink to a compact 2-segment pill (currently too large), placed right of the search.
- **Inside a thread**: clean bubbles (sent = accent blue right, received = neutral left), avatar only on first message of a group, timestamp under bubble on tap.
- **Composer**: text input + **camera/image** button only (remove all other action icons — voice, file, etc., per request: "only image share and text"). Single-image attach with preview before send.
- **No** video/document support in the bar — strictly image + text.
- Realtime preserved.

Files: `src/pages/student/StudentChatHub.tsx`, `src/pages/student/StudentChat.tsx`, `src/components/chat/ChatTabBar.tsx`.

### 4. Discover — search + deep explore
On the **Discover** page (currently rails of "Libraries near you" + "Services & Listings"):

- Add a **prominent search bar** at the top: *"Search libraries, coaching, books, notes…"* — searches across libraries, listings, hostels, PG, books/notes in one query.
- Each rail (Libraries, Coaching, Books & Notes) gets a **"View All →"** that opens a deep filtered page (`/student/explore?filter=…`) — already routed; just wire correct preset filters.
- Make rail cards tappable to deep listing detail.

Files: `src/pages/student/StudentHome.tsx` (or wherever Discover lives — verify), `src/pages/student/Explore.tsx`.

### 5. Listing detail — sticky bottom action bar
Like Flipkart/PhonePe style, always-visible buttons at bottom of `ListingDetail.tsx`:

- **💬 Chat with seller** — opens DM thread directly with the listing owner, prefilled with listing reference.
- **📤 Share on WhatsApp** — uses existing OG card + `wa.me` deep link.

When a buyer sends a chat from here, it lands in the seller's **Inquiries** tab automatically (already wired via `messages` table).

Files: `src/pages/student/ListingDetail.tsx`.

### 6. Create-Listing photo step — AI scan-to-autofill UX
Redesign **Step 2 (Photos)** of `CreateListingWizard.tsx`:

- Replace the boring two stacked buttons with a **big tappable scan card**: camera viewfinder graphic + label *"📸 Scan your book / item"* — like PhonePe scan UX.
- Below it: small *"+ Add from gallery"* link.
- Auto-trigger the existing **AI auto-fill** (Gemini via `ai-listing-helper` edge fn) the moment a photo is uploaded — no second tap needed. Title, price, tags, category fill in automatically and user goes straight to step 3.
- Loading state shows *"AI scanning your photo… ✨"* over the captured image.

Files: `src/pages/student/CreateListingWizard.tsx`.

### 7. Inquiries — Accept / Block / Mark as Sold actions
On the seller side (`StudentListings.tsx → Inquiries tab`), each inquiry row gets a **3-dot menu** with:

- ✅ **Accept** — marks inquiry as accepted, opens chat thread.
- 🚫 **Block** — blocks that user from messaging again (new `blocked_users` table).
- 💰 **Mark as Sold** — marks the linked listing as sold (new `sold_at` column on `listings`); listing card gets a "SOLD" stamp and is hidden from Discover.

DB migration:
- New table `blocked_users(user_id, blocked_user_id, created_at)` with RLS so a user only sees/manages their own blocks.
- New column `listings.sold_at timestamptz` + RLS keeps sold listings visible to owner only.
- Add a `messages` insert RLS check that rejects sends if sender is blocked by receiver.

Files: `src/pages/student/StudentListings.tsx`, new SQL migration.

---

## Technical notes

- **Banner gating**: use `localStorage.getItem('launch-banner-dismissed-v1')`; bump version key when message changes.
- **Chat redesign** keeps the same data layer (`messages` table + realtime channel) — purely presentational.
- **AI auto-fill** edge function `ai-listing-helper` already exists; only the trigger point + UX changes.
- **Sold/Block** require RLS policies; will be written into one migration approved before code edits.
- All image uploads continue to use the existing `library-images` bucket.

## Files to be touched

- `src/App.tsx` (banner mount)
- new `src/components/LaunchBanner.tsx`
- `src/pages/Landing.tsx` + new asset images
- `src/pages/student/StudentChatHub.tsx`
- `src/pages/student/StudentChat.tsx`
- `src/components/chat/ChatTabBar.tsx`
- `src/pages/student/StudentHome.tsx` (Discover search + rails)
- `src/pages/student/Explore.tsx` (filter presets)
- `src/pages/student/ListingDetail.tsx` (sticky CTA bar)
- `src/pages/student/CreateListingWizard.tsx` (scan UX + auto-trigger)
- `src/pages/student/StudentListings.tsx` (inquiry menu)
- new `supabase/migrations/<new>.sql` (`blocked_users`, `listings.sold_at`, RLS)

## Implementation order
1. Migration: `blocked_users` + `sold_at`
2. Launch banner
3. Listing detail sticky CTA + WhatsApp share
4. Inquiries 3-dot menu
5. Create-listing scan UX + auto AI fill
6. Discover search + deep explore
7. Chat UI Instagram redesign
8. Landing visual upgrade
