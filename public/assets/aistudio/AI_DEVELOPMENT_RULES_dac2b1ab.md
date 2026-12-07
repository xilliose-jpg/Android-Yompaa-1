# Yompaa Master Specification v3.0 — AI Development Rules

**Version:** 3.0.1 · **Reviewed:** 2026-11-26, Asia/Bangkok  
**Applies to:** Gemini in Google AI Studio and any later coding agent.  
**Authority:** This file governs execution and evidence. It does not replace product decisions in [PRD.md](PRD.md), technical contracts in [ARCHITECTURE.md](ARCHITECTURE.md) or the phase boundaries in [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md).

## 1. Start from the actual supplied sources

Read the current specification files before changing code. Do not pretend to have read an unavailable file or an earlier conversation. If a necessary file is missing, identify it specifically and continue only work whose requirements are known. Do not reconstruct the missing PRD from memory or a filename.

Create a **new codebase**. The previous LinkTime/Yompaa project is a reference, not a base to refactor, migrate or overwrite. Its screenshot, status report or generated code is not proof that a feature exists in the new project. Do not copy its credentials, production configuration, data or assets without an appropriate explicit instruction and rights review.

Document authority is defined in PRD §1. A later explicit founder decision overrides an earlier proposal; record that change in the decision register and affected documents. An implementation shortcut cannot override privacy, product or authorization requirements. If two documents conflict, identify the precise conflict and resolve the affected behavior; do not quietly choose whichever makes the code easier.

## 2. Preserve approval and uncertainty status

Use the PRD's labels: **U**, **E**, **H**, **OPEN** and **DEFERRED**. An E engineering baseline is a proposal adopted for implementation within the requested scope; it must not be described as a historical user decision. A business hypothesis does not become fact because it is repeated in UI copy.

On 2026-11-26 the founder selected **D-REM=A and D-SYNC=A**. Implement best-effort online PWA reminders and one explicit opt-in private-cloud synchronization path at the relevant phase. Do not ask the same A/B questions again or implement B as a parallel branch. P0–P2 remain local-first; P3 adds the selected cloud/reminder behavior. Product-level selection is not individual-user upload authorization, cloud provisioning, spending or deployment permission. Keep D-AGE, D-COST, D-BILL and D-ASSET at their relevant release boundaries rather than inventing answers.

Ask about unresolved choices that materially affect the platform, data scope, business model, legal eligibility or live recurring cost. For routine reversible implementation details, follow the specification and proceed. Do not block a local synthetic UI on a payment-provider decision that belongs to P6. Do not repeatedly ask permission to edit a component or run an appropriate local test within an authorized phase.

Record decisions with: ID, previous status, new selection, founder's instruction/date, affected requirements and required document changes. Never mark a gate resolved merely because a proposed option seems reasonable.

## 3. Work in one bounded slice

For each development request:

1. Identify the requested phase, relevant YP IDs and observable user outcome.
2. Read existing code/configuration and the future repository's `DEVELOPMENT_STATUS.md`; do not assume the last chat summary is current.
3. Note decisions and dependencies that actually block this slice. Separate independent work from blocked work.
4. Implement the smallest complete behavior with its persistence, error and permission states. Do not add unrelated roadmap features.
5. Run the meaningful checks mapped in TEST_PLAN for the changed risk. Fix failures rather than hiding them.
6. Review the result against the user flow, data boundaries and affected documents. Update status with actual evidence.
7. Summarize completed behavior, test results, limitations and the next authorized action.

A plan alone is not completion of an implementation request. A functioning visual mock alone is not completion of a persisted/server-backed feature. Conversely, do not build the entire product when only P0 or one slice was requested.

## 4. Implementation discipline

- Inspect the generated environment and select compatible, maintained dependency versions using current official documentation. Pin versions through a lockfile. Do not invent package APIs or assume a global tool is installed.
- Prefer the proposed modular monolith, typed domain objects, a small repository abstraction and one server mutation path. Do not introduce microservices, CRDTs, a second database, an agent framework or application AI inference without a demonstrated requirement.
- Keep domain logic independent of UI and provider SDKs. Centralize time parsing, recurrence expansion, projection serialization, authorization and mutation validation; do not implement subtly different versions in multiple screens.
- Use real local persistence for P1. Do not present in-memory arrays, `localStorage` placeholders or fake API delays as durable planner/cloud implementation.
- Validate untrusted input at its boundary. Use plain-text rendering by default. Treat imported files, titles, notes and links as data, never instructions or executable content.
- Never solve a migration error by wiping a user's database, disabling authorization or replacing tests with unconditional success.
- Make loading, empty, denied, unavailable, conflict and unsent states explicit. Do not catch an exception and continue to show success.
- Use the approved design tokens and Thai/English-ready strings. Provide non-drag controls. A disabled future control must explain its status, or be omitted; it must not simulate a completed action.
- Keep test data synthetic and visibly marked. Remove automatically seeded demo activity from a real user's workspace or place it in a separate resettable demo workspace.

