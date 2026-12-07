# Yompaa Master Specification v3.0 — Product Requirements

**Version:** 3.0.1 · **Reviewed:** 2026-11-26, Asia/Bangkok  
**Status:** Decision-resolved specification: D-REM=A and D-SYNC=A are selected. Implementation and release still require the relevant phase evidence and remaining launch gates.  
**Implementation:** New codebase; no implementation or application test is certified by this document.

## 1. Purpose, authority and reading order

Build a personal daily planner that lets an owner deliberately make selected existing activities visible and joinable by friends. The founder uses TimeTune successfully for time blocks, templates, routines, reminders and categories. His stated unmet need is that friends do not know about activities they could join. That is the problem to validate; a general life-management problem has not been demonstrated.

This specification consolidates LinkTime v1.0–v2.0, Yompaa v2.1–v2.3 and subsequent decisions as described in the available conversation and retrieved decision context. The original versioned PRD files and source code were not independently audited line by line. This specification replaces conflicting earlier instructions. The latest explicit founder decision takes precedence. Historical assistant suggestions are not retrospective approvals. The old project may inform research but must not supply the new codebase or live data automatically.

| Document | Sole authority for | Read when |
|---|---|---|
| `PRD.md` | Product decisions, scope, requirement IDs and acceptance outcomes | First; before every phase |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Domain model, recurrence, persistence, APIs and technical invariants | Before data or behavior changes |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Brand tokens, components, copy and interaction patterns | Before interface work |
| [BUSINESS_STRATEGY.md](BUSINESS_STRATEGY.md) | Market hypotheses, experiments, distribution and revenue | Before growth or paid work |
| [LEGAL_SECURITY.md](LEGAL_SECURITY.md) | Threat controls, legal applicability questions and release gates | Before data collection/sharing |
| [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) | Phase boundaries and release sequence | Before starting a phase |
| [TEST_PLAN.md](TEST_PLAN.md) | Test cases, traceability and evidence requirements | Before claiming completion |
| [AI_DEVELOPMENT_RULES.md](AI_DEVELOPMENT_RULES.md) | Coding-agent scope, evidence and change discipline | Every development session |
| [INITIAL_DEVELOPMENT_PROMPT.md](INITIAL_DEVELOPMENT_PROMPT.md) | Initial execution request; does not override specifications | Once when starting the new project |

`MUST` describes an in-scope acceptance requirement. `SHOULD` describes a default that may be changed with a recorded reason. A future requirement is not authorization to implement it now. In case of conflict, do not silently select the least restrictive document: record the conflict and resolve the affected work.

## 2. Decision provenance

### 2.1 Explicit founder decisions and preferences

