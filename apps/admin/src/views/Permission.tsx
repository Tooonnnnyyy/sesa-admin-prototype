"use client";
/**
 * [INPUT]: depends on useStore (save, updateRequest, review, retrySync, withdraw, comment,
 *          canDecide, targetOf, mode); useNav; ui kit + @repo/ui Dialog; model (flatten, pick,
 *          diff, applyPayload, hasConflict, blank*, validators); field panels from EventForm,
 *          Resources and Team; crTitle from ./widgets.
 * [OUTPUT]: PermissionPage: level-2 tabs Review queue / My requests / History, plus the modals of
 *           issue #437: ReviewModal (diff, requester, comments, conflict detail, Discord Retry),
 *           RejectDialog (required note), ApproveDialog (Sync to Discord, defaults to the
 *           requester's choice), RequestEditor (Save draft / Submit / Discard / Delete draft).
 *           Counts show only requests the viewer can decide; History shows own, reviewable or
 *           (with audit.view) all decided requests. The diff shows values exactly as typed.
 * [POS]: the "Event permission" section. One page owns every change_request: approvers work the
 *        queue, requesters work their own list. Modals open on top of the list from the hash route
 *        (/permission/:id, /permission/:id/edit, /permission/new?type=) so they deep-link and the
 *        Back button closes them.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@repo/ui/components/dialog";
import {
    AlertTriangle,
    Check,
    MessageSquare,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    Trash2,
    Undo2,
    X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNav } from "@/components/nav";
import {
    Avatar,
    Badge,
    Btn,
    Check2,
    Confirm,
    Empty,
    Status,
    Tabs,
    TextInput,
} from "@/components/ui";
import { dateTimeFmt, type Key, label, relative, type T, translate } from "@/lib/i18n";
import {
    applyPayload,
    blankEvent,
    blankResource,
    diff,
    type Errors,
    flatten,
    hasConflict,
    pick,
    validateEvent,
    validateMember,
    validateResource,
} from "@/lib/model";
import { RESOURCE_TIERS } from "@/lib/options";
import { type Entity, useStore } from "@/lib/store";
import type { ChangeRequest, EntityType, Member, Resource, SesaEvent } from "@/lib/types";
import { EventFields, firstLang } from "./EventForm";
import { ResourceFields } from "./Resources";
import { MemberFields } from "./Team";
import { crTitle } from "./widgets";

type Obj = Record<string, unknown>;
const KINDS = ["all", "event", "resource", "member"] as const;
const kindLabel = (t: T, k: string) =>
    k === "event"
        ? t("events")
        : k === "resource"
          ? t("resources")
          : k === "member"
            ? t("profiles")
            : t("all");

// ── Page ────────────────────────────────────────────────────────────────────
export type Overlay =
    | { kind: "review"; cr: ChangeRequest }
    | { kind: "edit"; cr: ChangeRequest }
    | { kind: "new"; type: EntityType }
    | null;

export function PermissionPage({
    tab,
    kind,
    overlay,
}: {
    tab: string;
    kind: string;
    overlay: Overlay;
}) {
    const { t, data, me, canReview, canDecide } = useStore();
    const { go } = useNav();
    const reviewer = canReview("event") || canReview("resource") || canReview("member");
    const active = tab === "queue" && !reviewer ? "mine" : tab;
    const listHref = `/permission?tab=${active}${active === "queue" && kind !== "all" ? `&kind=${kind}` : ""}`;
    const close = () => go(listHref);
    const mine = data.changeRequests.filter(c => c.requesterId === me?.id);
    const tabs = [
        ...(reviewer
            ? [
                  {
                      key: "queue",
                      label: t("reviewQueue"),
                      count: data.changeRequests.filter(c => c.status === "pending" && canDecide(c))
                          .length,
                  },
              ]
            : []),
        {
            key: "mine",
            label: t("myRequests"),
            count: mine.filter(c => c.status === "draft" || c.status === "rejected").length,
        },
        { key: "history", label: t("history") },
    ];
    return (
        <div className="page">
            <div className="page-head">
                <h1>{t("eventPermission")}</h1>
                {active === "mine" && <NewRequest />}
            </div>
            <Tabs
                label={t("requests")}
                items={tabs}
                value={active}
                onChange={k => go(`/permission?tab=${k}`)}
            />
            {active === "queue" ? (
                <Queue kind={kind} />
            ) : active === "mine" ? (
                <Mine rows={mine} />
            ) : (
                <History />
            )}
            {overlay?.kind === "review" && (
                <ReviewModal key={overlay.cr.id} cr={overlay.cr} onClose={close} />
            )}
            {overlay?.kind === "edit" && (
                <RequestEditor key={overlay.cr.id} cr={overlay.cr} onClose={close} />
            )}
            {overlay?.kind === "new" && (
                <RequestEditor key={overlay.type} type={overlay.type} onClose={close} />
            )}
        </div>
    );
}

function NewRequest() {
    const { t, mode } = useStore();
    const { go } = useNav();
    const types = (["event", "resource"] as const).filter(x => mode(x, "create") === "request");
    if (!types.length) return null;
    return (
        <div className="page-actions">
            {types.map(x => (
                <Btn key={x} variant="primary" onClick={() => go(`/permission/new?type=${x}`)}>
                    <Plus size={14} /> {t("newRequest")} · {kindLabel(t, x)}
                </Btn>
            ))}
        </div>
    );
}

function Queue({ kind }: { kind: string }) {
    const { t, data, memberName, reviewable, canDecide } = useStore();
    const { go } = useNav();
    const [q, setQ] = useState("");
    const term = q.trim().toLowerCase();
    const pending = data.changeRequests.filter(c => c.status === "pending" && reviewable(c));
    const rows = pending
        .filter(c => kind === "all" || c.entityType === kind)
        .filter(c =>
            `${crTitle(c, data)} ${memberName(c.requesterId)}`.toLowerCase().includes(term),
        )
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return (
        <>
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
                <div className="chips">
                    {KINDS.map(k => (
                        <button
                            key={k}
                            type="button"
                            aria-pressed={kind === k}
                            onClick={() =>
                                go(`/permission?tab=queue${k === "all" ? "" : `&kind=${k}`}`)
                            }
                        >
                            {kindLabel(t, k)}{" "}
                            <span>
                                {
                                    pending.filter(
                                        c => (k === "all" || c.entityType === k) && canDecide(c),
                                    ).length
                                }
                            </span>
                        </button>
                    ))}
                </div>
            </div>
            {!rows.length && (term || kind !== "all") ? (
                <Empty>
                    {term ? `${t("noMatches")} · “${q.trim()}”` : t("noMatches")}{" "}
                    <Btn
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                            setQ("");
                            go("/permission?tab=queue");
                        }}
                    >
                        {t("clearFilters")}
                    </Btn>
                </Empty>
            ) : (
                <RequestRows rows={rows} empty={t("noPending")} from="queue" kind={kind} />
            )}
        </>
    );
}

function Mine({ rows }: { rows: ChangeRequest[] }) {
    const { t } = useStore();
    const order = { rejected: 0, draft: 1, pending: 2, approved: 3 } as const;
    const sorted = [...rows].sort(
        (a, b) => order[a.status] - order[b.status] || b.createdAt.localeCompare(a.createdAt),
    );
    return <RequestRows rows={sorted} empty={t("noRequests")} from="mine" own />;
}

/** Decided requests the viewer may see: their own, ones they review, or all with audit access. */
function History() {
    const { t, data, me, reviewable, can } = useStore();
    const all = can("audit.view");
    const rows = data.changeRequests
        .filter(c => c.status === "approved" || c.status === "rejected")
        .filter(c => all || c.requesterId === me?.id || reviewable(c))
        .sort((a, b) => (b.resolvedAt ?? "").localeCompare(a.resolvedAt ?? ""));
    return <RequestRows rows={rows} empty={t("noRequests")} from="history" />;
}

