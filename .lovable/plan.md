## Goals

1. **Admin Onboarding Step 5** — Congratulations screen + ₹99 Subscription prompt before landing on Dashboard.
2. **Onboarding ↔ Settings sync** — Whatever admin fills in onboarding (identity, facilities, contact, photos) should appear (and be editable) in Settings; both write to the same `libraries` columns.
3. **Library Detail redesign** — Play Store style (big header, install-style CTA, 3-line description with "Read more", screenshots carousel, rating bars, reviews list).
4. **Live Google Maps embed** — Replace static address area with live Maps iframe + "Open in Google Maps" / "See Reviews on Google" CTA.

---

## 1. Onboarding Step 5 — Congratulations + Subscription

File: `src/pages/Onboarding.tsx`

- Change `totalSteps` from 4 → 5; add title `'You're all set!'` to `stepTitles`.
- After successful library create (currently navigates straight to `/dashboard`), set `step = 4` instead.
- New step 4 panel:
  - Confetti burst (use existing `src/lib/confetti.ts`).
  - Big check icon + "Congratulations, {name}! 🎉" + 1-line "Your {business_type} is live on Navadhyay."
  - Mini-card showing the **Admin Subscription** offer: ₹99/month, **First 3 months FREE**, 4 bullet features.
  - Two CTAs:
    - Primary: **"Start 3-Month Free Trial"** → `navigate('/admin/subscription')`
    - Secondary: **"Skip for now → Go to Dashboard"** → `navigate('/dashboard')`
- Hide Back/Next nav on step 5 (only the two CTAs).

## 2. Onboarding ↔ Settings sync

Audit: Onboarding writes `name, business_type, contact_phone, address, city, pin_code, facilities, hourly_rate, monthly_rate, images[]` into `libraries`. Settings already edits most of these.

Fix gaps in `src/pages/Settings.tsx`:
- Ensure every field saved in Onboarding has a matching editable input in Settings (audit list: `business_type`, `facilities`, `hourly_rate`, `monthly_rate`, `pin_code`, `images`).
- Add any missing ones with the same labels/validation as Onboarding so users experience zero re-learning.
- No DB changes needed — same table/columns.

## 3. LibraryDetail Play Store redesign

File: `src/pages/student/LibraryDetail.tsx` (362 lines — restructure layout, keep all existing data hooks and tabs logic).

New layout sections (top → bottom):

```text
┌──────────────────────────────────────────────┐
│ [≡ Back]                          [⋯ Share]  │
├──────────────────────────────────────────────┤
│  ┌────┐  LIBRARY NAME                        │
│  │LOGO│  by {admin_name}  · Verified ✓       │
│  │ 64 │  ★ 4.6 (128)  ·  2k+ members         │
│  └────┘                                       │
│                                              │
│   [  Join Library  ]  [ ♡ ]  [ Share ]       │
├──────────────────────────────────────────────┤
│ About this library                           │
│ {3-line clamped description}      Read more ▾│
├──────────────────────────────────────────────┤
│ Screenshots  ←  horizontal scroll  →         │
│ [img][img][img][img][img]                    │
├──────────────────────────────────────────────┤
│ Ratings & reviews                            │
│  4.6 ★★★★☆       5 ▓▓▓▓▓▓▓ 70%               │
│  128 reviews     4 ▓▓▓ 20% ...               │
│ [Internal | Google] tabs (keep existing)     │
│  Review cards (avatar, name, ★, time, text)  │
├──────────────────────────────────────────────┤
│ Location                                     │
│ {Live Google Maps embed iframe — section 4}  │
└──────────────────────────────────────────────┘
```

Implementation notes:
- Logo = first library image (or first letter avatar fallback).
- "Read more" toggles `line-clamp-3` ↔ full text.
- Screenshots row uses `overflow-x-auto snap-x` with `LazyImage`.
- Rating bars computed from existing reviews aggregate.
- Keep existing tab logic (internal + Google reviews) inside the Ratings section.
- All colors via semantic tokens (`bg-card`, `text-foreground`, `bg-accent`, etc.) — no raw hex.

## 4. Live Google Maps embed + reviews

Already have `src/components/maps/MapPreview.tsx` using the Embed API iframe. Use it in the new **Location** section of `LibraryDetail.tsx`:

- Query string: prefer `${library.name}, ${library.address}, ${library.city} ${library.pin_code}` so Google resolves to the actual place (gives the place's review link automatically when user clicks through).
- Keep `showOpenButton` true — that becomes the "Open in Google Maps" link where users see/leave reviews.
- Add a second small button below the map: **"⭐ See Google Reviews"** → opens `https://www.google.com/maps/search/?api=1&query=...` (same as MapPreview's openUrl).

No new connector or API key needed — uses existing managed `VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY`.

---

## Technical Summary

- **Files edited**: `src/pages/Onboarding.tsx`, `src/pages/Settings.tsx`, `src/pages/student/LibraryDetail.tsx`.
- **Files reused**: `src/lib/confetti.ts`, `src/components/maps/MapPreview.tsx`, `src/components/LazyImage.tsx`, existing review hooks/tabs.
- **No DB migration**, **no new edge function**, **no new secret**.
- **Subscription gate** stays unchanged — Step 5 CTA simply navigates to the existing `/admin/subscription` page that's already built.

## Out of scope (ask later if needed)

- Showing Google's actual star rating/review count inline (requires Places API server call — current plan uses click-through to Google).
- Story-style highlights at top of library page (Instagram-style) — kept Play-Store-only per your choice.
