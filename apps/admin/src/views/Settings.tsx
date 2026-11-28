"use client";
/**
 * [INPUT]: depends on useStore; useNav; ui kit; ROLE_DEFAULTS/actionsFor from @/lib/permissions;
 *          ACTIONS/DISCORD_CHANNELS from @/lib/options; AuditRow helpers from ./widgets.
 * [OUTPUT]: Settings with level-2 tabs: General, Roles & permissions, Integrations, Audit log, Data;
 *           each member sees only the tabs settingsTabsFor() allows (General for most teams).
 * [POS]: the system section. Permissions mirror upstream member_permissions (extra grants on top of
 *        team defaults); Integrations hold the Discord bot and GitHub repo; Audit log lists every
 *        audit_log row with its Discord delivery state.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { Check, Download, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNav } from "@/components/nav";
import {
    Avatar,
    Badge,
    Btn,
    Check2,
    Field,
    Panel,
    Select,
    Status,
    Tabs,
    TextInput,
} from "@/components/ui";
import { actionLabel, dateTimeFmt } from "@/lib/i18n";
import { encode } from "@/lib/model";
import { ACTIONS, type Action, DISCORD_CHANNELS } from "@/lib/options";
import { actionsFor, ROLE_DEFAULTS, settingsTabsFor } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import { verb } from "./widgets";

export function Settings({ tab: requested }: { tab: string }) {
    const { t, me, data } = useStore();
    const { go } = useNav();
    // Department scope: technical tabs exist only for the teams that use them.
    const TABS = settingsTabsFor(me, data.grants);
    const tab = (TABS as string[]).includes(requested) ? requested : "general";
    return (
        <div className="page">
            <div className="page-head">
                <h1>{t("settings")}</h1>
            </div>
            {TABS.length > 1 && (
                <Tabs
                    label={t("settings")}
                    items={TABS.map(k => ({ key: k, label: t(k) }))}
                    value={tab}
                    onChange={k => go(k === "general" ? "/settings" : `/settings/${k}`)}
                />
            )}
            {tab === "permissions" ? (
                <Permissions />
            ) : tab === "integrations" ? (
                <Integrations />
            ) : tab === "audit" ? (
                <Audit />
            ) : tab === "data" ? (
                <DataTab />
            ) : (
                <General />
            )}
        </div>
    );
}

function General() {
    const { t, me, prefs, setLocale, setTheme, data } = useStore();
    if (!me) return null;
    const mine = actionsFor(me, data.grants);
    return (
        <div className="detail-grid">
            <Panel title={t("general")}>
                <div className="fields one">
                    <Field label={t("language")}>
                        {id => (
                            <Select
                                id={id}
                                value={prefs.locale}
                                onChange={v => setLocale(v as "en" | "fr")}
                                options={[
                                    ["en", "English"],
                                    ["fr", "Français"],
                                ]}
                            />
                        )}
                    </Field>
                    <Field label={t("theme")}>
                        {id => (
                            <Select
                                id={id}
                                value={prefs.theme}
                                onChange={v => setTheme(v as "light" | "dark")}
                                options={[
                                    ["dark", t("dark")],
                                    ["light", t("light")],
                                ]}
                            />
                        )}
                    </Field>
                </div>
            </Panel>
            <Panel title={t("youCan")}>
                <ul className="can-list">
                    {mine.map(a => (
                        <li key={a}>
                            <Check size={13} aria-hidden="true" /> {actionLabel(a, prefs.locale)}
                        </li>
                    ))}
                </ul>
            </Panel>
        </div>
    );
}

function Permissions() {
    const { t, data, prefs, can, grant, revoke, memberName } = useStore();
    const [who, setWho] = useState(data.members.find(m => m.teamKey !== "codirectors")?.id ?? "");
    const [action, setAction] = useState<Action>("event.announce");
    const allowed = can("permission.grant");
    const teams = data.teams.filter(x => x.key !== "codirectors");
    return (
        <div className="stack">
            <Panel title={t("defaults")}>
                <div className="matrix-wrap">
                    <table className="matrix">
                        <thead>
                            <tr>
                                <th>{t("action")}</th>
                                <th>
                                    {
                                        data.teams.find(x => x.key === "codirectors")?.name[
                                            prefs.locale
                                        ]
                                    }
                                </th>
                                {teams.map(team => (
                                    <th key={team.key} colSpan={2}>
                                        {team.name[prefs.locale]}
                                    </th>
                                ))}
                            </tr>
                            <tr>
                                <th />
                                <th />
                                {teams.flatMap(team => [
                                    <th key={`${team.key}l`}>{t("lead")}</th>,
                                    <th key={`${team.key}m`}>{t("member")}</th>,
                                ])}
                            </tr>
                        </thead>
                        <tbody>
                            {ACTIONS.map(a => (
                                <tr key={a}>
                                    <th title={a}>{actionLabel(a, prefs.locale)}</th>
                                    <td className="yes">●</td>
                                    {teams.flatMap(team =>
                                        (["lead", "member"] as const).map(r => {
                                            const on = actionsFor(
                                                { id: "_", teamKey: team.key, roleKey: r },
                                                [],
                                            ).includes(a);
                                            return (
                                                <td
                                                    key={`${team.key}${r}`}
                                                    className={on ? "yes" : "no"}
                                                >
                                                    {on ? "●" : "·"}
                                                </td>
                                            );
                                        }),
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Panel>
            <Panel title={t("grants")}>
                {allowed && (
                    <form
                        className="grant-form"
                        onSubmit={e => {
                            e.preventDefault();
                            grant(who, action);
                        }}
                    >
                        <Select
                            aria-label={t("member")}
                            value={who}
                            onChange={setWho}
                            options={data.members
                                .filter(m => m.teamKey !== "codirectors" && !m.retiredAt)
                                .map(m => [m.id, m.name])}
                        />
                        <Select
                            aria-label={t("action")}
                            value={action}
                            onChange={v => setAction(v as Action)}
                            options={ACTIONS.map(a => [a, actionLabel(a, prefs.locale)])}
                        />
                        <Btn type="submit" variant="primary">
                            {t("grant")}
                        </Btn>
                    </form>
                )}
                <ul className="grant-list">
                    {data.grants.map(g => {
                        const m = data.members.find(x => x.id === g.memberId);
                        return (
                            <li key={`${g.memberId}${g.action}`}>
                                <Avatar src={m?.imageUrl} name={memberName(g.memberId)} size={22} />
                                <strong>{memberName(g.memberId)}</strong>
                                <span>{actionLabel(g.action, prefs.locale)}</span>
                                <small className="muted">
                                    {memberName(g.grantedById)} ·{" "}
                                    {dateTimeFmt(g.grantedAt, prefs.locale)}
                                </small>
                                {allowed && (
                                    <button
                                        type="button"
                                        className="icon-btn"
                                        aria-label={t("revoke")}
                                        onClick={() => revoke(g.memberId, g.action)}
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                )}
                            </li>
                        );
                    })}
                </ul>
            </Panel>
            <p className="muted small">
                {Object.keys(ROLE_DEFAULTS).length + 1} {t("teams").toLowerCase()} ·{" "}
                {ACTIONS.length} actions
            </p>
        </div>
    );
}

function Integrations() {
    const { t, data, can, setIntegrations } = useStore();
    const d = data.integrations.discord;
    const editable = can("permission.grant");
    const set = (patch: Partial<typeof d>) =>
        setIntegrations({ ...data.integrations, discord: { ...d, ...patch } });
    const channels: [string, string][] = DISCORD_CHANNELS.map(c => [c, `#${c}`]);
    return (
        <div className="detail-grid">
            <Panel
                title="Discord"
                actions={
                    <Btn
                        size="sm"
                        variant={d.connected ? "ghost" : "primary"}
                        disabled={!editable}
                        onClick={() => set({ connected: !d.connected })}
                    >
                        {d.connected ? t("disconnect") : t("connect")}
                    </Btn>
                }
            >
                <fieldset disabled={!editable || !d.connected} className="fields one">
                    <div className="meta-row">
                        <Status
                            value={d.connected ? "approved" : "disconnected"}
                            label={d.connected ? t("connected") : t("disconnected")}
                        />
                        <span>{d.server}</span>
                    </div>
                    <Field label={t("announceChannel")}>
                        {id => (
                            <Select
                                id={id}
                                value={d.announceChannel}
                                onChange={v => set({ announceChannel: v })}
                                options={channels}
                            />
                        )}
                    </Field>
                    <Field label={t("auditChannel")}>
                        {id => (
                            <Select
                                id={id}
                                value={d.auditChannel}
                                onChange={v => set({ auditChannel: v })}
                                options={channels}
                            />
                        )}
                    </Field>
                    <Check2
                        label={t("syncEvents")}
                        checked={d.syncEvents}
                        onChange={v => set({ syncEvents: v })}
                    />
                    <Check2
                        label={t("syncMembers")}
                        checked={d.syncMembers}
                        onChange={v => set({ syncMembers: v })}
                    />
                    <Check2
                        label={t("mirrorAudit")}
                        checked={d.mirrorAudit}
                        onChange={v => set({ mirrorAudit: v })}
                    />
                </fieldset>
            </Panel>
            <Panel title="GitHub">
                <div className="fields one">
                    <Field label={t("repo")}>
                        {id => (
                            <TextInput
                                id={id}
                                value={data.integrations.github.repo}
                                disabled={!editable}
                                onChange={v =>
                                    setIntegrations({
                                        ...data.integrations,
                                        github: { ...data.integrations.github, repo: v },
                                    })
                                }
                            />
                        )}
                    </Field>
                    <div className="meta-row">
                        <Badge>#repo-updates</Badge>
                        <Badge>#developer-team</Badge>
                        <Badge>#deployment</Badge>
                    </div>
                </div>
            </Panel>
        </div>
    );
}

function Audit() {
    const { t, data, prefs, memberName } = useStore();
    const [type, setType] = useState("all");
    const types = [...new Set(data.audit.map(a => a.entityType))];
    const rows = data.audit.filter(
        a => a.action !== "session.signIn" && (type === "all" || a.entityType === type),
    );
    return (
        <Panel
            actions={
                <Select
                    aria-label={t("target")}
                    value={type}
                    onChange={setType}
                    options={[["all", t("all")], ...types.map(x => [x, x] as [string, string])]}
                />
            }
        >
            <div className="audit table">
                <div className="tr th">
                    <span>{t("time")}</span>
                    <span>{t("actor")}</span>
                    <span>{t("action")}</span>
                    <span>{t("target")}</span>
                    <span>Discord</span>
                </div>
                {rows.map(a => (
                    <div key={a.id} className="tr">
                        <span className="muted">{dateTimeFmt(a.createdAt, prefs.locale)}</span>
                        <span>{memberName(a.actorId)}</span>
                        <span>{verb(a.action, prefs.locale)}</span>
                        <span>{a.label}</span>
                        <span>
                            {a.discordDeliveredAt ? (
                                <Badge tone="good" icon>
                                    {t("delivered")}
                                </Badge>
                            ) : (
                                <Badge tone="warn" icon>
                                    {t("queued")}
                                </Badge>
                            )}
                        </span>
                    </div>
                ))}
            </div>
        </Panel>
    );
}

function DataTab() {
    const { t, data, can, resetData } = useStore();
    const { confirm, toast } = useNav();
    const download = () => {
        const url = URL.createObjectURL(new Blob([encode(data)], { type: "application/json" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = "sesa-admin-data.json";
        a.click();
        URL.revokeObjectURL(url);
    };
    return (
        <Panel>
            <div className="row">
                <Btn onClick={download}>
                    <Download size={13} /> {t("exportJson")}
                </Btn>
                {can("permission.grant") && (
                    <Btn
                        variant="danger"
                        onClick={() =>
                            confirm({
                                title: t("resetData"),
                                confirm: t("reset"),
                                danger: true,
                                action: () => {
                                    resetData();
                                    toast(t("applied"));
                                },
                            })
                        }
                    >
                        <RotateCcw size={13} /> {t("resetData")}
                    </Btn>
                )}
            </div>
        </Panel>
    );
}