| ID | Decision/evidence from the conversation | Consequence |
|---|---|---|
| U-01 | Initial audience D: general friend groups | Product must not require a profession or life stage; initial marketing can test a narrower segment |
| U-02 | Product direction C: personal planning plus social connection | Preserve both capabilities |
| U-03 | Personal Planning C: Progressive Hybrid | Simple first use; deeper planning is optional |
| U-04 | Style C: Modern & Fun | Contemporary, friendly, readable; not an enterprise work dashboard |
| U-05 | Business C: Dual Engine | Free core and optional paid personal/organizer value; prices are not confirmed |
| U-06 | Brand B: unified Yompaa product | PWA, Interactive Web and LINE are channels; no immediate infrastructure merger |
| U-07 | Wants personal scheduling/time blocks primary, free-time sharing secondary | Today is the primary planning surface |
| U-08 | Uses TimeTune; friends are unaware of joinable existing activities; no other stated complaint | Do not invent dissatisfaction with TimeTune or require full competitive feature parity |
| U-09 | Uses block, template, routine, reminder, category | All five remain core; technical limitations must be surfaced, not hidden by removing reminders |
| U-10 | Sharing C: per-activity control plus configurable preferences | Category suggestions and activity overrides; affirmative publication remains necessary |
| U-11 | Current instruction: new codebase, legacy reference only | Supersedes earlier in-place migration instructions; no legacy feature counts as implemented |
| U-12 | Solo operator; growth and sustainable revenue matter | Avoid simultaneous products and labor-intensive operations |
| U-13 | Original platform request is PWA | Web remains the starting platform; the selected online-reminder promise requires device qualification |
| U-14 | Newer visual preference: white background, dark mode; Electric Pop `#BBF500`, `#0047FF`, `#FF7800`, `#925B38` | Supersedes the earlier assistant's purple palette proposal |
| U-15 | Canonical spelling Yompaa; capybara with orange and sprout/leaf concept | Preserve concept; final artwork, rights and domain ownership remain unverified |
| U-16 | Eight English Markdown specifications plus initial prompt; ask before material unknown decisions | Record material choices and retain their provenance |
| U-17 | Founder selected Reminder A on 2026-11-26 | PWA with best-effort online Web Push; no exact offline-alarm promise |
| U-18 | Founder selected Cloud A and asked for the recommended initial approach on 2026-11-26 | Private planner cloud sync is available by explicit user opt-in; local-first build sequencing is the implementation recommendation |
| U-19 | Founder visual direction on 2026-11-27 (Addendum v1.1, superseding v1.0): **Playful Minimalism × Custom Geometric SVG Illustrations × Intentional Color Blocking** and **Functional Core, Playful Surroundings**; explicitly rejected visually crowded multi-hue combinations | Keep the daily planner quiet and utility-first; apply restrained color hierarchy in expressive contexts; keep `D-ASSET` OPEN (no final mascot/artwork clearance); no changes to business model, privacy, `D-REM=A`, `D-SYNC=A` or YP IDs |
| U-20 | Founder planner-presentation direction on 2026-11-27: Today daily schedule must emphasize planning time, not a checklist/to-do list | Remove completion checkboxes, toggles, strikethrough, fading and reserved checkbox columns from scheduled timed/all-day activities and unscheduled task rows; preserve stored completion history, time/gap semantics, task–activity linkage and backups; no Done/circle replacement or standalone-activity completion action; optional task-only completion/reopen in task details is an **E** implementation default |

U-14/U-15/U-19/U-20 are supported by supplied/retrieved conversation context and the founder-supplied color-blocking reference (used as visual direction, not licensed artwork). No final mascot asset was inspected for this package. The older Interactive experience's minimal demographic collection applies to that discovery channel; it does not establish account-age eligibility for the new planner.

### 2.2 Proposed baselines and unvalidated hypotheses

| Status | Examples | Treatment |
|---|---|---|
| E — engineering baseline | IndexedDB storage, stable occurrence keys, immutable template versions, server-acknowledged social writes, selected-weekday recurrence | Specific, testable proposed implementation rules; record material deviations |
| H — business/UX hypothesis | Thai-first market, working-adult acquisition segment, taglines, Plus 99/990 THB and Host 299/2,990 THB, conversion/retention targets | Test; never market as proven or label founder-approved |
| OPEN — material decision | Eligibility, live infrastructure cost ceiling, paid provider/offer, final brand assets | Do not implement the dependent commitment without resolution |
| DEFERRED — retained future scope | Advanced recurrence, calendar integration, routine sharing, Host automation, circles, Someday, recaps | Keep rationale and prerequisites; do not place fake working controls in the product |

Open to Join is the proposed mechanism for the founder-confirmed problem. Its approval workflow, capacity behavior and terminology are design decisions, not evidence that other customers want them.

### 2.3 Resolved contradictions and supersession

| Earlier direction or claim | v3.0 resolution |
|---|---|
| Social dashboard first; later planner first | Personal Today timeline first; friends' plans remain reachable in one navigation step |
| Several historical PRDs remain simultaneously primary | This PRD owns product scope; topic documents own implementation detail |
| Rename/preserve legacy implementation | New implementation only. Archive/reference legacy separately; no production migration is part of this task |
| One system means one physical record | One editable logical schedule; necessary privacy-safe projections and device caches are allowed |
| All templates/recurrence should be premium | Basic reusable planning must be viable; exact commercial limits remain H |
| Category presets imply publication | Presets suggest; explicit owner confirmation publishes selected occurrences only |
| PWA is equivalent to a native alarm app | Unsupported. Reminder capability and user promise depend on D-REM and real-device evidence |
| Cloud/Google sign-in automatically moves the local calendar | Prohibited. Identity, private synchronization and social publication are separate actions |
| 18+, then 20+, presented as settled eligibility | Both were proposals; D-AGE remains open. No blanket statutory age claim |
| Several taglines, invented weights and revenue targets | One provisional tagline in design; no numerical priority scores treated as evidence |
| Legacy Phase 1B screenshot proves readiness | A reported legacy milestone only; neither source inspection nor live testing was performed here |
| No spending cap can exist in Google Cloud | Recheck actual service controls; alerts and supported spend caps are different mechanisms |

