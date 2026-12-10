# DPDP Act 2023 compliance map

**This is an engineering implementation and checklist, not legal advice.** It reflects our understanding of the Digital Personal Data Protection Act, 2023 and the DPDP Rules 2025. Rule numbers and timelines should be confirmed by a lawyer before launch. GoodLoop is a **Data Fiduciary**; Vercel, Neon and Resend are **Data Processors**. We do not assume we are a Significant Data Fiduciary.

## Where users see it

<table>
<tr>
<td align="center" valign="top" width="33%"><img src="screenshots/43-organisation-signup.png" alt="Notice and consents at sign-up"><br><sub>Notice and consents at sign-up</sub></td>
<td align="center" valign="top" width="33%"><img src="screenshots/39-privacy.png" alt="Privacy policy"><br><sub>Privacy policy</sub></td>
<td align="center" valign="top" width="33%"><img src="screenshots/40-privacy-settings.png" alt="Privacy settings"><br><sub>Privacy settings</sub></td>
</tr>
</table>

## 1. Data inventory (audit of what we store)
| Data | Where | Purpose | Notes |
|---|---|---|---|
| Name, email, password hash | `User` | Account, login | Email is unique and needed. Password is bcrypt. |
| Role, organiser status, bannedAt | `User` | Access control, moderation | |
| `ageConfirmedAt`, `dateOfBirth` | `User` | s.9 age gate | DOB **kept only for minors** under the guardian flow; adults' DOB is discarded after the check. |
| `lastActiveAt` | `User` | Inactive-account retention | Set at login. |
| Organisation contact phone, Darpan ID, state, district, sector | `Organisation` | Verifying an organisation before approval | The phone number may be a person's. Shown to platform admins. |
| Push subscription (browser endpoint and keys) | `PushSubscription` | Browser notifications the user turned on | Deleted with the account. |
| On the phone: session cookie, cached name and email | Android app storage | Staying signed in | Cleared at logout; app backup is disabled. The app sends nothing to a push service. |
| Registrations | `Registration` | Organiser sees who is coming | |
| Memberships, hidden flag | `OrganisationMember` | Org membership | `hiddenFromList` defaults to hidden unless the member opted in. |
| Chat messages | `Message` | Org chat | Anonymised on account deletion. |
| Notifications, reports | `Notification`, `Report` | Service, moderation | |
| Audit entries | `AuditLog` | Security and moderation | `meta` holds org names and ids, no emails; secret-like keys are stripped. |
| Consent history | `ConsentRecord` | Proof of consent (s.6(10) burden of proof) | Purpose, notice version, timestamps. **No IP or device data.** |
| Grievances | `Grievance` | s.13 | Name and email of complainant. |
| Nominee | `Nominee` | s.14 | Name, email, relationship. |
| Account provider tokens | `Account`, `Session` | Auth.js adapter tables | Unused with credentials login; empty in practice. |

Not collected from volunteers: phone numbers or government IDs. Also not collected: precise device or IP data, advertising identifiers. Event latitude/longitude and addresses belong to events and organisations, not to people. The pre-existing `Invite.email` is optional and visible only to organisation admins.
Visibility of contact data: other users never see emails. Organisation admins see name and email of members (disclosed at join, consent recorded as `ORG_JOIN_SHARING`). Event organisers see name and email of registrants (disclosed beside the Register button, recorded as `EVENT_REGISTRATION_SHARING`). Platform admins see users for moderation.

## 2. Section-by-section checklist
| Section | Requirement | Status | Where |
|---|---|---|---|
| s.4 | Lawful purpose and consent | Done | Consent for each purpose, see s.6 |
| s.5 | Notice: itemised, plain language, English plus Hindi | Done (Hindi needs a proper translator review) | `src/features/privacy/notice.ts`, signup form, `/privacy`, `RegisterButton`, `JoinDisclosure`, chat page |
| s.5 | Notice states how to withdraw, exercise rights, complain to the Board | Done | `/privacy`, `/grievance` |
| s.6 | Free, specific, informed, unconditional, unambiguous consent; unticked checkbox | Done | `SignupForm` (nothing pre-ticked) |
| s.6 | Required vs optional consent separated; optional never a condition | Done | `REQUIRED_PURPOSES`, `OPTIONAL_PURPOSES`; email and member visibility optional |
| s.6(4) | Withdrawal as easy as giving | Done | `/me/privacy` one-click `setConsent`; email stops at once (`usersWithConsent` filter in notifications) |
| s.6(10) | Record of consent | Done | `ConsentRecord` (`prisma/schema/consent.prisma`), versioned; `needsReconsent` on notice change |
| s.7 | Legitimate uses | Not relied on | We use consent throughout |
| s.8(1)-(2) | Fiduciary responsible, processors under contract | Gap | Need signed DPAs or accept provider terms: Vercel, Neon, Resend |
| s.8(3) | Accuracy | Done | Profile edit, grievance form for other corrections |
| s.8(5) | Reasonable security safeguards | Partly | See section 3 |
| s.8(6) | Breach intimation to Board and users | Process only | `docs/BREACH_RESPONSE.md` |
| s.8(7) | Erase when purpose served or consent withdrawn | Partly | Retention policy and `scripts/purge-retention.ts` (manual); user-triggered deletion |
| s.8(9) | Publish contact of Grievance Officer | Gap: needs a real person | `/grievance`, `/privacy`, env `GRIEVANCE_OFFICER_*` |
| s.8(10) | Grievance redressal mechanism | Done | `/grievance` form, `Grievance` model |
| s.9 | Children: verifiable parental consent, no tracking, no targeted ads | Done by exclusion; guardian flow is a stub | `age.ts`, `guardian.ts`, signup; see section 4 |
| s.10 | Significant Data Fiduciary duties (DPO, DPIA, audit) | Not applicable now | Reassess if government notifies us or volume grows |
| s.11 | Right to access, summary of data and processors | Done | `/me/privacy`, `GET /api/me/export` (summary, consents, nominee, grievances) |
| s.12 | Correction and erasure | Done (name editable; other fields via grievance); erasure with documented exceptions | `/me/profile`, `deleteAccount`, `ERASURE_RETENTION_NOTES` |
| s.13 | Grievance redressal, respond within the Rules' period (90 days) | Done, timeline shown | `GRIEVANCE_RESPONSE_DAYS`; no admin UI to work the queue yet |
| s.14 | Nominate another person | Done as a stored nominee | `Nominee`, `/me/privacy`; verification process is manual |
| s.16 | Cross-border transfer | Notice only | `/privacy` section 5; no restricted country notified as of our knowledge, monitor |
| Rules (security logs) | Keep logs one year | Done in policy and code guard | `retention.ts` (`auditRetentionIsLawful`) |
| Rules (erasure notice) | Warn before deleting inactive accounts | Gap | Policy says 30 days notice; email job not built |

