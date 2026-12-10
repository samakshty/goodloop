# GoodLoop on Android

The Android app is a Trusted Web Activity (`android/`): it runs the live website full screen, so a normal web
deploy updates the app too. Notifications are Web Push, shown by Android as the app's own. The same push works
in Chrome and other browsers without the app.

## One-time setup

1. **Push keys.** Run `pnpm exec web-push generate-vapid-keys`. In Vercel, set `VAPID_PUBLIC_KEY`,
   `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (`mailto:` plus a contact address). Redeploy.
2. **Signing key.** Run this outside the repository and keep the file and password safe. If you lose them,
   installed copies can never be updated.

       keytool -genkeypair -v -keystore goodloop-release.jks -alias goodloop -keyalg RSA -keysize 2048 -validity 10000

3. **GitHub secrets** (Settings > Secrets and variables > Actions): `ANDROID_KEYSTORE_BASE64`
   (`base64 -w0 goodloop-release.jks`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_PASSWORD`. The key alias is `goodloop`.
4. **Link the app to the site.** Get the fingerprint with
   `keytool -list -v -keystore goodloop-release.jks -alias goodloop` (the `SHA256:` line), set it as
   `ANDROID_CERT_SHA256` in Vercel and redeploy. Check `/.well-known/assetlinks.json` shows it.
   Without this the app shows a browser address bar and notifications appear as Chrome's.

The app needs Android 7.0 or newer.

## Build and share

Run the **Android app** workflow (Actions tab) and download the `goodloop-android` artifact.

- Direct download: attach `app-release.apk` to a GitHub Release and set `ANDROID_APK_URL` in Vercel to its link.
  A "Get the Android app" link then appears in the footer. People must allow installs from their browser.
- Play Store: upload the `.aab`. This needs a Google Play developer account (one-time fee), a store listing and
  the data safety form. Newer personal accounts must also run a closed test before publishing. Play re-signs the app,
  so add Play's app signing SHA-256 to `ANDROID_CERT_SHA256` (comma separated).

The package name `app.goodloop.twa` cannot be changed after publishing. If the site moves to a new domain,
change `host` in `android/app/build.gradle` and release a new build.

## Turning notifications on

Each person presses **Turn on** under Notifications (or Privacy settings) on each device. This records the
`PUSH_NOTIFICATIONS` consent. Logging out stops notifications to that device.

## What triggers a notification

Announcements, join decisions, role changes, organisation verification changes and the other in-app
notification types. There are no event reminders yet.