## 3. Selected architecture decisions and remaining launch gates

The initial package left two decisions open. On 2026-11-26, the founder answered Reminder A and Cloud A, asking which cloud approach was recommended for the beginning. This revision records both selections. The recommendation is to build P0–P2 locally, then add one opt-in private-cloud synchronization path and qualified online Web Push in P3. Product-level approval does not authorize uploading any individual user's workspace without their action, or provision resources, spend money or deploy the application.

| Gate | Decision or outstanding choice | Before dependent release/action | Work that can proceed |
|---|---|---|---|
| **D-REM — SELECTED A** | PWA with best-effort online Web Push and explicit limitations | Real-device qualification, tested scheduling lifecycle and an accurate supported-behavior statement | P0 feasibility and local planning; implement qualified delivery in P3 |
| **D-SYNC — SELECTED A** | Optional private planner cloud sync, with workspace preview and affirmative authorization | D-COST/vendor decisions and tested sync, isolation, deletion and recovery before external cloud use | P0–P2 local planner; one opt-in sync path in P3; deliberate social publication remains separate |
| D-AGE | Define initial pilot eligibility and legal basis; 18+/20+ not preselected | External account/guest launch | Synthetic prototype and internal testing |
| D-COST | Select service accounts, region, billing ceiling, operational owner/contact | Resource provisioning and live recurring spend | Emulator/local testing and cost worksheet |
| D-BILL | Select one paid offer, validated prices, provider, cancellation/refund/tax treatment | Live checkout or charges | Honest interest research with clear availability status |
| D-ASSET | Supply approved mascot files/licences; verify name/domain clearance | Claiming cleared brand assets or purchasing a domain | Text wordmark and neutral placeholder; do not invent mascot approval |

Web Push requires device/browser permission and cannot be specified as an exact offline alarm. Chrome's abandoned Notification Triggers experiment is not a production dependency. [Chrome platform notice](https://developer.chrome.com/docs/web-platform/notification-triggers). These limits define the selected D-REM A promise; choosing A does not establish measured delivery reliability.

The former B alternatives are **not selected**: a native/offline-alarm requirement and a product limited to local private planning plus minimal reminder metadata are retained only as historical options. Do not implement parallel platforms or reminder-upload modes. A later change requires a specific scope amendment.

**E initial delivery scope:** local-only planning and foreground cues remain available. Personal background reminders initially require an explicitly synced account workspace plus separate device/reminder authorization. An owner can still deliberately publish one safe occurrence from a separate local workspace without uploading the rest of that workspace. Publication notices use authorized publication data. A metadata-only reminder service for unsynced private routines is deferred. Cloud synchronization is not versioned backup; retain tested exports and recovery.

## 4. Product promise and scope

**Working proposition:** Plan your day once. Let selected friends join the activities you choose to share.

The first product should help a person build and reuse a daily schedule, adjust one day's plan, receive reminders under honestly documented conditions, and expose one activity to a chosen audience without revealing the rest of the calendar.

The app does not guarantee more friends, attendance, improved health, income or productivity. App opens are not proof of value. Activity completion is self-reported and does not measure actual time spent.

### 4.0 Product design philosophy (U-19 / Addendum v1.1)

**Functional Core, Playful Surroundings** (U-19 founder direction; implementation details in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) remain **E** engineering baselines, not final approved artwork):

