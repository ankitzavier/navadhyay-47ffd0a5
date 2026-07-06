## Plan

1. Fix the 25/5 break timer behavior
   - Make the selected preset the single source of truth for countdown logic.
   - Ensure when a 25/5 preset finishes its focus phase, the app switches to Break and displays 05:00, not 25:00.
   - Improve the phase label so it clearly shows Focus or Break with the current cycle.

2. Add a real rotate / horizontal timer option
   - Replace the current fullscreen icon with a clear rotate icon button in the timer card, placed where the user marked it.
   - Tapping it opens a dedicated horizontal/landscape clock view, even if the phone is still held vertically.
   - Keep automatic landscape detection too, so rotating the phone can open the focused landscape view.

3. Build a dedicated landscape layout
   - Do not stretch the portrait card.
   - In landscape/fullscreen mode, make the timer digits the dominant center element like a desk/wall clock.
   - Hide secondary UI such as tips, leaderboard, and garden preview.
   - Keep only essential controls: Pause/Resume, Reset if needed, and Close.

4. Add paper-style flip animation
   - Upgrade the fullscreen clock digits so minutes/seconds flip with a stronger paper/card fold effect when values change.
   - Size the flip cards responsively so they fill horizontal space without clipping on mobile landscape.

5. Keep break screen consistent
   - Either show the same fullscreen flip clock during break, or update the existing break overlay so the break countdown uses the selected break duration correctly.
   - The Break phase will remain skippable/closable, but closing it will not accidentally reset to a 25-minute focus timer unless the break is intentionally skipped.

6. Verify behavior
   - Check presets: 25/5, 45/15, 90/20, and 120/30 drive the actual state.
   - Use a temporary fast-test path or code-level timer transition checks to confirm focus automatically switches to break and then back to focus with the correct duration.

## Technical details

- Main files to update:
  - `src/pages/student/StudyTimer.tsx`
  - `src/components/student/FlipClockOverlay.tsx`
  - Possibly `src/components/student/BreakOverlay.tsx`
- No database/schema changes are needed.
- Existing saved timer settings will continue to work, but the UI/state will be tightened so break minutes are applied reliably.