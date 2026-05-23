# Plan: Google Maps "Near Me" + Navi AI Shopping Assistant

## Part 1 — Google Maps Connector (Lovable Managed)

Connect the **Google Maps Platform** connector via `standard_connectors--connect`. Since published URL is `https://navadhyay.lovable.app`, the managed key works out-of-the-box. No setup or billing required.

### Where Google Maps will be used

1. **Landing page → "Near Me" button** (`LocationModeButtons.tsx`)
   - Already requests geolocation. Now uses Maps reverse-geocoding to convert lat/lng → city + pin code so user lands directly on relevant local results.

2. **Student Search/Explore** (`StudentSearch.tsx`, `Explore.tsx`)
   - Add **"Sort by distance"** toggle. When geolocation granted, compute distance for every library/PG/coaching using their stored `latitude`/`longitude` (Haversine — already exists in `src/lib/geo.ts`).
   - Show "1.2 km away" chip on each card.

3. **Library Detail page** (`LibraryDetail.tsx`)
   - Add **embedded Google Map preview** (Maps JS API using `VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY`) with marker on library.
   - Add **"Open in Google Maps"** button → `https://maps.google.com/?q=lat,lng`.

4. **Admin Onboarding + Settings** (`Onboarding.tsx`, `Settings.tsx`)
   - Add **Places autocomplete** (`AutocompleteSuggestion.fetchAutocompleteSuggestions`) for address input.
   - On select → auto-fill `address`, `city`, `pin_code`, `latitude`, `longitude`.
   - Small map preview with draggable marker for fine-tuning location.

### Technical notes
- Browser key (`VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY`) → Maps JS + Places autocomplete in frontend.
- Server-side geocoding/reverse-geocoding → new edge function `geo-lookup` calling the Maps gateway (`https://connector-gateway.lovable.dev/google_maps`).
- Maps JS loaded async with `callback=initMap`, using `google.maps.Marker` (not AdvancedMarkerElement — needs no `mapId`).

---

## Part 2 — "Navi" AI Shopping Assistant

Replace the current `FloatingChatButton` (which opens generic `StudentAIAssistant`) with **Navi** — a smart marketplace shopping assistant specialized in finding books, notes, coaching kits, PG/library nearby. Tagline: *"Navi — Navadhyay ka apna navigator"*.

### Entry points (both as requested)

1. **Floating button (redesigned)** — globally on student pages.
   - Main button: 🧭 compass icon + "Navi" label chip on hover.
   - Small `+` chip stays for "Create Listing" (same position as today).

2. **Marketplace top bar** — on `StudentListings.tsx` (Marketplace page) add a prominent **"Ask Navi — kya dhundh rahe ho?"** search bar at the very top, above the listings grid. Tap → opens Navi assistant pre-loaded with marketplace context.

### What Navi can do

- **Find products**: "10th class physics notes ₹200 ke andar" → searches `listings` table by category/price/keywords, returns top 3 cards inline in chat with "View" buttons.
- **Find places**: "Library near me under ₹800" → uses pin_code + geolocation to filter and recommend.
- **Recommend**: based on user's profile (city, study goals, recent searches) suggests trending books/notes nearby.
- **Smart navigation**: ends responses with `[GO:/path]` line (existing pattern) for one-tap deeplink to listing/library/coaching detail.

### Personal context passed to Navi (full context — as you confirmed)

The new edge function `navi-chat` will fetch and inject into the system prompt:
- Profile: `display_name`, `city`, `pin_code`, `study_level`, `goals`
- Membership: active library name + plan (if any)
- Recent activity: last 5 viewed listings, study streak
- Location: lat/lng from session if granted

This makes recommendations feel personal — e.g. *"Rohit, tumhare Patna 800001 me 3 libraries hain UPSC ke liye, sabse close 0.8 km par hai…"*.

### Backend
- New edge function: `supabase/functions/navi-chat/index.ts` (streams via Lovable AI Gateway, model `google/gemini-3-flash-preview`).
- Reads authenticated user via JWT, queries profile + listings server-side (no client trust), supports tool-calling later for structured listing search.

### Files to create/edit

**New**
- `supabase/functions/navi-chat/index.ts` — streaming AI with personal context
- `supabase/functions/geo-lookup/index.ts` — geocode/reverse-geocode via Maps gateway
- `src/components/student/NaviAssistant.tsx` — new marketplace-focused assistant (replaces StudentAIAssistant for this entry)
- `src/components/student/NaviFloatingButton.tsx` — compass-themed FAB
- `src/components/student/AskNaviBar.tsx` — top search bar for Marketplace
- `src/components/maps/MapPreview.tsx` — reusable embedded map
- `src/components/maps/PlacesAutocomplete.tsx` — Places (New) input

**Edit**
- `src/components/landing/LocationModeButtons.tsx` — reverse-geocode after geolocation
- `src/pages/student/StudentListings.tsx` — add AskNaviBar at top
- `src/pages/student/StudentSearch.tsx` + `Explore.tsx` — distance sort + chips
- `src/pages/student/LibraryDetail.tsx` — embedded map + Open in Maps
- `src/pages/Onboarding.tsx`, `src/pages/Settings.tsx` — Places autocomplete
- Replace `FloatingChatButton` import in student layouts with `NaviFloatingButton`

### Order of execution
1. Connect Google Maps connector (you'll get the picker prompt).
2. Create `navi-chat` + `geo-lookup` edge functions.
3. Build Navi UI (floating button + AskNaviBar + assistant panel).
4. Wire Maps into Library Detail, Search/Explore, Onboarding, Settings.
5. Test geolocation + distance sort + Navi recommendations end-to-end.

---

**Naam confirmed: "Navi"** 🧭 — short, brandable (Navadhyay + Navigator), easy to say in Hindi & English.

Ready ho toh "Approve" karo, main implementation start kar dunga (Google Maps connect ka picker sabse pehle aayega).
