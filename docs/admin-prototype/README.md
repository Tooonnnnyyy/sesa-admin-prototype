# SESA admin prototype

Private development workspace. Review the functional web demo or the personal Figma file.

- Review flow #437 (Figma): [editable page](https://www.figma.com/design/kasjCG1BmPLoU2RkCcTFMB?node-id=69-1121) · [member click-through](https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=69-1183&starting-point-node-id=69%3A1183&scaling=scale-down) · [approver click-through](https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=70-1421&starting-point-node-id=70%3A1421&scaling=scale-down)
- [UX flow chart (FigJam)](https://www.figma.com/board/SWY3BVxAiu1uhGOGXg9Tyv) · [UX flows in repo](FLOWS.md)
- [Open shareable web preview (v2, no login)](https://sesa-admin-preview.vercel.app)
- [Figma v2 click-through](https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=64-1135&starting-point-node-id=64%3A1135&scaling=scale-down) · [v2 editable page](https://www.figma.com/design/kasjCG1BmPLoU2RkCcTFMB?node-id=63-1121)
- [v1 Figma click-through](https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=8-2&starting-point-node-id=8%3A2&scaling=scale-down)
- [v1 editable design](https://www.figma.com/design/kasjCG1BmPLoU2RkCcTFMB?node-id=8-2)
- [Implementation plan](IMPLEMENTATION.md)
- [Review guide](REVIEW.md)
- [Verification boundary](VERIFICATION.md)
- [Design manifest](design-manifest.json)

## Current scope (v2)

Sign in → role dashboard → Events (Upcoming/Past/Cancelled; record tabs Details/Registrations/Schedule/Activity) → Event permission (approve/reject/comment) → Resources (color-coded categories) → Team (editable teams, members, photos) → Settings (roles matrix, grants, Discord/GitHub, audit log, data). See [FLOWS.md](FLOWS.md). Data model follows upstream main (`change_requests`, `member_permissions`, `audit_log`, `can(actor, action)`); open schema decisions are listed in FLOWS.md §6.

### v1 scope (2026-11-13)

Overview; events list; English/French event editing; event preview; new event and validation; resources list/editor; team profile list/editor; success, failure, empty search and retirement states; mobile Overview and Events; Light and Dark modes.

The web prototype in apps/admin supports arbitrary inputs, search, filters, sorting, paging, validation, preview and browser-local saves using synthetic examples. It has no backend login/database. Figma remains a representative click-through, so text inputs and search there are illustrative.

## Visual source

The SESA Mood Board and Inspiration, Brand Kit Inspiration, existing terminal logo and public monorepo informed the draft. Brand colors come from `apps/web/src/app/[locale]/globals.css`: charcoal #1B1B1B, violet #8824DC, magenta #AC1FA0, thistle #AB9DB6. Admin surfaces, borders, semantic status colors and Light mode are proposals. Body uses Raleway. VCR OSD Mono / Monocode are unavailable in the connected Figma renderer, so retro display typography remains open for review.

## Review loop

1. Tony checks the current prototype.
2. Confirm the personal Figma file allows intended members to view and comment; verify with a separate member account.
3. Send the prototype URL manually to the team. This work did not send messages to members.
4. Collect one actionable comment/issue per screen and theme. Include viewport, expected behavior and proposed acceptance criterion.
5. Revise the same Figma file so review links stay stable. Record changes in CHANGELOG.md.
6. Build only the approved scope, then prepare an upstream SESA PR.

## Repository relationship

This is an independent **private** repository with a preserved baseline of `uOttawaSESA/sesa-website` at `63f38dbb42a7eb2ba77b3ed24b70e9e4d2f8698d`. It is not a GitHub fork. Upstream remains the integration target. Your private remote is named `tony`; the SESA remote is currently `origin`, and the default push remote is `tony`.

A private independent repository cannot directly serve as a fork-network PR head. When the team approves the work, port the reviewed files to a clean branch based on current upstream/main and push that feature branch to an authorized PR source. The owner decides the final source location at that time. Do not publish this private history just to make a PR.

## 中文

私有仓库用于后续开发和反馈跟踪；成员可通过 web preview 或个人 team 下的 Figma 链接审阅 UI；web demo 的修改仅保存在各自浏览器。设计并未接入真实数据库。团队确认范围后，在最新组织主分支上准备干净 feature branch，再向 SESA 提 PR；私有说明和个人 workflow 不随 PR 提交。

## Preview updates

Build `corepack pnpm --filter admin build`, copy only apps/admin/out to an isolated temporary folder, use a static Vercel config (`framework: null`, no build command), and deploy to the personal project `tony-7d93/sesa-admin-preview`. Never deploy the monorepo root or copy any .env files. The stable review URL stays the same.
