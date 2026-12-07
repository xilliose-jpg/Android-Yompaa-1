# Yompaa — Business Strategy v3.0

**Version:** 3.0.1 · **Prepared:** 2026-11-26, Asia/Bangkok  
**Status:** Review-ready strategy; no customer validation, product implementation, revenue, or operational readiness is established by this document.  
**Authority:** [PRD.md](PRD.md) owns product requirements and decisions. This document owns commercial hypotheses, experiments and measurement definitions for **YP-25** and the future paid pilot under **YP-26**. Phases are defined in [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md).

## 1. Business thesis and evidence boundary

Yompaa is a personal daily planner with optional friend participation in selected existing activities. Its starting evidence is concrete: the founder uses TimeTune for time blocks, templates, routines, reminders and categories, reports no other dissatisfaction, and sometimes undertakes an activity a friend might enjoy without that friend knowing about it.

The opportunity is to reduce repeated planning and coordination while preserving the usefulness of the personal schedule. The switching challenge is equally concrete: a new planner must earn adoption against an existing satisfactory tool. A prettier timeline or longer feature list does not establish that advantage.

The working value proposition is: **Plan once; optionally let the right friends join selected plans.** This is proposed positioning, not a final approved tagline or a guaranteed outcome. The product does not promise that friends are available, that a request will be accepted, or that a confirmed meeting will occur.

### Decision provenance

| Status | Business decision |
|---|---|
| **U — User confirmed** | Yompaa unified brand; Personal Planner First; Progressive Hybrid; the five TimeTune behaviors; controlled sharing through presets and individual choice; Dual Engine business; solo operation; new implementation. |
| **H — Hypothesis** | Frequent personal use improves retention; selected activity sharing attracts useful new users; advanced convenience supports payment; an initial planning-oriented cohort is easier to reach. |
| **H — Hypothesis** | Plus at THB 99/month or 990/year; Host at THB 299/month or 2,990/year; exact premium benefits and willingness to pay. |
| **U — User confirmed, 2026-11-26** | D-REM=A best-effort online PWA reminders; D-SYNC=A explicit opt-in private planner cloud sync. |
| **OPEN** | D-COST operating ceiling; D-AGE eligibility; D-BILL offer, provider and commercial terms. |
| **DEFERRED** | Broad premium suites, public routine discovery, deep LINE integration, marketplace, advanced life-management features and international expansion. |

The initial delivery recommendation is local-first P0–P2, then opt-in cloud sync and qualified online reminders in P3. Personal background reminders initially need a synced account workspace; local-only planning remains available. This staging is an E implementation recommendation, not evidence that customers prefer cloud sync or will pay for it. Sync introduces real conflict, deletion, recovery and support work; it is not a versioned backup.

Do not market an unimplemented or unqualified capability as available. Personal utility does not require social participation; growth must not depend on compulsory invitations or publication of private routines.

## 2. Using Hormozi and Dan Koe as decision tools

Hormozi's official [Value Equation material](https://www.acquisition.com/hubfs/Offer%20Checklists%20-%20PDF%20Downloads/Pricing-Value-Checklist.pdf?hsLang=en) distinguishes the desired outcome, confidence in achieving it, delay and effort. His [offer-creation checklist](https://www.acquisition.com/hubfs/Offer%20Checklists%20-%20PDF%20Downloads/Offer%2BCreation%2BChecklist.pdf) connects obstacles to solutions and delivery cost. These are commercial frameworks, not measured laws or revenue forecasts.

Our application is to make a reusable schedule quick to establish, keep edits and reminders dependable under declared conditions, and allow selected participation without recreating an event. Demonstrated usability is stronger evidence than promises of a transformed life. Do not use fabricated testimonials, scarcity, success guarantees or inflated bonus values.

