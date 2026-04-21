

## Plan — Student listing wizard polish + smarter AI + safety preview

Make the Create Listing flow feel like Swiggy / Amazon — smooth swipe-able steps, sticky bottom CTA, in-step camera + AI autofill, privacy preview, and a friendly "under review" screen when AI/keywords flag the post.

---

### A. Wizard flow redesign (Swiggy-style) 🛒

Refactor `CreateListingWizard.tsx` into **5 clear steps** with a sticky bottom bar (Back ← / Next →) that always stays in view, and a thin progress dots indicator at top.

| Step | Title | Fields |
|---|---|---|
| 1 | What are you listing? | Category picker (Books, Room, Tuition, Coaching, Service, Find Partner) |
| 2 | 📸 Add photos | Up to 3 photos. Each slot shows **two buttons inside**: 📷 *Take photo* (camera) + 🖼️ *Upload* (gallery). After first photo → **✨ Auto-fill from photo** button appears |
| 3 | ✏️ Title, description & price | Title, description (AI pre-fills if used), price (₹ or "Free 🎁" toggle) |
| 4 | 📍 Location & contact | Address, area, city, pin, phone — each field has a small **🔒 Hide on listing** switch right beside it |
| 5 | 👀 Preview & publish | Renders the listing exactly as students will see it (with hide masks applied), big **"Publish 🚀"** button |

- **Swipe gestures**: framer-motion drag-x on the step container so users can swipe between steps (like Swiggy cart slides).
- **Sticky bottom CTA** (`fixed bottom-0`): Back button left, Next/Publish right, with current step text in the middle. Mirrors Swiggy's "Place order" position.
- **Quick-modify**: each step shows pencil icons next to filled values — tapping jumps back to that step.
- **Tiny Framer Motion mascot** between steps: a small sprout 🌱 with a one-liner tip ("Apna sapna list karo, paisa kamao 💪", "Privacy aapke haath me hai 🔒", etc.) for a friendly motivational feel.

---

### B. Smarter AI autofill 🤖

Upgrade `supabase/functions/ai-listing-helper/index.ts`:

- Already returns title + description + suggested_category. Add:
  - `price_hint` — rough fair price (₹) for the item if it's a clearly priced object (book, calculator, etc.). Optional, can be null.
  - `tags[]` — 2-3 short tags.
- Use `google/gemini-2.5-flash` (vision) — already configured.
- Front-end: after AI fills title/description, also pre-fill price + tag chips. Toast: *"AI ne soch liya — ab thoda check karo aur Next dabao 👍"*.

---

### C. Safety: client + server moderation banner 🛡️

The DB triggers `scan_listing_content` already auto-flag banned keywords (porn, drugs, alcohol, weapons, etc.). What's missing is a **clear pre-publish warning** + **friendly "under review" screen**.

- **Step 2 image safety check** (new): when AI runs, also ask the model `is_unsafe: boolean` + `unsafe_reason`. If true → show inline red card *"⚠️ Yeh image suspicious lag rahi hai (gun / drug / adult). Aap publish kar sakte ho lekin admin review ke baad hi live hoga."* Don't block — just warn.
- **On publish**, after insert, check the inserted row's `flagged` / `approval_status`:
  - If `pending` → route to a new screen `/student/listings/under-review/:id` with a calm 🛡️ illustration: *"Aapki listing admin review me hai. Approve hone ke baad sab dekh sakenge. Aapko notification mil jayega."* + a **"View My Listings"** button.
  - If `approved` → confetti + toast + redirect to listing detail page (already happens for clean posts).

---

### D. Preview step = privacy-aware renderer 👀

Step 5 reuses the same card layout from `ListingDetail.tsx` so the user sees:
- Title, photos carousel, price, description.
- Address line shows `🔒 Hidden` chip if `hide_address=true`, otherwise full address.
- Phone shows `🔒 Hidden — buyers will message in chat` chip if `hide_contact=true`.
- A small note: *"Pasand aaya? Niche Publish dabao 🚀 | Kuch badalna hai? Upar ke icons se jao."*

---

### E. Files

| File | Change |
|---|---|
| `src/pages/student/CreateListingWizard.tsx` | Full refactor: 5-step wizard, sticky bottom CTA, swipe gestures, in-step camera/upload, mascot tips, hide-toggles per field, preview step |
| `supabase/functions/ai-listing-helper/index.ts` | Add `price_hint`, `tags`, `is_unsafe`, `unsafe_reason` to tool schema |
| `src/pages/student/ListingUnderReview.tsx` (new) | Friendly "🛡️ Aapki listing admin review me hai" screen |
| `src/App.tsx` | Add `/student/listings/under-review/:id` route |
| `src/components/listing/PreviewCard.tsx` (new, small) | Shared privacy-aware preview used in Step 5 + reused on detail page |

---

### Out of scope (next round)
- Image-AI vision moderation via a separate vision-only edge function (this round = same multimodal call returns `is_unsafe`).
- Background-blur / face-blur on uploaded photos.
- Edit-existing-listing wizard (still create-only this round).
- Admin one-tap "approve from notification" deep link.

