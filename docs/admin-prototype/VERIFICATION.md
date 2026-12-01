# Verification

## v2 — 2026-11-30

- Four independent audits of the #437 flow (flow chart vs app and Figma, code logic, heuristic UX on desktop and 375 px, share-readiness). Results drove release 0.3.2.
- App: TypeScript 0 errors; 13/13 domain tests pass; Biome 0 errors; Next.js static build passes; `scripts/check-admin-design.mjs` passes.
- Browser-checked on localhost (EN/FR, Light/Dark, 1024 px and 375 px): conflict detail and warning, Discord-offline approve → "Not posted to Discord" in History → Retry clears it, Before/Proposed diff on decided requests, reviewer's note kept after Save draft, Delete draft, browser Back guard, comment discard guard, dashboard column chart. No console errors.
- Cross-tab: a `storage` event from another tab is adopted before the next save.
- Repo is public; the Figma design and prototype links open logged out (view only; comments need a Figma login).
- Not confirmed: real backend auth, permissions, uploads and the Discord bot (upstream #431, #434–#436).

## v1 — 2026-11-13

## Confirmed

- Figma file was created in Tony's personal jbi092 team; SESA workspace was read only.
- Current upstream source/schema inspected; baseline is 63f38dbb42a7eb2ba77b3ed24b70e9e4d2f8698d. No database environment, migrations or writes were used.
- Light and Dark modes have complete semantic variable values; switch actions use SET_VARIABLE_MODE.
- Prototype navigation actions were written and read back. Self-navigation rejected by Figma was removed before reconnecting.
- Desktop Overview, Events, event editor, resources and member list screenshots inspected; Light Overview and editor inspected.
- Raleway font family was read back from all text in the initial geometry audit.
- Final audit: 25 frames/states, 1,215 text nodes, 20 theme switch instances, 171 connected nodes; zero out-of-parent geometry issues and no missing Light/Dark values. See [raw audit](figma-audit.json).
- Mobile multi-line overlap was found in screenshot inspection, corrected, and the new screenshot checked.
- Text contrast spot checks: dark body 14.51:1, muted 6.32:1, muted on purple 5.65:1; light body 16.40:1, muted 5.95:1, muted on purple 4.78:1; white on violet action 6.30:1. These pairs exceed 4.5:1; this is not a complete WCAG audit.
- Initial design-package checks passed. A mock-only apps/admin was subsequently implemented; Next.js production/static build and TypeScript passed. Five model tests passed before the owner requested no further testing.
- Local rendered Overview was inspected in Chromium at 1200 × 682. A desktop navigation close control and a tablet preview visibility issue were found and corrected. Full responsive/keyboard/regression QA was intentionally deferred at owner request.

## Not confirmed

- Actual presentation-mode mouse clicks on Tony's Mac: CUA app access was denied, and Chrome tool timed out. Saved reaction definitions are not runtime click proof.
- Figma member view/comment access from a separate account. A URL alone does not prove access.
- Device-level responsive verification: the app has responsive layouts but phone/tablet runtime checks were deferred. Figma mobile examples cover Overview and Events only.
- Backend auth, server permissions, database persistence and uploads remain unimplemented. Browser-local validation/persistence are implemented. External image URLs are user-entered preview content.

## Design package validation

Run `node scripts/check-admin-design.mjs` from repo root. It checks theme parity, required colors, known Figma file, unique screen IDs, relative token paths and required handoff files. It does not verify runtime Figma behavior.

## Live website reference / heuristic review

- Read-only live source: https://www.sesa-aegl.ca/en and /fr; EN→FR language switching succeeded.
- Desktop body uses Raleway, display uses VCR OSD Mono, metadata uses Monocode. App reuses source logo/fonts and charcoal/purple/magenta tokens; Light theme is the proposed admin extension.
- Live DOM contained 5 nested button/link cases and multiple h1 elements. Logged as public-site findings; official code was not changed.
- Figma remains a fixed click-through. App supports arbitrary input; Figma search and save states are illustrative. Further Figma state coverage and full app button audit are deferred.
- No production writes, team messages, SESA workspace edits or upstream PR.

## Shared web preview

- URL: https://sesa-admin-preview.vercel.app
- Vercel project: tony-7d93/sesa-admin-preview. Isolated static-output deployment; no Git integration or production environment variables.
- Deployed with the owner's explicit shareable-preview request. Anonymous HTTP returned 200. Repository remains PRIVATE.
- Only compiled static assets were uploaded. The preview build is not a database-backed admin; edits remain browser-local.
- Additional testing was stopped at owner request; first-iteration feedback is the next step.
