# Review guide (v2)

Three ways in. All use sample data; nothing you do reaches the real site or Discord.

| Where | Link |
|---|---|
| Live prototype | https://sesa-admin-preview.vercel.app |
| Figma · full click-through | https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=64-1135&starting-point-node-id=64%3A1135&scaling=scale-down |
| Figma · #437 member flow (M frames) | https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=69-1183&starting-point-node-id=69%3A1183&scaling=scale-down |
| Figma · #437 approver flow (A frames) | https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=70-1421&starting-point-node-id=70%3A1421&scaling=scale-down |
| Source | this repo, [apps/admin](../../apps/admin) |

## Suggested walkthrough (live prototype)

**Member (Yanis Siani, Events)** — issue #437, member side
1. Event permission → My requests: Draft, Pending, Approved and Rejected rows.
2. Open *Trivia Night* (Rejected): the reviewer's note sits above the form. Change the date → Save draft → the note is still there.
3. *New request · Events* → leave it empty: Save draft stays disabled. Fill EN only → Submit: the French tab shows the errors.
4. Type something, press Esc or browser Back → *Discard changes?* → Keep editing.
5. *Git Together Workshop* (Pending) → Withdraw → it returns to Draft. Open a Draft → Delete draft.

**Approver (Sophia Hopkins, Communications lead)** — issue #437, approver side
1. Review queue: filter by kind, search. *Hack the Hill* shows a Conflict badge.
2. Open it: the diff names the moved field and its value when requested. Approve warns first; confirming keeps it Pending.
3. Open *Fatima Kanj* → Reject with an empty note (blocked) → Cancel → Approve with Sync to Discord.
4. Her own request (*Sophia Hopkins*) is read-only with *Needs co-director*.
5. History shows decided requests; a failed Discord post shows *Not posted to Discord* with Retry.

**Other views:** Adam Thompson-Sharpe (Development dashboard, Integrations), Rayen Ben Tamarzizt (Co-Director, all settings), Mehdi Semmar (Events lead, direct location edits). Switch EN/FR and Light/Dark in the top bar; try a phone width.

## Feedback format

Comment on the exact Figma frame, or open an issue with the **Admin UI feedback** template.

- Screen URL (Figma frame or preview page):
- Theme: Light / Dark · Viewport: desktop / mobile
- What felt unclear or slow:
- Expected result and proposed change:
- Acceptance check:
- Priority: blocking / important / polish

Resolve a comment only after the change is visible and the reviewer can check it.

## v1 (archived, 2026-11-13)

The first click-through (overview, events, resources, team) stays at node 8-2: https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=8-2&starting-point-node-id=8%3A2&scaling=scale-down

[PROTOCOL]: Update this header on change, then check CLAUDE.md
