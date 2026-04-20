

## Plan — Master Admin v2: Safety, Moderation, Listings & Admin Signup Control

Four problems we're fixing in one round:

1. **Safety / Content Moderation** — block illegal, 18+, alcohol, drug, porn listings with one-tap Approve / Decline.
2. **Sidebar slide left/right** broken on Master Admin — fix smooth toggle.
3. **Listings UX** — universal "+" button on Master Admin (Library / PG / Hostel / School / Coaching / Tuition) with the same picker students use.
4. **Admin signup gate** — new admins can't go live until **you** approve them. Email + phone OTP + your access-code login.

---

### A. Content moderation (the safety problem) 🛡️

**New approval workflow on every listing & coaching center**:
- Add `approval_status` column to `listings` and `libraries` (`pending` | `approved` | `rejected`), default `pending`.
- Add `rejection_reason` text + `flagged` boolean + `flag_reason` text.
- Public/student queries filter `approval_status = 'approved'` only — pending/rejected never show to students.
- New **"Moderation Queue"** tab in Master Admin (red badge with pending count):
  - Card per pending item: title, image, owner, full text.
  - Big **✅ Approve** / **❌ Decline** buttons.
  - Decline opens a small dialog with preset reasons: *Illegal / 18+ / Alcohol / Drugs / Pornography / Spam / Other* — saves to `rejection_reason` and notifies owner via `notifications` table.
- **Auto-flag heuristic** on insert (DB function): scans title+description for a banned-keyword list (porn, escort, alcohol, drug, weed, ganja, daru, etc.) → sets `flagged=true` and bumps it to top of moderation queue.
- "Flagged" filter chip in the moderation tab.

---

### B. Master Admin sidebar — slide fix 🎚️

Current bug: sidebar uses both `w-0` and `-translate-x-full` together → content jumps and panel gets stuck.

Fix:
- Always render sidebar at `w-64`, only translate (`translate-x-0` ↔ `-translate-x-full`) for animation.
- Main content uses `ml-64` ↔ `ml-0` only via the same boolean.
- Add backdrop-click-to-close on mobile, `Esc` key to close on desktop.
- Toggle button stays in a fixed top-left position so it's always reachable (even when sidebar is closed).

---

### C. Listings UX on Master Admin ➕

Replace the "Add Coaching Center" quick-action with a **universal "+ Add Listing"** button (header + sidebar + mobile FAB):

- Opens existing `<ListingTypePicker>` with options:
  - 📚 Library
  - 🏠 PG
  - 🏨 Hostel
  - 🏫 School
  - 🎓 **Coaching Center** *(new addition — was missing from picker)*
  - 👨‍🏫 Teacher / Tuition
- After pick → opens existing `<ListingFormDialog>` pre-filled with the chosen type.
- Master admin's own listings auto-approve (skip moderation queue).
- Student-side `CreateListingWizard.tsx` gets the same Coaching option added to step 1.

---

### D. Admin signup gate — your approval required 🔐

**Problem**: anyone can sign up as Admin/Owner today and start posting.

**New flow**:
1. New admin signs up (email+password OR Google OR phone OTP — phone OTP is **new**).
2. They land on a **"Waiting for approval"** screen — can browse but cannot create listings, libraries, or accept students.
3. You see them in a new Master Admin tab **"Admin Approvals"**:
   - Name, email, phone, signup date, IP-area, intended business type.
   - **Approve** → grants full admin powers + sends notification + welcome email.
   - **Decline** → soft-blocks the account with reason.
4. **Access code (your gate)**: optional 6-digit code you set in Master Admin → Settings. New admins must enter it during signup. If no code is set, fallback to manual approval. Code can be rotated anytime.

**Phone OTP login**: Add phone+OTP option on `Auth.tsx` (Lovable Cloud supports phone auth natively) so admins can log in with email *or* Google *or* phone.

**Tech**:
- `profiles.admin_status` (`pending` | `approved` | `rejected`), default `pending` for users with `admin` role.
- `app_settings` table (singleton row) with `admin_access_code text nullable`.
- Route guard `AdminRoute` checks `admin_status === 'approved'` before letting them into `/dashboard`, `/scanner`, `/billing`, `/admin/listings`.
- Pending admins see a friendly **"⏳ Aapka account review me hai"** screen with a "Chat with founder" button.

---

### E. Files

| File | Change |
|---|---|
| Migration | Add `approval_status`, `rejection_reason`, `flagged`, `flag_reason` to `listings` & `libraries`. Add `admin_status` to `profiles`. New `app_settings` table. DB function for auto-flag keyword scan + trigger. |
| `src/pages/admin/MasterAdmin.tsx` | Fix sidebar slide animation, add Moderation Queue tab, Admin Approvals tab, universal + Add Listing button + access-code settings card |
| `src/components/ListingTypePicker.tsx` | Add Coaching option |
| `src/pages/student/CreateListingWizard.tsx` | Add Coaching to step 1 categories |
| `src/pages/Auth.tsx` | Add Phone OTP tab + access-code field for admin signup |
| `src/contexts/AuthContext.tsx` | Expose `admin_status` |
| `src/components/AdminRoute` (new) or update existing guard | Block non-approved admins from admin pages, route them to `/admin/pending` |
| `src/pages/AdminPending.tsx` (new) | Friendly waiting screen with chat-with-founder CTA |
| `src/pages/student/StudentSearch.tsx`, `StudentHome.tsx`, `LibraryDetail.tsx` | Filter by `approval_status='approved'` |

---

### Out of scope (next round if needed)
- Image-AI moderation (auto-detect 18+ images via vision model).
- Email *sending* of approval/decline notices via Resend (in-app notification only this round).
- Per-tenant access codes (one global code only this round).
- Bulk approve/decline.

