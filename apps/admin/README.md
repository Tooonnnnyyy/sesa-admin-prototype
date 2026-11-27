# SESA admin review prototype

Static Next.js export with browser-local data. Seeded from the public site (team roster, photos, past events, resources); emails omitted.

```sh
corepack pnpm install --ignore-scripts
corepack pnpm --filter admin dev     # http://127.0.0.1:3100
corepack pnpm --filter admin test
corepack pnpm --filter admin check-types
corepack pnpm --filter admin build   # static export to out/
```

Sign in with "Continue with Discord", then pick an account to try a role (Co-Director, Communications lead/coordinator, Events lead/coordinator, Academic lead/coordinator, Development lead, self-edit profile).

Flows: [docs/admin-prototype/FLOWS.md](../../docs/admin-prototype/FLOWS.md) · Module map: [CLAUDE.md](CLAUDE.md)
