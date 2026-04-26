## What I'll fix

Aapne 6 cheezein bolin — har ek address karunga:

### 1. Chat Hub header — back button + profile + clean tabs
- **Problem (image 1 & 2):** Tabs strip ke saath "Chats" title doosri jagah, back button DM screen me confusing (do back arrows dikh rahe), profile/header missing.
- **Fix:**
  - DM screen me proper top header: ek back arrow (left), partner ka avatar + name + @username (clickable → profile), 3-dot menu (right). Tabs hide rahenge jab DM khulega (already case but cleaner).
  - Conversation list screen me: bada "Chats" title hata kar compact pill-tabs row, ek back arrow, no duplication.
  - Tabs horizontal-scrollable rahenge (already hai) but spacing improve hogi.

### 2. Listing detail popup — add "Chat with seller" button
- **Problem (image 3):** Discover page ke listing dialog me sirf "Share on WhatsApp" hai, seller se chat ka koi option nahi.
- **Fix:** Dialog me ek prominent **"💬 Chat with seller"** button add karunga (WhatsApp button ke upar) jo `/student/chat-hub?to={user_id}&prefill=...` pe le jayega — bina phone number share kiye direct chat.

### 3. Discover page — People option in market modes + Free filter
- **Problem (image 4 & 5):** Marketplace mode pills (All / Student / Business) me "People" missing hai; horizontal filter chips (Partner / Free / Under ₹500) me bhi People option chahiye.
- **Fix:**
  - "People" ko ek 4th market mode pill banayenge (All · Student · Business · **People**). Click pe people-search view dikhega (already exists in StudentSearch).
  - Same chip "👥 People" category filter bar me bhi add karenge taaki Free / Verified ke saath bhi people accessible ho.

### 4. Profile auto-save permanent + visible to all
- **Problem:** Profile edit karne par dusre users ko stale data dikhta hai.
- **Fix:**
  - Profile save hote hi `queryClient.invalidateQueries(['listing-poster'])`, `['dm-partner']`, `['conv-profiles']`, `['mkt-profiles']`, `['people-search']` invalidate karunga taaki har jagah fresh username/avatar dikhe.
  - `staleTime` kam karunga (5 min → 60 sec) un queries pe jahan partner/poster info dikhti hai.
  - `useProfilePresence` hook (already exists) ka use realtime broadcast ke liye karenge.

### 5. Camera & Gallery UI — horizontal like Scan & Auto-fill card
- **Problem (image 6):** "Camera" aur "Gallery" choti vertical pills ki tarah dikh rahe hain — Scan card ke comparison me bahut chote.
- **Fix:** Camera & Gallery ko bhi same Scan card style me banayenge — bade horizontal cards (icon + label + sub-text), grid-cols-2, full-width, gradient/border accents. Already partially aisa hai but image me purana version dikh raha — confirm karunga ki latest code ship ho aur padding/icon size scan-card jaisa ho.

### 6. AI Auto-fill verify
- Function call (`ai-listing-helper`) check karunga ki properly fire ho raha hai, error logs dekhunga, aur "Auto-fill from photo" button reliable bana dunga (toast feedback + retry).

---

### Files to change

```text
src/pages/student/StudentChatHub.tsx        — DM header redesign, cleaner tabs
src/pages/student/StudentSearch.tsx         — Add Chat-with-seller button in listing dialog,
                                              add People to market mode pills
src/pages/student/Explore.tsx               — Add People mode + chip
src/pages/student/CreateListingWizard.tsx   — Polish camera/gallery cards to match scan card
src/pages/student/StudentProfile.tsx        — Invalidate cross-page caches on save
src/contexts/AuthContext.tsx                — Trigger global invalidation on refreshProfile
supabase/functions/ai-listing-helper        — Verify & log; bump model if needed
```

### Out of scope (will not touch)
- Master Admin / Admin broadcast channel (already done previously)
- Database schema changes
- Push-notification system

Bhai aap sirf "go ahead" bolo, main ek-ek karke apply karunga aur kaam ke baad bata dunga kya kya theek hua. 🙏
