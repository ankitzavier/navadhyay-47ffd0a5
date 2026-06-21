# Plan — Launch banner, landing strip, map fix, Earn revamp

## 1. Launch banner date

**File:** `src/components/LaunchBanner.tsx`

- Change announcement copy from "17 May" → "30 June".
- Keep current top-strip placement, dismiss behaviour and feedback button unchanged.

## 2. Landing "6 steps" strip → cover all features

**File:** `src/components/landing/HowItWorksStrip.tsx`

Rewrite the 6 tiles so the journey reflects the full product (not only libraries):

```text
1. Discover    — Libraries, PG, Hostel, Coaching paas
2. Marketplace — Books, notes, kits — buy/sell
3. Book / Join — Seats, membership, batches
4. QR Attend   — Scan & track daily
5. Study Tools — Timer, tracker, notes, AI
6. Earn        — Sell notes + verified earning apps
```

- Keep existing animated vector icons; swap labels + sublines only.
- Section heading: "Everything Navadhyay does for you" (replaces library-only wording).

## 3. Map preview — fix "not showing anywhere"

The env key is present but the embed iframe fails silently when the Embed API isn't enabled or referrer is blocked (Google shows its own error page inside the iframe — `onError` never fires, so our fallback never activates).

**File:** `src/components/maps/MapPreview.tsx`

- Add a load-watchdog: if the iframe hasn't fired `onLoad` within 4 s, OR if it loads but its window title indicates Google's error page, switch to the branded fallback card.
- Wrap iframe in a sandbox + visibility check; on `onLoad`, mark success.
- Pre-flight: if the encoded query is just whitespace or `,` (lat/lng empty), show fallback directly.
- Add a small "Loading map…" skeleton while waiting, so the area is never blank.

**Where it must always appear (verify each renders MapPreview with the right query):**

- `src/components/master/AddListingWizard.tsx` — under Address field while creating.
- `src/pages/student/CreateListingWizard.tsx` — under Address field while creating.
- `src/pages/student/ListingDetail.tsx` — detail map.
- `src/pages/student/LibraryDetail.tsx` — library map.

If the embed continues to fail in production, the fallback card with "Tap to view on Google Maps" guarantees the section is never empty.

## 4. Earn Money — new sub-categories + Browser/App badge + card UI

**Files:**
- `src/pages/admin/ManageEarnApps.tsx` (master admin CRUD)
- `src/pages/student/EarnMoney.tsx` (student view)

### Categories
Replace the single "18+" tag with a real category list:

```text
Finance · Survey · Gaming · Skill · Sports · Cashback · Microtasks · Freelance · Other
```

- Admin form: category `<Select>` with the list above.
- Adult-only items get a separate `is_adult` checkbox (red 18+ chip on card) instead of being a category.

### Platform badge
- Admin form: new `platform` field — `Browser` / `App` / `Both`.
- Card shows a small pill: 🌐 Browser / 📱 App / both.

(Both `category` and `platform` already exist as free text on `earn_apps` — no schema change needed; we just constrain values from the UI.)

### Student card UI
- Wrap every earning app in a proper bordered card (rounded-2xl, border, soft shadow, hover lift) matching the Notes card style.
- Card layout: logo (left) · title + 1-line tagline · category chip + platform pill · ★ rating · `Open` CTA.
- Keep horizontal "Featured" strip and scrollable category chips from previous pass.

## Out of scope
- No DB migration (using existing text columns).
- No changes to chat, presence, or moderation flows in this round.
