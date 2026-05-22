
## Goal

Landing page ko aisa banana hai ki **first impression strong** ho. Pin-code wala confusing flow hata ke seedha **2 buttons (Near Me / All India)**, aur **6 animated vector sections** add karna jo student + owner dono ko clearly samjhayein ki app kya karta hai. Google Maps key abhi skip — sirf browser GPS use karenge.

---

## 1. Location flow — Near Me vs All India

Pin-code input ko replace karenge ek **2-button hero CTA** se:

```text
┌──────────────────────────────┐
│   📍 Near Me    🌐 All India │
└──────────────────────────────┘
```

- **Near Me** → browser ka `navigator.geolocation` use karke lat/long lega, `sessionStorage` me save (`discovery_mode = "nearby"`, `user_coords = {lat,lng}`), aur student ko `/student/explore?mode=nearby` pe le jayega. Listings ko Haversine formula se sort karenge (closest first, ~5–10 km radius).
- **All India** → `discovery_mode = "all"` set karega, sab listings dikhayega newest-first.
- Agar GPS deny ho jaaye → toast: "Location off hai — All India mode chalu kar diya" + auto fallback.
- Existing `pin_code` filter UI (MarketplaceSearchBar) ko hum **chhupayenge nahi** — woh advanced filter sheet ke andar hi rahega, sirf landing pe primary entry simple ho jayega.

**Note**: Google Maps API key ki abhi zaroorat nahi. Browser geolocation free hai. Agar baad me address autocomplete / map view chahiye to tab Maps connector add karenge.

---

## 2. Six animated sections on Landing

Existing hero ke baad teen naye scroll sections add karenge, sab `framer-motion` + naye SVG vectors (`src/components/vectors/`) ka use karenge.

### A. "How it works" — Student journey (6 steps)

Horizontal scrollable strip (desktop par grid):

| Step | Vector | Label |
|------|--------|-------|
| 1 | `VecSearch` | Search nearby library |
| 2 | `VecHouse` | Visit & choose |
| 3 | `VecSeat` | Book your seat |
| 4 | `VecScan` | QR attendance |
| 5 | `VecChart` | Track study hours |
| 6 | `VecRupee` | Earn while studying |

Har step ek card, hover/in-view pe vector animate hota hai (path-draw stagger).

### B. "For Business Owners" — 3 animated cards

| Vector | Type | Tagline |
|--------|------|---------|
| `VecBook` (large) | **Library** | Seats, members, fees, QR — sab ek jagah |
| `VecBed` (large) | **PG / Hostel** | Rooms, beds, rent reminders |
| `VecChalkboard` (large) | **Coaching** | Batches, students, attendance |

Glassmorphism cards, hover pe lift + glow.

### C. "Powerful features" — 6 animated tiles grid (2×3 mobile, 3×2 desktop)

| Vector | Feature |
|--------|---------|
| `VecBell` | Real-time notifications |
| `VecCalendar` | Smart attendance calendar |
| `VecTrend` | Analytics & growth |
| `VecBatch` | Community chat |
| `VecCap` | Study tools (Pomodoro, AI) |
| `VecKey` | Secure & private |

### D. Stats counter (already exists) — sirf har stat ke saath chhota animated vector add karenge (Users, Libraries, Cities, Hours studied).

---

## 3. Files to change

```text
src/pages/Landing.tsx              ← hero CTA buttons + 3 naye sections
src/components/landing/
  ├─ LocationModeButtons.tsx       ← NEW: Near Me / All India
  ├─ HowItWorksStrip.tsx           ← NEW: 6-step student journey
  ├─ ForOwnersCards.tsx            ← NEW: 3 business-type cards
  └─ FeatureTilesGrid.tsx          ← NEW: 6 animated feature tiles
src/components/vectors/index.tsx   ← add VecSearch icon (rest reuse)
src/pages/student/Explore.tsx      ← read discovery_mode + user_coords, sort by distance
src/lib/geo.ts                     ← NEW: tiny Haversine helper
```

No DB / backend changes. No new dependencies.

---

## 4. Google Maps API key — kya hoga add karne ke baad?

Aap abhi **"Sirf pincode/text"** chuna hai — bilkul sahi. Agar future me Maps key add karein to ye faayde milenge:

1. **GPS auto-detect** zyada accurate (cell tower fallback) — abhi browser GPS bhi kaam karta hai, bas indoor pe slow.
2. **Address autocomplete** — onboarding me city/area type karte hi suggestions.
3. **Map view** — listings ko pins ke saath map pe dikhana.
4. **Distance/ETA** — "2.3 km away, 8 min walk".

Cost: Google ka $200/month free credit kaafi hai ~28k requests tak. Jab traffic badhe tab add kar lenge — abhi pure free flow rakhenge.

---

## Technical details (developer-only)

- Geolocation call ek `useLocationMode()` hook me wrap, retry + permission state handle.
- Haversine: `R=6371`, returns km. Listings me `pin_code` ke aas-paas ka centroid use karenge agar lat/lng nahi hai (basic fallback — accurate nahi, but landing demo ke liye OK).
- Animations: `useInView` + `motion.path` `pathLength: 0→1`, stagger 0.1s per step.
- Sab naye sections `prefers-reduced-motion` respect karenge.
- Hero ki existing `AISearchBar` + `RotatingCharacters` rahegi, sirf neeche 2 buttons add honge.

Confirm karo to implementation start karu.
