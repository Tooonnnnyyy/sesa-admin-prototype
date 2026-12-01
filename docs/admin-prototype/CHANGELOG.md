# Design changelog

## 0.3.2 — 2026-11-30 · #437 audit pass

Four independent reviews (flow chart, code logic, heuristic UX, share-readiness) found 78 items; this release fixes the ones that affect the review flow.

- Two open tabs no longer overwrite each other's saves.
- Approve changes the record by the request only; Sync to Discord starts at the requester's choice.
- A failed Discord post stays on the request ("Not posted to Discord") with Retry in the review modal, not only in an 8-second toast. The approve dialog warns when Discord is offline.
- The diff shows values exactly as typed (no capitalised URLs or translated text). Decided requests compare Before vs Proposed. Conflicts name the moved field and show "When requested: …"; the approve dialog warns before a doomed approval; queue rows show a Conflict badge.
- Save draft keeps the reviewer's note. Requesters can delete a Draft; an untouched new request cannot be saved as an empty draft.
- Browser Back and closing the tab ask before dropping unsaved edits; Esc asks before dropping a typed comment.
- History is scoped to own, reviewable or audit-access requests. Counts and badges show only requests you can decide.
- Closing a request returns to the tab (and filter) it came from, without jumping to the top.
- Fixed the dashboard "Registrations per week" chart and the date fields overlapping at 1024px. Form errors are full sentences in EN and FR.
- Docs: repo is public; run commands; REVIEW.md rewritten for v2; FLOWS §6 adds decisions 9–14 from the team's Discord feedback.
- Figma page 05 follows the #437 chart edge for edge: 14 new frames (A1b queue after submit, conflict review → approve warning → "Conflict · stays pending", Discord-offline approve → sync failed → Retry → synced, M2b draft editor with Delete draft, M3b discard dialog for new requests, M6/M7 requester views after approve/reject). The audit script finds no dead ends, self-links or overlaps.
- Figma editability: 16 text styles (v2/H1 … v2/Micro Bold) applied to all 2,456 text nodes; info banner bound to a color/info variable (6.3–6.9:1 dark); 235 default layer names replaced by role names.

## 0.3.1 — 2026-11-28 · Department scope and QA pass

- Each department sees its own tools. Settings shows General to everyone; Roles & permissions to Co-Directors; Integrations and Data to Development and Co-Directors; Audit log to members with audit access. Dashboard widgets and ⌘K follow the same rules (GitHub only for Development and Co-Directors).
- Plain language: permission codes such as `event.propose` are replaced by names such as "Request new events".
- Fixed: the GitHub widget re-fetched on every render (flashing Sync button, GitHub rate limit). It now fetches once per 5 minutes; Sync refreshes on demand.
- Images keep their full frame: event images, thumbnails and previews use contain-fit on a neutral backdrop, so no part of an image is cropped. Avatars stay circular.
- Figma page 05 gains 8 screens (event schedule, new event, Development dashboard, Settings General / Roles & permissions / Integrations, member profile edit, command palette) with 86 nav and in-screen links; Settings is linked from every sidebar and follows the department scope. Real event images (fit, never cropped) and team photos replace grey placeholders on pages 05 and 06.
- Fixed phone layout: forms and member pages no longer scroll sideways; the top bar shows the current page only; the announcement schedule no longer clips status badges.

## 0.3.0 — 2026-11-28 · Review flow (uOttawaSESA/sesa-website#437)

- Event permission splits into **Review queue / My requests / History**. The queue shows only requests the reviewer may decide, with search and kind filters.
- Requests gain **Draft**: Save draft (no validation), Submit for review (validated), Withdraw → Draft. Event, resource and profile pages offer Save draft in request mode.
- **Edit modal** for Draft and Rejected requests: same fields as the record page (EN/FR tabs), inline errors, reviewer's note banner, Discard changes confirmation.
- **Review modal** over the queue: current vs proposed diff with highlights, requester and timestamp, comments. Own requests are read-only ("A co-director decides it").
- **Reject dialog** requires a note. **Approve dialog** has Sync to Discord (events, profiles). Toasts: Approved · live, Conflict · stays pending, Discord sync failed · Retry.
- Conflict check: update requests store the record's `base` values at submit time.
- Figma page "06 · Review flow (#437)": 11 editable screens in Member and Approver sections (M1–M3, A1–A8) with 23 prototype links. New components: Banner, Toast, Toggle, Field; Status gains Draft; Button gains Danger and Ghost.
- Seeds cover every status (Yanis Siani: Draft, Pending, Rejected, Approved), a stale request (Hack the Hill) and a reviewer's own request (Sophia Hopkins).

## 0.2.0 — 2026-11-27 · Team feedback round

- Level-1 **Event permission**: Events team submits requests; Communications approves, rejects with a reason, or comments. Same queue for resources and profile edits (upstream `change_requests`).
- Event lifecycle Pending → Ready → Scheduled → Live → Completed / Cancelled; go-live scheduling and Announce now with a 5-minute undo (`event.announce`).
- Registrations per event: Registered / Waitlist / Checked in / Cancelled with cancel time, CSV export.
- Sign in with Discord (account chooser for review); per-team dashboards with customizable widgets, "Since you last signed in" changelog, charts, live GitHub PRs/commits, Discord bot status.
- Teams and members editable; roster, photos, titles and links mirror sesa-aegl.ca (emails omitted).
- Resource categories and formats color-coded with the validated categorical palette.
- Path breadcrumb + Back on every page, ⌘K palette, one-tap EN/FR and theme. Explanatory small text and "local demo" labels removed; 13px density.
- Roles & permissions matrix + extra grants (`member_permissions`), Discord/GitHub integrations, audit log with Discord delivery state.
- UX flows: [FLOWS.md](FLOWS.md) and FigJam board.
- Figma page "05 · v2 Prototype": 7 editable screens built from new v2 components (Button, Status, Swatch, Nav item, Sidebar, Top bar) bound to SESA/Admin variables, with click-through links. Photos are placeholders (plugin API cannot load remote images).
- Stable preview now serves v2 without Vercel login.

## 0.1.0 — 2026-11-13

- Source-grounded SESA palette, terminal logo and Raleway typography.
- Overview, events, resources and team profile review flows.
- EN/FR event content states and inline validation, empty search, save success/failure and retirement confirmation.
- Light/Dark variable modes and prototype switch.
- Mobile Overview and Events examples.
- Private development repository and Figma-first member review workflow.

Open: member sharing proof, actual presentation clicks, lead's final admin scope/RBAC, retro font decision and full mobile editor design.

## Functional prototype refinement

- Matched live source logo, VCR display/Monocode fonts, Raleway body, gradient actions and square outlines.
- Implemented mock-only Events/Resources/Members workflows and local persistence, Light/Dark, validation and feedback.
- Refined Figma edit entrances and clarified English UI chrome; saved personal-file changes only.
- Owner requested rapid prototype delivery and deferred extra QA. Shareable static preview authorized; repository stays private.
