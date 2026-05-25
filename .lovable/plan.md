## Student UX cleanup — 6 focused fixes

### 1. `StudentMore.tsx` — section order
Reorder sections so **Tools** + **My Listings** come **first**, then **Earn & Refer**, then Support.
New order:
1. Profile card (unchanged)
2. **Tools** (Notes, Chatbot)
3. **My Listings** card
4. **Earn & Refer** (Invite Friends gradient card + Earn Money)
5. Support (Feedback, Help, About)
6. Sign Out

### 2. Discover → "Suggested People" actually shows users
In `Explore.tsx` (when `filter === 'people'` or marketplace mode `people`):
- Currently the "people" mode only filters entity toggles but never fetches `profiles_public`. Add a `fetchPeople` branch: pull from `profiles_public` (display_name, username, avatar_url, city, pin_code, bio, study_sessions), apply city/pin/area/query filters, exclude current user + blocked users, order by `study_sessions desc, created_at desc`, limit 60.
- Render people as a dedicated card row (avatar + name + @handle + city + bio snippet + "💬 Chat" button → `/student/chat-hub?to=<user_id>`).
- Subscribe to `profiles` realtime channel so the list refreshes when new users join.
- Bug fix: ensure people results show even when no other entities match (don't gate on `items.length`).

### 3. Listing detail — Location card upgrades
In `ListingDetail.tsx`:
- Add a **"Show on public map"** Switch for owner (writes a new `show_on_map` flag — reuses existing `hide_address` semantics: when `hide_address=true`, hide map marker too; expose explicit toggle label "Show on map" for clarity).
- For viewers, when coords exist and `hide_address=false`, compute **distance from viewer** using `profiles.pin_code → lat/lng` cache OR `navigator.geolocation` (single permission prompt, cached in localStorage). Show as chip: `📍 ~3.2 km away`. Place chip **opposite the category Badge** at the top of the title block (not buried under description).
- Remove unused book/notes category placeholder area beside the title.

### 4. Listing detail — Seller card
Replace the existing minimal owner row with a richer card:
- Avatar + display_name + @username (clickable → `/student/profile/<user_id>` public view)
- `bio` (from `profiles_public`) — 2-line clamp
- "📦 X active listings" chip → opens user's listings grid
- **"💬 Chat now"** primary button → `/student/chat-hub?to=<user_id>` with prefilled "Posted by @x — about <title>"
- Verified badge if `is_verified`

### 5. Explore Map view — only listings allowed on map
In `Explore.tsx` map mode: filter `mapItems` to items where `hide_address === false` AND lat/lng present (already partly there for listings; ensure consistency across kinds). Add a tiny legend chip explaining "Only sellers who opted-in appear on map".

### 6. Chat input padding + search suggestion thumbnails + selected-chip style
- `StudentChat.tsx` (AI chat) and `StudentChatHub.tsx`: input row uses `gap-2` with no horizontal breathing on the typing box. Add `px-3.5` inside the Input + `pl-1` wrapper padding, set `rounded-2xl`, and add `min-h-12` so the cursor isn't flush against the border.
- `MarketplaceSearchBar` / search dropdown: every suggestion row should render a small 32×32 thumbnail (listing image / library logo / fallback emoji tile) on the left + title + meta on the right.
- Category filter chips on `Explore.tsx`: change the **selected** chip style to a switch-icon style — filled accent pill with a small `Check` icon prefix, matching the visual weight of iOS toggle states. Unselected chips stay ghost outline.

---

### Files touched (frontend-only, no DB changes)
- `src/pages/student/StudentMore.tsx` — reorder sections
- `src/pages/student/Explore.tsx` — people fetch + realtime, map filter, chip styling
- `src/pages/student/ListingDetail.tsx` — distance chip, seller card, map toggle wording
- `src/pages/student/StudentChat.tsx` + `src/pages/student/StudentChatHub.tsx` — input padding
- `src/components/MarketplaceSearchBar.tsx` — thumbnail in suggestions

### Out of scope
- New DB columns (we reuse `hide_address` for map visibility)
- Real geo distance backend — distance is computed client-side from pin_code lookup / browser geolocation
- E-commerce (cart/buy) flow on listings — kept Chat + Share as primary CTAs
