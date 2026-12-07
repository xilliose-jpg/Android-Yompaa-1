# Yompaa Master Specification v3.0 — Development Roadmap

**Version:** 3.0.1 · **Reviewed:** 2026-11-26, Asia/Bangkok  
**Status:** Proposed execution sequence; no application phase has been completed by producing these documents.  
**Authority:** This file owns phase names, sequencing and release boundaries. [PRD.md](PRD.md) owns scope and decisions; [TEST_PLAN.md](TEST_PLAN.md) owns test procedures and evidence.

## 1. Delivery principles

Build a new project from the specification. Keep the previous project separately available as a reference; do not replace it, connect its production resources or treat its reported progress as new-project evidence.

The smallest useful owner experience must preserve the five behaviors the founder actually uses: blocks, templates, routines, reminders and categories. The smallest differentiated product adds a complete selected-friend participation journey. A beautiful planner without the latter does not test Yompaa's distinguishing hypothesis.

Phases are dependency boundaries, not promised calendar deadlines. Work on one primary slice at a time. Run uncertain reminder and storage probes early, before polishing an extensive UI. Finish the relevant tests and operating controls before admitting external users; internal synthetic development can proceed while launch-specific questions remain open.

An AI agent may complete reversible work within its requested phase without repeatedly asking permission. A roadmap listing is not an instruction to build every phase automatically. The initial prompt authorizes the independent P0 work only. Later phase instructions should identify the next slice and retain the same scope controls.

## 2. Decisions and the work they block

The authoritative definitions are in the PRD. D-REM=A and D-SYNC=A are selected; this table records remaining implementation/evidence boundaries and unresolved launch choices.

| Decision/gate | Required implementation or remaining choice | Work that can continue |
|---|---|---|
| **D-REM — SELECTED A** | Qualify best-effort online Web Push in P3; no native/offline-alarm promise | P0 capability probes and P1/P2 local planner |
| **D-SYNC — SELECTED A** | Implement one opt-in private-cloud sync path in P3, with tested isolation/conflicts/deletion/recovery | P0 interfaces, P1/P2 IndexedDB and exports, safe publication contracts |
| D-STACK — E proposal | Selecting the implementation's runtime/dependencies; cloud-provider commitment before provisioning | Inspect actual AI Studio environment; explain and record the proposed simple stack |
| D-COST — OPEN | Provisioning a cloud project, scheduling services or other live recurring spend | Local emulators, an estimated cost worksheet and service-selection research |
| D-AGE — OPEN | Recruiting or collecting data from outside users in the beta | Synthetic tests and founder-only local use |
| D-ASSET — OPEN | Using unverified artwork or claiming brand clearance | Text wordmark and approved color palette |
| D-BILL — OPEN | Enabling checkout, subscriptions or real charges | Clear, non-deceptive interest research and sandbox billing design |

The initial sequence is local-first development, followed by selected A/A implementation. Do not build the former B alternatives as parallel modes. Local-only planning remains available; initial personal background reminders require an explicitly synced workspace and separate device/reminder authorization. Approved single-occurrence sharing remains independent of full private upload. Any future native/offline-alarm or metadata-only private-reminder mode needs its own justified scope amendment.

## 3. Phase sequence

### P0 — Decision resolution and feasibility

**Purpose:** Record the selected A/A contract, establish a trustworthy starting point and probe its actual feasibility before substantial implementation.

**Independent work authorized by the initial prompt:**

- Read all nine supplied files and produce a concise requirement/decision map. Verify the actual runtime rather than assuming that the editor preview equals the production environment.
- Create a minimal new React/TypeScript scaffold if supported by the actual environment. Implement a plain, accessible Today shell using the design tokens. Synthetic content must be visibly identified as demonstration data and removable.
- Define framework-independent schedule, template, recurrence, repository, publication and reminder interfaces. Avoid a generic framework that supports multiple speculative products.
- Implement a small executable time-domain proof: half-open overlap, original occurrence identity, one-occurrence override, bounded expansion, daily/weekly DST fixtures and template retry idempotency. It is acceptable to use an isolated test repository before durable P1 storage exists.
- Inspect browser storage and notification capabilities. Produce a manual-device protocol and record what can and cannot be observed from the development environment. A foreground demonstration must say that it is not a qualified background reminder.
- Create `DEVELOPMENT_STATUS.md` in the future code repository, listing decisions, files changed, commands run, observed results, blocked work and the next slice. Do not put secrets or private calendar data in it.