## 3. Security safeguards (s.8(5)) implemented
- Passwords: bcrypt hash; never in exports, logs or audit meta (`sanitizeMeta`).
- Transport and headers in `next.config.ts`: HSTS, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, COOP; `X-Powered-By` removed.
- Rate limiting on login (per IP and per email), signup and grievance: `src/lib/rate-limit.ts`. **Limitation:** in-memory per serverless instance, so it slows attacks but is not a hard global limit.
- Authorization on the server for every action; banned users treated as signed out.
- No PII in logs: email sender logs masked addresses; error logs avoid payloads. Review before adding new `console.*` calls.
- Data minimisation: adults' DOB discarded; consent records without IP.
- Not done: Content-Security-Policy (needs nonce work with Next and Leaflet), 2FA, account lockout across instances, email verification at signup, encryption beyond the provider's, automated vulnerability scanning, penetration test.

## 4. Children (s.9)
- Signup asks for date of birth. 18 or over: `ageConfirmedAt` set, DOB not stored.
- Under 18: **blocked** with a clear message (default). With `GUARDIAN_CONSENT_ENABLED=true` an account is created in a restricted state with `dateOfBirth` stored, until a `GUARDIAN` consent record exists. **This is a stub:** there is no UI or verification method yet to record guardian consent (Rules require it to be verifiable, for example via a DigiLocker or other identity token). Do not enable the flag in production until the team and legal define the method and build the admin step.
- Restrictions for minors: chat only with `GUARDIAN` consent (`chatAllowed`, enforced in `listMessages` and `sendMessage`); there are no direct messages; personalised ranking disabled (`getRankUser`); the app has no advertising or behavioural tracking at all.
- Gap: minors who turn 18 are not automatically cleared; add a job when the flag is used.

## 5. Retention policy
Implemented as constants in `src/features/privacy/retention.ts`; executed by `scripts/purge-retention.ts` (dry run by default, `--execute` to delete). **Not scheduled**: run by hand or add a Vercel Cron later.

| Data | Kept | Then |
|---|---|---|
| Inactive account (no sign-in; falls back to signup date) | 3 years | Deleted via the normal deletion routine (admins and sole organisation owners skipped) after a 30-day email notice (notice job not built) |
| Read notifications | 60 days | Deleted |
| Chat messages | 2 years | Deleted |
| Audit log | 2 years, never under 1 year | Deleted; contains no personal contact data |
| Resolved grievances | 3 years after resolution | Deleted |
| Consent records, nominee | Life of the account | Deleted with the account |

User-triggered erasure (`deleteAccount`): removes memberships, registrations, notifications, reports, consents, nominee and independent events; chat and announcements are reassigned to "Deleted user"; audit and grievance rows are unlinked. These retention exceptions are shown to the user before deletion. Confirmation by typing the email address is required; admins cannot self-delete; the last owner of an organisation must transfer ownership first.

## 6. Gaps needing the team or legal
0. **Review the organisation registration wording.** The sign-up notice (English and Hindi) and `/privacy` now cover organisation details, but the text needs legal and translator review. `NOTICE_VERSION` was not changed, so existing consents stay valid. There is no separate consent tick for these details.
1. **Appoint a Grievance Officer** and set `GRIEVANCE_OFFICER_NAME/EMAIL/ADDRESS`. Placeholders show until then.
2. **Legal review** of the Privacy Policy, Terms and the Hindi text; confirm bases, retention periods and the 90-day timeline.
3. **Data processing agreements** with Vercel, Neon, Resend; confirm regions and cross-border position.
4. **Guardian consent method** if under-18s are to be allowed; otherwise leave the flag off.
5. **Grievance queue admin UI** and an owner who watches `dueAt`; today rows can only be seen in the database.
6. **Inactivity notice email** and scheduling of the purge script (Vercel Cron or similar).
7. **Existing users** have no consent records: their email notifications are off until they opt in, and they have not been shown the notice. Show a one-time "review our updated notice" prompt (`needsReconsent`), or email them.
8. **Breach readiness**: assign roles in `docs/BREACH_RESPONSE.md`, find the Board's current reporting channel, run a drill.
9. **CSP, 2FA, email verification, global rate limiting** (see section 3).
10. **Significant Data Fiduciary / DPIA**: only if notified by the Government; reassess if processing grows.
11. Decide whether consent history should outlive account deletion as evidence (currently deleted with the account).
12. Nominee identity verification process and age verification beyond self-declaration.
13. Migration `20261211000000_dpdp` was generated with `prisma migrate diff` and has not been applied to any database from this work; production applies it via `vercel-build`.
