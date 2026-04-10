

# Comprehensive UI & Feature Improvements

This is a large set of changes across multiple files. Breaking it down into clear sections:

---

## 1. Add Real Earning Apps (JumpTask, Toloka, Remotasks)

Insert 3 new earning apps into the `earn_apps` table via the insert tool with proper descriptions and referral links. The existing JumpTask entry will be updated with better data.

---

## 2. Admin Onboarding Improvements (`src/pages/Onboarding.tsx`)

Rewrite the admin onboarding into a **better multi-step flow**:
- **Step 1**: Business category selection (existing, keep)
- **Step 2**: Library/business name, title, description
- **Step 3**: Full details — owner name, total seats, pricing, AC/non-AC, special features, 24-hour open toggle, "What makes your library unique?" text field
- **Step 4**: Address, photos, timing, discounts
- After completion → redirect to dashboard (existing behavior)

---

## 3. Student Onboarding Fix (`src/pages/student/StudentHome.tsx`)

The current 3-step onboarding dialog works but has issues. Fix:
- Make it a **full-page** onboarding instead of a dialog (redirect to `/student/onboarding` route)
- **Step 1**: Display name + select role correction option
- **Step 2**: Class category (dropdown: 10th, 12th, UG, PG, UPSC, etc.), Course, College name
- **Step 3**: Address — City, Pin Code, Mohalla/Area, Locality
- On complete → success → redirect back to home
- Add new route `/student/onboarding` in `App.tsx`

---

## 4. Student "More" Page Restructure (`src/pages/student/StudentMore.tsx`)

Simplify to show only:
- **Profile card** (display name only, click → profile page)
- **Tools section** (Notes, Chatbot, Community, Earn Money)
- **My Listings**
- **Invite Friends** → click opens a dedicated referral page with long description about helping students
- **About Navadhyay** → click opens about page
- **Help & Support** → existing
- **Privacy & Terms** → existing
- **Dark Mode toggle**
- **Sign Out**

Remove: Notices section (move to notifications), Contact Requests inline display, email from profile card.

---

## 5. Student Profile Page Overhaul (`src/pages/student/StudentProfile.tsx`)

- **Remove**: "Member Since", My Memberships section (move to My Hub), QR codes from profile
- **Keep**: Profile header with avatar, name, privacy note, edit button
- **Show all onboarding details**: Class, Course, College, City, Pin Code displayed as cards
- **Edit button** → opens full-page edit (like onboarding) with 3 sections + Save/Back buttons
- **Motivational section** stays
- **Dark Mode** stays
- **Referral section** stays
- **Sign Out** stays
- Remove ID card references (already done)

---

## 6. Earn Apps Logo Upload in Master Admin (`src/pages/admin/MasterAdmin.tsx`)

Replace the "Logo URL" text input with a **file upload** option:
- Upload logo image to `library-images` bucket
- Store the public URL in `logo_url` field
- Show preview of uploaded logo in the form

---

## 7. Student Home Earning Section Position (`src/pages/student/StudentHome.tsx`)

Move the "Earning" section to **after Study Tools** (currently it's before Nearby Libraries). Reorder:
1. Browse Categories
2. Sell & Earn
3. Your Libraries
4. Attendance Streak + Level
5. Study Tools
6. **Earning** (moved here, at bottom before footer)

---

## 8. Auth Terms & Conditions (`src/pages/Auth.tsx`)

Add a checkbox/text: "By signing up, you agree to our Terms & Privacy Policy" with links to `/student/privacy`.

---

## Files to Modify

| Action | File |
|--------|------|
| Insert data | `earn_apps` table — add Toloka, Remotasks, update JumpTask |
| Rewrite | `src/pages/Onboarding.tsx` — better admin onboarding |
| Modify | `src/pages/student/StudentHome.tsx` — move earning section, fix onboarding |
| Rewrite | `src/pages/student/StudentMore.tsx` — simplified structure |
| Rewrite | `src/pages/student/StudentProfile.tsx` — remove memberships, add full edit page |
| Modify | `src/pages/admin/MasterAdmin.tsx` — logo upload instead of URL |
| Modify | `src/pages/Auth.tsx` — add terms checkbox |
| Modify | `src/App.tsx` — add student onboarding route if needed |

