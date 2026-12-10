<div align="center">

# GoodLoop

**Do good, close to home.**

Find and join local volunteering opportunities: blood donation camps, food and clothes drives, clean-ups, teaching sessions and more. Organisers list events and see who is coming; volunteers register in one click; admins keep it safe.

[**Live site**](https://goodloop-pi.vercel.app) · [**Android app**](https://github.com/Saransh-Jainbu/goodloop/releases/latest) · [Browse events](https://goodloop-pi.vercel.app/events) · [Roadmap](https://github.com/Saransh-Jainbu/goodloop/issues/61) · [Report a bug](https://github.com/Saransh-Jainbu/goodloop/issues/new)

[![CI](https://github.com/Saransh-Jainbu/goodloop/actions/workflows/ci.yml/badge.svg)](https://github.com/Saransh-Jainbu/goodloop/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

![GoodLoop: Do good, close to home](docs/social-preview.png)

</div>

## What it does

Local welfare drives are advertised through scattered chat groups and posters, so volunteers can't find them and organisers can't tell who will show up. GoodLoop puts them in one place.

| Who | What they can do |
|---|---|
| **Volunteers** | Browse and search events, filter by cause, date and location, see them on a map, register interest with one click, manage their registrations and profile |
| **Organisers** | Create and manage events (draft, publish, cancel, duplicate), pin them on a map, see and export who registered. Approved by an admin first |
| **Organisation members** | Join organisations (open, by request or by invite link), read announcements, chat in a members-only channel, get notifications, see a feed from their organisations, track volunteer hours |
| **Organisation admins** | Manage members, roles and join requests, post announcements, run the organisation's events and drives with goals, record attendance and hours, see analytics and the audit log |
| **Admins** | Check each organisation's registration details, approve or reject it, suspend organisations, handle reports, remove inappropriate events, see platform stats and search users |

**Features**
- Event discovery with keyword search, cause and date filters, sorting (soonest, newest, recommended) and pagination, all in the URL so any search is a shareable link
- Interactive map (OpenStreetMap) with event popups, and a click-to-pin location picker for organisers
- One-click registration with capacity limits, plus an add-to-calendar download for each event
- Role-based access (volunteer, organiser, admin) enforced on the server
- Organisations: directory and profiles, join policies, invite links, four organisation roles (member, moderator, admin, owner), ownership transfer and archive
- Announcements, an in-app notification bell, a member feed and optional email via Resend
- Members-only chat (polling every 4 s) with rate limits, mute, ban, delete and report
- Drives with goals and progress, attendance and volunteer hours (CSV export), organisation analytics
- Safety: organisation verification, reports queue, audit log, account deletion and data export
- Organisation registration: state, district, phone number, Darpan ID and sector, checked by an admin before the organisation goes public
- Donation safety notice wherever people may be asked for money
- Privacy rights under India's DPDP Act 2023: itemised notice in English and Hindi, separate consents you can withdraw, data download, account deletion, nominee and grievance form
- Warm Indian visual identity with Hindi accents, light and dark mode, responsive and accessible with a mobile menu
- Inline form feedback and two-step confirmation for destructive actions
- Native Android app, plus browser push notifications

**Status:** the website, the organisations platform and the Android app are on `main` and the website is live. The organisation screens have been opened in a web browser with demo data and used in the Android app on an emulator, but not every action has been tried by hand: see the [manual test checklist](docs/ORGANISATIONS_TESTING.md).

## Screenshots

Captured from a local build with made-up demo data.

<table>
<tr>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/01-landing.png" alt="Home page"><br><sub>Home page</sub></td>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/03-events-list.png" alt="Find events: search and filters"><br><sub>Find events: search and filters</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/06-event-detail.png" alt="Event page with drive progress"><br><sub>Event page with drive progress</sub></td>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/04-events-map.png" alt="Events on the map"><br><sub>Events on the map</sub></td>
</tr>
</table>

**Organisations**

<table>
<tr>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/25-organisations.png" alt="Directory"><br><sub>Directory</sub></td>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/26-organisation-profile.png" alt="Organisation profile"><br><sub>Organisation profile</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/28-chat.png" alt="Members-only chat"><br><sub>Members-only chat</sub></td>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/27-announcements.png" alt="Announcements"><br><sub>Announcements</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/31-drives.png" alt="Drives and goals"><br><sub>Drives and goals</sub></td>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/33-analytics.png" alt="Analytics"><br><sub>Analytics</sub></td>
</tr>
</table>

**Organisers and admins**

<table>
<tr>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/16-organiser-dashboard.png" alt="Organiser dashboard"><br><sub>Organiser dashboard</sub></td>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/29-members.png" alt="Member management"><br><sub>Member management</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/36-admin-organisations.png" alt="Admin: verify an organisation"><br><sub>Admin: verify an organisation</sub></td>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/37-admin-reports.png" alt="Admin: reports"><br><sub>Admin: reports</sub></td>
</tr>
</table>

**Dark mode and phones**

<table>
<tr>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/41-dark-landing.png" alt="Dark mode"><br><sub>Dark mode</sub></td>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/42-dark-events.png" alt="Dark mode: events"><br><sub>Dark mode: events</sub></td>
</tr>
</table>
<table>
<tr>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/11-mobile-events.png" alt="Events on a phone"><br><sub>Events on a phone</sub></td>
<td align="center" valign="top" width="50%"><img src="docs/screenshots/10-mobile-menu.png" alt="Mobile menu"><br><sub>Mobile menu</sub></td>
</tr>
</table>

Every screen is in section 14 of the [project report](docs/PROJECT_REPORT.md#14-screenshots-and-demo-evidence).

## Android app

Download the APK from the [latest release](https://github.com/Saransh-Jainbu/goodloop/releases/latest) (Android 8 or newer) and allow installs from your browser when asked. It is a native Kotlin and Jetpack Compose app that uses the same accounts, rules and data as the website. Notifications are checked about every 15 minutes. Build and release steps: [docs/ANDROID_APP.md](docs/ANDROID_APP.md).

<table>
<tr>
<td align="center" valign="top" width="25%"><img src="docs/screenshots/22-app-events.png" alt="Events"><br><sub>Events</sub></td>
<td align="center" valign="top" width="25%"><img src="docs/screenshots/45-app-event.png" alt="Event"><br><sub>Event</sub></td>
<td align="center" valign="top" width="25%"><img src="docs/screenshots/23-app-map.png" alt="Map"><br><sub>Map</sub></td>
<td align="center" valign="top" width="25%"><img src="docs/screenshots/47-app-organisation.png" alt="Organisation"><br><sub>Organisation</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="25%"><img src="docs/screenshots/49-app-chat.png" alt="Chat"><br><sub>Chat</sub></td>
<td align="center" valign="top" width="25%"><img src="docs/screenshots/50-app-my-seva.png" alt="My seva"><br><sub>My seva</sub></td>
<td align="center" valign="top" width="25%"><img src="docs/screenshots/24-app-org-signup.png" alt="Organisation sign-up"><br><sub>Organisation sign-up</sub></td>
<td align="center" valign="top" width="25%"><img src="docs/screenshots/53-app-dark.png" alt="Dark mode"><br><sub>Dark mode</sub></td>
</tr>
</table>

## Tech stack

Next.js 15 (App Router) · TypeScript · PostgreSQL on Neon · Prisma 6 · Auth.js v5 · Tailwind CSS and shadcn/ui · Leaflet and OpenStreetMap · zod · Vitest · deployed on Vercel. Android app: Kotlin, Jetpack Compose, OkHttp, WorkManager and osmdroid.

## Getting started

You need Node 22, [pnpm](https://pnpm.io) and a PostgreSQL database. Use **your own Neon branch**, never the shared production database.

```bash
git clone https://github.com/Saransh-Jainbu/goodloop.git
cd goodloop
pnpm install
cp .env.example .env        # fill in the values below
pnpm prisma migrate deploy  # applies all committed migrations
pnpm db:seed                # demo organiser, admin and sample events
pnpm dev                    # http://localhost:3000
```

| Variable | What it is |
|---|---|
| `DATABASE_URL` | Pooled Postgres connection string (the host contains `-pooler`), used by the app |
| `DIRECT_URL` | Direct connection string to the same database, used for migrations |
| `AUTH_SECRET` | Random secret for sessions: `openssl rand -base64 32` |
| `AUTH_URL` | The site's public URL, e.g. `http://localhost:3000`. Also used for sitemap and share links |
| `RESEND_API_KEY` | Optional. Enables real email notifications through Resend. Without it, emails are only logged, never sent |
| `EMAIL_FROM` | Optional. Sender, e.g. `GoodLoop <noreply@your-verified-domain>` (domain verified in Resend) |
| `GRIEVANCE_OFFICER_NAME`, `GRIEVANCE_OFFICER_EMAIL`, `GRIEVANCE_OFFICER_ADDRESS` | Shown on `/grievance` and `/privacy`; placeholders appear until set |
| `GUARDIAN_CONSENT_ENABLED` | Leave `false`: sign-up under 18 stays blocked |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Optional. Browser push notifications; hidden without both keys |
| `ANDROID_CERT_SHA256`, `ANDROID_APK_URL` | Optional. Links the Android app to the site and shows a download link in the footer |
| `SEED_ADMIN_PASSWORD`, `SEED_ORGANISER_PASSWORD` | Passwords for the seeded accounts. If empty, the seed generates random ones and prints them once |

There are no default passwords. To change any account's password, run `pnpm db:set-password <email>`: it asks in your terminal, so the password never appears in history or logs.

### Scripts

`pnpm dev` · `pnpm build` · `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm db:migrate` · `pnpm db:seed` · `pnpm db:set-password <email>` · `pnpm db:studio`

Optional: `pnpm tsx scripts/migrate-organisers-to-orgs.ts` is a dry run that would give each approved organiser a personal organisation; add `--apply` to do it (use a dev branch).

## Project structure

```
src/app/            pages and routes (events, orgs, invite, feed, notifications, organiser, admin, me, auth)
src/features/       feature code: discovery, events, registrations, map, admin, auth, organisations,
                    announcements, notifications, chat, reports, audit, privacy, drives, hours, analytics, feed,
                    mobile (the Android app's API)
src/components/     shared UI (design system, navbar, landing page)
src/lib/            auth, database, session and organisation permission helpers, audit writer
prisma/schema/      database models, one file per area, plus committed migrations
android/            native Android app
docs/               project report, design system, privacy, Android and organisations docs
```

## Contributing

- Work on a branch named `yourname/short-task` and open a pull request into `main`. CI (prisma validate, lint, typecheck, unit tests, build) must pass and one review is required.
- One owner per area: see [`.github/CODEOWNERS`](.github/CODEOWNERS) and [`CLAUDE.md`](CLAUDE.md) for ownership, contracts between areas and conventions.
- Keep PRs small, validate every Server Action input with zod, enforce permissions on the server, and never commit `.env*` or secrets.
- Migrations: only for your own `prisma/schema/*.prisma` file; never edit an existing migration.

## Deployment

`main` deploys to Vercel automatically and every pull request gets a preview. Set `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET` and `AUTH_URL` (and optionally `RESEND_API_KEY` and `EMAIL_FROM`) in the Vercel project settings; production runs `prisma migrate deploy` on each deploy. Never run `migrate dev` against production.

## Documentation

- [Project report](docs/PROJECT_REPORT.md): requirements, architecture, data design, testing and status
- [Organisations platform plan](docs/PLAN_ORGANISATIONS.md): roles, permissions, data model, phases, as-built decisions and known gaps
- [Organisations manual test checklist](docs/ORGANISATIONS_TESTING.md)
- [Android app](docs/ANDROID_APP.md): how it works, building, signing, releasing and what has been tested
- [Design system](docs/DESIGN_SYSTEM.md): palette, typography, components and Hindi microcopy
- [DPDP Act compliance map](docs/DPDP_COMPLIANCE.md) and [breach response runbook](docs/BREACH_RESPONSE.md)
- [Live UAT notes](docs/UAT_QA_NOTES.md)

## License

GoodLoop is open source under the [MIT License](LICENSE). Copyright (c) 2026 The GoodLoop contributors.

You are welcome to use, copy, modify and share this work, including commercially, as long as you **keep the copyright notice and the license text** in every copy or substantial portion. If you build on GoodLoop, please also credit it and link back to this repository: https://github.com/Saransh-Jainbu/goodloop.

Third-party packages keep their own licenses.
