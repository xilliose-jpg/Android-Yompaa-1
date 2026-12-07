# Yompaa — Visual Identity & Illustration System Addendum

**Revision:** 1.1 · 2026-11-27 (Asia/Bangkok)  
**Supersedes:** Visual Identity & Illustration System Addendum v1.0 (visual guidance only).  
**Baseline:** Yompaa Master Specification v3.0, revision 3.0.1  
**Status:** Founder-selected long-term design direction; detailed visual and engineering defaults below are proposed implementation baselines, not approved final artwork or implementation evidence.  
**Scope:** PRD design philosophy, DESIGN_SYSTEM visual/interaction contract, DEVELOPMENT_ROADMAP sequencing, and relevant TEST_PLAN and AI_DEVELOPMENT_RULES amendments. This is a narrow addendum, not a replacement master PRD or an authorization to build new phases.

## 1. Decision provenance and authority

The founder selected Modern & Fun, the canonical name Yompaa, white light canvas, dark mode, Electric Pop colors and the capybara concept. On 2026-11-27 the founder explicitly requested **Playful Minimalism × Custom Geometric SVG Illustrations**, and the principle **Functional Core, Playful Surroundings**. Original, code-authored geometric compositions are preferred to enlarged generic icons, repeated card layouts or runtime AI-generated assets. In a subsequent visual review on the same date, the founder explicitly rejected visually crowded combinations and provided a reference with blue, lime, orange and brown used as distinct dominant color blocks. The approved refinement is intentional color blocking and a restrained color hierarchy: the palette is a shared brand vocabulary, not a requirement to use every hue on every screen, section or illustration. Exact role assignments and compositions remain design proposals, not final approved artwork.

The latest decision supplements PRD U-04/U-14/U-15 and the design-system sections on intent, colors, layout, mascot and motion. It does not resolve D-ASSET (final mascot files, rights and brand/domain clearance). No final mascot artwork is supplied in this addendum. Preserve the capybara with orange fruit and sprout/leaf concept; do not assume a calendar accessory or any particular outfit is required.

PRD.md remains the authority for product scope and requirement IDs; ARCHITECTURE.md remains the authority for behavior/data; DESIGN_SYSTEM.md owns visual implementation; DEVELOPMENT_ROADMAP.md owns phase gates. Add this founder decision to the PRD and merge the relevant sections below into those documents when updating the repository. Record any conflicts explicitly. Do not replace functional or security requirements. Preserve the separate P1 minimal-input and continuous-timeline refinement: display derived unscheduled gaps privately, and use low-friction activity creation.

## 2. Product design philosophy (PRD amendment)

**Functional Core, Playful Surroundings.** The user should be able to recognize Yompaa without having to navigate around decorative content. Personal planning remains the primary daily experience; social connection remains optional and the distinguishing growth opportunity.

- Utility first: Today, calendar, time blocks, task editing, recurrence controls, sync status and sharing permissions remain quick, predictable and readable. Never hide a meaningful control or status inside art.
- Expressive surroundings: onboarding, genuine empty states, feature introductions, selected social moments, successful outcomes, public tools and approved share cards can express more brand personality.
- Color restraint: prefer one dominant brand hue per expressive composition, neutral foreground/background roles, and at most one optional secondary hue. Use same-hue tints or negative space before introducing another saturated hue. Keep the populated planner neutral and use the existing semantic action tokens; user-selected category colors and necessary status colors are separate functional roles.
- Meaning before decoration: an illustration should communicate a specific concept or emotion, not merely fill space or substitute for a button icon. Not every screen needs one.
- Quiet productivity: no gamified pressure, guilt, unnecessary confetti, mandatory tutorial, persistent mascot or animation for every save. Empty time is valid; an unscheduled gap is not social availability.
- Progressive disclosure: preserve the minimal title/start/duration-or-end flow, selected date defaults and optional details. No illustration, color picker, mascot setting or theme choice becomes a prerequisite for saving a plan.
- Lightweight and maintainable: use local, reusable authored assets and existing UI infrastructure; maintain one visual system across light/dark and eventually across channels without forcing infrastructure consolidation.

