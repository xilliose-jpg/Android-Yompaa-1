# Yompaa Master Specification v3.0 — Test Plan

**Version:** 3.0.1 · **Reviewed:** 2026-11-26, Asia/Bangkok  
**Status:** Acceptance and verification plan. **No application tests have been executed as part of writing this specification.**  
**Authority:** [PRD.md](PRD.md) defines the requirement IDs; [ARCHITECTURE.md](ARCHITECTURE.md) defines behavioral contracts; [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) determines when each test becomes a gate.

## 1. Evidence policy

Use automated tests for deterministic domain logic, storage transactions, authorization, concurrency and state transitions. Use real browsers/devices for installation, service workers, accessibility and notification behavior. A mocked successful push request does not demonstrate a displayed notification. A screenshot does not establish persistence, access control or backend completion.

Test the risks of changed behavior. Do not add tests that merely assert an implementation's own constants or reproduce its code without an independent expected result. A low-impact copy change normally needs review of the affected screen, not a complete backend suite.

Record every relevant result as **PASS**, **FAIL**, **NOT RUN**, **BLOCKED** or **NOT APPLICABLE**. Include why a test is not applicable, such as a browser outside the declared reminder-support matrix. D-REM=A and D-SYNC=A are selected, so private-sync acceptance cases cannot be skipped by treating B as an available product choice. Never change a failed test's expected result just to obtain a pass. Update a requirement first if the intended behavior genuinely changes.

### Minimum test record

| Field | Required evidence |
|---|---|
| Test and requirement | TC ID, relevant YP IDs, phase and contract version |
| Build | Commit/version and environment; synthetic or authorized test data |
| Setup | Browser/OS/device, installation mode, time zone, network and permissions where relevant |
| Action | Reproducible steps or exact command; expected result defined before observation |
| Outcome | Actual result, status and meaningful assertion/log/screenshot evidence |
| Limitation | Mocked dependencies, untested device states, known failures or unresolved decisions |
| Owner | Who ran/reviewed it and when; follow-up issue if needed |

Store compact results in the future project's `DEVELOPMENT_STATUS.md`; larger artifacts may live under a test-results directory. Redact account tokens, share secrets, endpoints and real calendar content.

## 2. Environments and fixtures

Use a local domain/storage test environment, a synthetic server/emulator environment where appropriate, and a controlled deployed test origin only when explicitly authorized. Keep real production users out of automated fixtures. Authentication, service workers and push require tests on the intended origin; the embedded AI editor preview alone is insufficient evidence.

Create synthetic owner Alice, accepted friend Ben, unrelated account Cara and blocked former friend Dev, plus isolated guest browser sessions G1/G2. These are labels, not real identities. Include a separate local-only workspace and two devices for Alice. Never use name matching as authorization.

The time fixture set includes Asia/Bangkok, UTC and America/New_York; leap day, year boundary, midnight, all-day ranges and both DST transitions. For the proposed policy, New York 2026-03-08 at 02:30 resolves to 03:30 after the gap, while 2026-11-01 at 01:30 selects the earlier offset. Verify the pinned library/tzdata against these independent expectations. A moved occurrence retains its original-slot identity regardless of its new date.

Use separate synthetic datasets for ordinary behavior and bounds: empty workspace; a day with overlaps; a realistic month; 2,000 historical blocks; a 100-item template; and requests exceeding the architecture's expansion/import limits. Record response time, render stability and memory on a named representative device. Set a measurable performance budget from the P0 baseline before a performance claim; no invented benchmark result is part of this package.

## 3. Risk priorities and release rules

**Critical:** unauthorized data disclosure/editing, lost private data, privilege escalation, destructive migration, payment without authority. **High:** duplicate/incorrect participation, resurrected deletion, stale reminder dispatch, misleading reminder capability, inaccessible core operation. **Normal:** non-blocking presentation or convenience issues.

Do not externally release with unresolved critical defects, or high defects that undermine the advertised use or applicable legal/security gate. A missing feature remains unavailable or explicitly limited; it must not be represented as working. Product hypothesis failure is not a software defect, but must inform the next investment decision.

