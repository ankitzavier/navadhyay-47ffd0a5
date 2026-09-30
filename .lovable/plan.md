# Fix onboarding profile save and refine blue styling

## What will change
- Replace the fragile direct profile update at the end of student and owner setup with one secure “save my profile” database action.
- Allow only the signed-in person’s normal editable details; verified, blocked, admin status, referral counts, and other protected fields remain inaccessible.
- Check and display save errors correctly so setup never appears complete after a failed profile save.
- Refine the onboarding dialog with a cleaner Apple-blue progress treatment, selected states, focus rings, and primary action while keeping the layout simple and readable.

## Technical details
- Add a `SECURITY DEFINER` function that accepts onboarding fields, validates username ownership/format, and updates only `auth.uid()`.
- Grant execution only to signed-in users and the service role.
- Use the function from both student and owner onboarding flows.
- Verify compilation, current database permissions, and the signed-in onboarding save flow where an authenticated preview session is available.
