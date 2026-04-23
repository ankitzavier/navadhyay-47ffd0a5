

## Plan — Username everywhere, profile edit grows to 5 steps, Discover & Explore become true marketplaces

Four focused fixes:

---

### 1. Username always visible — never silently missing 🪪
Currently if a user hasn't set a username yet, posts/profile cards just show the display name. Fix everywhere usernames matter:

- **`StudentProfile.tsx` header**: when no username set, show a more prominent **"⚠️ Set your @username so friends can find you"** call-out card (not just a tiny grey link). One tap → opens edit step 1.
- **`StudentSearch.tsx` listing cards (`ListingPoster`)**: if poster has no username, fall back to showing the poster's **display name as a muted label** (currently renders nothing). So every card tells you who posted it.
- **Explore grid cards (`Explore.tsx`)**: add a small `@username • posted by` line below each card title, real-time fetched from `profiles`. Empty state → display name fallback.
- **`UserProfile.tsx`**: ensure `@handle` is always shown right under display name (already there — keep).
- **Real-time refresh**: when a user updates their username in Profile → Edit, invalidate the `['listing-poster', userId]` query keys so other users see the new handle on next view.

---

### 2. Profile edit grows from 3 → 5 steps 📝
Restructure `StudentProfile.tsx` edit flow into clearer chunks:

| Step | Title | Fields |
|---|---|---|
| **1** | 👋 Personal | Photo, Display name, Username, Gender |
| **2** | 🎓 Course | Class / Category, Course, College / School, Education level |
| **3** | 🎯 Your Dream | Goals chips (JEE / NEET / UPSC / SSC / Boards / Other), free-text "What are you preparing for?" → stored in existing `goals[]` |
| **4** | ✍️ Bio | New "About yourself" textarea (use existing column? — `profiles` has no `bio` yet, see migration below) |
| **5** | 📍 Address | City, **Mohalla** (locality), Area / Village, Pin code |

- Progress bar updates from `[1,2,3]` → `[1,2,3,4,5]`.
- Pre-fill remains intact (already done last round — just extend to new fields).
- "Save" stays only on Step 5.

---

### 3. Discover (`StudentSearch.tsx`) — remove top horizontal "Libraries / Rooms / Books / Notes / Tuitions / Find Partner" pill row 🧹
The `viewAllChips` strip at the very top of Discover (lines 281–291) duplicates the category tabs and looks cluttered above the header. Remove it. Users still reach Explore via the dedicated **"Explore →"** button next to the "Discover" title and via category tabs below.

---

### 4. Explore (`Explore.tsx`) — true unified marketplace 🛍️

Right now Explore only shows P2P `listings`. Fix it to behave like a real marketplace combining **everything** with smart filters:

**A. New "Marketplace mode" picker** (top of page, replaces simple filter row):
- **🛍️ All** — mixed feed: listings + libraries + coaching + hostels + PGs (default)
- **🎓 Student posts** — only `listings` where poster is NOT an admin (uses existing `user_roles` admin lookup)
- **🏫 Admin / Business** — libraries, coaching, hostels, PGs + `listings` posted by admins

**B. Category chips** become the secondary row (existing — Books / Rooms / Tuition / Coaching / Services / Partner / Free / Under ₹500), now joined by **🏫 Library**, **🏨 Hostel**, **🏠 PG** since the feed now mixes all entity types.

**C. Pro-level filter sheet** behind a `SlidersHorizontal` button next to the search bar. Opens a bottom `Sheet`:
- City (text)
- Pin code (numeric, 6-digit)
- Mohalla / Area (text)
- Price range (₹0 – ₹10000 dual slider)
- Sort: Newest / Price Low→High / Price High→Low / Most reviewed
- Verified only ⭐ toggle (filters on `is_verified` for libraries/coaching, plus `profiles.is_verified` for posters)
- Has photo only toggle
- Posted within: Anytime / 24h / 7d / 30d
- Active chips appear above the grid with `X` to remove individually + "Clear all"

**D. Mixed grid card renderer**: each grid card can be a `Listing`, `Library`, `Hostel`, or `PG` — a tiny type badge in the corner identifies it (📚 / 🏫 / 🏨 / 🏠), tap routes to the right detail page (`/student/listings/:id`, `/student/library/:id`, etc.). Reuses existing pattern.

**E. Real-time** `postgres_changes` subscriptions on `listings` + `libraries` so newly posted items appear without refresh.

---

### 5. DB migration

```sql
-- Bio field for profile step 4
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bio text;
```

---

### 6. Files

| File | Change |
|---|---|
| `supabase/migrations/<new>.sql` | Add `bio` column to `profiles` |
| `src/pages/student/StudentProfile.tsx` | 5-step edit (Personal / Course / Dream / Bio / Address); prominent "Set username" prompt when missing; bio textarea; progress bar `[1..5]` |
| `src/pages/student/StudentSearch.tsx` | Remove top `viewAllChips` row; `ListingPoster` falls back to display_name when username missing |
| `src/pages/student/Explore.tsx` | Marketplace mode picker (All / Student / Admin); merge libraries+coaching+hostels+PG into feed; pro filter sheet (price slider, sort, verified, has-photo, posted-within); add `@username` line on cards; real-time subscriptions; type badge on each card |
| `src/components/UsernameLabel.tsx` | Optional `fallback` prop to render display name in muted style when no username (so callers don't need branching) |

---

### Out of scope (next round)
- Saved searches / favourites.
- Map view of marketplace results.
- Bulk filter presets.
- Per-user verification badge ⭐ on poster handles in feed (will need separate join).

