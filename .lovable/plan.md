

## Onboarding v2 — Final Plan

Adds an **Address step** for students and expands Admin to **6 fun screens** with founder notes and growth offers. Heavy on emoji + Framer Motion micro-animations so it never feels boring.

---

### Student onboarding — 5 screens

```text
1. Welcome 👋        2. You are? 🎓        3. Your goal 🎯
   "Padhai ka          Class 10 / 12         JEE / NEET / UPSC
    ek ghar."          College / Job         Bank / Just study
   [Start →]           prep                  (pick 1–3)

4. Where are you? 📍                  5. Founder note 💙
   City • Pin code                       "Hi, I'm Ankit.
   Local area / village                   Made this for you."
   (helps find seats near you)           [Let's go →]
```

- **Screen 4 (NEW)**: City, pin code, local area / mohalla / village. Copy: *"Hum tumhe tumhare ilaake ki best library dikhayenge."* Pin → auto-suggests city.
- Saves to `profile.city`, `profile.pin_code`, `profile.area`.
- Skip allowed but with a soft nudge ("Without this we can't show nearby seats").

---

### Admin onboarding — 6 screens

```text
1. Welcome 🚀          2. What will you grow? 🏛️     3. Your place 📝
   "Apni library/PG       Library / PG / Hostel /        Name + 1-line about
    ko digital banao."    Coaching / School              ("Quiet AC hall, 50 seats")
   [Start →]              (big tappable cards)

4. Where is it? 📍     5. What do you offer? ✨       6. Founder note 💙
   Pin → city auto       Facilities chips:               "Welcome to Navadhyay.
   Area / locality       WiFi · AC · Mess ·              Need help growing?
   Full address          Parking · Lockers …             We're 1 message away."
                                                         [Open dashboard →]
```

- Each header sells the *why* (e.g., "Students search by pin code — let's get yours").
- Screen 6 founder card has avatar + signed note + "Chat with founder" button (opens existing AdminChat with master).
- Optional toggle on screen 6: *"Yes, help me grow — show me promo tools"* → flag `profile.wants_growth_help = true` (used later to surface tips on dashboard).

---

### Fun & engagement details
- Framer Motion slide+fade between screens.
- Big emoji per screen, confetti burst on screen 6 finish.
- Progress dots at top (●●●○○ style), step label below.
- Skip on every screen except 1 and final.
- Micro-copy in Hinglish where it fits ("Chalo shuru karte hain ✨").

---

### Just-in-time hints (unchanged from earlier)
- First Members visit: "Tap + to add your first student"
- First Scanner visit: "Show this QR for 1-tap check-in"
- First Discover visit: "Type your pin code to find seats near you"
- Stored per-key in `localStorage` (`hint_<id>_seen`).

---

### Personalization payoff
- Home greeting uses goal: *"Ready for your UPSC grind, Ankit?"*
- Home library list filters by `profile.pin_code` first, then `goals[]` tags.
- Earn section reorders to put goal-relevant apps on top.

---

### Files

| File | Change |
|---|---|
| `src/components/student/StudentOnboarding.tsx` (new) | 5-screen flow with new Address step |
| `src/pages/Onboarding.tsx` | Restructure into 6 outcome-first screens, founder note + growth toggle |
| `src/pages/student/StudentHome.tsx` | Trigger StudentOnboarding when `onboarding_complete` is false; personalized greeting |
| `src/components/CoachMark.tsx` (new) | Reusable just-in-time tooltip with localStorage gating |
| `src/pages/Members.tsx`, `src/pages/Scanner.tsx`, `src/pages/student/StudentSearch.tsx` | Drop in `<CoachMark>` |
| Migration | Add `profiles.education_level text`, `profiles.goals text[]`, `profiles.area text`, `profiles.wants_growth_help boolean default false` (city, pin_code already exist) |
| `src/contexts/AuthContext.tsx` | Add new fields to Profile type |

---

### Out of scope
- Video founder note (text + avatar only)
- A/B testing / analytics on onboarding funnel
- Auto-detect city from GPS (manual entry only this round)

