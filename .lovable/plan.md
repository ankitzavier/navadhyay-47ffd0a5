## Bhai, here's the plan — 5 cheezein fix karunga

### 1. Ek Gmail = sirf ek role (Student YA Admin, dono nahi)
**Problem:** abhi ek email se dono roles activate ho jaate hain via "Switch to Admin" / "Become an Admin" button. User chahta hai ek email = ek role (sec ke baad off ho jaata hai jo behavior aap dekh rahe ho — woh role-mismatch ke karan hai).

**Fix:**
- Remove the "Switch to Admin" / "Become an Admin" card from `StudentMore.tsx` completely.
- Same se `More.tsx` (admin side) se "Switch to Student" / "Become a Student" remove karunga (agar hai).
- `AuthContext.activateRole` me guard add karunga — agar user already ek role rakhta hai aur dusra add karne ki koshish kar raha hai, toh block + toast: "Ek email se sirf ek role allowed hai. Naya role chahiye toh naya email use karein."
- Auth.tsx me bhi pending-role assign karte time check — agar user already ek different role rakhta hai toh sign-out + error: "Yeh email pehle se {existing-role} ke roop me registered hai."

### 2. Chat Hub header redesign (3rd screenshot)
**Problem:** abhi top pe sirf pills (Chat / Market / Hub) hain — proper header nahi.

**Fix in `StudentChatHub.tsx`:**
- Top pe ek clean header row: `← back` + bold title **"Chats"** (text only, no pill) — same as WhatsApp.
- Header ke neeche thin separator, phir options row: pills **General Chat · Market · Hub · Community · Requests** (rename "Chat" → "General Chat", baaki same).
- Tabs strip neeche jaayegi, sticky background remains.
- DM open hone par poora header + tabs hide (already working).

### 3. Username/profile edit warning instantly disappear
**Problem:** username set karne ke baad bhi "⚠️ Set your @username" warning kafi der tak dikhta hai.

**Fix in `StudentProfile.tsx`:**
- Save ke baad `refreshProfile()` ke saath `queryClient.setQueryData(['profile', user.id], …)` already hai — but warning condition `!(profile as any)?.username` AuthContext ke `profile` se aata hai. Issue: `refreshProfile` lock fast nahi chhodta.
- Fix: save success ke turant baad `setEditMode(false)` se pehle ek local optimistic state set karunga (`justSavedUsername`) — warning banner uss flag ko bhi check karega so it hides instantly.
- Avatar upload pe bhi same — already invalidate hota hai, par AuthContext profile force-refresh karunga via direct setProfile in context (ek chhota helper expose karunga).

### 4. Scanner page pe right side "Scan QR Code" button
**Problem:** scanner page pe scan trigger neeche bada button hai — user chahta hai header me right side compact button bhi ho.

**Fix in `StudentScanner.tsx`:**
- Header row me right side ek `<Button size="sm">📷 Scan</Button>` add karunga jo `setShowCamera(true)` call karta hai (sirf agar `activeMembership` exist karta ho).

### 5. Explore "People" pill click → empty page bug
**Root cause mil gaya:** `Explore.tsx` `navigate('/student/discover?type=people')` call karta hai, par actual route `App.tsx` me `/student/search` hai. Page 404/blank dikhta hai.

**Fix:**
- `Explore.tsx` me dono jagah (market mode pill + category chip) URL change karke `/student/search?type=people` karunga.
- StudentSearch already `type=people` ko Instagram-style people grid se render karta hai — aur kuch nahi chahiye.

---

### Files changing
```text
src/contexts/AuthContext.tsx        — single-role guard in activateRole
src/pages/Auth.tsx                  — block signup if email already has different role
src/pages/student/StudentMore.tsx   — remove role-switcher card
src/pages/More.tsx                  — remove role-switcher card (if present)
src/pages/student/StudentChatHub.tsx — proper "Chats" title row above tabs
src/pages/student/StudentProfile.tsx — instant warning hide after username save
src/pages/student/StudentScanner.tsx — header "Scan" button on the right
src/pages/student/Explore.tsx       — fix People pill URL → /student/search?type=people
```

### Out of scope
- Notification UI (already redone last round).
- Any DB migration — single-role rule enforce client-side only (existing dual-role accounts stay as-is unless user requests cleanup).

Bas "go ahead" bolo, ek-ek karke clean apply karunga. 🙏