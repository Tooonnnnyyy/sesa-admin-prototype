/**
 * [INPUT]: depends on entity types from ./types; option lists from ./options.
 * [OUTPUT]: eventStatus, STATUS_TONE, validators, safeUrl, diff/applyPayload/project/hasConflict,
 *           blank* factories,
 *           encode/decode, registrationsCsv, weeklyRegistrations, uid.
 * [POS]: pure domain logic for apps/admin. No React, no storage, no DOM: model.test.ts covers it.
 *        The store (store.tsx) calls these; views only read derived values.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { EVENT_TYPES, RESOURCE_TIERS } from "./options.ts";
import type { Data, Member, Resource, SesaEvent, Team } from "./types.ts";

/** Bump with each shared preview release: reviewers' browsers drop old demo data and load the
 *  new seed on refresh, so everyone sees the same state. Prefs (account, language) survive. */
export const STORAGE_KEY = "sesa-admin-2026-11-28-437";
export const PREFS_KEY = "sesa-admin-prefs";
export const uid = () =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// ── Status ──────────────────────────────────────────────────────────────────
export type EventStatus = "cancelled" | "completed" | "live" | "scheduled" | "ready";
export function eventStatus(e: SesaEvent, now = Date.now()): EventStatus {
    if (e.cancelledAt) return "cancelled";
    if (Date.parse(e.endTime) < now) return "completed";
    if (e.announcedAt) return "live";
    if (e.goLiveAt) return Date.parse(e.goLiveAt) > now ? "scheduled" : "live";
    return "ready";
}
export type Tone = "neutral" | "info" | "good" | "warn" | "critical" | "muted";
export const STATUS_TONE: Record<string, Tone> = {
    draft: "neutral",
    pending: "warn",
    approved: "good",
    rejected: "critical",
    disconnected: "muted",
    ready: "neutral",
    scheduled: "info",
    live: "good",
    completed: "muted",
    cancelled: "critical",
    registered: "info",
    waitlisted: "warn",
    checkedIn: "good",
};

// ── Validation ──────────────────────────────────────────────────────────────
export type Errors = Record<string, string>;
export function safeUrl(value: string | null | undefined, image = false): boolean {
    if (!value) return false;
    if (image && /^\/(?!\/)[^\s]*$/.test(value)) return true;
    try {
        return ["https:", "http:"].includes(new URL(value).protocol);
    } catch {
        return false;
    }
}
const req = (errors: Errors, key: string, value: unknown) => {
    if (typeof value !== "string" || !value.trim()) errors[key] = "required";
};

export function validateEvent(e: SesaEvent): Errors {
    const errors: Errors = {};
    for (const key of ["startTime", "endTime", "location", "imageUrl", "detailsUrl"] as const)
        req(errors, key, e[key]);
    for (const l of ["en", "fr"] as const)
        for (const f of ["title", "description", "imageAlt"] as const)
            req(errors, `i18n.${l}.${f}`, e.i18n[l][f]);
    if (!EVENT_TYPES.includes(e.type as (typeof EVENT_TYPES)[number])) errors.type = "invalid";
    if (e.startTime && e.endTime && Date.parse(e.endTime) <= Date.parse(e.startTime))
        errors.endTime = "afterStart";
    if (e.imageUrl && !safeUrl(e.imageUrl, true)) errors.imageUrl = "url";
    if (e.detailsUrl && !safeUrl(e.detailsUrl)) errors.detailsUrl = "url";
    if (e.registrationUrl && !safeUrl(e.registrationUrl)) errors.registrationUrl = "url";
    if (!Number.isInteger(e.capacity) || e.capacity < 0) errors.capacity = "invalid";
    return errors;
}

export function validateResource(r: Resource): Errors {
    const errors: Errors = {};
    for (const key of ["title", "source", "category", "pricing", "format"] as const)
        req(errors, key, r[key]);
    if (r.source && !safeUrl(r.source)) errors.source = "url";
    if (!(r.tier >= 0 && r.tier < RESOURCE_TIERS.length)) errors.tier = "invalid";
    if (!r.locale.length) errors.locale = "required";
    return errors;
}

export function validateMember(m: Member, others: Member[]): Errors {
    const errors: Errors = {};
    for (const key of ["name", "teamKey", "title", "imageUrl"] as const) req(errors, key, m[key]);
    if (m.imageUrl && !safeUrl(m.imageUrl, true)) errors.imageUrl = "url";
    for (const key of ["linkedinUrl", "githubUrl", "portfolioUrl"] as const)
        if (m[key] && !safeUrl(m[key])) errors[key] = "url";
    if (m.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email)) errors.email = "email";
    const email = m.email?.trim().toLowerCase();
    if (email && others.some(o => o.id !== m.id && o.email?.toLowerCase() === email))
        errors.email = "duplicate";
    return errors;
}

export function validateTeam(team: Team, others: Team[], isNew: boolean): Errors {
    const errors: Errors = {};
    req(errors, "name.en", team.name.en);
    req(errors, "name.fr", team.name.fr);
    if (isNew && !/^[a-z][a-z0-9-]{1,30}$/.test(team.key)) errors.key = "invalid";
    if (isNew && others.some(o => o.key === team.key)) errors.key = "duplicate";
    return errors;
}

// ── Change requests ─────────────────────────────────────────────────────────
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

/** Only changed fields; nested objects (i18n, channels) diff one level deeper. */
export function diff(before: Obj, after: Obj): Obj {
    const out: Obj = {};
    for (const key of Object.keys(after)) {
        if (["id", "createdAt", "updatedAt", "registrations"].includes(key)) continue;
        const a = before[key];
        const b = after[key];
        if (isObj(a) && isObj(b)) {
            const inner = diff(a, b);
            if (Object.keys(inner).length) out[key] = inner;
        } else if (JSON.stringify(a) !== JSON.stringify(b)) out[key] = b;
    }
    return out;
}

