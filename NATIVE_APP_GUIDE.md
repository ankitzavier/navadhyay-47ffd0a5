# Navadhyay Android and iPhone guide

## What is included

- `android/` is the Android Studio project.
- `ios/` is the iPhone Xcode project.
- `capacitor.config.ts` connects both native projects to the shared React app.

The downloadable Android and iPhone ZIP files contain native source code. They are **not** an installable APK or IPA. Build the app from the complete project before installing it.

## 1. Connect Git and download the complete project

Git sync is connected from Lovable's interface:

1. Open **Project Settings → Git**.
2. Choose **Connect GitHub** and approve the GitHub connection.
3. Lovable creates a new private repository and syncs the project, including `android/`, `ios/`, and `capacitor.config.ts`.
4. On GitHub, use **Code → Download ZIP** to download everything, or clone the repository.

Git sync cannot connect an existing repository. Use the new repository created by Lovable.

## 2. Build an Android APK without the Play Store

You do **not** need to upload an app to the Play Store just to test it or share it privately.

### Requirements

- A Windows, macOS, or Linux computer
- Node.js 24 or newer
- Android Studio with Android SDK 37
- The complete Navadhyay project, not only the native Android ZIP

### Prepare the app

Open a terminal in the complete project folder:

```sh
npm install
npm run build
npx cap sync android
```

For a standalone app that keeps working independently of the Lovable sandbox, remove the entire `server: { ... }` block from `capacitor.config.ts`, then run `npm run build` and `npx cap sync android` again. Keep the sandbox `server.url` only when you intentionally want hot-reload testing; that mode needs internet access.

### Quick testing APK

Either open Android Studio:

```sh
npx cap open android
```

Then choose **Build → Build APK(s)**.

Or build from the terminal:

```sh
cd android
./gradlew assembleDebug
```

On Windows, use `gradlew.bat assembleDebug` instead.

The debug APK is created at:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Copy that APK to your Android phone, open it from Files or Drive, and allow **Install unknown apps** for that file app when Android asks. Then tap **Install**. This is called sideloading and does not use the Play Store.

Only install APK files you built or trust. A debug APK is suitable for your own testing, not public distribution.

### APK for other testers

To share a normal release APK privately:

1. Open Android Studio with `npx cap open android`.
2. Choose **Build → Generate Signed App Bundle / APK**.
3. Select **APK**, create a signing keystore, choose the **release** build, and build it.
4. Share the resulting release APK directly with testers.

Keep the keystore and its passwords private and backed up. You need the same signing key for future updates.

## 3. Try the iPhone app without publicly uploading to the App Store

An iPhone does not support installing an unsigned IPA like Android installs an APK.

### Personal device testing with a Mac

Requirements: a Mac, Xcode, Node.js 24 or newer, and an Apple ID.

```sh
npm install
npm run build
npx cap sync ios
npx cap open ios
```

In Xcode:

1. Select the **App** target and open **Signing & Capabilities**.
2. Select your Apple ID as the development team.
3. Connect your iPhone and select it as the run destination.
4. Click **Run** and trust the developer profile on the iPhone if requested.

A free Apple ID can be used for short personal tests; its app signing normally expires after seven days. A signed IPA for broader distribution requires Apple signing. TestFlight is the easiest private-testing option with a paid Apple Developer account; it uses App Store Connect but does not require a public App Store listing.

## 4. After changing the app in Lovable

Update your local project from the connected Git repository, then run:

```sh
npm install
npm run build
npx cap sync
```

The native `android/` and `ios/` folders already exist, so do **not** run `npx cap add android` or `npx cap add ios` again.

Read the Capacitor build guide before store publishing:
https://appnative.io/blog/lovable-capacitor.html