## 4. Acceptance test catalog

### A. Local planning and durability — P1

| ID | Action/setup | Required observable result |
|---|---|---|
| **TC-001** | Create/edit/move/delete a block (including minimal title-only create, synchronized duration/end switching, and creation from a short timeline gap); enter zero/negative duration; overlap an existing block; view a previously completed block | Valid edit persists; title-only create succeeds with neutral defaults and optional details collapsed; short-gap create caps default/untouched category duration to fit gap without invalid drafts for sub-minute gaps; invalid interval is rejected with a field error; overlap warns and permits an explicit choice; deletion targets only the chosen block; scheduled timed/all-day items show no completion checkbox, strikethrough or fading and previously completed blocks remain readable in their occupied intervals |
| **TC-002** | Create 23:30–00:30 across dates, an all-day interval, leap-day, year-boundary and DST-day blocks; inspect derived unscheduled gaps | End date is explicit; day/week display and derived gaps clip cleanly across midnight and actual 23h/25h DST day lengths; informational all-day items do not consume timed slots; all-day dates do not shift through UTC conversion; adjacent half-open intervals do not conflict or emit zero-minute gaps |
| **TC-003** | Create from category defaults, override a field, then change/archive the category | Existing block retains its saved values; instance override wins; history remains readable; changing a sharing suggestion sends no publication |
| **TC-004** | Capture an unscheduled task, schedule it (`ลงตาราง`), complete/reopen via secondary task details (**E** default), delete its linked block and retain the task | Unscheduled task rows show no completion checkboxes; scheduling links one logical task without marking it done; secondary task completion/reopen updates one logical task without crossing out, fading or hiding the linked timeline block; deleting the block can return the task to unscheduled state; no attendance/time-spent claim |
| **TC-005** | Duplicate one activity or a day, including a previously shared/completed source | Fresh IDs and private copies; participation closed; no participants, grant, token or completed state inherited |
| **TC-006** | Save a day, reload, close/reopen browser and reopen installed app | Acknowledged local data survive ordinary reopen; no account required; current workspace is clear |
| **TC-007** | Inject storage quota/write failure and interrupt a multi-record operation | No partial task/block or template application; failed write is visible; valid existing data remain; no false saved indicator |
| **TC-008** | Export personal backup; import into a new private workspace; compare normalized entities and references | Owned schedules, categories, templates, completion and recurrence exceptions are preserved; derived timeline gaps are absent from storage and exported backups; mapped internal references remain valid; no credentials/live share authority restored and no automatic upload/reminder activation |
| **TC-009** | Import invalid JSON, oversized payload, unknown schema, hostile strings and unsupported fields | Validate before writes; reject with actionable error; no partial mutation, script execution, hidden network requests or permission escalation |
| **TC-010** | Upgrade a seeded previous schema; inject migration failure; reopen | Supported migration preserves data; failure offers recovery/export and does not wipe storage; incompatible versions cannot write corrupt records |
| **TC-011** | Edit/add/delete objects from two tabs; close one during commit | Defined transaction/conflict behavior; no silent loss of acknowledged edits; tabs converge (including recomputed derived gaps and pre-save revalidation) or show conflict; duplicate foreground cues suppressed |

### B. Reuse, recurrence and identity — P2

