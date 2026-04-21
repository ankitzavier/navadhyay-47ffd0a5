

## Plan — Performance, desktop polish, admin UX overhaul & privacy guards

Five fixes this round. All driven by what you flagged: app feels slow on open, role switching feels heavy, desktop looks confusing, admin "Add Student" form is boring & too tall on mobile, and listings need stronger privacy + master-only categories.

---

### A. Speed up app open (offline-first feel) ⚡

Right now every page hits the network before showing anything → feels laggy.

- **React Query everywhere** with `staleTime: 5min` + `gcTime: 30min` so revisiting a page shows instant cached data.
- **Service worker (PWA)**: precache the app shell + all `/student/*` and `/admin/*` JS chunks. Already a manifest.json exists — add a `vite-plugin-pwa` setup so once installed/visited, the app opens **without network**, then revalidates in background.
- **Local-first cache for lists**: persist React Query cache to `localStorage` (via `@tanstack/query-sync-storage-persister`) for: listings, libraries, students list, members list, notifications. User sees old data immediately → fresh data swaps in when network returns.
- **One-time role pick is sticky**: already stored in `navadhyay_active_role` localStorage. Add a check in `App.tsx` so on app open, if role is set + session is valid → skip the role picker screen entirely and go straight to home.
- **Lazy-load heavy routes**: `MasterAdmin`, `Analytics`, `StudyTracker`, `CreateListingWizard` → `React.lazy()` with skeleton fallback. Cuts initial bundle.

---

### B. Desktop UI revamp (3-column layout) 🖥️

Current student desktop view is just the mobile UI stretched — confusing. New layout when `width >= 1024px`:

```text
┌──────────────────────────────────────────────────────────┐
│  Header: logo · global search · 🔔 · avatar              │
├───────────┬──────────────────────────┬────────────────────┤
│ LEFT 240px│ MIDDLE  (max 720px)      │ RIGHT 280px        │
│           │                          │                    │
│ • Home    │  Active page content     │ "Quick links"      │
│ • Discover│  (Home / Discover / etc.)│  • Earn money      │
│ • Scanner │                          │  • Leaderboard     │
│ • My Hub  │                          │  • Invite friends  │
│ • More    │                          │  • Reddit / blog   │
│ • Profile │                          │  • Tips of the day │
│           │                          │                    │
│ + Create  │                          │                    │
│   listing │                          │                    │
└───────────┴──────────────────────────┴────────────────────┘
```

- Reuses existing `BottomNav` items as left rail (icons + labels, active state highlighted).
- Right rail = static "extras" panel (motivational tip, top earner app, leaderboard top 3, invite link, link to community/Reddit).
- Mobile (`<1024px`) **unchanged** — bottom nav + single column stays.
- Same shell wraps every student page → consistent.

New file: `src/components/student/StudentDesktopShell.tsx`. Wrap `StudentHome`, `StudentSearch`, `Explore`, `More`, `StudentProfile`, `StudentChatHub` with it.

---

### C. Admin "Add Student" form — Swiggy-smooth 📝

`Students.tsx` add-student form is one big boring scroll. Refactor into a **3-step bottom-sheet wizard** (mobile) / **modal stepper** (desktop) inside the existing dialog:

| Step | Fields |
|---|---|
| 1 · Identity | Name *, Father name, Photo upload (camera + gallery) |
| 2 · Academic | Class, Course, College, Mobile |
| 3 · Documents & fee | Aadhaar upload, payment receipt, address |

- Sticky bottom CTA (Back / Next / Save) — same pattern as listing wizard.
- Only **Name** required to save; rest optional → "Save & finish later" button on step 1.
- Mobile: dialog becomes a `Drawer` (bottom sheet) that takes ~85vh, not full-screen.
- Desktop: keeps current Dialog but max-w 560px, padded.

---

### D. Listings privacy + master-only categories 🔒

Two things:

1. **Quick privacy preview chip** on every listing card on Discover/Explore/MyListings: shows `🔒 Private contact` or `🔒 Hidden address` if those flags are on, so the seller knows their privacy is actively protecting them. Reassures the user.
2. **PG / Hostel / Coaching center / School listings → admin-only** (per your message: "sirf master like"). 
   - In `CreateListingWizard.tsx` step 1 category picker, hide PG/Hostel/Coaching/School categories for users with role=`student`. They only see: Books, Room (P2P sublet), Tuition, Service, Find Partner.
   - These business categories stay creatable from admin onboarding flow (already exists via `libraries`/`hostels`/`pgs` tables).
3. **Profile-photo abuse guard**: when student uploads avatar, run the same `ai-listing-helper` `is_unsafe` check on the image. If flagged → reject upload with toast "Yeh image allowed nahi hai. Apna real photo daalo 🙏". Cheap, no extra infra.

---

### E. Discover "Find your next library" → student-style view 🔍

You asked: when student taps "View all" / "Find" on Discover for libraries, it should open the **same library detail experience** students see — not the admin one.

- `StudentSearch.tsx` library cards already link to `/student/library/:id` (`LibraryDetail.tsx`). Verify the link is wired and the page renders student-side (reviews, inquiry form, gallery — no admin controls).
- Add a **"View all libraries 🏫 →"** chip at top of Discover that navigates to `/student/explore?filter=libraries` (Explore page filtered to libraries only).
- Same chip pattern for "View all rooms", "View all books", "View all tuitions".

---

### F. Files

| File | Change |
|---|---|
| `src/main.tsx` | Register service worker via `vite-plugin-pwa` |
| `vite.config.ts` | Add `VitePWA` plugin with runtime caching for Supabase REST + storage |
| `package.json` | Add `vite-plugin-pwa`, `@tanstack/query-sync-storage-persister`, `@tanstack/react-query-persist-client` |
| `src/App.tsx` | Wrap QueryClient with persistQueryClient; lazy-load heavy routes; skip role picker if role+session present |
| `src/components/student/StudentDesktopShell.tsx` (new) | 3-column desktop shell (left rail / middle / right extras) |
| `src/pages/student/StudentHome.tsx`, `StudentSearch.tsx`, `Explore.tsx`, `More.tsx`, `StudentProfile.tsx`, `StudentChatHub.tsx` | Wrap content in `<StudentDesktopShell>` |
| `src/pages/Students.tsx` | Refactor add-student dialog → 3-step Drawer/Stepper wizard |
| `src/pages/student/CreateListingWizard.tsx` | Hide PG/Hostel/Coaching/School categories for students; show privacy chip in preview |
| `src/components/listing/PreviewCard.tsx` | Add 🔒 chips for hidden contact/address |
| `src/pages/student/StudentProfile.tsx` | Avatar upload → call `ai-listing-helper` `is_unsafe` check before save |
| `src/pages/student/StudentSearch.tsx` | Add "View all libraries / rooms / books / tuitions" chip row |
| `src/pages/student/Explore.tsx` | Read `?filter=` query param to pre-select category |

---

### Out of scope (next round)
- Full offline write queue (post-while-offline, sync later) — this round = read-cache only.
- Push notifications via service worker.
- Admin desktop 3-column shell (this round = student only; admin already has sidebar).
- Image background blur for privacy on uploaded listing photos.

