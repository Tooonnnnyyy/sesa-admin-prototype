"use client";
/**
 * [INPUT]: depends on StoreProvider/useStore; useHashRoute; Shell; NavContext; ui Confirm/Toast; all views.
 * [OUTPUT]: Admin (root client component rendered by app/page.tsx).
 * [POS]: router + composition root of apps/admin. Maps hash paths to views, builds the breadcrumb
 *        path, and owns the unsaved-changes guard, confirm dialog and toast for every view.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { useCallback, useMemo, useRef, useState } from "react";
import { parentOf, useHashRoute } from "@/lib/router";
import { StoreProvider, useStore } from "@/lib/store";
import { Dashboard } from "@/views/Dashboard";
import { EventForm } from "@/views/EventForm";
import { EventDetail, EventsList } from "@/views/Events";
import { Login } from "@/views/Login";
import { PermissionList, RequestDetail } from "@/views/Permission";
import { ResourceForm, ResourcesList } from "@/views/Resources";
import { Settings } from "@/views/Settings";
import { MemberForm, TeamPage, TeamSettings, TeamsOverview } from "@/views/Team";
import { type Nav, NavContext } from "./nav";
import { type Crumb, Shell } from "./Shell";
import { Btn, Confirm, type ConfirmState, Empty, Toast } from "./ui";

export function Admin() {
    return (
        <StoreProvider>
            <App />
        </StoreProvider>
    );
}

function App() {
    const store = useStore();
    const { ready, me, t, data, prefs } = store;
    const route = useHashRoute();
    const dirty = useRef(false);
    const [confirmState, setConfirm] = useState<ConfirmState>(null);
    const [toast, setToast] = useState("");
    const toastTimer = useRef<number | undefined>(undefined);

    const guarded = useCallback(
        (run: () => void) => {
            if (!dirty.current) return run();
            setConfirm({
                title: t("leaveTitle"),
                confirm: t("discard"),
                danger: true,
                action: () => {
                    dirty.current = false;
                    run();
                },
            });
        },
        [t],
    );
    const nav = useMemo<Nav>(
        () => ({
            go: path => guarded(() => route.go(path)),
            back: () => guarded(route.back),
            setDirty: d => {
                dirty.current = d;
            },
            toast: message => {
                setToast(message);
                window.clearTimeout(toastTimer.current);
                toastTimer.current = window.setTimeout(() => setToast(""), 3500);
            },
            confirm: s => setConfirm(s),
        }),
        [guarded, route.go, route.back],
    );

    if (!ready) return <output className="boot">SESA</output>;
    if (!me)
        return (
            <NavContext.Provider value={nav}>
                <Login />
            </NavContext.Provider>
        );

    const [pathname = "/", query = ""] = route.path.split("?");
    const params = new URLSearchParams(query);
    const seg = pathname.split("/").filter(Boolean);
    const L = prefs.locale;
    const crumbs: Crumb[] = [{ label: t("workspace"), path: "/" }];
    let section = "dashboard";
    let view: React.ReactNode = null;
    const notFound = (
        <div className="page">
            <Empty>
                {t("noMatch")}
                <Btn onClick={() => nav.go(parentOf(pathname))}>{t("back")}</Btn>
            </Empty>
        </div>
    );

    const [head, a, b] = seg;
    if (!head) {
        crumbs.push({ label: t("dashboard"), path: "/" });
        view = <Dashboard />;
    } else if (head === "events") {
        section = "events";
        crumbs.push({ label: t("events"), path: "/events" });
        if (!a) view = <EventsList tab={params.get("tab") ?? "upcoming"} />;
        else if (a === "new") {
            crumbs.push({ label: t("newEvent"), path: "/events/new" });
            view = (
                <div className="page">
                    <div className="page-head">
                        <h1>{t("newEvent")}</h1>
                    </div>
                    <EventForm />
                </div>
            );
        } else {
            const event = data.events.find(e => e.id === a);
            if (!event) view = notFound;
            else {
                crumbs.push({ label: event.i18n[L].title, path: `/events/${a}` });
                if (b)
                    crumbs.push({
                        label: t(
                            b === "edit"
                                ? "edit"
                                : (b as "registrations" | "schedule" | "activity"),
                        ),
                        path: `/events/${a}/${b}`,
                    });
                view = <EventDetail key={`${a}${b}`} event={event} tab={b ?? "details"} />;
            }
        }
    } else if (head === "permission") {
        section = "permission";
        crumbs.push({ label: t("eventPermission"), path: "/permission" });
        if (!a)
            view = (
                <PermissionList
                    tab={params.get("tab") ?? "event"}
                    state={params.get("state") ?? "pending"}
                />
            );
        else {
            const cr = data.changeRequests.find(c => c.id === a);
            if (!cr) view = notFound;
            else {
                crumbs.push({ label: t(cr.status), path: `/permission/${a}` });
                view = <RequestDetail key={a} cr={cr} />;
            }
        }
    } else if (head === "resources") {
        section = "resources";
        crumbs.push({ label: t("resources"), path: "/resources" });
        if (!a) view = <ResourcesList category={params.get("category") ?? "all"} />;
        else if (a === "new") {
            crumbs.push({ label: t("newResource"), path: "/resources/new" });
            view = <ResourceForm />;
        } else {
            const r = data.resources.find(x => x.id === a);
            if (!r) view = notFound;
            else {
                crumbs.push({ label: r.title, path: `/resources/${a}` });
                view = <ResourceForm key={a} resource={r} />;
            }
        }
    } else if (head === "team") {
        section = "team";
        crumbs.push({ label: t("team"), path: "/team" });
        if (!a) view = <TeamsOverview />;
        else if (a === "new") {
            crumbs.push({ label: t("newMember"), path: "/team/new" });
            view = <MemberForm teamKey={params.get("team") ?? undefined} />;
        } else if (a === "new-team") {
            crumbs.push({ label: t("newTeam"), path: "/team/new-team" });
            view = <TeamSettings />;
        } else {
            const team = data.teams.find(x => x.key === a);
            if (!team) view = notFound;
            else {
                crumbs.push({ label: team.name[L], path: `/team/${a}` });
                if (!b) view = <TeamPage team={team} tab={params.get("tab") ?? "active"} />;
                else if (b === "settings") {
                    crumbs.push({ label: t("editTeam"), path: `/team/${a}/settings` });
                    view = <TeamSettings key={a} team={team} />;
                } else {
                    const m = data.members.find(x => x.id === b);
                    if (!m) view = notFound;
                    else {
                        crumbs.push({ label: m.name, path: `/team/${a}/${b}` });
                        view = <MemberForm key={b} member={m} />;
                    }
                }
            }
        }
    } else if (head === "settings") {
        section = "settings";
        crumbs.push({ label: t("settings"), path: "/settings" });
        const tab = a ?? "general";
        if (a) crumbs.push({ label: t(tab as "permissions"), path: `/settings/${a}` });
        view = <Settings tab={tab} />;
    } else view = notFound;

    return (
        <NavContext.Provider value={nav}>
            <Shell
                crumbs={crumbs}
                section={section}
                go={nav.go}
                back={nav.back}
                canGoBack={route.canGoBack}
            >
                {store.storageError && (
                    <div className="banner critical">Browser storage unavailable</div>
                )}
                {view}
            </Shell>
            <Confirm
                state={confirmState}
                onClose={() => setConfirm(null)}
                cancel={t("keepEditing")}
            />
            <Toast message={toast} onClose={() => setToast("")} />
        </NavContext.Provider>
    );
}