**Exit evidence:** The build/type check and implemented domain tests pass in the actual project; unsupported or unrun device checks are labeled; no private-cloud upload, resource creation, billing or production notification is enabled. D-REM=A and D-SYNC=A remain recorded as selected; unrun device checks and remaining resource/launch gates are reported accurately.

**Not included:** A complete planner, a live Firebase project, production authentication, a fake working social feed, checkout, old-code migration or automatic advancement through P1–P7.

### P1 — Durable local daily planner/categories/tasks/export/import

**Purpose:** Make a useful personal day survive ordinary browser use and failures.

**Scope:** YP-01–04, simple activity/day copies under YP-08, YP-09, foundational YP-21–23. Implement Today continuous chronological timeline (with visually quiet, non-persisted derived unscheduled gaps) and week navigation, minimal-input timed/all-day/overnight editing (title, date, start and synchronized duration/end first; optional details under progressive disclosure), overlap warnings, categories, lightweight tasks and completion. Store reminder preferences without falsely presenting delivery as enabled. Keep sharing controls absent or honestly unavailable until implemented.

Use transactional IndexedDB with workspace isolation and migrations. Implement versioned JSON export and validated import into a separate private workspace (excluding derived gaps). No cloud account is required. Offer non-drag editing, keyboard operation and the approved light/dark color system. Cache only the static PWA shell; handle unsaved work before applying an update. Visual work in P1 is limited to documentation guardrails, functional layout, typography and existing tokens—no SVG illustration scenes, mascot or animation work.

**Exit evidence:** Founder can create (including minimal title-only and short-gap capped creation), edit, duplicate, complete, export and restore an ordinary day; refresh/restart preserves it; interrupted writes and storage failure do not show false success; derived gaps recompute accurately across edits/tabs and never appear in backups; imported data do not create network traffic or external access. Test the basic mobile flow and keyboard path. Relevant tests: TC-001–011, TC-052–056 and applicable VI checks.

**Release boundary:** Founder/internal local use. Do not describe this intermediate phase as a complete TimeTune replacement or a qualified reminder product.

### P2 — Templates and bounded daily/weekly routines/exceptions

**Purpose:** Support repeat planning safely before connecting it to friends or remote jobs.

**Scope:** YP-05–08 and recurrence-dependent portions of YP-10. Add immutable template versions, application previews, selected-date application, daily/weekly routines, one-occurrence overrides, completion and skips. Provide explicit original-series time-zone behavior and bounded queries.

Implement “this and future” for unshared series while preserving history and individually pinned identities. When a bulk change cannot safely preserve an exception, block that operation with an actionable explanation; never discard the exception. Once social records exist, the affected published/pinned cases must use the restriction or preservation workflow defined in ARCHITECTURE.

**Exit evidence:** Repeating the same command creates no duplicates; intentionally applying twice requires a new preview; moving an occurrence preserves its identity; the following week's instance remains unchanged; DST and overnight fixtures pass. Template/routine copies and reusable-template imports contain no original participation, publication or completion; personal backup restoration preserves owned history under TC-008. Relevant tests: TC-012–020 and applicable storage tests.

**Release boundary:** Owner-use planning evaluation. Retain actual reminder limits. Do not add complex recurrence grammar, goal dashboards or calendar integrations before testing the differentiated social slice.

### P3 — Accounts, selected cloud scope and reminder qualification

**Purpose:** Add the minimum account and delivery infrastructure required by the chosen product contract.

**Entry decisions/evidence:** A/A are already selected; do not ask for them again. Resolve D-COST for the enabled services and record stack/provider/region and vendor data flows. External beta also requires D-AGE and the relevant legal/security gates; local emulators do not imply launch clearance.

**Scope:** YP-10–12, YP-22–24. Implement managed authentication, account/local workspace separation, explicit upload authorization, device-reminder preferences and deletion/export controls.

Implement selected D-SYNC A with one private mutation queue, revisions, idempotency, explicit conflicts and bounded stale replay. Keep local-only and synced workspaces separate. Test that sign-in alone sends no existing planner data and that each upload uses the approved previewed scope. Initial personal background reminders require the synced workspace; metadata-only uploads for unsynced private routines are deferred.