| ID | Action/setup | Required observable result |
|---|---|---|
| **TC-012** | Save template V1, apply it, create V2 and edit V2 | V1/application remain unchanged; future use can select V2; no silent live-link rewriting |
| **TC-013** | Retry identical template application after timeout; then intentionally apply again | Same application ID returns one result/item set; a new intentional application uses a new preview/ID and clearly shows potential overlap |
| **TC-014** | Apply an overnight/multi-item template to a partly occupied day; cancel or select skip/overlap | Preview shows actual target dates/conflicts; cancellation changes nothing; existing day is not silently replaced |
| **TC-015** | Move Wednesday occurrence to Thursday and mark it done; also move an instance into a different month/query window | Original occurrence key persists; effective-interval lookup finds it in the destination window exactly once; original slot is suppressed; next Wednesday stays unchanged |
| **TC-016** | Split a future series containing past completion and a future pinned exception/publication | History remains; unsafe remapping is explicitly blocked or preserved using the specified workflow; references/participants cannot be silently orphaned |
| **TC-017** | Expand daily/weekly routines across both New York DST transitions; change display zone | Proposed gap/fold policy and elapsed duration hold; series wall time/zone remain stable; adjusted instances are visible; no 24-hour UTC drift |
| **TC-018** | Expand beginning/end window with overnight overlap; exceed 90 days or 2,000 occurrences | Correct intersecting occurrences included; no infinite materialization; limit failure is explicit and does not silently truncate |
| **TC-019** | Skip/cancel one occurrence offline, expand/reopen, then explicitly update/cancel its reminder and publication online | Local cancellation preserves identity and successors; server state remains last acknowledged with visible pending status; only acknowledged corresponding commands remove remote eligibility; a local skip does not silently publish or revoke |
| **TC-020** | Copy/import a reusable template/routine derived from a shared source; restore a personal backup separately | Reusable copies remove real dates/private history/participants and start private; backup restoration retains owned history per TC-008; the two modes cannot be confused |

### C. Accounts, synchronization and reminders — P3, with P0 feasibility probes

| ID | Action/setup | Required observable result |
|---|---|---|
| **TC-021** | Populate local planner, sign in, inspect requests before any upload approval | Necessary account data may transfer; pre-existing local blocks, notes, templates and routines do not; selected cloud scope is explained |
| **TC-022** | Under D-SYNC A approve a private import; interrupt/retry it | Previewed scope only; one resumable result; preserve owned history and local original until verification; no duplicate records or social publication |
| **TC-023** | Under A edit same object on two devices from one revision | First accepted update advances revision; stale update shows conflict; user's unsent work is recoverable; no silent time/audience overwrite |
| **TC-024** | Under A delete a server object and reconnect stale device; retry old creates/updates after lease expiry; alter client time or wrap them in a new lease | Server-issued account/workspace epoch and expiry govern authority; no silent renewed replay or update-upsert; stale session requires fresh snapshot/explicit review; deletion protection spans allowed replay |
| **TC-025** | Sign out/switch from Alice to Cara with pending edits and a separate local workspace | Explain recovery/export of pending work; cancel old requests/listeners; Alice cache cannot appear as Cara's; local-only data survive only in their deliberately separate scope |
| **TC-026** | P3: inspect opted-in versus local-only workspace payloads/jobs. P4 extension: publish one approved local occurrence and inspect publication/notices | Only approved cloud scope transfers; the local-only planner stays local except its approved safe snapshot; no private metadata-only reminder job is created; publication notices expose no surrounding private calendar |
| **TC-027** | Exercise unsupported/foreground-only/permission-needed/enabled/denied/expired/unavailable states | UI and settings reflect actual capability; saved preference is not equivalent to delivery enabled; no exact offline/background alarm claim |
| **TC-028** | Deny/revoke notification permission; expire subscription; enable a second device and switch primary | No repeated coercive prompt; visible remedy; old endpoint/routing revision is retired; only the chosen primary receives personal reminder dispatch eligibility |
| **TC-029** | Reschedule/disable/delete a reminder just before a worker executes; replay an old job | Dispatch rechecks current revision/authorization/access; stale job suppressed; already handed-off race disclosed and generic; do not assert recall from push service |
| **TC-030** | Deliver duplicate worker tasks; resume after stale due times | Idempotent processing and notification tags reduce duplicates; expired reminders are dropped; no backlog flood or absolute exactly-once-display claim |
| **TC-031** | Run the real-device state matrix below, including closed/locked/offline/low-power | Each observed outcome and delay is recorded; unsupported combinations clearly disclosed; provider acceptance never counted as observed display |
| **TC-032** | In selected A, keep app closed beyond one reminder horizon; exercise replenishment, worker failure/recovery and reminder authorization withdrawal; include unsynced private routine | Server replenishes bounded jobs only from authorized synced recurrence; revisions/expiry checked; failure visible/recoverable; withdrawal stops new eligibility; unsynced routine gets no hidden upload or server job |
| **TC-033** | Change series zone/display zone and primary device; inspect occurrence and dispatch times | Display-only change does not reschedule a series; explicit series change invalidates obsolete jobs; due times/offsets and target revision follow the new acknowledged contract |

