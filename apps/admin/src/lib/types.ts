/**
 * [INPUT]: depends on Locale, RoleKey, Action from ./options.
 * [OUTPUT]: entity types (Team, Member, SesaEvent, Registration, Resource), workflow types
 *           (ChangeRequest, Comment, Grant, AuditEntry), dashboard types and the persisted Data root.
 * [POS]: the type contract of apps/admin. Field names follow upstream drizzle tables
 *        (members, events + events_i18n, resources, change_requests, member_permissions, audit_log).
 *        Registration, Comment, Team metadata and goLiveAt/cancelledAt are prototype proposals.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import type { Action, Locale, RoleKey } from "./options.ts";

export type Text2 = { en: string; fr: string };

export type Team = {
    key: string;
    name: Text2;
    description: Text2;
    builtIn: boolean;
};

export type Member = {
    id: string;
    name: string;
    teamKey: string;
    roleKey: RoleKey;
    /** Public title on the About page, e.g. "Events Coordinator". */
    title: string;
    imageUrl: string;
    discordId: string | null;
    email: string | null;
    linkedinUrl: string | null;
    githubUrl: string | null;
    portfolioUrl: string | null;
    createdAt: string;
    retiredAt: string | null;
};

export type EventI18n = { title: string; description: string; imageAlt: string };

export type RegistrationStatus = "registered" | "waitlisted" | "checkedIn" | "cancelled";
export type Registration = {
    id: string;
    name: string;
    email: string;
    program: string;
    status: RegistrationStatus;
    registeredAt: string;
    cancelledAt: string | null;
    checkedInAt: string | null;
};

export type SesaEvent = {
    id: string;
    startTime: string;
    endTime: string;
    type: string;
    location: string;
    imageUrl: string;
    detailsUrl: string;
    registrationUrl: string | null;
    i18n: { en: EventI18n; fr: EventI18n };
    capacity: number;
    /** Go-live date (`event.announce`). Null = approved but not scheduled. */
    goLiveAt: string | null;
    announcedAt: string | null;
    channels: { website: boolean; discord: boolean };
    cancelledAt: string | null;
    createdAt: string;
    updatedAt: string;
    registrations: Registration[];
};

export type Resource = {
    id: string;
    title: string;
    source: string;
    tier: number;
    locale: Locale[];
    accessibility: string[];
    category: string;
    course: string | null;
    pricing: string;
    format: string;
    createdAt: string;
    updatedAt: string;
};

export type EntityType = "member" | "event" | "resource";
/** Issue #437: Draft → Pending → Approved | Rejected. Withdraw returns a request to Draft. */
export type ChangeRequestStatus = "draft" | "pending" | "approved" | "rejected";
export type Comment = { id: string; authorId: string; at: string; text: string };

export type ChangeRequest = {
    id: string;
    entityType: EntityType;
    operation: "create" | "update";
    /** Target of an update; for a create, null until approved. */
    entityId: string | null;
    /** Full entity for a create; changed fields only for an update. */
    payload: Record<string, unknown>;
    /** Update only: the record's values for the payload fields at submit time. Approve
     *  refuses (Conflict, stays Pending) when the live record no longer matches. */
    base: Record<string, unknown> | null;
    status: ChangeRequestStatus;
    requesterId: string;
    reviewerId: string | null;
    reviewNote: string | null;
    resolvedAt: string | null;
    /** Approved with Sync on while the Discord bot was offline; cleared by a successful retry. */
    syncFailedAt: string | null;
    createdAt: string;
    comments: Comment[];
};

export type Grant = {
    memberId: string;
    action: Action;
    grantedById: string | null;
    grantedAt: string;
};

export type AuditEntry = {
    id: string;
    createdAt: string;
    /** Null for system actions, e.g. the announcement scheduler. */
    actorId: string | null;
    action: string;
    entityType: string;
    entityId: string | null;
    label: string;
    discordDeliveredAt: string | null;
};

export type WidgetId =
    | "changelog"
    | "kpis"
    | "approvals"
    | "myRequests"
    | "upcoming"
    | "registrations"
    | "schedule"
    | "resources"
    | "team"
    | "github"
    | "discord"
    | "activity";
export type WidgetSize = "s" | "m" | "l";
export type Layout = { id: WidgetId; size: WidgetSize }[];

export type Integrations = {
    discord: {
        connected: boolean;
        server: string;
        announceChannel: string;
        auditChannel: string;
        syncEvents: boolean;
        syncMembers: boolean;
        mirrorAudit: boolean;
    };
    github: { repo: string; syncedAt: string | null };
};

export type Data = {
    version: 2;
    teams: Team[];
    members: Member[];
    events: SesaEvent[];
    resources: Resource[];
    changeRequests: ChangeRequest[];
    grants: Grant[];
    audit: AuditEntry[];
    integrations: Integrations;
    layouts: Record<string, Layout>;
    /** Per member: the sign-in before this one drives "Since you last signed in". */
    logins: Record<string, { previous: string | null; current: string }>;
};

export type Prefs = { locale: Locale; theme: "light" | "dark"; userId: string | null };
