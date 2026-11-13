# SESA admin prototype

Private development workspace. Team UI review happens in Figma.

- [Open interactive prototype](https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=8-2&starting-point-node-id=8%3A2&scaling=scale-down)
- [Open editable design](https://www.figma.com/design/kasjCG1BmPLoU2RkCcTFMB?node-id=8-2)
- [Implementation plan](IMPLEMENTATION.md)
- [Review guide](REVIEW.md)
- [Verification boundary](VERIFICATION.md)
- [Design manifest](design-manifest.json)

## Current scope

Overview; events list; English/French event editing; event preview; new event and validation; resources list/editor; team profile list/editor; success, failure, empty search and retirement states; mobile Overview and Events; Light and Dark modes.

The prototype uses synthetic examples. It is a click-through with representative states, not an implemented database application. Search, dropdowns, text fields and save controls do not implement arbitrary text input or persistence.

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

私有仓库用于后续开发和反馈跟踪；成员通过个人 team 下的 Figma 链接审阅 UI。设计并未接入真实数据库。团队确认范围后，在最新组织主分支上准备干净 feature branch，再向 SESA 提 PR；私有说明和个人 workflow 不随 PR 提交。
