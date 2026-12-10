# GoodLoop: Project Report (Mid-Evaluation Submission)

**Course:** CSET400C Capstone  
**Team:** Saransh (setup, auth, admin, registrations, maps, design system, deployment) · Aditya (events and organiser side) · Anousha (discovery and event pages) · Samaksh (Milestone 2 LaTeX report, presentation deck, live UAT & documentation)
  
**Live prototype:** https://goodloop-pi.vercel.app  
**Source code:** https://github.com/Saransh-Jainbu/goodloop (MIT licensed)  
**Last updated:** 10 December 2026

> **How to read this report.** GoodLoop is described as it will be at the final evaluation: the **MVP, which is built, deployed and tested**, plus the **organisations platform and a native Android app, both merged into `main`** (the organisation screens are not yet fully verified in a web browser; see section 8 and `docs/ORGANISATIONS_TESTING.md`). The mid-evaluation numbers in sections 7, 9 and 12 (codebase size, defect log, measurements) describe the MVP as measured on 19 November 2026 and have not been re-measured. The one item still marked Planned is the optional managed real-time chat transport.

## Report checklist

| Required parameter | Section |
|---|---|
| Finalized system requirements | 2 |
| System architecture and design | 3 |
| Use-case diagram and appropriate UML, DFD or flow diagrams | 4 |
| Database or data design | 5 |
| Module or component design | 6 |
| Technology implementation | 7 |
| Working MVP, prototype or equivalent proof of concept | 8 |
| Test cases and initial validation | 9 |
| User or stakeholder feedback | 10 |
| Updated risk analysis | 11 |
| Performance or accuracy results | 12 |
| Screenshots or demo evidence | 14 (and Appendix B for organisation wireframes) |
| Statement of work completed and work remaining | 13 |

---

## 1. Project overview

GoodLoop is a web platform, in the spirit of Luma but built for **social good**, where people discover and join local volunteering and welfare activities: blood-donation camps, food and clothes drives, clean-ups, teaching sessions and other community work.

**Problem.** Local welfare drives are advertised through scattered chat groups and posters. Volunteers cannot easily find them, organisers cannot tell how many people will show up, and the groups behind them have no shared place to recruit, announce and talk to their members.

**What GoodLoop becomes.** Two layers on one platform:

1. **Discovery and registration (built).** Volunteers browse, search, filter and map events, then register interest. Approved organisers publish and manage events and see who registered. Admins moderate.
2. **Organisations (built).** Welfare groups register an organisation, which gets a public profile once approved. People join it (openly, by request or by invite). Organisation admins post announcements, members chat in a members-only channel, and events and drives live under the organisation, with goals and volunteer hours. Platform admins verify organisations and moderate content.

**Status at this submission.** Layer 1 is complete, live and tested. Layer 2 is implemented per `docs/PLAN_ORGANISATIONS.md` (phases 0 to 5, 36 issues), merged and deployed. Since then the interface was redesigned with Hindi accents, privacy features for the DPDP Act 2023 were added, organisations now submit registration details, a native Android app was released, and an interface consistency pass added dark mode, inline form feedback and an About page. 560 unit tests pass across 29 files.