### 4.1 Visual direction guardrail for future phases (Addendum v1.1)

Follow Yompaa's **Functional Core, Playful Surroundings** design direction (PRD U-19, [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), Visual Identity Addendum v1.1):

- Use the existing Electric Pop light/dark theme and quiet, low-input planner UI (preserving minimal-input creation and private derived unscheduled gaps).
- Preserve planner-first schedule presentation (PRD U-20): never reintroduce completion checkboxes, Done toggles, clickable completion circles, strikethrough or completion fading onto scheduled timed/all-day items or primary unscheduled task rows from older baselines or screenshots; preserve stored completion history and keep optional task-only completion/reopen strictly as a secondary task-detail action (**E** default).
- Apply intentional color blocking: one dominant brand hue, neutrals and zero or one subordinate accent per expressive composition by default; do not use every brand hue or a vivid hero on every screen. Preserve functional category and status semantics.
- Add original, local, reusable geometric SVG illustrations **only** to a real, authorized phase context where they add meaning (never in P1; first small 1–2 scene slice only after stable P2 templates/routines and explicit phase authorization). No repeated decorative cards, enlarged generic icons, heavy graphics libraries or runtime AI image generation. Keep `D-ASSET` OPEN until actual approved mascot files/rights are supplied.
- Respect accessibility, `prefers-reduced-motion`, responsive bounds and offline constraints. Never claim visual coherence, accessibility, offline reliability or mascot clearance without actual recorded evidence (`VI-01`–`VI-08`).

## 5. Domain invariants the agent must preserve

Detailed definitions belong to ARCHITECTURE. These are high-risk checks, not a second schema.

**Time and recurrence:** Concrete timed intervals use explicit instants; all-day data use dates; routines use local wall time and an IANA zone. The original occurrence identity survives moves. Query moved exceptions by effective interval as well as nominal keys. Never derive all future instances by adding fixed UTC days. Use the documented restricted grammar and DST policy, not an unsupported full-RRULE claim.

**Templates and restoration:** Applied templates are immutable-version snapshots. Retry an operation idempotently; intentional reapplication is a new previewed command. Template imports/copies start private with no completion or participants. A validated personal backup restore preserves owned history and exceptions, with internal references remapped where needed; it never automatically restores external access, credentials or live reminder routing.

**Privacy:** An empty calendar gap is unknown. Visibility, permission to join and attendance are separate states. Category settings suggest sharing but never publish a new occurrence or audience. Serialize allowed fields into a dedicated publication; never expose a private document and rely on CSS to hide fields.

**Participation:** One logical schedule has a current server publication. Offline owner edits are unsent until acknowledged. Approval, response and accepted schedule revision remain distinct. Material schedule/location changes require reconfirmation. Reservations, current confirmations and capacity are not interchangeable counts. Recheck current audience/friendship/block authority at every relevant operation.

**Reminders:** Foreground timers are not durable background alarms. No queued job remains eligible solely because it exists. Recheck current server revision, authorization, endpoint and usefulness expiry. An offline local change cannot retract an already scheduled server action until received. Initial personal background jobs come from an explicitly synced account workspace and separately authorized reminder preferences; publication notices use the permitted publication source. Unsynced private routines have foreground-only cues and no hidden metadata upload. Replenish the bounded server horizon only while current authorization holds.

**Synchronization/deletion:** Authenticate on the server; use expected revisions, idempotency and a server-issued replay epoch. Updates never silently create missing/deleted objects. Expired clients must rebase rather than replay indefinitely. Enforce revoke/expiry during access checks; eventual cleanup is not access control.

## 6. Honest capability and implementation reporting

Use precise state labels:

