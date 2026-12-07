# Yompaa — Technical Architecture v3.0

**Revision:** 3.0.1 · **Decision update:** 2026-11-26, Asia/Bangkok. D-REM=A and D-SYNC=A selected.

**Status:** Review-ready specification; no application implementation or device testing is claimed.  
**Evidence checked:** 26 November 2026, Asia/Bangkok.  
**Authority:** This file owns proposed technical contracts, persistence and synchronization semantics. Product scope and decision status belong to [PRD.md](PRD.md); sequencing belongs to [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md). Security and legal obligations belong to [LEGAL_SECURITY.md](LEGAL_SECURITY.md); executable evidence requirements belong to [TEST_PLAN.md](TEST_PLAN.md).

## 1. Architectural decisions and unresolved gates

Yompaa is a **new implementation**. The previous LinkTime project is a reference only. This specification does not authorize copying its data, credentials, infrastructure configuration or implementation claims.

Implementation details below are **engineering proposals (E)** unless explicitly marked as user-selected. The A/A product choices do not imply prior approval of a particular framework or provider:

| Decision | Proposed treatment | Commitment boundary |
| --- | --- | --- |
| Application | React + TypeScript, responsive PWA, Node.js modular monolith | Verify generated runtime before selecting dependencies |
| Local persistence | IndexedDB through a small repository adapter | Implement durable personal planner first |
| Cloud candidate | Firebase Authentication and Firestore behind the Node API | D-STACK is proposed; no provisioning during this documentation task |
| D-REM | **SELECTED A:** PWA foreground cues plus optional best-effort online Web Push | User selected A; device qualification required before any delivery claim |
| D-SYNC | **SELECTED A:** explicit opt-in private planner cloud sync | User selected A; no automatic local upload and no parallel B implementation |
| D-COST | Provider account, database region, monthly budget and live scheduling services | **OPEN** before provisioning or live traffic |

The founder selected A/A on 2026-11-26. P0–P2 build the local planner and prove the domain/storage behavior; P3 adds one opt-in private-cloud synchronization path and qualified online Web Push. Personal background reminders initially require a synced account workspace and separate device/reminder authorization. Local-only workspaces retain foreground cues and can publish explicitly approved snapshots. Metadata-only private reminder uploads are deferred. One framework and one cloud mutation path are sufficient; no microservices, CRDT engine, AI inference dependency or duplicate database stack is justified for this release.

