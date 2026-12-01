"use client";
/**
 * [INPUT]: depends on react context/state; seed from ./seed; model helpers from ./model;
 *          permission rules from ./permissions; translate from ./i18n.
 * [OUTPUT]: StoreProvider, useStore() → { data, prefs, me, t, now, can, actions… }.
 * [POS]: the single state owner of apps/admin. Every mutation goes through commit(), which
 *        writes one audit row (Discord delivery stamped when the bot mirror is on) and persists
 *        to localStorage. Mirrors the upstream rule "audit row in the same transaction".
 *        commit() starts from the stored copy and a `storage` listener adopts saves from other
 *        tabs, so two open tabs never overwrite each other.
 *        Change requests follow issue #437: Draft ⇄ Pending → Approved | Rejected → Draft;
 *        approve changes the record by the payload only, refuses on conflict, and keeps a failed
 *        Discord post on the request (syncFailedAt) until retrySync succeeds. Save draft keeps the
 *        reviewer's note; Submit moves it into the thread. Only the requester deletes a Draft.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { actionLabel, type T, translate } from "./i18n";
import {
    applyPayload,
    decode,
    diff,
    encode,
    hasConflict,
    PREFS_KEY,
    project,
    STORAGE_KEY,
    uid,
} from "./model";
import type { Action } from "./options";
import { canDecide, can as canDo, canReview, type Subject, writeMode } from "./permissions";
import { seed } from "./seed";
import type {
    AuditEntry,
    ChangeRequest,
    Data,
    EntityType,
    Integrations,
    Layout,
    Member,
    Prefs,
    RegistrationStatus,
    Resource,
    SesaEvent,
    Team,
} from "./types";
import { defaultLayout } from "./widgets";

export type Entity = SesaEvent | Resource | Member;
type SaveResult = "direct" | "request" | "denied";
/** Approve outcomes from issue #437: live, conflict (stays pending), or live but Discord failed. */
export type ReviewResult = "live" | "conflict" | "syncFailed" | "rejected" | "noop";

type Store = {
    ready: boolean;
    data: Data;
    prefs: Prefs;
    me: Member | null;
    t: T;
    now: number;
    storageError: boolean;
    can: (action: Action, subject?: Subject) => boolean;
    canReview: (entity: EntityType, subject?: Subject) => boolean;
    canDecide: (cr: ChangeRequest) => boolean;
    /** Whether the request belongs in my review queue (I review its kind; own ones read-only). */
    reviewable: (cr: ChangeRequest) => boolean;
    targetOf: (cr: ChangeRequest) => Entity | undefined;
    mode: (entity: EntityType, op: "create" | "update", subject?: Subject) => SaveResult;
    memberName: (id: string | null) => string;
    signIn: (id: string) => void;
    signOut: () => void;
    setLocale: (l: Prefs["locale"]) => void;
    setTheme: (t: Prefs["theme"]) => void;
    save: (
        type: EntityType,
        entity: Entity,
        isNew: boolean,
        label: string,
        opts?: { locationOnly?: boolean; draft?: boolean },
    ) => SaveResult;
    /** Member side: save a draft/rejected request again, as Draft or submitted as Pending. */
    updateRequest: (crId: string, entity: Entity, submit: boolean) => void;
    review: (
        crId: string,
        decision: "approve" | "reject",
        note: string,
        opts?: { sync?: boolean },
    ) => ReviewResult;
    retrySync: (crId: string) => boolean;
    comment: (crId: string, text: string) => void;
    withdraw: (crId: string) => void;
    /** Requester only, Draft only: drops the request. */
    deleteRequest: (crId: string) => void;
    setGoLive: (eventId: string, at: string | null) => void;
    setCancelled: (eventId: string, cancelled: boolean) => void;
    setRegistration: (eventId: string, regId: string, status: RegistrationStatus) => void;
    setRetired: (memberId: string, retired: boolean) => void;
    remove: (type: "event" | "resource", id: string) => void;
    saveTeam: (team: Team, isNew: boolean) => void;
    deleteTeam: (key: string) => void;
    grant: (memberId: string, action: Action) => void;
    revoke: (memberId: string, action: Action) => void;
    setIntegrations: (next: Integrations) => void;
    setLayout: (layout: Layout) => void;
    resetLayout: () => void;
    resetData: () => void;
    markGithubSynced: () => void;
};