Implement selected D-REM A and qualify foreground/online Web Push behaviors against real devices. Add durable dispatch, server-side bounded-horizon replenishment from authorized cloud recurrence, stale-job suppression, current-revision checks and per-device reminder authorization. Local-only private routines retain foreground cues; explicitly approved publication notices use authorized publication data. No exact offline-alarm claim.

**Exit evidence:** Account switching cannot expose prior data; intended scope is visible before upload; applicable two-device conflicts/deletion tests pass; provider acceptance is distinguished from observed notification display; real-device limitations are documented. Test retention execution, recovery and cost controls. Relevant tests: TC-021–033, TC-056–060 and TC-065–068 as applicable.

**Release boundary:** A controlled account-enabled pilot only after legal/security prerequisites. No social launch merely because authentication works.

### P4 — Private friend Open to Join closed-beta vertical slice

**Purpose:** Test the original unmet need with the complete two-person interaction.

**Scope:** YP-13–16, YP-23–25. Implement mutual friendship, selected-recipient publication, permitted-field preview, request-to-join, organizer approval, withdrawal/removal, optional capacity, linked participant view, rescheduling/reconfirmation and cancel/revoke. Include in-app status notifications, report/block controls and support handling. Push is optional and remains subject to qualified capability.

Social writes require an online server acknowledgement. The UI must display unsent owner changes and the last published version accurately. Busy-only sharing cannot expose details or allow joining. New recurrence instances and new friends never silently broaden an approved audience.

**Exit evidence:** Complete owner/friend journeys on distinct accounts; direct unauthorized requests fail; simultaneous requests for the last place do not overbook; rescheduled approvals reserve capacity but require confirmation of the new revision; remove/block/revoke take effect without waiting for cleanup. Logs, previews and notifications disclose no private content. Relevant tests: TC-034–042, TC-057–060 and TC-061–062.

**Business checkpoint:** Observe the actual use of selected activities, not just praise for the UI. If friends rarely want to join, investigate the problem before adding more social features. Do not postpone this checkpoint to perfect a general planner.

### P5 — Scoped guest sharing/cards/polls/availability matching expanded beta

**Purpose:** Reduce recipient friction and support simple coordination after the core permission model works.

**Entry:** Resolve public guest identity/logging applicability and chosen method; implement proportionate rate limits, notices, retention and a reachable complaint process.

**Scope:** YP-17–20. Add expiring/revocable resource-scoped invitations, secure own-response editing, generic link previews, deliberate share cards with usable separate links, a simple date poll and explicit availability intersections. Use deterministic interval arithmetic. No private-calendar inference, automatic RSVP, stranger discovery or internal chat.

**Exit evidence:** Separate browser sessions cannot edit one another's replies; forwarding and revocation behave as disclosed; server expiry applies before cleanup; poll finalization is atomic and does not RSVP voters; an empty calendar remains unknown. Card/download and link-copy fallbacks work on declared target browsers. Relevant tests: TC-043–051, TC-057–062.

**Business checkpoint:** Distinguish a guest response from an activated planner. If users need a coordination tool without a daily planner, record that evidence as a potential strategy change rather than hiding it inside an engagement metric.

### P6 — Distribution experiments and one validated paid pilot

**Purpose:** Test sustainable revenue without launching two subscription operations simultaneously.

**Scope:** YP-20 routine sharing, YP-25–26. Test sanitized template/routine distribution and one manageable founder channel. Select either a Plus or Host pilot from observed demand; retain Dual Engine as the long-term direction. Agree the offer, price, provider, eligibility, tax treatment and cancellation/refund rules before real payment.

Use hosted checkout and server-verified entitlement events. Keep personal data exportable when a subscription expires. Do not claim that proposed THB prices are approved or that basic privacy and security require an upgrade. Validate support time, variable cost, paid conversion and cancellations alongside revenue.

**Exit evidence:** One actual offer is accurately represented; sandbox duplicate/out-of-order webhook, cancellation, downgrade, refund and recovery cases pass; consent and consumer text are ready; live charges require explicit launch authorization. Sanitized routine import remains a private independent copy. Relevant tests: TC-051, TC-061–064 and operational/security regression.