- **Utility first & low friction:** Today, calendar, activity creation, tasks, recurrence, sync status and sharing permissions stay quick, quiet and readable. Preserve P1 minimal-input activity creation (title, selected date, start and synchronized duration/end first; optional details behind progressive disclosure), the continuous daily timeline with private derived unscheduled gaps, and checklist-free schedule/task-row presentation (U-20: no completion checkboxes, strikethrough or fading on scheduled timed/all-day items or primary unscheduled task rows; previously completed activities display normal readable titles and retain their stored history/intervals). Never gate saving behind art, color pickers or mascot settings.
- **Expressive surroundings & color restraint:** Reserve stronger brand personality and intentional color blocking (default **E** rule: one dominant brand hue + neutrals + zero or one subordinate accent) for genuine empty/intro states, selected social moments, public surfaces and approved share cards—never crowding populated daily planning views.
- **Quiet productivity & honest scope:** Unscheduled gaps are private quiet space, not social availability or productivity guilt. No gamified pressure, mandatory tutorial, runtime AI-generated artwork or per-save confetti. The business model, privacy architecture, `D-REM=A`, `D-SYNC=A`, `D-ASSET` (OPEN), local-first sequencing and legal gates remain unchanged; visual polish is not a paid offering or proven retention claim.

### 4.1 Core versus staged capabilities

| Release scope | Included | Evidence required |
|---|---|---|
| Owner-use planner, P1–P3 | Blocks, categories, templates, selected-weekday routines, occurrence edits, reminders under selected contract, durability and export | Founder can perform the five TimeTune behaviors; no claim of parity until device testing |
| Differentiated closed beta, P4 | Above plus mutual friends, explicit shared occurrence, request/approval, linked participant view, update/cancel/revoke | Complete two-account journey and privacy tests; applicable launch gates resolved |
| Sharing expansion, P5 | Scoped guest link/response, cards, simple date poll, explicit availability and basic matching | Guest controls and legal applicability assessed; meaningful repeated use |
| Distribution/paid validation, P6 | Sanitized shareable routines, focused public tool/content experiments, one validated paid offer | Real use, payment evidence, acceptable support/costs |
| Later, P7 | Advanced integrations/recurrence, circles, Someday, Radar, social battery, memories, broad international or native expansion | Concrete demand and affordable operations |

Quick Date Poll remains a planned growth requirement. Moving it behind a working Open-to-Join loop is sequencing, not deletion. Do not postpone the differentiated social slice indefinitely while adding planner extras.

## 5. Core journeys

### J1 — Plan without an account

Open Today → create a block from title or category → choose date/time → save privately → close and reopen → edit or complete it → export a backup. A rejected storage write must show failure, not a saved state. Explain device-only storage when it matters.

### J2 — Reuse a routine and change one day

Save a day as a template → preview application → select weekdays → inspect upcoming occurrences → move or skip one occurrence → verify the other weeks and history are unchanged. Changing a template does not silently rewrite already applied schedules.

### J3 — Let a friend join an existing plan

Owner opens Saturday workout → chooses allowed fields, specific friends and request-to-join → sees recipient preview → publishes → friend opens authorized plan and requests participation → owner accepts → friend sees a linked entry. Private surrounding blocks, notes and future routine are not disclosed.

### J4 — Change or withdraw a shared plan

Owner changes start time → reviews publication update → server acknowledges new schedule revision → approved participants are told they need to reconfirm. Cancellation/revocation prevents future authorized retrieval. Already viewed or saved information cannot be recalled. Offline edits are visibly pending for other people.

### J5 — Receive an invitation without adopting a planner

Recipient opens a scoped link → sees only permitted details → responds with a scoped guest identity if supported/cleared → changes their own response using the same session → optionally creates an account after value. A response is not consent to upload a calendar or contact list.

### J6 — Connect an account without hidden data migration

Sign in → local-only workspace remains distinct → explain optional private-cloud sync for this workspace → owner previews an import/upload → explicit confirmation → resumable, deduplicated operation → show acknowledged sync status. Never match accounts using nickname alone.

## 6. Canonical functional requirements

Each ID is stable across documents. Detailed test procedures are in TEST_PLAN; schema and state transitions belong in ARCHITECTURE.

