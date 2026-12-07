# Yompaa Master Specification v3.0 — Legal, Security and Privacy

**Revision:** 3.0.1 · **Decision update:** 2026-11-26, Asia/Bangkok. D-REM=A and D-SYNC=A selected.

**Status:** Review-ready specification; no implementation or compliance certification.  
**Evidence reviewed:** 26 November 2026, Asia/Bangkok.  
**Owner:** Founder, with trigger-specific Thai legal/accounting advice.  
**Scope:** YP-10–YP-26 as applicable. Product decisions belong to `PRD.md`; schemas and authorization contracts belong to `ARCHITECTURE.md`; execution evidence belongs to `TEST_PLAN.md`.

## 1. Purpose and decision boundaries

Yompaa handles personal schedules and intentional disclosures to other people. Calendar titles, attendance, locations, recurring patterns, push endpoints and seemingly harmless metadata can expose private lives. Protecting these data is part of the product, including when an account, activity or share is deleted.

Labels follow the master decision register: **U** user decision; **E** proposed engineering baseline; **H** hypothesis; **OPEN** unresolved material choice. Controls marked E become implementation requirements for the chosen scope, without claiming historical user approval or that a particular law prescribes their exact design.

**D-SYNC=A is selected by the founder.** The product offers private planner sync, but each user must explicitly authorize the previewed workspace/scope. Signing in never automatically uploads an existing local planner. Signing in, enabling sync, authorizing reminder delivery, publishing an occurrence and consenting to optional marketing are distinct actions. Initial personal background reminders require an opted-in synced workspace and separate device/reminder authorization; local-only private routines retain foreground cues. Deliberately approved social snapshots and their authorized notices do not require the surrounding private calendar. The historical metadata-only reminder-upload mode for unsynced routines is deferred.

Feature authorization records the user's requested capability and permitted data scope. Browser notification permission and any legally required consent are separate; neither feature authorization nor browser permission determines the PDPA lawful basis. Record the applicable basis before external processing.

**D-REM=A is selected by the founder.** PWA push remains best-effort online delivery and must not be sold as an exact offline alarm. A native/hybrid requirement needs a separately approved feasibility change. **D-AGE remains OPEN:** previous 18+/20+ suggestions were assistant proposals, not approved eligibility rules or a statutory universal minimum. Resolve eligibility before outside-user beta; synthetic local prototypes can proceed.

This document does not authorize deployment, purchases, regulator submissions, collection of identity documents or communication with third parties.

## 2. Verified legal boundaries

### 2.1 Thai PDPA

