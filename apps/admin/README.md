# SESA admin — development entry

Status: design review. This directory reserves the intended monorepo app boundary; it is not a running application yet.

- [Figma prototype](https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=8-2&starting-point-node-id=8%3A2&scaling=scale-down)
- [Review and handoff](../../docs/admin-prototype/README.md)
- [Implementation scope](../../docs/admin-prototype/IMPLEMENTATION.md)
- Shared admin tokens: `packages/ui/src/styles/admin-tokens.css`

The eventual app should reuse `@repo/ui`, `@repo/api`, `@repo/db` and `@repo/env` once lead-approved admin contracts exist. Design review does not require database credentials.
