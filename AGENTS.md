# Project Architecture Rules

- Keep `/admin` and `/owners` as public owner landing aliases; authenticated owner tools remain on their existing protected routes, because marketing and operations serve different states.
- Keep custom landing illustrations as semantic-token inline React SVGs so light/dark themes and reduced-motion behavior remain consistent without external assets.
- Save onboarding profile fields through `save_my_onboarding_profile(jsonb)`, because direct column grants are intentionally restricted for protected account data.