The business model, privacy architecture, D-REM=A, D-SYNC=A, local-first phases, PWA scope, YP requirements and legal gates are unchanged. Illustrations are not a new paid offering or growth claim. Do not infer improved retention from visual polish alone.

## 3. Visual language (DESIGN_SYSTEM amendment)

### 3.1 Palette and type

Preserve the approved palette, existing verified foreground/background pairings and theme tokens in DESIGN_SYSTEM.md:

| Role | Value | Default use |
|---|---|---|
| Brand lime | #BBF500 | Energy, positive accent, dark-mode primary action with dark ink |
| Brand blue | #0047FF | Anchor/action in light mode, structural shapes |
| Brand orange | #FF7800 | Warmth, playful focal accents |
| Brand brown | #925B38 | Grounding, secondary accents and mascot |
| Light canvas | #FFFFFF | Calm functional surfaces |
| Dark canvas / surface | #12161C / #1B2430 | Dark theme surfaces |

Do not assign status using hue alone. For illustration separation, use theme-appropriate ink, outlines, neutral fills and safe tints. Use only the hues needed for the composition; do not automatically combine every brand color in the artwork or pair a multicolor illustration with a competing saturated background. Preserve raw brand hues in suitable fill roles; do not use lime on white or saturated blue on dark as normal small text. Verify meaningful contours and actual UI text/icon pairs. A decorative shape need not convey a status. Use existing Thai/Latin typography and whitespace; keep UI copy as selectable HTML rather than embedded SVG text. For authored export artwork only, render user-approved text through the existing deterministic export pipeline and provide an accessible HTML equivalent for the actual invitation.

### 3.2 Intentional color blocking and color hierarchy (founder refinement)

The founder's supplied reference shows distinct expressive sections: blue outdoors/discovery, lime personal planning, orange togetherness and brown quiet personal time. Treat these as a useful visual direction rather than exact screen templates or compulsory color-to-feature mapping. Do not reproduce the reference's stacked saturated panels on the daily planner. The PWA remains white in light mode and uses the established dark canvas in dark mode.

**Default composition rule:** one dominant brand hue + neutrals + zero or one subordinate brand accent. A dominant hue may be the background of an expressive panel or the main illustrated object on a neutral surface. The optional accent has a noticeably smaller visual role. Same-hue tints and darker/lighter tone variations are permitted, subject to actual contrast checks. Black/ink, white and existing gray/theme surfaces are neutral roles; they do not need to be replaced by brand hues. A single-hue composition is valid and often preferable. Do not require a fixed percentage or a fixed number of shapes.

| Context (suggested, not mandatory) | Dominant | Treatment |
|---|---|---|
| Daily planning / populated Today | Neutral canvas | Existing action token (blue in light mode, lime in dark mode), restrained functional category accents, no saturated hero |
| Expressive planning introduction / templates | Lime | Lime surface or shape, ink/white calendar, optional small blue detail; no decorative orange or brown required |
| Discovery / outdoors | Blue | Blue surface or silhouette, optional lime focal shape, same-hue blue tint; white/ink as appropriate |
| Friends / invitations / connection | Orange | Orange or orange tint, ink/white geometry; optional single blue or lime accent, not both by default |
| Rest / personal moments | Brown | Brown or brown tint, cream/white cup or quiet geometry; optional small lime accent |

The surrounding surface, illustration and adjacent promotional CTA should be considered one composition. The main functional action remains consistent with the existing theme tokens; an expressive panel may use an accessible neutral button when this avoids competing colors. Verify actual foreground/background and focus contrast rather than assuming every brand color pair is safe. Do not color-code menus rigidly or let decorative hue imply privacy, availability, completion, error or participation. Preserve user-selected category identity, labels, semantic status colors and all accessibility requirements even if several data colors coexist in a populated schedule. Mascot artwork, export customization and essential semantic indicators may justify additional hues; do not recolor approved assets or suppress necessary functional meaning to enforce the illustration rule. Record deliberate exceptions for authored compositions.