Official AI Studio documentation describes a React-default web frontend, Node runtime, source export and GitHub integration. These capabilities do not establish application correctness. Confirm the actual project interface and environment before following generated setup commands. See [Build documentation](https://aistudio.google.com/docs/aistudio-build-mode) and [full-stack integration documentation](https://aistudio.google.com/docs/aistudio-fullstack).

## 2. Module boundaries and data authority

```mermaid
flowchart TD
  UI["React UI"] --> Domain["Planning domain"]
  Domain --> Local["IndexedDB repository"]
  Domain --> Ports["Cloud and reminder interfaces"]
  Ports --> API["Authenticated Node API"]
  API --> DB["Private records and publications"]
  API --> Jobs["Durable reminder work"]
  Jobs --> Push["Web Push service"]
```

The cloud and push branches implement selected A/A in P3 after the relevant resource/cost and release gates; the initial P0 prompt does not activate them. UI components must not construct direct Firestore writes. Domain code must not depend on browser notification APIs, Firebase SDK classes or React state.

Suggested modules are `planner`, `categories`, `templates`, `recurrence`, `storage`, `identity`, `publication`, `participation`, `reminders` and `operations`. Later modules include `polls`, `availability`, `sharing` and `billing`. These are folders and interfaces in one application, not separate deployed services.

| Data | Authority | Client behavior |
| --- | --- | --- |
| Device-only planner | Its IndexedDB workspace | Local transactions; no silent upload |
| Account planner after opt-in under D-SYNC A | Server-acknowledged private record | Local working copy/outbox; explicit pending state |
| Social publication | Last server-acknowledged approved publication revision | Read-only participant schedule; owner update command |
| Join request, capacity, poll finalization | Server transaction | Online mutation, no optimistic claim of acceptance |
| Recurring virtual occurrence | Series rule plus exception | Deterministically expanded within a bounded range |
| Reminder delivery eligibility | Current schedule and reminder authorization at dispatch | A queued job is not proof of eligibility or delivery |

An activity has one editable **logical schedule**. A safe publication, calendar reference and reminder job may represent it without becoming independent editable copies. The owner's unsent local working copy and the published server snapshot can temporarily differ; the interface must explicitly show that difference, whether the source workspace is synced or local-only.

## 3. Domain contract

The following illustrative TypeScript contracts define semantics, not a ready-to-run implementation. Production validation must enforce these constraints at both repository and server boundaries. Store schema versions and explicit time representations; never infer a time zone from a formatted string.

```ts
type EntityId = string; // local UUID or opaque URL-safe cloud identity
type ISODate = string;       // strict YYYY-MM-DD, Gregorian storage
type LocalClock = string;    // strict HH:mm; seconds excluded initially
type Instant = string;       // UTC ISO-8601 instant
type IanaZone = string;      // validated identifier, e.g. Asia/Bangkok
type Revision = number;      // server-issued monotonic integer

type Schedule =
  | { kind: 'timed'; start: Instant; end: Instant; displayZone: IanaZone }
  | { kind: 'allDay'; startDate: ISODate; endDateExclusive: ISODate;
      zone: IanaZone };

interface Activity {
  id: EntityId;
  workspaceId: EntityId;
  title: string;
  schedule: Schedule;
  categoryId?: EntityId;
  privateNotes?: string;
  privateLocation?: string;
  busy: boolean;
  completion: 'planned' | 'done' | 'skipped';
  origin?: { seriesId: EntityId; occurrenceKey: string };
  reminder: { enabled: boolean; offsetMinutes: number };
  revision?: Revision;
  schemaVersion: number;
}

interface RoutineSeries {
  id: EntityId;
  slotId: EntityId;
  contentSnapshot: {
    title: string;
    categoryId?: EntityId;
    categoryLabel?: string;
    privateNotes?: string;
    privateLocation?: string;
    busy: boolean;
    reminder: { enabled: boolean; offsetMinutes: number };
  };
  startLocalDate: ISODate;
  localStart: LocalClock;
  zone: IanaZone;
  durationMinutes: number;
  repeat: { frequency: 'daily' | 'weekly'; interval: 1;
            weekdays?: number[] }; // ISO Monday=1 ... Sunday=7
  endLocalDateInclusive?: ISODate;
  templateVersionId?: EntityId;
  revision: number;
}
```

`RoutineSeries.contentSnapshot` supplies occurrence content independently of a mutable category or template. Expansion combines this snapshot, the resolved schedule and any occurrence override; completion defaults to planned unless an exception records otherwise. Editing snapshot content follows the same occurrence/future-edit boundaries as timing. A category reference supports navigation, while copied values preserve the chosen defaults. The snapshot grants no sharing or notification-delivery authority.

### Core entities

- **Category:** owner/workspace, label, color token, icon, default duration/reminder and sharing suggestions. Copy defaults into new activities. Changing a category must not retroactively change dates, permissions or reminders without a separate previewed operation. Archive a category referenced by history rather than breaking references. **YP-03**.
- **Task:** title, optional due date, completion and optional linked activity ID. Completing or reopening a task updates its linked completion relationship consistently. A task's due date is not a timed activity. Deleting its block must offer to retain the unscheduled task. **YP-04**.
- **TemplateVersion:** immutable version and ordered items with local clock/day offset, duration, category snapshot and reminder preference. No participants, permission grants, actual completion history or original calendar dates. **YP-05**.
- **OccurrenceException:** immutable occurrence key, original slot, optional schedule/content override, cancellation and completion. The original key survives rescheduling. **YP-06–07**.
- **Publication:** source reference, safe fields, approved audience, schedule, content revision, `scheduleRevision`, participation policy, active/cancelled/revoked status and expiry. `scheduleRevision` covers material public time/date interpretation and location, as defined in section 7.1. Private notes are structurally absent. **YP-13–16**.
- **Participation:** resource-scoped requester identity, response, approval, `requestedScheduleRevision` and `acceptedScheduleRevision`. A display name is never an identity key. **YP-15**.

Require positive durations and strict date parsing. Represent intervals as half-open `[start, end)`: adjacent blocks do not overlap. An overnight activity has an explicit later end instant; never reinterpret an end time before the start as “tomorrow” without confirmation. All-day ranges use dates rather than midnight UTC.

Initial configurable engineering limits: 100 template items per application, a 90-day expansion query and 2,000 occurrences per expansion response. Fail with an actionable error when a bound is reached; do not truncate silently. These are defensive limits to validate, not paid-plan restrictions.

## 4. Templates and recurrence

### 4.1 Template application and schedule copies

Applying a template is a transaction with `applicationId`, immutable `templateVersionId`, target dates and an explicit conflict policy. Render a preview, including overlaps with existing events and overnight boundaries. Default to retaining the existing schedule. Users choose which items to apply, skip or adjust; replacing a day is not a default operation.

Generate item IDs deterministically from the application ID, template item ID and target date. Retrying an interrupted command produces the same item set. An intentional second application creates a new application ID and requires another preview. Save the application result and items atomically in IndexedDB. In cloud mode, use one bounded server transaction where feasible; a larger application must be split into visible batches with resumable results rather than misreported as all-or-nothing.

Applied activities are snapshots. Editing the template later does not edit existing days. A routine made from a template references an immutable version; selecting a newer version is an explicit future-series operation. Duplicates and imported templates start private with participation closed and completion reset. Do not copy share links, participants or authorization. Restoring an owner's backup is a different operation: retain owned completion history and exceptions while restoring no external grants, as specified in section 5. **YP-05, YP-08–09**.

### 4.2 Restricted recurrence grammar

P2 supports daily and weekly selected weekdays, interval one, one start local date, one IANA zone and an optional inclusive end date. Advanced monthly rules, arbitrary RRULE input and calendar imports remain deferred. A reusable multi-item template produces linked series per item; its application/group identifier is for management, not a hidden shared calendar.

Expand occurrences for the requested window, including an overlap margin for blocks starting before it. Do not store an infinite sequence of future documents. Materialize only exceptions, completed occurrences, explicitly published occurrences and a bounded reminder horizon.

Expansion must also query schedule exceptions by their **effective interval**, not only their original recurrence date. Fetch exceptions for generated occurrence keys and any moved exception whose effective interval intersects the requested window. Suppress the nominal occurrence when an override or cancellation exists, then merge by immutable occurrence key. Maintain the effective-time index transactionally with exception edits. A Wednesday occurrence moved into another month must appear once in the destination view and disappear from the original slot, even when the source month is outside the query window. Apply the same bounded merge to reminders and overlap detection; reaching a query bound must produce an explicit incomplete-result error rather than a partial schedule.

Use an immutable key such as `seriesId/slotId/originalLocalDate/originalLocalStart`. Hashing that tuple into an opaque ID is allowed if collision handling and the tuple are retained. Moving a Wednesday instance to Thursday changes its effective schedule, not its key. One occurrence may be edited, completed or skipped without affecting its successors.

RFC 5545 distinguishes recurrence instances using their original scheduled start and specifies exception behavior. Its verified errata also address nonexistent DST times. Yompaa adopts a restricted grammar and explicit policy, **not full iCalendar conformance**. See [RFC 5545 with verified errata](https://www.rfc-editor.org/rfc/inline-errata/rfc5545.html).

### 4.3 Time-zone and DST policy (E)

Recurring routines retain their series-local clock and IANA zone. Travel changes the display zone, not the source rule. A user must explicitly change the series zone. Use a tested time library/polyfill with a pinned version; do not implement DST by adding 24 hours to UTC timestamps.

For the limited daily/weekly grammar, propose the following visible policy:

- For a repeated local clock during a fall-back transition, use the earlier occurrence.
- For a nonexistent local clock during a spring-forward transition, shift forward by the transition gap and mark the adjusted instance in preview.
- Treat `durationMinutes` as elapsed duration for timed routines. For example, a 90-minute block remains 90 elapsed minutes across a transition.
- Invalid local calendar dates are rejected. An explicitly entered ambiguous one-off time must show the resolved offset before saving.

Fixtures must cover both New York transition directions, Asia/Bangkok, leap days, year boundaries and display-zone changes. The library's default behavior is not sufficient evidence that this policy is implemented. A library with different semantics needs an adapter or a documented decision amendment.

### 4.4 Future-series edits

“This and future” splits the rule at an original-occurrence boundary. Keep history and completed exceptions unchanged; create a new future segment/series and retire the old future schedule. Preview affected exceptions, published occurrences, participants and reminders before committing.

The initial P2 bulk operation supports unshared future segments with no affected materialized exceptions or other pinned identities. If a future edit would affect an individually modified/completed/skipped occurrence, publication, participant reference or other pinned occurrence, preview those impacts and block the bulk operation. Offer individual edits; an explicit detach-and-preserve workflow may be offered only after its identity mapping and atomicity are implemented and tested. This restriction also applies before social features exist. Do not report unrestricted future editing as complete. Later support may migrate each pinned identity transactionally, but must preserve external references and request reconfirmation after changes covered by `scheduleRevision`. “Entire series” must not rewrite historical completion data.

## 5. Durable local storage and import/export

Use an IndexedDB adapter supporting transactions and numbered schema migrations. Candidate wrappers must be assessed for license, maintenance and compatibility before pinning. Do not store the planner as a single JSON value in `localStorage`.

Suggested local stores: `workspaces`, `activities`, `tasks`, `categories`, `templateVersions`, `series`, `exceptions`, `applications`, `outbox`, `settings` and `migrationJournal`. Compound keys include workspace identity. Mutations involving a task/block, template application or series split are atomic across relevant stores.

Migration requirements:

1. Validate schema version before opening for writes.
2. Use transactional migrations where supported; preserve a recoverable export or checkpoint for risky migrations.
3. Never wipe a database to make a migration error disappear.
4. Show recovery/export actions if migration or quota handling fails.
5. Test reload, browser restart, multiple tabs, interrupted writes and failed migration.

Request persistent storage after meaningful usage and expose its actual result. Storage remains vulnerable to user clearing, device loss and some browsing modes. A successful request is not a backup. [Browser storage documentation](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) describes best-effort eviction and persistence behavior.

Export a versioned JSON envelope containing product/schema versions, export time, time-zone metadata and personal entities. Exclude credentials, push endpoints, capability tokens and server grants. A checksum may detect accidental corruption; it is not proof of authenticity. Explain that exported private notes remain sensitive.

Import parses inert JSON with byte/item limits, strict schema validation and a dry-run summary. The initial backup restoration creates a new local workspace in one bounded IndexedDB transaction; failed validation or writes leave the prior workspace unchanged. Preserve the owner's completion history, series, exceptions and task relationships. Remap every internal reference consistently, including series/slot identities and occurrence-key references; retaining only record IDs while breaking those relationships is not a successful restore. Restore activities as private and strip external grants, participants, link capabilities and server publication bindings. Stored reminder preferences may be restored, but delivery remains disabled until explicitly authorized. This differs from template application/duplication, which resets completion.

Do not automatically send reminders, restore social access or upload imported data. Merging into an existing workspace is deferred until deterministic conflict rules and tests exist. A later, separately approved account upload uses bounded resumable batches with progress receipts and explicit partial-failure handling; it must not claim atomicity across all cloud batches. Sign-in must not turn restoration into publication. **YP-09, YP-11**.

## 6. Identity and selected opt-in cloud synchronization

### 6.1 Authentication does not authorize upload

An account may be needed for friendships or publication while private planning remains local. Keep local-only and account workspace namespaces separate. After sign-in, show the selected service and scope; if importing local plans under D-SYNC A, show counts/categories and allow review before transfer. Preserve the local original until acknowledged and verified. Do not merge identities by matching names or emails; future LINE account linking requires authenticated proof for both accounts.

### 6.2 D-SYNC A — opt-in private cloud planner

For an explicitly opted-in account workspace under selected D-SYNC A, private activities, series, exceptions and templates may synchronize. Approval applies only to the previewed workspace/scope; signing in is not enrollment. The server becomes authoritative for acknowledged revisions. Use IndexedDB for current working state, a bounded outbox and recoverable pending edits.

Each command has `operationId`, verified account/workspace, server-issued replay epoch/lease, object ID, expected revision and mutation type. The API derives the user ID from verified authentication, not the body. A transaction checks the replay lease and revision, then writes the mutation and a minimal operation receipt. The receipt contains operation/object identifiers, result code, resulting revision, expiry and a protected request fingerprint for idempotency; it contains no private planner payload. Retrying the same operation returns its recorded acknowledgement, with current permitted data obtained through a separately authorized read. Reusing its ID with a different payload is rejected.

An update of a missing/deleted record never becomes an implicit create. A stale revision returns a conflict with the current permitted server version. Preserve the user's working copy and offer compare/reapply or discard; do not silently overwrite time or sharing fields. Serialize commands per object; coalesce only unsent private edits that have never been acknowledged. Social commands do not enter this automatic outbox.

Firestore's SDK offline behavior uses last-write-wins and its web cache can survive sessions; transactions are unavailable offline. Therefore do not simultaneously maintain direct SDK offline writes and a custom queue. The proposed single API mutation path makes conflicts explicit. Sources: [offline behavior](https://firebase.google.com/docs/firestore/manage-data/enable-offline), [transactions](https://firebase.google.com/docs/firestore/manage-data/transactions).

### 6.3 Local-only workspace under selected A

A user who has not opted a workspace into private synchronization keeps its private schedules, notes, templates and series local. This is an optional local workspace within the selected A product, not a second cloud backend. An explicit publish command sends only the approved occurrence snapshot and participation settings. The server owns that publication; it cannot reconstruct or back up the owner's private calendar.

Store a local source-reference mapping and last published revision. Owner edits do not reach friends until an online update is acknowledged. Other devices may manage an authenticated publication, but must not pretend that its corresponding private block exists locally. A later local edit encountering a newer server publication must show the conflict. Losing the local workspace loses unexported private data even when the social publication survives.

Initial personal background reminders are available for opted-in synced account workspaces; an unsynced private workspace has foreground cues only. Explain that dependency before the user enables cloud reminders, show the workspace upload scope, and request device/reminder authorization separately. Never silently enroll a local workspace. Authorized publication notices may use approved server publication data without copying the owner's surrounding private calendar.

Historical D-SYNC B proposed a separate metadata-only reminder upload for unsynced private routines. It is not selected and is deferred; do not implement it alongside A. Reconsider only after a documented need and new scope decision. Private cloud sync does not replace export, versioned recovery or deletion-safe backups.

### 6.4 Deletion, replay and account isolation

Use deletion tombstones/change records containing opaque identity, revision and deletion time, not private activity content. Bind every queued command, including creates, to a server-issued account/workspace replay epoch and lease with server-recorded issuance and expiry. A client timestamp cannot extend its validity. Engineering baseline: a lease permits automatic replay for at most 30 days; the API rejects an expired lease, retired workspace epoch or deleted account before applying a command. A stale cursor or expired lease requires a fresh authoritative snapshot and explicit review of pending work. Do not silently reissue an old command under a new lease or turn a failed update into a create.

Make stale-create rejection enforceable through identity: each issued lease binds a unique creation-epoch namespace to its account/workspace. New cloud object identities encode that namespace plus a random local identifier; the server accepts a create only when the object's namespace matches the valid originating lease. Wrapping an old object ID in a fresh lease therefore fails even after its tombstone expires. Existing objects may be updated under a current lease with ownership and expected-revision checks; a missing object still cannot be updated. Explicitly reviewed import/rebase creates new identities in the new namespace and remaps internal references. Local-only UUIDs need no cloud namespace until such an approved transfer.

Tombstone/operation-receipt retention covers that replay window plus a cleanup margin: propose 35 days from deletion/acknowledgement, with a narrowly documented retention basis in LEGAL_SECURITY.md. Store no private payload in these records. Server updates never upsert missing records, and an expired create cannot resurrect a record through automatic replay. Restored backups must preserve current deletion/account state and replay epochs; ordinary backup contents never reactivate an obsolete epoch. An intentional later import uses new private identities after explicit review.

Backup recovery must not outlive the available deletion/revocation protection. Either keep the verified recovery horizon within that coverage or retain a separate minimal restore-suppression ledger until every affected recoverable backup expires. Set its finite expiry from the actual provider recovery window and cleanup margin, not an indefinite default. Preserve the ledger separately from the snapshot being restored; deny restored access until subsequent deletions, revocations and retired epochs have been reapplied. The proposed 35-day replay lifecycle alone is not proof of safe recovery from an older backup.

Account deletion immediately disables access, publications and link redemption; revoke sessions and cancel dispatch eligibility. Target deletion of active personal data within seven days, with narrowly documented retention exceptions and configured backup expiry handled by LEGAL_SECURITY.md. An old offline cache cannot recreate a deleted account or upload under a new account automatically. Importing retained personal data later is an explicit new private import.

On logout or account switch, stop listeners/sync, cancel active requests and remove the prior account's cached namespace after offering export of unsent work. Retain a deliberately separate local-only workspace only when the user chooses it. Already disclosed offline copies on other devices cannot be guaranteed remotely erased; clear them on the next authorized connection where possible. **YP-12, YP-23**.

## 7. Publication, participation and API boundaries

### 7.1 Publication contract

Publication is an explicit, online transaction. Preview exactly the allowed title, times, coarse or precise location, audience and join policy. Private notes never flow through an unrestricted object spread into a projection. A private view grants no recipient access; busy-only representations contain intervals and a neutral label only. The API rejects participation enabled for private or busy-only views, even if a client submits that combination directly.

Category preferences prefill suggestions; they do not publish. A recurring source requires selected occurrences or a bounded date range confirmation. No indefinite future publication. Widening an audience requires a new approval. For selected-friend sharing, use explicit recipient IDs. Every recipient fetch, join, approval and reminder eligibility check also verifies the current grant, current mutual friendship where required and block state; the captured recipient list alone is insufficient. Removing that access immediately prevents further authorized reads/actions and releases associated seat reservations. Retain only the narrowly permitted audit/retention record, not unnecessary participant details. This does not revoke an independently valid bearer link, whose limitations are described in section 8. If a dynamic all-current-friends policy is later introduced, disclose that new friends can receive active publications before enabling it.

Owner edits create pending local changes until a publish-update transaction succeeds. Participants read the current server publication by reference. Increment `scheduleRevision` when a published start/end instant, all-day date range, time-zone interpretation or material public location changes. A changed meeting venue/address or precision that changes where to attend is material; a cosmetic title/spelling change uses the content revision only. Show the classification in the update preview; ambiguous location edits conservatively require reconfirmation. The revision change moves previously confirmed participation to `needsReconfirmation`; votes, free time and former approval are insufficient for confirmation under the new arrangements. Acknowledged cancellation or revocation immediately removes eligibility for new joins and future dispatch checks; already handed-off notifications are subject to the race described in section 9. **YP-13, YP-16**.

### 7.2 Participation state

Keep response (`interested`, `going`, `notGoing`, `withdrawn`) separate from approval (`pending`, `approved`, `declined`, `notRequired`), `requestedScheduleRevision` and `acceptedScheduleRevision`. A request records the revision the requester actually reviewed. The initial default is approval required. The organizer decision transaction rejects an old-revision request and requires the requester to review/reconfirm the current revision before approval can confirm it. Organizer approval cannot substitute for the requester's updated intent. Confirmation requires `going`, valid approval, current authorization and `acceptedScheduleRevision === publication.scheduleRevision`. Previously approved participants reconfirm the current revision themselves; retained approval or a reserved seat alone is not confirmation.

Initial capacity means **additional participant seats excluding the organizer**; label that interpretation in the interface. The organizer cannot request a seat in their own activity. Interested and pending requests reserve no seat; `going` plus approved/not-required authorization reserves one. Capacity is checked and updated in the same server transaction as approval/confirmation. Retrying a request must not reserve two places. On rescheduling, retain previously reserved places while asking for reconfirmation; they count as occupied but not currently confirmed. Withdrawal, explicit organizer removal or a disclosed reconfirmation deadline releases the place. Reducing capacity below existing reservations requires resolution rather than silent eviction. A user cannot approve their own request by sending an organizer field. No automatic attendance from a poll finalization or match. **YP-15, YP-18**.

### 7.3 Proposed endpoint authority matrix

All paths are illustrative API contracts; version and validate requests consistently.

| Operation | Principal and authority | Connectivity |
| --- | --- | --- |
| `GET /api/planner/changes` | Account owner, explicitly opted-in workspace | Online; scoped cursor |
| `POST /api/planner/commands` | Owner, revision and idempotency checks | Private queue allowed under A |
| `POST /api/imports` | Owner approves scope; bounded import receipt | Online under A |
| `POST /api/friend-requests`, accept/remove/block | Authenticated participant; mutual state enforced | Online |
| `POST /api/publications`, update/revoke/cancel | Source owner; approved payload allowlist | Online only |
| `GET /api/friends/plans` | Current grant + friendship/block checks | Online; bounded date range/page |
| `POST /api/publications/:id/requests` | Authorized requester | Online only |
| `POST /api/requests/:id/decision` | Organizer, capacity transaction | Online only |
| `POST /api/share-links`, revoke | Object owner | Online only |
| `POST /api/shared/:id/redeem` | Valid capability; restricted session issued | Online only |
| `POST /api/shared/:id/response` | Scoped guest session, origin/CSRF protection | Online only |
| Poll create/vote/finalize | Organizer or scoped respondent as appropriate | Online only, P5 |
| Inbox list/read | Authenticated recipient; current resource access | Online, P4 |
| Availability declare/revoke/match | Owner or authorized selected requester | Online, P5 |
| Reminder subscription/update/delete | Account/device owner and explicit permission | Online; no silent opt-in |
| Export/delete account | Recently authenticated owner | Online; progress receipt |

Use Firebase ID-token verification for registered requests if Firebase is adopted. Check active account status and authorization on every resource operation. For guest cookies use Secure, HttpOnly, appropriate SameSite/path scope and CSRF/origin defenses. Never substitute a nickname or unverified client role for identity.

### 7.4 P4 inbox and P5 coordination contracts

These contracts use the same API/database, without a public feed, chat or new service. Derive an actor from a verified account or resource-scoped guest session; never accept an arbitrary actor ID. Guest authority permits only its explicit link actions, not a global account identity. Separate browser sessions may represent the same person, so guest counts are distinct responding actors, not verified unique people.

**Mutation envelope.** Commands carry `operationId`, `expectedRevision` where updating, and validated payload; private queued commands also carry their replay lease. Success returns acknowledged resource ID/revision and operation result. Errors return a redacted request ID, stable code, retryability and field errors where useful. Use conflict/expiry/rate-limit outcomes explicitly; disclose current revisions only to authorized actors. Same-key/different-payload retries fail. Apply authority checks before returning either cached receipts or resource data.

**In-app notification (P4).** Store recipient account, deterministic event ID, event type, resource reference/revision, creation/expiry times and read time. Commit a durable domain-event record with the triggering transaction, then create each recipient item idempotently using `(eventId, recipientId)` in the existing worker/API path. Types cover existing friend/request/decision/schedule/cancellation transitions. Store generic event codes, not copied private titles, locations or tokens. List/open rechecks current resource access; inaccessible items expose only a generic unavailable state or disappear. Opening loads the current publication, not a stale editable snapshot. Reading an item changes no participation state. Guest updates stay within their scoped resource view; no guest inbox or automatic push subscription is created. Pagination and expiry bound the inbox. **YP-14–16, YP-23**.

**ShareLink (P5).** Record owner, resource kind/ID, permitted actions, bearer versus authenticated-audience mode, secret hash, revision, expiry and revocation time. Actions are narrowly `view`, `respond` or `vote` as applicable; never grant planner access or organizer approval. Redeemed sessions bind link revision and resource scope; verify both on every call. Rotation/revocation invalidates old sessions. A resource vote/response identity remains separate from the link secret, so forwarding does not permit editing another person's response. Authentication-restricted links additionally require the allowed account. Section 8 owns token transport and legal-launch prerequisites. **YP-17**.

**Poll / PollOption / Vote (P5).** A poll has organizer, approved audience, revision, state (`draft`, `open`, `closed`, `finalized`, `cancelled`), options and optional target-publication reference. Each option has an immutable ID and concrete interval/time-zone display. Freeze options when opening; changed proposals require a new poll, avoiding reinterpretation of existing votes. Store one current vote per scoped actor: either a nonempty set of option IDs or explicit `noneWorks`. Missing vote means no response. Respondents may replace/withdraw their own vote while open; closing stops voting. Counts include only currently authorized valid responses. Other respondents receive aggregates and their own vote, not an inferred attendance list.

Finalization is organizer-only and requires expected poll and target-publication revisions plus a previewed audience/schedule. Only open/closed polls can finalize; cancelled/finalized polls reject new decisions except identical retries. In one bounded server transaction, select exactly one option, create/update the authorized publication and record its reference in the finalized poll. Concurrent/retried finalizations cannot create multiple publications. Existing participants follow the schedule-revision/reconfirmation rules; voters never become participants automatically. Poll access does not automatically grant access to the resulting publication. For a standalone result, the publication is the authoritative social schedule; adding it to a personal view creates a linked reference, not a second independently editable time. Linking a result to an existing owned activity requires the explicit source/update preview and revision checks. Finalization never silently writes into an unsynced private workspace or enrolls it in cloud sync. **YP-18**.

**AvailabilityDeclaration and matching (P5).** An authenticated owner explicitly submits bounded half-open intervals, display zone, audience, expiry and revision; no interval is inferred from an empty calendar. Guests retain only their scoped poll/response functions initially. Matching names a selected set of people, range and positive minimum duration. Require current access to every selected person's declaration; missing/unauthorized input returns an incomplete result, not an intersection of a silently smaller group. Normalize authorized intervals, intersect deterministically and return qualifying ranges to the authorized requester only. No overlap differs from missing declarations. Refresh authorization before returning results; never distribute them to additional recipients automatically. A match grants no willingness, RSVP or publication. **YP-19**.

Proposed **E operational bounds**: 50 inbox items/page, 12 options and 200 responding actors/poll, and 20 selected people over a 90-day matching window. Validate load and provider transaction limits before release; these are defensive limits, not approved commercial tiers.

## 8. Guest links, projections and backend security

Candidate Firestore layout separates `/users/{uid}/private/...`, publications, participant records, friendships, scoped guest sessions, link hashes and reminder jobs. Deny browser reads/writes by default; the candidate API is the only cloud data path. Server SDK access bypasses rules, so endpoint authorization and least-privilege service-account configuration are essential. Document-level rules cannot hide sensitive fields in an authorized document. See [Firestore field access](https://firebase.google.com/docs/firestore/security/rules-fields).

For bearer links, generate cryptographically random secrets and store a cryptographic hash. A candidate transport is a generic share URL with the secret in its fragment, redeemed through a same-origin POST; fragments do not reach ordinary server URL logs. The landing page must contain no third-party analytics or resources that read/leak the fragment. Remove it from the displayed URL after redemption; do not log request bodies. A valid scoped session still checks the link's current revision, expiry and revocation on every request. Link loss can be handled by issuing a new link rather than recovering plaintext secrets.

Guest identity is random and scoped to the resource; names are self-reported. This is an application identity for authorizing a response, not evidence of verified real-world identity or satisfaction of applicable provider identification rules. Before public guest launch, complete the legal classification and any required verification method in LEGAL_SECURITY.md; anonymous access must not be assumed permissible merely because the technical flow works. Losing the browser session does not justify editing another response based only on its name. Account conversion must prove control of the guest session before claiming it.

Blocking an account does not identify an anonymous holder of a forwarded bearer link. Explain that distinction and provide link rotation/revocation. Identity-restricted invitations require authentication. Revocation cannot recall screenshots, downloaded cards or data already viewed. Generic link-preview metadata is the default. Private and guest responses use `Cache-Control: no-store`, restrictive referrer policy and no service-worker/CDN data cache.

Enforce expiry during authorization, not through eventual cleanup. [Firestore TTL](https://firebase.google.com/docs/firestore/ttl) is delayed and does not delete child subcollections. Guest identifiable response retention defaults to 30 days after event close unless a documented exception applies; account deletion and legal log retention follow LEGAL_SECURITY.md. **YP-17, YP-20, YP-23**.

## 9. Reminder architecture and qualification

### 9.1 Capability contract

Expose capability states: `unsupported`, `foregroundOnly`, `permissionNeeded`, `enabledBestEffort`, `denied`, `subscriptionExpired` and `temporarilyUnavailable`. Saving a reminder preference is distinct from enabling delivery. Never report a delivery test as passed merely because a notification API returned success.

Service workers can be restarted and do not provide durable timers. Chrome discontinued Notification Triggers development. Server Web Push can reach an unloaded application, but does not provide an exact offline local alarm. iOS Home Screen installation and permissions are part of its documented support conditions. Sources: [Notification Triggers](https://developer.chrome.com/docs/web-platform/notification-triggers), [service worker lifecycle](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerGlobalScope), [WebKit push support](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).

D-REM A is selected. Native/offline alarms are outside this implementation. If later evidence establishes a need for them, obtain a specific platform amendment; a web wrapper alone does not establish alarm reliability.

### 9.2 Selected D-REM A implementation

Foreground reminders recompute due items on resume, deduplicate across tabs and display only useful current cues. Do not leave a long `setTimeout` as the authoritative schedule.

Cloud reminders use durable stored intent and a scheduler/worker selected after D-COST approval. A simple bounded due-job query triggered by one managed scheduler may suit initial scale; Cloud Tasks is an alternative only if its extra deployment surface is justified. Never run both independently for the same job.

Store `reminderId`, occurrence/publication ID, source schedule revision, due instant, offset, target device, `reminderAuthorizationVersion`, state and expiry. This version represents the user's current application-level authorization for this reminder purpose/scope; it is separate from browser/OS notification permission and from any legal consent record. Neither an OS permission grant nor this technical version establishes an appropriate legal basis. For personal reminders, derive jobs only from the explicitly synced workspace and authorized reminder preferences. A notification job/payload needs no private notes or copied routine title. Initial local-only private routines get no server job and no hidden timing upload; the historical metadata-only mode is deferred. Publication notices use their own authorized source. Keep data-purpose and deletion records for every enabled path.

Generate jobs in a bounded rolling horizon, initially seven days, with an indexed replenishment cursor from authorized cloud recurrence data. The server can replenish that horizon while the app is closed; test the worker and failure recovery rather than promising indefinite delivery. Recheck current workspace/reminder authorization during replenishment. An unsynced private routine is ineligible. Surface unavailable scheduling or a stopped replenishment cursor instead of silently advertising enabled background delivery. Show the last server-acknowledged reminder schedule revision separately from local pending edits. An offline change cannot retract or update a reminder already scheduled on the server; show that limitation until acknowledgement.

Dispatch rechecks cancellation, current schedule revision, `reminderAuthorizationVersion`, account/recipient access, device subscription and expiry. An acknowledged reschedule invalidates old jobs and creates new versioned intent; deleting a queue entry alone is insufficient protection against an already leased job. Synced-private reminder intent and participant-publication reminder intent must identify their distinct source authority, so the private-cloud schedule revision is never mistaken for the publication revision.

Handle duplicate execution with idempotency records and notification tags. Queue execution and network races prevent an absolute exactly-once-display promise. A last-second cancellation may race with a message already handed to a push service; use short usefulness expiry and generic content. Drop stale jobs instead of flooding reconnecting devices with missed routine alerts. [Cloud Tasks limitations](https://docs.cloud.google.com/tasks/docs/common-pitfalls) describe potential delays and duplicates.

Register each opted-in device separately. Initial personal reminders use one explicitly selected primary device; switching changes the routing revision so old queued targets fail validation. Unsubscribe on request and retire invalid endpoints. Endpoint URLs and keys are secrets. Default lock-screen text is generic, with details loaded only after authorization. No automatic LINE/SMS delivery.

Measure schedule time, server dispatch, optional device receipt and user action separately. A push-provider acceptance is not observed display. The real-device matrix in TEST_PLAN.md must cover open/hidden/closed app, locked phone, no connection, low-power settings, permission withdrawal, reschedule/cancel and stale application versions. **YP-10**.

## 10. Runtime, deployment and operations

Pin dependencies only after checking the selected runtime, official documentation, licenses and supported versions. Commit the lockfile; use a supported Node LTS; define schema/API compatibility tests. Candidate tools include a small IndexedDB wrapper, a validated time-zone library, schema validation, a unit-test runner and browser testing. Avoid overlapping libraries or assuming the browser has an unverified scheduling/date API. `setInterval` and container disk files are not durable backend infrastructure.

Keep development, synthetic staging and production configuration separate. Preserve the old project unchanged. AI Studio/Firebase can provision resources and grant service-account access; inspect its prompts and select the database region before accepting. [Firebase integration guidance](https://firebase.google.com/docs/ai-assistance/ai-studio-integration) explains these choices. Cloud Run local filesystem contents disappear with an instance; use a durable datastore for real records and jobs. See [container contract](https://docs.cloud.google.com/run/docs/container-contract).

Serve a versioned app shell over HTTPS. Cache static assets only by default; invalidate obsolete shell caches during controlled updates. Do not force reload during unsaved edits. Schema compatibility must be checked before a new service worker takes over. Authentication and push tests must run on the intended origin, not only an embedded editor preview. **YP-22**.

Bound queries by date window, participant set and page size. Add indexes from actual queries; disable unnecessary indexing of large private text. Rate-limit publication, guest redemption, response submission and expensive expansion. Do not create full-database scans or unrestricted real-time listeners. Use operational switches to pause new public sharing or nonessential notifications while retaining data and export access.

Monitor errors, failed sync, reminder backlog, authorization failures and service usage with redacted diagnostics. Never log personal text, raw URLs containing capabilities, tokens or notification endpoints. Diagnostic retention is 30 days; legally required traffic logs, where applicable, are separately classified and retained according to LEGAL_SECURITY.md. Backups have a proposed maximum 35-day retention only if the selected service is configured and verified accordingly; otherwise document actual settings and do not claim compliance.

Budgets require a verified ceiling and accountable owner. Current Google Cloud supports alerts-only budgets and spend-cap budgets for selected services; verify coverage and enforcement delay rather than assuming every resource stops at one threshold. Add service limits and alerting. See [budget documentation](https://docs.cloud.google.com/billing/docs/how-to/budgets). No production resources, paid services, public deployment or outbound user notifications are authorized by this specification task. **YP-24**.

## 11. Architecture exit evidence

Before dependent phases advance, TEST_PLAN.md must provide observable evidence for:

- Local transaction durability, export/import round trip, quota failure and schema migration recovery.
- Template retry idempotency, recurrence exceptions, DST fixtures and preservation of original identity.
- Selected D-SYNC A implementation: explicit upload preview, local-only separation, two-device conflicts, logout isolation and stale replay rejection.
- Private/busy/shared field isolation, online publication acknowledgement and immediate revocation before TTL cleanup.
- Concurrent last-place approval, reschedule reconfirmation and participant views referencing the current publication.
- Reminder capability observations on actual target devices; cancellation/revision checks and delayed-job expiry.
- Least-privilege authorization, secret redaction, retention/deletion workflow and recovery from a stopped backend.

Unrun device tests, unavailable OAuth environments and unresolved founder gates remain explicitly unverified. They must not be converted into completed architecture milestones by a generated status summary.
