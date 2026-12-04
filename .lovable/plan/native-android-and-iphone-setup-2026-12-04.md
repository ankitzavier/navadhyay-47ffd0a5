# Native Android and iPhone setup

## What I’ll build
- Add Capacitor to the existing Navadhyay React app so the same screens power Web, Android, and iPhone.
- Create a native configuration with app ID `app.lovable.p84349a52b305491b9a31c305864d34be`, app name `navadhyay`, and sandbox hot-reload for device testing.
- Generate the Android and iOS native projects and sync the current web app into them without changing the existing product UI or Super Admin.
- Record the one-codebase native architecture in the project guidance and track the remaining device-build steps.

## Installable files
- Check whether an Android debug APK can be produced in this environment; Java and the Android SDK are not currently installed.
- An installable iPhone `.ipa` cannot be produced in this Linux environment: it requires macOS, Xcode, and an Apple signing certificate. I will still generate the complete iOS project for a Mac.

## Verification
- Confirm Capacitor recognizes both platforms and the generated configuration has the required values.
- Confirm the web app builds and native synchronization succeeds.
- Report exactly which files were generated and which require your computer, Android Studio, or a Mac with Xcode.
