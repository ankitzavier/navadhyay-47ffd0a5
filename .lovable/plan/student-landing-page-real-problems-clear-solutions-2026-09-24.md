# Student Landing Page: Real Problems, Clear Solutions

## Goal
Rebuild the student landing page into a longer, premium-feeling story that explains real student problems and how Navadhyay solves them. Keep the page simple, clean, mobile-first, and focused only on finding nearby study services and buying or selling books.

The Super Admin section and its visual theme will remain unchanged.

## Page structure

1. **Clean navigation**
   - Keep Navadhyay branding, Sign in, Get started, and theme control.
   - Add compact jump links for Explore, How it helps, and Buy & Sell.

2. **Stronger opening section**
   - Lead with a student-focused Hinglish headline about finding the right place to study nearby.
   - Keep the AI search and location controls as the main experience.
   - Add a friendly animated student illustration supporting the message, without turning the text into a card.
   - Use a short rotating text line such as: “Library chahiye?”, “PG chahiye?”, “Coaching chahiye?”, “Books chahiye?” followed by “Sab ek hi jagah.”

3. **Real student problems and Navadhyay solutions**
   - Build four alternating full-width story sections with illustration and text switching sides on desktop:
     - **Problem:** “Library milti hai, par seat, timing aur facilities ka pata nahi.”  
       **Solution:** Compare nearby study libraries by location, photos, timing, price, and facilities.
     - **Problem:** “College ya coaching ke paas safe PG/hostel dhoondhna mushkil hai.”  
       **Solution:** Discover nearby PGs and hostels by city, pin code, and local area, without broker clutter.
     - **Problem:** “Sahi coaching ka comparison scattered hai.”  
       **Solution:** Find local coaching options and review useful details in one place.
     - **Problem:** “Purani books mehengi padti hain, aur unused books ghar par rakhi rehti hain.”  
       **Solution:** Buy affordable books and notes from students, or sell your own in a few steps.
   - On mobile, every section will stack consistently: heading, short explanation, illustration, action.

4. **“Jo chahiye, ek hi jagah” feature strip**
   - Keep the four core categories only: Libraries, PG & Hostels, Coaching, Buy & Sell Books.
   - Use compact, scannable items rather than oversized cards.

5. **Simple student journey**
   - Show Find nearby → Compare details → Chat privately → Choose confidently.
   - Keep privacy clear: personal phone numbers are not shown publicly; conversations stay inside Navadhyay.

6. **Trust and student benefit section**
   - Use short practical messages rather than invented statistics or testimonials.
   - Highlight local discovery, clear details, private chat, and free student signup.

7. **Final conversion area**
   - Primary student CTA: “Apna next chapter shuru karo” / “Join as student”.
   - Separate switch CTA immediately afterward for owners: “Library, coaching, hostel ya PG chalate ho?” linking to `/admin`.
   - No pricing section.

8. **Complete footer**
   - Add Navadhyay summary, Explore links, Student links, For Owners, Privacy & Terms, and Contact.
   - Show Instagram, YouTube, and WhatsApp icons.
   - Keep social links non-navigating/clearly unavailable until official URLs or the official WhatsApp number are supplied; do not invent them.
   - Preserve the existing hidden Super Admin access exactly as required.

## Visual direction and animation

- Friendly flat vector characters representing Indian student situations, using the selected off-white, blue, yellow, and graphite palette.
- Create a cohesive set of custom illustrations for the opening and problem/solution sections.
- Alternate illustration and copy placement across desktop sections for an editorial rhythm.
- Add restrained entrance motion, gentle illustration movement, and the small rotating text animation.
- Respect reduced-motion preferences and avoid distracting continuous animation.
- Preserve light/dark mode, semantic theme colours, and clear contrast.

## Technical details

- Rework only the public student landing page and supporting landing-specific illustration assets/components.
- Keep `/admin`, owner tools, authenticated student pages, and `/master-admin` behavior unchanged.
- Use the existing search, location, authentication, Privacy & Terms, and owner routes.
- Remove the current remote CSS font import while touching the landing theme, retaining the existing system font stack.
- Verify the full page at desktop and mobile sizes, including alternating sections, text wrapping, CTA destinations, footer links, dark mode, reduced motion, and that the launch notice does not block the experience.