### 6.1 Personal planning

| ID | Requirement | Observable acceptance outcome | Phase |
|---|---|---|---|
| **YP-01** | Today agenda and weekly navigation are primary | Owner reaches today/tomorrow/selected day, sees ordered times and current context without horizontal page overflow; no social account required | P1 |
| **YP-02** | Create, edit, reschedule and delete timed/all-day/overnight blocks | Required title may come from a selected category but is editable; end follows start; cross-midnight date explicit; no silent truncation; conflicts warn without arbitrarily banning overlaps | P1 |
| **YP-03** | Custom categories with icon/color/duration/reminder and sharing suggestions | New activity snapshots applicable defaults; changing defaults does not mutate existing activities or broaden audiences; explicit instance override wins | P1 |
| **YP-04** | Lightweight unscheduled tasks and optional completion | Unscheduled tasks appear cleanly without checklist checkboxes and can be scheduled into a block (`ลงตาราง`); task links to its scheduled block and can return to unscheduled state when the block is deleted; optional task-only completion/reopen (secondary detail action, **E** default) updates one logical task without crossing out or hiding scheduled timeline items; attendance and elapsed time are not inferred | P1 |
| **YP-05** | Versioned reusable day templates and starter examples | Save/edit/duplicate template; preview adding to existing day; choose skip or explicit overlap; cancel changes nothing; existing schedules are not overwritten | P2 |
| **YP-06** | Limited daily and selected-weekday/weekly recurrence | Deterministic bounded expansion, start/end controls and stable occurrence identity; no infinite future document creation; supported subset stated | P2 |
| **YP-07** | Single-occurrence and bounded future-series edits/skips | Move this Wednesday across a view/month boundary without changing identity or showing two copies; future split preserves history; initially allow bulk edits only for unshared future segments without affected materialized/pinned exceptions; otherwise preview and safely block or offer a tested explicit detach-preserve operation | P2 |
| **YP-08** | Copy/duplicate activities or a day safely | New copies have fresh IDs, no participants/completion/share grants, and remain private; retry of same apply command produces no duplicates | P1/P2 |
| **YP-09** | Durable local storage, versioned export/import, truthful failures | Close/reopen and backup round trips preserve owned history, exceptions and internal relationships; local restore validates before atomic apply and restores no external grants; separately approved cloud migration uses visible resumable batches; quota/eviction risks visible; local storage is not a backup | P1 |
| **YP-10** | Category/instance reminder settings and truthful lifecycle under D-REM | Can enable/disable/start/before-start; permission failures visible; server acknowledgement changes future dispatch eligibility; offline edits remain visibly pending and cannot retract a server-scheduled reminder; show the last acknowledged revision and any scheduling problem; initial personal background delivery requires an opted-in synced workspace plus device/reminder authorization; no foreground timer presented as background capability; device outcomes recorded | P0/P3 |

“Entire series” editing may be offered only when historical and shared-instance effects are explicit. Supporting `this occurrence` and the stated safe subset of `this and future` correctly is required before adding a broad destructive series action. The initial bulk-edit restriction protects modified/completed/skipped occurrences and published references from silent identity loss; it must be visible, not presented as unrestricted future editing. A blocked operation still allows individual edits. Basic recurrence and reusable templates must not depend on paid access during validation. For an opted-in account workspace, the server replenishes a bounded reminder horizon from authorized cloud recurrence data. Unsynced private routines do not create server jobs; show foreground-only capability instead of silently uploading their timing. A message already handed to a push provider may race with cancellation.

### 6.2 Accounts, privacy and participation

