"use client";
/**
 * [INPUT]: depends on useStore from @/lib/store; Avatar/Btn from ./ui; CommandPalette; lucide icons.
 * [OUTPUT]: Shell (sidebar level-1 nav + top bar with Back, breadcrumb path, ⌘K, EN/FR, theme, account).
 * [POS]: the frame around every signed-in page. Owns no data; App passes crumbs and navigation.
 *        Level 1 = sidebar, level 2 = page tabs, level 3 = record tabs (see docs/admin-prototype/FLOWS.md).
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import {
    ArrowLeft,
    BookOpen,
    CalendarDays,
    ChevronRight,
    ExternalLink,
    LayoutDashboard,
    LogOut,
    Menu,
    Moon,
    Search,
    Settings,
    ShieldCheck,
    Sun,
    Users,
    X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { CommandPalette } from "./CommandPalette";
import { Avatar } from "./ui";

export type Crumb = { label: string; path: string };

export function Shell({
    crumbs,
    section,
    go,
    back,
    canGoBack,
    children,
}: {
    crumbs: Crumb[];
    section: string;
    go: (path: string) => void;
    back: () => void;
    canGoBack: boolean;
    children: React.ReactNode;
}) {
    const { t, me, prefs, setLocale, setTheme, signOut, data, canReview } = useStore();
    const [open, setOpen] = useState(false);
    const [palette, setPalette] = useState(false);
    const [menu, setMenu] = useState(false);
    const pending = data.changeRequests.filter(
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
    ).length;

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setPalette(p => !p);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    const nav = [
        { key: "dashboard", path: "/", icon: LayoutDashboard, label: t("dashboard") },
        { key: "events", path: "/events", icon: CalendarDays, label: t("events") },
        {
            key: "permission",
            path: "/permission",
            icon: ShieldCheck,
            label: t("eventPermission"),
            badge: pending,
        },
        { key: "resources", path: "/resources", icon: BookOpen, label: t("resources") },
        { key: "team", path: "/team", icon: Users, label: t("team") },
    ];
    const navTo = (path: string) => {
        setOpen(false);
        go(path);
    };

    return (
        <div className="app">
            <a className="skip" href="#main">
                Skip to content
            </a>
            <aside className={`sidebar ${open ? "open" : ""}`}>
                <div className="brand">
                    <img src="/sesa-logo.svg" width="26" height="26" alt="" />
                    <strong>SESA</strong>
                    <span>Admin</span>
                    <button
                        type="button"
                        className="icon-btn only-mobile"
                        aria-label={t("close")}
                        onClick={() => setOpen(false)}
                    >
                        <X size={16} />
                    </button>
                </div>
                <nav aria-label="Primary">
                    {nav.map(({ key, path, icon: Icon, label, badge }) => (
                        <button
                            key={key}
                            type="button"
                            aria-current={section === key ? "page" : undefined}
                            onClick={() => navTo(path)}
                        >
                            <Icon size={15} aria-hidden="true" />
                            <span>{label}</span>
                            {!!badge && <span className="nav-badge">{badge}</span>}
                        </button>
                    ))}
                    <hr />
                    <button
                        type="button"
                        aria-current={section === "settings" ? "page" : undefined}
                        onClick={() => navTo("/settings")}
                    >
                        <Settings size={15} aria-hidden="true" />
                        <span>{t("settings")}</span>
                    </button>
                    <a href="https://www.sesa-aegl.ca/en" target="_blank" rel="noreferrer">
                        <ExternalLink size={15} aria-hidden="true" />
                        <span>sesa-aegl.ca</span>
                    </a>
                </nav>
                {me && (
                    <div className="account">
                        <button
                            type="button"
                            className="account-btn"
                            aria-expanded={menu}
                            onClick={() => setMenu(m => !m)}
                        >
                            <Avatar src={me.imageUrl} name={me.name} size={26} />
                            <span>
                                <strong>{me.name}</strong>
                                <small>{me.title}</small>
                            </span>
                        </button>
                        {menu && (
                            <div className="account-menu" role="menu">
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                        setMenu(false);
                                        signOut();
                                    }}
                                >
                                    <LogOut size={14} /> {t("signOut")}
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </aside>
            {open && (
                <button
                    type="button"
                    className="scrim"
                    aria-label={t("close")}
                    onClick={() => setOpen(false)}
                />
            )}
            <div className="main">
                <header className="topbar">
                    <button
                        type="button"
                        className="icon-btn only-mobile"
                        aria-label="Menu"
                        onClick={() => setOpen(true)}
                    >
                        <Menu size={17} />
                    </button>
                    <button
                        type="button"
                        className="icon-btn"
                        aria-label={t("back")}
                        title={t("back")}
                        disabled={!canGoBack}
                        onClick={back}
                    >
                        <ArrowLeft size={16} />
                    </button>
                    <nav aria-label="Breadcrumb" className="crumbs">
                        <ol>
                            {crumbs.map((c, i) => (
                                <li key={`${i}-${c.path}`}>
                                    {i > 0 && <ChevronRight size={12} aria-hidden="true" />}
                                    {i === crumbs.length - 1 ? (
                                        <span aria-current="page">{c.label}</span>
                                    ) : (
                                        <button type="button" onClick={() => go(c.path)}>
                                            {c.label}
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ol>
                    </nav>
                    <button type="button" className="search-btn" onClick={() => setPalette(true)}>
                        <Search size={14} />
                        <span>{t("jump")}</span>
                        <kbd>⌘K</kbd>
                    </button>
                    <button
                        type="button"
                        className="pill-btn"
                        aria-label={`${t("language")}: ${prefs.locale === "en" ? "English" : "Français"}`}
                        title={t("language")}
                        onClick={() => setLocale(prefs.locale === "en" ? "fr" : "en")}
                    >
                        <span className={prefs.locale === "en" ? "on" : ""}>EN</span>
                        <span className={prefs.locale === "fr" ? "on" : ""}>FR</span>
                    </button>
                    <button
                        type="button"
                        className="icon-btn"
                        aria-label={`${t("theme")}: ${prefs.theme === "dark" ? t("dark") : t("light")}`}
                        title={t("theme")}
                        onClick={() => setTheme(prefs.theme === "dark" ? "light" : "dark")}
                    >
                        {prefs.theme === "dark" ? <Moon size={15} /> : <Sun size={15} />}
                    </button>
                </header>
                <main id="main">{children}</main>
            </div>
            <CommandPalette open={palette} onClose={() => setPalette(false)} go={navTo} />
        </div>
    );
}
