# GoodLoop on Android

A native app (Kotlin and Jetpack Compose) in `android/`. It talks to the website's `/api/mobile/v1`:

- `GET /api/mobile/v1/data/...` returns what each screen shows, behind the same guards as the web pages.
- `POST /api/mobile/v1/action/<name>` runs the website's own Server Actions (only the listed ones), so validation
  and permissions are shared. Login uses the same session cookie as the website.

A new web feature needs a screen in the app too; deploying the website alone does not add it.

## What the app covers

Browsing, filtering and mapping events, registration, groups, announcements, chat, alerts, profile and privacy
rights, organiser tools, organisation management and platform admin.

Neither the app nor the website creates organisations on the spot. A group registers by choosing **Organisation** at sign-up and giving
its name, state, district, phone number, Darpan ID and sector; it stays hidden until a platform admin approves it.

## Screens

From a debug build on an emulator with made-up demo data.

<table>
<tr>
<td align="center" valign="top" width="25%"><img src="screenshots/22-app-events.png" alt="Events"><br><sub>Events</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/23-app-map.png" alt="Map"><br><sub>Map</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/45-app-event.png" alt="Event"><br><sub>Event</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/46-app-organisations.png" alt="Organisations"><br><sub>Organisations</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="25%"><img src="screenshots/47-app-organisation.png" alt="Organisation"><br><sub>Organisation</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/48-app-announcements.png" alt="Announcements"><br><sub>Announcements</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/49-app-chat.png" alt="Chat"><br><sub>Chat</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/50-app-my-seva.png" alt="My seva"><br><sub>My seva</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="25%"><img src="screenshots/51-app-notifications.png" alt="Notifications"><br><sub>Notifications</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/52-app-admin.png" alt="Platform admin"><br><sub>Platform admin</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/24-app-org-signup.png" alt="Organisation sign-up"><br><sub>Organisation sign-up</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/53-app-dark.png" alt="Dark mode"><br><sub>Dark mode</sub></td>
</tr>
</table>

## Run it locally

Start the website on port 3200 with a local or personal Neon database, then:

    cd android && gradle :app:installDebug -PapiUrl=http://10.0.2.2:3200

`10.0.2.2` is how the Android emulator reaches your computer.

## One-time setup

1. **Push keys** (browser notifications only). Run `pnpm exec web-push generate-vapid-keys`. In Vercel, set
   `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (`mailto:` plus a contact address). Redeploy.
2. **Signing key.** Run this outside the repository and keep the file and password safe. If you lose them,
   installed copies can never be updated.

       keytool -genkeypair -v -keystore goodloop-release.jks -alias goodloop -keyalg RSA -keysize 2048 -validity 10000

3. **GitHub secrets** (Settings > Secrets and variables > Actions): `ANDROID_KEYSTORE_BASE64`
   (`base64 -w0 goodloop-release.jks`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_PASSWORD`. The key alias is `goodloop`.
4. **Link the app to the site** (so invite links open in the app). Get the fingerprint with
   `keytool -list -v -keystore goodloop-release.jks -alias goodloop` (the `SHA256:` line), set it as
   `ANDROID_CERT_SHA256` in Vercel and redeploy. Check `/.well-known/assetlinks.json` shows it.

The app needs Android 8.0 or newer.

## Build and share

Run the **Android app** workflow (Actions tab) and download the `goodloop-android` artifact.

- Direct download: attach `app-release.apk` to a GitHub Release and set `ANDROID_APK_URL` in Vercel to its link.
  A "Get the Android app" link then appears in the footer. People must allow installs from their browser.
- Play Store: upload the `.aab`. This needs a Google Play developer account (one-time fee), a store listing and
  the data safety form. Newer personal accounts must also run a closed test before publishing. Play re-signs the app,
  so add Play's app signing SHA-256 to `ANDROID_CERT_SHA256` (comma separated).

The package name `app.goodloop.twa` cannot be changed after publishing. If the site moves to a new domain,
change `apiUrl` in `android/app/build.gradle` and the invite link host in `AndroidManifest.xml`.

## Notifications

There is no Firebase project. When someone turns on **Notify me on this phone**, the app checks for unread
notifications about every 15 minutes, so alerts can be late, and some phones delay them further to save battery.
Browser users get instant Web Push after pressing **Turn on** on the website.

There are no event reminders yet.

## Testing

There are no automated UI tests. Releases are checked by hand on an Android emulator with the signed release build:
launch, sign-up (volunteer and organisation), login, events, registration, map, groups, announcements, chat, event
creation, management, privacy and admin screens. Still unverified: delivery of a background notification and a
physical phone.

Version 1.0.0 was a web wrapper that closed on opening, and 2.0.0 cannot register organisations. Use 2.0.1 or newer.