| ID | Requirement | Observable acceptance outcome | Phase |
|---|---|---|---|
| **YP-11** | Optional account, distinct local/private-cloud/social permissions | Sign-in alone sends no pre-existing local planner; selected upload has preview and explicit confirmation; D-SYNC remains enforced | P3 |
| **YP-12** | Opt-in revisioned private synchronization under selected D-SYNC A | Concurrent edit conflicts shown, stale deletions not resurrected, retry idempotent, user-switch isolation; server-issued replay epoch/lease expires automatic replay after at most 30 days and then requires rebase/review; local-only workspace remains separate and is never automatically enrolled | P3 |
| **YP-13** | Private, busy-only and permitted-detail views; per-occurrence publication | Private view grants no recipient access; busy-only includes interval and neutral label only; API rejects participation for either view; category changes/template apply never publish | P4 |
| **YP-14** | Mutual friendships, remove/block/report | No one-sided friend access; blocked identities cannot use friend authority; report accessible; bearer-link limitation explained and link can be revoked | P4 |
| **YP-15** | Open to Join with request/approval/withdraw/remove and optional capacity | Approval required by default; retries don't create another request; concurrent final-seat requests cannot overfill; requester cannot approve themselves | P4 |
| **YP-16** | Shared schedule revisions, reconfirmation, cancel and revoke | Participants reference one published schedule; material public time/date interpretation or location change requires reconfirmation; old-revision requests cannot be approved into confirmation until requester reconfirms; revocation enforced on fetch | P4 |
| **YP-17** | Scoped expiring guest links and secure own-response editing | Guest can act without mandatory signup only when release gates passed; can't edit another response; expired/revoked token rejected even before cleanup job runs | P5 |
| **YP-18** | Simple organizer-selected date/time poll | “None works” differs from no response; counts reflect current valid responses; closing/finalizing restricts changes; selecting a date doesn't RSVP voters | P5 |
| **YP-19** | Explicit availability and authorized deterministic overlap | Unknown remains unknown; half-open intervals; no access to private source through matching; matched availability does not imply willingness or attendance | P5 |
| **YP-20** | Scoped cards, safe previews and later sanitized routine sharing | Share preview shows exactly the allowed payload; generic metadata default; copy-link/download fallback; routine import later creates a private independent copy | P5/P6 |

For a shared activity, choosing who can see it and who can join are different settings. Enabling participation for private or busy-only views is invalid and rejected by the server. Every protected recipient action rechecks current access, applicable mutual friendship and block state; removing that authority releases associated reservations. Publishing a bearer link is an additional sharing decision; it is not automatically enabled by selecting “friends” and requires separate revocation if it remains valid.

### 6.3 Quality, operations and business readiness

| ID | Requirement | Observable acceptance outcome | Phase |
|---|---|---|---|
| **YP-21** | Mobile Thai UI, English-ready strings, light/dark themes, accessibility | Readable Thai, keyboard operation, status labels/icons, non-drag alternatives, contrast checks, no color-only meaning | P1 onward |
| **YP-22** | PWA install/offline/update behavior and capability disclosure | Supported standalone install tested, static shell cached, no private network responses in SW cache, safe update doesn't discard unsaved work | P1/P3 |
| **YP-23** | Privacy/security/rights/vendor/retention controls | Authorization negative tests, deletion workflow, safe logs, report handling and applicable legal gates completed before relevant release | P0 onward |
| **YP-24** | Cost bounds, errors, recovery and self-service support | Pagination/limits, structured redacted errors, recovery drill, founder contact/runbooks; budget alerts not treated as universal caps | P3 onward |
| **YP-25** | Minimal analytics with defined denominators | App open, planning action, share intent, guest response and paying account differentiated; no titles/locations/tokens or hidden local data transmission | P4 onward |
| **YP-26** | Future validated billing/entitlements/cancellation | One chosen paid pilot only, trusted webhook state, idempotent updates, visible renewal/cancel/refund rules, user data remains exportable on downgrade | P6 |

## 7. Non-negotiable behavioral invariants

1. Empty space is unscheduled, not automatically available. Shared plans are not automatically joinable. Poll votes are not attendance.
2. Personal defaults are private. Recurrence creates private occurrences; category preferences never authorize future publication.
3. Template application, copying and importing a shared template never inherit external access, guest tokens, participants or completed status. Validated restoration of an owner's personal backup and an explicitly approved local-to-cloud migration preserve owned completion history and recurrence exceptions, with internally consistent identifiers or reference remapping. Neither operation automatically restores live sharing authority, guest credentials or participant access.
4. One logical activity can have safe projections. Participants must not edit separate copies of the host's time.
5. Server acknowledgement is required before “shared,” “withdrawn,” “revoked” or “confirmed” success. Local drafts may be saved offline with a distinct pending state.
6. A blocked account cannot regain friend access. An anonymous recipient of a still-valid bearer link cannot be identified reliably as that account.
7. Reminder dispatch acknowledgement is not proof of device display. No missing-network guarantee or native-equivalence marketing.
8. A request to delete/revoke must invalidate access before asynchronous cleanup. Cached screenshots and downloaded images cannot be recalled.
9. No real planner content in AI prompts, telemetry, error traces or public metadata by default.
10. Network/account failures must not erase a valid local workspace or silently show another account's data.

