## Bhai, ye 4 cheezein fix karunga Master Admin me

### 1. Moderation "Rejected" → real-time DELETE (not just status change)
**Abhi:** "Reject" button sirf `approval_status='rejected'` set karta hai — item Rejected tab me dikhta rahta hai (4 dikh rahe hain screenshot me).
**Fix in `MasterAdmin.tsx` → ModerationQueue:**
- `decline` mutation update karunga: status set karne + notification ke baad turant `supabase.from(table).delete().eq('id', id)` chala dunga. Owner ko notification phir bhi milega ("Listing declined ❌ reason"), but database se row gone — Rejected tab permanently empty rahega.
- Rejected tab me agar koi purane rejected items hain, "Clear all rejected" button add karunga jo bulk delete kare.
- Realtime channel already `listings`/`libraries` DELETE pe invalidate karta hai → list automatically refresh.

### 2. Admins tab → sirf admin profile + libraries (no inline list spam)
**Abhi:** har admin card ke neeche unki saari libraries inline list hoti hain (Verified switch ke saath). User chahta hai clean list — sirf admin info, "0 students" type empty state proper.
**Fix in `AdminsList`:**
- Inline libraries block (lines 647-669) collapse karunga — default sirf badge: `🏛 8 libs · 0 students`.
- Card click → expandable section khole jisme libraries + verify toggle dikhe.
- "0 admins found" pe ek friendly empty state (icon + "No admins yet — invite via the + button above") screenshot 2 ke according.

### 3. Master Admin "+" icon → unified add for Library/Coaching/PG/Hostel/School
**Abhi:** `+` icon `AddListingWizard` open karta hai — par sirf listings ke liye. User chahta hai master admin direct library/coaching/PG/hostel bhi add kar sake.
**Fix:**
- `AddListingWizard` me business-type selector add karunga: **Library · Coaching · PG · Hostel · School · Listing**.
- Library/Coaching/PG/Hostel/School select karne pe → `libraries` table me insert (with `business_type` field).
- Listing select pe → existing `listings` table flow.
- Master ke liye no `admin_id` mandatory check (master khud owner ban sakta hai, ya kisi admin ko assign kar sakta hai dropdown se).

### 4. Real-time block/unblock/verify (already partial — confirm & polish)
- `blockMutation` aur `verifyMutation` already optimistic-friendly hain via `invalidateQueries`. Ek small fix: Realtime channel pe `profiles` UPDATE bhi `master-admins` query invalidate kare (abhi sirf `pending-admin-count` aur `admin-approvals` invalidate hota hai).
- Add `queryClient.invalidateQueries({ queryKey: ['master-admins'] })` in the profiles realtime handler.
- Verified ⭐ badge live update — same fix covers it (libraries channel already invalidates).

### 5. Empty-state copy improvement (small)
- Listings me `0 students` jaise jagah real-time count + friendly icon ("No students yet — share invite link" with copy button).

---

### Files changing
```text
src/pages/admin/MasterAdmin.tsx               — decline=delete, collapsible libs, realtime handler + master-admins, empty states
src/components/master/AddListingWizard.tsx    — add Library/Coaching/PG/Hostel/School branch (libraries table insert)
```

### Out of scope
- DB schema changes (using existing `business_type` enum on `libraries`).
- Auth/login flow changes (single-role rule already in place).
- Student-side UI (chat hub, profile, scanner — already done last round).

Bas "go ahead" bolo, ek go me clean apply karunga. 🙏