"use client";
/**
 * [INPUT]: depends on useStore; useNav; charts (Bars, Columns, ChartFrame, Meter); ui kit;
 *          model (eventStatus, weeklyRegistrations); options slots; GITHUB_SNAPSHOT.
 * [OUTPUT]: WIDGET_RENDER map (WidgetId → component), widgetTitle(), auditPath(), Verb.
 * [POS]: dashboard building blocks. Each widget reads the store and links into the page that
 *        owns the data, so the dashboard summarizes and never becomes a second editor.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { ExternalLink, GitPullRequest, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bars, ChartFrame, Columns, Meter } from "@/components/charts";
import { useNav } from "@/components/nav";
import { Avatar, Badge, Btn, Empty, Status } from "@/components/ui";
import { dateFmt, type Key, label, relative, timeFmt } from "@/lib/i18n";
import { eventStatus, weeklyRegistrations } from "@/lib/model";
import { CATEGORY_SLOT, slotFor, TEAM_SLOT } from "@/lib/options";
import { GITHUB_SNAPSHOT } from "@/lib/seed";
import { useStore } from "@/lib/store";
import type { AuditEntry, ChangeRequest, Data, WidgetId } from "@/lib/types";

export const WIDGET_TITLE: Record<WidgetId, Key> = {
    changelog: "sinceLogin",
    kpis: "kpis",
    approvals: "reviewQueue",
    myRequests: "myRequests",
    upcoming: "upcomingEvents",
    registrations: "regsTrend",
    schedule: "scheduledPosts",
    resources: "resourceMix",
    team: "teamSize",
    github: "github",
    discord: "discordBot",
    activity: "recentActivity",
};

const VERBS: Record<string, [string, string]> = {
    "changeRequest.create": ["requested", "a demandé"],
    "changeRequest.approve": ["approved", "a approuvé"],
    "changeRequest.reject": ["rejected", "a refusé"],
    "changeRequest.comment": ["commented on", "a commenté"],
    "changeRequest.withdraw": ["withdrew", "a retiré"],
    "changeRequest.draft": ["saved a draft of", "a enregistré un brouillon de"],
    "changeRequest.submit": ["resubmitted", "a soumis de nouveau"],
    "changeRequest.conflict": ["hit a conflict on", "a rencontré un conflit sur"],
    "discord.sync": ["synced to Discord", "a synchronisé avec Discord"],
    "event.create": ["created", "a créé"],
    "event.update": ["updated", "a modifié"],
    "event.updateLocation": ["moved", "a déplacé"],
    "event.announce": ["announced", "a annoncé"],
    "event.schedule": ["scheduled", "a planifié"],
    "event.unschedule": ["unscheduled", "a déplanifié"],
    "event.cancel": ["cancelled", "a annulé"],
    "event.restore": ["restored", "a rétabli"],
    "event.delete": ["deleted", "a supprimé"],
    "resource.create": ["added", "a ajouté"],
    "resource.update": ["updated", "a modifié"],
    "resource.delete": ["deleted", "a supprimé"],
    "member.create": ["added", "a ajouté"],
    "member.update": ["updated", "a modifié"],
    "member.retire": ["retired", "a retiré"],
    "member.restore": ["restored", "a rétabli"],
    "permission.grant": ["granted", "a accordé"],
    "permission.revoke": ["revoked", "a révoqué"],
    "team.create": ["created team", "a créé l’équipe"],
    "team.update": ["updated team", "a modifié l’équipe"],
    "team.delete": ["deleted team", "a supprimé l’équipe"],
    "integration.update": ["changed", "a modifié"],
};
export function verb(action: string, locale: "en" | "fr") {
    const v = VERBS[action];
    if (v) return v[locale === "fr" ? 1 : 0];
    if (action.startsWith("registration."))
        return locale === "fr" ? "a changé l’inscription de" : "updated registration for";
    return action;
}

export function auditPath(a: AuditEntry, data: Data): string | null {
    if (!a.entityId) return a.entityType === "integration" ? "/settings/integrations" : null;
    switch (a.entityType) {
        case "event":
            return data.events.some(e => e.id === a.entityId) ? `/events/${a.entityId}` : null;
        case "resource":
            return data.resources.some(r => r.id === a.entityId)
                ? `/resources/${a.entityId}`
                : null;
        case "member": {
            const m = data.members.find(x => x.id === a.entityId);
            return m ? `/team/${m.teamKey}/${m.id}` : null;
        }
        case "changeRequest":
            return `/permission/${a.entityId}`;
        case "memberPermission":
            return "/settings/permissions";
        case "team":
            return `/team/${a.entityId}`;
        default:
            return null;
    }
}

export function AuditRow({ a, compact = false }: { a: AuditEntry; compact?: boolean }) {
    const { data, prefs, memberName, now } = useStore();
    const { go } = useNav();
    const path = auditPath(a, data);
    const actor = data.members.find(m => m.id === a.actorId);
    return (
        <li className="audit-row">
            <Avatar src={actor?.imageUrl} name={memberName(a.actorId)} size={20} />
            <span className="audit-text">
                <strong>{memberName(a.actorId)}</strong> {verb(a.action, prefs.locale)}{" "}
                {path ? (
                    <button type="button" className="link" onClick={() => go(path)}>
                        {a.label}
                    </button>
                ) : (
                    <span>{a.label}</span>
                )}
            </span>
            {!compact && a.discordDeliveredAt && <span className="discord-dot" title="Discord" />}
            <time dateTime={a.createdAt}>{relative(a.createdAt, prefs.locale, now)}</time>
        </li>
    );
}

function Changelog() {
    const { data, me, t, prefs } = useStore();
    const [filter, setFilter] = useState("all");
    const since = me ? data.logins[me.id]?.previous : null;
    const rows = data.audit.filter(
        a =>
            a.action !== "session.signIn" &&
            a.actorId !== me?.id &&
            (!since || a.createdAt > since),
    );
    const groups: [string, string][] = [
        ["all", t("all")],
        ["event", t("events")],
        ["changeRequest", t("requests")],
        ["resource", t("resources")],
        ["member", t("team")],
    ];
    const shown = rows.filter(a => filter === "all" || a.entityType === filter);
    return (
        <>
            <p className="widget-sub">
                {since
                    ? t("sinceLoginAt", {
                          t: `${dateFmt(since, prefs.locale)} ${timeFmt(since, prefs.locale)}`,
                      })
                    : ""}
            </p>
            <div className="chips">
                {groups.map(([key, text]) => (
                    <button
                        key={key}
                        type="button"
                        aria-pressed={filter === key}
                        onClick={() => setFilter(key)}
                    >
                        {text}{" "}
                        <span>
                            {key === "all"
                                ? rows.length
                                : rows.filter(a => a.entityType === key).length}
                        </span>
                    </button>
                ))}
            </div>
            {shown.length ? (
                <ul className="audit-list">
                    {shown.slice(0, 8).map(a => (
                        <AuditRow key={a.id} a={a} />
                    ))}
                </ul>
            ) : (
                <Empty>{t("noChanges")}</Empty>
            )}
        </>
    );
}

function Kpis() {
    const { data, t, now } = useStore();
    const { go } = useNav();
    const upcoming = data.events.filter(e =>
        ["scheduled", "live", "ready"].includes(eventStatus(e, now)),
    );
    const regs = data.events
        .flatMap(e => e.registrations)
        .filter(
            r => Date.parse(r.registeredAt) > now - 30 * 86_400_000 && r.status !== "cancelled",
        ).length;
    const tiles: [string, number, string][] = [
        [t("kpiUpcoming"), upcoming.length, "/events"],
        [t("kpiRegs"), regs, "/events"],
        [
            t("kpiPending"),
            data.changeRequests.filter(c => c.status === "pending").length,
            "/permission",
        ],
        [t("kpiMembers"), data.members.filter(m => !m.retiredAt).length, "/team"],
    ];
    return (
        <div className="kpis">
            {tiles.map(([name, value, path]) => (
                <button key={name} type="button" className="kpi" onClick={() => go(path)}>
                    <span>{name}</span>
                    <strong>{value}</strong>
                </button>
            ))}
        </div>
    );
}

export function crTitle(cr: ChangeRequest, data: Data): string {
    const p = cr.payload as { i18n?: { en?: { title?: string } }; title?: string; name?: string };
    if (p.i18n?.en?.title) return p.i18n.en.title;
    if (p.title && cr.entityType !== "member") return p.title;
    if (cr.entityId) {
        const e = data.events.find(x => x.id === cr.entityId);
        if (e) return e.i18n.en.title;
        const r = data.resources.find(x => x.id === cr.entityId);
        if (r) return r.title;
        const m = data.members.find(x => x.id === cr.entityId);
        if (m) return m.name;
    }
    return p.name || "—";
}

function RequestList({
    rows,
    empty,
}: {
    rows: ChangeRequest[];
    empty: "noPending" | "noRequests";
}) {
    const { data, t, prefs, memberName, now } = useStore();
    const { go } = useNav();
    if (!rows.length) return <Empty>{t(empty)}</Empty>;
    return (
        <ul className="req-list">
            {rows.slice(0, 6).map(cr => {
                const who = data.members.find(m => m.id === cr.requesterId);
                return (
                    <li key={cr.id}>
                        <button type="button" onClick={() => go(`/permission/${cr.id}`)}>
                            <Avatar
                                src={who?.imageUrl}
                                name={memberName(cr.requesterId)}
                                size={22}
                            />
                            <span>
                                <strong>{crTitle(cr, data)}</strong>
                                <small>
                                    {label(
                                        t,
                                        cr.entityType === "member"
                                            ? "profiles"
                                            : `${cr.entityType}s`,
                                    )}{" "}
                                    · {t(cr.operation)} ·{" "}
                                    {relative(cr.createdAt, prefs.locale, now)}
                                </small>
                            </span>
                            <Status value={cr.status} label={t(cr.status)} />
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}

function Approvals() {
    const { data, canReview } = useStore();
    const rows = data.changeRequests.filter(
        c =>
            c.status === "pending" &&
            canReview(
                c.entityType,
                c.entityType === "member"
                    ? {
                          kind: "member",
                          id: c.entityId ?? "",
                          teamKey: data.members.find(m => m.id === c.entityId)?.teamKey ?? "",
                      }
                    : undefined,
            ),
    );
    return <RequestList rows={rows} empty="noPending" />;
}

function MyRequests() {
    const { data, me } = useStore();
    return (
        <RequestList
            rows={data.changeRequests.filter(c => c.requesterId === me?.id)}
            empty="noRequests"
        />
    );
}

function Upcoming() {
    const { data, t, prefs, now } = useStore();
    const { go } = useNav();
    const rows = data.events
        .filter(e => ["scheduled", "live", "ready"].includes(eventStatus(e, now)))
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
    if (!rows.length) return <Empty>{t("none")}</Empty>;
    return (
        <ul className="up-list">
            {rows.map(e => {
                const active = e.registrations.filter(
                    r => r.status === "registered" || r.status === "checkedIn",
                ).length;
                const cancelled = e.registrations.filter(r => r.status === "cancelled").length;
                const st = eventStatus(e, now);
                return (
                    <li key={e.id}>
                        <button type="button" onClick={() => go(`/events/${e.id}/registrations`)}>
                            <span className="date-chip">
                                <strong>{new Date(e.startTime).getDate()}</strong>
                                <small>
                                    {new Date(e.startTime).toLocaleDateString(prefs.locale, {
                                        month: "short",
                                    })}
                                </small>
                            </span>
                            <span className="up-main">
                                <strong>{e.i18n[prefs.locale].title}</strong>
                                <small>
                                    {timeFmt(e.startTime, prefs.locale)} · {e.location}
                                </small>
                            </span>
                            <span className="up-fill">
                                <Meter
                                    value={active}
                                    max={e.capacity}
                                    label={t("fill", { a: active, b: e.capacity })}
                                />
                                <small>
                                    {t("fill", { a: active, b: e.capacity })}
                                    {cancelled ? ` · −${cancelled}` : ""}
                                </small>
                            </span>
                            <Status value={st} label={t(st)} />
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}

function Registrations() {
    const { data, t, prefs, now } = useStore();
    const weeks = weeklyRegistrations(data.events, now);
    const d = weeks.map(w => ({
        key: w.start,
        label: new Date(w.start).toLocaleDateString(prefs.locale, {
            month: "short",
            day: "numeric",
        }),
        value: w.count - w.cancelled,
        note: t("week", { d: dateFmt(w.start, prefs.locale) }),
    }));
    return (
        <ChartFrame
            data={d}
            tableLabels={[t("time"), t("registrations"), t("chart"), t("table")]}
            chart={<Columns data={d} />}
        />
    );
}

function Schedule() {
    const { data, t, prefs, now } = useStore();
    const { go } = useNav();
    const rows = data.events
        .filter(e => !e.cancelledAt && Date.parse(e.endTime) > now)
        .sort((a, b) => (a.goLiveAt ?? "9").localeCompare(b.goLiveAt ?? "9"));
    return (
        <ul className="sched-list">
            {rows.map(e => {
                const st = eventStatus(e, now);
                return (
                    <li key={e.id}>
                        <button type="button" onClick={() => go(`/events/${e.id}/schedule`)}>
                            <strong>{e.i18n[prefs.locale].title}</strong>
                            <Status value={st} label={t(st)} />
                            <time>
                                {e.goLiveAt
                                    ? `${dateFmt(e.goLiveAt, prefs.locale)} · ${timeFmt(e.goLiveAt, prefs.locale)}`
                                    : "—"}
                            </time>
                            <span className="channels">
                                {e.channels.website && <Badge>{t("website")}</Badge>}
                                {e.channels.discord && (
                                    <Badge>#{data.integrations.discord.announceChannel}</Badge>
                                )}
                            </span>
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}

function ResourcesMix() {
    const { data, t } = useStore();
    const { go } = useNav();
    const cats = [...new Set(data.resources.map(r => r.category))];
    const d = cats.map(c => ({
        key: c,
        label: label(t, c),
        value: data.resources.filter(r => r.category === c).length,
        slot: slotFor(c, CATEGORY_SLOT),
    }));
    return (
        <ChartFrame
            data={d}
            tableLabels={[t("category"), t("resources"), t("chart"), t("table")]}
            chart={<Bars data={d} onSelect={k => go(`/resources?category=${k}`)} />}
        />
    );
}

function TeamSize() {
    const { data, t, prefs } = useStore();
    const { go } = useNav();
    const d = data.teams.map(team => ({
        key: team.key,
        label: team.name[prefs.locale],
        value: data.members.filter(m => m.teamKey === team.key && !m.retiredAt).length,
        slot: slotFor(team.key, TEAM_SLOT),
    }));
    return (
        <ChartFrame
            data={d}
            tableLabels={[t("team"), t("members"), t("chart"), t("table")]}
            chart={<Bars data={d} onSelect={k => go(`/team/${k}`)} />}
        />
    );
}

type Gh = typeof GITHUB_SNAPSHOT;
/** One fetch per repo per 5 minutes across widget remounts: unauthenticated GitHub allows 60/h. */
let ghCache: { repo: string; at: number; gh: Gh } | null = null;
const GH_TTL = 5 * 60_000;

