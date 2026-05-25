
# Why your problems happen (root cause)

I checked the database directly. Two real bugs are causing what you described:

**1. Friends/People section is empty in Discover**
- `Explore.tsx` queries the public view `profiles_public` and asks for `city`, `pin_code`, `bio`, `study_sessions`.
- That view only exposes: `user_id, display_name, avatar_url, username, is_verified, created_at, study_sessions`. **No `city`, no `pin_code`, no `bio`** → Supabase returns an error and the People list stays empty for everyone.
- There ARE 23 named profiles in the database, so the data exists — only the query is broken.

**2. Listings only show to the person who posted them**
- The current row-level rule on `listings` only shows a listing to other users when **both** `hide_contact = false` **AND** `hide_address = false`.
- The Create-Listing wizard defaults both toggles to `true` (privacy on), so almost every listing is invisible to everyone except its owner.
- DB check: out of 5 total listings, only 1 is publicly visible. That's why the marketplace looks empty to other users.

**3. Hard to find messages from other users**
- The chat hub has 5 separate tabs (Library / Market / Hub / Community / Requests). DMs from a stranger about a listing land in "Market", which most users never open. There is no single "All chats" view.

---

# What I'll change

## A. Backend — make the marketplace actually work
Single migration on the `listings` table:

1. Change the public visibility rule so anyone signed in can see any **approved, not-flagged** listing. Privacy now only hides the address/contact **fields**, not the whole listing. (This matches your "Public marketplace" choice.)
2. Flip the default for `hide_address` and `hide_contact` from `true` to `false`, so new listings are public by default. (Existing user-set values are kept.)
3. Add `listings` and `profiles` to the realtime publication so new listings and new signups appear for everyone within ~1 second.

## B. Backend — fix Friends data
Recreate the `profiles_public` view to additionally expose the safe public fields the Discover/Friends grid needs: `city`, `pin_code`, `bio`, `study_sessions` (already there). No emails, no phones, no addresses, no private flags.

## C. Frontend — Discover "Friends" tab
`src/pages/student/Explore.tsx`:
- Rename the "People" chip, filter key, empty state, and section label to **"Friends"** everywhere it appears in this page (and in `MarketplaceSearchBar.tsx` filter sheet "Show posts from").
- Keep the existing `profiles_public` fetch but it will now actually return rows. Sort by `created_at desc` (newest joiners on top), still capped at 60.
- Card layout stays the same (avatar, name, @handle, city, bio clamp, 💬 Chat button → `/student/chat-hub?to=<user_id>`).
- Realtime channel on `profiles` already exists — no code change needed there.

## D. Frontend — "All chats" easy view
`src/pages/student/StudentChatHub.tsx`:
- Add a new first pill chip **"All"** that merges Library + Marketplace conversations into one chronological list, so a DM from any other user is one tap away.
- Keep the other pill chips for filtering. No structural rewrite — just an extra `useQuery` that selects every conversation the current user is part of (`sender_id = me OR receiver_id = me`), de-duped by partner, newest-first, with unread count badges.

## E. Create-listing default copy
`src/pages/student/CreateListingWizard.tsx`:
- Switch defaults for `hide_address` and `hide_contact` to `false` in initial form state to match the new DB default, and add a one-line helper under each toggle: *"On = sirf chat ke through milega. Off = baaki students ko bhi dikhega (recommended)."*

## Files touched
- New migration on `public.listings` (visibility policy + defaults) and `public.profiles_public` view (add fields), plus realtime publication.
- `src/pages/student/Explore.tsx` — People → Friends rename, no fetch change needed after view fix.
- `src/components/MarketplaceSearchBar.tsx` — rename "👥 People" → "👥 Friends".
- `src/pages/student/StudentChatHub.tsx` — add "All" merged inbox chip + query.
- `src/pages/student/CreateListingWizard.tsx` — flip privacy defaults + helper text.

## Out of scope
- No change to how messages, notifications, or auth work.
- No new tables.
- Master Admin moderation/flagging flow is unchanged — flagged or pending listings still won't be public.