Use one focal object, neutral breathing space and selective same-hue tones. Avoid distributing lime, blue, orange and brown at equal visual weight, repeating the same lime circle behind every subject, filling every menu with a vivid panel, or showing multiple high-saturation CTAs in a single utility view. Use the reference as evidence of the founder's preference for hierarchy, not as final asset approval or a demand for pixel matching.

### 3.3 Geometric grammar (proposed design defaults)

Use flat, deliberate compositions built from circles, ellipses, rounded rectangles, wedges/triangles, arcs, simple curves and layered geometric forms. A scene should have a recognizable subject, one focal idea, and a few supporting elements with negative space.

| Element | Proposed convention |
|---|---|
| Silhouette | Recognizable at intended display size; construct a scene rather than enlarging a Lucide icon |
| Composition | Asymmetric balance, occasional rotation around 8–15 degrees, clear foreground and supporting shapes |
| Depth | Overlap, offset and negative space; no routine shadows, gradients or glass |
| Color | One dominant brand hue plus neutrals and zero or one optional secondary accent; same-hue tones first; document justified exceptions |
| Stroke | Consistent visual weight at similar sizes; fill-led with selective outline/arc; avoid dense line detail |
| Shape detail | Small visual signature: orbit, spark, arc, leaf or offset geometric shape, only if it serves the composition |
| Canvas | Prefer shared square and landscape viewBox conventions (e.g. 160×160, 320×180); opt out where meaningful |
| Tone | Modern, calm, warm and subtly playful, neither generic corporate stock art nor a childish game |

These conventions are suggested design baselines, not a rigid angle, shape-count or palette formula. Variations should still look like a coherent family. Avoid ornamental badges, decorative emoji, repeated glass panels, gradients, blob backgrounds, card-in-card stacks and identical icon-heading-description layouts used without semantic purpose. User-selected emoji/category icons and standard functional navigation/status icons remain valid.

### 3.4 Layout vocabulary and density

Use typography, alignment, rhythm, whitespace, and selective color blocking before adding a container. Strong color blocking is reserved primarily for expressive contexts; avoid consecutive vivid panels or repeating the same color-block layout when quiet utility or a single focal area is better. The reference is an expressive composition guide, not the default navigation or calendar layout. Cards remain appropriate for interactive plans or grouped data, especially schedule blocks and sharing previews; do not remove useful boundaries merely to avoid cards. Prefer plain section headers, inline rows, subtle separators and compact navigation for utility screens. On a typical narrow mobile viewport, a populated Today screen should show the date, primary add action and schedule content without a decorative hero. No illustration inserted into every time block, gap, task or form field.

Illustration intensity is context-dependent, not a screen-space percentage target:

- **Quiet:** Today populated, calendar, activity editor, tasks, settings, errors, privacy, sync and billing. No decorative hero; functional icons/labels only. Empty Today may later use a compact illustration only if the primary create action remains immediate; preserve full-day derived gap behavior.
- **Light:** template/routine empty or introductory state, friend empty state, selected completion/confirmation state. Normally one purposeful compact scene for the whole state, not per list row.
- **Expressive:** public discovery/interactive experience, marketing pages, opt-in share-card design and optional onboarding. More composition is possible, but the CTA, readable copy and accessibility remain primary. No new onboarding required by this addendum.

## 4. Reusable illustration system (engineering design)

### 4.1 Component model

Use the existing React/TypeScript and theme system if confirmed in the actual project. Use small original local SVG components and static asset files where appropriate; reuse semantic color tokens, not a second design/theme implementation. A suggested organization (adapt to the actual project without moving unrelated modules):

```text
src/components/illustrations/
  Illustration.tsx       # tiny shared SVG accessibility/layout wrapper, if needed
  tokens.ts              # illustration-specific aliases to existing theme tokens, only if useful
  scenes/
    PlanningScene.tsx
    RoutineScene.tsx
    ConnectionScene.tsx
    DiscoveryScene.tsx
    RestScene.tsx
  README.md              # grammar, ownership/provenance, allowed placements, usage
```