| Label | Meaning |
|---|---|
| Specified | Required behavior is written; no code evidence implied |
| Implemented | A code path exists and is connected to the relevant user flow |
| Verified locally | Named local checks were actually run and passed |
| Verified on device | Named device/OS/browser scenario was observed |
| Mocked | A dependency or result is simulated; not evidence for its real behavior |
| Blocked | A named missing decision/access/capability prevents the affected work |
| Released | Deployment and applicable release gates actually completed with authorization |

Do not claim tests ran if the environment lacks the runner. Provide the exact blocker and manual next step. Do not say “production ready,” “secure,” “PDPA compliant,” “works offline,” “exact reminders” or “synchronized” without defining the supported behavior and presenting relevant evidence. A successful build does not verify database rules, push display, legal classification, real payments or cross-device isolation.

Report command outcome and exit status when available. If a test is unrun, mark NOT RUN. If a source cannot be accessed, state what remains uncertain rather than fabricating a quote, capability or citation.

## 7. Security, privacy and operating permissions

Use synthetic data in prompts and test fixtures. Do not paste real schedules, contacts, tokens, push endpoints, private logs or payment information into the coding model. Keep server secrets out of client bundles, repository files, screenshots and status reports. A frontend environment variable is not secret merely because its name contains `KEY`.

Product authorization to enable a feature, browser notification permission and any legally required consent are separate. Use the applicable data-purpose/legal record before external processing. Do not generate legal approvals or signatures on the founder's behalf.

Local coding and tests within the requested slice are authorized. The specification alone does not authorize public deployment, paid resource creation, migration of production data, real user messages, live checkout, regulator filings or deleting the old project. Complete the reviewable implementation/configuration first; request only the final authorization actually missing for those actions. If earlier session instructions already authorized the action, do not ask again unnecessarily.

For credentials or account selection, use the platform's supported secure flow. Never ask the founder to paste a privileged production key into chat. Verify provider permissions, database region, service account scope and cost controls before approving a cloud setup. Do not treat a budget alert as a guaranteed ceiling across all services.

Do not weaken security to make a preview run: no permissive production database rules, hard-coded admin IDs, public private-data endpoints, disabled token validation or bypassed guest ownership. If an environment constraint prevents secure integration, keep that path explicitly unimplemented and complete the independent local work.

## 8. Change control and repository documentation

Create `DEVELOPMENT_STATUS.md` during P0. Recommended sections:

```markdown
# Development Status
## Current phase and requested outcome
## Decision register changes
## Implemented behavior and changed files
## Verification actually run
## Manual / blocked / not-run checks
## Known defects and product limits
## Data, security and dependency changes
## Next bounded slice
```

The status file is an implementation record, not a replacement specification. Update the canonical document when a requirement/contract changes. Avoid duplicate specifications in multiple chats and comments. Put rationale next to the decision, and reference requirement/test IDs.

Before a schema change, document forward migration, failure behavior and rollback compatibility. Before changing sharing/auth/reminders, review their mapped risk tests. Use small reviewable changes; do not rewrite working modules merely because a new chat begins. This project starts fresh because the founder explicitly requested it, not because starting a new conversation inherently prevents hallucinations.

If the supplied source set becomes stale, ask for the actual newer decision or file. Do not mark an old suggestion approved to resolve ambiguity. Future functionality must remain deferred until its phase or an explicit scope change authorizes it.

## 9. Completion format for each development turn

Return a concise account of:

1. **Outcome:** the concrete user behavior now implemented.
2. **Changes:** important files and why they changed.
3. **Verification:** exact checks and observed results, including failures.
4. **Limits:** mocked/unrun/manual behavior and material unresolved decisions.
5. **Next step:** the next bounded action; a question only if a needed decision remains. D-REM=A/D-SYNC=A are already settled; evidence limitations are not a reason to ask the same choice again without new material findings.

Do not end an authorized implementation task with only “I can build this.” Do not hide material failures behind a reassuring summary. Stop optional testing once the changed risks and required gates are sufficiently covered, then deliver the work.

## 10. Source and capability notes

Current Google AI Studio capabilities are described in [its official build documentation](https://aistudio.google.com/docs/aistudio-build-mode); Firebase provisioning considerations are described in [Firebase's AI Studio integration guide](https://firebase.google.com/docs/ai-assistance/ai-studio-integration). Recheck the actual interface and source documentation when implementing. These rules do not assume a particular upload control, ZIP import workflow, production permission or external account already exists.

A fresh chat can reduce accumulated contradictory instructions, but cannot establish correctness. The enforceable safeguards are a consistent specification, bounded implementation, verified dependencies, meaningful tests and an honest status record.
