# SESA admin working rules

- This checkout pushes to the public repo `Tooonnnnyyy/sesa-admin-prototype` (remote `tony`); confirm the remote before pushing.
- SESA Figma workspace is read-only. Editable designs live in Tony's jbi092 team file from docs/admin-prototype/design-manifest.json.
- Members review the public repo, the synthetic-data Vercel preview and the Figma file. Never commit secrets, .env files or private notes; do not change Figma sharing beyond the owner's instructions.
- Use synthetic fixtures until the environment and data-handling scope are confirmed. Do not copy .env, credentials, meeting recordings or personal profiles into this repository.
- Authentication/RBAC is separate from the public member team/role fields. Do not treat public roles as admin permissions.
- No production writes, migrations, seeds or deployments during prototype work.
- Preserve upstream license and attribution. Prepare the eventual SESA PR from an up-to-date upstream feature branch; exclude private review notes and personal-only workflows.
- Drive data preservation: never delete, trash, overwrite with content loss, remove versions, or change sharing without explicit owner authorization. Include the full preservation rule in any future Drive/browser delegation.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