File names are illustrative, not a required scaffold or an instruction to author all assets now. A small curated scene set is sufficient. Avoid a general procedural graphics engine, remote catalog, CMS, canvas animation runtime, icon-to-illustration converter or unused registry. A shared wrapper should handle viewBox, responsive sizing, aspect ratio, and an explicit decorative vs informative accessibility contract; prefer static JSX/local trusted assets and CSS variables. An informative scene takes a localized accessible name or uses associated visible text. Decorative scenes use `aria-hidden="true"` and non-focusable SVG semantics, while the neighboring HTML provides the meaning. Do not use an illustration as the sole interactive control. Avoid fixed SVG IDs that collide across multiple inline instances; use instance-safe IDs if clip paths or masks are necessary.

### 4.2 Initial scene catalog (not a build queue)

| Scene | Geometric construction idea | Intended placement | Earliest useful phase |
|---|---|---|---|
| Planning | Tilted calendar grid, orbit arc, lime field, orange accent | Optional compact first/empty planner guidance; public planner intro later | P2 after P1 is stable (P1 docs only) |
| Routine | Clock/dial plus offset repeated tiles or circular path, no generic repeat icon | Templates/Routines intro or empty state | P2 |
| Connection | Two distinct circular forms, overlapping curves and a shared node | Friend empty state or joining confirmation | P4 |
| Invitation | Offset geometric ticket/calendar with connecting loop | P5 share cards or scoped invitation empty/intro state, without private data | P5 |
| Discovery | Geometric mountain/landscape with sun/path | Public discovery or existing Interactive channel entry point | P6 or separate authorized channel work |
| Rest / Me Time | Coffee cup from simple curves and a circle/steam arc | Optional public lifestyle template or discovery scene | P6 if needed |
| Mascot | Original capybara, orange and sprout/leaf | Selective onboarding, empty and genuine success states | Only once D-ASSET is resolved for the actual asset |

Start with at most two authored scenes in the first authorized illustration slice (P2 proposal). Author other scenes only when a real, implemented feature provides a reason. No placeholder feature navigation or false social success state just to display art. Do not build a mascot customization system or use commercial mascots as templates. Use a neutral geometric scene/text wordmark if final assets are not yet available.

### 4.3 Accessibility, responsive behavior and motion

- Preserve DESIGN_SYSTEM DS-01–08 and WCAG 2.2 AA target. Primary actions maintain the existing 44px product target and accessible name. SVG cannot steal focus or intercept intended pointer interaction when decorative. Text, privacy state, errors, intervals and real confirmations remain understandable with illustrations disabled.
- Use responsive viewBox and stable layout bounds; no overflow or important copy hidden at 320/360/430 CSS px, enlarged text, desktop or long Thai/English labels. A wide promotional composition may crop decorative parts but never meaningful text/action. Verify both themes; do not invert the entire illustration mechanically.
- Static first. Optional motion: brief transform/opacity transitions on meaningful entry or success, suggested 150–300ms; no autoplay loops, flashing, parallax or blocking animations. Respect `prefers-reduced-motion` with a truly static equivalent. A failed/uncertain/pending action must not show a success illustration before acknowledgement.
- Prefer compact SVG markup, reusable shapes where practical, and avoid unnecessary filters, embedded raster images, external fonts, remote URLs or heavy libraries. Do not fetch/generate illustration assets at runtime or send user input to image/AI services. Decorative artwork should require no additional third-party request. Do not expand service-worker permissions: static assets may be included only within the existing versioned app-owned shell policy, and private images/export contents are not cached as shared assets. Offline claims must match tested scope.
- Do not embed raw user-provided SVG, scripts, arbitrary remote resources or HTML. User content in approved cards uses validated fields and escaped text, not injected markup. No private title/location/notes/tokens in generic assets, filenames, logs or link preview metadata. Do not confuse decorative visual state with real data/permission state.

### 4.4 Performance and maintainability acceptance

The following are initial engineering budgets to evaluate, not measured P0/P1 performance or contractual guarantees. Prefer SVG scenes around 2–8 KB minified each, inspect compressed/uncompressed deltas separately; exceptions require recorded reason. Avoid new runtime dependencies for illustrations and avoid rendering many copies in long list rows. Do not import a future-phase illustration catalog into the Today critical path. Compare the actual production build output and relevant route assets before/after adding illustration assets; report the size delta and loading behavior rather than declaring a target met from source inspection. Keep the planner usable with no artwork or motion. Scope-specific performance budgets may be refined after real device measurements.