> **Scope note.** The cause list in the database is `ENVIRONMENT, EDUCATION, HEALTH, COMMUNITY, ANIMALS, OTHER`. Blood donation maps to HEALTH and food and clothes drives to COMMUNITY. Drive goals (for example "200 units of blood collected") are a separate per-event record (`Drive`, issue #93) rather than new categories.

---

## 2. Finalized system requirements

### 2.1 Stakeholders and roles

There are **two separate role systems**, so a person can be, for example, a platform Volunteer and also an Admin of one organisation and a Member of another.

| Role | Level | Status | Description |
|---|---|---|---|
| **Volunteer** (`USER`) | Platform | Built | Browses, filters and registers interest in events; manages registrations and profile |
| **Organiser** (`ORGANISER`) | Platform | Built | An individual approved by a platform admin; publishes and manages independent events and sees registrations |
| **Admin** (`ADMIN`) | Platform | Built | Approves organisers, removes events, sees platform stats and users. Also verifies and suspends organisations and handles reports |
| **Owner** | Organisation | Built | Creates the organisation; transfers ownership or archives it |
| **Admin** | Organisation | Built | Manages members, settings, join requests, announcements, events, drives and hours |
| **Moderator** | Organisation | Built | Moderates chat: delete messages, mute and ban from chat |
| **Member** | Organisation | Built | Joins, reads announcements, chats, registers for the organisation's events |

Organisation roles form a ladder (Member < Moderator < Admin < Owner; a proposed extra Organiser role was not built): each role includes everything below it, so one helper, `requireOrgRole(orgId, minRole)`, can enforce permissions everywhere.

### 2.2 Functional requirements

**MVP (all built and live)**

| ID | Requirement | Status |
|---|---|---|
| FR1 | Browse opportunities and view event details (with map, add-to-calendar, copy link) | Built |
| FR2 | Organisers create, update, publish, cancel, duplicate and delete listings | Built |
| FR3 | Search and filter by keyword, cause, date range and location; sort soonest, newest or recommended; paginate; all in the URL | Built |
| FR4 | Volunteers register interest and cancel; organisers review, export and manage registrations | Built |
| FR5 | Admin approves or rejects organisers, removes events, sees platform stats and searches users | Built |
| FR6 | Sign-up, login, role-based access, profile (name, password) | Built |
| MAP | Events on an OpenStreetMap map with popups; click-to-pin location picker | Built, verified in a real browser |
| O4 | Relevance ordering ("Recommended") from the user's past registrations | Built |
| SEO | Search-engine metadata, sitemap, robots.txt, share image | Built |

**Organisations platform (built; issue numbers in section 13)**

| ID | Requirement | Phase |
|---|---|---|
| FR7 | An organisation registers with its details (state, district, phone, Darpan ID, sector); it stays hidden until a platform admin verifies it | 1 |
| FR8 | Public organisation profile and a searchable directory (by cause and location) | 1 |
| FR9 | Membership: join an open organisation, request to join, or join by invite link; leave; remove and ban members | 1 |
| FR10 | Organisation roles and member management; transfer ownership; archive | 1 |
| FR11 | Events belong to an organisation; org admins and owners manage them; independent events keep working | 1 |
| FR12 | Announcements: post, edit, pin and delete; members see them on the organisation page and in a feed | 2 |
| FR13 | Notifications: in-app bell and list (announcements, join decisions, role changes, new events); email for announcements and join decisions when Resend is configured | 2, 5 |
| FR14 | Members-only chat per organisation with moderation (delete, mute, ban, report), rate limits and unread counts | 3 |
| FR15 | Platform admin verifies, rejects and suspends organisations; reports queue; audit log; privacy controls | 4 |
| FR16 | Welfare extras: drives with goals and progress, volunteer hours and attendance, organisation analytics | 5 |

**Added after the organisations platform**

| ID | Requirement | Status |
|---|---|---|
| FR17 | Privacy rights under the DPDP Act 2023: notice in English and Hindi, separate consents, export, deletion, nominee, grievance, age gate | Built (gaps listed in `docs/DPDP_COMPLIANCE.md`) |
| FR18 | Native Android app for volunteers, organisers, organisation admins and platform admins, with phone notifications | Built; notification delivery not yet verified |
| FR19 | Browser push notifications; donation safety notice | Built |

### 2.3 Non-functional requirements

| Area | Requirement | Status |
|---|---|---|
| Security | Passwords hashed (bcrypt); permissions enforced on the server for every action, not only in the UI; every input validated with zod; ownership checks on every write; no secrets in the repository | Met for the MVP; to be extended by the permission matrix tests |
| Privacy | Organisation admins see members' names and emails, so this is disclosed before joining; members can hide from public lists; account deletion anonymises chat messages | Built (#91): disclosure before joining, hide from member list, JSON export, account deletion |
| Usability and accessibility | Responsive, mobile first; labelled controls; skip link; reduced motion respected; WCAG AA colour contrast; automated audit with zero findings | Met and measured (section 9) |
| Performance | Page time to first byte well under 1 second; chat messages appear within about 5 seconds | Met for the MVP (section 12); chat target to be measured |
| Maintainability | One owner per area, small PRs, CI on every PR, code review | Met |
| Testability | Unit tests in CI; database-backed permission tests against a separate test branch | 560 unit tests including a table-driven permission matrix; database-backed permission tests still planned |
| Deployability | `main` deploys automatically; schema changes are committed migrations | Met |

### 2.4 Design decisions

| Decision | Status |
|---|---|
| An organisation is registered at sign-up with its details and is hidden until an admin verifies it | Changed on 10 December 2026; replaces the #62 decision that any signed-in user could create one |
| Join policy is set per organisation: Open, Request to join, or Invite only | Agreed (#62) |
| One members-only chat channel per organisation; polling transport first | Agreed (#62) |
| In-app notifications first, email later | Agreed (#62); email built (#95) |
| The platform `ORGANISER` role stays alongside organisations; existing events keep working | Agreed (#62) |
| All phases of the plan are in scope (there is ample time) | Agreed (#62) |
| An extra organisation-level "Organiser" role (event lead) between Moderator and Admin | **Not built**; the ladder is Member < Moderator < Admin < Owner and admins manage events |
| Org organisers publish under a verified organisation without needing separate platform-organiser approval | **Not built**; attaching an event to an organisation needs ADMIN or OWNER there, and the platform ORGANISER role still gates listings |
| Archive is a timestamp (`archivedAt`), not a status value | Built |
| Chat polls every 4 s; email through Resend over `fetch` (no SDK) | Built |
| Chapters (parent and child organisations) | Deferred to a later phase |

### 2.5 Out of scope
Payments, direct messages, recurring events, ratings, a machine-learning recommender, and an iOS app.

---

## 3. System architecture and design

GoodLoop is a single Next.js application with no separate backend. Server components read data, Server Actions perform writes, and everything talks to one PostgreSQL database. Dashed boxes are planned additions (only the optional email provider and managed real-time service remain planned).

```mermaid
flowchart LR
    B[Browser] -->|HTTPS| M
    subgraph VC[Vercel: Next.js 15 App Router]
        M[Middleware: first gate by role]
        SC[Server components: reads]
        SA[Server Actions: writes, zod validation, permission checks]
        AU[Auth.js v5: credentials + JWT]
        PH["Permission helpers: requireRole, requireOrgRole, requireOrgAction"]
        CH["Chat actions: list / send / delete, polled every 4 s"]
        NT["Notification fan-out on write"]
    end
    SC -->|Prisma 6| N[(Neon PostgreSQL)]
    SA -->|Prisma 6| N
    AU --> N
    PH --> N
    CH --> N
    NT --> N
    B -->|map tiles| OSM[OpenStreetMap]
    NT -->|fetch, if RESEND_API_KEY set| EM["Email provider (Resend)"]
    classDef planned stroke-dasharray: 5 5,stroke:#0f8a5f,fill:#ecfdf5,color:#064e3b;
```

### 3.1 Key design decisions

**Built**
- **Server-side authorization.** Middleware redirects early, but every Server Action re-checks the role and ownership, so a forged request cannot bypass the UI. This was tested by replaying forged requests (section 9).
- **JWT sessions** carry the user id and role, so role checks need no database round trip. The navbar reads the user's name from the database so profile edits show immediately.
- **Public discovery shows only published events;** drafts and cancelled events stay hidden. The organiser's email never reaches the page.
- **Filters live in URL search params,** so any search is a shareable link.
- **Maps load only in the browser** (Leaflet through `next/dynamic` with SSR off).
- **Pooled and direct database connections:** the app uses Neon's pooled string, migrations use the direct one.

**Built (Android app)**
- **No second backend.** `/api/mobile/v1/data` serves what each screen shows behind the same guards as the web pages, and `/api/mobile/v1/action/<name>` runs an allow-list of the website's own Server Actions, so validation and permissions are shared. Writes require an app header that cannot be sent cross-site.
- **No push service.** The app checks for unread notifications about every 15 minutes.

**Built (organisations)**
- **One permission layer.** `requireOrgRole(orgId, minRole)`, `requireOrgAction(orgId, action)` and their helpers (`src/lib/org-session.ts`, pure rules in `src/features/organisations/permissions.ts`) are the only place organisation roles are checked, mirroring `requireRole` for platform roles. Server actions never check roles inline, and every cell of the permission matrix (Appendix A) becomes a test.
- **Chat over polling, behind a small contract.** Vercel serverless functions cannot hold WebSocket connections. The chat uses short polling (every 4 seconds, only while the tab is visible) behind a transport-agnostic contract (`listMessages`, `sendMessage`, `deleteMessage`), so the transport can move to a managed real-time service (Pusher or Ably, **planned, optional**) later without changing the UI.
- **Notifications on write.** Announcements, join decisions and role changes create notification rows with one batched insert per fan-out. The navbar bell reads them; announcements and join decisions are also emailed when Resend is configured.
- **Verification gate.** New organisations are hidden until a platform admin verifies them, the same idea as approving organiser accounts today. This is the main spam control.
- **Backward compatibility.** `Event.organisationId` is nullable, so independent events keep working; all schema changes are additive.

---

## 4. Use-case, UML, DFD and flow diagrams

### 4.1 Use-case diagram (final system)

All use cases are built.

```mermaid
flowchart LR
    V([Volunteer])
    O([Platform Organiser])
    OM([Organisation member / admin])
    A([Platform Admin])
    subgraph GoodLoop
        UC1(Sign up / log in / edit profile)
        UC2(Browse, search, filter and map events)
        UC3(Register interest / cancel / my registrations)
        UC4(Create, publish, cancel, duplicate events)
        UC5(View, manage and export registrations)
        UC6(Approve or reject organisers)
        UC7(Remove events; view stats and users)
        UC8("Register an organisation")
        UC9("Browse organisations and join / request / use invite")
        UC10("Manage members, roles, requests, settings")
        UC11("Post announcements; see member feed")
        UC12("Chat with members; moderate chat")
        UC13("Receive notifications")
        UC14("Verify or suspend organisations; handle reports")
        UC15("Record hours and drive progress")
    end
    V --> UC1 & UC2 & UC3 & UC8 & UC9 & UC13
    O --> UC1 & UC4 & UC5
    OM --> UC9 & UC10 & UC11 & UC12 & UC13 & UC15
    A --> UC1 & UC6 & UC7 & UC14
    classDef planned stroke-dasharray: 5 5,stroke:#0f8a5f,fill:#ecfdf5,color:#064e3b;
```

### 4.2 Data-flow diagram, level 0 (context)

```mermaid
flowchart LR
    V([Volunteer]) -- requests --> S((GoodLoop))
    S -- events, status, messages --> V
    O([Organiser / Org admin]) -- events, announcements --> S
    S -- registrations, requests --> O
    A([Platform admin]) -- approvals, moderation --> S
    S -- queues, stats --> A
    S <--> D[(Neon PostgreSQL)]
    S -- map tiles --> T[OpenStreetMap]
```

### 4.3 Data-flow diagram, level 1

```mermaid
flowchart LR
    U([Users]) --> P1[1. Authenticate and manage profile]
    P1 <--> DB1[(User)]
    U --> P2[2. Discover events]
    P2 <--> DB2[(Event)]
    U --> P3[3. Register interest]
    P3 --> DB3[(Registration)]
    U --> P4[4. Manage events]
    P4 --> DB2
    U --> P5[5. Moderate: platform admin]
    P5 --> DB1
    P5 --> DB2
    DB3 --> P4
    U --> P6["6. Organisations and membership"]
    P6 <--> DB4[(Organisation, Member, Invite)]
    U --> P7["7. Announcements and notifications"]
    P7 <--> DB5[(Announcement, Notification)]
    U --> P8["8. Chat"]
    P8 <--> DB6[(Message, ChatRead)]
    P5 --> DB7[(Report, AuditLog)]
    DB4 --> P4
    classDef planned stroke-dasharray: 5 5,stroke:#0f8a5f,fill:#ecfdf5,color:#064e3b;
```

### 4.4 Sequence diagram: organiser approval (built)

```mermaid
sequenceDiagram
    actor O as Organiser
    actor A as Admin
    participant App as GoodLoop
    participant DB as Neon
    O->>App: Sign up as organiser
    App->>DB: create User(role=ORGANISER, status=PENDING)
    A->>App: Open /admin
    App->>DB: list organisers
    A->>App: Approve (Server Action)
    App->>App: requireRole(ADMIN)
    App->>DB: status = APPROVED
    O->>App: Create event (allowed only when APPROVED)
```

### 4.5 Sequence diagram: register interest (built)

```mermaid
sequenceDiagram
    actor V as Volunteer
    participant App as GoodLoop
    participant DB as Neon
    V->>App: Open event page
    App->>DB: published event? capacity? already registered?
    App-->>V: Register / Registered + Cancel / Full / Ended / Log in
    V->>App: Register interest (Server Action)
    App->>App: signed in? not own event? not ended? not full?
    App->>DB: create Registration (unique user + event)
    App-->>V: "You're registered" (spots taken updates)
```

### 4.6 Sequence diagram: create and verify an organisation, then join (built)

```mermaid
sequenceDiagram
    actor U as User
    actor PA as Platform admin
    actor M as Another user
    participant App as GoodLoop
    participant DB as Neon
    U->>App: Sign up as an organisation (zod-validated)
    App->>DB: Organisation(status=PENDING) + Member(role=OWNER)
    PA->>App: Verify (requireRole ADMIN)
    App->>DB: status = VERIFIED
    App->>DB: Notification to owner
    M->>App: Open /orgs/slug and press Join or Request
    App->>App: policy OPEN? REQUEST? INVITE_ONLY? banned?
    App->>DB: Member(ACTIVE) or Member(PENDING)
    U->>App: Approve request (requireOrgRole ADMIN)
    App->>DB: Member ACTIVE + Notification
```

### 4.7 Sequence diagram: announcement and chat (built)

```mermaid
sequenceDiagram
    actor AD as Org admin
    actor M1 as Member A
    actor M2 as Member B
    participant App as GoodLoop
    participant DB as Neon
    AD->>App: Post announcement (requireOrgRole ADMIN)
    App->>DB: Announcement + one batched insert of Notifications
    M1->>App: Open app
    App-->>M1: Bell shows 1 unread
    M1->>App: sendMessage (ACTIVE member, rate limit, 1-1000 chars)
    App->>DB: Message
    loop every 4 s while the tab is visible
        M2->>App: listMessages(after = last id)
        App->>DB: indexed query on (org, time)
        App-->>M2: new messages
    end
```

### 4.8 State diagrams

Event status, organisation lifecycle and membership lifecycle (all built):

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PUBLISHED: publish
    PUBLISHED --> DRAFT: unpublish
    PUBLISHED --> CANCELLED: cancel
    CANCELLED --> DRAFT: restore
```

```mermaid
stateDiagram-v2
    [*] --> PENDING: organisation created
    PENDING --> VERIFIED: platform admin verifies
    PENDING --> REJECTED: platform admin rejects
    VERIFIED --> SUSPENDED: platform admin suspends
    SUSPENDED --> VERIFIED: reinstated
    REJECTED --> VERIFIED: re-reviewed
    VERIFIED --> VERIFIED: owner archives (archivedAt set, status unchanged)
```

```mermaid
stateDiagram-v2
    [*] --> PENDING: request to join
    [*] --> ACTIVE: open join or invite
    PENDING --> ACTIVE: admin approves
    PENDING --> [*]: denied or cancelled
    ACTIVE --> BANNED: admin or moderator bans
    ACTIVE --> [*]: leaves or removed
    BANNED --> ACTIVE: unbanned
```

### 4.9 Flow diagram: user journeys (final)

```mermaid
flowchart TD
    L[Landing page] --> E[Browse /events]
    E --> F[Search, filter, sort]
    F --> D[Open event page]
    D --> R{Logged in?}
    R -- No --> S[Sign up / log in]
    S --> D
    R -- Yes --> G[Register interest]
    G --> M[My registrations]
    L --> OR["Browse organisations"]
    OR --> OP["Organisation profile"]
    OP --> J["Join / request / invite"]
    J --> OA["Announcements, events, chat"]
    OA --> D
    classDef planned stroke-dasharray: 5 5,stroke:#0f8a5f,fill:#ecfdf5,color:#064e3b;
```

---

## 5. Database and data design

PostgreSQL on **Neon**, accessed through **Prisma 6** with a multi-file schema (`prisma/schema/`), one file per area. Five migrations exist: `init`, `event` (live in production) and `organisations`, `impact`, `safety` (new; apply with `prisma migrate deploy`). The first diagram is the original MVP model; the second is the organisations model as built, matching `prisma/schema/*.prisma`.

**MVP model (live in production)**

```mermaid
erDiagram
    User ||--o{ Event : "creates (organiser)"
    User ||--o{ Registration : makes
    Event ||--o{ Registration : receives
    User ||--o{ Account : has
    User ||--o{ Session : has

    User {
        string id PK
        string email UK
        string passwordHash
        Role role "USER | ORGANISER | ADMIN"
        OrganiserStatus organiserStatus "NONE | PENDING | APPROVED | REJECTED"
        datetime createdAt
    }
    Event {
        string id PK
        string title
        string description
        Cause cause
        datetime startsAt
        datetime endsAt
        string address
        float lat
        float lng
        int capacity
        EventStatus status "DRAFT | PUBLISHED | CANCELLED"
        string organiserId FK
    }
    Registration {
        string id PK
        string userId FK
        string eventId FK
        datetime createdAt
    }
```

**Organisations model (built; all additive)**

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

**Integrity and design rules**
- `Registration` has a unique pair `(userId, eventId)`, so nobody registers twice; deleting a user or event cascades. Cancelling deletes the row.
- `OrganisationMember` is unique on `(organisationId, userId)`; the last Owner cannot be demoted or removed; banned and pending members never count as members; message deletion is a soft delete so moderation history is kept; read notifications are deleted after 60 days (when the owner opens `/notifications`); a person can report a given target only once.
- **Migrations** are committed folders applied with `prisma migrate deploy` on each production deploy. Two are live; the three organisation migrations are not yet applied to production. The `event` migration was rewritten to be safe on tables that already contain rows. The `safety` migration was written by hand and must be checked with `prisma migrate dev` on a dev Neon branch. All organisation changes are additive, so existing events and users are untouched.
- **Seed data:** one admin, one demo organiser and 8 demo events covering blood donation, food and clothes drives, a river clean-up, tutoring, animal care, tree planting and a senior health check-up. The seed is idempotent, never changes an existing account's password, and every demo description is marked "(Demo listing)".
- **Privacy by design (built):** the member list can be hidden; joining shows what organisation admins can see; account deletion removes memberships and registrations and anonymises messages; data export as JSON.

---

## 6. Module and component design

| Module | Path | Status | Responsibility |
|---|---|---|---|
| Auth and profile | `src/features/auth`, `src/lib/auth*.ts`, `src/app/me/profile` | Built | Sign-up and login, Auth.js config, JWT with role; edit name and change password |
| Session helpers | `src/lib/session.ts` | Built | `getCurrentUser()`, `requireRole()`, `requireApprovedOrganiser()` |
| Route protection | `src/middleware.ts` | Built | Redirects by role for `/admin`, `/organiser`; login required for `/me`, `/feed`, `/notifications` |
| Admin | `src/features/admin`, `src/app/admin` | Built | Stats, organiser approval, event removal, user search |
| Discovery | `src/features/discovery`, `src/app/events` | Built | Search, filters, sort, ranking, pagination, event page, calendar download |
| Events and organiser area | `src/features/events`, `src/app/organiser` | Built | Event CRUD, status, duplicate, dashboard, roster, CSV export (formula-injection safe) |
| Registrations | `src/features/registrations`, `src/app/me` | Built | Register and cancel, `RegisterButton`, `rankEvents`, My registrations (upcoming and past tabs) |
| Map | `src/features/map` | Built | Events map with popups; click-to-pin picker (Leaflet, browser only) |
| Design system and landing | `src/components`, `src/app/globals.css` | Built | Theme, navbar with mobile and user menus, logo, 404, error and loading pages, landing page |
| SEO | `src/app/robots.ts`, `sitemap.ts`, `opengraph-image.tsx`, `src/lib/site.ts` | Built | Metadata, sitemap, robots, share image, structured data |
| Organisation permissions | `src/features/organisations/permissions.ts`, `src/lib/org-session.ts` | Built | Role ladder, `can`, decision helpers, `requireOrgMember`, `requireOrgRole`, `requireOrgAction`, `requireOrgBySlug`, `requireEventOrgAdmin`; table-driven tests |
| Organisations | `src/features/organisations`, `src/app/orgs`, `src/app/invite` | Built | Create, profile, directory, join and requests, invites, member management, settings, transfer, archive |
| Announcements and feed | `src/features/announcements`, `src/features/feed` | Built | Post, pin, edit, delete; member feed |
| Notifications and email | `src/features/notifications` | Built | Fan-out helper, bell, notification list, Resend sender (logs only without `RESEND_API_KEY`) |
| Chat | `src/features/chat` | Built | Contract, actions, polling UI, moderation, rate limits, unread counts |
| Platform moderation | `src/features/admin`, `src/features/reports`, `src/features/audit`, `src/features/privacy` | Built | Verify, reject and suspend organisations, reports queue, audit log, account deletion and export |
| Welfare extras | `src/features/drives`, `src/features/hours`, `src/features/analytics` | Built | Drive goals, attendance and hours with CSV export, organisation analytics |
| Push notifications | `src/features/push` | Built | Browser Web Push subscriptions and sending |
| Mobile API | `src/features/mobile`, `src/app/api/mobile/v1` | Built | Data and action routes for the Android app |
| Android app | `android/` | Built | Kotlin and Jetpack Compose screens, session cookie, maps, 15-minute notification check |

**Route inventory**

| MVP routes | Organisation routes (built) |
|---|---|
| `/`, `/events`, `/events/[id]`, `/events/[id]/ics`, `/login`, `/signup`, `/me`, `/me/profile`, `/organiser`, `/organiser/new`, `/organiser/[id]/edit`, `/organiser/[id]/registrations`, `/admin`, `/robots.txt`, `/sitemap.xml`, `/opengraph-image` | `/orgs`, `/orgs/[slug]`, `/orgs/[slug]/{announcements,chat,drives,hours,analytics,audit}`, `/orgs/[slug]/hours/export`, `/orgs/[slug]/manage/{events,members,requests,settings}`, `/invite/[token]`, `/me/organisations`, `/me/privacy`, `/feed`, `/notifications`, `/privacy`, `/admin/reports`, `/admin/audit`, `/api/me/export` |

**Contracts.** Each area exports fixed signatures (for example `getEvents(filters)`, `rankEvents(events, user)`, `<RegisterButton eventId />`, and in future `requireOrgRole`, `requireOrgAction`) so modules plug together and owners can change internals without breaking others. The ownership table is in `CLAUDE.md` and `.github/CODEOWNERS`.

---

## 7. Technology implementation

| Layer | Technology | Why |
|---|---|---|
| Framework | Next.js 15 (App Router) and TypeScript | Server components and Server Actions give one codebase for UI and backend; strong typing |
| UI | Tailwind CSS 3, shadcn/ui, lucide icons, Inter and Plus Jakarta Sans, raw WebGL on the landing page | Fast, consistent, accessible components with no extra runtime |
| Database | PostgreSQL on Neon, Prisma 6 | Relational integrity for registrations and memberships; serverless Postgres with branching |
| Auth | Auth.js v5, credentials provider, JWT sessions, bcrypt | Simple, no external identity dependency |
| Validation | zod on every Server Action | One schema for runtime validation and types |
| Maps | Leaflet, react-leaflet, OpenStreetMap | Free, no API key |
| Testing | Vitest (unit), scripted end-to-end checks, Playwright (screenshots) | See section 9 |
| Mobile | Kotlin, Jetpack Compose, OkHttp, WorkManager, osmdroid; built and signed in GitHub Actions | Native Android client of the same server |
| Hosting | Vercel, automatic deploys from `main`, a preview per PR | Zero-ops deployment |
| CI | GitHub Actions: prisma validate, lint, typecheck, unit tests, build | Blocks a merge on failure |
| Email | Resend over `fetch` (no SDK), optional via `RESEND_API_KEY` and `EMAIL_FROM` | Isolated behind a small sender contract; logs only when unset |
| Planned | A managed real-time service (Pusher or Ably) only if polling proves too slow | Optional and isolated behind the chat contract |

**Engineering process.** Branch per task, pull requests into `main` only with squash merge, branch protection (a review, code-owner review and the required CI check), CODEOWNERS per area, a pull request template with a checklist, written code reviews of teammates' PRs, GitHub issues, milestones and a project board. The repository is public under the MIT License. Part of the code was written with AI assistance (documented in `CLAUDE.md`); every change goes through the same review, tests and CI as hand-written code.

**Codebase size:** at 19 November 2026 (MVP): 98 source files, about 5,100 lines of TypeScript and TSX in `src`, 2 migrations, 18 unit tests. On 10 December 2026: 8 migrations, 560 unit tests in 29 files and about 2,600 lines of Kotlin in the Android app.

---

## 8. Working MVP and prototype

The prototype is **live** at https://goodloop-pi.vercel.app, connected to the production Neon database, and redeploys on every merge to `main`. Screenshots of each screen below are in section 14.

| Area | What works today |
|---|---|
| Landing page | Animated hero, features, how it works, trust section, call to action (screenshots 1, 2) |
| Accounts | Sign-up as volunteer or organiser; login with role redirects; organisers start pending; profile with name and password change (7, 8, 14, 15) |
| Discovery | Keyword search, cause, date and location filters, sort (soonest, newest, recommended), pagination; real map with popups; event page with spots left, add-to-calendar and copy link (3 to 6, 20) |
| Registration | Register and cancel from the event page, capacity and ended-event rules, My registrations with upcoming and past tabs (12, 13) |
| Organiser area | Dashboard with stats, create and edit with a map pin, publish, unpublish, cancel, duplicate, delete with confirmation, volunteer roster with CSV export, pending and rejected screens (16, 17, 21, 18) |
| Admin | Platform stats, approve or reject organisers, remove events, user search (19) |
| Platform | Light and dark mode, About page, responsive layout with mobile menu, accessible navigation, 404, error and loading pages, SEO metadata, sitemap and a share image (9 to 11) |
| Data | 8 seeded demo events, two migrations applied, rotated demo-account passwords |

**Organisations platform (merged and deployed).** Organisations with directory, profiles, join policies and invite links; member, request and settings management; announcements, feed and notifications; members-only chat with moderation; verification, reports and audit log; privacy export and deletion; drives, hours and analytics. Full route list and decisions: `docs/PLAN_ORGANISATIONS.md` section 12.

**Android app (released).** Releases are published on GitHub (2.0.1 or newer; 2.0.0 cannot register organisations). See section 9.7 and `docs/ANDROID_APP.md`.

**Known gaps:** no volunteer certificate (hours export is CSV); not every organisation action has been tried by hand in a web browser; on a phone the organiser dashboard scrolls slightly sideways; the new privacy wording for organisation registration needs legal and translator review; past events are still listed in discovery; no database-backed permission tests; chat polling load not measured. A manual test checklist is in `docs/ORGANISATIONS_TESTING.md`.

---

## 9. Test cases and initial validation

### 9.1 Automated checks (run on every pull request)
`prisma validate`, ESLint, TypeScript typecheck, **560 unit tests** in 29 files (Vitest) and `next build`. All must pass before a merge, and a pull request also gets a Vercel preview build. The first 18 tests covered ranking, the CSV formula-injection guard and discovery queries; the ranking code was deliberately broken twice, and each break made exactly the matching test fail, so those tests do not pass vacuously.

### 9.2 Scripted end-to-end and validation results

These ran on 19 November 2026 (the MVP) against the real Neon database and the live site, with throwaway accounts and events that were deleted afterwards. The scripts are throwaway and are not committed; converting them into repository tests is the first task of the next phase (#63).

| Suite | Result | What it covered |
|---|---|---|
| Core flows (live site) | 54 of 55 | Public pages, filters, anonymous redirects, seeded logins, wrong password, sign-up and its rejections, role access, pending organiser blocked, admin approval, organiser create, edit and delete, replayed requests from another organiser denied, status kept on edit, admin removing an event |
| Registration and maps | 25 of 25 | Register, double registration, My registrations, roster visible only to the event's organiser, another user cannot cancel, organiser cannot register for own event, full and ended events, drafts hidden |
| Discovery from the database | 7 of 7 plus leak checks | Only published events; every filter; empty state; draft and cancelled pages leak nothing |
| Admin stats and profile | 20 of 20 | Stat cards match database counts; user search; profile and password rules; new password works and the old one does not |
| Recommended sort | 14 of 14 | Registered event goes last, same-cause event moves from position 7 to 1, signed-out and no-history users get soonest order, filters and paging unaffected |
| Navbar and design, tabs, registration smoke | 25 checks | Navbar for each role, mobile menu control, skip link, 404, tab behaviour, register and cancel after the redesign |
| Search-engine readiness | 23 of 23 | Title, description, Open Graph and Twitter tags, canonical link, structured data, robots rules, sitemap contents, share image is a 1200 by 630 PNG |
| Password rotation (live) | 5 of 5 | New passwords log in, old defaults are rejected |
| Accessibility audit (live, 11 pages) | **0 findings** (17 at the first run) | Language, title, one h1, heading order, landmarks, duplicate ids, ARIA references, form labels, button and link names |
| Browser screenshots (Chromium) | 21 captured | Every screen in section 14 rendered in a real browser, including maps with tiles and popups |

About 170 scripted checks passed in total. **One known minor failure:** an unknown event id shows the "not found" page but returns HTTP 200 instead of 404 (the page streams before the not-found is raised).

**Colour contrast (WCAG AA needs 4.5 to 1):** body text 16.8, muted text 5.4, white on primary 5.0, primary text 4.8, white on destructive 4.9. All pass.

### 9.3 Security validation
The strongest evidence is the authorization bug found in code review of PR #58 and its fix:
- **Reproduced on `main`:** an organiser sent a forged request that deleted another organiser's registration.
- **After the fix (PR #111):** the same forged request is blocked, the other registration survives, and a legitimate removal of one's own volunteer still works.
- A related spreadsheet formula-injection hole in the CSV export (a volunteer could register with the name `=HYPERLINK(...)`) was fixed and covered by tests.
- A repository-wide scan found no secrets or credentials in tracked files or history; default passwords were removed from the repo and rotated in production.

### 9.4 Defects found and fixed

| Finding | Found by | Status |
|---|---|---|
| Empty `AUTH_SECRET` and a malformed `AUTH_URL` broke authentication in production | Validation | Fixed |
| Editing a draft or cancelled event silently republished it | Review of PR #33 | Fixed |
| Migration added required columns without defaults (unsafe on non-empty tables) | Review of PR #33 and Copilot | Fixed |
| Teammates' commits were blocked from deploying on the free plan | Merge of PR #33 | Fixed (repository made public) |
| `declineRegistration` deleted by id without checking the event | Review of PR #58 | Fixed and verified (#111) |
| CSV export open to formula injection | Review of PR #58 | Fixed (#111) |
| Default passwords in the public README and live | Review | Removed and rotated (#103) |
| Navbar ARIA reference, duplicate logo ids, heading levels | Accessibility audit | Fixed (#106, #110, #111) |

### 9.5 Organisations testing: status and plan

**Status:** 560 unit tests in 29 files pass (permission matrix, join and invite rules, status transitions, chat limits, audit entries, notification logic and email sender, privacy rules, drives, hours, analytics, feed). The organisation pages render in a web browser (section 14), but database-backed tests and the full action-by-action walkthrough are not done; use `docs/ORGANISATIONS_TESTING.md`.

**Plan:**
- **Permission matrix tests:** a table-driven test for every role by action cell in Appendix A (15 actions across 7 subjects), run against a dedicated Neon test branch that tests refuse to run against production (#63, #65).
- **Server Action tests:** allowed role, denied roles, logged-out users, banned and pending members, duplicate actions and the last-owner rule.
- **Chat:** non-members cannot list or send, deleted messages never leak their body, rate limit rejects floods, pagination is stable.
- **Load check:** measure the polling endpoint with a realistic number of concurrent members before declaring phase 3 done.
- **Manual end-to-end run** recorded in each phase's pull request, and the accessibility audit re-run on every new page.

### 9.6 Not yet tested
Behaviour on real phones and other browsers, concurrent registrations at the capacity limit (capacity is checked just before inserting, so two simultaneous registrations could exceed it by one), time-zone handling of event times, and keyboard and screen-reader behaviour (only the static audit was done).

### 9.7 Android app
Checked by hand on an Android emulator with the signed release build: sign-up, login, events, registration, map, groups, announcements, chat, event creation, management, privacy and admin screens. This found and led to fixes for a dialog that stayed open after a denied permission and a map pin that ignored taps. Not verified: background notification delivery and physical phones. The first wrapper release (1.0.0) closed on opening because it had never been run on a device.

![22. Android events](screenshots/22-app-events.png)
![23. Android map](screenshots/23-app-map.png)
![24. Android organisation sign-up](screenshots/24-app-org-signup.png)

More app screens are in section 14.

---

## 10. User and stakeholder feedback

**Not collected yet.** The product has not been put in front of real volunteers or organisers, and this report does not claim any feedback. Planned before the final evaluation:
- a walkthrough with 5 to 8 volunteers (students and local NGO contacts) on a task script: find an event, filter it, register, find an organisation and join it;
- interviews with 1 or 2 organisers of blood-donation or food drives about how they run sign-ups and announcements today, and whether organisation profiles, announcements and chat match their needs;
- a short feedback form (ease of use, missing features), summarised in the final report.

Feedback will also be used to confirm which organisation features matter most.

---

## 11. Updated risk analysis

| Risk | Likelihood | Impact | Mitigation and current status |
|---|---|---|---|
| Permission bugs in the new organisation actions (the largest technical risk) | Medium | High | One set of helpers, table-driven matrix tests, replayed-request tests, review focused on ownership checks. A real bug of this kind was already found and fixed in the MVP |
| Chat abuse and spam | Medium | High | Organisation verification, members-only chat, rate limits, moderation tools, reports, audit log (phases 3 and 4) |
| Privacy of member data | Medium | High | Disclosure before joining, option to hide from lists, account deletion, data export (#91) |
| Polling load on the database and free-tier limits | Medium | Medium | Poll only while the tab is visible, indexed queries, small pages; load check before sign-off; managed real-time service as a fallback |
| Scope growth (about 36 new tasks) | Medium | Medium | Independent, demoable phases; team sign-off recorded on #62; phases 1 and 2 are the must-have core |
| Rebalanced team workload | Low | Medium | Initial coding areas were reassigned and built by Saransh; Samaksh owns Milestone 2 reporting, presentation deliverables, and manual UAT/QA |
| Role-hierarchy decision (org-level Organiser, relationship to platform organisers) | Low | Low | Resolved: the extra role was not built; the platform ORGANISER role stays alongside organisations |
| Local development and tests ran against the production database | Medium | High | **Open.** A separate Neon dev and test branch is being set up; tests will refuse to run against production |
| A database password was pasted into chat during setup | Medium | High | **Open.** Rotate the credential; never commit `.env*` (the history was scanned and is clean) |
| Misconfigured environment variables break production | Medium | High | Occurred twice and was fixed. `.env.example` documents them; the live site is re-checked after each change |
| Code written with AI assistance may contain subtle defects | Medium | Medium | Same review, tests and CI as hand-written code; reviews have already caught real defects |
| Licensing and ownership (the MIT license needs every contributor's agreement; the university may have IP rules) | Low | Medium | Confirm with all contributors and check the course policy before relying on it |
| Fake or abusive listings | Medium | High | Admin approval of organisers; organisation verification; admin removal; reports queue |
| Free-tier limits (Neon, Vercel) | Low | Medium | Usage is low; monitor |

---

## 12. Performance and accuracy results

Measured with `curl` against the live site on 19 November 2026 from one location, three samples each. These are indicative, not a load test.

| Page | Status | Time to first byte | Total time (average) | Size |
|---|---|---|---|---|
| `/` (landing) | 200 | 0.39 to 0.44 s | 0.47 s | 106 KB |
| `/events` | 200 | 0.31 to 0.40 s | 0.47 s | 93 KB |
| `/events?sort=recommended` | 200 | 0.31 to 0.39 s | 0.43 s | 94 KB |
| `/events/<id>` | 200 | 0.34 to 0.57 s | 0.48 s | 46 KB |
| `/login` | 200 | 0.31 to 0.40 s | 0.36 s | 22 KB |
| `/sitemap.xml` | 200 | 0.39 to 0.40 s | 0.40 s | 1 KB |

- **Targets:** time to first byte under 1 second (met on every page).
- **Bundle sizes** from the production build: 103 KB of JavaScript shared by all pages, and between 103 and 122 KB first-load JavaScript per route.
- **Rendering:** the landing shader runs at half resolution, pauses off-screen and shows a static frame for visitors who prefer reduced motion.
- **Ranking accuracy:** there is no machine-learning component. The "Recommended" sort is a deterministic score (how soon, how often the user registered for that cause, distance when known) with 10 unit tests and a 14-check end-to-end run; no user study has been done.
- **Chat (built), estimate not yet measured:** with polling every 4 seconds, 200 members chatting at once is about 50 requests per second against an indexed query on `(organisation, time)`. This has not been load-checked yet, and a managed real-time service is the fallback.
- **Not yet measured:** database query latency under load, Lighthouse scores and real-device performance.

---

## 13. Statement of work

### 13.1 Completed
- **Foundation:** repository, CI with unit tests, pull request template, CODEOWNERS, branch protection, MIT license, public repository, project board and milestones.
- **Platform:** Next.js app, role-based middleware, design system with navbar and mobile menu, logo and favicon, accessible 404, error and loading pages, SEO (metadata, sitemap, robots, share image).
- **Data:** Neon database, two migrations, idempotent seed with demo events.
- **Accounts:** sign-up, login, roles, organiser approval, profile and password change; no default passwords.
- **Discovery (FR1, FR3, O4):** search, filters, sort including Recommended, pagination, event page, calendar download, real database queries.
- **Registration (FR4):** register and cancel, capacity and ended rules, My registrations with tabs.
- **Organiser area (FR2, FR4):** event CRUD, status, duplicate, dashboard, roster with safe CSV export.
- **Maps:** events map with popups and click-to-pin picker.
- **Admin (FR5):** organisers, event removal, stats, user search.
- **Quality:** about 170 scripted checks, 18 unit tests, a security bug reproduced and fixed, an accessibility audit down to zero findings, written reviews of teammates' PRs.
- **Planning:** the organisations plan (roles, permission matrix, data model, phases) and 36 sized issues with acceptance criteria, grouped in six milestones and linked under epic #61.
- **Production deployment** on Vercel with automatic deploys, verified end to end.

### 13.2 Team contributions (pull requests merged into `main`)

| Member | Merged PRs | Main contributions |
|---|---|---|
| Saransh | 22 | Setup and deployment, auth and profile, admin, registrations, maps, design system, landing page, seed, tests, SEO, security and accessibility fixes, plan and report, organisations platform, DPDP compliance, Android app |
| Aditya | 4 | Event model, organiser dashboard and forms, event status and duplication, roster and CSV export, security and accessibility fixes interface consistency, accessibility and form feedback pass (#33, #58, #111, #124) |
| Anousha | 5 | Discovery UI, search, sort, pagination, event page redesign, calendar download, Recommended sort, organisation registration details and donation notice (#31, #102, #110, #121) |
| Samaksh | 2 | Milestone 2 LaTeX report compilation, evaluation presentation deck, SDG/rubric alignment, and live deployment UAT|
 

### 13.3 Remaining for the final evaluation

**Status (10 December 2026):** all phases 0 to 5 (#62 to #97), the redesign, the DPDP work and the Android app are merged into `main`. What remains is the action-by-action web browser walkthrough (`docs/ORGANISATIONS_TESTING.md`) and the known gaps in section 8. The table and phase plan below are the original plan, kept for reference.

**MVP follow-ups**

| Item | Issue | Owner |
|---|---|---|
| Keyboard and screen-reader accessibility checks | #45 | Saransh |
| Per-event page titles, share cards and structured data | #112 | Anousha |
| Create a separate Neon dev and test branch; rotate the database credential | new | Saransh |
| Database-backed automated tests (permissions, actions) | #63 | Saransh |
| User feedback sessions (section 10) and Lighthouse and load measurements (section 12) | new | Team |
| Real-browser checks of phone layouts | new | Team |
| Unknown event ids should return HTTP 404 | new | Anousha |

**Organisations platform (original plan).** Defined in `docs/PLAN_ORGANISATIONS.md` and tracked as epic #61. Each phase can be demonstrated on its own. Sizes are S about a day, M a few days, L a week or more.

| Phase | Deliverable | Issues | Size |
|---|---|---|---|
| 0 | Team sign-off on scope; automated test setup | #62, #63 | 1 S, 1 M |
| 1 | Organisations and membership: schema, permission helpers, create, profile, directory, join and requests, invites, member management, settings, org-owned events, migration of existing data, My organisations | #64 to #76 | 3 S, 9 M, 1 L |
| 2 | Announcements, member feed, notifications (bell and list) | #77 to #81 | 5 M |
| 3 | Members-only chat: contract, actions, polling UI, moderation, rate limits, unread counts | #82 to #87 | 2 S, 2 M, 2 L |
| 4 | Verify and suspend organisations, reports queue, audit log, privacy, accessibility pass | #88 to #92 | 2 S, 3 M |
| 5 | Welfare extras: drives with goals, volunteer hours, email, analytics, final documentation | #93 to #97 | 1 S, 2 M, 2 L |

Total: 36 issues (9 S, 22 M, 5 L). Suggested owners: Saransh for the schema, permissions, chat, notifications and moderation; Anousha for the organisation pages and feed; Aditya for member management, settings, org-owned events, announcements UI, drives, hours and analytics. Phases 1 and 2 are the must-have core, and chat follows once those are stable.

**Definition of done for each phase:** all its issues closed with acceptance criteria met, permission tests passing in CI, a manual end-to-end run recorded in the pull request, the accessibility audit re-run, and the report and diagrams updated (#97).

---

## 14. Screenshots and demo evidence

Captured on 10 December 2026 with headless Chromium (website) and an Android emulator (app) from a local build of the code with made-up demo data, so no real person's details appear.

**Public pages**

![1. Landing page](screenshots/01-landing.png)
*1. Landing page: hero.*

![2. Landing page causes](screenshots/02-landing-features.png)
*2. Landing page: live counts and causes.*

![3. Events list](screenshots/03-events-list.png)
*3. `/events`: search, filters, sort and the donation notice.*

![4. Events map](screenshots/04-events-map.png)
*4. `/events`: every event on an OpenStreetMap map.*

![5. Filtered events](screenshots/05-events-filtered.png)
*5. Filters in the URL (`?cause=ENVIRONMENT`), a shareable link.*

![6. Event page](screenshots/06-event-detail.png)
*6. Event page with drive progress and the join panel.*

![20. Map popup](screenshots/20-map-popup.png)
*20. Map popup with cause, linked title, date and address.*

![7. Sign-up](screenshots/07-signup.png)
*7. Sign-up as a volunteer.*

![43. Organisation sign-up](screenshots/43-organisation-signup.png)
*43. Sign-up as an organisation, with registration details and the privacy notice.*

![8. Login](screenshots/08-login.png)
*8. Login page.*

![9. Not found](screenshots/09-not-found.png)
*9. Custom 404 page.*

![38. About](screenshots/38-about.png)
*38. About page.*

![39. Privacy policy](screenshots/39-privacy.png)
*39. Privacy policy, in English and Hindi.*

**Mobile web**

![10. Mobile menu](screenshots/10-mobile-menu.png)
*10. Mobile navigation menu with the dark mode switch.*

![11. Mobile events](screenshots/11-mobile-events.png)
*11. Events on a phone-sized screen.*

**Dark mode**

![41. Dark landing](screenshots/41-dark-landing.png)
*41. Landing page in dark mode.*

![42. Dark events](screenshots/42-dark-events.png)
*42. Events in dark mode.*

**Volunteer**

![12. Registered](screenshots/12-event-registered.png)
*12. Event page for a signed-in, registered volunteer.*

![13. My registrations](screenshots/13-my-registrations.png)
*13. My registrations with upcoming and past tabs.*

![14. Profile](screenshots/14-profile.png)
*14. Profile: edit name and change password.*

![15. User menu](screenshots/15-user-menu.png)
*15. User menu.*

![40. Privacy settings](screenshots/40-privacy-settings.png)
*40. Privacy settings: consents and member list visibility.*

**Organisations**

![25. Organisation directory](screenshots/25-organisations.png)
*25. Organisation directory.*

![26. Organisation profile](screenshots/26-organisation-profile.png)
*26. Organisation profile.*

![27. Announcements](screenshots/27-announcements.png)
*27. Announcements, with a pinned post.*

![28. Chat](screenshots/28-chat.png)
*28. Members-only chat, including a message removed by moderation.*

![35. Feed](screenshots/35-feed.png)
*35. Feed from the organisations a member belongs to.*

![34. Notifications](screenshots/34-notifications.png)
*34. Notifications.*

![29. Members](screenshots/29-members.png)
*29. Member management: roles, ban and remove.*

![30. Invite links](screenshots/30-invite-links.png)
*30. Invite links.*

![31. Drives](screenshots/31-drives.png)
*31. Drives and goals.*

![32. Volunteer hours](screenshots/32-volunteer-hours.png)
*32. Attendance and volunteer hours.*

![33. Analytics](screenshots/33-analytics.png)
*33. Organisation analytics.*

![44. Audit log](screenshots/44-audit-log.png)
*44. Organisation audit log.*

**Organiser**

![16. Organiser dashboard](screenshots/16-organiser-dashboard.png)
*16. Organiser dashboard with stats and event cards.*

![17. Create event](screenshots/17-create-event.png)
*17. Create event form.*

![21. Location picker](screenshots/21-location-picker.png)
*21. Click-to-pin location picker, with a keyboard option for coordinates.*

![18. Roster](screenshots/18-event-roster.png)
*18. Volunteer roster with CSV export and remove controls.*

**Platform admin**

![19. Admin console](screenshots/19-admin-panel.png)
*19. Admin console: platform stats and tabs.*

![36. Organisation verification](screenshots/36-admin-organisations.png)
*36. Registration details beside the verify and reject controls.*

![37. Reports](screenshots/37-admin-reports.png)
*37. Reports queue.*

**Android app**

<table>
<tr>
<td align="center" valign="top" width="25%"><img src="screenshots/22-app-events.png" alt="22. Events"><br><sub>22. Events</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/23-app-map.png" alt="23. Map"><br><sub>23. Map</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/45-app-event.png" alt="45. Event"><br><sub>45. Event</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/46-app-organisations.png" alt="46. Organisations"><br><sub>46. Organisations</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="25%"><img src="screenshots/47-app-organisation.png" alt="47. Organisation"><br><sub>47. Organisation</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/48-app-announcements.png" alt="48. Announcements"><br><sub>48. Announcements</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/49-app-chat.png" alt="49. Chat"><br><sub>49. Chat</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/50-app-my-seva.png" alt="50. My seva"><br><sub>50. My seva</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="25%"><img src="screenshots/51-app-notifications.png" alt="51. Notifications"><br><sub>51. Notifications</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/52-app-admin.png" alt="52. Platform admin"><br><sub>52. Platform admin</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/24-app-org-signup.png" alt="24. Organisation sign-up"><br><sub>24. Organisation sign-up</sub></td>
<td align="center" valign="top" width="25%"><img src="screenshots/53-app-dark.png" alt="53. Dark mode"><br><sub>53. Dark mode</sub></td>
</tr>
</table>

**Other evidence**
- Live site: https://goodloop-pi.vercel.app
- Source, pull request history, reviews and CI runs: https://github.com/Saransh-Jainbu/goodloop
- Issue tracker, milestones and the organisations epic: https://github.com/Saransh-Jainbu/goodloop/issues/61
- Plan and design for the next phase: `docs/PLAN_ORGANISATIONS.md`

**Still to add by the submitter (these need a login that only the team has):** a green CI run on a pull request, the Vercel deployment "Ready" page, the Neon console tables, and the project board.

**Suggested demo script (5 minutes):** landing page, then sign up as a volunteer and register for an event, see it in My registrations, log in as the organiser to publish an event and view its roster, log in as admin to approve an organiser and view stats, and finish by showing the organisations plan and the issue board.

---

## Appendix A: Permission matrix (organisations, as built)

The specification for the permission tests (`src/features/organisations/permissions.ts`, `permissions.test.ts`). The proposed "Org Organiser" role was not built, so its column is removed; admins and owners manage events.

| Action | Visitor | Member | Moderator | Org Admin | Owner | Platform admin |
|---|---|---|---|---|---|---|
| View a public, verified organisation | yes | yes | yes | yes | yes | yes |
| Join (policy Open) or request (policy Request) | log in first | n/a | n/a | n/a | n/a | n/a |
| Read announcements | public orgs only | yes | yes | yes | yes | yes |
| Read and send chat | no | yes | yes | yes | yes | read only, for moderation |
| Report content | no | yes | yes | yes | yes | yes |
| Delete any chat message, mute, ban from chat | no | no | yes | yes | yes | yes |
| Create and manage the organisation's events and see registrations | no | no | no | yes | yes | no |
| Post, edit, pin announcements | no | no | no | yes | yes | no |
| Approve join requests, manage invites | no | no | no | yes | yes | no |
| Change member roles (up to Moderator) | no | no | no | yes | yes | no |
| Create Org Admins | no | no | no | no | yes | no |
| Edit organisation settings | no | no | no | yes | yes | no |
| Transfer ownership, archive the organisation | no | no | no | no | yes | no |
| Verify, reject, suspend an organisation | no | no | no | no | no | yes |

Rules: the last Owner cannot be demoted, removed or banned; nobody changes their own role; banned and pending people never count as members; a moderator cannot act on an admin or owner.

## Appendix B: Organisation screens (wireframes)

These are low-fidelity design sketches, not screenshots; real screenshots of the built pages are still to be captured.

**Organisation profile (`/orgs/[slug]`)**
```
+--------------------------------------------------------------+
| [logo]  City Blood Bank Volunteers        VERIFIED   [ Join ]|
| Health  Delhi   |  128 members  |  6 upcoming events         |
+--------------------------------------------------------------+
| About | Events | Announcements | Chat (members only)         |
|--------------------------------------------------------------|
| PINNED  Monthly blood camp moved to Saturday ...             |
| Upcoming: Blood Donation Camp - Sat 9:00 - 40 spots left     |
+--------------------------------------------------------------+
```

**Chat (`/orgs/[slug]/chat`)**
```
+--------------------------------------------------------------+
| City Blood Bank Volunteers - Chat              unread: 0     |
|--------------------------------------------------------------|
|  Today                                                       |
|  Priya   Anyone bringing water bottles?            10:02     |
|  Rahul   I can, bringing 20.                       10:04     |
|  [new messages v]                                            |
|--------------------------------------------------------------|
| [ Type a message ...                         ]  [ Send ]     |
+--------------------------------------------------------------+
   (Moderators see: delete, mute, ban on each message)
```

**Manage members (`/orgs/[slug]/manage/members`)**
```
+--------------------------------------------------------------+
| Members (128)   [ search ]          Requests (3)  Invites    |
|--------------------------------------------------------------|
| Name        Role           Joined       Actions              |
| Asha        Owner          Jan 2026     (owner)              |
| Rahul       Moderator      Feb 2026     [Role v] [Remove]    |
| Priya       Member         Mar 2026     [Role v] [Ban]       |
+--------------------------------------------------------------+
```