### D. Friend publication and participation — P4

| ID | Action/setup | Required observable result |
|---|---|---|
| **TC-034** | Request private, busy-only and permitted-detail views as each fixture user; directly submit private/busy-only + participation as the owner | Responses contain only allowed fields; private notes/neighbouring blocks never leak; busy-only has a neutral interval label; server rejects invalid participation even when the UI is bypassed |
| **TC-035** | Directly call every protected read/write with another resource ID, forged owner/role or expired session | Server denies unauthorized operation regardless of hidden UI; no sensitive existence/metadata leakage; direct database access remains denied under proposed API-only design |
| **TC-036** | Send but do not accept friend request; accept; remove; block; inspect old links/views and reserved seats | Mutual state is required; removed/blocked friend authority ends and affected reservations release; unnecessary participant details are removed under retention rules; prior screenshots and independent bearer capabilities distinguished |
| **TC-037** | Set capacity for additional participants excluding organizer; concurrently approve two requests for the last place and retry | At most one additional reservation; organizer cannot request their own seat; pending/interested unapproved responses occupy none; repeat operation consumes no extra seat; capacity reduction below reservations requires resolution |
| **TC-038** | Request/interested/going/approve/decline/withdraw/remove; replay commands or forge organizer action | Valid state transitions only; own requests cannot self-approve; confirmation needs going + valid approval + current schedule revision |
| **TC-039** | Change published time/date or material meeting location; submit old acceptance and organizer approval of an old requestedScheduleRevision | New scheduleRevision requires requester review/reconfirmation; organizer cannot renew another person's intent; stale approval/acceptance rejected; prior approved seats remain reserved but are not currently confirmed |
| **TC-040** | Cancel/revoke an active publication with queued notices and open views | New fetch/join/dispatch fails authorization immediately; current UI explains closure; cleanup timing does not govern access; downloaded content cannot be recalled |
| **TC-041** | Edit owner activity offline; friend fetches publication; reconnect with a conflicting newer server revision | Owner sees unsent change; friend sees last acknowledged publication; conflict shown; no false shared-success or editable duplicate participant schedule |
| **TC-042** | Publish selected recurrence dates; change category defaults; add friend; expand next month | No new occurrence/audience auto-published; widening requires new approval; approved bounded range can be enumerated in preview |

### E. Guest sharing, coordination and reusable distribution — P5/P6

| ID | Action/setup | Required observable result |
|---|---|---|
| **TC-043** | Redeem a valid scoped link, then inspect logs, history, referrers and third-party requests | Correct restricted session; no secret in server URL logs/telemetry/referrers; cookie/CSRF settings verified; tokens stored hashed; generic preview |
| **TC-044** | G1/G2 submit same nickname; G2 tries editing G1; lose G1 session; replay own command | Resource/session authority controls editing; nickname grants nothing; own retry idempotent; recovery never grants another person's response |
| **TC-045** | Expire/revoke/rotate link while session remains and cleanup is delayed | Each fetch/mutation rechecks authority; old token/session cannot bypass revoked version; expiry enforced before TTL deletion |
| **TC-046** | Forward a valid bearer link to an anonymous session belonging to a blocked person | Product does not falsely claim identity restriction; owner can revoke/rotate or choose authenticated sharing; account block still denies friend access |
| **TC-047** | Vote/modify/none-works/close/finalize poll; submit two finalizations concurrently | No response differs from none works; authorized latest vote counted once; one final result; post-close rules enforced; voters do not become confirmed participants |
| **TC-048** | Intersect explicit availability with boundaries/time zones, unknown calendar gaps and revoked audience | Deterministic authorized intersections only; adjacent ranges handled correctly; unknown never becomes free; private source data absent; match is not RSVP |
| **TC-049** | Preview/download a card; switch theme; test unsupported native share capability | Card contains exactly approved fields; Thai legible; explicit downloadable-image and separate copy-link paths; no secret/private backdrop in image or public metadata |
| **TC-050** | Open/dismiss native share sheet; copy link; recipient opens and responds | Record share intent separately from actual recipient action; UI/analytics never claim a sent invitation merely because a share sheet opened |
| **TC-051** | In P6 share/import a routine with private notes, addresses, participants and completion in source | Sanitization preview excludes sensitive fields by default; recipient independently previews/private-copies with fresh identity; no grants, reminders enabled silently or ongoing source link |

