# Project Architecture Rules

- Keep `/admin` and `/owners` as public owner landing aliases; authenticated owner tools remain on their existing protected routes, because marketing and operations serve different states.
- Keep custom landing illustrations as semantic-token inline React SVGs so light/dark themes and reduced-motion behavior remain consistent without external assets.
- Save onboarding profile fields through `save_my_onboarding_profile(jsonb)`, because direct column grants are intentionally restricted for protected account data.
- Keep the student home presentation in `StudentHomeFocus` and its desktop-only shell variant while data stays in `StudentHome`; use the shared `StudentBottomNav` for its mobile dock, because home should not duplicate student navigation or alter other student pages.
- Keep student-home action and desktop artwork in a shared semantic-token SVG scene module; use recognizable line icons in the mobile dock for legibility at navigation size.
- Perform privileged Super Admin profile mutations through master-authorized database functions, because browser table grants intentionally exclude protected writes and deletes.
- Use the public discovery summary search for signed-out visitors and keep full-detail routes authenticated; preserve only allowlisted discovery return paths through sign-in so browsing does not require an account or allow external redirects.
- Read accommodation summaries in StudentHome and render them only in the mobile presentation; route accommodation inquiries through the shared placeInquiryPath helper to preserve place context in private chat.
- Keep a polling fallback for direct messages alongside subscriptions, because message delivery must remain usable when Realtime is unavailable.- Render maps with MapLibre + OpenFreeMap styles in `MarkerMap` (keyless, free); keep its props API stable so callers don't change.
- Fill missing place coordinates with the free OpenStreetMap lookup in `src/lib/geocode.ts` (cached, 1 req/sec) and save them on owner listing save, because the app stays keyless and most places have only area/city/pin.
- Fetch Google nearby places only on tap through the signed-in `google-nearby` function (cached 6h, max 10 results), because Google Places is usage-billed.
- Gate MarkerMap automatic camera fitting on stable result IDs and coordinates, and selection focus on the selected ID and coordinates, so pin taps and equivalent refreshes preserve the user's zoom.
- Owner payments use Paddle (`src/lib/paddle.ts`, price `owner_monthly`) writing to `admin_subscriptions` via `payments-webhook`; premium owner routes are wrapped in `PremiumGate` while listings stay free, because only analytics/QR/billing are paid.
- `/business` is the public Business landing; `/business/*` redirects to the matching protected `/admin/*` tool, so new links can use business paths without moving routes.
- Seller earnings are the sum of prices of listings marked sold (`src/lib/sellerEarnings.ts`), because marketplace payments happen offline between students.
- Keep Capacitor as the native Android/iOS shell around the shared React app in `src`, because one codebase must serve web and native without platform-specific product copies.