export function applyPayload<T extends Obj>(target: T, payload: Obj): T {
    const out: Obj = { ...target };
    for (const [key, value] of Object.entries(payload))
        out[key] = isObj(value) && isObj(out[key]) ? applyPayload(out[key] as Obj, value) : value;
    return out as T;
}

/** Flatten a payload to dotted paths for the review diff view. */
export function flatten(value: Obj, prefix = ""): [string, unknown][] {
    return Object.entries(value).flatMap(([k, v]) =>
        isObj(v) ? flatten(v, `${prefix}${k}.`) : [[`${prefix}${k}`, v] as [string, unknown]],
    );
}
/** The target's values for exactly the keys present in `shape` (nested). */
export function project(target: Obj, shape: Obj): Obj {
    const out: Obj = {};
    for (const [key, value] of Object.entries(shape))
        out[key] =
            isObj(value) && isObj(target[key]) ? project(target[key] as Obj, value) : target[key];
    return out;
}

/** Update requests conflict when the live record moved away from the submitted base. */
export function hasConflict(
    cr: { operation: "create" | "update"; base: Obj | null },
    target: Obj | undefined,
): boolean {
    if (cr.operation === "create") return false;
    if (!target) return true;
    if (!cr.base) return false;
    return Object.keys(diff(cr.base, project(target, cr.base))).length > 0;
}

export function pick(value: Obj, path: string): unknown {
    return path.split(".").reduce<unknown>((acc, k) => (isObj(acc) ? acc[k] : undefined), value);
}

// ── Factories ───────────────────────────────────────────────────────────────
const localIso = (d: Date) => d.toISOString();
export function blankEvent(now = new Date()): SesaEvent {
    const start = new Date(now);
    start.setDate(start.getDate() + 14);
    start.setHours(18, 0, 0, 0);
    const end = new Date(start);
    end.setHours(20);
    const empty = { title: "", description: "", imageAlt: "" };
    return {
        id: uid(),
        startTime: localIso(start),
        endTime: localIso(end),
        type: "workshop",
        location: "",
        imageUrl: "",
        detailsUrl: "https://www.sesa-aegl.ca/en/events",
        registrationUrl: null,
        i18n: { en: { ...empty }, fr: { ...empty } },
        capacity: 60,
        goLiveAt: null,
        announcedAt: null,
        channels: { website: true, discord: true },
        cancelledAt: null,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        registrations: [],
    };
}
export function blankResource(now = new Date()): Resource {
    return {
        id: uid(),
        title: "",
        source: "",
        tier: 1,
        locale: ["en"],
        accessibility: [],
        category: "academic",
        course: null,
        pricing: "free",
        format: "website",
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
    };
}
export function blankMember(teamKey: string, now = new Date()): Member {
    return {
        id: uid(),
        name: "",
        teamKey,
        roleKey: "member",
        title: "",
        imageUrl: "/demo-member.svg",
        discordId: null,
        email: null,
        linkedinUrl: null,
        githubUrl: null,
        portfolioUrl: null,
        createdAt: now.toISOString(),
        retiredAt: null,
    };
}

// ── Persistence ─────────────────────────────────────────────────────────────
export const encode = (data: Data) => JSON.stringify(data);
export function decode(raw: string): Data {
    const v: unknown = JSON.parse(raw);
    if (
        !isObj(v) ||
        v.version !== 2 ||
        !["teams", "members", "events", "resources", "changeRequests", "grants", "audit"].every(k =>
            Array.isArray(v[k]),
        ) ||
        !isObj(v.integrations) ||
        !isObj(v.layouts) ||
        !isObj(v.logins)
    )
        throw new Error("Unsupported saved data");
    // Saves from before issue #437: "withdrawn" became "draft"; requests gained `base`
    // and `syncFailedAt`.
    for (const cr of v.changeRequests as Obj[]) {
        if (cr.status === "withdrawn") cr.status = "draft";
        if (!("base" in cr)) cr.base = null;
        if (!("syncFailedAt" in cr)) cr.syncFailedAt = null;
    }
    return v as unknown as Data;
}

// ── Reports ─────────────────────────────────────────────────────────────────
const csvCell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
export function registrationsCsv(e: SesaEvent): string {
    const head = [
        "name",
        "email",
        "program",
        "status",
        "registeredAt",
        "cancelledAt",
        "checkedInAt",
    ];
    const rows = e.registrations.map(r =>
        [
            r.name,
            r.email,
            r.program,
            r.status,
            r.registeredAt,
            r.cancelledAt ?? "",
            r.checkedInAt ?? "",
        ]
            .map(csvCell)
            .join(","),
    );
    return [head.join(","), ...rows].join("\n");
}

/** Registrations created per week, oldest first, across all events. */
export function weeklyRegistrations(events: SesaEvent[], now = Date.now(), weeks = 8) {
    const week = 7 * 86_400_000;
    const start = now - weeks * week;
    const buckets = Array.from({ length: weeks }, (_, i) => ({
        start: new Date(start + i * week).toISOString(),
        count: 0,
        cancelled: 0,
    }));
    for (const e of events)
        for (const r of e.registrations) {
            const i = Math.floor((Date.parse(r.registeredAt) - start) / week);
            const bucket = buckets[i];
            if (bucket) {
                bucket.count += 1;
                if (r.status === "cancelled") bucket.cancelled += 1;
            }
        }
    return buckets;
}