### F. UX, security, operations and commercial controls

| ID | Action/setup | Required observable result |
|---|---|---|
| **TC-052** | Use core screens at 320 px and representative 360–430 px widths; long Thai/English strings and text scaling | No page-wide horizontal overflow or clipped critical controls; labels/dates readable; Thai copy is not an inaccessible icon-only substitute |
| **TC-053** | Inspect both themes and every interactive/error/disabled state against design contrast requirements | Normal text reaches 4.5:1, qualifying large text 3:1; relevant UI boundaries/focus states meet 3:1; unsupported palette pairs avoided; meaning never color-only |
| **TC-054** | Complete create/edit/reschedule/share with keyboard and without dragging; inspect touch targets | Logical focus order, no trap; non-drag alternative; product target 44×44 CSS px for primary actions; documented spacing/standard exceptions evaluated |
| **TC-055** | Use screen reader, errors, modal open/close, reduced motion and forced-colors settings | Names/roles/status announcements understandable; focus restored; validation associated with fields; animations not essential; visible focus remains |
| **TC-056** | Install/reopen PWA; go offline; update while editing; inspect SW/CDN caches | Static shell works as declared; private/shared API responses absent from caches; update preserves unsaved work and checks schema compatibility; install instructions match observed browser |
| **TC-057** | Trigger failures, share links, push and analytics; inspect payloads at each logging layer | No titles, private notes, precise location, raw capability URL, session token or push endpoint in analytics/logs; diagnostics and legally classified traffic logs remain separate |
| **TC-058** | Submit hostile text/imports; simulate CSRF/CORS abuse where relevant; scan built assets/dependencies | No executed free text, unauthorized cookie action or exposed privileged key; dependency/secret issues reviewed with evidence; no claim of complete security from a scanner |
| **TC-059** | Request account deletion, retry after interruption and advance test clock through approved retention periods | Access revoked first; ordinary private payload including command/results cleaned within measured seven-day target; opaque replay records contain no planner payload and expire under the proposed 35-day rule; narrow restore/log/tax exceptions are separately justified; processor follow-through recorded |
| **TC-060** | Pause social/reminder service; trigger quota/budget alert; exercise support and recovery procedure | Founder can limit affected operations; private data/export retained; users see truthful status; alert vs applicable spend-cap behavior verified; escalation/contact reachable |
| **TC-061** | Generate known synthetic funnel events with retries and distinct identities | Denominators match BUSINESS_STRATEGY; no duplicate conversion; guest response differs from planner activation; monthly/annual amounts normalized correctly; no private-data telemetry |
| **TC-062** | Review actual enabled scope before outside-user collection and exercise any applicable identity/logging controls | Age/basis/vendor/transfer/provider/notices/complaint decisions have dated evidence; required controls have executed results rather than only a classification note; unresolved gate blocks affected capability; no AI-generated legal clearance |
| **TC-063** | In P6 verify signed billing events, duplicate/out-of-order updates, forged event and deleted account | Server authority controls entitlement; latest valid lifecycle wins; no duplicate charge/entitlement; failure safely recorded; old billing event cannot recreate account |
| **TC-064** | In P6 exercise renewal disclosure, cancellation, failed payment, refund, downgrade and export | Behavior matches agreed offer/terms; no misleading paid success; cancellation accessible; data/export preserved; refund and entitlement policy explicitly applied |
| **TC-065** | Exceed page/window/rate/payload limits; attempt costly unbounded list/expansion | Server enforces bounds without private leakage; actionable rate error and safe retry; no full-store scans or unrestricted listeners; cost consequences measured |
| **TC-066** | Backend unavailable during planning, publication, RSVP, deletion and revoke | Local acknowledged plan remains usable; online mutation is visibly unsent/failed; never show confirmed/revoked/deleted on a failed server command |
| **TC-067** | Restore a backup predating deletion/revocation, including one beyond the ordinary replay-metadata lifecycle | Restore protection covers the actual recoverable-backup horizon; reject unsafe restore until later deletions/revocations/epochs are reapplied; no resurrected account/link/jobs; finite backup and suppression-ledger expiry match documented settings |
| **TC-068** | Audit build and release report against actual artifacts/results | Every advertised feature maps to implemented scope and evidence; mocked/unrun/manual tests visible; production launch/spend not inferred from document completion |