## 5. Phase-aligned implementation (DEVELOPMENT_ROADMAP amendment)

The functional P0–P7 sequence, YP IDs, gates, exit evidence and business checkpoints in the baseline remain unchanged. This addendum adds a visual workstream inside the already authorized feature scopes, not a separate phase or backlog to execute now.

| Phase | Visual work | Explicit boundary |
|---|---|---|
| P0 — reported complete | Preserve theme/token foundation; record this direction prospectively | No retroactive rebuild or claim P0 delivered illustrations |
| P1 — local daily planner | Documentation and visual guardrails only; minimal input, continuous timeline/derived gaps, accessible functional layout, existing tokens, restrained spacing and typography | Do not delay durable storage, recovery, CRUD or tests to add artwork. No broad redesign, new scenes, mascot or animation implementation required |
| P2 — templates/routines | After core template functionality and tests, first small approved illustration slice: Routine scene and optional Planning scene if a real empty/intro state needs it; lightweight reusable wrapper only if needed | No future screens, illustration library build-out, new onboarding, or changes to recurrence/time semantics. May defer all art if P2 reliability needs work |
| P3 — accounts/sync/reminder | Reuse system where appropriate; prioritize plain copy and clear state/permission signals | No decorative distraction in consent, conflict, error, deletion or reminder reliability flows; no art-dependent success claims |
| P4 — Open to Join | One Connection scene in a real empty or confirmed join state if useful; consistent friend visual language | Only authorized friend data; art never confers membership, availability or confirmed attendance |
| P5 — guest links/polls/cards | Extend to a small set of share-card/invitation compositions and appropriate public-facing illustrations; deterministic exports with existing preview/fallback requirements | No raw private timeline in cards; guest/legal/identity and link gates unchanged; no social feature added solely for illustration |
| P6 — growth/paid validation | Discovery/Rest scenes where justified for sanitized routine sharing, landing pages and free-tool experiments; extend brand language to existing Interactive/LINE experiences only as separate approved integration work | No simultaneous multi-channel redesign, marketplace, asset generator, premium-theme paywall, or unvalidated paid expansion |
| P7 — later | Expand scenes or animation only from observed user/brand value and feasible operations | No automatic implementation of backlog or new platform |

Keep one primary development outcome per phase. Within a phase, implement/test the real workflow first, then consider a small visual refinement. A pending illustration is not a reason to mark functional work incomplete; a functional/security regression is a reason to stop or roll back the visual change.

## 6. Verification supplements (TEST_PLAN / AI_DEVELOPMENT_RULES)

These visual checks supplement existing DS-01–08 and YP-21/22; do not renumber or replace TC-001–068. Assign stable local check IDs and record actual results in DEVELOPMENT_STATUS.md only for touched surfaces. Use PASS / FAIL / NOT RUN / BLOCKED and record browser, viewport and theme.

| Check | Acceptance / expected evidence |
|---|---|
| VI-01 — Utility dominance | On populated Today, normal create/edit and date navigation remain immediate; no decorative hero or additional required input; gaps and durations unchanged by artwork. Verify before/after narrow viewport screenshots and interaction path. |
| VI-02 — Visual coherence | New scene has an identifiable contextual subject and follows the shared palette/geometry grammar; review surface + illustration + CTA together for a single dominant hue, neutrals and at most one optional subordinate accent by default. Record deliberate exceptions. No enlarged generic icon, unnecessary repeated card or ornamental emoji; manual founder design review against the supplied reference direction. |
| VI-03 — Accessibility | Decorative SVG hidden from accessibility tree, informative meaning available via localized text/name; controls/focus order and status semantics remain intact; visual review of light/dark contrast and forced-colors fallback where supported. |
| VI-04 — Responsive | 320/360/430px, desktop, enlarged text, Thai/English; no overflow, obscured action or focus target; useful view without SVG. |
| VI-05 — Motion | Reduced-motion setting produces a static scene and does not delay action; success only after actual appropriate acknowledgement. |
| VI-06 — Performance/offline | Production build succeeds; record asset/chunk size delta, no new heavy library or third-party image fetch; local static artwork loads under the tested offline policy after initial load; no private responses/artifacts cached. |
| VI-07 — Privacy/asset provenance | No private data or user-generated markup in generic SVG; share exports use only approved fields, no tokens/private metadata; original authored scene provenance recorded; mascot absent until approved/licensed asset is supplied. |
| VI-08 — Regression and phase scope | Relevant existing functional, persistence, recurrence and privacy cases rerun where touched; no out-of-scope feature or dependency changes. No visual requirement can weaken release gates or data authority. |

