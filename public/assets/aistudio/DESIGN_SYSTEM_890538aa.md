# Yompaa v3.0 — Design System and Interaction Contract

**Version:** 3.0.1 · **Reviewed:** 2026-11-26, Asia/Bangkok  
**Status:** Review-ready design specification, not rendered production UI. Copy follows selected D-REM=A and D-SYNC=A in [PRD.md](PRD.md); actual delivery/sync claims remain evidence-dependent.

## 1. Design intent and provenance

The founder selected Modern & Fun and later requested a white background, dark mode and an Electric Pop palette: lime `#BBF500`, blue `#0047FF`, orange `#FF7800`, brown `#925B38`. Those preferences replace the earlier assistant-proposed purple palette. On 2026-11-27 (PRD U-19, Visual Identity & Illustration System Addendum v1.1 superseding visual Addendum v1.0), the founder established **Playful Minimalism × Custom Geometric SVG Illustrations × Intentional Color Blocking** and **Functional Core, Playful Surroundings**, explicitly rejecting visually crowded multi-hue combinations. Semantic assignments, color-hierarchy defaults, geometric grammar, spacing and component patterns below are **E design baselines**, not approved final artwork or implementation evidence.

Use **Yompaa** consistently in product text, app display name and metadata. Do not alternate with Yompa or LinkTime in the new interface. Legacy identifiers are outside this new build. The capybara with an orange and sprout/leaf is the established concept; `D-ASSET` remains OPEN and no inspected, licensed final asset is included in this package. Use a text wordmark or neutral placeholder until the founder provides the asset. Do not copy another brand's mascot or claim AI artwork is an approved logo.

Provisional product tagline: **Plan your time. Live your life.** Provisional Thai: **จัดเวลาของคุณ ให้ชีวิตได้มากกว่าเดิม**. They are H copy choices, not trademark clearance. On small app screens, favor a clear task heading over a repeated slogan.

The visual priority is today's plan. Friendship appears as a useful option associated with an activity, not a feed users must inspect before finding their schedule. Rest and unscheduled time are legitimate; avoid guilt, full-day productivity scores or competitive streaks.

## 2. Color tokens and contrast

### 2.1 Theme values

| Token | Light | Dark | Intended use |
|---|---|---|---|
| `canvas` | `#FFFFFF` | `#12161C` | Main background |
| `surface` | `#FFFFFF` | `#1B2430` | Sheets/cards |
| `surface-muted` | `#F3F5F8` | `#222D3B` | Secondary grouping |
| `text` | `#101820` | `#E7ECF4` | Body/headings |
| `text-muted` | `#606878` | `#AAB4C2` | Supporting text; verify against actual surface |
| `action` | `#0047FF` | `#BBF500` | Primary control fill |
| `on-action` | `#FFFFFF` | `#101820` | Primary label |
| `link` | `#0047FF` | `#8EA7FF` | Inline link and selected text |
| `brand-lime` | `#BBF500` | `#BBF500` | Controlled highlight; dark text |
| `brand-blue` | `#0047FF` | `#0047FF` | Brand fill; do not use as small text on dark canvas |
| `brand-orange` | `#FF7800` | `#FF7800` | Activity accent; dark text |
| `brand-brown` | `#925B38` | `#925B38` | Mascot/secondary brand fill, white label where verified |
| `danger` | `#B42318` | `#FFB4AB` | Error/destructive label; include text/icon |

`border`, hover, disabled and focus tokens require component-level verification against adjacent colors. A token pair working on canvas does not guarantee it works on every tinted card. Use light tint surfaces for category cards; do not fill the full calendar with saturated accents.

### 2.2 Computed reference pairs

These ratios were calculated from the opaque hexadecimal colors using sRGB relative luminance. They are arithmetic checks, not a rendered accessibility audit. Ratios are rounded for reporting; pass/fail uses the unrounded value.

