/**
 * [INPUT]: depends on Layout, WidgetId from ./types.
 * [OUTPUT]: WIDGETS catalog, defaultLayout(teamKey).
 * [POS]: dashboard composition rules. Each team opens on widgets that match its work;
 *        every member can add, remove, resize and reorder from the same catalog.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import type { Layout, WidgetId } from "./types.ts";

export const WIDGETS: WidgetId[] = [
    "changelog",
    "kpis",
    "approvals",
    "myRequests",
    "upcoming",
    "registrations",
    "schedule",
    "resources",
    "team",
    "github",
    "discord",
    "activity",
];

const BY_TEAM: Record<string, Layout> = {
    codirectors: [
        { id: "kpis", size: "l" },
        { id: "changelog", size: "m" },
        { id: "approvals", size: "m" },
        { id: "registrations", size: "m" },
        { id: "team", size: "m" },
        { id: "discord", size: "s" },
        { id: "github", size: "m" },
    ],
    communications: [
        { id: "changelog", size: "m" },
        { id: "approvals", size: "m" },
        { id: "schedule", size: "m" },
        { id: "registrations", size: "m" },
        { id: "discord", size: "s" },
    ],
    logistics: [
        { id: "changelog", size: "m" },
        { id: "myRequests", size: "m" },
        { id: "upcoming", size: "l" },
        { id: "registrations", size: "m" },
    ],
    academics: [
        { id: "changelog", size: "m" },
        { id: "approvals", size: "m" },
        { id: "resources", size: "m" },
        { id: "myRequests", size: "m" },
    ],
    development: [
        { id: "changelog", size: "m" },
        { id: "github", size: "m" },
        { id: "discord", size: "m" },
        { id: "activity", size: "m" },
    ],
};

export function defaultLayout(teamKey: string): Layout {
    return structuredClone(
        BY_TEAM[teamKey] ?? [
            { id: "changelog", size: "m" },
            { id: "upcoming", size: "m" },
            { id: "kpis", size: "l" },
        ],
    );
}