**Business checkpoint:** Expand only after paid value and founder workload are acceptable. A paid pilot is an experiment, not evidence of product-market fit.

### P7 — Deferred extensions

Advanced recurrence, calendar synchronization, Circles, Someday, Radar, social battery, memories, richer organizer tools, new jurisdictions, native expansion and deeper channel integration require a specific demonstrated problem and updated requirements. This list is not an implementation queue.

For each proposal, record evidence, expected benefit, operating cost, new data or legal exposure, simpler alternatives and what existing work it displaces. Reject additions that merely increase the appearance of product completeness.

### 3.1 Phase-aligned visual implementation sequence (Addendum v1.1 — E scheduling)

The functional P0–P7 gates and YP requirements above remain unchanged. Visual work is a small, bounded workstream inside each already-authorized phase—never a prerequisite that delays reliability or an authorization to build future phases early.

| Phase | Visual work | Explicit boundary |
|---|---|---|
| **P0** | Preserve theme/token foundation; record direction prospectively | No retroactive rebuild or claim P0 delivered illustrations |
| **P1** | Documentation alignment and restrained functional polish (minimal input, continuous timeline/derived gaps, existing tokens/typography) | No SVG illustration scenes, mascot, onboarding, animations or new UI dependencies |
| **P2** | Only after core template/routine reliability and tests pass: optional first small slice (at most 1–2 original local SVG scenes: Routine and optional Planning if an empty/intro state genuinely needs it) | Separate phase authorization required; may defer all art if P2 reliability needs work; no recurrence/time changes |
| **P3** | Reuse existing system where appropriate; prioritize plain copy and honest sync/reminder states | No decorative distraction in consent, conflict, error, deletion or reminder flows |
| **P4** | Optional single Connection scene in a real friend empty/confirmed state if useful | Authorized friend data only; art never implies availability, membership or confirmed attendance |
| **P5** | Share-card/invitation compositions and justified public-facing illustrations with deterministic export/fallback | No raw private timeline in cards; guest/legal gates unchanged |
| **P6** | Discovery/Rest scenes where justified for sanitized routine sharing, landing pages or free tools | No multi-channel redesign, asset generator or premium-theme paywall |
| **P7** | Expand only from observed user/brand value and feasible operations | Not an automatic implementation queue |

## 4. Definition of ready and done

**Ready for a slice:** The relevant YP IDs, one observable user outcome, decision dependencies, data consequences, test cases and rollback approach are understood. Use synthetic fixtures. Clarify only material unresolved choices; choose routine implementation details consistently with the specification.

**Done for a slice:** The user flow is real, persisted where required and connected to the intended authority; meaningful tests were run and recorded; failure/empty/loading/offline states are handled; no secret/private data leaks; accessibility is checked for touched controls; documentation and `DEVELOPMENT_STATUS.md` reflect actual behavior. An unrun test is not a pass.

**Ready for release:** The phase's launch gates are closed with evidence; critical/high defects affecting data loss, unauthorized access, participation correctness or the advertised reminder promise are fixed; selected-device support is documented; the founder can recover, limit cost and handle support. A local build result alone does not satisfy this gate.

## 5. Solo-founder operating cadence

Keep one current phase and one primary outcome visible. Separate product defects from feature requests. Prefer a narrowly scoped fix and a reproducing test over a rewrite. Record support time and costly manual interventions; recurring work is a product/operations signal.

Before each external release, review only changed surfaces plus relevant regression tests; avoid an indiscriminate full retest for a harmless text change. Before schema/auth/publication/reminder changes, rerun their high-risk suites. Preserve rollback compatibility and deletion barriers.

No duration, staffing level, monthly spend, service-level guarantee or revenue outcome is promised by this roadmap. Use evidence from each phase to estimate the next. The product's success criterion is repeated useful planning and voluntary participation at a manageable cost, not completion of the entire backlog.

## 6. Source and evidence boundary

Platform facts and provider capabilities are sourced in ARCHITECTURE; legal applicability is sourced in LEGAL_SECURITY; business frameworks and assumptions are sourced in BUSINESS_STRATEGY. The phase sequence and gates here are proposed Yompaa execution decisions, not external empirical claims. Recheck changing platform and regulatory sources before the affected external release.
