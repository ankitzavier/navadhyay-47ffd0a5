
## Admin Onboarding — 4 Steps (restructured)

Frontend-only refactor of `src/pages/Onboarding.tsx`. No DB migration (all fields already exist on `libraries`).

---

### Step 1 — Identity & Business
- **Library Name** (`name`)
- **Library Handle / @username** (stored on owner's `profiles.username`, live availability check like student onboarding)
- **Tagline** (short one-liner — reuse `description` first line, or store at top of `description`)
- **Description** (long about — `about`)
- **Business Type** — single-select chips: Library / Coaching / PG / Hostel / School (`business_type`)

### Step 2 — Facilities & Pricing
- **Preset chips** (tap to add): AC, Non-AC, Fan, WiFi, Charging Point, Drinking Water, Locker, Reading Light, Cabin, Flex Chair, Books, Printer
- **"+ Add custom"** button for anything else
- Each added row inline edits: `name`, `quantity`, `price (₹)`
- Stored in existing `libraries.amenities text[]` using `"name|qty|price"` encoding (parser util in `src/lib/facilities.ts`)
- Note: Seat count / shifts / timing **removed** from onboarding (moved to Timetable & Seats pages)

### Step 3 — Contact & Address
- **Contact Number** (`contact_phone`)
- **WhatsApp Number** (new local-only — store in `contact_phone` as `"phone|whatsapp"` OR reuse `website` field temporarily; simplest: append to `description` metadata. **Decision: store both in `contact_phone` as JSON string `{"phone":"...","whatsapp":"..."}`** — keeps schema unchanged)
- **Full Address** (`address`)
- **City** (`city`)
- **Pin Code** (`pin_code`)
- **Area / Mohalla** (`area`)
- **Google Maps link** (`google_maps_link`) — at the bottom

### Step 4 — Library Photos (up to 3, with crop)
- Upload up to **3 images** for showcase (`images text[]`)
- Each upload opens **square/landscape crop dialog** (new `ImageCropDialog` using `react-easy-crop`)
- Cropped Blob uploaded to `library-images` bucket
- Also includes **Logo** field at top of this step with **square (1:1) crop** → `logo_url`
- Thumbnails with remove button

---

## New / changed files

**Created**
- `src/components/ImageCropDialog.tsx` — reusable cropper (1:1 / 4:3 / 16:9 aspect prop) using `react-easy-crop`
- `src/lib/facilities.ts` — encode/decode `"name|qty|price"` helpers
- `src/components/admin/FacilitiesEditor.tsx` — preset chips + custom add + inline qty/price rows

**Edited**
- `src/pages/Onboarding.tsx` — rewrite admin flow to 4 steps above (keep student onboarding untouched)
- `src/pages/Settings.tsx` — mirror new structure (logo crop, facilities editor, contact JSON, photos with crop)
- `package.json` — add `react-easy-crop`

---

## Technical notes
- `contact_phone` storage: keep backward-compat. Read = try `JSON.parse`, fall back to plain string. Write = always JSON `{phone, whatsapp}`.
- Crop output: 800×800 (logo) / 1200×900 (photos) JPEG @ 0.85 quality via canvas.
- Progress bar: 4 dots matching step.
- All other onboarding requests from earlier (member sheet docs tab, Quick Browse teachers/students, add-student seat sync) are **out of scope** for this turn — handled in follow-up.
