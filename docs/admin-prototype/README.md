# SESA admin prototype

Design and working prototype for the SESA admin panel. Frontend and design only: the backend (auth, permission engine, uploads, Discord bot) is tracked in uOttawaSESA/sesa-website issues #431, #434, #435 and #436.

## Start here

| What | Link |
|---|---|
| Live web prototype (always the latest build) | https://sesa-admin-preview.vercel.app |
| Figma · full click-through (sign in → every feature) | [open](https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=64-1135&starting-point-node-id=64%3A1135&scaling=scale-down) |
| Figma · review flow #437, member side | [open](https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=69-1183&starting-point-node-id=69%3A1183&scaling=scale-down) |
| Figma · review flow #437, approver side | [open](https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=70-1421&starting-point-node-id=70%3A1421&scaling=scale-down) |
| Figma · Development dashboard | [open](https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=74-1774&starting-point-node-id=74%3A1774&scaling=scale-down) |
| Figma · editable file (all screens and components) | [open](https://www.figma.com/design/kasjCG1BmPLoU2RkCcTFMB?node-id=63-1121) |
| UX flow chart (FigJam) | https://www.figma.com/board/SWY3BVxAiu1uhGOGXg9Tyv |
| Flows, rules and open schema decisions | [FLOWS.md](FLOWS.md) |
| Change log | [CHANGELOG.md](CHANGELOG.md) |

**Try it:** open the live prototype, choose *Continue with Discord*, then pick an account.
Yanis Siani (Events) shows the member side of #437: Draft, Pending, Approved and Rejected requests.
Sophia Hopkins (Communications lead) shows the review queue, including her own read-only request.
Adam Thompson-Sharpe (Development lead) shows the Development dashboard; Rayen Ben Tamarzizt shows the Co-Director view; Mehdi Semmar (Events lead) can change locations directly.
Demo data lives in your browser. Settings › Data › Reset restores the sample data.

**Give feedback:** comment on the exact Figma frame (any Figma account can comment; a uOttawa education account works), or open an issue on this repo with the screen URL, what you expected and the change you want. See [REVIEW.md](REVIEW.md).

**Run the source:**

```bash
corepack enable
pnpm install
pnpm --filter admin dev        # http://127.0.0.1:3100, no .env needed
pnpm --filter admin test       # domain tests (node:test)
pnpm --filter admin build      # static export to apps/admin/out
```

The admin app lives in [apps/admin](../../apps/admin); its file map is [apps/admin/CLAUDE.md](../../apps/admin/CLAUDE.md).

**Review flow (#437):** implemented exactly as the issue's flow chart. See [FLOWS.md §2b](FLOWS.md).

## More

- [v1 Figma click-through](https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=8-2&starting-point-node-id=8%3A2&scaling=scale-down) · [v1 editable design](https://www.figma.com/design/kasjCG1BmPLoU2RkCcTFMB?node-id=8-2)
- [Implementation plan](IMPLEMENTATION.md) · [Review guide](REVIEW.md) · [Verification boundary](VERIFICATION.md) · [Design manifest](design-manifest.json)

## Current scope (v2)

Sign in → role dashboard → Events (Upcoming/Past/Cancelled; record tabs Details/Registrations/Schedule/Activity) → Event permission (approve/reject/comment) → Resources (color-coded categories) → Team (editable teams, members, photos) → Settings (roles matrix, grants, Discord/GitHub, audit log, data). See [FLOWS.md](FLOWS.md). Data model follows upstream main (`change_requests`, `member_permissions`, `audit_log`, `can(actor, action)`); open schema decisions are listed in FLOWS.md §6.

### v1 scope (2026-11-13)

Overview; events list; English/French event editing; event preview; new event and validation; resources list/editor; team profile list/editor; success, failure, empty search and retirement states; mobile Overview and Events; Light and Dark modes.

The web prototype in apps/admin supports arbitrary inputs, search, filters, sorting, paging, validation, preview and browser-local saves using synthetic examples. It has no backend login/database. Figma remains a representative click-through, so text inputs and search there are illustrative.

## Visual source

The SESA Mood Board and Inspiration, Brand Kit Inspiration, existing terminal logo and public monorepo informed the draft. Brand colors come from `apps/web/src/app/[locale]/globals.css`: charcoal #1B1B1B, violet #8824DC, magenta #AC1FA0, thistle #AB9DB6. Admin surfaces, borders, semantic status colors and Light mode are proposals. Body uses Raleway. VCR OSD Mono / Monocode are unavailable in the connected Figma renderer, so retro display typography remains open for review.

## Review loop

1. Tony checks the current prototype.
2. The Figma file opens for anyone with the link (checked logged out); commenting needs a Figma login.
3. Tony shares the repo, preview and Figma links with the team.
4. Collect one actionable comment/issue per screen and theme. Include viewport, expected behavior and proposed acceptance criterion.
5. Revise the same Figma file so review links stay stable. Record changes in CHANGELOG.md.
6. Build only the approved scope, then prepare an upstream SESA PR.

## Repository relationship

This is a **public** repository (default branch `feat/admin-v2-feedback`) built on a preserved baseline of `uOttawaSESA/sesa-website` at `63f38dbb42a7eb2ba77b3ed24b70e9e4d2f8698d`. It is not a GitHub fork; upstream stays the integration target. The remote `tony` is this repository; `origin` is SESA's.

When the team approves the design, port `apps/admin` and the reviewed docs to a clean branch on current upstream `main` and open a PR there. Backend work stays in the upstream issues (#431 auth, #434 uploads, #435 permission engine, #436 Discord bot).

## 中文

公开仓库，默认分支 `feat/admin-v2-feedback`。成员可以用三种方式参与：在线预览、在 Figma 对应画面上评论，或者 clone 源码在本地跑（命令见上方 Run the source）。在线预览里的修改只存在各自的浏览器里，没有接真实数据库。团队确认设计后，在最新的组织 main 分支上建一个干净的分支，再向 SESA 提 PR。

## Preview updates

Build `pnpm --filter admin build`, copy only apps/admin/out to an isolated temporary folder, use a static Vercel config (`framework: null`, no build command), and deploy to the personal project `tony-7d93/sesa-admin-preview`. Never deploy the monorepo root or copy any .env files. The stable review URL stays the same.
