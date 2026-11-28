"use client";
/**
 * [INPUT]: depends on useStore from @/lib/store; @repo/ui Dialog; lucide icons.
 * [OUTPUT]: CommandPalette (⌘K): jump to any page, record or action from one search box.
 * [POS]: the global quick-access layer of Shell. Lists only actions the signed-in member may do,
 *        so it doubles as a map of "what can I do here".
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { Dialog, DialogContent, DialogTitle } from "@repo/ui/components/dialog";
import { ArrowRight, BookOpen, CalendarDays, Plus, Search, Settings, User } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { type SettingsTab, settingsTabsFor } from "@/lib/permissions";
import { useStore } from "@/lib/store";

/** Palette entries that open a Settings tab; hidden when the member's department lacks it. */
const SETTINGS_TAB: Record<string, SettingsTab> = {
    "p-perms": "permissions",
    "p-int": "integrations",
    "p-audit": "audit",
};

type Item = {
    id: string;
    label: string;
    hint: string;
    icon: React.ComponentType<{ size?: number }>;
    run: () => void;
};

export function CommandPalette({
    open,
    onClose,
    go,
}: {
    open: boolean;
    onClose: () => void;
    go: (path: string) => void;
}) {
    const { t, data, can, me, prefs, setLocale, setTheme, signOut } = useStore();
    const tabs = settingsTabsFor(me, data.grants);
    const [q, setQ] = useState("");
    const [active, setActive] = useState(0);

    useEffect(() => {
        if (open) {
            setQ("");
            setActive(0);
        }
    }, [open]);

    const items = useMemo<Item[]>(() => {
        const nav = (path: string) => () => go(path);
        const base: Item[] = [
            { id: "p-dash", label: t("dashboard"), hint: "/", icon: ArrowRight, run: nav("/") },
            {
                id: "p-events",
                label: t("events"),
                hint: t("events"),
                icon: CalendarDays,
                run: nav("/events"),
            },
            {
                id: "p-perm",
                label: t("eventPermission"),
                hint: t("requests"),
                icon: ArrowRight,
                run: nav("/permission"),
            },
            {
                id: "p-res",
                label: t("resources"),
                hint: t("resources"),
                icon: BookOpen,
                run: nav("/resources"),
            },
            { id: "p-team", label: t("team"), hint: t("teams"), icon: User, run: nav("/team") },
            {
                id: "p-set",
                label: t("settings"),
                hint: t("general"),
                icon: Settings,
                run: nav("/settings"),
            },
            ...[
                {
                    id: "p-perms",
                    label: t("permissions"),
                    hint: t("settings"),
                    icon: Settings,
                    run: nav("/settings/permissions"),
                },
                {
                    id: "p-int",
                    label: t("integrations"),
                    hint: "Discord · GitHub",
                    icon: Settings,
                    run: nav("/settings/integrations"),
                },
                {
                    id: "p-audit",
                    label: t("audit"),
                    hint: t("settings"),
                    icon: Settings,
                    run: nav("/settings/audit"),
                },
            ].filter(i => tabs.includes(SETTINGS_TAB[i.id] ?? "general")),
        ];
        if (can("event.propose") || can("event.create"))
            base.push({
                id: "c-event",
                label: t("newEvent"),
                hint: t("new"),
                icon: Plus,
                run: nav("/events/new"),
            });
        if (can("resource.propose") || can("resource.create"))
            base.push({
                id: "c-res",
                label: t("newResource"),
                hint: t("new"),
                icon: Plus,
                run: nav("/resources/new"),
            });
        if (can("member.create"))
            base.push({
                id: "c-mem",
                label: t("newMember"),
                hint: t("new"),
                icon: Plus,
                run: nav("/team/new"),
            });
        base.push(
            {
                id: "x-lang",
                label: `${t("language")}: ${prefs.locale === "en" ? "Français" : "English"}`,
                hint: "EN / FR",
                icon: ArrowRight,
                run: () => setLocale(prefs.locale === "en" ? "fr" : "en"),
            },
            {
                id: "x-theme",
                label: `${t("theme")}: ${prefs.theme === "dark" ? t("light") : t("dark")}`,
                hint: t("theme"),
                icon: ArrowRight,
                run: () => setTheme(prefs.theme === "dark" ? "light" : "dark"),
            },
            {
                id: "x-out",
                label: t("switchAccount"),
                hint: t("signOut"),
                icon: User,
                run: signOut,
            },
        );
        const records: Item[] = [
            ...data.events.map(e => ({
                id: `e-${e.id}`,
                label: e.i18n[prefs.locale].title,
                hint: t("events"),
                icon: CalendarDays,
                run: nav(`/events/${e.id}`),
            })),
            ...data.resources.map(r => ({
                id: `r-${r.id}`,
                label: r.title,
                hint: r.course ?? t("resources"),
                icon: BookOpen,
                run: nav(`/resources/${r.id}`),
            })),
            ...data.members.map(m => ({
                id: `m-${m.id}`,
                label: m.name,
                hint: m.title,
                icon: User,
                run: nav(`/team/${m.teamKey}/${m.id}`),
            })),
        ];
        const term = q.trim().toLowerCase();
        if (!term) return base;
        return [...base, ...records]
            .filter(i => `${i.label} ${i.hint}`.toLowerCase().includes(term))
            .slice(0, 40);
    }, [q, t, data, can, prefs, go, setLocale, setTheme, signOut, tabs]);

    const run = (item?: Item) => {
        if (!item) return;
        onClose();
        item.run();
    };

    return (
        <Dialog open={open} onOpenChange={o => !o && onClose()}>
            <DialogContent className="admin-dialog palette">
                <DialogTitle className="sr-only">{t("search")}</DialogTitle>
                <div className="palette-input">
                    <Search size={15} />
                    <input
                        autoFocus
                        value={q}
                        placeholder={t("jump")}
                        aria-label={t("search")}
                        onChange={e => {
                            setQ(e.target.value);
                            setActive(0);
                        }}
                        onKeyDown={e => {
                            if (e.key === "ArrowDown") {
                                e.preventDefault();
                                setActive(a => Math.min(a + 1, items.length - 1));
                            } else if (e.key === "ArrowUp") {
                                e.preventDefault();
                                setActive(a => Math.max(a - 1, 0));
                            } else if (e.key === "Enter") run(items[active]);
                        }}
                    />
                </div>
                <ul className="palette-list" aria-label={t("results", { n: items.length })}>
                    {items.map((item, i) => (
                        <li key={item.id} className={i === active ? "active" : undefined}>
                            <button
                                type="button"
                                onMouseEnter={() => setActive(i)}
                                onClick={() => run(item)}
                            >
                                <item.icon size={14} />
                                <span>{item.label}</span>
                                <small>{item.hint}</small>
                            </button>
                        </li>
                    ))}
                    {!items.length && <li className="muted">{t("noMatch")}</li>}
                </ul>
            </DialogContent>
        </Dialog>
    );
}