const Ctx = createContext<Store | null>(null);
export function useStore(): Store {
    const value = useContext(Ctx);
    if (!value) throw new Error("useStore outside StoreProvider");
    return value;
}

const clone = <V,>(v: V): V => structuredClone(v);
const iso = () => new Date().toISOString();

export function StoreProvider({ children }: { children: React.ReactNode }) {
    const [ready, setReady] = useState(false);
    const [data, setData] = useState<Data>(() => seed());
    const [prefs, setPrefs] = useState<Prefs>({ locale: "en", theme: "dark", userId: null });
    const [now, setNow] = useState(() => Date.now());
    const [storageError, setStorageError] = useState(false);
    const dataRef = useRef(data);
    dataRef.current = data;

    useEffect(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) setData(decode(raw));
            const p = localStorage.getItem(PREFS_KEY);
            if (p) setPrefs(current => ({ ...current, ...JSON.parse(p) }));
        } catch {
            setStorageError(true);
        }
        setReady(true);
        // Another tab saved: adopt its data so this tab never writes over it.
        const onStorage = (e: StorageEvent) => {
            if (e.key !== STORAGE_KEY || !e.newValue) return;
            try {
                const d = decode(e.newValue);
                dataRef.current = d;
                setData(d);
            } catch {
                /* keep this tab's copy when the other tab wrote something unreadable */
            }
        };
        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, []);

    useEffect(() => {
        document.documentElement.dataset.theme = prefs.theme;
        document.documentElement.lang = prefs.locale;
        if (!ready) return; // never overwrite saved prefs before they are loaded
        try {
            localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
        } catch {
            setStorageError(true);
        }
    }, [prefs, ready]);

    const me = data.members.find(m => m.id === prefs.userId && !m.retiredAt) ?? null;
    const meRef = useRef(me);
    meRef.current = me;

    const commit = useCallback(
        (
            mutate: (
                d: Data,
            ) =>
                | Omit<AuditEntry, "id" | "createdAt" | "discordDeliveredAt" | "actorId">[]
                | undefined,
            system = false,
        ) => {
            // Start from the stored copy: it may hold a newer save from another tab.
            let current = dataRef.current;
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (raw) current = decode(raw);
            } catch {
                /* storage unavailable or unreadable: fall back to memory */
            }
            const next = clone(current);
            const rows = mutate(next) ?? [];
            const mirror =
                next.integrations.discord.connected && next.integrations.discord.mirrorAudit;
            for (const row of rows)
                next.audit.unshift({
                    id: uid(),
                    createdAt: iso(),
                    actorId: system ? null : (meRef.current?.id ?? null),
                    discordDeliveredAt: mirror ? iso() : null,
                    ...row,
                });
            next.audit = next.audit.slice(0, 500);
            dataRef.current = next;
            setData(next);
            try {
                localStorage.setItem(STORAGE_KEY, encode(next));
                setStorageError(false);
            } catch {
                setStorageError(true);
            }
        },
        [],
    );

    // Announcement scheduler: the go-live moment publishes to website + Discord.
    useEffect(() => {
        const tick = () => {
            const at = Date.now();
            setNow(at);
            const due = dataRef.current.events.filter(
                e => e.goLiveAt && !e.announcedAt && !e.cancelledAt && Date.parse(e.goLiveAt) <= at,
            );
            if (due.length)
                commit(d => {
                    const ids = new Set(due.map(e => e.id));
                    for (const e of d.events)
                        if (ids.has(e.id)) e.announcedAt = new Date(at).toISOString();
                    return due.map(e => ({
                        action: "event.announce",
                        entityType: "event",
                        entityId: e.id,
                        label: e.i18n.en.title,
                    }));
                }, true);
        };
        const timer = window.setInterval(tick, 5000);
        return () => window.clearInterval(timer);
    }, [commit]);

    const t = useMemo(() => translate(prefs.locale), [prefs.locale]);
    const grants = data.grants;
    const listOf = (d: Data, type: EntityType) =>
        (type === "event" ? d.events : type === "resource" ? d.resources : d.members) as Entity[];
    const subjectOf = (d: Data, cr: ChangeRequest): Subject | undefined =>
        cr.entityType === "member"
            ? {
                  kind: "member",
                  id: cr.entityId ?? "",
                  teamKey:
                      d.members.find(m => m.id === cr.entityId)?.teamKey ??
                      String(cr.payload.teamKey ?? ""),
              }
            : undefined;
    const crLabel = (cr: ChangeRequest, target?: Entity) =>
        String(
            (target as SesaEvent | undefined)?.i18n?.en.title ??
                (target as Resource | undefined)?.title ??
                (target as Member | undefined)?.name ??
                (cr.payload.i18n as { en?: { title?: string } })?.en?.title ??
                cr.payload.title ??
                cr.payload.name ??
                cr.entityId ??
                "",
        );
    /** Payload + base for a request from the edited entity against the live record. */
    const requestBody = (d: Data, type: EntityType, entity: Entity, isNew: boolean) => {
        const before = isNew ? undefined : listOf(d, type).find(r => r.id === entity.id);
        if (!before) {
            const { id: _id, ...rest } = entity as Entity & { id: string };
            return { payload: rest as Record<string, unknown>, base: null };
        }
        const payload = diff(
            before as unknown as Record<string, unknown>,
            entity as unknown as Record<string, unknown>,
        );
        return {
            payload,
            base: project(before as unknown as Record<string, unknown>, payload),
        };
    };
    /** Discord sync for an approved member/event: delivered only while the bot is connected. */
    const syncRow = (d: Data, cr: ChangeRequest) => ({
        action: "discord.sync",
        entityType: cr.entityType as string,
        entityId: cr.entityId,
        label: crLabel(
            cr,
            listOf(d, cr.entityType).find(r => r.id === cr.entityId),
        ),
    });

    const store: Store = {
        ready,
        data,
        prefs,
        me,
        t,
        now,
        storageError,
        can: (action, subject) => canDo(me, action, grants, subject),
        canReview: (entity, subject) => canReview(me, entity, grants, subject),
        canDecide: cr => canDecide(me, cr, grants, subjectOf(data, cr)),
        reviewable: cr => canReview(me, cr.entityType, grants, subjectOf(data, cr)),
        targetOf: cr =>
            cr.entityId ? listOf(data, cr.entityType).find(r => r.id === cr.entityId) : undefined,
        mode: (entity, op, subject) => writeMode(me, entity, op, grants, subject),
        memberName: id => (id ? (data.members.find(m => m.id === id)?.name ?? id) : t("system")),
        signIn: id => {
            commit(d => {
                const login = d.logins[id];
                d.logins[id] = { previous: login?.current ?? null, current: iso() };
                if (!d.layouts[id]) {
                    const m = d.members.find(x => x.id === id);
                    d.layouts[id] = defaultLayout(m?.teamKey ?? "");
                }
                return [
                    {
                        action: "session.signIn",
                        entityType: "member",
                        entityId: id,
                        label: d.members.find(m => m.id === id)?.name ?? id,
                    },
                ];
            });
            setPrefs(p => ({ ...p, userId: id }));
        },
        signOut: () => setPrefs(p => ({ ...p, userId: null })),
        setLocale: locale => setPrefs(p => ({ ...p, locale })),
        setTheme: theme => setPrefs(p => ({ ...p, theme })),
        save: (type, entity, isNew, label, opts) => {
            const subject =
                type === "member"
                    ? {
                          kind: "member" as const,
                          id: entity.id,
                          teamKey: (entity as Member).teamKey,
                      }
                    : undefined;
            const op = isNew ? "create" : "update";
            const locationOnly =
                type === "event" &&
                !isNew &&
                !!opts?.locationOnly &&
                canDo(me, "event.updateLocation", grants);
            const result = locationOnly ? "direct" : writeMode(me, type, op, grants, subject);
            if (result === "denied") return result;
            if (result === "direct")
                commit(d => {
                    const rows = listOf(d, type);
                    const stamped = {
                        ...entity,
                        ...(type !== "member" ? { updatedAt: iso() } : {}),
                    } as Entity;
                    if (isNew) rows.unshift(stamped);
                    else
                        rows.splice(
                            rows.findIndex(r => r.id === entity.id),
                            1,
                            stamped,
                        );
                    return [
                        {
                            action: locationOnly ? "event.updateLocation" : `${type}.${op}`,
                            entityType: type,
                            entityId: entity.id,
                            label,
                        },
                    ];
                });
            else
                commit(d => {
                    const cr: ChangeRequest = {
                        id: uid(),
                        entityType: type,
                        operation: op,
                        entityId: isNew ? null : entity.id,
                        ...requestBody(d, type, entity, isNew),
                        status: opts?.draft ? "draft" : "pending",
                        requesterId: me?.id ?? "",
                        reviewerId: null,
                        reviewNote: null,
                        resolvedAt: null,
                        syncFailedAt: null,
                        createdAt: iso(),
                        comments: [],
                    };
                    d.changeRequests.unshift(cr);
                    return [
                        {
                            action: opts?.draft ? "changeRequest.draft" : "changeRequest.create",
                            entityType: "changeRequest",
                            entityId: cr.id,
                            label,
                        },
                    ];
                });
            return result;
        },
        updateRequest: (crId, entity, submit) =>
            commit(d => {
                const cr = d.changeRequests.find(c => c.id === crId);
                if (!cr || cr.requesterId !== meRef.current?.id) return;
                if (cr.status !== "draft" && cr.status !== "rejected") return;
                Object.assign(cr, requestBody(d, cr.entityType, entity, cr.operation === "create"));
                // Save draft keeps the reviewer's note on screen. Submit moves it into the
                // thread, so the history survives the resubmit.
                if (submit) {
                    if (cr.reviewNote)
                        cr.comments.push({
                            id: uid(),
                            authorId: cr.reviewerId ?? "",
                            at: cr.resolvedAt ?? iso(),
                            text: cr.reviewNote,
                        });
                    cr.reviewerId = null;
                    cr.reviewNote = null;
                    cr.resolvedAt = null;
                    cr.createdAt = iso();
                }
                cr.status = submit ? "pending" : "draft";
                return [
                    {
                        action: submit ? "changeRequest.submit" : "changeRequest.draft",
                        entityType: "changeRequest",
                        entityId: cr.id,
                        label: crLabel(cr),
                    },
                ];
            }),
        review: (crId, decision, note, opts) => {
            let result: ReviewResult = "noop";
            commit(d => {
                const cr = d.changeRequests.find(c => c.id === crId);
                if (!cr || cr.status !== "pending") return;
                if (decision === "reject" && !note.trim()) return;
                if (!canDecide(meRef.current, cr, d.grants, subjectOf(d, cr))) return;
                const rows = listOf(d, cr.entityType);
                const i = cr.entityId ? rows.findIndex(r => r.id === cr.entityId) : -1;
                const target = rows[i];
                if (
                    decision === "approve" &&
                    hasConflict(cr, target as unknown as Record<string, unknown> | undefined)
                ) {
                    result = "conflict";
                    return [
                        {
                            action: "changeRequest.conflict",
                            entityType: "changeRequest",
                            entityId: cr.id,
                            label: crLabel(cr, target),
                        },
                    ];
                }
                cr.status = decision === "approve" ? "approved" : "rejected";
                cr.reviewerId = meRef.current?.id ?? null;
                cr.reviewNote = note.trim() || null;
                cr.resolvedAt = iso();
                if (decision === "reject") {
                    result = "rejected";
                    return [
                        {
                            action: "changeRequest.reject",
                            entityType: "changeRequest",
                            entityId: cr.id,
                            label: crLabel(cr, target),
                        },
                    ];
                }
                const sync = !!opts?.sync && cr.entityType !== "resource";
                // The record changes by the payload only. Sync to Discord decides whether
                // the bot posts now; it never rewrites the requester's channel choice.
                const stamp = cr.entityType === "member" ? {} : { updatedAt: iso() };
                if (cr.operation === "create") {
                    const id = uid();
                    rows.unshift({
                        ...(cr.payload as object),
                        id,
                        createdAt: iso(),
                        ...stamp,
                    } as Entity);
                    cr.entityId = id;
                } else if (target)
                    rows[i] = {
                        ...applyPayload(target as unknown as Record<string, unknown>, cr.payload),
                        ...stamp,
                    } as unknown as Entity;
                const applied = rows.find(r => r.id === cr.entityId);
                const out: {
                    action: string;
                    entityType: string;
                    entityId: string | null;
                    label: string;
                }[] = [
                    {
                        action: "changeRequest.approve",
                        entityType: "changeRequest",
                        entityId: cr.id,
                        label: crLabel(cr, applied),
                    },
                ];
                if (!sync) result = "live";
                else if (d.integrations.discord.connected) {
                    result = "live";
                    out.push(syncRow(d, cr));
                } else {
                    // Live on the site, not posted: keep the failure so Retry survives the toast.
                    result = "syncFailed";
                    cr.syncFailedAt = iso();
                    out.push({ ...syncRow(d, cr), action: "discord.syncFailed" });
                }
                return out;
            });
            return result;
        },
        retrySync: crId => {
            const d = dataRef.current;
            const cr = d.changeRequests.find(c => c.id === crId);
            if (!cr || cr.status !== "approved" || !d.integrations.discord.connected) return false;
            commit(next => {
                const live = next.changeRequests.find(c => c.id === crId);
                if (live) live.syncFailedAt = null;
                return [syncRow(next, cr)];
            });
            return true;
        },
        comment: (crId, text) =>
            commit(d => {
                const cr = d.changeRequests.find(c => c.id === crId);
                if (!cr || !text.trim()) return;
                cr.comments.push({
                    id: uid(),
                    authorId: meRef.current?.id ?? "",
                    at: iso(),
                    text: text.trim(),
                });
                return [
                    {
                        action: "changeRequest.comment",
                        entityType: "changeRequest",
                        entityId: cr.id,
                        label: text.trim().slice(0, 60),
                    },
                ];
            }),
        withdraw: crId =>
            commit(d => {
                const cr = d.changeRequests.find(c => c.id === crId);
                if (!cr || cr.status !== "pending" || cr.requesterId !== meRef.current?.id) return;
                cr.status = "draft";
                return [
                    {
                        action: "changeRequest.withdraw",
                        entityType: "changeRequest",
                        entityId: cr.id,
                        label: crLabel(
                            cr,
                            listOf(d, cr.entityType).find(r => r.id === cr.entityId),
                        ),
                    },
                ];
            }),
        deleteRequest: crId =>
            commit(d => {
                const i = d.changeRequests.findIndex(c => c.id === crId);
                const cr = d.changeRequests[i];
                if (!cr || cr.status !== "draft" || cr.requesterId !== meRef.current?.id) return;
                d.changeRequests.splice(i, 1);
                return [
                    {
                        action: "changeRequest.delete",
                        entityType: "changeRequest",
                        entityId: cr.id,
                        label: crLabel(
                            cr,
                            listOf(d, cr.entityType).find(r => r.id === cr.entityId),
                        ),
                    },
                ];
            }),
        setGoLive: (eventId, at) =>
            commit(d => {
                const e = d.events.find(x => x.id === eventId);
                if (!e) return;
                e.goLiveAt = at;
                if (!at) e.announcedAt = null;
                return [
                    {
                        action: at ? "event.schedule" : "event.unschedule",
                        entityType: "event",
                        entityId: e.id,
                        label: e.i18n.en.title,
                    },
                ];
            }),
        setCancelled: (eventId, cancelled) =>
            commit(d => {
                const e = d.events.find(x => x.id === eventId);
                if (!e) return;
                e.cancelledAt = cancelled ? iso() : null;
                return [
                    {
                        action: cancelled ? "event.cancel" : "event.restore",
                        entityType: "event",
                        entityId: e.id,
                        label: e.i18n.en.title,
                    },
                ];
            }),
        setRegistration: (eventId, regId, status) =>
            commit(d => {
                const e = d.events.find(x => x.id === eventId);
                const r = e?.registrations.find(x => x.id === regId);
                if (!e || !r) return;
                r.status = status;
                r.cancelledAt = status === "cancelled" ? iso() : null;
                r.checkedInAt = status === "checkedIn" ? iso() : null;
                return [
                    {
                        action: `registration.${status}`,
                        entityType: "event",
                        entityId: e.id,
                        label: `${r.name} · ${e.i18n.en.title}`,
                    },
                ];
            }),
        setRetired: (memberId, retired) =>
            commit(d => {
                const m = d.members.find(x => x.id === memberId);
                if (!m) return;
                m.retiredAt = retired ? iso() : null;
                return [
                    {
                        action: retired ? "member.retire" : "member.restore",
                        entityType: "member",
                        entityId: m.id,
                        label: m.name,
                    },
                ];
            }),
        remove: (type, id) =>
            commit(d => {
                const rows = (type === "event" ? d.events : d.resources) as Entity[];
                const i = rows.findIndex(r => r.id === id);
                const item = rows[i];
                if (!item) return;
                rows.splice(i, 1);
                return [
                    {
                        action: `${type}.delete`,
                        entityType: type,
                        entityId: id,
                        label: (item as SesaEvent).i18n?.en.title ?? (item as Resource).title,
                    },
                ];
            }),
        saveTeam: (team, isNew) =>
            commit(d => {
                if (isNew) d.teams.push(team);
                else
                    d.teams.splice(
                        d.teams.findIndex(x => x.key === team.key),
                        1,
                        team,
                    );
                return [
                    {
                        action: isNew ? "team.create" : "team.update",
                        entityType: "team",
                        entityId: team.key,
                        label: team.name.en,
                    },
                ];
            }),
        deleteTeam: key =>
            commit(d => {
                const team = d.teams.find(x => x.key === key);
                if (!team || team.builtIn || d.members.some(m => m.teamKey === key && !m.retiredAt))
                    return;
                d.teams = d.teams.filter(x => x.key !== key);
                return [
                    {
                        action: "team.delete",
                        entityType: "team",
                        entityId: key,
                        label: team.name.en,
                    },
                ];
            }),
        grant: (memberId, action) =>
            commit(d => {
                if (d.grants.some(g => g.memberId === memberId && g.action === action)) return;
                d.grants.push({
                    memberId,
                    action,
                    grantedById: meRef.current?.id ?? null,
                    grantedAt: iso(),
                });
                return [
                    {
                        action: "permission.grant",
                        entityType: "memberPermission",
                        entityId: memberId,
                        label: `${actionLabel(action, "en")} → ${d.members.find(m => m.id === memberId)?.name}`,
                    },
                ];
            }),
        revoke: (memberId, action) =>
            commit(d => {
                d.grants = d.grants.filter(g => !(g.memberId === memberId && g.action === action));
                return [
                    {
                        action: "permission.revoke",
                        entityType: "memberPermission",
                        entityId: memberId,
                        label: `${actionLabel(action, "en")} → ${d.members.find(m => m.id === memberId)?.name}`,
                    },
                ];
            }),
        setIntegrations: next =>
            commit(d => {
                d.integrations = next;
                return [
                    {
                        action: "integration.update",
                        entityType: "integration",
                        entityId: null,
                        label: "Discord",
                    },
                ];
            }),
        setLayout: layout =>
            commit(d => {
                if (meRef.current) d.layouts[meRef.current.id] = layout;
            }),
        resetLayout: () =>
            commit(d => {
                if (meRef.current)
                    d.layouts[meRef.current.id] = defaultLayout(meRef.current.teamKey);
            }),
        resetData: () => {
            const fresh = seed();
            if (meRef.current)
                fresh.logins[meRef.current.id] = {
                    previous: fresh.logins[meRef.current.id]?.previous ?? null,
                    current: iso(),
                };
            commit(d => {
                Object.assign(d, fresh);
            });
        },
        markGithubSynced: () =>
            commit(d => {
                d.integrations.github.syncedAt = iso();
            }),
    };

    return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