The [official PDPA text](https://law.prd.go.th/th/file/get/file/20231122b19b536a4647f29a6d99e228909779b4120136.PDF) distinguishes notices, consent and other lawful bases. Section 20 requires parental-authority involvement in specified minor-consent circumstances, including consent by the authority holder for children no more than ten; it does not prohibit all under-twenty users. Section 26 applies special rules to specified sensitive data. Sections 39–40 address processing records and processor arrangements, with conditional small-business exceptions. A solo operator is not automatically outside the Act.

Section 37(4) requires notification to the Office without delay and, insofar feasible, within 72 hours after awareness, except where the breach poses no risk to rights and freedoms. High-risk breaches also require notifying affected people without delay with remedial guidance. Not every software bug is a reportable breach.

**E:** Map each purpose to a justified basis before external collection. Do not substitute “accepted Privacy Policy” for that analysis. Contractual necessity for a feature does not authorize unrelated advertising. Free-text schedules can reveal sensitive matters; avoid profiling them and obtain advice on the actual processing, rather than assuming user entry removes responsibility.

### 2.2 DPO, vendors and international processing

The [2023 DPO notification](https://ratchakitcha.soc.go.th/documents/140D226S0000000001200.pdf) considers core activities, regular monitoring and scale; 100,000 subjects is one deemed-large-scale criterion, not a safe harbor for every smaller service. Other statutory triggers require separate assessment. Appoint a privacy contact operationally; do not automatically declare the founder a statutory independent DPO.

For cloud beta, assess hosting, backups, support access, subprocessors and onward transfers under applicable transfer rules. The [official catalog of the section 28 transfer notification](https://sciinfo.dss.go.th/public/index.php/products/detail/638/4) identifies the December 2023 instrument. Its [Gazette PDF](https://ratchakitcha.soc.go.th/documents/14915.pdf) had imperfect text extraction during research; detailed transfer conclusions remain for review. A Singapore region, vendor security certification or blanket checkbox alone does not establish a lawful transfer mechanism. Do not advertise Thailand-only storage or end-to-end encryption without verified architecture.

### 2.3 Digital Platform Services and guest identity

[ETDA's legal FAQ](https://www.etda.or.th/th/contact/faq/Digital-Platform.aspx?feed=bd61b8bf-38ac-40b2-b02c-424dfc10fbfe) distinguishes full and abbreviated notification for covered services. Small-service thresholds involve both Thai platform gross revenue no more than THB 1.8 million annually for a natural person or THB 50 million for a juristic person, and average monthly active users in Thailand (AMAU) no more than 5,000, calculated under the prescribed rules; service-type rules also matter. Exceeding either threshold can require full notification. First determine whether the actual service is covered. Do not assume every SaaS qualifies, or that a free beta is exempt.

The [ETDA MAU/AMAU notification](https://www.etda.or.th/getattachment/Regulator/DigitalPlatform/law/ETDAAnnounce_DPF1_22Jun66_AMAU_RJ.pdf.aspx?lang=th-TH) uses unique active users in Thailand and defined averaging/reporting rules. Section 10 does not authorize extra tracking or create a PDPA basis. Product activation MAU and regulatory AMAU must remain distinct.

The [2021 traffic-log notification, available from ETDA's official law index](https://www.etda.or.th/th/Useful-Resource/law/computer-crimes.aspx), includes covered application/communication providers with or without membership. It addresses identity/authentication, protected logs, time synchronization and retention of covered traffic logs for at least ninety days. Outsourcing does not automatically remove provider duties. The current [MDES catalog](https://mdes.go.th/law/128) also lists subsequent instruments, including the 2022 takedown notice.

**OPEN launch question:** Does Yompaa's precise scope fall within these provider rules, which log fields apply, and what proportionate guest authentication is sufficient? A nickname-only public response flow is not yet legally cleared. This finding does not establish mandatory national-ID upload. Preserve the low-friction guest objective; resolve the implementation before P5 public participation, without blocking synthetic prototypes.

### 2.4 Current paid-advertising and payment boundaries

The current [ETDA law register](https://www.etda.or.th/th/regulator/Digitalplatform/law.aspx) includes the 2026 social-media anti-technology-crime amendment. [ETDA identifies 1 November 2026 as its effective date](https://www.etda.or.th/th/newsevents/pr-news/Digital-ID/Digital-ID_Big_Move.aspx?feed=cb66f430-5546-4dd8-b279-3827e88d154b). It concerns advertiser verification and retained identifying records for paid advertisements on covered social media in Thailand. It does not automatically require verification of every ordinary guest. Reassess before paid promotion/boosted events; an ordinary software subscription and an advertising service require separate classification.

Before P6 payment, resolve operator entity, registrations, consumer terms, recurring-payment authority, cancellation/refunds and tax treatment. [OCPB identifies electronic-commerce exclusions from direct-marketing classification](https://www.ocpb.go.th/news_view.php?nid=13434); do not assert registration is always required or always exempt. [Revenue Department guidance](https://www.rd.go.th/7061.html) gives the general taxable-turnover VAT threshold of more than THB 1.8 million yearly and thirty days to apply after crossing it. Obtain an accountant's assessment of actual turnover and service facts. Use the [current public-service registration guide](https://info.go.th/citizen-guides/96012efc-ffd0-42a1-bba0-9235c15edf03/export-pdf?procedure_id=94e56d27-164e-4240-9ee9-9bd738a7230a) and registrar clarification rather than relying on outdated business-registration summaries.

## 3. Data inventory and purpose controls

This register defines intended purposes, not finalized lawful bases. The founder must record the basis, recipients, vendor roles and applicable rights per row before enabling its collection. A processor agreement does not turn a vendor's independent purposes into Yompaa's instructions.

| Data group | Purpose and scope | E control |
|---|---|---|
| Local blocks, tasks, categories, templates, routines | Personal planning; private cloud copy only for the explicitly opted-in workspace under selected A | Account-separated namespaces; explicit upload preview; no semantic analytics |
| Account identifiers and session metadata | Sign-in, recovery and account protection | Managed authentication candidate; avoid passwords in application records; no contact upload |
| Published occurrence projection | Deliberate visibility of approved details | Allowlist fields; audience and schedule revision; per-occurrence/bounded-range approval |
| Friendship, block and join records | Access decisions and participation | Mutual friendship; minimal participant display; server authorization for every mutation |
| Guest name, response and edit credential | A response to one scoped link | No cross-event identity graph; hashed edit secret; viewer never receives management credential |
| Availability and poll choices | Explicit authorized matching and date selection | Empty calendar means unknown; vote does not become attendance or wider permission |
| Push endpoint, keys and due metadata | Requested reminders/status notifications | Treat as secrets; generic payload; opt-in scope and device-specific disable |
| Support, abuse and rights requests | Resolve a defined issue | Redacted evidence; private case access; do not ask for complete calendar dumps |
| Diagnostics and security logs | Reliability, abuse detection and applicable legal duties | Separate log purposes; no titles, raw URLs, bearer/session tokens or payment secrets |
| Billing references and entitlements | Subscription fulfillment and accounting | Hosted checkout; signed server events; no card data in Yompaa |
| Optional growth measurement | Test specified product hypotheses | Aggregate where practical; no session replay or advertising pixels in initial scope |

Sharing authorization is recorded with the chosen fields, audience, occurrence IDs, publication revision and timestamp. Privacy notice version, Terms assent and optional marketing consent are separate records. A sharing preset only suggests values; it cannot publish a future routine automatically.

## 4. Retention and deletion specification

The following durations are **E planning defaults**, not asserted statutory periods or commitments to publish before provider verification. A documented legal hold is narrow, access-controlled and reviewed; it must not become blanket indefinite retention.

| Category | Proposed normal lifecycle | Qualification |
|---|---|---|
| Personal planner data | While the workspace/account is active or until owner deletion | Local-only data are controlled on that device; export explains backup responsibility |
| Published access and pending notifications | End access on revoke/delete/expiry; cancel obsolete jobs | Immediate authorization denial is distinct from physical cleanup |
| Guest replies and link management records | Remove thirty days after link/event closure | Retain only non-identifying counts thereafter unless a separately justified period is documented; disclose before collection |
| Push subscription | Remove on disable, invalid endpoint or account/device unlink | A queued provider notification may already have left Yompaa |
| Ordinary redacted diagnostics | Thirty days | Separately assessed mandatory traffic records are excluded from this category |
| Covered traffic records | At least ninety days where applicable | Actual fields, clock rules, longer lawful orders and deletion require classification |
| Closed support/abuse cases | Ninety days after resolution | Extend only for a recorded dispute, security or legal purpose |
| Consent/assent/rights evidence | Minimum relevant period to be selected before launch | Counsel to assess claims and required proof; record a finite schedule and omit calendar content |
| Billing/tax records | Applicable accountant-approved period | Do not copy a generic thirty-day deletion promise here |
| Opaque sync deletion barriers and operation receipts | Proposed thirty-five-day protection period covering the thirty-day server-issued replay-session limit plus cleanup margin | Limited retention exception for opaque IDs, revisions, deletion/expiry times and operation metadata only; no planner payload or private result body |
| Backup copies | Actual configured provider retention, verified before beta | Separate from replay protection; deletion/revocation must be reapplied before restored data become accessible |

For account deletion, first disable access and sharing, then execute retryable, idempotent deletion across active stores, tokens, reminder jobs, projections and processors. **E target:** finish ordinary private-data cleanup in active stores within seven days; publish that promise only after testing. The narrowly scoped replay-protection metadata above may remain for the proposed thirty-five-day period, with its purpose and expiry recorded. Remove planner payloads and private command/result bodies within the ordinary cleanup target rather than retaining them inside an operation receipt.

Automatic replay is bounded by a server-issued session/epoch valid for at most thirty days. Reject stale create and update commands using that server authority; a client timestamp or fresh wrapper must not renew an expired command's authority. After expiry, require the authoritative refresh and explicit review defined in `ARCHITECTURE.md`. Delete protection metadata after its finite approved lifecycle; indefinite retention is not the solution to stale clients.

Record the selected backup maximum and restore procedure before beta. A proposed backup maximum of thirty-five days is a separate procurement preference, not a verified provider capability or the replay-metadata retention rule. If the actual recoverable-backup horizon exceeds ordinary deletion/revocation protection, retain a separate minimal restore-suppression ledger through that finite horizon plus a documented cleanup margin, or do not support that longer restore window. Record its purpose, fields and expiry as a narrow exception; no planner payload or indefinite retention is permitted. Restore remains blocked until later deletions, revocations and retired epochs can be reapplied.

Restores must reapply deletions and revocations before access resumes. Never claim remote erasure from screenshots, recipient exports or a permanently disconnected device. Sign-out/account switching must clear the authenticated account's caches safely while preserving a separate local-only workspace without cross-account leakage.

## 5. Security requirements and threat register

Use [OWASP ASVS 5.0](https://asvs.owasp.org/) as a scoped verification reference, not a certification claim. [OWASP authorization guidance](https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/Authorization_Cheat_Sheet.md) supports default denial and checks on every request; [logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) addresses secret and sensitive-data exclusion.

| Risk | Priority | E prevention and acceptance evidence |
|---|---|---|
| One user reads or edits another's planner | Critical | One audited server authorization path; direct API owner/non-owner tests for every resource |
| Sharing leaks private fields or future routines | Critical | Separate projection schema; allowlist serialization; negative tests for omitted fields/ranges |
| Forwarded or guessed links | High | Cryptographically random scoped tokens; expiration/revocation; rate limits; no sequential identifiers |
| Guest response tampering or enumeration | High | Separate read/edit capabilities; hash stored secrets; bounded retries and replay-safe commands |
| Compromised founder account | Critical | MFA, least privilege, separated environments, restricted production access and audited emergency actions |
| XSS or hostile free text | High | Plain-text rendering, output encoding, validation and CSP; no raw HTML/Markdown execution |
| Stale cache or lock-screen disclosure | High | No private/shared API caching in CDN/service worker; generic push/unfurls; cache/logout tests |
| Stale sync or retries restore deleted data | High | Revision checks, deletion barriers, idempotency and restore tests tied to architecture |
| Reminder or billing job replays | High | Server-side identifiers, current-state recheck, duplicate/out-of-order event tests |
| Abuse exhausts founder time or budget | High | Per-account/link/IP-appropriate limits, quotas, spend alerts and feature kill switches |

Serve over HTTPS. Keep service credentials, signing keys and privileged database access server-side. Validate authentication and authorization independently; an authenticated session does not grant access to a guessed resource. If cookie sessions are used, define CSRF and SameSite controls; bearer-based endpoints require appropriate origin/CORS and token handling. Validate lengths, enum values, dates and payload size server-side. Use maintained dependencies, a lockfile, secret scanning and actionable vulnerability review. Reject dangerous import fields and spreadsheet-formula injection in export formats where relevant.

Link tokens must never appear in analytics, third-party requests, referrers or raw access-log URLs. Set a restrictive referrer policy; redact at every logging layer. Link previews show generic safe metadata unless an explicitly approved publication permits more. If authentication is required for an audience, possession of a bearer link alone cannot bypass it. Blocking an account cannot identify an anonymous person using a forwarded public capability: revoke/rotate the capability or choose an authenticated audience.

Avoid a broad administrator “view all calendars” panel. Support starts with redacted diagnostics and user-supplied minimal examples. Exceptional content access requires a recorded purpose and tightly bounded permissions. Multi-cloud integrations, if introduced, require one data-flow inventory covering every service; moving an endpoint to another vendor must not widen authorization or silently upload more data.

## 6. Abuse, content and product claims

P4–P5 need visible report, block, withdraw and revoke controls, a founder-accessible complaint queue and account/link suspension. Protect reporter identity. Use structured report reasons and optional minimal evidence; do not demand sensitive details. Triage credible threats, identity abuse and unauthorized disclosures before ordinary usability issues. Apply documented restriction and appeal/review steps proportionate to a small closed beta.

Do not add public discovery, stranger messaging, a marketplace or content ranking merely to increase sharing. These introduce a different abuse surface and require renewed scope approval. Terms must describe who controls an activity, participant approval, changes, cancellation, the distinction between a poll and RSVP, and reminder limitations without promising immunity from liability.

Before commercial branding, review Yompaa name/tagline clearance and ownership/licences of mascot, icon, font and illustration assets. A TimeTune feature reference does not authorize copying its assets or code. Do not imply endorsement by Alex Hormozi or Dan Koe, guaranteed revenue, guaranteed attendance, or proven productivity gains from untested hypotheses. Retain an asset/dependency licence inventory.

## 7. Incident and recovery runbook

1. **Record and assess:** note detection/awareness times, affected systems/data/people, available evidence and initial confidentiality/integrity/availability impact. Founder owns coordination; use a reachable professional escalation contact before beta.
2. **Contain:** disable the affected sharing/job path, revoke exposed credentials, restrict access and preserve bounded evidence. Avoid deleting logs or user data needed to understand the incident.
3. **Decide notifications:** evaluate actual risk and applicable PDPA/vendor/regulatory duties promptly. Record both notification and non-notification reasoning. Do not wait for a complete root cause when a deadline may already run.
4. **Communicate accurately:** state confirmed facts, affected scope, protective actions and next update. Never expose other users' information. Required communications need a reviewed audience and appropriate channel.
5. **Recover and verify:** fix the cause, rerun isolation/revocation tests, restore with deletion barriers, rotate relevant credentials and monitor for recurrence.
6. **Close:** document timeline, impact, corrective owner and due date; update tests and user-facing claims. Review whether the incident changes the launch scope.

P0 uses a tabletop scenario; P3 requires a documented restore/deletion exercise before real cloud beta. RTO/RPO and monitoring targets belong to architecture/operations and must reflect demonstrated capability. A solo founder should have an explicit suspension path when safe operation cannot be maintained.

## 8. Release gates and acceptance criteria

These gates block only affected external capabilities. They do not prevent local synthetic design, domain tests or mocked interfaces. Phase ordering belongs to `DEVELOPMENT_ROADMAP.md`.

| Gate | Required decision/evidence |
|---|---|
| P0 development | Synthetic fixtures, no real credentials/private user data in AI prompts; unresolved choices preserved |
| Before P3 external cloud beta | A/A selections recorded and implemented/tested; D-AGE and D-COST resolved for enabled scope; operator/contact; purpose/data/vendor map; tested isolation, export/deletion, backup and incident process; provider classification and any applicable logging/authentication controls before the first covered external service |
| Before P4 friend sharing | Approved projection/audience semantics; report/block/revoke and reschedule tests; required notices/filings where applicable |
| Before P5 public guests | Documented guest identity/log classification and chosen method; expiry/edit-secret/anti-abuse tests; guest notice and retention |
| Before P6 payments | D-BILL/D-COST, entity/tax/consumer review; truthful offer; recurring authorization, cancellation/refund and entitlement-recovery evidence |
| Before expansion | Reassess minors, geography, paid promotion, AI processing, sensitive uses or marketplaces when introduced |

**LS-01:** Signing in does not upload pre-existing local planner content. Private-planner sync, social publication and reminder-metadata transfers each enforce their separately authorized scope. Tests cover sign-in without planner upload, strict separation of local-only workspaces, and authorized publication notices without uploading the surrounding private calendar. A selected product policy never substitutes for the individual user's authorization.  
**LS-02:** Direct unauthorized reads/writes, revoked/expired links and cross-account caches fail without disclosing private metadata.  
**LS-03:** Logs, notifications and link previews pass explicit secret/private-content exclusion tests.  
**LS-04:** Deletion is retryable, scoped and cannot be undone by stale sync, restore or payment events; retention rules execute on schedule.  
**LS-05:** A dated legal-applicability record names open questions, decisions, responsible person and evidence; generated text never marks them resolved automatically.  
**LS-06:** The founder can suspend risky social/reminder/billing paths without corrupting the private planner; exercises are recorded.  
**LS-07:** Paid cancellation/refund, complaint and privacy-rights paths are reachable and tested for their enabled phase.  
**LS-08:** No compliance, security or alarm-reliability claim exceeds recorded test and legal evidence.

## 9. Source register and limits

All links above were checked **2026-11-26**. They support their adjacent bounded claims; design proposals are Yompaa decisions. Retain these identifiers when updating the specification.

| Source ID | Primary source/instrument | What it supports |
|---|---|---|
| L-01 | PDPA 2019 official statute | Consent/minors/sensitive data, records/processors, risk-based breach rule |
| L-02 | PDPC DPO notification 2023 | Conditional monitoring/scale assessment |
| L-03 | PDPC section 28 Gazette/catalog 2023 | Transfer instrument; detailed interpretation not fully extracted |
| L-04 | ETDA legal FAQ/current law register | DPS classification and notification framework |
| L-05 | ETDA MAU/AMAU notification 2023 | Regulatory user computation; no extra tracking permission |
| L-06 | MDES 2021 log notification/official indexes | Covered provider log/authentication issues and legal-retention gate |
| L-07 | 2026 social-media amendment and ETDA effective-date notice | Bounded paid-advertiser requirements |
| L-08 | OCPB, Revenue Department, current registration guide | Payment-launch classification/tax/registration questions |
| S-01 | OWASP ASVS 5.0 and authorization/logging guidance | Technical verification reference, not certification |

This is a focused Thailand launch assessment. It does not clear worldwide operation, children, regulated health uses or event commerce. Recheck applicable official instruments immediately before each external launch and material scope change. Where classification or extraction is unresolved, obtain the specific missing determination rather than replacing it with a generic disclaimer or invented rule.
