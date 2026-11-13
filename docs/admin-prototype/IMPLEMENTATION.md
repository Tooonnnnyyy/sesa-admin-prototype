# Reviewed implementation path

## v1 boundaries to confirm with lead

- Final apps/admin scope, URL and whether admin chrome itself is bilingual.
- Login provider, session model and server-enforced read/write permissions.
- Whether writing records immediately changes public content, or whether new status/approval fields are required.
- Media source/upload policy, validation limits and supported resource vocabularies.
- Design review acceptance and owner for each area.

## Source-to-design mapping

| Area | Existing source | Proposed admin behavior |
| --- | --- | --- |
| Events | packages/db/src/schema.ts: events | Validate start < end, type/location/image/details; registration optional |
| Event translations | events_i18n | EN and FR tabs; title, description, imageAlt; unique eventId + locale |
| Resources | resources | title, source, tier, locale[], accessibility[], category, optional course, pricing, format |
| Public members | members | name, teamKey, roleKey, imageUrl, optional email/social URLs, retiredAt |
| Public team roles | teamKeyEnum / roleKeyEnum | Profile grouping only; never authorize admin access from these |

Proposed application validations and all admin mutations need explicit server contracts; current public API/schema does not prove they exist.

## Mock implementation delivered

apps/admin now contains a static-exportable Next.js prototype with synthetic local state, schema-shaped fields, validation, preview, search/filter/sort/paging, retirement/restoration, theme persistence and dirty-state prompts. It reuses shared UI primitives and semantic tokens. Production auth, mutations and storage are still pending team contracts.

## Development order

1. Adopt the reviewed shell, shared tokens and Light/Dark preference; preserve selection across navigation.
2. Build mock-only responsive views in apps/admin using the existing Next.js/React conventions and shared packages. Synthetic fixture adapter must be separate from production.
3. Validate event/translation form behavior including dirty-state confirmation, errors, preview, retry and timezone handling.
4. Add resource and member editors; retirement should use retiredAt rather than hard deletion.
5. Add authentication/RBAC and mutation endpoints only after the lead confirms contracts and the development environment.
6. Validate keyboard focus, 44px controls, contrast, mobile overflow and save/retry flows in both themes.

## Upstream delivery

- Fetch latest upstream/main; review upstream changes before porting.
- Create a narrowly scoped feature branch; copy only approved app/components/tokens/tests.
- Keep private review notes, personal account information and personal CI out of the SESA diff.
- Run required monorepo checks and preview QA. The existing upstream package manager is pnpm (Node >=22).
- Submit a PR with the concrete behavior, Figma link, validation evidence and unresolved product decisions. Do not merge or deploy until the team's review policy is satisfied.