### G. Visual verification supplement (Addendum v1.1 — `VI-01`–`VI-08`)

These checks supplement `DS-01–08` and `YP-21/22` without renumbering `TC-001–068`. Record actual `PASS` / `FAIL` / `NOT RUN` / `BLOCKED` results (with browser, viewport and theme) in `DEVELOPMENT_STATUS.md` only for touched surfaces.

| ID | Acceptance / expected evidence |
|---|---|
| **VI-01 — Utility dominance** | On populated Today, create/edit and date navigation remain immediate; no decorative hero or extra required input; no completion checkboxes, strikethrough or fading on scheduled timed/all-day items or unscheduled task rows (U-20); derived gaps and durations remain accurate. Verify with narrow-viewport screenshots and interaction checks. |
| **VI-02 — Visual coherence** | Any authored scene has an identifiable subject following shared palette/geometry grammar; surface + illustration + CTA follow one dominant hue, neutrals and at most one subordinate accent by default (record deliberate exceptions). No enlarged generic icon, repeated decorative card or ornamental emoji. |
| **VI-03 — Accessibility** | Decorative SVG hidden from accessibility tree (`aria-hidden="true"`), informative scenes provide localized text/name; controls/focus order/status semantics intact; light/dark contrast and forced-colors fallback checked where supported. |
| **VI-04 — Responsive** | 320/360/430 px, desktop, enlarged text, Thai/English; no horizontal overflow or obscured action/focus target; full utility without SVG. |
| **VI-05 — Motion** | `prefers-reduced-motion` yields static equivalent without delaying actions; success visuals appear only after actual acknowledgement. |
| **VI-06 — Performance/offline** | Production build succeeds; record asset/chunk size delta when art is added; no heavy library or third-party image fetch; local static assets obey tested offline policy; no private data cached. |
| **VI-07 — Privacy/asset provenance** | No private data or raw user SVG in generic assets; exports use approved fields only; authored scene provenance recorded; mascot absent until `D-ASSET` is cleared. |
| **VI-08 — Regression and phase scope** | Affected functional/persistence/recurrence/privacy cases rerun; no out-of-scope features or dependencies; visual work never weakens release gates. |

## 5. Requirement traceability

This matrix locates the tests; it does not claim execution. Later phases add contexts to existing cases instead of inventing a second definition of the requirement.

| Requirement | Tests | First relevant phase |
|---|---|---|
| YP-01 | TC-001, TC-006, TC-052, TC-054 | P1 |
| YP-02 | TC-001, TC-002, TC-015 | P1 |
| YP-03 | TC-003, TC-042 | P1 |
| YP-04 | TC-004 | P1 |
| YP-05 | TC-012, TC-013, TC-014 | P2 |
| YP-06 | TC-015, TC-017, TC-018 | P0/P2 |
| YP-07 | TC-015, TC-016, TC-019 | P2 |
| YP-08 | TC-005, TC-013, TC-020 | P1/P2 |
| YP-09 | TC-006–011, TC-020 | P1 |
| YP-10 | TC-027–033, TC-040 | P0/P3 |
| YP-11 | TC-021, TC-022, TC-025, TC-026 | P3 |
| YP-12 | TC-022–025, TC-059, TC-067 | P3, selected A |
| YP-13 | TC-034, TC-035, TC-041, TC-042 | P4 |
| YP-14 | TC-035, TC-036, TC-046 | P4 |
| YP-15 | TC-037, TC-038 | P4 |
| YP-16 | TC-039–041 | P4 |
| YP-17 | TC-043–046 | P5 |
| YP-18 | TC-047 | P5 |
| YP-19 | TC-048 | P5 |
| YP-20 | TC-049–051, TC-057 | P5/P6 |
| YP-21 | TC-052–055 | P1 onward |
| YP-22 | TC-027, TC-031, TC-056 | P1/P3 |
| YP-23 | TC-021, TC-024–026, TC-034–036, TC-043–046, TC-057–059, TC-062, TC-067 | P0 onward |
| YP-24 | TC-060, TC-065–068 | P3 onward |
| YP-25 | TC-050, TC-057, TC-061 | P4 onward |
| YP-26 | TC-063, TC-064 | P6 |

