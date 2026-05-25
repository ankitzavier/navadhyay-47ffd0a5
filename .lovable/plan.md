## Student UX improvements — five focused upgrades

### 1. Feedback page — tabs + status tracker
**File:** `src/pages/student/Feedback.tsx`
- Add 3 tabs above the "We read every message" card: **Feedback**, **Review (rate Navadhyay)**, **My Tracker**.
- **Feedback tab** = current bug/idea form (keep as-is, but drop the star rating — that moves into Review).
- **Review tab** = star rating + short praise (saved as `type='review'` in `community_messages`, prefixed `[REVIEW] ★N`).
- **My Tracker tab** = live list of everything *this user* has submitted, with status badge:
  - `Sent` (default) → `Seen` (added if master admin opened it — we'll mark by inserting a reply or by checking if a `[REPLY]` message back to the user exists) → `Resolved` (deleted in master inbox, treated as resolved).
  - Realtime subscribed to `community_messages` + `notifications` for the user so status flips live.
- Add a top "Subject" input to feedback so master admin can scan threads.

### 2. Master Admin → Feedback inbox = real two-way chat
**File:** `src/pages/admin/MasterAdmin.tsx` (`ReviewsList` component, lines 1075–1219)
- Switch from single-list to a **Inbox + Thread** split (mobile: list → tap → thread page).
- Each row shows last message + unread dot. Selecting a feedback opens a full-page thread:
  - Shows the original feedback + all replies (uses `messages` table between master admin uid and student uid; threaded by student).
  - Master can type a reply → inserts into `messages` (already RLS-safe) **and** sends a `notifications` row to the student titled `"💬 Reply from Navadhyay team"` so the student sees it instantly.
  - Master can also click **Mark Resolved** (sets a `[RESOLVED]` system note via `community_messages` insert + deletes original from inbox).
- New filter tab: **Reviews** (the `type='review'` rows) shown separately from Feedback.

### 3. Referral section — make it findable & visually distinct
**Files:** `src/pages/student/StudentMore.tsx`, `src/pages/student/InviteFriends.tsx`
- In StudentMore, lift "Invite Friends" out of the generic list into its own highlighted **Earn & Refer** card at the top of the page (gradient bg, gift icon, "Earn rewards" subtitle) — visually separated from "Tools" (Notes, Study Tracker, etc.) by a section heading and divider.
- Add **section headings** in StudentMore: `Earn & Refer`, `Tools`, `Account`, `Help` so referral is no longer buried in tools.
- On the InviteFriends page, keep current content but tag the top card with a "💸 New" badge.

### 4. Listing creation — better photo UI + faster autofill + recheck note
**File:** `src/pages/student/CreateListingWizard.tsx` (Step 2 + Step 3)
- **Photo UI:** Replace 2-button camera/gallery row with a single bigger PhonePe-style upload tile + a thumbnail strip below for added photos. Add a long-press / tap drag handle to reorder, and an "Add more" tile inline.
- **Autofill speed:** Switch `ai-listing-helper` model from `google/gemini-2.5-pro` → `google/gemini-2.5-flash` (≈3× faster, still does OCR well). Show a smoother shimmer skeleton on title/desc/price fields while loading instead of a spinner. Stream toast "AI dekh raha hai… (5s)" with a progress counter.
- **Recheck note:** Below the autofill button (and at top of Step 3 after autofill runs), show a tiny inline tip: `⚠️ AI suggest kar raha hai — title, price aur description ek baar check karo.` Use muted-foreground, no border, just italic small text.
- Edit file `supabase/functions/ai-listing-helper/index.ts` to change only the `model` field.

### 5. Listing detail page — privacy toggle, seller bio, big CTA, image modes
**File:** `src/pages/student/ListingDetail.tsx`
- **Location hide/unhide control for owners:** Show a small toggle on the Location card when `isOwner`: "Show exact location publicly" — flips `hide_address` on the listing. (Already in DB.)
- **Seller card enrichment:** Fetch `bio`, `city`, `study_sessions` (= study streak proxy) from `profiles_public` and show under the "Posted by" name. Also show the user's recent active listings count and a small star line if they have reviews.
- **In-thread quick request:** Replace the current "Chat with seller" with a 2-line message preset bar (`"Hi! Is this available?"` chip + custom textarea) → sends straight into `messages` and navigates to the chat. Avoids extra navigation step.
- **Gallery view modes:** Add a small toggle above the carousel — **Slide** (current carousel) vs **Full** (vertical stacked full-width images, Instagram-feed style). Tap any image opens existing lightbox.
- **Sticky bottom CTA bar (Amazon-style):** When viewing as non-owner, replace the inline button stack with a fixed bottom bar containing two big buttons: **💬 Chat Now** (primary) and **🔗 Share Now** (outline). The Call button + WhatsApp move into a small overflow menu so the two main CTAs are unmissable.

### Technical notes
- No DB migration needed — we reuse `community_messages` (`type` already free-form), `messages`, and `notifications`. `bio` column already exists on `profiles`.
- The "Seen" status in tracker uses presence of a `messages` row from master admin uid to the student, ordered by `created_at > feedback.created_at`.
- All new UI uses semantic tokens (`bg-accent`, `text-foreground`, etc.) — no raw hex.
- All realtime via existing Supabase Realtime channels.

### Out of scope
- Backend pricing / new tables.
- Buy/Add-to-cart e-commerce flow (you explicitly said hide those — we replace them with Chat Now / Share Now CTAs).
- Changing the AI helper's prompts (only the model is swapped for speed).