For each future Gemini phase prompt, include a concise design guardrail referencing the canonical DESIGN_SYSTEM and this decision. Read source/status first; reuse existing components. Require a short visual rationale for new scenes, actual screenshots/test outcomes, performance delta if measurable, and unresolved checks. Do not claim a visual direction, accessibility, offline reliability or mascot clearance is verified without evidence.

## 7. Immediate handoff — documentation-only instruction

Use the following in the existing Google AI Studio project after the currently running P1 work has finished (or append to the planned P1 scope before implementation, if it has not started). It authorizes documentation alignment only, not a UI rewrite or P2 implementation.

> Adopt the attached Yompaa Visual Identity & Illustration System Addendum v1.1 (superseding visual Addendum v1.0) as a founder-approved long-term design direction, supplementing Master Specification v3.0 revision 3.0.1. Record Functional Core, Playful Surroundings and Playful Minimalism × Custom Geometric SVG Illustrations × Intentional Color Blocking in PRD.md, DESIGN_SYSTEM.md and DEVELOPMENT_ROADMAP.md. Record the restrained color hierarchy and reference-informed context examples in DESIGN_SYSTEM.md; update the relevant visual checks in TEST_PLAN.md and phase guardrails to AI_DEVELOPMENT_RULES.md without replacing existing requirement/test IDs. Preserve P1 minimal-input activity creation and continuous daily timeline with derived unscheduled gaps, all existing functional/architecture/security contracts, Electric Pop tokens, D-REM=A and D-SYNC=A. Keep P1 visual work limited to functional layout, typography and existing tokens; do not create SVG scenes, redesign the app, change data models, add libraries or start later phases now. Schedule the first small original illustration slice only after stable core P2 template/routine functionality and separate phase approval; later placements follow the roadmap. Keep D-ASSET open until actual approved artwork/rights are available. Report documents updated, conflicts if any and current phase status. Do not claim the illustration system is implemented. Stop after this documentation alignment.

### Reusable short instruction for future implementation phases

> Follow Yompaa's Functional Core, Playful Surroundings design direction. Use the existing Electric Pop light/dark theme and quiet, low-input planner UI. Apply intentional color blocking: one dominant brand hue, neutrals and zero or one subordinate accent per expressive composition by default; do not use every brand hue or a vivid hero on every page. Preserve functional category and status semantics. Add original, local, reusable geometric SVG illustration only to a real, authorized context where it adds meaning; no repeated decorative cards, enlarged generic icons, heavy libraries or runtime image generation. Respect accessibility, reduced motion, responsive and offline requirements. Preserve all functional, privacy, storage, recurrence and reminder contracts; implement only the visual slice authorized for this phase and report actual visual/functional verification.

## 8. Evidence boundary

This revision also uses the founder-supplied reference image from the color-design discussion, inspected in the current conversation, as visual direction (not a licensed production asset). This addendum is based on the founder's latest message, the existing Yompaa Master Specification 3.0.1 (PRD, DESIGN_SYSTEM and DEVELOPMENT_ROADMAP), and the P1 UX refinement described in the project conversation. It does not inspect or modify the actual Google AI Studio source, validate an illustration asset, certify accessibility/performance, close D-ASSET or change any implementation phase status. The palette, broad visual direction and preference for fewer competing colors per composition are founder selections; the proposed one-dominant-plus-optional-accent rule, feature-to-color examples, scene count, file layout, composition conventions, asset budgets and phase-level visual scheduling are implementation recommendations. No runtime, legal or revenue claims are made.
