# Animated vector icons for the student home

## Goal
Replace the small mixed icon styles across the current student home with a coordinated set of illustrated SVG vectors. Keep the existing colourful cards, glass navigation, labels, and destinations.

## What will change
- Give every action in Discover nearby, Study tools, Sell & earn, and Connect & grow a distinct, recognisable animated vector illustration instead of a generic icon glyph.
- Match the same illustrated style in the search area, library/streak shortcuts, nearby updates, quote/tip strip, and the desktop home sidebar where icons appear. The mobile navigation already uses vector artwork; align its motion and visual weight with the new set without changing its five destinations.
- Use gentle entry and interaction motion; show complete, readable artwork immediately when reduced motion is preferred. Keep labels visible so illustrations never become the only way to identify an action.
- Check mobile and desktop layout, dark mode, and tap targets. Do not change Super Admin or other student pages.

## Technical approach
- Add or extend reusable inline React SVG illustrations using semantic colour tokens and the existing vector/motion pattern; avoid external images and heavy animation loops.
- Swap the icon references in `StudentHomeFocus`, the home-specific desktop shell, and shared mobile dock only where needed. Keep current navigation handlers and data queries intact.
- Validate compilation and inspect the signed-in student screen when a student session is available; otherwise report that visual verification is blocked by the available owner account.
