# Refresh, Super Admin rename, and Marketplace redesign

## What will change

### Pull-to-refresh reliability
- Keep the existing pull gesture on **My Hub** and **Notes**.
- Make My Hub refresh memberships, announcements, and the currently opened attendance calendar together.
- Make Notes refresh safely from offline storage using the same data upgrade rules used at page load, so older saved notes do not lose fields.
- Add clear refresh feedback without changing either page’s content or workflows.

### Rename Master Admin to Super Admin
- Change all user-visible labels, approval messages, notifications, and security explanations from **Master Admin** to **Super Admin**.
- Keep the existing `/master-admin` address, internal component names, role checks, database fields, and security behavior unchanged to avoid breaking access.
- Update mobile and desktop headings so the privileged area consistently reads **Super Admin**.

### Modern minimalist Marketplace
- Make `/student/explore` the single Marketplace experience and redirect the old `/student/search` entry to it, preserving incoming search text and category links.
- Remove duplicate **Discover** and **Marketplace** navigation choices; use **Marketplace** consistently on desktop and mobile.
- Apply the selected modern minimalist layout: compact search/filter command area, clean category navigation, prominent list/map control, stable image ratios, and clearer price/location/trust hierarchy.
- Preserve the existing live data, Naina assistant, filtering, map markers, privacy states, verified badges, realtime updates, pull-to-refresh, Sell action, and mobile bottom navigation.
- Keep the existing deep navy/white semantic theme, use fewer decorative icons, and avoid gradients in the redesigned Marketplace.

## Technical details
- Refactor shared Marketplace presentation in `Explore` rather than duplicating fetching logic.
- Route legacy search URLs into Marketplace with equivalent query parameters where possible.
- Use existing design-system buttons and semantic color tokens.
- Validate signed-in desktop and mobile Marketplace views, route redirects, pull-to-refresh callbacks, and TypeScript checks.
