# SESA admin review prototype

Working mock-only Next.js app. Synthetic fixtures; edits persist in each browser's localStorage, never the public website.

```sh
corepack pnpm install --ignore-scripts
corepack pnpm --filter admin dev
```

Local URL: http://127.0.0.1:3100

- Events: EN/FR content, dates, links, validation, preview, create/edit, combined search/filter/sort.
- Resources: source, category/course, tier, languages, access, pricing and format.
- Members: public profile editing, email uniqueness, reversible retirement/restoration. Public role fields are not admin permissions.
- Shared @repo/ui Button/Input/Textarea/Dialog; semantic tokens in both themes.
- Light/Dark preference, dirty-state confirmation, browser-storage errors, responsive layout.
- No authentication, backend mutations, uploads or shared saves. English admin chrome; bilingual event content.

Build: `corepack pnpm --filter admin build` (static export to `out/`).
Existing checks: `corepack pnpm --filter admin test`, `corepack pnpm --filter admin check-types`.

[Personal Figma](https://www.figma.com/design/kasjCG1BmPLoU2RkCcTFMB) · [Handoff](../../docs/admin-prototype/README.md)
