/**
 * [INPUT]: none. Values copy upstream packages/api/src/schemas/options.ts and admin/permissions.ts.
 * [OUTPUT]: TEAM_KEYS, EVENT_TYPES, RESOURCE_* lists, ACTIONS, Action, DISCORD_CHANNELS, color slots.
 * [POS]: the single list of fixed options in apps/admin. Keep it in sync with upstream main so the
 *        prototype ports to the real tRPC admin API without renaming.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */

export const LOCALES = ["en", "fr"] as const;
export type Locale = (typeof LOCALES)[number];

/** Upstream `team_key_enum`. Order is the public About page order. */
export const TEAM_KEYS = [
    "codirectors",
    "partnerships",
    "logistics",
    "communications",
    "development",
    "academics",
    "advisors",
] as const;
export const ROLE_KEYS = ["lead", "member"] as const;
export type RoleKey = (typeof ROLE_KEYS)[number];

export const EVENT_TYPES = ["workshop", "networking", "social", "academic"] as const;
export const RESOURCE_CATEGORIES = ["academic", "career", "technical"] as const;
export const RESOURCE_FORMATS = ["video", "textbook", "website", "blog", "article"] as const;
export const RESOURCE_PRICING = ["free", "freemium", "paid"] as const;
export const RESOURCE_ACCESSIBILITY = ["closed captions [cc]", "screen reader compatible"] as const;
export const RESOURCE_TIERS = ["S", "A", "B", "C", "D", "E", "F"] as const;

/** Upstream ACTIONS plus `registration.manage` (prototype proposal, text column needs no migration). */
export const ACTIONS = [
    "member.view",
    "member.create",
    "member.update",
    "member.retire",
    "member.updateSelf",
    "member.approve",
    "event.view",
    "event.create",
    "event.update",
    "event.updateLocation",
    "event.delete",
    "event.propose",
    "event.approve",
    "event.announce",
    "registration.manage",
    "resource.view",
    "resource.create",
    "resource.update",
    "resource.delete",
    "resource.propose",
    "resource.approve",
    "permission.grant",
    "audit.view",
] as const;
export type Action = (typeof ACTIONS)[number];

/** Channels seen in the SESA Team Discord server (read-only check, 2026-11-27). */
export const DISCORD_CHANNELS = [
    "announcements",
    "all-hands",
    "communications-team",
    "developer-team",
    "repo-updates",
    "deployment",
    "new-members",
    "recap",
    "opportunities",
    "co-directors-log",
] as const;

export const GITHUB_REPO = "uOttawaSESA/sesa-website";

/**
 * Categorical slots from the validated dataviz reference palette (fixed order, never cycled).
 * CSS defines --slot-1 … --slot-8 per theme; code refers to slots, never to hex values.
 */
export const SLOT_COUNT = 8;
export const TEAM_SLOT: Record<string, number> = {
    logistics: 1,
    partnerships: 2,
    development: 3,
    academics: 4,
    communications: 5,
    advisors: 6,
    codirectors: 7,
};
export const CATEGORY_SLOT: Record<string, number> = { academic: 1, career: 2, technical: 3 };
export const FORMAT_SLOT: Record<string, number> = {
    video: 5,
    textbook: 7,
    website: 3,
    blog: 2,
    article: 6,
};

/** Stable slot for a key outside the fixed maps (custom teams, new categories). */
export function slotFor(key: string, fixed: Record<string, number>): number {
    const known = fixed[key];
    if (known) return known;
    let hash = 0;
    for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    return (hash % SLOT_COUNT) + 1;
}
