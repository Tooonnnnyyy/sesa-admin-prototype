# apps/admin/
> L2 | Parent: /README.md · flows: docs/admin-prototype/FLOWS.md

Static-export Next.js client app. Hash routing, one React store, localStorage persistence. Domain names mirror upstream `packages/api` + `packages/db` so views port to tRPC without renaming.

## src/lib — domain (pure TS, tested)
- options.ts: fixed option lists, ACTIONS, Discord channels, categorical color slots; copy of upstream options/permissions lists.
- types.ts: entity, change-request, grant, audit, dashboard and persisted Data types.
- permissions.ts: can(), actionsFor(), writeMode(), canReview(), canDecide() (no self-review), settingsTabsFor()/widgetsFor() (department scope); proposed team/role defaults.
- model.ts: event status, validators, diff/applyPayload/project/hasConflict for change requests, factories, encode/decode (migrates withdrawn → draft), CSV, weekly stats.
- seed.ts: fixtures from the live site plus sample requests, registrations and audit rows; GitHub snapshot.
- widgets.ts: widget catalog and default layout per team.
- i18n.ts: EN/FR interface copy, label(), actionLabel() (plain permission names), date/relative formatters.
- router.ts: hash router with in-app back stack.
- store.tsx: StoreProvider/useStore; every mutation writes one audit row; announcement scheduler; request actions (save draft, updateRequest, withdraw, review → live/conflict/syncFailed, retrySync).
- model.test.ts: node:test suite for model, permissions and seed.

## src/components — shell and kit
- admin.tsx: route table, breadcrumb path, unsaved-changes guard, confirm and toast.
- Shell.tsx: sidebar (level 1), top bar (Back, path, ⌘K, EN/FR, theme), account menu.
- CommandPalette.tsx: ⌘K search over pages, records and permitted actions.
- ui.tsx: Btn, Badge/Status, Swatch, Tabs (level 2/3), fields, Avatar, Panel, Empty, Confirm, Toast (tone + one action, e.g. Retry).
- charts.tsx: dependency-free Columns, Bars, Meter with table toggle.
- nav.tsx: NavContext (go, back, setDirty, toast, confirm).

## src/views — pages
- Login.tsx: Discord sign-in button, then a persona chooser for review.
- Dashboard.tsx + widgets.tsx: per-team widget grid; widgets read the store only.
- Events.tsx: list tabs and record tabs (details, registrations, schedule, activity).
- EventForm.tsx: event page form; exports EventFields (EN/FR panels), errorText, firstLang.
- Resources.tsx: color-coded list, ResourceForm; exports ResourceFields.
- Team.tsx: teams, members, MemberForm; exports MemberFields.
- Permission.tsx: issue #437 review flow. Review queue / My requests / History, ReviewModal, RejectDialog, ApproveDialog, RequestEditor. Reuses the *Fields components, so a request edits the same fields as the record page.
- Settings.tsx: general, roles matrix and grants, integrations, audit log, data.

## src/app
- layout.tsx, page.tsx, globals.css → styles/base.css, shell.css, components.css, views.css.

[PROTOCOL]: Update this header on change, then check CLAUDE.md
