# SESA admin working rules

- This is Tony's private development checkout; confirm the remote is `Tooonnnnyyy/sesa-admin-prototype` before pushing.
- SESA Figma workspace is read-only. Editable designs live in Tony's jbi092 team file from docs/admin-prototype/design-manifest.json.
- Members review Figma. Do not publish a code preview or change sharing settings beyond the owner's current instructions.
- Use synthetic fixtures until the environment and data-handling scope are confirmed. Do not copy .env, credentials, meeting recordings or personal profiles into this repository.
- Authentication/RBAC is separate from the public member team/role fields. Do not treat public roles as admin permissions.
- No production writes, migrations, seeds or deployments during prototype work.
- Preserve upstream license and attribution. Prepare the eventual SESA PR from an up-to-date upstream feature branch; exclude private review notes and personal-only workflows.
- Drive data preservation: never delete, trash, overwrite with content loss, remove versions, or change sharing without explicit owner authorization. Include the full preservation rule in any future Drive/browser delegation.