function GitHub() {
    const { data, t, prefs, now, markGithubSynced } = useStore();
    const repo = data.integrations.github.repo;
    const fresh = ghCache?.repo === repo && Date.now() - ghCache.at < GH_TTL ? ghCache : null;
    const [gh, setGh] = useState<Gh>(fresh?.gh ?? GITHUB_SNAPSHOT);
    const [live, setLive] = useState(!!fresh);
    const [busy, setBusy] = useState(false);
    // Store actions are recreated every render; a ref keeps `sync` stable so the mount
    // effect runs once instead of re-fetching on every store write (the old flashing loop).
    const markRef = useRef(markGithubSynced);
    markRef.current = markGithubSynced;
    const sync = useCallback(async () => {
        setBusy(true);
        try {
            const [p, c] = await Promise.all([
                fetch(`https://api.github.com/repos/${repo}/pulls?state=all&per_page=6`).then(r =>
                    r.ok ? r.json() : Promise.reject(),
                ),
                fetch(`https://api.github.com/repos/${repo}/commits?per_page=6`).then(r =>
                    r.ok ? r.json() : Promise.reject(),
                ),
            ]);
            const next: Gh = {
                pulls: p.map(
                    (x: {
                        number: number;
                        title: string;
                        user: { login: string };
                        state: string;
                        merged_at: string | null;
                        updated_at: string;
                        html_url: string;
                    }) => ({
                        number: x.number,
                        title: x.title,
                        user: x.user.login.replace("[bot]", ""),
                        state: x.merged_at ? "merged" : x.state,
                        updated: x.updated_at.slice(0, 10),
                        url: x.html_url,
                    }),
                ),
                commits: c.map(
                    (x: {
                        sha: string;
                        commit: { message: string; author: { name: string; date: string } };
                        author: { login: string } | null;
                    }) => ({
                        sha: x.sha.slice(0, 7),
                        message: x.commit.message.split("\n")[0] ?? "",
                        author: x.author?.login.replace("[bot]", "") ?? x.commit.author.name,
                        date: x.commit.author.date.slice(0, 10),
                    }),
                ),
            };
            ghCache = { repo, at: Date.now(), gh: next };
            setGh(next);
            setLive(true);
            markRef.current();
        } catch {
            setLive(false);
        }
        setBusy(false);
    }, [repo]);
    useEffect(() => {
        if (ghCache?.repo === repo && Date.now() - ghCache.at < GH_TTL) return;
        void sync();
    }, [sync, repo]);
    const open = gh.pulls.filter(p => p.state === "open").length;
    const merged = gh.pulls.filter(p => p.state === "merged").length;
    return (
        <>
            <div className="gh-head">
                <a
                    href={`https://github.com/${repo}`}
                    target="_blank"
                    rel="noreferrer"
                    className="link"
                >
                    {repo} <ExternalLink size={11} />
                </a>
                <span className="muted">
                    {live && data.integrations.github.syncedAt
                        ? t("lastSynced", {
                              t: relative(data.integrations.github.syncedAt, prefs.locale, now),
                          })
                        : t("offline")}
                </span>
                <Btn
                    size="sm"
                    variant="ghost"
                    onClick={() => void sync()}
                    disabled={busy}
                    aria-label={t("sync")}
                >
                    <RefreshCw size={12} className={busy ? "spin" : ""} />{" "}
                    {busy ? t("syncing") : t("sync")}
                </Btn>
            </div>
            <div className="mini-kpis">
                <span>
                    <strong>{open}</strong> open
                </span>
                <span>
                    <strong>{merged}</strong> merged
                </span>
                <span>
                    <strong>{gh.commits.length}</strong> {t("commits").toLowerCase()}
                </span>
            </div>
            <ul className="gh-list">
                {gh.pulls.slice(0, 4).map(p => (
                    <li key={p.number}>
                        <GitPullRequest size={13} className={`pr-${p.state}`} />
                        <a href={p.url} target="_blank" rel="noreferrer">
                            #{p.number} {p.title}
                        </a>
                        <small>{p.user}</small>
                    </li>
                ))}
            </ul>
            <ul className="gh-list commits">
                {gh.commits.slice(0, 4).map(c => (
                    <li key={c.sha}>
                        <code>{c.sha}</code>
                        <span>{c.message}</span>
                        <small>{c.date}</small>
                    </li>
                ))}
            </ul>
        </>
    );
}