/** One list for queue, mine and history. Draft/Rejected own rows open the Edit modal. */
function RequestRows({
    rows,
    empty,
    from,
    kind = "all",
    own = false,
}: {
    rows: ChangeRequest[];
    empty: string;
    from: "queue" | "mine" | "history";
    kind?: string;
    own?: boolean;
}) {
    const { t, data, prefs, now, memberName, withdraw, targetOf } = useStore();
    const back = `from=${from}${kind !== "all" ? `&kind=${kind}` : ""}`;
    const { go, toast } = useNav();
    if (!rows.length) return <Empty>{empty}</Empty>;
    return (
        <div className="req-cards">
            {rows.map(cr => {
                const who = data.members.find(m => m.id === cr.requesterId);
                const editable = own && (cr.status === "draft" || cr.status === "rejected");
                const conflict =
                    cr.status === "pending" &&
                    hasConflict(cr, targetOf(cr) as unknown as Obj | undefined);
                const decided = cr.status === "approved" || cr.status === "rejected";
                const when = relative(
                    decided ? (cr.resolvedAt ?? cr.createdAt) : cr.createdAt,
                    prefs.locale,
                    now,
                );
                const time = decided
                    ? t("decidedAt", { s: t(cr.status), t: when })
                    : t("submitted", { t: when });
                return (
                    <div key={cr.id} className="req-card">
                        <button
                            type="button"
                            className="req-open"
                            onClick={() =>
                                go(`/permission/${cr.id}${editable ? "/edit" : ""}?${back}`)
                            }
                        >
                            <Avatar
                                src={who?.imageUrl}
                                name={memberName(cr.requesterId)}
                                size={28}
                            />
                            <span className="req-main">
                                <strong>{crTitle(cr, data)}</strong>
                                <small>
                                    {kindLabel(t, cr.entityType)} · {t(cr.operation)} ·{" "}
                                    {own ? time : `${memberName(cr.requesterId)} · ${time}`}
                                </small>
                                {own && cr.reviewNote && cr.status !== "approved" && (
                                    <small className="row-note">
                                        {memberName(cr.reviewerId)}: {cr.reviewNote}
                                    </small>
                                )}
                            </span>
                            {cr.comments.length > 0 && (
                                <span className="muted icon-count">
                                    <MessageSquare size={12} /> {cr.comments.length}
                                </span>
                            )}
                            {conflict && (
                                <span title={own ? t("conflictHint") : t("changedSince")}>
                                    <Badge tone="warn" icon>
                                        {t("conflict")}
                                    </Badge>
                                </span>
                            )}
                            {cr.syncFailedAt && (
                                <Badge tone="critical" icon>
                                    {t("notSynced")}
                                </Badge>
                            )}
                            <Status value={cr.status} label={t(cr.status)} />
                        </button>
                        {own && cr.status === "pending" && (
                            <Btn
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                    withdraw(cr.id);
                                    toast(t("backToDraft"));
                                }}
                            >
                                <Undo2 size={13} /> {t("withdraw")}
                            </Btn>
                        )}
                        {editable && (
                            <Btn
                                size="sm"
                                variant="ghost"
                                onClick={() => go(`/permission/${cr.id}/edit?${back}`)}
                            >
                                <Pencil size={13} /> {t("edit")}
                            </Btn>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

// ── Review (approver) ───────────────────────────────────────────────────────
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
/** Fields whose values are option keys; every other value is shown exactly as typed. */
const ENUM_FIELDS = new Set(["type", "category", "format", "pricing", "teamKey", "roleKey"]);
function show(value: unknown, path: string, locale: "en" | "fr", t: T): string {
    const field = path.split(".").at(-1) ?? path;
    if (value === null || value === undefined || value === "") return "—";
    if (typeof value === "boolean") return value ? "✓" : "✕";
    if (field === "tier" && typeof value === "number")
        return RESOURCE_TIERS[value] ?? String(value);
    if (Array.isArray(value)) {
        if (!value.length) return "—";
        if (field === "locale") return value.map(v => String(v).toUpperCase()).join(", ");
        return value.map(v => String(v)).join(", ");
    }
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value))
        return dateTimeFmt(value, locale);
    if (typeof value === "string" && ENUM_FIELDS.has(field)) return label(t, value);
    return String(value);
}
const HIDDEN = ["registrations", "createdAt", "updatedAt", "announcedAt", "cancelledAt"];

function ReviewModal({ cr, onClose }: { cr: ChangeRequest; onClose: () => void }) {
    const {
        t,
        data,
        me,
        prefs,
        memberName,
        canReview,
        canDecide,
        targetOf,
        comment,
        withdraw,
        retrySync,
    } = useStore();
    const { go, toast } = useNav();
    const [step, setStep] = useState<"review" | "reject" | "approve">("review");
    const [text, setText] = useState("");
    const [askClose, setAskClose] = useState(false);
    // A typed comment is not thrown away by Esc, ✕ or a click outside.
    const close = () => (text.trim() ? setAskClose(true) : onClose());
    const target = targetOf(cr) as unknown as Obj | undefined;
    const pending = cr.status === "pending";
    const own = cr.requesterId === me?.id;
    const decide = canDecide(cr);
    const conflict = pending && hasConflict(cr, target);
    const who = data.members.find(m => m.id === cr.requesterId);
    const fields = flatten(cr.payload).filter(([k]) => !HIDDEN.includes(k));
    // Pending: compare with the live record. Decided: compare with the values at submit time.
    const showOld = cr.operation === "update" && (pending || !!cr.base);
    const oldOf = (k: string) =>
        pending ? (target ? pick(target, k) : undefined) : cr.base ? pick(cr.base, k) : undefined;
    const movedFields = conflict
        ? fields
              .filter(
                  ([k]) =>
                      JSON.stringify(cr.base ? pick(cr.base, k) : undefined) !==
                      JSON.stringify(target ? pick(target, k) : undefined),
              )
              .map(([k]) => fieldLabel(t, k))
        : [];
    const retry = () => {
        if (retrySync(cr.id)) toast(t("synced"));
        else toast(t("discordOffline"), { tone: "critical" });
    };
    const recordPath =
        cr.status === "approved" && cr.entityId
            ? cr.entityType === "event"
                ? `/events/${cr.entityId}`
                : cr.entityType === "resource"
                  ? `/resources/${cr.entityId}`
                  : `/team/${data.members.find(m => m.id === cr.entityId)?.teamKey}/${cr.entityId}`
            : null;
    return (
        <Dialog open onOpenChange={open => !open && close()}>
            <DialogContent className="admin-dialog sheet">
                <DialogTitle>{crTitle(cr, data)}</DialogTitle>
                <DialogDescription className="sheet-meta">
                    <Status value={cr.status} label={t(cr.status)} />
                    <span>
                        {kindLabel(t, cr.entityType)} · {t(cr.operation)}
                    </span>
                </DialogDescription>
                <div className="requester">
                    <Avatar src={who?.imageUrl} name={memberName(cr.requesterId)} size={28} />
                    <span>
                        <strong>{memberName(cr.requesterId)}</strong>
                        <small>{dateTimeFmt(cr.createdAt, prefs.locale)}</small>
                    </span>
                </div>
                {pending && own && canReview(cr.entityType) && (
                    <div className="banner info">{t("needsCodirector")}</div>
                )}
                {conflict && (
                    <div className="banner warn">
                        {t("conflictBanner")}{" "}
                        {movedFields.length > 0 && `(${movedFields.join(", ")})`}
                    </div>
                )}
                {cr.syncFailedAt && (
                    <div className="banner critical banner-action">
                        <span>{t("notSyncedBody")}</span>
                        {canDecide(cr) && (
                            <Btn size="sm" onClick={retry}>
                                <RefreshCw size={13} /> {t("retry")}
                            </Btn>
                        )}
                    </div>
                )}
                {cr.status === "rejected" && cr.reviewNote && (
                    <div className="banner critical">
                        {t("reviewerNote")} · {memberName(cr.reviewerId)}: {cr.reviewNote}
                    </div>
                )}
                <table className="diff">
                    {showOld && (
                        <thead>
                            <tr>
                                <th />
                                <th>{pending ? t("current") : t("before")}</th>
                                <th>{t("proposed")}</th>
                            </tr>
                        </thead>
                    )}
                    <tbody>
                        {fields.map(([k, v]) => {
                            const before = oldOf(k);
                            const base = cr.base ? pick(cr.base, k) : before;
                            const moved =
                                pending &&
                                cr.operation === "update" &&
                                JSON.stringify(base) !== JSON.stringify(before);
                            return (
                                <tr key={k}>
                                    <th>{fieldLabel(t, k)}</th>
                                    {showOld && (
                                        <td className={`old ${moved ? "moved" : ""}`}>
                                            {moved && (
                                                <AlertTriangle
                                                    size={12}
                                                    className="moved-icon"
                                                    aria-label={t("changedSince")}
                                                />
                                            )}
                                            {show(before, k, prefs.locale, t)}
                                            {moved && (
                                                <small className="moved-note">
                                                    {t("whenRequested", {
                                                        v: show(base, k, prefs.locale, t),
                                                    })}
                                                </small>
                                            )}
                                        </td>
                                    )}
                                    <td className="new changed">
                                        {k === "imageUrl" && typeof v === "string" && v ? (
                                            <img src={v} alt="" className="thumb" />
                                        ) : (
                                            show(v, k, prefs.locale, t)
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                <section className="sheet-thread">
                    <h3>
                        {t("comment")} · {cr.comments.length}
                    </h3>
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
                </section>
                <div className="dialog-actions sheet-actions">
                    {cr.status !== "pending" && cr.reviewerId && (
                        <span className="muted small grow">
                            {t("reviewedBy", { s: t(cr.status), n: memberName(cr.reviewerId) })} ·{" "}
                            {dateTimeFmt(cr.resolvedAt, prefs.locale)}
                        </span>
                    )}
                    {recordPath && <Btn onClick={() => go(recordPath)}>{t("viewLive")}</Btn>}
                    {own && pending && (
                        <Btn
                            variant="ghost"
                            onClick={() => {
                                withdraw(cr.id);
                                toast(t("backToDraft"));
                            }}
                        >
                            <Undo2 size={13} /> {t("withdraw")}
                        </Btn>
                    )}
                    {own && (cr.status === "draft" || cr.status === "rejected") && (
                        <Btn
                            variant="primary"
                            onClick={() => go(`/permission/${cr.id}/edit?from=mine`)}
                        >
                            <Pencil size={13} /> {t("edit")}
                        </Btn>
                    )}
                    {pending && decide && (
                        <>
                            <Btn variant="danger" onClick={() => setStep("reject")}>
                                <X size={13} /> {t("reject")}
                            </Btn>
                            <Btn variant="primary" onClick={() => setStep("approve")}>
                                <Check size={13} /> {t("approve")}
                            </Btn>
                        </>
                    )}
                </div>
                <RejectDialog
                    open={step === "reject"}
                    cr={cr}
                    onCancel={() => setStep("review")}
                    onDone={onClose}
                />
                <ApproveDialog
                    open={step === "approve"}
                    cr={cr}
                    movedFields={movedFields}
                    onCancel={() => setStep("review")}
                    onDone={onClose}
                />
                <Confirm
                    state={
                        askClose
                            ? {
                                  title: t("discardComment"),
                                  confirm: t("discardBtn"),
                                  danger: true,
                                  action: onClose,
                              }
                            : null
                    }
                    onClose={() => setAskClose(false)}
                    cancel={t("keepEditing")}
                />
            </DialogContent>
        </Dialog>
    );
}

function RejectDialog({
    open,
    cr,
    onCancel,
    onDone,
}: {
    open: boolean;
    cr: ChangeRequest;
    onCancel: () => void;
    onDone: () => void;
}) {
    const { t, data, review } = useStore();
    const { toast } = useNav();
    const [note, setNote] = useState("");
    const [error, setError] = useState(false);
    return (
        <Dialog open={open} onOpenChange={o => !o && onCancel()}>
            <DialogContent className="admin-dialog">
                <DialogTitle>{t("rejectTitle")}</DialogTitle>
                <DialogDescription>{crTitle(cr, data)}</DialogDescription>
                <form
                    className="decision"
                    noValidate
                    onSubmit={e => {
                        e.preventDefault();
                        if (!note.trim()) return setError(true);
                        if (review(cr.id, "reject", note.trim()) === "noop") return onCancel();
                        toast(t("rejected"), { tone: "critical" });
                        onDone();
                    }}
                >
                    <label className="field">
                        <span className="field-label">
                            {t("noteToRequester")} · {t("required")}
                        </span>
                        <textarea
                            className={`input ${error ? "invalid" : ""}`}
                            rows={3}
                            value={note}
                            required
                            aria-invalid={error}
                            aria-describedby={error ? `reject-err-${cr.id}` : undefined}
                            onChange={e => {
                                setNote(e.target.value);
                                setError(false);
                            }}
                        />
                        {error && (
                            <span className="field-error" id={`reject-err-${cr.id}`}>
                                {t("reasonRequired")}
                            </span>
                        )}
                    </label>
                    <div className="dialog-actions">
                        <Btn onClick={onCancel}>{t("cancel")}</Btn>
                        <Btn type="submit" variant="danger">
                            <X size={13} /> {t("reject")}
                        </Btn>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function ApproveDialog({
    open,
    cr,
    movedFields,
    onCancel,
    onDone,
}: {
    open: boolean;
    cr: ChangeRequest;
    movedFields: string[];
    onCancel: () => void;
    onDone: () => void;
}) {
    const { t, data, review, retrySync, targetOf } = useStore();
    const { toast } = useNav();
    const d = data.integrations.discord;
    const syncable = cr.entityType !== "resource";
    // Default to what the requester chose for the event's Discord channel.
    const asked =
        cr.entityType === "event"
            ? ((pick(cr.payload, "channels.discord") as boolean | undefined) ??
              (targetOf(cr) as SesaEvent | undefined)?.channels.discord ??
              d.syncEvents)
            : d.syncMembers;
    const [sync, setSync] = useState(d.connected && asked);
    const retry = () => {
        if (retrySync(cr.id)) toast(t("synced"));
        else
            toast(t("syncFailed"), { tone: "critical", action: { label: t("retry"), run: retry } });
    };
    return (
        <Dialog open={open} onOpenChange={o => !o && onCancel()}>
            <DialogContent className="admin-dialog">
                <DialogTitle>{t("approveTitle")}</DialogTitle>
                <DialogDescription>{crTitle(cr, data)}</DialogDescription>
                {movedFields.length > 0 && (
                    <div className="banner warn">
                        {t("conflictApprove", { f: movedFields.join(", ") })}
                    </div>
                )}
                {syncable && (
                    <Check2
                        label={`${t("syncDiscord")} · ${d.server}`}
                        checked={sync}
                        onChange={setSync}
                    />
                )}
                {syncable && !d.connected && <p className="muted small">{t("discordOffline")}</p>}
                <div className="dialog-actions">
                    <Btn onClick={onCancel}>{t("cancel")}</Btn>
                    <Btn
                        variant="primary"
                        onClick={() => {
                            const result = review(cr.id, "approve", "", { sync: syncable && sync });
                            if (result === "noop") return onCancel();
                            if (result === "conflict") {
                                toast(t("conflictToast"), { tone: "warn" });
                                onCancel();
                                return;
                            }
                            if (result === "syncFailed")
                                toast(t("syncFailed"), {
                                    tone: "critical",
                                    action: { label: t("retry"), run: retry },
                                });
                            else toast(t("liveToast"));
                            onDone();
                        }}
                    >
                        <Check size={13} /> {t("approve")}
                    </Btn>
                </div>
            </DialogContent>
        </Dialog>
    );
}

// ── Edit (requester) ────────────────────────────────────────────────────────
function initialEntity(
    cr: ChangeRequest | undefined,
    type: EntityType,
    target: Entity | undefined,
): Entity {
    if (!cr) return type === "event" ? blankEvent() : blankResource();
    if (cr.operation === "update" && target)
        return applyPayload(target as unknown as Obj, cr.payload) as unknown as Entity;
    const base = type === "event" ? blankEvent() : type === "resource" ? blankResource() : {};
    return { ...base, ...cr.payload, id: cr.id } as unknown as Entity;
}

function RequestEditor({
    cr,
    type: newType,
    onClose,
}: {
    cr?: ChangeRequest;
    type?: EntityType;
    onClose: () => void;
}) {
    const { t, data, prefs, save, updateRequest, deleteRequest, targetOf, memberName } = useStore();
    const { setDirty, toast, go } = useNav();
    const type = cr?.entityType ?? newType ?? "event";
    const target = cr ? targetOf(cr) : undefined;
    const original = useMemo(() => initialEntity(cr, type, target), [cr, type, target]);
    const [draft, setDraft] = useState<Entity>(() => structuredClone(original));
    const [errors, setErrors] = useState<Errors>({});
    const [lang, setLang] = useState<"en" | "fr">(prefs.locale);
    const [asking, setAsking] = useState<"discard" | "delete" | null>(null);
    const dirty = Object.keys(diff(original as unknown as Obj, draft as unknown as Obj)).length > 0;
    useEffect(() => setDirty(dirty), [dirty, setDirty]);
    useEffect(() => () => setDirty(false), [setDirty]);

    const title =
        (draft as SesaEvent).i18n?.en.title || (draft as Resource).title || (draft as Member).name;
    const finish = (submit: boolean) => {
        const next: Errors = !submit
            ? {}
            : type === "event"
              ? validateEvent(draft as SesaEvent)
              : type === "resource"
                ? validateResource(draft as Resource)
                : validateMember(draft as Member, data.members);
        if (
            submit &&
            cr?.operation === "update" &&
            target &&
            !Object.keys(diff(target as unknown as Obj, draft as unknown as Obj)).length
        )
            next._ = "nothing";
        setErrors(next);
        if (Object.keys(next).length) {
            const l = firstLang(next);
            if (l) setLang(l);
            return;
        }
        if (cr) updateRequest(cr.id, draft, submit);
        else {
            const result = save(type, draft, true, title, { draft: !submit });
            if (result === "denied") {
                toast(t("noAccess"), { tone: "critical" });
                return;
            }
            if (result === "direct") {
                setDirty(false);
                toast(t("applied"));
                go("/permission?tab=mine");
                return;
            }
        }
        setDirty(false);
        toast(submit ? t("requestSent") : t("draftSaved"));
        go("/permission?tab=mine");
    };
    const discard = () => (dirty ? setAsking("discard") : onClose());
    const setAs = <E,>() => setDraft as unknown as React.Dispatch<React.SetStateAction<E>>;
    return (
        <Dialog open onOpenChange={o => !o && discard()}>
            <DialogContent className="admin-dialog sheet wide">
                <DialogTitle>
                    {cr ? t("editRequest") : t("newRequest")} · {kindLabel(t, type)}
                </DialogTitle>
                <DialogDescription className="sheet-meta">
                    {cr && <Status value={cr.status} label={t(cr.status)} />}
                    <span>{title || (cr ? "—" : t("notSavedYet"))}</span>
                </DialogDescription>
                {cr?.reviewNote && (
                    <div className="banner critical">
                        {t("reviewerNote")} · {memberName(cr.reviewerId)}: {cr.reviewNote}
                    </div>
                )}
                {errors._ && <div className="banner warn">{t("nothingToSubmit")}</div>}
                <form
                    className="form sheet-form"
                    noValidate
                    onSubmit={e => {
                        e.preventDefault();
                        finish(true);
                    }}
                >
                    <div className="form-grid">
                        {type === "event" ? (
                            <EventFields
                                draft={draft as SesaEvent}
                                setDraft={setAs<SesaEvent>()}
                                errors={errors}
                                lang={lang}
                                setLang={setLang}
                            />
                        ) : type === "resource" ? (
                            <ResourceFields
                                draft={draft as Resource}
                                setDraft={setAs<Resource>()}
                                errors={errors}
                            />
                        ) : (
                            <MemberFields
                                draft={draft as Member}
                                setDraft={setAs<Member>()}
                                errors={errors}
                                lockRole
                            />
                        )}
                    </div>
                    <div className="dialog-actions sheet-actions">
                        <span className={`grow ${dirty ? "dirty" : ""}`}>
                            {dirty ? t("unsaved") : ""}
                        </span>
                        {cr?.status === "draft" && (
                            <Btn variant="ghost" onClick={() => setAsking("delete")}>
                                <Trash2 size={13} /> {t("deleteDraft")}
                            </Btn>
                        )}
                        <Btn variant="ghost" onClick={discard}>
                            {t("discardBtn")}
                        </Btn>
                        <Btn onClick={() => finish(false)} disabled={!cr && !dirty}>
                            {t("saveDraft")}
                        </Btn>
                        <Btn type="submit" variant="primary">
                            {t("submitRequest")}
                        </Btn>
                    </div>
                </form>
                <Confirm
                    state={
                        asking === "discard"
                            ? {
                                  title: t("discardTitle"),
                                  body: t("discardBody"),
                                  confirm: t("discardBtn"),
                                  danger: true,
                                  action: () => {
                                      setDirty(false);
                                      onClose();
                                  },
                              }
                            : asking === "delete" && cr
                              ? {
                                    title: t("deleteDraftTitle"),
                                    body: title || undefined,
                                    confirm: t("deleteDraft"),
                                    danger: true,
                                    action: () => {
                                        deleteRequest(cr.id);
                                        setDirty(false);
                                        toast(t("draftDeleted"));
                                        go("/permission?tab=mine");
                                    },
                                }
                              : null
                    }
                    onClose={() => setAsking(null)}
                    cancel={t("keepEditing")}
                />
            </DialogContent>
        </Dialog>
    );
}
