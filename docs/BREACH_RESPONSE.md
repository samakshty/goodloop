# Personal data breach response runbook

Engineering runbook for DPDP Act 2023 s.8(6) and the DPDP Rules 2025 (breach intimation rule). Not legal advice: confirm current timelines and the Board's reporting format with counsel.

A **personal data breach** is any unauthorised processing, disclosure, loss or access to personal data that compromises its confidentiality, integrity or availability (leaked database, stolen credentials, misconfigured access, a bug exposing one user's data to another).

## Roles
| Role | Who (fill in) | Does |
|---|---|---|
| Incident lead | Saransh (until the team names someone else) | Runs this runbook, decides severity |
| Grievance Officer | to be appointed | Owns user communication |
| Legal contact | to be named | Confirms notification wording and duties |

## Timeline (as we understand the Rules)
1. **Without delay**: tell every affected Data Principal, in plain language.
2. **Without delay**: intimate the **Data Protection Board of India** with the nature, extent, timing, likely impact and the measures taken.
3. **Within 72 hours** (or longer if the Board allows): send the Board the detailed report: events leading to the breach, findings about who caused it, remedial steps, notices given to users.
4. Keep logs and evidence for at least one year.

Start the clock at the moment we become *aware* of the breach.

## Steps
1. **Detect and record.** Write down time of awareness, who found it, how. Open a private issue; no personal data in it.
2. **Contain.** Rotate `AUTH_SECRET` (signs everyone out), rotate the Neon database password and `RESEND_API_KEY`, revoke Vercel tokens, disable the affected feature, redeploy. Ban compromised accounts (`User.bannedAt`).
3. **Assess.** Which tables and which users? Use Neon's query history and Vercel logs. Passwords are bcrypt hashes, but treat them as exposed if the table leaked and force resets.
4. **Preserve evidence.** Export relevant Vercel and Neon logs before they expire. Do not delete audit rows.
5. **Notify the Board** through the Board's portal (check for the current channel) with the details above.
6. **Notify users** by email (Resend) from the Grievance Officer address. Say: what happened, which of their data, likely consequences, what we did, what they should do (change password, watch for phishing), and who to contact. Include the grievance link `/grievance`. Send only to affected users, never publish the list.
7. **Fix and verify.** Patch root cause, add a test, redeploy, confirm.
8. **Review within a week.** Update this runbook, `docs/DPDP_COMPLIANCE.md` and the risk list.

## Notification template (users)
> Subject: Important: a security incident affecting your GoodLoop account
>
> On [date] we found that [what happened]. This affected your [data types]. [Likely consequence.] We have [actions taken]. We recommend you [change your password / be careful of messages asking for ...]. Questions or complaints: [Grievance Officer email] or [site]/grievance. We have informed the Data Protection Board of India.

## Safeguards already in place (reduce likelihood and impact)
Hashed passwords, HTTPS and HSTS, secure headers, rate-limited login and signup, server-side role checks, no emails or passwords in logs (emails are masked), no IP addresses stored with consent records, minimal data collected, retention purge script. See the safeguards section of `docs/DPDP_COMPLIANCE.md`.

## Gaps
Organisation contact numbers and Darpan IDs are now stored, so include them when assessing what a breach exposed. No automated alerting or anomaly detection; no tested drill; no encrypted-at-rest field-level encryption beyond the database provider's. Schedule a tabletop exercise once a term.
