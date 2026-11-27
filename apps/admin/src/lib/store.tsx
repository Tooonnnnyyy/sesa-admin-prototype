"use client";
/**
 * [INPUT]: depends on react context/state; seed from ./seed; model helpers from ./model;
 *          permission rules from ./permissions; translate from ./i18n.
 * [OUTPUT]: StoreProvider, useStore() → { data, prefs, me, t, now, can, actions… }.
 * [POS]: the single state owner of apps/admin. Every mutation goes through commit(), which
 *        writes one audit row (Discord delivery stamped when the bot mirror is on) and persists
 *        to localStorage. Mirrors the upstream rule "audit row in the same transaction".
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
import { type T, translate } from "./i18n";
import { applyPayload, decode, diff, encode, PREFS_KEY, STORAGE_KEY, uid } from "./model";
import type { Action } from "./options";
import { can as canDo, canReview, type Subject, writeMode } from "./permissions";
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

type Entity = SesaEvent | Resource | Member;
type SaveResult = "direct" | "request" | "denied";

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
        opts?: { locationOnly?: boolean },
    ) => SaveResult;
    review: (crId: string, decision: "approve" | "reject", note: string) => void;
    comment: (crId: string, text: string) => void;
    withdraw: (crId: string) => void;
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
            const next = clone(dataRef.current);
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
            const list = (d: Data) =>
                (type === "event"
                    ? d.events
                    : type === "resource"
                      ? d.resources
                      : d.members) as Entity[];
            if (result === "direct")
                commit(d => {
                    const rows = list(d);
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
                    const before = list(d).find(r => r.id === entity.id);
                    const payload =
                        isNew || !before
                            ? (({ id: _id, ...rest }) => rest)(entity as Entity & { id: string })
                            : diff(
                                  before as unknown as Record<string, unknown>,
                                  entity as unknown as Record<string, unknown>,
                              );
                    const cr: ChangeRequest = {
                        id: uid(),
                        entityType: type,
                        operation: op,
                        entityId: isNew ? null : entity.id,
                        payload: payload as Record<string, unknown>,
                        status: "pending",
                        requesterId: me?.id ?? "",
                        reviewerId: null,
                        reviewNote: null,
                        resolvedAt: null,
                        createdAt: iso(),
                        comments: [],
                    };
                    d.changeRequests.unshift(cr);
                    return [
                        {
                            action: "changeRequest.create",
                            entityType: "changeRequest",
                            entityId: cr.id,
                            label,
                        },
                    ];
                });
            return result;
        },
        review: (crId, decision, note) =>
            commit(d => {
                const cr = d.changeRequests.find(c => c.id === crId);
                if (!cr || cr.status !== "pending") return;
                cr.status = decision === "approve" ? "approved" : "rejected";
                cr.reviewerId = meRef.current?.id ?? null;
                cr.reviewNote = note || null;
                cr.resolvedAt = iso();
                const rows = (
                    cr.entityType === "event"
                        ? d.events
                        : cr.entityType === "resource"
                          ? d.resources
                          : d.members
                ) as Entity[];
                let label = String(
                    (cr.payload.i18n as { en?: { title?: string } })?.en?.title ??
                        cr.payload.title ??
                        cr.payload.name ??
                        cr.entityId ??
                        "",
                );
                if (decision === "approve") {
                    if (cr.operation === "create") {
                        const id = uid();
                        rows.unshift({ ...(cr.payload as object), id } as Entity);
                        cr.entityId = id;
                    } else {
                        const i = rows.findIndex(r => r.id === cr.entityId);
                        const target = rows[i];
                        if (target) {
                            rows[i] = applyPayload(
                                target as unknown as Record<string, unknown>,
                                cr.payload,
                            ) as unknown as Entity;
                            label =
                                (target as SesaEvent).i18n?.en.title ??
                                (target as Resource).title ??
                                (target as Member).name;
                        }
                    }
                }
                return [
                    {
                        action: `changeRequest.${decision}`,
                        entityType: "changeRequest",
                        entityId: cr.id,
                        label,
                    },
                ];
            }),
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
                if (!cr || cr.status !== "pending") return;
                cr.status = "withdrawn";
                cr.resolvedAt = iso();
                return [
                    {
                        action: "changeRequest.withdraw",
                        entityType: "changeRequest",
                        entityId: cr.id,
                        label: cr.entityId ?? "",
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
                        label: `${action} → ${d.members.find(m => m.id === memberId)?.name}`,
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
                        label: `${action} → ${d.members.find(m => m.id === memberId)?.name}`,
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