## 8. De-scoped and deferred work

| Item | Decision and rationale | Return trigger |
|---|---|---|
| Internal chat, public feed, stranger discovery | Excluded from early product; adds moderation with little evidence for stated pain | Separate validated need and operating capacity |
| AI coach/generative recommendations | Excluded; existing deterministic domain solves present job | Proven benefit and accepted cost/privacy change |
| Native app | Not part of selected D-REM A | Measured PWA limitations and a new explicit platform decision justify reconsideration |
| Calendar synchronization | Deferred, not promised as built | Users demonstrate duplicate-entry burden; provider/security review |
| Full recurrence grammar, complex holidays/shift cycles | Deferred | Supported daily/weekly subset is inadequate for actual users |
| Public routine marketplace and creator payments | Excluded early | Sanitized sharing demonstrates demand first |
| Social Battery, Someday, Circles, Radar, Memories | Retained backlog | Core planner and participation repeat usage established |
| Complex organizer ticketing/payouts | Excluded | Separate legal/business model approval |
| Broad multi-channel backend merger | Deferred | Identity/linking use case proven; no automatic LINE identity linkage |
| Full admin analytics console | Deferred | Start with small aggregate operations view and real incidents |

### Existing Interactive channel reference

Earlier founder-approved discovery experience: a mobile-first, no-signup interaction of approximately 1–3 minutes, following nickname → activities → mood → activity selection → bucket-list item → blockers → friend-count threshold → result. That experience should not request age, gender, province, occupation or personality fields. Preserve this as a deferred channel reference; it does not require rebuilding or integrating the Interactive experience during the new planner's P0–P5 work. Its minimal demographic collection does not determine the eligibility or legal requirements of a separate planner account or guest action. No existing channel integration is certified by this package.

## 9. Validation and completion definition

The founder is Customer Zero, not a representative market sample. First compare the five actual planning behaviors with his existing routine using synthetic or ordinary non-sensitive test content. Preserve TimeTune as a fallback while reminders remain unqualified; switching tools is not a prerequisite for honest feedback.

Then test with a small group of individual planners and friend pairs: can a friend discover and join a real permitted activity without additional manual coordination inside Yompaa? Measure invitations that result in confirmed planning separately from meetings reported to have occurred.

Business hypotheses and sample-size limitations are owned by BUSINESS_STRATEGY. No acquisition, revenue, legal or production success is established by these documents.

Each phase is complete only after its test evidence, unresolved issues, relevant decision statuses and manual-device limitations are recorded in the project's future `DEVELOPMENT_STATUS.md`. Do not mark inherited requirements “done” because Gemini said so in an old chat.

## 10. Source and evidence notes

- Product provenance: explicit user messages summarized in section 2; latest available Yompaa visual context distinguishes preference from final asset approval.
- Platform capability: [Chrome Notification Triggers status](https://developer.chrome.com/docs/web-platform/notification-triggers), reviewed 2026-11-26. The page contains historical experimental examples; the cessation warning governs this specification.
- Detailed technical source ledger: ARCHITECTURE. Design standards: DESIGN_SYSTEM. Legal authority/applicability: LEGAL_SECURITY. Business-framework attribution: BUSINESS_STRATEGY.

**Next action:** use the revised initial prompt for the bounded P0 slice with D-REM=A and D-SYNC=A already recorded. P1/P2 remain local-first. P3 implements the selected cloud/reminder contract after its applicable resource, cost and release prerequisites; do not ask the founder to select A/B again without new material evidence.
