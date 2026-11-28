/**
 * [INPUT]: depends on Action/ACTIONS from ./options; Member, Grant from ./types.
 * [OUTPUT]: ROLE_DEFAULTS, Actor, Subject, can(), actionsFor(), writeMode(), canReview(), canDecide(),
 *           settingsTabsFor(), widgetsFor() (what each team sees: features follow the department).
 * [POS]: the only permission oracle in apps/admin. Same signature as upstream
 *        packages/api/src/admin/permissions.ts `can(actor, action, subject)`; adds the
 *        proposed team/role defaults from the team brainstorm so the UI can show them.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { ACTIONS, type Action } from "./options.ts";
import type { EntityType, Grant, Member, WidgetId } from "./types.ts";

const EVERYONE: Action[] = ["member.view", "member.updateSelf", "event.view", "resource.view"];

/**
 * Proposed defaults (team brainstorm + reviewer feedback):
 * - Events team submits event requests; Communications reviews (approve / reject / comment).
 * - Communications lead and co-directors approve and schedule announcements.
 * - Events lead may change only the location directly.
 * - Academic lead approves resources; academic members propose them.
 * - Team leads approve their own team's profile edits.
 */
export const ROLE_DEFAULTS: Record<string, { lead: Action[]; member: Action[] }> = {
    communications: {
        lead: [
            "event.create",
            "event.update",
            "event.delete",
            "event.propose",
            "event.approve",
            "event.announce",
            "member.approve",
            "audit.view",
        ],
        member: ["event.propose"],
    },
    logistics: {
        lead: ["event.propose", "event.updateLocation", "registration.manage", "member.approve"],
        member: ["event.propose", "registration.manage"],
    },
    academics: {
        lead: [
            "resource.create",
            "resource.update",
            "resource.delete",
            "resource.propose",
            "resource.approve",
            "member.approve",
        ],
        member: ["resource.propose"],
    },
    development: { lead: ["audit.view", "member.approve"], member: [] },
    partnerships: { lead: ["event.propose", "member.approve"], member: ["event.propose"] },
    advisors: { lead: [], member: [] },
};

export type Actor = Pick<Member, "id" | "teamKey" | "roleKey">;
export type Subject = { kind: "member"; id: string; teamKey: string };

export function actionsFor(actor: Actor, grants: Grant[]): Action[] {
    if (actor.teamKey === "codirectors") return [...ACTIONS];
    const defaults = ROLE_DEFAULTS[actor.teamKey]?.[actor.roleKey] ?? [];
    const granted = grants.filter(g => g.memberId === actor.id).map(g => g.action);
    return [...new Set([...EVERYONE, ...defaults, ...granted])];
}

export function can(
    actor: Actor | null,
    action: Action,
    grants: Grant[],
    subject?: Subject,
): boolean {
    if (!actor) return false;
    if (actor.teamKey === "codirectors") return true;
    if (!actionsFor(actor, grants).includes(action)) return false;
    if (action === "member.approve" && subject) return subject.teamKey === actor.teamKey;
    if (action === "member.updateSelf" && subject) return subject.id === actor.id;
    return true;
}

/** How a save from this actor lands: applied directly, filed as a change request, or refused. */
export function writeMode(
    actor: Actor | null,
    entity: EntityType,
    operation: "create" | "update",
    grants: Grant[],
    subject?: Subject,
): "direct" | "request" | "denied" {
    if (!actor) return "denied";
    if (can(actor, `${entity}.${operation}` as Action, grants, subject)) return "direct";
    if (entity === "member")
        return subject && can(actor, "member.updateSelf", grants, subject) ? "request" : "denied";
    return can(actor, `${entity}.propose` as Action, grants) ? "request" : "denied";
}

/** Whether the actor may resolve a change request for this entity. */
export function canReview(
    actor: Actor | null,
    entity: EntityType,
    grants: Grant[],
    subject?: Subject,
): boolean {
    return can(actor, `${entity}.approve` as Action, grants, subject);
}

/**
 * Whether the actor may approve or reject this request. Nobody decides their own request
 * (issue #437): the reviewer sees it read-only with a "Needs co-director" banner.
 */
export function canDecide(
    actor: Actor | null,
    request: { entityType: EntityType; requesterId: string },
    grants: Grant[],
    subject?: Subject,
): boolean {
    if (!actor || request.requesterId === actor.id) return false;
    return canReview(actor, request.entityType, grants, subject);
}

// ── Department scope ────────────────────────────────────────────────────────
// Members see the tools of their own department. Technical surfaces (integrations,
// raw data, GitHub) stay with Development and Co-Directors so other teams get a plain panel.
const TECH = (a: Actor) => a.teamKey === "codirectors" || a.teamKey === "development";

export type SettingsTab = "general" | "permissions" | "integrations" | "audit" | "data";
export function settingsTabsFor(actor: Actor | null, grants: Grant[]): SettingsTab[] {
    if (!actor) return [];
    const tabs: SettingsTab[] = ["general"];
    if (can(actor, "permission.grant", grants)) tabs.push("permissions");
    if (TECH(actor)) tabs.push("integrations");
    if (can(actor, "audit.view", grants)) tabs.push("audit");
    if (TECH(actor)) tabs.push("data");
    return tabs;
}

export function widgetsFor(actor: Actor | null, grants: Grant[]): WidgetId[] {
    if (!actor) return [];
    const team = actor.teamKey;
    const codir = team === "codirectors";
    const lead = actor.roleKey === "lead" || codir;
    const reviews = (["event", "resource", "member"] as const).some(e =>
        canReview(actor, e, grants),
    );
    const proposes = (["event", "resource"] as const).some(e =>
        can(actor, `${e}.propose` as Action, grants),
    );
    const rules: [WidgetId, boolean][] = [
        ["changelog", true],
        ["upcoming", true],
        ["kpis", lead],
        ["approvals", reviews],
        ["myRequests", proposes || !codir],
        ["registrations", codir || team === "communications" || team === "logistics"],
        ["schedule", can(actor, "event.announce", grants)],
        ["resources", codir || team === "academics"],
        ["team", lead],
        ["github", TECH(actor)],
        ["discord", TECH(actor) || team === "communications"],
        ["activity", can(actor, "audit.view", grants)],
    ];
    return rules.filter(([, ok]) => ok).map(([id]) => id);
}