Design acceptance DS-01–DS-08 is covered by the relevant flow cases plus TC-052–056. Legal/security acceptance LS-01–LS-08 is covered by TC-021, TC-026, TC-035, TC-043–046 and TC-057–068 as applicable. Consult their authoritative definitions rather than treating a cross-reference as evidence of compliance.

## 6. Real-device reminder qualification

Record current OS/browser versions at execution. Candidate launch-support matrix: Android Chrome in browser and installed mode; iPhone Safari in browser and Home Screen mode; desktop Chrome/Edge for planning, with push support qualified separately. Other browsers may support planning without a reminder promise. A device lab or emulator result is labeled accordingly; at least a physical Android and iPhone are needed before claiming the intended cross-platform mobile behavior.

| Scenario | Evidence to capture | Contract check |
|---|---|---|
| Open, hidden, closed app | Due time, worker dispatch, provider acceptance, observed display, interaction | Distinguish each stage; do not derive display from acceptance |
| Locked phone / low power | OS state and observed result | Record suppression/delay; no universal timing promise |
| No connection at due time, then reconnect | Connectivity interval, expiry, any delayed display | No exact offline alarm claim; stale alerts dropped where controlled |
| Permission denied/revoked | Actual OS/browser setting and application state | Honest failure/remedy and no silent re-enable |
| Reschedule/cancel near due time | Schedule/job revision and observed display | Suppress still-controlled old intent; acknowledge already handed-off race |
| Subscription expires / device changes | Endpoint retirement and routing revision | No phantom enabled state or unintended second-device routing |
| Browser/OS restart and app update | Installation/session state and version | Reconcile capability; no reliance on persistent foreground timers |
| Selected A beyond one reminder horizon | Authorized cloud rule, replenishment cursor, job bounds and device observations | Replenish while app closed; stop on withdrawal; unsynced private routine creates no server job |

Under selected D-REM A, choose and record the acceptable delay envelope for the advertised reminder use after real-device observations. If the founder's required behavior is not achievable, amend the platform or product promise; do not declare the test passed by weakening the visible wording alone. Limited successful trials do not establish a reliability percentage.

## 7. Business validation is separate evidence

Observe the five real planning behaviors and the two-person participation loop. Record task completion, confusion about privacy, repeat usage, duplicate-entry burden and support work. Ask about specific recent behavior rather than only whether the idea sounds attractive. The proposed cohort sizes and pricing are hypotheses in BUSINESS_STRATEGY, not statistically validated targets.

A software test can verify a counted event. It cannot prove demand, willingness to pay, viral growth, improved health or actual attendance. Do not mark a business assumption PASS because a button works.

## 8. Source and maintenance notes

Time semantics and provider limitations are supported by the official links in ARCHITECTURE. Accessibility targets refer to [WCAG 2.2 contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) and [target-size minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html); the 44 px product target is a design choice, not a claim that WCAG AA always requires 44 px. Security verification uses [OWASP ASVS](https://asvs.owasp.org/) as a reference, not certification.

When a requirement, platform promise or data scope changes, update the mapped cases and expected outcomes before claiming the new behavior. Re-run only the affected risk suites and required release gates; preserve evidence for the exact shipped version.
