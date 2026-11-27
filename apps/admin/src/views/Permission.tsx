"use client";
/**
 * [INPUT]: depends on useStore (review, comment, withdraw, canReview); useNav; ui kit;
 *          model (flatten, pick); crTitle from ./widgets.
 * [OUTPUT]: PermissionList (level-2 tabs: Events / Resources / Profiles / Mine, Pending vs Decided)
 *           and RequestDetail (field diff, comment thread, Approve / Reject / Comment / Withdraw).
 * [POS]: the "Event permission" section from reviewer feedback. One queue for every
 *        change_request row; reviewers see only what they may decide (canReview).
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { Check, MessageSquare, X } from "lucide-react";
import { useState } from "react";
import { useNav } from "@/components/nav";
import { Avatar, Btn, Empty, Panel, Status, Tabs } from "@/components/ui";
import { dateTimeFmt, type Key, label, relative, type T, translate } from "@/lib/i18n";
import { flatten, pick } from "@/lib/model";
import type { Subject } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import type { ChangeRequest, Data } from "@/lib/types";
import { crTitle } from "./widgets";

const KIND_TABS = ["event", "resource", "member", "mine"] as const;
const subjectOf = (cr: ChangeRequest, data: Data): Subject | undefined =>
    cr.entityType === "member"
        ? {
              kind: "member",
              id: cr.entityId ?? "",
              teamKey:
                  data.members.find(m => m.id === cr.entityId)?.teamKey ??
                  String(cr.payload.teamKey ?? ""),
          }
        : undefined;

export function PermissionList({ tab, state }: { tab: string; state: string }) {
    const { t, data, me, prefs, now, memberName } = useStore();
    const { go } = useNav();
    const inTab = (c: ChangeRequest) =>
        tab === "mine" ? c.requesterId === me?.id : c.entityType === tab;
    const rows = data.changeRequests
        .filter(
            c =>
                inTab(c) && (state === "pending" ? c.status === "pending" : c.status !== "pending"),
        )
        .sort((a, b) => (b.resolvedAt ?? b.createdAt).localeCompare(a.resolvedAt ?? a.createdAt));
    const tabLabel = (k: string) =>
        k === "event"
            ? t("events")
            : k === "resource"
              ? t("resources")
              : k === "member"
                ? t("profiles")
                : t("mine");
    const href = (k: string, s: string) => `/permission?tab=${k}&state=${s}`;
    return (
        <div className="page">
            <div className="page-head">
                <h1>{t("eventPermission")}</h1>
            </div>
            <Tabs
                label={t("requests")}
                items={KIND_TABS.map(k => ({
                    key: k,
                    label: tabLabel(k),
                    count: data.changeRequests.filter(
                        c =>
                            c.status === "pending" &&
                            (k === "mine" ? c.requesterId === me?.id : c.entityType === k),
                    ).length,
                }))}
                value={tab}
                onChange={k => go(href(k, state))}
            />
            <div className="chips">
                {(["pending", "decided"] as const).map(s => (
                    <button
                        key={s}
                        type="button"
                        aria-pressed={state === s}
                        onClick={() => go(href(tab, s))}
                    >
                        {t(s)}
                    </button>
                ))}
            </div>
            <div className="req-cards">
                {rows.map(cr => {
                    const who = data.members.find(m => m.id === cr.requesterId);
                    return (
                        <button
                            key={cr.id}
                            type="button"
                            className="req-card"
                            onClick={() => go(`/permission/${cr.id}`)}
                        >
                            <Avatar
                                src={who?.imageUrl}
                                name={memberName(cr.requesterId)}
                                size={28}
                            />
                            <span className="req-main">
                                <strong>{crTitle(cr, data)}</strong>
                                <small>
                                    {t(cr.operation)} ·{" "}
                                    {t("requestedBy", { n: memberName(cr.requesterId) })} ·{" "}
                                    {relative(cr.createdAt, prefs.locale, now)}
                                </small>
                            </span>
                            {cr.comments.length > 0 && (
                                <span className="muted icon-count">
                                    <MessageSquare size={12} /> {cr.comments.length}
                                </span>
                            )}
                            <Status value={cr.status} label={t(cr.status)} />
                        </button>
                    );
                })}
                {!rows.length && <Empty>{t("noPending")}</Empty>}
            </div>
        </div>
    );
}

const FIELD_KEY: Record<string, Key> = {
    startTime: "start",
    endTime: "end",
    imageUrl: "image",
    imageAlt: "imageAlt",
    goLiveAt: "goLiveAt",
    website: "website",
    discord: "discord",
    teamKey: "team",
    roleKey: "role",
    locale: "languages",
    accessibility: "access",
};
function fieldLabel(t: T, path: string): string {
    const parts = path.split(".");
    const last = parts.at(-1) ?? path;
    const key = FIELD_KEY[last] ?? (last as Key);
    const name = translate("en")(key) === key ? last.replace(/Url$/, " URL") : t(key);
    const lang = parts[0] === "i18n" ? ` · ${(parts[1] ?? "").toUpperCase()}` : "";
    return `${name}${lang}`;
}
function show(value: unknown, locale: "en" | "fr", t: T): string {
    if (value === null || value === undefined || value === "") return "—";
    if (typeof value === "boolean") return value ? "✓" : "✕";
    if (Array.isArray(value)) return value.join(", ");
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value))
        return dateTimeFmt(value, locale);
    if (typeof value === "string") return label(t, value);
    return String(value);
}

export function RequestDetail({ cr }: { cr: ChangeRequest }) {
    const { t, data, me, prefs, memberName, canReview, review, comment, withdraw } = useStore();
    const { go, toast } = useNav();
    const [text, setText] = useState("");
    const [note, setNote] = useState("");
    const [noteError, setNoteError] = useState(false);
    const reviewer = canReview(cr.entityType, subjectOf(cr, data));
    const pending = cr.status === "pending";
    const target =
        cr.entityId &&
        ((cr.entityType === "event"
            ? data.events.find(e => e.id === cr.entityId)
            : cr.entityType === "resource"
              ? data.resources.find(r => r.id === cr.entityId)
              : data.members.find(m => m.id === cr.entityId)) as unknown as
            | Record<string, unknown>
            | undefined);
    const fields = flatten(cr.payload).filter(
        ([k]) =>
            !["registrations", "createdAt", "updatedAt", "announcedAt", "cancelledAt"].includes(k),
    );
    const who = data.members.find(m => m.id === cr.requesterId);
    const decide = (decision: "approve" | "reject") => {
        if (decision === "reject" && !note.trim()) {
            setNoteError(true);
            return;
        }
        review(cr.id, decision, note.trim());
        toast(t(decision === "approve" ? "approved" : "rejected"));
    };
    const targetPath =
        cr.status === "approved" && cr.entityId
            ? cr.entityType === "event"
                ? `/events/${cr.entityId}`
                : cr.entityType === "resource"
                  ? `/resources/${cr.entityId}`
                  : `/team/${data.members.find(m => m.id === cr.entityId)?.teamKey}/${cr.entityId}`
            : null;

    return (
        <div className="page">
            <div className="record-head">
                <Avatar src={who?.imageUrl} name={memberName(cr.requesterId)} size={40} />
                <div>
                    <h1>{crTitle(cr, data)}</h1>
                    <div className="meta-row">
                        <Status value={cr.status} label={t(cr.status)} />
                        <span>
                            {label(
                                t,
                                cr.entityType === "member" ? "profiles" : `${cr.entityType}s`,
                            )}{" "}
                            · {t(cr.operation)}
                        </span>
                        <span>{t("requestedBy", { n: memberName(cr.requesterId) })}</span>
                        <span>{dateTimeFmt(cr.createdAt, prefs.locale)}</span>
                    </div>
                </div>
                {targetPath && (
                    <div className="page-actions">
                        <Btn onClick={() => go(targetPath)}>{t("viewAll")}</Btn>
                    </div>
                )}
            </div>
            <div className="detail-grid wide-left">
                <Panel
                    title={
                        cr.operation === "update"
                            ? `${t("current")} → ${t("proposed")}`
                            : t("proposed")
                    }
                >
                    <table className="diff">
                        <tbody>
                            {fields.map(([k, v]) => (
                                <tr key={k}>
                                    <th>{fieldLabel(t, k)}</th>
                                    {cr.operation === "update" && (
                                        <td className="old">
                                            {show(
                                                target ? pick(target, k) : undefined,
                                                prefs.locale,
                                                t,
                                            )}
                                        </td>
                                    )}
                                    <td className="new">
                                        {k === "imageUrl" && typeof v === "string" ? (
                                            <img src={v} alt="" className="thumb" />
                                        ) : (
                                            show(v, prefs.locale, t)
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Panel>
                <div className="stack">
                    {pending && reviewer && (
                        <Panel title={t("status")}>
                            <div className="decision">
                                <textarea
                                    className={`input ${noteError ? "invalid" : ""}`}
                                    rows={2}
                                    value={note}
                                    placeholder={t("reason")}
                                    aria-label={t("reason")}
                                    onChange={e => {
                                        setNote(e.target.value);
                                        setNoteError(false);
                                    }}
                                />
                                {noteError && (
                                    <span className="field-error">{t("reasonRequired")}</span>
                                )}
                                <div className="row">
                                    <Btn variant="danger" onClick={() => decide("reject")}>
                                        <X size={13} /> {t("reject")}
                                    </Btn>
                                    <Btn variant="primary" onClick={() => decide("approve")}>
                                        <Check size={13} /> {t("approve")}
                                    </Btn>
                                </div>
                            </div>
                        </Panel>
                    )}
                    {!pending && (
                        <Panel title={t("status")}>
                            <p>
                                {t("reviewedBy", { s: t(cr.status), n: memberName(cr.reviewerId) })}{" "}
                                · {dateTimeFmt(cr.resolvedAt, prefs.locale)}
                            </p>
                            {cr.reviewNote && (
                                <blockquote className="note">{cr.reviewNote}</blockquote>
                            )}
                        </Panel>
                    )}
                    {pending && cr.requesterId === me?.id && (
                        <Btn
                            variant="ghost"
                            onClick={() => {
                                withdraw(cr.id);
                                toast(t("withdrawn"));
                            }}
                        >
                            {t("withdraw")}
                        </Btn>
                    )}
                    <Panel title={`${t("comment")} · ${cr.comments.length}`}>
                        <ul className="thread">
                            {cr.comments.map(c => {
                                const author = data.members.find(m => m.id === c.authorId);
                                return (
                                    <li key={c.id}>
                                        <Avatar
                                            src={author?.imageUrl}
                                            name={memberName(c.authorId)}
                                            size={22}
                                        />
                                        <div>
                                            <strong>{memberName(c.authorId)}</strong>{" "}
                                            <time>{relative(c.at, prefs.locale)}</time>
                                            <p>{c.text}</p>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                        <form
                            className="comment-box"
                            onSubmit={e => {
                                e.preventDefault();
                                if (!text.trim()) return;
                                comment(cr.id, text);
                                setText("");
                            }}
                        >
                            <textarea
                                className="input"
                                rows={2}
                                value={text}
                                placeholder={t("writeComment")}
                                aria-label={t("comment")}
                                onChange={e => setText(e.target.value)}
                            />
                            <Btn type="submit" size="sm" disabled={!text.trim()}>
                                <MessageSquare size={13} /> {t("comment")}
                            </Btn>
                        </form>
                    </Panel>
                </div>
            </div>
        </div>
    );
}