| Foreground / background | Contrast | Use |
|---|---:|---|
| White / blue `#0047FF` | 6.277:1 | Primary button text |
| Ink `#101820` / lime `#BBF500` | 13.782:1 | Lime cards/buttons |
| Ink `#101820` / orange `#FF7800` | 6.765:1 | Orange labels/cards |
| White / brown `#925B38` | 5.562:1 | Brown filled badges |
| Muted `#606878` / white | 5.602:1 | Secondary light text |
| `#E7ECF4` / dark canvas `#12161C` | 15.297:1 | Dark body text |
| `#AAB4C2` / dark canvas | 8.656:1 | Dark supporting text |
| Light link `#8EA7FF` / dark canvas | 7.882:1 | Dark inline links |

**Disallowed for normal body text:** white on orange (2.645:1), lime on white (1.298:1), and brand blue on dark canvas (2.891:1). Preserve the user's colors through safe roles rather than replacing all colors or claiming the raw palette is universally accessible.

Target WCAG 2.2 AA. Its text contrast criterion uses 4.5:1 for normal text and 3:1 for qualifying large text; this specification uses stronger product defaults where practical. [W3C contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Status meaning must also be present in words and icons.

### 2.3 Intentional color blocking and restrained color hierarchy (Addendum v1.1)

The palette is a shared brand vocabulary, not a requirement to use every hue on every screen or illustration. Do not stack saturated panels on the daily planner; the PWA keeps a white light canvas (`#FFFFFF`) and dark canvas (`#12161C`).

- **Default composition rule (E baseline):** one dominant brand hue + neutrals + zero or one subordinate brand accent. Prefer same-hue tints and negative space before introducing a second saturated hue. Evaluate surrounding surface, illustration and CTA together as one composition; verify actual foreground/background and focus contrast.
- **Functional preservation:** user-selected category colors, status indicators, mascot artwork (once `D-ASSET` is cleared) and approved share-card customization remain distinct functional roles; do not suppress functional meaning or force rigid menu color-coding. Record deliberate exceptions for authored compositions.

| Context (E suggested default, not mandatory) | Dominant | Treatment |
|---|---|---|
| Daily planning / populated Today | Neutral canvas | Existing action token (`#0047FF` light / `#BBF500` dark), restrained functional category accents, no saturated hero |
| Expressive planning intro / templates | Lime | Lime surface or shape, ink/white calendar geometry, optional small blue detail |
| Discovery / outdoors | Blue | Blue surface or silhouette, optional lime focal shape, same-hue blue tint |
| Friends / invitations / connection | Orange | Orange or orange tint, ink/white geometry, optional single blue or lime accent (not both by default) |
| Rest / personal moments | Brown | Brown or brown tint, cream/white quiet geometry, optional small lime accent |

## 3. Type, spacing and responsive foundations

Use readable Thai and Latin typography. Start with system sans-serif fallbacks; Noto Sans Thai and Inter are optional bundled candidates after licence review. Do not load third-party fonts that introduce unassessed tracking or fail offline without fallback. Keep text selectable.

Suggested scale: body 16px/1.55, supporting text 14px/1.5, section heading 20px/1.35, page heading 26–28px/1.25. Avoid shrinking important Thai content to fit a card. Support text resizing and longer English/Thai labels without clipping.

Use a 4px spacing base with common 8/12/16/24/32px steps. Page padding 16px on phones; card radius 12–16px; modal/sheet radius 20px. These are consistency defaults, not decoration requirements.

Design first at 360–430 CSS px, and test 320px plus larger text. On desktop, cap readable content width and use a side navigation rail; do not stretch a phone timeline across the monitor. The page must not scroll horizontally. A weekly view can use a day selector plus agenda on narrow screens, rather than seven unreadable narrow columns.

Primary controls SHOULD have at least 44×44 CSS px usable hit areas. This is a product target; WCAG 2.2 AA's minimum target criterion is 24×24 subject to stated exceptions, not a universal 44px legal rule. [W3C target-size guidance](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).

Provide safe-area padding, keyboard-aware sheets, visible focus, proper labels and button semantics. Every drag action needs an alternative edit/move control. Respect `prefers-reduced-motion`; small transitions should clarify state without blocking input.

### 3.1 Geometric grammar and layout density (E defaults, Addendum v1.1)

For future authored SVG scenes (not implemented in P1), build flat, recognizable compositions from circles, ellipses, rounded rectangles, wedges, arcs and simple curves with asymmetric balance, overlap/offset depth (no routine gradients, shadows or glass), fill-led shapes with selective outlines, and shared viewBox conventions (e.g., `160×160`, `320×180`). Avoid enlarged generic Lucide icons as illustrations, ornamental emoji, card-in-card stacks or identical decorative cards.

Illustration intensity is context-dependent:

- **Quiet:** Populated Today, calendar, activity editor, tasks, settings, errors, privacy, sync and billing. No decorative hero; functional icons/labels only. Empty Today preserves full-day derived gap behavior and immediate create access.
- **Light:** Template/routine empty or intro states, friend empty states, selected confirmations (at most one compact scene per state, never per list row).
- **Expressive:** Public discovery/interactive surfaces, marketing pages, opt-in share cards and optional onboarding, with CTA, readable copy and accessibility remaining primary.

## 4. Navigation and core surfaces

Mobile navigation: **วันนี้ / ปฏิทิน / สร้าง / เพื่อน / ฉัน**. “สร้าง” is an action opening a bottom sheet, not an empty destination. Hide unavailable actions in production; do not add premium or future menus merely to populate navigation.

### Today

Date navigation → continuous chronological personal timeline (scheduled timed blocks interleaved with quiet derived unscheduled gaps) → optional unscheduled task section (`งานที่ยังไม่ลงเวลา` / `Unscheduled Tasks`) → small relevant social section when implemented. Derived unscheduled gaps (`ยังไม่มีแพลนช่วงนี้` / `Unscheduled`) are computed dynamically from actual local calendar day boundaries (supporting 23h/25h DST days and overnight clipping), never persisted or exported, visually quieter than scheduled blocks, and never treated as social availability. Tapping a gap opens the shared activity editor pre-filled to that gap's start and a duration capped to the gap length (no invalid draft for sub-minute gaps). Informational all-day items stay visibly separate and do not consume timed clock slots. The current-time marker cannot imply elapsed activities are completed or missed. Short events need minimum readable height with accurate time labels, not distorted duration labels. Overlaps receive a clear overlap indicator; no silent rearrangement.

**Planner-first item presentation (U-20):** Scheduled timed blocks, all-day items and reused agenda/week schedule items must **not** display completion checkboxes, Done toggles, clickable completion circles, checkmarks, strikethrough, completion fading or reserved checkbox columns. Reclaim horizontal space for time, title and category; previously completed activities render normal readable titles and remain in their timeline slots. Unscheduled tasks render as plain items (title, optional due/scheduled context, visible `ลงตาราง` / `Schedule` action and edit access) without row checkboxes. **E implementation default:** Optional task-only completion/reopen lives only as a secondary text action inside task details (with a quiet collapsed recovery disclosure for completed tasks, never a checklist or dashboard, and never crossing out or hiding linked scheduled activities). Future phases must not reintroduce schedule checkboxes.

Provide clear private/shared markers only where useful. “Private” means other users cannot access the plan; it does not mean “never stored on a server.” Storage status is communicated separately under D-SYNC.

### Create/edit activity

Use one shared editor for normal creation, editing and creation from a timeline gap, applying progressive disclosure. For a normal timed activity, prominently show only: Activity title, compact selected calendar date (with discoverable date override), Start time, and synchronized Duration OR End time (user can edit/switch either without entering both; 30-minute default fallback capped to gap length when opened from a gap). Title-only + Save succeeds immediately with neutral uncategorized default. Optional fields (Category, explicit Start/End date override, All-day mode, Location, Notes, Busy, Reminder preference with honest P1 local note, and future recurrence/sharing) live under `รายละเอียดเพิ่มเติม` / `More details`. Selecting a category applies its default duration only if the user has not edited time (capped to gap length when opened from a gap). Show explicit dual dates for overnight blocks. Date/time input must allow precise keyboard entry, not drag-only selection.

Sharing is collapsed by default for a personal creation flow. Category settings can prefill a **suggestion** but the final save remains private until the owner deliberately opens and confirms the sharing preview. Do not hide a broadened audience behind a single generic Save button.

### Templates and routines

Use a simple template list with count and last-used context. Show the source version in advanced details, not as jargon in the main flow. Apply preview displays existing items, proposed additions, overlaps and the choice to skip or intentionally keep a conflict.

A recurrence editor initially offers once, daily, or chosen weekdays, with start and optional end date. Editing an occurrence asks “ครั้งนี้” or “ครั้งนี้และครั้งถัดไป” with a count/preview. Do not offer a vague “change all” that rewrites history. If a DST transition needs interpretation, show the resolved local time before the user accepts it.

### Friends' plans

Show only authorized upcoming occurrences. Separate viewable-only and request-to-join entries. Use a finite list with date filters; no public endless feed. A missing schedule is “ยังไม่ได้แชร์เวลา,” not “ไม่ว่าง” and not an online-status signal.

### My account/settings

Theme: System/Light/Dark, default System with first-use support. Include data location/sync status, export/import, reminder capabilities, audience/link management, block/report, help and deletion. Paid account management appears only when implemented.

## 5. Sharing and state language

| Internal concept | Preferred Thai label | Meaning |
|---|---|---|
| Personal timeline | เวลาของฉัน | Private planning view |
| Unscheduled interval | ยังไม่มีแพลนช่วงนี้ | Not an availability declaration |
| Explicit availability | แปะคิวว่าง | Owner has chosen to share availability |
| Private | เฉพาะฉัน | No recipient access |
| Busy-only | ให้เห็นแค่ว่าไม่ว่าง | Interval without private title/details |
| Friends / selected audience | เพื่อน / เลือกเพื่อน | Authenticated audience, subject to current permissions |
| Open to Join | เปิดให้เพื่อนขอไปด้วย | Participation requests allowed |
| Request | ขอไปด้วยคน | Not a confirmed seat |
| Pending | รอเจ้าของแพลนยืนยัน | Owner decision not yet received |
| Confirmed | ยืนยันแล้ว | Current schedule revision accepted |
| Reconfirmation | รายละเอียดแพลนเปลี่ยนแล้ว กรุณายืนยันอีกครั้ง | Show changed time/date/location; previous agreement does not cover the new arrangements |
| Local pending share | บันทึกในเครื่องแล้ว ยังไม่อัปเดตให้เพื่อน | Other people see last acknowledged version |
| Device storage | เก็บบนอุปกรณ์นี้ | Not a cloud backup |
| Synced | ซิงก์กับบัญชีแล้ว | Use only after server acknowledgement |
| Publish | ยืนยันและแชร์ | Explicit sharing action |
| Revoke | หยุดแชร์ลิงก์นี้ | Prevent future access, not erase screenshots |

Use short natural language and optional detail. Avoid showing “shared_projections,” Firebase, subscription endpoints, RRULE or tombstones in normal user flows. Explain “needs internet to update friends” when that helps a decision.

For a preview, show audience, occurrence date/time, approved description/location, participation mode and whether a link could be forwarded. Never show the whole surrounding private schedule. For a busy-only preview, title, notes, place and participants must be absent from the payload, not just hidden by design.

Initial capacity means additional joining participants, excluding the organizer. Label it clearly, for example **รับเพื่อนไปด้วยได้สูงสุด … คน (ไม่รวมคุณ)**. Show confirmed and awaiting-reconfirmation reservations separately; both can occupy a seat, while an interested or pending unapproved response does not. Do not count the organizer as their own request.

## 6. Reminder and synchronization honesty

The UI must distinguish:

| State | What to communicate |
|---|---|
| Reminder preference saved locally | Setting saved; no claim of server scheduling |
| Permission not granted/unsupported | Enable instructions or limitation appropriate to actual capability |
| Server schedule acknowledged | Scheduled under supported conditions; no claim it will always arrive on time |
| Dispatch attempted/accepted | Internal operational state, not “delivered to your phone” |
| Offline edit to scheduled reminder | Local time changed; server reminder update pending |
| Expired/invalid subscription | Needs user action; avoid repeated hidden failures |

Default lock-screen wording is generic. Detailed activity text requires an intentional setting explaining exposure on the lock screen. Ask notification permission after a relevant action, not at first page load. Offer test notification only as a device check; passing once does not guarantee future delivery.

D-REM A and D-SYNC A are selected. Keep local-only, opted-in/pending sync and server-acknowledged sync visibly distinct. A sign-in button cannot imply planner upload. Before enabling initial personal background reminders, explain that the selected workspace must be synced, show its upload scope, and obtain separate device/reminder authorization. If the user keeps the workspace local-only, show foreground-only reminders. Publication notices use the separately authorized shared occurrence. Do not show working cloud controls before their P3 implementation or promise an exact offline alarm.

Browser install permission, notification permission, product sharing authorization and optional marketing consent are distinct. No combined acceptance wall.

## 7. Cards, previews, mascot and motion

P5 exports square 1080×1080 and story 1080×1920 cards from approved fields. Use deterministic rendering and fallback fonts. Provide preview, copy link and image download alternatives. A picture of a URL or a visual button is not necessarily a clickable invitation; let users copy/share the actual URL separately.

Generic link unfurls are the privacy default. Specific title/place details can be included only when deliberately approved for external previews; cached third-party previews may survive revocation. Do not claim LINE or Instagram posted content merely because a share sheet opened.

Use the mascot selectively in onboarding, empty state or small success moments once `D-ASSET` is resolved. Keep the daily timeline usable without decorative assets. No per-session generated images, autoplay audio, large looping animation or celebration for every task. If animation is provided, keep a static reduced-motion equivalent.

### 7.1 Future-phase reusable SVG illustration system (E architecture, not implemented in P1)

When authorized in later phases (starting with at most 1–2 scenes in P2 after core template/routine functionality is stable), build small original local SVG React components/static assets reusing existing semantic theme tokens (no runtime AI generation, third-party image requests, heavy graphics libraries or private data in generic SVGs). Decorative SVGs must use `aria-hidden="true"`, non-focusable semantics and instance-safe IDs; informative scenes require localized accessible names or adjacent visible HTML text. Static first; optional transform/opacity transitions (150–300ms) must have a static `prefers-reduced-motion` equivalent and never show success before acknowledgement. Initial **E** size target to measure against actual build deltas: ~2–8 KB minified per scene without importing future catalogs into the Today critical path.

- **Reference scene ideas (not a build queue):** Planning (P2 optional after P1), Routine (P2), Connection (P4), Invitation (P5), Discovery / Rest (P6 if justified), Mascot (only after `D-ASSET` clearance).

Routine sharing in P6 requires a separate sanitized preview. It must not reuse a raw daily screenshot containing private dates, locations, contacts or completion history by default.

## 8. Interaction recovery and accessibility acceptance

All primary journeys support loading, empty, locally saved, pending network, success, failed, denied and expired/revoked states where applicable. Distinguish transient retry from permission failure. Preserve form input after recoverable failures; never create repeated activities because a user retried a save.

Local undo can reverse a reversible local edit. A published cancellation or notification already sent cannot be represented as if it never occurred. An explicit corrective update may be needed.

**DS-01:** At 320/360/430px and enlarged text, no page-wide horizontal overflow or clipped primary action.  
**DS-02:** Automated contrast checks and manual rendered checks pass for real token pairs; light/dark screenshots reviewed.  
**DS-03:** Keyboard and screen-reader checks cover create/edit, template preview, occurrence scope and sharing confirmation; focus returns after sheet close.  
**DS-04:** Color is not the sole distinction for private/shared/unknown/pending/confirmed.  
**DS-05:** A user can accurately describe what a friend will see before sharing; payload tests confirm that description.  
**DS-06:** Reduced motion, denied notifications, unsupported share API and offline state each have usable alternatives.  
**DS-07:** No fake social activity, artificial counters, unimplemented buttons or unsupported reminder success copy in a real account.  
**DS-08:** Copy/date formatting uses centralized strings, locale-aware presentation, 24-hour Thai defaults and Gregorian internal dates; a Buddhist year display is never written back as a Gregorian storage year.

## 9. Sources and verification scope

- [WCAG 2.2 standard](https://www.w3.org/TR/WCAG22/), [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), checked 2026-11-26.
- Founder preference evidence is recorded in PRD U-04/U-14/U-15. Palette ratios are original arithmetic checks performed for this document.
- All layouts and interaction recommendations are proposed product designs. No screen implementation, browser accessibility audit or approved final mascot artwork is implied.