function DiscordBot() {
    const { data, t } = useStore();
    const { go } = useNav();
    const d = data.integrations.discord;
    const queued = data.audit.filter(
        a => !a.discordDeliveredAt && a.action !== "session.signIn",
    ).length;
    const delivered = data.audit.filter(a => a.discordDeliveredAt).length;
    return (
        <div className="discord-w">
            <div className="discord-status">
                <Status
                    value={d.connected ? "approved" : "disconnected"}
                    label={d.connected ? t("connected") : t("disconnected")}
                />
                <span>{d.server}</span>
            </div>
            <dl className="dl">
                <dt>{t("announceChannel")}</dt>
                <dd>#{d.announceChannel}</dd>
                <dt>{t("auditChannel")}</dt>
                <dd>#{d.auditChannel}</dd>
                <dt>{t("delivered")}</dt>
                <dd>{delivered}</dd>
                <dt>{t("queued")}</dt>
                <dd>{queued}</dd>
            </dl>
            <Btn size="sm" onClick={() => go("/settings/integrations")}>
                {t("integrations")}
            </Btn>
        </div>
    );
}

function Activity() {
    const { data } = useStore();
    return (
        <ul className="audit-list">
            {data.audit
                .filter(a => a.action !== "session.signIn")
                .slice(0, 8)
                .map(a => (
                    <AuditRow key={a.id} a={a} />
                ))}
        </ul>
    );
}

export const WIDGET_RENDER: Record<WidgetId, React.ComponentType> = {
    changelog: Changelog,
    kpis: Kpis,
    approvals: Approvals,
    myRequests: MyRequests,
    upcoming: Upcoming,
    registrations: Registrations,
    schedule: Schedule,
    resources: ResourcesMix,
    team: TeamSize,
    github: GitHub,
    discord: DiscordBot,
    activity: Activity,
};
