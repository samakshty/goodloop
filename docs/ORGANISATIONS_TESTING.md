# Organisations: manual test checklist

Automated tests cover the pure rules (`pnpm test`: permission matrix, join and invite rules, chat limits, status transitions, audit entries, notifications, drives, hours, analytics, feed). This checklist covers what they cannot: the screens, run in a real browser. The boxes below have not been walked through in a web browser, although the pages themselves load there with demo data. Several of the same flows (creating announcements and chat, management screens, admin verification list) have been opened in the Android app on an emulator.

## What the screens look like

<table>
<tr>
<td align="center" valign="top" width="50%"><img src="screenshots/36-admin-organisations.png" alt="Verification"><br><sub>Verification</sub></td>
<td align="center" valign="top" width="50%"><img src="screenshots/29-members.png" alt="Members"><br><sub>Members</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="50%"><img src="screenshots/30-invite-links.png" alt="Invite links"><br><sub>Invite links</sub></td>
<td align="center" valign="top" width="50%"><img src="screenshots/28-chat.png" alt="Chat"><br><sub>Chat</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="50%"><img src="screenshots/32-volunteer-hours.png" alt="Hours"><br><sub>Hours</sub></td>
<td align="center" valign="top" width="50%"><img src="screenshots/37-admin-reports.png" alt="Reports"><br><sub>Reports</sub></td>
</tr>
</table>

## Setup

1. Use your own Neon dev branch, never production. `pnpm install`, copy `.env.example` to `.env`.
2. `pnpm prisma migrate deploy` (applies all committed migrations), then `pnpm db:seed`.
3. Optional email: set `RESEND_API_KEY` and `EMAIL_FROM`. Without them, emails are only logged in the server console.
4. Prepare accounts: platform admin (seeded), a user "Owner", and two or three other users (A, B, C) in separate browser profiles.

## Checklist

**Organisations and verification**
- [ ] Owner registers an organisation (sign-up as Organisation; there is no other way, and `/orgs/new` no longer exists); state, district, phone, Darpan ID and sector are required and validated; it does not appear in `/orgs` while PENDING.
- [ ] Platform admin sees the registration details in `/admin` and verifies it; the creator's organiser account is approved by the same decision; Owner gets a notification; it now appears in the directory (search and filters work).
- [ ] Reject and suspend require a reason; the owner sees it; a suspended org cannot post, join or create events.

**Membership**
- [ ] OPEN policy: A joins instantly. REQUEST: B requests, Owner approves or denies in `/orgs/[slug]/manage/requests`, B is notified. INVITE_ONLY: no join button without a link.
- [ ] Invite link at `/invite/[token]`: works; fails when revoked, expired or used up.
- [ ] Disclosure of what admins can see appears before joining; "hide me from the member list" hides A from the public list.
- [ ] Members page: change roles (Admin cannot create Admins; Moderator cannot act on Admin or Owner); remove and ban; last Owner cannot leave or be demoted; transfer ownership; archive and reinstate.
- [ ] `/me/organisations` lists memberships and pending requests.

**Announcements, feed, notifications**
- [ ] Admin posts, edits, pins and deletes an announcement; members get a notification and see it on `/orgs/[slug]` and in `/feed`; a non-member cannot see a PRIVATE org's announcements.
- [ ] Bell shows the unread count, `/notifications` marks read; links open the right page.
- [ ] With Resend configured, announcement and join-decision emails arrive; a failure does not break posting.

**Chat**
- [ ] Non-members cannot open `/orgs/[slug]/chat`; members see new messages within about 4 s in a second browser; polling pauses in a hidden tab.
- [ ] 1000-character limit; sending 11 messages in 10 s is rate limited.
- [ ] Moderator deletes a message (body gone for others), mutes (5 min, 1 h, 1 day, 7 days) and chat-bans a member; muted and banned members cannot send.
- [ ] Member reports a message; platform admin sees it in `/admin/reports`; unread counts reset when chat is opened.

**Events, drives, hours, analytics**
- [ ] Organiser or admin attaches an event to the organisation; the event shows the organisation badge; a non-admin cannot.
- [ ] Add a drive goal to an event; update collected amount; progress shows on the event and `/orgs/[slug]/drives`.
- [ ] After the event starts, admin records attendance and hours at `/orgs/[slug]/hours`; the volunteer's total updates; CSV export opens in a spreadsheet without formula injection.
- [ ] `/orgs/[slug]/analytics` shows members growth and attendance for a date range; only ADMIN+ can open it.

**Safety and privacy**
- [ ] Admin resolves a report (remove content, suspend org, ban user, dismiss); each outcome appears in `/admin/audit` and in `/orgs/[slug]/audit`.
- [ ] `/me/privacy`: JSON export downloads; deleting an account removes memberships and anonymises messages.

**Permissions spot checks (forged requests)**
- [ ] Replay a manage action as a plain member and as a logged-out user; both are refused on the server.

**Responsive and accessibility**
- [ ] All new pages on a phone width; keyboard-only navigation of the bell, chat composer and member controls.

## Known gaps

- No unsubscribe link inside emails (the email consent can be withdrawn at `/me/privacy`).
- No volunteer certificate (hours export is CSV only).
- The actions above are not verified by hand in a web browser.
- `prisma/schema/migrations/20261210000000_safety` was written by hand. Run `prisma migrate dev` against a dev Neon branch and confirm there is no drift before trusting it.
- No database-backed permission tests; chat polling load not measured.