Koe describes a business built from personal problem-solving, communicating lessons and packaging a useful solution in [The One-Person Business Model](https://thedankoe.com/letters/the-one-person-business-model-how-to-monetize-yourself/). His [product and distribution discussion](https://thedankoe.com/letters/how-to-become-a-millionaire-in-your-20s/) treats reaching interested people as a distinct task from creating something to sell.

Our application is founder testing followed by independent users, useful content drawn from actual experiences, reusable software, and a limited number of distribution channels. A founder's preferences are a starting hypothesis, not a market sample. Neither framework establishes that Yompaa will become viral, profitable or manageable within a particular number of hours.

## 3. Audience and the offer to test

The confirmed broad audience remains general friend groups. Initial recruiting should be narrower without changing eligibility or excluding later audiences.

Use two small discovery cohorts, provisionally six to eight adults per cohort after the applicable launch gates are met. These numbers are a manageable research design, not a statistically powered experiment.

| Cohort | Recruitment criteria | Main question |
|---|---|---|
| A: Established planners | Already reuse schedules or routines; sometimes have activities friends could join | Does selected social participation justify switching or maintaining a second tool? |
| B: Occasional planners | Already makes personal activity plans but has no strong daily-planner habit; coordinates with a small friend group | Does Yompaa provide enough standalone value to support repeat use after the first shared activity? |

Do not recruit only people predisposed to praise the founder. Record which participants are close contacts. Avoid interpreting differences between these self-selected cohorts as causal effects of the product.

Ask about the last actual scheduling and coordination incident, existing workarounds, frequency, information users refuse to share, and what would make them stop using the product. Observe creating a day, reusing a template, changing one routine occurrence and opening one plan to a selected friend. Have users explain what recipients will see before publication.

The first offer is a useful free planning experience with optional participation. It should not require abandoning an existing planner immediately. However, prolonged duplicate entry is itself a failure signal: find out whether users are transitioning, using Yompaa for a separate job, or receiving insufficient value.

## 4. Product economics and scope discipline

### Three linked hypotheses

1. **Personal utility:** blocks, categories, reusable templates, routines and honest reminders make repeat planning worthwhile.
2. **Social differentiation:** selected activities create additional opportunities without uncomfortable disclosure or coordination work.
3. **Paid convenience:** a narrower set of advanced capabilities saves enough recurring effort to justify payment.

Validate each separately. High daily opens do not prove paid value. An invitation with many responses does not prove planner retention. Successful planning does not prove a real-world activity occurred.

The core development sequence extends through P5: durable planning, safe reuse, accounts with the selected cloud scope, selected friend participation, then scoped guest sharing and supporting utilities. P4 already delivers the differentiated closed-beta vertical slice; P5 expands sharing. P0 probes feasibility of the selected online-reminder and local-storage contracts early; P3 implements the one opt-in cloud path. P6 validates distribution and one paid pilot; P7 holds extensions. See the roadmap for gates rather than treating every phase as authorized implementation.

### Retained ideas and deferral reasons

| Idea | Treatment | Evidence needed to revisit |
|---|---|---|
| Quick Date Poll and availability matching | Retained in P5; do not block the first P4 Open-to-Join test | Users need coordination before choosing a time |
| Shareable sanitized routines | P6 experiment after templates are safe | Actual demand to copy another person's reusable schedule |
| Full Plus and Host suites | One paid pilot in P6; expand separately | Repeated use, payment and manageable support |
| Friend Circles, Someday, Radar | P7 | Repeated difficulty organizing existing friend interactions |
| Memories, photos, recaps | P7 | Repeated social use sufficient to justify storage and moderation |
| Calendar synchronization | P7 | Duplicate entry is a material adoption blocker |
| LINE automation/shared identity | P7 integration candidate; links can precede it | Current link flow demonstrably fails an important task |
| Public feed, chat, strangers, marketplace, host fund collection | Outside early scope | Separate strategic approval and operational capacity |
| AI coach, life OS, broad goal tracking | Outside this product contract | A new validated problem and explicit scope decision |

Deferral preserves ideas without letting them inflate the first release. Branding can be unified before infrastructure is consolidated. Existing Interactive and LINE experiences are not presumed rebuilt, connected or available.

## 5. Growth through useful behavior

### Primary social loop

An owner plans an activity, explicitly approves the shared occurrence and audience, and allows requests. A friend sees the authorized plan, requests participation, receives the owner's decision, and may later plan or share an activity of their own.

For a recipient without an account, P5 may provide a scoped guest response journey. A successful guest action should precede an optional account or installation suggestion. It must not grant access to the owner's entire calendar or silently establish friendship.

This is a product-led acquisition hypothesis. A friend who responds once is useful participation, but is not automatically a retained customer or activated planner.

### Future routine loop

In P6, test a reusable routine containing intentionally approved generic activities. Remove private notes, addresses, real dates, participant identities and completion history by default. A recipient previews and imports a private copy. Imported content must not inherit source sharing, invitations or attendance.

Test copying demand before adding public search, rankings, creator payments or a marketplace. Users may prefer sharing a single example privately; a platform is not required to validate that behavior.

### Founder distribution

Start with one audience channel the founder can maintain and one clear destination: a usable planning or selected-activity journey. Suitable content describes a real scheduling obstacle, shows a truthful short demonstration, and lets the reader try the relevant task. Use synthetic examples or explicit permission for real data.

Repurpose a tested idea into a small number of posts. Do not commit to daily content, four SEO tools and several social channels simultaneously. Record content preparation time as acquisition effort. Search traffic, referrals and creator collaboration can follow observed demand; each should reuse the same product functionality.

Advertising spend is not authorized by this strategy. Evaluate paid acquisition only after understanding retained acquisition, the paid offer and contribution economics. Do not buy low-quality signups to meet a headline user target. Third-party posting and messaging also require the appropriate authorization.

## 6. Validation experiments and decision rules

| Experiment | Phase | Evidence to record | Decision supported |
|---|---|---|---|
| Founder everyday use | P1–P3 | Actual repeated planning, corrections, data issues, reminder limitations, fallback to TimeTune | Whether the five essential behaviors are usable |
| Two-cohort observation | P4–P5 | First task success, confusion, repeat use without personal prompting, reasons for stopping | Which first audience and workflow to improve |
| Selected-plan opportunity | P4–P5 | Authorized views, requests, approvals, unexpected-disclosure reports, organizer effort | Whether social benefit outweighs friction and privacy concerns |
| Guest response | P5 | Valid guest responses, abandonment point, optional conversion, repeat participation | Whether account requirements block useful participation |
| Routine-copy trial | P6 | Preview-to-import, subsequent edits/reuse, removal of unwanted content | Whether routine sharing deserves investment |
| One premium pilot | P6 | Actual payment, repeated premium use, cancellation/refund reasons, support time | Whether the selected paid offer is sustainable |

Use approximately four weeks for an initial repeat-use observation, extending it when activities occur less frequently. Compare successful tasks, recurring usefulness and user effort rather than app-open counts alone. Record cohort size and missing observations; report counts before percentages for small samples.

Predeclare experiment-specific decision thresholds before recruiting. Earlier 60% activation, 25% retention and similar targets were assistant hypotheses; they are not industry benchmarks or mandatory pass rates. Require zero known critical privacy/data-loss defects before continuing exposure, but do not mistake a small clean sample for security certification.

If users cannot plan reliably, fix that before growth. If planning works but sharing feels uncomfortable, refine control and audience selection before notifications. If the social benefit is strong but switching is weak, investigate a smaller companion workflow as a product proposal; do not automatically redesign the architecture. If interest does not become payment, reassess benefit and buyer rather than adding unrelated premium features.

## 7. Measurement contract — YP-25

Maintain a documented event dictionary, retention policy and eligibility rules. Minimize server collection for local-only users. Do not upload their plans to improve analytics. Instrumentation must follow [LEGAL_SECURITY.md](LEGAL_SECURITY.md), the selected data scope and applicable consent requirements.

| Metric | Definition and caveat |
|---|---|
| Activated planner | An eligible person/account completes a persisted meaningful planning action; local-only measurement may be device-level and must be labeled separately |
| Weekly Active Planners | Distinct eligible identities creating, editing, scheduling, completing or reusing a plan during seven days; passive opens excluded |
| Planning activation | New eligible accounts completing the chosen activation action within seven days / eligible new accounts with a full observation window |
| Week-4 retention | Activated cohort members performing a meaningful action during days 22–28 / original activated cohort eligible for that window |
| Template reuse | Users applying a template on a later distinct day / users who first applied one and completed the observation window |
| Social publication rate | Activated planners publishing an approved social occurrence / eligible activated planners; draft creation is excluded |
| Guest response rate | Distinct eligible guest sessions with a valid response / eligible guest sessions viewing the response page; sessions are not verified persons |
| Guest conversion | Guest responders securely linked to a newly created account within a declared window / eligible guest responders; no name-based identity merging |
| Confirmed social plans | Active published occurrences with an organizer and at least one distinct authorized joining participant confirmed for the current scheduleRevision; organizer is not counted as their own joining request; not proof of attendance |
| Repeat organizer | Eligible organizers publishing a second distinct social plan within 30 days / organizers with a full 30-day observation window |
| Paid retention | Subscriptions remaining active at a defined paid interval / subscriptions that started and are eligible for that interval |
| Operational load | Support incidents, handling minutes, variable cost and critical errors per declared volume of active users/requests |

Log `share_initiated` as intent. A button click, copied URL or successful native share-sheet response does not establish delivery or a new recipient. Count arrivals and actions separately. Exclude test accounts, staff rehearsals, known bots and duplicate retries consistently.

Do not send raw share tokens, full invitation URLs, titles, notes, locations, friend names or message text into analytics. Deduplicate authoritative business events on the server where applicable. Local telemetry is not proof of server publication.

If reporting a referral coefficient, use distinct newly activated referred identities per eligible referring identity over the same observation window. Report attribution coverage and cycle length. Deduplicate across channels; do not equate repeated visits or guest responses with new users.

## 8. Monetization and unit economics — YP-26

### Free value and premium hypotheses

Basic planning must include meaningful use of the five confirmed behaviors. Basic selected sharing and participation should support the product's value. Abuse limits and infrastructure limits are legitimate when disclosed; avoid promises of permanent unlimited service.

**Plus** may sell advanced routine reuse, recurrence, rescheduling, customization or integrations after demand is observed. **Host** may sell recurring organizer convenience, reusable invitation settings or participant administration. The exact boundaries remain hypotheses; advanced reminder tiers cannot remedy dishonest basic delivery claims.

Choose **one** offer for the first paid pilot based on repeated customer difficulty and willingness to pay. Plus is not automatically first because the interface is planner-first; Host is not automatically first because its proposed price is higher. Do not build complete suites simultaneously.

An interest form measures interest, not revenue. A pilot must deliver the advertised capability, describe limits, and provide clear price, renewal, cancellation and applicable refund terms. Billing, consumer-law review and provider configuration remain D-BILL gates. No purchase, payment activation or cloud spending is authorized here.

### Pricing hypotheses and recurring revenue

| Plan | Monthly hypothesis | Annual hypothesis | Annual price normalized per month |
|---|---:|---:|---:|
| Plus | THB 99 | THB 990 | THB 82.50 |
| Host | THB 299 | THB 2,990 | THB 249.17, rounded |

For mutually exclusive subscriptions, normalized MRR is:

`99 × Plus_monthly + (990 / 12) × Plus_annual + 299 × Host_monthly + (2990 / 12) × Host_annual`.

Annual cash receipts are not monthly recurring revenue. Resolve whether Host includes Plus before billing; do not count one included entitlement twice. Report discounts, tax treatment, pauses, failed payments and cancellations consistently.

**Illustration only:** 100 Plus and 10 Host subscribers on the proposed monthly prices produce THB 12,890 gross normalized monthly revenue. The same counts on annual prices produce THB 128,900 gross annual cash receipts when collected together, or approximately THB 10,741.67 normalized monthly revenue. Neither scenario predicts attainable customers or profit.

Let `R` be comparable revenue after refunds, discounts and taxes collected for authorities; `F` actual payment/billing fees; `V` variable hosting, storage, notification and other delivery costs; `S` variable support cost. Contribution is `R − F − V − S`. Operating result additionally subtracts fixed services, marketing, professional services and other operating expenses. Report founder hours separately and optionally value them for an economic-cost view; do not label unpaid labor as zero burden.

Use provider quotes and measured usage, not guessed fee percentages. Allocate costs once. Track paid acquisition cost, retained-customer acquisition cost and payback only with sufficient cohorts. A simple `ARPU / churn` lifetime-value estimate is not dependable while prices, retention and cohorts are unstable.

## 9. Solo-founder operating boundaries

Self-service setup, clear failure recovery, export, cancellation, narrow permissions and useful help reduce repeat work. Automation should cover demonstrated repetition; it should not hide unresolved exception handling.

Proposed pilot operating targets are to measure support twice weekly and keep routine support within a founder-selected weekly time envelope. A provisional envelope of two hours can be used for planning, but is not accepted capacity, a service-level guarantee or evidence it will suffice. Critical privacy and data-loss incidents need prompt triage regardless of that target. Do not promise 24/7 support or specific response times before an on-call plan exists.

Record handling time, recurring issue categories, failed jobs, recovery work and cost spikes. If workload repeatedly exceeds the agreed envelope, pause new acquisition, remove the root cause, reduce exposed scope or obtain qualified help. Do not continue growth simply because gross revenue is increasing.

P6 expansion requires demonstrated recurring value, understandable costs, manageable support and satisfaction of release gates. Success is sustainable customer benefit and contribution with a bounded workload. Large user counts and ambitious revenue milestones remain aspirations until measured.

## 10. Sources and interpretation

Verified 2026-11-26. These primary sources support framework attribution only; the product applications, experiments, prices and targets above are Yompaa-specific proposals.

- Acquisition.com, [The Value Equation course](https://www.acquisition.com/training/offers4) and linked [Pricing & Value Checklist](https://www.acquisition.com/hubfs/Offer%20Checklists%20-%20PDF%20Downloads/Pricing-Value-Checklist.pdf?hsLang=en).
- Acquisition.com, [Offer Creation Part 1](https://www.acquisition.com/training/offers5) and linked [Offer Creation Checklist](https://www.acquisition.com/hubfs/Offer%20Checklists%20-%20PDF%20Downloads/Offer%2BCreation%2BChecklist.pdf).
- Dan Koe, [The One-Person Business Model](https://thedankoe.com/letters/the-one-person-business-model-how-to-monetize-yourself/), 2022-10-08.
- Dan Koe, [How To Become A Millionaire In Your 20s](https://thedankoe.com/letters/how-to-become-a-millionaire-in-your-20s/), 2024-11-02; used for its product/distribution discussion, not its earnings claims.

No competitor download totals, third-party conversion averages or unsupported market-size estimates are required to justify this initial experiment. Future commercial claims need their own current evidence.
