# Launch announcement: top bar → centered modal

Replace the sticky top strip announcing "Navadhyay launches 30 June" with a centered pop-up modal that appears once per user (dismiss stored in localStorage, same key behaviour as today).

## What it looks like

```text
        ┌──────────────────────────────┐
        │  🚀   Navadhyay launches     │
        │        30 June               │
        │                              │
        │  Facing an issue? Share      │
        │  your feedback — thanks for  │
        │  supporting us 💙            │
        │                              │
        │  [ Continue ]  [ Feedback ]  │
        └──────────────────────────────┘
             (dim backdrop behind)
```

- Centered card, rounded, soft shadow, matches the navy/white design tokens.
- Dim/blurred backdrop behind. Card animates in with a small scale + fade.
- Rocket icon on top, headline, one supporting line.
- Two buttons at the bottom:
  - **Continue** (primary): closes the modal and stores the dismiss flag so it won't reappear.
  - **Give Feedback** (secondary): navigates to `/student/feedback` or `/admin/feedback` (or `/auth` if logged out), and also stores the dismiss flag.
- Small close (×) icon in the top-right for users who want to dismiss without either action.
- No top-of-page strip anymore.

## Files touched

- `src/components/LaunchBanner.tsx` — rewrite as centered modal. Keep same `STORAGE_KEY` so users who already dismissed the top strip do not see the modal again. Keep the same auth-aware feedback routing.
- No changes required elsewhere; the component is already mounted globally.

Nothing else in the app is affected.
