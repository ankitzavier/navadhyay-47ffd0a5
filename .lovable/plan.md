## What to fix

### 1. "Upload failed" on New Listing → step 2 (root cause)
The `library-images` storage bucket only allows uploads where the first folder segment is a library ID owned by the current admin. Students uploading to `listings/{user.id}/...` are blocked by RLS → "Upload failed" toast.

**Fix:** Add a new storage RLS policy so any authenticated user can upload to `library-images` under the prefix `listings/<their own user id>/...`. Public read already works. Also add a matching DELETE policy for the owner so listing edits can clean up old photos. No bucket change, no client change needed.

### 2. "Username already taken" on re-save
Save and live-check already exclude the current user's own row (`.neq('user_id', user.id)` and `data.user_id !== user?.id`). No duplicates exist in the DB. If the user still sees the error, it's a stale `usernameStatus` from before the profile loaded — fix by treating the value as `available` whenever the typed handle (lowercased, `@` stripped) equals the saved profile username, even while the debounced check is in flight, and short-circuit the save's uniqueness query in that same case.

### 3. Floating buttons (Naina + ➕) sit too low on Marketplace
In `FloatingChatButton.tsx`, raise the stack from `bottom-20` to `bottom-28` so it clears the bottom nav and the "Sell" CTA area on small screens.

### 4. Naina assistant — open straight to chat, true fullscreen, clearer close
In `NaviAssistant.tsx`:
- Already mounts as `fixed inset-0` — keep, but add a **Fullscreen toggle** icon in the header (Maximize2/Minimize2) that, on desktop, expands a centered modal layout to true edge-to-edge. On mobile it's already fullscreen, so the toggle is hidden.
- Replace the bare `X` close button with an `X` + small "Close" label (tooltip + visible text on ≥sm) so it's obviously tappable.
- Auto-focus the input on open and auto-scroll to bottom so the user lands directly in the chat composer (no extra tap needed).
- Keep New chat, History, image upload (+) as-is.

### 5. Marketplace top — remove All / Student / Business / People tab strip
In `src/pages/student/Explore.tsx`:
- Remove the `MARKET_MODES` horizontal tab row above the search box.
- Move "Poster type" into the filter sheet as a 4-button segmented control (All / Student / Business / People) inside `MarketplaceSearchBar`'s sheet, alongside the existing "Verified only" switch.
- Wire it through `MarketplaceFilters` (new `posterType: 'all' | 'student' | 'admin' | 'people'`) so the existing filtering logic that read `marketMode` now reads `filters.posterType`.

### 6. Small Naina icon to the right of the search box
In `MarketplaceSearchBar.tsx`, add a third button next to the filter trigger: a small round Naina (Compass + sparkle) button. Tapping it opens `NaviAssistant` via an `onAskNaina` callback prop wired from `Explore.tsx`. Keeps the same 44px tap target as the filter button.

## Technical details

- **Migration** (storage policy):
  ```sql
  CREATE POLICY "Users can upload their own listing photos"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (
      bucket_id = 'library-images'
      AND (storage.foldername(name))[1] = 'listings'
      AND (storage.foldername(name))[2] = auth.uid()::text
    );
  CREATE POLICY "Users can delete their own listing photos"
    ON storage.objects FOR DELETE TO authenticated
    USING (
      bucket_id = 'library-images'
      AND (storage.foldername(name))[1] = 'listings'
      AND (storage.foldername(name))[2] = auth.uid()::text
    );
  ```
  (Path the client already uses: `listings/{user.id}/{ts}-{rand}.{ext}` — matches.)

- **Files touched (frontend only besides migration):**
  - `src/components/FloatingChatButton.tsx` — `bottom-20` → `bottom-28`.
  - `src/components/student/NaviAssistant.tsx` — fullscreen toggle, "Close" label, auto-focus input on open.
  - `src/components/MarketplaceSearchBar.tsx` — add `posterType` to filters + types + DEFAULT_FILTERS, segmented control in sheet, new optional `onAskNaina` prop + Naina round button.
  - `src/pages/student/Explore.tsx` — drop the top mode tab row, replace `marketMode` state with `filters.posterType`, pass `onAskNaina={() => setNaviOpen(true)}`, mount a local `<NaviAssistant>` instance.
  - `src/pages/student/StudentProfile.tsx` (and same shape in `Settings.tsx`, `Onboarding.tsx`, `StudentOnboarding.tsx`) — when `handle === current`, always set `available` and skip remote check; in save, also skip the uniqueness query when `cleanUsername === current`.

- No database schema changes (only one storage policy migration). No new dependencies.
