# Yompaa v3.0 — Initial Development Prompt for Google AI Studio

**Use:** Start a new project. Make the eight specification files available to Gemini as readable project/context files, then paste the prompt below. If the current interface cannot attach all files, add their complete contents using its supported mechanism before requesting implementation. Do not assume that uploading a ZIP automatically installs a working project.

**Revision:** 3.0.1 · **Decision update:** 2026-11-26, Asia/Bangkok. D-REM=A and D-SYNC=A are selected.

This initial request deliberately covers the independent P0 slice. It is not a prompt to generate the entire roadmap in one pass. No old source code is needed. The old project may stay unchanged as a reference outside the new project.

---

## Copy from here

Act as the implementation engineer for a new product named **Yompaa**. Build a maintainable personal planner first, with later optional friend participation in selected existing activities. Follow the supplied specifications rather than inventing a broader productivity or social platform.

### 1. Source files and authority

Read these eight files completely before implementation:

1. `PRD.md`
2. `ARCHITECTURE.md`
3. `DESIGN_SYSTEM.md`
4. `BUSINESS_STRATEGY.md`
5. `LEGAL_SECURITY.md`
6. `DEVELOPMENT_ROADMAP.md`
7. `TEST_PLAN.md`
8. `AI_DEVELOPMENT_RULES.md`

Use PRD for requirement IDs and founder decisions; the other files own their defined topics. This prompt does not override them. If a necessary file is unavailable, name it specifically. Do not claim to have read missing files or earlier conversations, and do not fabricate the missing specification.

This is a **new codebase**. Do not import, modify, overwrite or migrate the old LinkTime/Yompaa implementation or its production data. Do not treat earlier screenshots as verification of new code.

### 2. Honor the selected architecture

I have selected both decisions:

- **D-REM=A:** PWA with best-effort online Web Push and honest limitations; no exact offline-alarm promise.
- **D-SYNC=A:** private planner cloud synchronization after each user explicitly opts in to the previewed workspace/scope. Sign-in alone does not upload an existing local planner.

Record A/A as settled. Do not ask me to choose them again, or implement the former B alternatives as parallel modes. Build the local foundation in P0–P2; add one opt-in cloud path and qualified online reminders in P3. Initial personal background reminders require an opted-in synced workspace plus separate device/reminder authorization. Keep local-only planning and foreground cues available, with deliberate single-occurrence sharing independent of whole-workspace upload. Metadata-only server reminders for unsynced private routines are deferred. These are staged implementation rules, not permission to provision resources, spend money or deploy now.

Account creation does not authorize uploading a pre-existing local calendar. A saved reminder preference is not evidence of notification capability. No PWA exact-offline-alarm promise is permitted. Preserve the remaining launch gates without asking me to resolve future payment and legal-launch choices just to scaffold a local prototype.

### 3. Implement only the independent P0 slice

First inspect the actual environment, available runtime and project files. State a brief implementation plan, then perform the work rather than stopping after the plan.

Use the proposed React + TypeScript web approach if the actual environment supports it. Keep the planning domain independent of UI/provider code. Pin compatible dependencies after checking their real APIs. Do not create microservices, a second database, AI inference, chat, a public feed or a paid subscription system.

Deliver these P0 artifacts:

**A. Minimal accessible application shell**

- Show a mobile-first Today surface with the approved white light theme, dark mode and Electric Pop palette from DESIGN_SYSTEM.
- Use Thai UI strings with an English-ready string structure, readable typography and accessible focus/contrast.
- Use only explicitly labeled synthetic demonstration data in a separate resettable demo scope. Do not present it as my saved schedule.
- Do not add fake working friends, cloud, reminder or payment controls. Omit unimplemented actions or clearly explain their status.

**B. Small framework-independent planning foundation**

- Define typed timed/all-day schedules, categories, template versions, recurrence rules/exceptions and repository interfaces consistent with ARCHITECTURE.
- Implement executable proofs for half-open interval overlap, stable original occurrence identity, one-occurrence moves, effective-interval lookup of moved exceptions, bounded daily/weekly recurrence, specified DST handling and idempotent template application.
- Keep this a narrow foundation. An isolated test repository is acceptable in P0; it must be labeled as such. Do not claim P1 durable storage is complete unless it is actually implemented and verified in an authorized later slice.
- Personal template copies reset completion and external authority; personal backup restoration will preserve owned history. Do not collapse these into the same operation.

**C. Capability and feasibility record**

- Record what can actually be inspected about IndexedDB, service workers, installation and notifications in this environment.
- Explain which real-device checks remain NOT RUN, especially iPhone Home Screen push, closed/locked/offline behavior and OS power restrictions.
- Do not request notification permission on initial page load. Any foreground demonstration must be explicitly labeled as foreground-only.
- Define interfaces for the selected A/A cloud/reminder scope without activating uploads, provisioning a production backend or widening the requested P0 slice.

**D. Verification and status**

- Run the build/type check and meaningful implemented domain tests. Use independent expected results, not assertions that simply mirror the implementation.
- Record exact commands and outcomes. If tooling prevents a check, mark NOT RUN or BLOCKED and explain the missing capability.
- Create `DEVELOPMENT_STATUS.md` with current phase, requirement IDs covered, decisions, implemented files/behavior, tests actually run, limitations and next slice.
- Keep secrets, real personal data and external credentials out of code, fixtures, logs and prompts.

### 4. Execution limits

Local implementation and relevant local tests for this slice are authorized. Do not automatically advance to P1–P7. Do not deploy publicly, provision paid resources, connect a production database, send messages, enable live payments or delete the old project under this prompt.

Continue routine reversible work without repeatedly asking approval. If a material missing decision blocks only part of P0, finish independent parts and identify the exact dependency. Never weaken authorization, wipe storage, suppress failing tests or fabricate API success to make the preview look complete.

Use the official technical sources linked in the specifications when checking current capabilities. If a source or API differs from the proposal, report the discrepancy and adopt only a safe reversible adjustment within scope. A material platform/data/business change requires my decision.

### 5. Completion response

Return:

1. The concrete P0 behavior now implemented.
2. Important files created/changed and their purpose.
3. Build and test results actually observed.
4. Mocked, unavailable or untested capabilities.
5. D-REM=A/D-SYNC=A recorded as selected, remaining phase prerequisites and the next bounded development slice.

Do not call this a complete Yompaa app, a TimeTune replacement, a secure production service, a compliant launch or a qualified background-reminder system. Those claims require later phase evidence. Complete the authorized P0 work and provide a truthful, reviewable result.

## End of prompt

---

## After the first response

Review the generated app and `DEVELOPMENT_STATUS.md` against the listed P0 outcomes. Authorize P1 as an independent local slice using the same specification files; P1/P2 can proceed within their safe local scope. Keep the selected A/A contract; resolve the remaining resource/cost and release prerequisites before dependent P3 work. Do not reopen the same choices unless new material evidence requires a specific scope amendment. Keep versioned source history and the status record between sessions. A new conversation should receive the current files and observed results; it should not be asked to guess them from memory.
