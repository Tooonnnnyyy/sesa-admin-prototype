"use client";
/**
 * [INPUT]: depends on useStore; useNav; ui kit; charts Meter; model (eventStatus, registrationsCsv);
 *          EventForm; AuditRow/crTitle from ./widgets.
 * [OUTPUT]: EventsList (level-2 tabs: Upcoming / Past / Cancelled / All) and EventDetail
 *           (level-3 tabs: Details / Registrations / Schedule / Activity, plus Edit).
 * [POS]: the Events section. Pending create requests appear in Upcoming as "Pending" rows so the
 *        Events team tracks its submissions here; reviewers decide in Event permission.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import {
    CalendarClock,
    Download,
    ExternalLink,
    Pencil,
    Plus,
    Search,
    Send,
    Undo2,
} from "lucide-react";
import { useState } from "react";
import { Meter } from "@/components/charts";
import { useNav } from "@/components/nav";
import { Badge, Btn, Empty, Panel, Select, Status, Tabs, TextInput } from "@/components/ui";
import { dateFmt, dateTimeFmt, label, relative, timeFmt } from "@/lib/i18n";
import { eventStatus, registrationsCsv } from "@/lib/model";
import { useStore } from "@/lib/store";
import type { RegistrationStatus, SesaEvent } from "@/lib/types";
import { EventForm } from "./EventForm";
import { AuditRow } from "./widgets";

const LIST_TABS = ["upcoming", "past", "cancelled", "all"] as const;

export function EventsList({ tab }: { tab: string }) {
    const { t, data, prefs, now, can } = useStore();
    const { go } = useNav();
    const [q, setQ] = useState("");
    const [type, setType] = useState("all");
    const bucket = (e: SesaEvent) => {
        const s = eventStatus(e, now);
        return s === "cancelled" ? "cancelled" : s === "completed" ? "past" : "upcoming";
    };
    const term = q.trim().toLowerCase();
    const match = (e: SesaEvent) =>
        (type === "all" || e.type === type) &&
        `${e.i18n.en.title} ${e.i18n.fr.title} ${e.location}`.toLowerCase().includes(term);
    const rows = data.events
        .filter(e => (tab === "all" || bucket(e) === tab) && match(e))
        .sort((a, b) =>
            tab === "past"
                ? b.startTime.localeCompare(a.startTime)
                : a.startTime.localeCompare(b.startTime),
        );
    const pending = data.changeRequests.filter(
        c =>
            c.entityType === "event" &&
            c.operation === "create" &&
            c.status === "pending" &&
            (tab === "upcoming" || tab === "all"),
    );
    const counts = Object.fromEntries(
        LIST_TABS.map(k => [k, data.events.filter(e => k === "all" || bucket(e) === k).length]),
    );
    const canCreate = can("event.create") || can("event.propose");

    return (
        <div className="page">
            <div className="page-head">
                <h1>{t("events")}</h1>
                {canCreate && (
                    <Btn variant="primary" onClick={() => go("/events/new")}>
                        <Plus size={14} /> {t("newEvent")}
                    </Btn>
                )}
            </div>
            <Tabs
                label={t("events")}
                items={LIST_TABS.map(k => ({
                    key: k,
                    label: t(k),
                    count:
                        (counts[k] ?? 0) + (k === "upcoming" || k === "all" ? pending.length : 0),
                }))}
                value={tab}
                onChange={k => go(`/events?tab=${k}`)}
            />
            <div className="toolbar">
                <div className="search">
                    <Search size={14} />
                    <TextInput
                        value={q}
                        onChange={setQ}
                        placeholder={t("search")}
                        aria-label={t("search")}
                    />
                </div>
                <Select
                    aria-label={t("type")}
                    value={type}
                    onChange={setType}
                    options={[
                        ["all", t("all")],
                        ...["workshop", "networking", "social", "academic"].map(
                            x => [x, label(t, x)] as [string, string],
                        ),
                    ]}
                />
            </div>
            <div className="table">
                <div className="tr th">
                    <span>{t("title")}</span>
                    <span>{t("when")}</span>
                    <span>{t("registrations")}</span>
                    <span>{t("status")}</span>
                </div>
                {pending
                    .filter(c =>
                        `${(c.payload as { i18n?: { en?: { title?: string } } }).i18n?.en?.title ?? ""}`
                            .toLowerCase()
                            .includes(term),
                    )
                    .map(c => {
                        const p = c.payload as unknown as SesaEvent;
                        return (
                            <button
                                key={c.id}
                                type="button"
                                className="tr"
                                onClick={() => go(`/permission/${c.id}`)}
                            >
                                <span className="cell-title">
                                    <img src={p.imageUrl} alt="" className="thumb" />
                                    <span>
                                        <strong>{p.i18n[prefs.locale].title}</strong>
                                        <small>
                                            {label(t, p.type)} · {p.location}
                                        </small>
                                    </span>
                                </span>
                                <span>
                                    {dateFmt(p.startTime, prefs.locale)}
                                    <small>{timeFmt(p.startTime, prefs.locale)}</small>
                                </span>
                                <span className="muted">—</span>
                                <Status value="pending" label={t("pending")} />
                            </button>
                        );
                    })}
                {rows.map(e => {
                    const active = e.registrations.filter(
                        r => r.status === "registered" || r.status === "checkedIn",
                    ).length;
                    const st = eventStatus(e, now);
                    const editPending = data.changeRequests.some(
                        c => c.entityId === e.id && c.status === "pending",
                    );
                    return (
                        <button
                            key={e.id}
                            type="button"
                            className="tr"
                            onClick={() => go(`/events/${e.id}`)}
                        >
                            <span className="cell-title">
                                <img src={e.imageUrl} alt="" className="thumb" />
                                <span>
                                    <strong>{e.i18n[prefs.locale].title}</strong>
                                    <small>
                                        {label(t, e.type)} · {e.location}
                                    </small>
                                </span>
                            </span>
                            <span>
                                {dateFmt(e.startTime, prefs.locale)}
                                <small>{timeFmt(e.startTime, prefs.locale)}</small>
                            </span>
                            <span className="cell-meter">
                                <Meter
                                    value={active}
                                    max={e.capacity}
                                    label={t("fill", { a: active, b: e.capacity })}
                                />
                                <small>{t("fill", { a: active, b: e.capacity })}</small>
                            </span>
                            <span className="cell-status">
                                <Status value={st} label={t(st)} />
                                {editPending && <Badge tone="warn">{t("editPending")}</Badge>}
                            </span>
                        </button>
                    );
                })}
                {!rows.length && !pending.length && <Empty>{t("noMatch")}</Empty>}
            </div>
        </div>
    );
}

const DETAIL_TABS = ["details", "registrations", "schedule", "activity"] as const;

export function EventDetail({ event, tab }: { event: SesaEvent; tab: string }) {
    const { t, prefs, now, data, can, mode, setCancelled } = useStore();
    const { go, confirm, toast } = useNav();
    const st = eventStatus(event, now);
    const pendingCr = data.changeRequests.find(
        c => c.entityId === event.id && c.status === "pending",
    );
    const canEdit = mode("event", "update") !== "denied" || can("event.updateLocation");
    const active = event.registrations.filter(r => r.status !== "cancelled").length;

    if (tab === "edit")
        return (
            <div className="page">
                <div className="page-head">
                    <h1>{event.i18n[prefs.locale].title}</h1>
                </div>
                <EventForm event={event} />
            </div>
        );

    return (
        <div className="page">
            <div className="record-head">
                <img
                    src={event.imageUrl}
                    alt={event.i18n[prefs.locale].imageAlt}
                    className="hero-thumb"
                />
                <div>
                    <h1>{event.i18n[prefs.locale].title}</h1>
                    <div className="meta-row">
                        <Status value={st} label={t(st)} />
                        <span>{dateTimeFmt(event.startTime, prefs.locale)}</span>
                        <span>{event.location}</span>
                        <span>{label(t, event.type)}</span>
                    </div>
                </div>
                <div className="page-actions">
                    {canEdit && !event.cancelledAt && (
                        <Btn onClick={() => go(`/events/${event.id}/edit`)}>
                            <Pencil size={13} /> {t("edit")}
                        </Btn>
                    )}
                    {can("event.update") && (
                        <Btn
                            variant={event.cancelledAt ? "secondary" : "danger"}
                            onClick={() =>
                                confirm({
                                    title: event.cancelledAt ? t("restoreEvent") : t("cancelEvent"),
                                    confirm: event.cancelledAt
                                        ? t("restoreEvent")
                                        : t("cancelEvent"),
                                    danger: !event.cancelledAt,
                                    action: () => {
                                        setCancelled(event.id, !event.cancelledAt);
                                        toast(t("applied"));
                                    },
                                })
                            }
                        >
                            {event.cancelledAt ? t("restoreEvent") : t("cancelEvent")}
                        </Btn>
                    )}
                </div>
            </div>
            {pendingCr && (
                <button
                    type="button"
                    className="banner warn"
                    onClick={() => go(`/permission/${pendingCr.id}`)}
                >
                    {t("editPending")} ·{" "}
                    {t("requestedBy", {
                        n: data.members.find(m => m.id === pendingCr.requesterId)?.name ?? "",
                    })}
                </button>
            )}
            <Tabs
                level={3}
                label={t("details")}
                items={DETAIL_TABS.map(k => ({
                    key: k,
                    label: t(k),
                    count: k === "registrations" ? active : undefined,
                }))}
                value={tab}
                onChange={k => go(`/events/${event.id}${k === "details" ? "" : `/${k}`}`)}
            />
            {tab === "registrations" ? (
                <RegistrationsTab event={event} />
            ) : tab === "schedule" ? (
                <ScheduleTab event={event} />
            ) : tab === "activity" ? (
                <Panel>
                    <ul className="audit-list">
                        {data.audit
                            .filter(
                                a =>
                                    a.entityId === event.id ||
                                    (pendingCr && a.entityId === pendingCr.id),
                            )
                            .map(a => (
                                <AuditRow key={a.id} a={a} />
                            ))}
                    </ul>
                </Panel>
            ) : (
                <div className="detail-grid">
                    {(["en", "fr"] as const).map(l => (
                        <Panel key={l} title={l === "en" ? t("english") : t("french")}>
                            <div lang={l} className="prose">
                                <h3>{event.i18n[l].title}</h3>
                                <p>{event.i18n[l].description}</p>
                                <small className="muted">{event.i18n[l].imageAlt}</small>
                            </div>
                        </Panel>
                    ))}
                    <Panel title={t("details")}>
                        <dl className="dl">
                            <dt>{t("start")}</dt>
                            <dd>{dateTimeFmt(event.startTime, prefs.locale)}</dd>
                            <dt>{t("end")}</dt>
                            <dd>{dateTimeFmt(event.endTime, prefs.locale)}</dd>
                            <dt>{t("capacity")}</dt>
                            <dd>{event.capacity}</dd>
                            <dt>{t("channels")}</dt>
                            <dd>
                                {event.channels.website && <Badge>{t("website")}</Badge>}{" "}
                                {event.channels.discord && (
                                    <Badge>#{data.integrations.discord.announceChannel}</Badge>
                                )}
                            </dd>
                            <dt>{t("links")}</dt>
                            <dd className="links">
                                <a href={event.detailsUrl} target="_blank" rel="noreferrer">
                                    {t("detailsUrl")} <ExternalLink size={11} />
                                </a>
                                {event.registrationUrl && (
                                    <a
                                        href={event.registrationUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        {t("registrationUrl")} <ExternalLink size={11} />
                                    </a>
                                )}
                            </dd>
                        </dl>
                    </Panel>
                </div>
            )}
        </div>
    );
}

const REG_TABS: ("all" | RegistrationStatus)[] = [
    "all",
    "registered",
    "waitlisted",
    "checkedIn",
    "cancelled",
];

function RegistrationsTab({ event }: { event: SesaEvent }) {
    const { t, prefs, can, setRegistration } = useStore();
    const [filter, setFilter] = useState<string>("all");
    const rows = event.registrations
        .filter(r => filter === "all" || r.status === filter)
        .sort((a, b) =>
            (b.cancelledAt ?? b.registeredAt).localeCompare(a.cancelledAt ?? a.registeredAt),
        );
    const manage = can("registration.manage");
    const download = () => {
        const url = URL.createObjectURL(new Blob([registrationsCsv(event)], { type: "text/csv" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = `${event.id}-registrations.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };
    return (
        <Panel
            actions={
                <Btn size="sm" onClick={download}>
                    <Download size={13} /> {t("exportCsv")}
                </Btn>
            }
            title={
                <Tabs
                    label={t("registrations")}
                    items={REG_TABS.map(k => ({
                        key: k,
                        label: k === "all" ? t("all") : t(k),
                        count: event.registrations.filter(r => k === "all" || r.status === k)
                            .length,
                    }))}
                    value={filter}
                    onChange={setFilter}
                />
            }
        >
            <div className="regs table">
                <div className="tr th">
                    <span>{t("attendee")}</span>
                    <span>{t("program")}</span>
                    <span>{t("registeredAt")}</span>
                    <span>{t("cancelledAt")}</span>
                    <span>{t("status")}</span>
                </div>
                {rows.map(r => (
                    <div key={r.id} className="tr">
                        <span>
                            <strong>{r.name}</strong>
                            <small>{r.email}</small>
                        </span>
                        <span>{r.program}</span>
                        <span>{dateTimeFmt(r.registeredAt, prefs.locale)}</span>
                        <span className={r.cancelledAt ? "critical-text" : "muted"}>
                            {r.cancelledAt ? dateTimeFmt(r.cancelledAt, prefs.locale) : "—"}
                        </span>
                        <span>
                            {manage ? (
                                <Select
                                    aria-label={`${t("status")} · ${r.name}`}
                                    value={r.status}
                                    onChange={v =>
                                        setRegistration(event.id, r.id, v as RegistrationStatus)
                                    }
                                    options={(
                                        [
                                            "registered",
                                            "waitlisted",
                                            "checkedIn",
                                            "cancelled",
                                        ] as const
                                    ).map(s => [s, t(s)])}
                                />
                            ) : (
                                <Status value={r.status} label={t(r.status)} />
                            )}
                        </span>
                    </div>
                ))}
                {!rows.length && <Empty>{t("none")}</Empty>}
            </div>
        </Panel>
    );
}

function ScheduleTab({ event }: { event: SesaEvent }) {
    const { t, prefs, now, can, setGoLive, data } = useStore();
    const { toast } = useNav();
    const [when, setWhen] = useState(() => {
        const d = event.goLiveAt ? new Date(event.goLiveAt) : new Date(now + 86_400_000);
        const p = (n: number) => String(n).padStart(2, "0");
        return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
    });
    const allowed = can("event.announce");
    const st = eventStatus(event, now);
    const pendingSoon =
        event.goLiveAt &&
        !event.announcedAt &&
        Date.parse(event.goLiveAt) - now < 5 * 60_000 &&
        Date.parse(event.goLiveAt) > now;
    const left = event.goLiveAt ? Math.max(0, Date.parse(event.goLiveAt) - now) : 0;
    const mmss = `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}`;
    return (
        <div className="detail-grid">
            <Panel title={t("goLive")}>
                <div className="schedule-box">
                    <div className="meta-row">
                        <Status value={st} label={t(st)} />
                        <span>
                            {event.goLiveAt ? dateTimeFmt(event.goLiveAt, prefs.locale) : "—"}
                        </span>
                        {event.goLiveAt && !event.announcedAt && (
                            <span className="muted">
                                {relative(event.goLiveAt, prefs.locale, now)}
                            </span>
                        )}
                    </div>
                    {pendingSoon && (
                        <div className="banner info">
                            <CalendarClock size={14} /> {t("announcingIn", { t: mmss })}
                        </div>
                    )}
                    {allowed && !event.announcedAt && st !== "completed" && st !== "cancelled" && (
                        <div className="schedule-actions">
                            <input
                                className="input"
                                type="datetime-local"
                                value={when}
                                aria-label={t("goLiveAt")}
                                onChange={e => setWhen(e.target.value)}
                            />
                            <Btn
                                onClick={() => {
                                    setGoLive(event.id, new Date(when).toISOString());
                                    toast(t("scheduled"));
                                }}
                            >
                                <CalendarClock size={13} /> {t("schedule")}
                            </Btn>
                            <Btn
                                variant="primary"
                                onClick={() => {
                                    setGoLive(
                                        event.id,
                                        new Date(Date.now() + 5 * 60_000).toISOString(),
                                    );
                                    toast(t("announcingIn", { t: "5:00" }));
                                }}
                            >
                                <Send size={13} /> {t("announceNow")}
                            </Btn>
                            {event.goLiveAt && (
                                <Btn variant="ghost" onClick={() => setGoLive(event.id, null)}>
                                    <Undo2 size={13} /> {t("cancelAnnouncement")}
                                </Btn>
                            )}
                        </div>
                    )}
                    {!allowed && <p className="muted">{t("noAccess")}</p>}
                </div>
            </Panel>
            <Panel title={t("channels")}>
                <ul className="channel-list">
                    <li>
                        <Badge tone={event.channels.website ? "good" : "muted"} icon>
                            {t("website")}
                        </Badge>
                        <span>sesa-aegl.ca/{prefs.locale}/events</span>
                    </li>
                    <li>
                        <Badge
                            tone={
                                event.channels.discord && data.integrations.discord.syncEvents
                                    ? "good"
                                    : "muted"
                            }
                            icon
                        >
                            {t("discord")}
                        </Badge>
                        <span>
                            {data.integrations.discord.server} · #
                            {data.integrations.discord.announceChannel}
                        </span>
                    </li>
                </ul>
            </Panel>
        </div>
    );
}
