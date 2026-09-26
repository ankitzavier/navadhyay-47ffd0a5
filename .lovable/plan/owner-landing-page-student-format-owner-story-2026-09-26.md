# Owner Landing Page: Student Format, Owner Story

## Goal
Rebuild the public `/admin` page in the same clean, long-form format as the student landing page, focused on library, coaching, hostel, and PG owners. Keep the protected Super Admin area unchanged.

## Page structure
1. **Matching navigation**
   - Keep the same sticky Apple-style navigation, Navadhyay branding, theme control, owner sign-in, and primary registration button.
   - Add compact jump links for Benefits, Solutions, and How it works.

2. **Owner-first opening**
   - Lead with a clear Hinglish message about bringing a library, coaching centre, hostel, or PG online.
   - Add restrained rotating text for the four business types.
   - Show a custom animated owner vector scene on the right, matching the student landing’s balance and spacing.
   - Keep primary “Register your business” and secondary “Owner login” actions visible.

3. **Four business types**
   - Present Library, Coaching, Hostel, and PG as compact, readable choices.
   - Replace generic icon tiles with custom inline SVG vector scenes.

4. **Real owner problems and solutions**
   - Use four alternating text-and-vector sections, matching the student page’s editorial rhythm:
     - Local students cannot easily discover the business → searchable listing with photos, location, pricing, timing, and facilities.
     - Enquiries get scattered and phone numbers become public → private in-app conversations.
     - Daily seat/member/attendance work is manual → member, seat, and QR attendance tools where supported.
     - Fees and daily performance are hard to track → billing, dues, expenses, and practical analytics.
   - Keep every claim limited to features already available.

5. **Simple owner journey**
   - Register → Add business details → Publish and receive enquiries → Manage daily operations.
   - Include privacy and ownership messaging without invented statistics or testimonials.

6. **Conversion and audience switch**
   - Finish with an owner registration call-to-action.
   - Add an easy switch back to the student landing page.
   - Build a complete footer with owner links, Privacy & Terms, contact, and non-navigating social controls until official links are supplied.

## Visual direction
- Match the student landing’s off-white/graphite surfaces, Apple Blue accent, system typography, generous spacing, thin borders, pill actions, and restrained glass.
- Use semantic light/dark theme tokens only.
- Use custom SVG vector scenes with simple React motion instead of feature icons.
- Keep motion gentle and respect reduced-motion preferences.
- Prioritize short Hinglish headings and high readability on small screens.

## Technical details
- Rework only `OwnersLanding` and new owner-landing vector components.
- Reuse the student landing’s section widths, spacing rhythm, motion timing, and responsive breakpoints.
- Keep `/admin` and `/owners` pointing to the public owner landing.
- Preserve owner signup/login destinations and all authenticated owner routes.
- Do not change `/master-admin`, Super Admin visuals, or Super Admin behavior.
- Verify desktop, mobile, dark mode, reduced motion, signup/login, student switch, and Privacy & Terms links.
