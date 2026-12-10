# GoodLoop Organisations Platform: Plan

Status: **implemented and merged into `main`** (phases 0 to 5; see section 12 for decisions made while building and for the known gaps). Tracking issue: #61. Scope was confirmed in #62. Manual test checklist: [ORGANISATIONS_TESTING.md](ORGANISATIONS_TESTING.md).

## 1. Vision

GoodLoop grows from "browse volunteering events" into a platform for social-welfare communities, in the spirit of Luma but for good causes: blood-donation camps, food and clothes drives, clean-ups, teaching, and more.

- **Organisations** (an NGO, a college club, a blood bank) have a public profile and a team.
- **People join** organisations, openly, by request, or by invite.
- **Organisation admins** announce news to their members.
- **Members chat** in a members-only channel.
- **Events and drives** live under an organisation, so members see them first and admins manage them as a team.
- Volunteers can still browse and register for events without joining anything.

> **Scope note.** `CLAUDE.md` says the MVP is small on purpose. This roughly doubles the app, so agree it as a team first (#62). There is plenty of time before the final evaluation, so all phases are in scope; if that changes, ship phases 1 and 2 first and treat chat as the stretch.

## 2. Working assumptions (confirmed in #62)

| Question | Assumption |
|---|---|
| Who can create an organisation? | Someone signing up as an Organisation, with registration details; it stays hidden until a platform admin verifies it (see section 12) |
| How do people join? | Per organisation: Open, Request to join, or Invite only |
| Chat scope | One members-only channel per organisation. No direct messages or event chats yet |
| Notifications | In-app first; email in phase 5 (built: announcements and join decisions, via Resend when configured) |
| Chat transport | Polling every 4 s while the tab is visible (no new infrastructure); swappable later (built) |
| Existing organisers and events | Keep working; events may belong to an organisation or stay independent |
| Time available | **Plenty of time before the final evaluation, so all phases are in scope.** Phase order still stands, so each phase is demoable as we go |

## 3. Roles and permissions

Two separate role systems:

- **Platform role** (existing): Volunteer (`USER`), Organiser (`ORGANISER`), Admin (`ADMIN`).
- **Organisation role** (new): Owner, Admin, Moderator, Member.

| Action | Visitor | Member | Moderator | Org admin | Owner | Platform admin |
|---|---|---|---|---|---|---|
| View a public, verified org profile | yes | yes | yes | yes | yes | yes |
| Join (policy Open) or request (policy Request) | log in first | n/a | n/a | n/a | n/a | n/a |
| Read announcements | public orgs only | yes | yes | yes | yes | yes |
| Read and send chat | no | yes | yes | yes | yes | read only, for moderation |
| Report content | no | yes | yes | yes | yes | yes |
| Delete any chat message, mute, ban from chat | no | no | yes | yes | yes | yes |
| Post, edit, pin announcements | no | no | no | yes | yes | no |
| Create and manage the org's events | no | no | no | yes | yes | no |
| Approve join requests, manage invites | no | no | no | yes | yes | no |
| Change member roles (up to Moderator) | no | no | no | yes | yes | no |
| Create Org admins | no | no | no | no | yes | no |
| Edit org settings | no | no | no | yes | yes | no |
| Transfer ownership, archive org | no | no | no | no | yes | no |
| Verify, reject, suspend an org | no | no | no | no | no | yes |

Rules: the last Owner can't be demoted, removed or banned; nobody changes their own role; banned and pending people never count as members; a moderator can't act on an admin or owner.

This table is the specification for the permission tests in #65.

## 4. Data model (new, additive)

Source of truth: `prisma/schema/organisation.prisma` (organisations, members, invites, announcements, chat, notifications, reports, audit) and `prisma/schema/impact.prisma` (drives and attendance). The `Event.organisationId` column and the `User.bannedAt` column are added to existing tables. Names below match the schema.

```mermaid
erDiagram
    User ||--o{ OrganisationMember : "belongs to"
    User ||--o{ Organisation : "created (Restrict)"
    Organisation ||--o{ OrganisationMember : has
    Organisation ||--o{ Invite : issues
    Organisation ||--o{ Announcement : posts
    Organisation ||--o{ Message : "chat"
    Organisation ||--o{ ChatRead : "unread marker"
    Organisation ||--o{ Event : "owns (optional)"
    Organisation ||--o{ Notification : "context"
    Organisation ||--o{ Report : "context"
    Organisation ||--o{ AuditLog : records
    User ||--o{ Invite : creates
    User ||--o{ Announcement : authors
    User ||--o{ Message : writes
    User ||--o{ ChatRead : reads
    User ||--o{ Notification : receives
    User ||--o{ Report : files
    User ||--o{ AuditLog : "acts (SetNull)"
    User ||--o{ Event : "organises"
    User ||--o{ Registration : makes
    Event ||--o{ Registration : receives
    Event ||--o| Drive : "goal (one per event)"
    Registration ||--o| Attendance : "hours"
    User ||--o{ Attendance : "records (SetNull)"

    User {
        string id PK
        Role role "USER | ORGANISER | ADMIN"
        OrganiserStatus organiserStatus
        datetime bannedAt "new"
    }
    Organisation {
        string id PK
        string slug UK
        string name
        string description
        string website
        string logoUrl
        string address
        float lat
        float lng
        Cause[] causes
        JoinPolicy joinPolicy "OPEN | REQUEST | INVITE_ONLY"
        Visibility visibility "PUBLIC | PRIVATE"
        OrgStatus status "PENDING | VERIFIED | REJECTED | SUSPENDED"
        datetime archivedAt "archive is a timestamp, not a status"
        string statusReason
        string createdById FK
    }
    OrganisationMember {
        string organisationId FK
        string userId FK
        OrgRole role "OWNER | ADMIN | MODERATOR | MEMBER"
        MemberStatus status "ACTIVE | PENDING | BANNED"
        datetime chatMutedUntil
        boolean chatBanned
        boolean hiddenFromList
        datetime joinedAt
    }
    Invite {
        string id PK
        string organisationId FK
        string token UK
        OrgRole role
        string email
        int maxUses
        int uses
        datetime expiresAt
        datetime revokedAt
        string createdById FK
    }
    Announcement {
        string id PK
        string organisationId FK
        string authorId FK
        string title
        string body
        boolean pinned
    }
    Message {
        string id PK
        string organisationId FK
        string authorId FK
        string body
        datetime deletedAt "soft delete"
        string deletedById
    }
    ChatRead {
        string organisationId FK
        string userId FK
        datetime lastReadAt
    }
    Notification {
        string id PK
        string userId FK
        string organisationId FK
        NotifType type
        string title
        string body
        string href
        datetime readAt
    }
    Report {
        string id PK
        string organisationId FK
        string reporterId FK
        ReportTarget targetType "MESSAGE | ANNOUNCEMENT | ORGANISATION | USER"
        string targetId
        string reason
        string details
        ReportStatus status "OPEN | RESOLVED | DISMISSED"
        string resolvedById
        string resolution
    }
    AuditLog {
        string id PK
        string organisationId FK
        string actorId FK
        string action
        string targetType
        string targetId
        json meta
    }
    Event {
        string id PK
        string organisationId FK "new, nullable, SetNull"
    }
    Drive {
        string id PK
        string eventId FK,UK
        DriveKind kind "BLOOD | FOOD | CLOTHES | OTHER"
        string goalLabel
        int goalAmount
        int collectedAmount
    }
    Attendance {
        string id PK
        string registrationId FK,UK
        boolean attended
        int minutes
        string recordedById FK
    }
```

Integrity rules in the schema: `OrganisationMember` is unique on `(organisationId, userId)`; `Report` is unique on `(reporterId, targetType, targetId)` so one person reports a target once; `Message` is a soft delete; `Drive` is one per event; `Attendance` is one per registration; hours are stored as whole minutes. All changes are additive, and existing events and users keep working.

**Migrations** (all in `prisma/schema/migrations/`, apply with `prisma migrate deploy`): `20261209000000_organisations`, `20261209010000_impact`, `20261210000000_safety` (adds `User.bannedAt`, `Organisation.statusReason`, `OrganisationMember.hiddenFromList`, `Report.details`, `Report.resolution` and the unique report index). The safety migration was written by hand; see section 12 (known gaps).

## 5. Key technical decisions

**Permissions go through one set of helpers.** Pure logic lives in `src/features/organisations/permissions.ts` (`hasMinRole`, `can(action, subject, ctx)`, `canViewer`, `subjectsFor`, and the decision helpers `canChangeMemberRole`, `canRemoveMember`, `canLeave`, `canModerateMember`, `canTransferOwnership`); the database-backed helpers in `src/lib/org-session.ts` are `getOrgMembership`, `countActiveOwners`, `requireOrgMember`, `requireOrgRole(orgId, minRole)`, `requireOrgAction(orgId, action)`, `requireOrgBySlug(slug, minRole)` and `requireEventOrgAdmin(eventId)`. They are the only place org roles are checked, mirroring `requireRole` for platform roles. Server actions never check roles inline. `requireOrgAction` is used where the matrix has a platform-admin cell (chat read and moderation, reports). Every cell of the matrix above is a test (`permissions.test.ts`).

**Chat transport (decided and built: polling).** Vercel serverless functions can't hold WebSocket connections. Options:

| Option | Cost | Verdict |
|---|---|---|
| Polling every 3 to 5 s while the tab is visible | none | **Start here.** Works today, fine at capstone scale |
| Managed pub/sub (Pusher, Ably) | free tier, new dependency and secret | Upgrade path if polling feels slow |
| Neon Realtime | unknown, not verified for our setup | Investigate later |

The chat API is a small transport-agnostic contract (#82) so the UI doesn't change when the transport does.

**Notifications.** Created on write (announcement, join decision, role change and others) with a batched fan-out insert, and read in the navbar bell and at `/notifications`. Types: `ANNOUNCEMENT`, `JOIN_REQUEST`, `JOIN_APPROVED`, `JOIN_REJECTED`, `ROLE_CHANGED`, `INVITE`, `ORG_VERIFIED`, `ORG_REJECTED`, `ORG_SUSPENDED`, `EVENT_CREATED`, `MESSAGE_REMOVED`. Read notifications older than 60 days are deleted when the owner opens `/notifications`.

**Organisation verification.** New organisations are hidden until a platform admin verifies them, the same idea as approving organiser accounts today. This is the main spam control.

**Existing data.** `Event.organisationId` is nullable. Independent events keep working; the migration decision is in #76. Decision for #76 (built): events stay independent (`organisationId` null) unless someone runs `scripts/migrate-organisers-to-orgs.ts --apply`, an opt-in idempotent script that creates a personal organisation per approved organiser and attaches their events. The platform `ORGANISER` role keeps gating who may create listings; organisation roles only apply inside an organisation.

## 6. Phases and issues

Each phase can be demoed on its own. Order: 0, 1, 2, 3, 4, 5. Within a phase, follow the "Depends on" line in each issue.

### Orgs 0: Decisions and test setup

| Issue | Task | Owner | Size |
|---|---|---|---|
| #62 | Decision: confirm the organisations scope and update team docs | Saransh | S |
| #63 | Set up automated tests for server logic and permissions | Saransh | M |

### Orgs 1: Organisations and membership

| Issue | Task | Owner | Size |
|---|---|---|---|
| #64 | Data model: organisations and memberships | Saransh | M |
| #65 | Organisation permission helpers (requireOrgRole) with tests | Saransh | M |
| #66 | Create an organisation | Anousha | M |
| #67 | Organisation profile page /orgs/[slug] | Anousha | M |
| #68 | Organisation directory /orgs with search and filters | Anousha | M |
| #69 | Join, leave and request to join | Saransh | M |
| #70 | Org admin: manage members and roles | Aditya | M |
| #71 | Org admin: join requests inbox | Aditya | S |
| #72 | Invite links for organisations | Saransh | M |
| #73 | Org settings: profile, join policy, ownership transfer, archive | Aditya | M |
| #74 | Events belong to organisations | Aditya | L |
| #75 | My organisations page and navigation | Saransh | S |
| #76 | Migrate existing organisers and events to the new model | Saransh | S |

### Orgs 2: Announcements and notifications

| Issue | Task | Owner | Size |
|---|---|---|---|
| #77 | Announcements: data model and actions | Saransh | M |
| #78 | Announcements UI: composer and organisation tab | Aditya | M |
| #79 | Member feed: announcements and events from my organisations | Anousha | M |
| #80 | Notifications: data model and creation helpers | Saransh | M |
| #81 | Notification bell and notifications page | Saransh | M |

### Orgs 3: Chat

| Issue | Task | Owner | Size |
|---|---|---|---|
| #82 | Chat: data model and transport-agnostic API contract | Saransh | M |
| #83 | Chat: send, list and delete messages | Saransh | L |
| #84 | Chat UI: message list, composer and polling | Saransh | L |
| #85 | Chat moderation: mute, ban, delete and report | Saransh | M |
| #86 | Chat safety: rate limiting and limits | Saransh | S |
| #87 | Chat unread counts | Saransh | S |

### Orgs 4: Admin and safety

| Issue | Task | Owner | Size |
|---|---|---|---|
| #88 | Platform admin: verify, reject and suspend organisations | Saransh | M |
| #89 | Reports and moderation queue | Saransh | M |
| #90 | Audit log for admin and moderator actions | Saransh | S |
| #91 | Privacy and consent: member visibility, disclosure, data deletion | Saransh | M |
| #92 | Responsive and accessibility pass for organisation pages | Saransh | S |

### Orgs 5: Welfare extras

| Issue | Task | Owner | Size |
|---|---|---|---|
| #93 | Drives with goals and progress (blood, food, clothes) | Aditya | L |
| #94 | Volunteer hours: attendance and totals | Aditya | L |
| #95 | Email notifications for announcements and approvals | Saransh | M |
| #96 | Organisation analytics dashboard | Aditya | M |
| #97 | Update documentation, report and diagrams for organisations | Saransh | S |

## 7. Testing strategy

There are no automated tests today (#63 fixes that first). Rules for this epic:

- Every Server Action has tests for the allowed role, the denied roles, and logged-out users.
- Table-driven tests for the permission matrix.
- Tests run against a dedicated Neon branch, never production.
- Manual end-to-end checks before each phase is declared done.

## 8. Risks

| Risk | Mitigation |
|---|---|
| Time runs short later | Phases are independent; ship 1 and 2 first, treat chat as a stretch |
| Chat abuse and spam | Verification, membership-only chat, rate limits, moderation, reports (phases 3 and 4) |
| Permission bugs | Central helpers, matrix tests, and review focused on ownership checks |
| Privacy of member data | Disclosure at join, hide-from-list option, data deletion (#91) |
| Polling load on the database | Poll only while the tab is visible, index on (org, time), small pages |
| Teammate availability (Samaksh is out) | Owners reassigned in the issues; sizes are visible so work can be rebalanced |

## 9. Definition of done (per phase)

- All issues in the phase closed with acceptance criteria met.
- Permission tests pass in CI.
- Manual end-to-end run recorded in the PR.
- Docs and diagrams updated (#97).

## 10. Open questions

1. ~~When is the final evaluation?~~ Answered: there is plenty of time, so all phases are in scope.
2. ~~Confirm the assumptions in section 2.~~ Answered in #62 (see the design decisions in the project report).
3. ~~Should "Organisation" replace the platform `ORGANISER` role?~~ Answered: it lives alongside it. The extra organisation-level "Organiser" role that was proposed in #62 was **not built**; the ladder is Member < Moderator < Admin < Owner.

## 11. Chat contract (#82)

Decision: polling now (every 4 s while the tab is visible, exponential back-off on errors); Pusher, Ably or Neon Realtime later. The UI (`src/features/chat/ChatView.tsx`) only uses the types in `src/features/chat/contract.ts` (`ChatApi`: `listMessages({ orgId, after | before, limit })`, `sendMessage(orgId, body)`, `deleteMessage(id)`); swapping transport means changing the polling effect, not the screens. Messages are oldest first, cursor = message id ordered by (createdAt, id), deleted bodies never leave the server, authors expose name and initials only.

## 12. As built: decisions, routes, audit actions, environment

<table>
<tr>
<td align="center" valign="top" width="50%"><img src="screenshots/26-organisation-profile.png" alt="Profile"><br><sub>Profile</sub></td>
<td align="center" valign="top" width="50%"><img src="screenshots/27-announcements.png" alt="Announcements"><br><sub>Announcements</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="50%"><img src="screenshots/31-drives.png" alt="Drives"><br><sub>Drives</sub></td>
<td align="center" valign="top" width="50%"><img src="screenshots/33-analytics.png" alt="Analytics"><br><sub>Analytics</sub></td>
</tr>
</table>

### Decisions made during implementation

- **Four organisation roles, not five.** The proposed org-level "Organiser" role was dropped. Admins and owners manage the organisation's events. Attaching an event to an organisation requires being an ACTIVE ADMIN or OWNER of a non-archived organisation (`canAttachEventToOrg`); the platform `ORGANISER` role still gates who may create listings.
- **Archive is `Organisation.archivedAt`, not a status value.** Statuses are `PENDING`, `VERIFIED`, `REJECTED`, `SUSPENDED`. Allowed transitions (`status.ts`): PENDING to VERIFIED or REJECTED; VERIFIED to SUSPENDED; SUSPENDED to VERIFIED (reinstate); REJECTED to VERIFIED (re-review). Rejecting and suspending require a reason, stored in `statusReason`.
- **Only VERIFIED organisations are listed and writable** (`orgAccess`): directory, profile, joining, announcements, events and settings are blocked otherwise.
- **Chat:** polling every 4 s (`POLL_MS` in `ChatView.tsx`); messages 1 to 1000 characters; rate limit 10 messages per 10 s per user; mute presets 5 min, 1 h, 1 day, 7 days; page size default 50, max 100. Chat mute and ban are fields on the membership (`chatMutedUntil`, `chatBanned`), separate from the org-level `BANNED` status.
- **Platform admin in chat:** read and moderate only, never send (matrix cell "read only, for moderation").
- **Reports:** one report per reporter and target (unique index); a platform admin acts from `/admin/reports`: remove the content, suspend the organisation, ban the user, or dismiss, with a resolution note; every outcome is audited.
- **Platform user ban:** `User.bannedAt`, set by the `BAN_USER` report outcome and audited as `user.ban`. Account deletion is self-service at `/me/privacy` and audited as `user.delete`; data export is JSON at `/api/me/export`. Members can set `hiddenFromList`, and a disclosure of what admins can see is shown before joining.
- **Drives (#93)** are a separate one-per-event record, not new `Cause` values. **Hours (#94)** are whole minutes on `Attendance`, recorded by org admins only after the event has started, with a CSV export. **Analytics (#96)** and the org audit page are ADMIN+.
- **Existing organisers:** nothing is migrated automatically; `scripts/migrate-organisers-to-orgs.ts` is a dry run unless `--apply` is passed.
- **Email (#95):** no SDK. `src/features/notifications/email.ts` calls Resend over `fetch` when `RESEND_API_KEY` is set (sender `EMAIL_FROM`, default `GoodLoop <onboarding@resend.dev>`), otherwise it only logs a masked address. Only `ANNOUNCEMENT`, `JOIN_APPROVED` and `JOIN_REJECTED` are emailed, capped at 500 recipients per fan-out, 5 at a time; sending never throws.

- **Registration details** (#121): organisations give state, district, phone, Darpan ID and sector, at sign-up as "Organisation". That is the only way: the `/orgs/new` page and its action were removed, so existing accounts cannot create one. One admin decision on a new organisation also approves or rejects its creator's pending organiser account.
- **Android app** (#120): the same actions and guards are exposed under `/api/mobile/v1`; see [ANDROID_APP.md](ANDROID_APP.md).

### Routes

| Area | Routes |
|---|---|
| Organisations | `/orgs`, `/orgs/[slug]`, `/orgs/[slug]/announcements`, `/orgs/[slug]/chat`, `/orgs/[slug]/drives`, `/orgs/[slug]/hours`, `/orgs/[slug]/hours/export` (CSV), `/orgs/[slug]/analytics`, `/orgs/[slug]/audit` |
| Org admin | `/orgs/[slug]/manage` (layout), `/orgs/[slug]/manage/members`, `/manage/requests`, `/manage/settings`, `/manage/events` |
| Invites and people | `/invite/[token]`, `/me/organisations`, `/me/privacy`, `/feed`, `/notifications`, `/privacy`, `/api/me/export` |
| Platform admin | `/admin` (now includes organisation verification), `/admin/reports`, `/admin/audit` |

Middleware (`src/middleware.ts`) requires login for `/me`, `/feed` and `/notifications`; role checks for everything else happen on the server.

### Audit actions (`src/features/audit/entry.ts`)

`org.verify`, `org.reject`, `org.suspend`, `org.reinstate`, `org.archive`, `org.settings_update`, `org.transfer`, `member.role_change`, `member.remove`, `member.ban`, `member.unban`, `member.chat_mute`, `member.chat_unmute`, `member.chat_ban`, `member.chat_unban`, `message.delete`, `announcement.delete`, `report.resolve`, `report.dismiss`, `user.ban`, `user.delete`, `invite.revoke`, `request.approve`, `request.deny`. Secret-looking metadata keys are dropped and long strings truncated.

### Environment variables added

| Variable | Purpose |
|---|---|
| `RESEND_API_KEY` | Optional. Enables real email through Resend; without it emails are only logged |
| `EMAIL_FROM` | Sender address, e.g. `GoodLoop <noreply@your-verified-domain>` (the domain must be verified in Resend) |

### Deploying: new migrations

Run `pnpm prisma migrate deploy` (production does this on deploy) to apply every committed migration (`organisations`, `impact`, `safety`, `dpdp`, `push` and `org_registration` after `init` and `event`). Never run `migrate dev` against production.

### Known gaps

- **Email opt-out:** users can withdraw the email consent at `/me/privacy`; there is no unsubscribe link inside the emails.
- **Volunteer certificate:** not built; hours have a CSV export only.
- **Not fully verified in a web browser:** the rules are covered by unit tests and several screens have been opened in the Android app on an emulator, but the website walkthrough in [ORGANISATIONS_TESTING.md](ORGANISATIONS_TESTING.md) is still to be done.
- **Hand-written safety migration:** `20261210000000_safety` was written by hand, not generated. Before relying on it, run `prisma migrate dev` against a dev Neon branch and confirm it reports no drift.
- **Database-backed permission tests** against a separate Neon test branch are not in place; tests cover the pure rules.
- **Chat load** with polling has not been measured.
