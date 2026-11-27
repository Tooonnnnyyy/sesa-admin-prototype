# Design changelog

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
