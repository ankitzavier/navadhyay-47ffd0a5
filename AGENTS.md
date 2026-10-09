# Project Architecture Rules

- Keep `/admin` and `/owners` as public owner landing aliases; authenticated owner tools remain on their existing protected routes, because marketing and operations serve different states.
- Keep custom landing illustrations as semantic-token inline React SVGs so light/dark themes and reduced-motion behavior remain consistent without external assets.
- Save onboarding profile fields through `save_my_onboarding_profile(jsonb)`, because direct column grants are intentionally restricted for protected account data.
- Keep the student home presentation in `StudentHomeFocus` and its desktop-only shell variant while data stays in `StudentHome`; use the shared `StudentBottomNav` for its mobile dock, because home should not duplicate student navigation or alter other student pages.
- Keep student-home illustrated navigation and action artwork in a shared semantic-token SVG scene module, because both mobile and desktop need consistent theme-aware, reduced-motion-friendly artwork.
- Perform privileged Super Admin profile mutations through master-authorized database functions, because browser table grants intentionally exclude protected writes and deletes.
- Use the public discovery summary search for signed-out visitors and keep full-detail routes authenticated; preserve only allowlisted discovery return paths through sign-in so browsing does not require an account or allow external redirects.