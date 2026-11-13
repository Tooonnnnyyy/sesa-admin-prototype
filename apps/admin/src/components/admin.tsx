"use client";

import { Button } from "@repo/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@repo/ui/components/dialog";
import { Input } from "@repo/ui/components/input";
import { Textarea } from "@repo/ui/components/textarea";
import {
    ArrowDownUp,
    ArrowLeft,
    ArrowRight,
    BookOpen,
    CalendarDays,
    Check,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    LayoutDashboard,
    Menu,
    Moon,
    Plus,
    Search,
    Sun,
    Users,
    X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
    blankRecord,
    type DemoRecord,
    decodeStore,
    encodeStore,
    eventStatus,
    filterRecords,
    fixtures,
    type Kind,
    LABELS,
    recordTitle,
    SINGULAR,
    STORAGE_KEY,
    safeUrl,
    TEAM_KEYS,
    validate,
} from "@/lib/model";

type View = "overview" | Kind;
type Draft = { record: DemoRecord; original: string; isNew: boolean };
const NAV = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "events", label: "Events", icon: CalendarDays },
    { key: "resources", label: "Resources", icon: BookOpen },
    { key: "members", label: "Team members", icon: Users },
] as const;
const PAGE_SIZE = 6;
const DATE = new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric", year: "numeric" });

function Action({
    children,
    secondary = false,
    className = "",
    ...props
}: React.ComponentProps<typeof Button> & { secondary?: boolean }) {
    return (
        <Button
            variant="unstyled"
            className={`admin-button ${secondary ? "secondary" : "primary"} ${className}`}
            {...props}
        >
            {children}
        </Button>
    );
}

export function Admin() {
    const [ready, setReady] = useState(false);
    const [records, setRecords] = useState<DemoRecord[]>([]);
    const [view, setView] = useState<View>("overview");
    const [draft, setDraft] = useState<Draft | null>(null);
    const [locale, setLocale] = useState<"En" | "Fr">("En");
    const [theme, setTheme] = useState("dark");
    const [mobileNav, setMobileNav] = useState(false);
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("all");
    const [sort, setSort] = useState("default");
    const [page, setPage] = useState(1);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [notice, setNotice] = useState("");
    const [storageError, setStorageError] = useState("");
    const [saveError, setSaveError] = useState("");
    const [preview, setPreview] = useState<DemoRecord | null>(null);
    const [confirm, setConfirm] = useState<{
        title: string;
        description: string;
        label: string;
        action: () => void;
    } | null>(null);
    const [saving, setSaving] = useState(false);
    const heading = useRef<HTMLHeadingElement>(null);
    const errorSummary = useRef<HTMLDivElement>(null);
    const dirty = !!draft && JSON.stringify(draft.record) !== draft.original;

    useEffect(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            setRecords(raw ? decodeStore(raw).records : fixtures());
            const preferred = localStorage.getItem("sesa-admin-theme");
            const nextTheme = preferred === "light" ? "light" : "dark";
            setTheme(nextTheme);
            document.documentElement.dataset.theme = nextTheme;
        } catch (error) {
            setRecords(fixtures());
            setStorageError(
                error instanceof Error
                    ? error.message
                    : "Browser storage is unavailable. Saving is blocked; existing data is preserved.",
            );
        }
        setReady(true);
    }, []);

    useEffect(() => {
        if (!dirty) return;
        const onUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = "";
        };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const focusHeading = () => requestAnimationFrame(() => heading.current?.focus());
    const withDiscard = (action: () => void) => {
        if (dirty)
            setConfirm({
                title: "Leave without saving?",
                description:
                    "Your unsaved edits will be lost. Saved demo records will stay in this browser.",
                label: "Discard edits",
                action,
            });
        else action();
    };
    const navigate = (next: View) =>
        withDiscard(() => {
            setView(next);
            setDraft(null);
            setErrors({});
            setSaveError("");
            setMobileNav(false);
            setQuery("");
            setFilter(next === "members" ? "active" : "all");
            setPage(1);
            setSort("default");
            focusHeading();
            window.scrollTo({ top: 0 });
        });
    const edit = (record: DemoRecord, isNew = false) =>
        withDiscard(() => {
            const copy = structuredClone(record);
            setView(record.kind);
            setDraft({ record: copy, original: JSON.stringify(copy), isNew });
            setLocale("En");
            setErrors({});
            setSaveError("");
            setMobileNav(false);
            focusHeading();
            window.scrollTo({ top: 0 });
        });
    const create = (kind: Kind) => edit(blankRecord(kind, crypto.randomUUID()), true);
    const change = (key: string, value: string) => {
        setDraft(current =>
            current
                ? {
                      ...current,
                      record: {
                          ...current.record,
                          fields: { ...current.record.fields, [key]: value },
                      },
                  }
                : null,
        );
        setErrors(current => {
            const next = { ...current };
            delete next[key];
            return next;
        });
        setSaveError("");
    };
    const persist = (next: DemoRecord[]): boolean => {
        try {
            localStorage.setItem(STORAGE_KEY, encodeStore(next));
            setRecords(next);
            setSaveError("");
            return true;
        } catch {
            setSaveError(
                "Could not save to this browser. Your edits are still here. Check available storage or browser settings, then retry.",
            );
            return false;
        }
    };
    const save = (event: React.FormEvent) => {
        event.preventDefault();
        if (!draft || storageError || saving) return;
        const normalized = {
            ...draft.record,
            fields: Object.fromEntries(
                Object.entries(draft.record.fields).map(([key, value]) => [key, value.trim()]),
            ),
        };
        const nextErrors = validate(normalized, records);
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) {
            if (Object.keys(nextErrors).some(k => k.endsWith("Fr"))) setLocale("Fr");
            else if (Object.keys(nextErrors).some(k => k.endsWith("En"))) setLocale("En");
            requestAnimationFrame(() => errorSummary.current?.focus());
            return;
        }
        setSaving(true);
        const next = draft.isNew
            ? [...records, normalized]
            : records.map(r => (r.id === normalized.id ? normalized : r));
        if (persist(next)) {
            setDraft(null);
            setQuery("");
            setFilter(
                normalized.kind === "members"
                    ? normalized.retiredAt
                        ? "retired"
                        : "active"
                    : "all",
            );
            setPage(1);
            setNotice(
                `${recordTitle(normalized)} saved in this browser. The public website was not changed.`,
            );
            focusHeading();
        }
        setSaving(false);
    };
    const retire = (record: DemoRecord) => {
        const restoring = !!record.retiredAt;
        setConfirm({
            title: restoring ? "Restore this profile?" : "Retire this profile?",
            description: restoring
                ? "This demo profile will return to the active team. Account access is unchanged."
                : "This demo profile moves to Retired. You can restore it later. This does not revoke an account’s access.",
            label: restoring ? "Restore profile" : "Retire profile",
            action: () => {
                const next = records.map(r =>
                    r.id === record.id
                        ? { ...r, retiredAt: restoring ? null : new Date().toISOString() }
                        : r,
                );
                if (persist(next)) {
                    setDraft(null);
                    setFilter(restoring ? "active" : "retired");
                    setPage(1);
                    setNotice(`Profile ${restoring ? "restored" : "retired"} in this browser.`);
                    focusHeading();
                }
            },
        });
    };
    const toggleTheme = (next: string) => {
        setTheme(next);
        document.documentElement.dataset.theme = next;
        try {
            localStorage.setItem("sesa-admin-theme", next);
        } catch {
            setNotice("Theme changed for this visit. Browser storage is unavailable.");
        }
    };
    const upcoming = filterRecords(records, "events", "", "upcoming");
    const counts = {
        events: upcoming.length,
        resources: records.filter(r => r.kind === "resources").length,
        members: records.filter(r => r.kind === "members" && !r.retiredAt).length,
    };
    const title = draft
        ? `${draft.isNew ? "New" : "Edit"} ${SINGULAR[draft.record.kind]}`
        : view === "overview"
          ? "Your community, connected."
          : LABELS[view];
    const rows = view === "overview" ? [] : filterRecords(records, view, query, filter, sort);
    const listKind: Kind = view === "overview" ? "events" : view;
    const maxPage = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    const currentPage = Math.min(page, maxPage);
    const f = draft?.record.fields ?? {};
    const formField = (
        key: string,
        label: string,
        options: {
            type?: string;
            required?: boolean;
            hint?: string;
            choices?: readonly string[] | [string, string][];
            area?: boolean;
        } = {},
    ) => (
        <Field
            key={key}
            fieldKey={key}
            label={label}
            value={f[key] ?? ""}
            error={errors[key]}
            onChange={value => change(key, value)}
            {...options}
        />
    );

    if (!ready) return <output className="loading">Opening SESA workspace…</output>;
    return (
        <div className="workspace">
            <a className="skip-link" href="#main-content">
                Skip to content
            </a>
            <aside className={`sidebar ${mobileNav ? "open" : ""}`} aria-label="Workspace">
                <div className="brand">
                    <img src="/sesa-logo.svg" width="44" height="44" alt="" />
                    <div>
                        <strong>SESA</strong>
                        <span>CONTENT ADMIN</span>
                    </div>
                    <Action
                        secondary
                        className="mobile-close"
                        aria-label="Close navigation"
                        onClick={() => setMobileNav(false)}
                    >
                        <X size={20} />
                    </Action>
                </div>
                <div className="sidebar-label">WORKSPACE</div>
                <nav aria-label="Main navigation">
                    {NAV.map(({ key, label, icon: Icon }, i) => (
                        <button
                            type="button"
                            key={key}
                            aria-current={view === key ? "page" : undefined}
                            onClick={() => navigate(key)}
                        >
                            <span className="nav-number">0{i + 1}</span>
                            <Icon size={17} aria-hidden="true" />
                            {label}
                        </button>
                    ))}
                </nav>
                <div className="sidebar-bottom">
                    <div className="community">
                        <strong>Made for our community.</strong>
                        <a href="https://www.sesa-aegl.ca/en" target="_blank" rel="noreferrer">
                            View public website <ExternalLink size={13} />
                        </a>
                    </div>
                    <div className="identity">
                        <span>SE</span>
                        <div>
                            SESA editor<small>Review workspace</small>
                        </div>
                    </div>
                </div>
            </aside>
            <div className="main-shell">
                <header className="topbar">
                    <button
                        className="menu-button"
                        type="button"
                        aria-label="Toggle navigation"
                        aria-expanded={mobileNav}
                        onClick={() => setMobileNav(!mobileNav)}
                    >
                        <Menu size={21} />
                    </button>
                    <span className="breadcrumb">
                        WORKSPACE <span>/</span>{" "}
                        {view === "overview" ? "OVERVIEW" : LABELS[view].toUpperCase()}
                    </span>
                    <fieldset className="theme-switch" aria-label="Appearance">
                        <button
                            type="button"
                            aria-pressed={theme === "light"}
                            onClick={() => toggleTheme("light")}
                        >
                            <Sun size={15} />
                            Light
                        </button>
                        <button
                            type="button"
                            aria-pressed={theme === "dark"}
                            onClick={() => toggleTheme("dark")}
                        >
                            <Moon size={15} />
                            Dark
                        </button>
                    </fieldset>
                    <span className="demo-indicator">
                        <span />
                        LOCAL DEMO
                    </span>
                </header>
                <main id="main-content">
                    {storageError && (
                        <div className="alert error" role="alert">
                            {storageError} Saving is blocked to protect existing data.
                        </div>
                    )}
                    <div className="notice-slot" aria-live="polite">
                        {notice && (
                            <div className="alert success">
                                <Check size={18} />
                                <span>{notice}</span>
                                <button
                                    type="button"
                                    onClick={() => setNotice("")}
                                    aria-label="Dismiss notification"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        )}
                    </div>
                    {draft && (
                        <button
                            type="button"
                            className="back text-link"
                            onClick={() => navigate(draft.record.kind)}
                        >
                            <ArrowLeft size={16} />
                            Back to {LABELS[draft.record.kind].toLowerCase()}
                        </button>
                    )}
                    <div className="page-heading">
                        <div>
                            <h1 ref={heading} tabIndex={-1}>
                                {title}
                            </h1>
                            <p>
                                {draft
                                    ? "Make it clear. Check the preview. Save when you’re ready."
                                    : view === "overview"
                                      ? "Keep SESA’s events, resources and team up to date."
                                      : `Manage ${view === "members" ? "public team profiles" : view}. Synthetic review content only.`}
                            </p>
                        </div>
                        {!draft && (
                            <Action onClick={() => create(view === "overview" ? "events" : view)}>
                                <Plus size={17} />
                                New {SINGULAR[view === "overview" ? "events" : view]}
                            </Action>
                        )}
                    </div>
                    {view === "overview" && !draft ? (
                        <>
                            <section className="welcome">
                                <div>
                                    <h2>
                                        A little behind-the-scenes.
                                        <br className="mobile-break" /> A lot of impact.
                                    </h2>
                                    <p>
                                        Everything students see starts here. Create an event, add a
                                        useful resource,
                                        <br className="desktop-break" /> or introduce the people
                                        making it happen.
                                    </p>
                                </div>
                                <div className="term">
                                    <strong>BUILT TOGETHER</strong>
                                    <span>SESA · uOttawa</span>
                                    <span>One community.</span>
                                </div>
                            </section>
                            <div className="stats">
                                {(["events", "resources", "members"] as Kind[]).map(kind => (
                                    <button
                                        type="button"
                                        className="stat"
                                        key={kind}
                                        onClick={() => navigate(kind)}
                                    >
                                        <span>{LABELS[kind]}</span>
                                        <strong>
                                            {String(counts[kind]).padStart(2, "0")}
                                            <small>
                                                Manage <ArrowRight size={14} />
                                            </small>
                                        </strong>
                                        <span>
                                            {kind === "events"
                                                ? "Upcoming in this demo"
                                                : kind === "members"
                                                  ? "Active demo profiles"
                                                  : "Learning links in this demo"}
                                        </span>
                                    </button>
                                ))}
                            </div>
                            <div className="overview-grid">
                                <section className="panel next-up">
                                    <div className="section-heading">
                                        <h2>Next up</h2>
                                        <button
                                            type="button"
                                            className="text-link"
                                            onClick={() => navigate("events")}
                                        >
                                            All events <ArrowRight size={14} />
                                        </button>
                                    </div>
                                    {upcoming.length ? (
                                        upcoming.slice(0, 3).map(r => (
                                            <button
                                                className="event-row"
                                                type="button"
                                                key={r.id}
                                                onClick={() => edit(r)}
                                            >
                                                <span className="date-tile">
                                                    <strong>
                                                        {new Date(
                                                            r.fields.startTime ?? "",
                                                        ).getDate()}
                                                    </strong>
                                                    <small>
                                                        {new Date(
                                                            r.fields.startTime ?? "",
                                                        ).toLocaleDateString("en", {
                                                            month: "short",
                                                        })}
                                                    </small>
                                                </span>
                                                <span>
                                                    <strong>{recordTitle(r)}</strong>
                                                    <small>
                                                        {formatTime(r.fields.startTime ?? "")} ·{" "}
                                                        {r.fields.location} · {r.fields.type}
                                                    </small>
                                                </span>
                                                <ArrowRight size={17} />
                                            </button>
                                        ))
                                    ) : (
                                        <p>
                                            No upcoming events. Create one to bring people together.
                                        </p>
                                    )}
                                </section>
                                <section className="panel quick-actions">
                                    <h2>Make something happen</h2>
                                    {(["events", "resources", "members"] as Kind[]).map(kind => (
                                        <button
                                            type="button"
                                            key={kind}
                                            onClick={() => create(kind)}
                                        >
                                            <strong>
                                                {kind === "events"
                                                    ? "New event"
                                                    : `Add a ${SINGULAR[kind]}`}{" "}
                                                <ArrowRight size={15} />
                                            </strong>
                                            <small>
                                                {kind === "events"
                                                    ? "Bring people together"
                                                    : kind === "resources"
                                                      ? "Share something useful"
                                                      : "Introduce your team"}
                                            </small>
                                        </button>
                                    ))}
                                </section>
                            </div>
                        </>
                    ) : draft ? (
                        <form noValidate onSubmit={save} className="editor">
                            {Object.keys(errors).length > 0 && (
                                <div
                                    className="alert error error-summary"
                                    role="alert"
                                    tabIndex={-1}
                                    ref={errorSummary}
                                >
                                    <strong>
                                        Check {Object.keys(errors).length} field
                                        {Object.keys(errors).length > 1 ? "s" : ""} before saving.
                                    </strong>
                                    <ul>
                                        {Object.entries(errors).map(([key, message]) => (
                                            <li key={key}>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (key.endsWith("En")) setLocale("En");
                                                        if (key.endsWith("Fr")) setLocale("Fr");
                                                        requestAnimationFrame(() =>
                                                            document
                                                                .getElementById(`field-${key}`)
                                                                ?.focus(),
                                                        );
                                                    }}
                                                >
                                                    {humanize(key)}: {message}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            <div className="editor-grid">
                                <div className="editor-fields">
                                    {draft.record.kind === "events" ? (
                                        <>
                                            <section className="panel form-section">
                                                <SectionTitle
                                                    number="01"
                                                    title="When & where"
                                                    description="Shared across both languages."
                                                />
                                                <div className="field-grid">
                                                    {formField("startTime", "Start date & time", {
                                                        type: "datetime-local",
                                                        required: true,
                                                    })}
                                                    {formField("endTime", "End date & time", {
                                                        type: "datetime-local",
                                                        required: true,
                                                    })}
                                                    {formField("type", "Event type", {
                                                        required: true,
                                                    })}
                                                    {formField("location", "Location", {
                                                        required: true,
                                                    })}
                                                </div>
                                                <p className="field-hint">
                                                    Dates use your device timezone:{" "}
                                                    {
                                                        Intl.DateTimeFormat().resolvedOptions()
                                                            .timeZone
                                                    }
                                                    .
                                                </p>
                                            </section>
                                            <section className="panel form-section">
                                                <SectionTitle
                                                    number="02"
                                                    title="Tell the story"
                                                    description="English and French are both required for this review flow."
                                                />
                                                <fieldset
                                                    className="language-tabs"
                                                    aria-label="Event content language"
                                                >
                                                    {(["En", "Fr"] as const).map(l => (
                                                        <button
                                                            key={l}
                                                            type="button"
                                                            aria-pressed={locale === l}
                                                            onClick={() => setLocale(l)}
                                                        >
                                                            {l === "En" ? "English" : "Français"}
                                                            {Object.keys(errors).some(k =>
                                                                k.endsWith(l),
                                                            ) && (
                                                                <span
                                                                    className="error-dot"
                                                                    role="img"
                                                                    aria-label="Has errors"
                                                                >
                                                                    !
                                                                </span>
                                                            )}
                                                        </button>
                                                    ))}
                                                </fieldset>
                                                <div lang={locale === "Fr" ? "fr" : "en"}>
                                                    {formField(
                                                        `title${locale}`,
                                                        locale === "Fr"
                                                            ? "Titre de l’événement"
                                                            : "Event title",
                                                        { required: true },
                                                    )}
                                                    {formField(
                                                        `description${locale}`,
                                                        locale === "Fr"
                                                            ? "Description en français"
                                                            : "English description",
                                                        {
                                                            required: true,
                                                            area: true,
                                                            hint: "Plain text for this demo. Formatting support needs an approved content contract.",
                                                        },
                                                    )}
                                                    {formField(
                                                        `imageAlt${locale}`,
                                                        locale === "Fr"
                                                            ? "Texte alternatif"
                                                            : "Image alt text",
                                                        {
                                                            required: true,
                                                            hint: "Describe the meaningful content for someone who cannot see the image.",
                                                        },
                                                    )}
                                                </div>
                                            </section>
                                            <section className="panel form-section">
                                                <SectionTitle
                                                    number="03"
                                                    title="Image & links"
                                                    description="Add destinations students can use."
                                                />
                                                {formField("imageUrl", "Image URL", {
                                                    required: true,
                                                    hint: "Use /demo-event.svg to try the included artwork.",
                                                })}
                                                {formField("detailsUrl", "Details URL", {
                                                    type: "url",
                                                    required: true,
                                                })}
                                                {formField("registrationUrl", "Registration URL", {
                                                    type: "url",
                                                    hint: "Optional. Leave empty if registration is not needed.",
                                                })}
                                            </section>
                                        </>
                                    ) : draft.record.kind === "resources" ? (
                                        <>
                                            <section className="panel form-section">
                                                <SectionTitle
                                                    number="01"
                                                    title="The useful part"
                                                    description="Help students find the right resource quickly."
                                                />
                                                {formField("title", "Resource title", {
                                                    required: true,
                                                })}
                                                {formField("source", "Source URL", {
                                                    type: "url",
                                                    required: true,
                                                })}
                                                <div className="field-grid">
                                                    {formField("category", "Category", {
                                                        required: true,
                                                    })}
                                                    {formField("course", "Course", {
                                                        hint: "Optional, e.g. SEG2900.",
                                                    })}
                                                    {formField("tier", "Tier", {
                                                        required: true,
                                                        choices: [
                                                            "S",
                                                            "A",
                                                            "B",
                                                            "C",
                                                            "D",
                                                            "E",
                                                            "F",
                                                        ].map((t, i) => [
                                                            String(i),
                                                            `${t} tier`,
                                                        ]) as [string, string][],
                                                    })}
                                                    {formField("locale", "Available languages", {
                                                        required: true,
                                                        choices: [
                                                            ["en", "English"],
                                                            ["fr", "French"],
                                                            ["en,fr", "English & French"],
                                                        ],
                                                    })}
                                                </div>
                                            </section>
                                            <section className="panel form-section">
                                                <SectionTitle
                                                    number="02"
                                                    title="Access & format"
                                                    description="Set expectations before students follow the link."
                                                />
                                                {formField("accessibility", "Access requirements", {
                                                    required: true,
                                                    hint: "Comma-separated values. Example: public, student-account.",
                                                })}
                                                <div className="field-grid">
                                                    {formField("pricing", "Pricing", {
                                                        required: true,
                                                    })}
                                                    {formField("format", "Format", {
                                                        required: true,
                                                    })}
                                                </div>
                                            </section>
                                        </>
                                    ) : (
                                        <section className="panel form-section">
                                            <SectionTitle
                                                number="01"
                                                title="Introduce a teammate"
                                                description="These fields describe a public profile, not account permissions."
                                            />
                                            {formField("name", "Full name", { required: true })}
                                            <div className="field-grid">
                                                {formField("teamKey", "Team", {
                                                    required: true,
                                                    choices: TEAM_KEYS,
                                                })}
                                                {formField("roleKey", "Public role", {
                                                    required: true,
                                                    choices: ["lead", "member"],
                                                })}
                                            </div>
                                            {formField("imageUrl", "Profile image URL", {
                                                required: true,
                                                hint: "Use /demo-member.svg for the included synthetic avatar.",
                                            })}
                                            {formField("email", "Email", {
                                                type: "email",
                                                hint: "Optional. Use example.org addresses for review.",
                                            })}
                                            {formField("linkedinUrl", "LinkedIn URL", {
                                                type: "url",
                                            })}
                                            {formField("githubUrl", "GitHub URL", { type: "url" })}
                                            {formField("portfolioUrl", "Portfolio URL", {
                                                type: "url",
                                            })}
                                        </section>
                                    )}
                                </div>
                                <aside className="editor-aside">
                                    <section className="panel">
                                        <span className="eyebrow">BEFORE YOU SAVE</span>
                                        <h2>Make every detail count.</h2>
                                        <ul className="checklist">
                                            <li>Use a clear, descriptive title.</li>
                                            <li>
                                                {draft.record.kind === "events"
                                                    ? "Check both languages and time zone."
                                                    : "Check links and access information."}
                                            </li>
                                            <li>Preview the student-facing content.</li>
                                        </ul>
                                        <Action
                                            secondary
                                            type="button"
                                            onClick={() => setPreview(draft.record)}
                                        >
                                            Preview {SINGULAR[draft.record.kind]}{" "}
                                            <ExternalLink size={15} />
                                        </Action>
                                    </section>
                                    <p className="scope-note">
                                        Demo saves stay in this browser. Nothing is published to
                                        SESA.
                                    </p>
                                    {draft.record.kind === "members" && !draft.isNew && (
                                        <Action
                                            secondary
                                            type="button"
                                            className="danger"
                                            disabled={dirty || !!storageError}
                                            title={
                                                dirty
                                                    ? "Save or discard your edits first"
                                                    : undefined
                                            }
                                            onClick={() => retire(draft.record)}
                                        >
                                            {draft.record.retiredAt
                                                ? "Restore profile"
                                                : "Retire profile"}
                                        </Action>
                                    )}
                                </aside>
                            </div>
                            {saveError && (
                                <div className="alert error" role="alert">
                                    {saveError}
                                </div>
                            )}
                            <div className="savebar">
                                <span>
                                    <span className={dirty ? "unsaved-dot" : "saved-dot"} />
                                    {dirty || draft.isNew ? "Unsaved changes" : "No changes"}
                                    <small>Local demo only</small>
                                </span>
                                <div>
                                    <Action
                                        secondary
                                        type="button"
                                        onClick={() => navigate(draft.record.kind)}
                                    >
                                        Cancel
                                    </Action>
                                    <Action
                                        type="submit"
                                        disabled={
                                            !!storageError || saving || (!dirty && !draft.isNew)
                                        }
                                    >
                                        {saving
                                            ? "Saving…"
                                            : saveError
                                              ? "Retry save"
                                              : draft.isNew
                                                ? `Create ${SINGULAR[draft.record.kind]}`
                                                : "Save changes"}
                                    </Action>
                                </div>
                            </div>
                        </form>
                    ) : (
                        <>
                            <div className="list-toolbar">
                                <div className="search-field">
                                    <Search size={18} />
                                    <label className="sr-only" htmlFor="record-search">
                                        Search {LABELS[listKind].toLowerCase()}
                                    </label>
                                    <Input
                                        id="record-search"
                                        value={query}
                                        placeholder={`Search ${LABELS[listKind].toLowerCase()}…`}
                                        onChange={e => {
                                            setQuery(e.target.value);
                                            setPage(1);
                                        }}
                                    />
                                    {query && (
                                        <button
                                            type="button"
                                            aria-label="Clear search"
                                            onClick={() => {
                                                setQuery("");
                                                setPage(1);
                                            }}
                                        >
                                            <X size={17} />
                                        </button>
                                    )}
                                </div>
                                <label className="sort">
                                    <ArrowDownUp size={15} />
                                    <span className="sr-only">Sort records</span>
                                    <select
                                        aria-label="Sort records"
                                        value={sort}
                                        onChange={e => {
                                            setSort(e.target.value);
                                            setPage(1);
                                        }}
                                    >
                                        <option value="default">
                                            {view === "events"
                                                ? "Event date"
                                                : view === "resources"
                                                  ? "Tier: S first"
                                                  : "Name: A–Z"}
                                        </option>
                                        <option value="az">Title: A–Z</option>
                                        <option value="za">Title: Z–A</option>
                                    </select>
                                </label>
                            </div>
                            <div className="list-meta">
                                <fieldset
                                    className="filter-tabs"
                                    aria-label={`${LABELS[listKind]} filter`}
                                >
                                    {(view === "events"
                                        ? ["all", "upcoming", "past"]
                                        : view === "members"
                                          ? ["active", "retired", "all"]
                                          : [
                                                "all",
                                                ...new Set(
                                                    records
                                                        .filter(r => r.kind === "resources")
                                                        .map(r => r.fields.category ?? ""),
                                                ),
                                            ]
                                    ).map(tab => (
                                        <button
                                            key={tab}
                                            type="button"
                                            aria-pressed={filter === tab}
                                            onClick={() => {
                                                setFilter(tab);
                                                setPage(1);
                                            }}
                                        >
                                            {humanize(tab)}{" "}
                                            <span>
                                                {filterRecords(records, listKind, "", tab).length}
                                            </span>
                                        </button>
                                    ))}
                                </fieldset>
                                <output className="result-count">
                                    {rows.length} result{rows.length !== 1 ? "s" : ""}
                                </output>
                            </div>
                            <section className="record-list panel" aria-label={LABELS[listKind]}>
                                {rows.length ? (
                                    <>
                                        <div className="table-head">
                                            <span>{view === "members" ? "NAME" : "TITLE"}</span>
                                            <span>
                                                {view === "events"
                                                    ? "WHEN / WHERE"
                                                    : view === "resources"
                                                      ? "CATEGORY / FORMAT"
                                                      : "TEAM / ROLE"}
                                            </span>
                                            <span>
                                                {view === "events"
                                                    ? "LANGUAGES"
                                                    : view === "resources"
                                                      ? "LANGUAGE / TIER"
                                                      : "STATUS"}
                                            </span>
                                            <span className="sr-only">Actions</span>
                                        </div>
                                        {rows
                                            .slice(
                                                (currentPage - 1) * PAGE_SIZE,
                                                currentPage * PAGE_SIZE,
                                            )
                                            .map(r => (
                                                <article className="record-row" key={r.id}>
                                                    <div className="record-title">
                                                        <span className="record-symbol">
                                                            {view === "events" ? (
                                                                <CalendarDays size={19} />
                                                            ) : view === "resources" ? (
                                                                <BookOpen size={19} />
                                                            ) : (
                                                                initials(r.fields.name ?? "")
                                                            )}
                                                        </span>
                                                        <div>
                                                            <button
                                                                className="title-button"
                                                                type="button"
                                                                onClick={() => edit(r)}
                                                            >
                                                                {recordTitle(r)}
                                                            </button>
                                                            <span className="row-subtitle">
                                                                {view === "events"
                                                                    ? `${r.fields.type} · ${eventStatus(r)}`
                                                                    : view === "resources"
                                                                      ? r.fields.course ||
                                                                        "General resource"
                                                                      : "Synthetic profile"}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="row-detail">
                                                        {view === "events" ? (
                                                            <>
                                                                {formatDate(
                                                                    r.fields.startTime ?? "",
                                                                )}
                                                                <small>
                                                                    {formatTime(
                                                                        r.fields.startTime ?? "",
                                                                    )}{" "}
                                                                    · {r.fields.location}
                                                                </small>
                                                            </>
                                                        ) : view === "resources" ? (
                                                            <>
                                                                {humanize(r.fields.category ?? "")}
                                                                <small>
                                                                    {r.fields.format} ·{" "}
                                                                    {r.fields.pricing}
                                                                </small>
                                                            </>
                                                        ) : (
                                                            <>
                                                                {humanize(r.fields.teamKey ?? "")}
                                                                <small>
                                                                    {humanize(
                                                                        r.fields.roleKey ?? "",
                                                                    )}
                                                                </small>
                                                            </>
                                                        )}
                                                    </div>
                                                    <div className="row-badges">
                                                        {view === "events" ? (
                                                            <>
                                                                <span className="badge">
                                                                    EN <Check size={11} />
                                                                </span>
                                                                <span className="badge">
                                                                    FR <Check size={11} />
                                                                </span>
                                                            </>
                                                        ) : view === "resources" ? (
                                                            <>
                                                                <span className="badge">
                                                                    {r.fields.locale
                                                                        ?.toUpperCase()
                                                                        .replace(",", " / ")}
                                                                </span>
                                                                <span className="badge">
                                                                    {
                                                                        [
                                                                            "S",
                                                                            "A",
                                                                            "B",
                                                                            "C",
                                                                            "D",
                                                                            "E",
                                                                            "F",
                                                                        ][Number(r.fields.tier)]
                                                                    }
                                                                </span>
                                                            </>
                                                        ) : (
                                                            <span
                                                                className={`badge ${r.retiredAt ? "muted" : "positive"}`}
                                                            >
                                                                {r.retiredAt ? "Retired" : "Active"}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <Action
                                                        secondary
                                                        aria-label={`Edit ${recordTitle(r)}`}
                                                        onClick={() => edit(r)}
                                                    >
                                                        Edit <ArrowRight size={14} />
                                                    </Action>
                                                </article>
                                            ))}
                                    </>
                                ) : (
                                    <div className="empty-state">
                                        <Search size={27} />
                                        <h2>
                                            No matching {view === "members" ? "profiles" : view}.
                                        </h2>
                                        <p>Try a different search or clear the filters.</p>
                                        <Action
                                            secondary
                                            onClick={() => {
                                                setQuery("");
                                                setFilter("all");
                                                setPage(1);
                                            }}
                                        >
                                            Clear search & filters
                                        </Action>
                                    </div>
                                )}
                            </section>
                            <div className="pagination">
                                <span>
                                    {rows.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0}–
                                    {Math.min(currentPage * PAGE_SIZE, rows.length)} of{" "}
                                    {rows.length}
                                </span>
                                <div>
                                    <Action
                                        secondary
                                        disabled={currentPage <= 1}
                                        aria-label="Previous page"
                                        onClick={() => setPage(currentPage - 1)}
                                    >
                                        <ChevronLeft size={16} />
                                    </Action>
                                    <span>
                                        Page {currentPage} of {maxPage}
                                    </span>
                                    <Action
                                        secondary
                                        disabled={currentPage >= maxPage}
                                        aria-label="Next page"
                                        onClick={() => setPage(currentPage + 1)}
                                    >
                                        <ChevronRight size={16} />
                                    </Action>
                                </div>
                            </div>
                            {saveError && (
                                <div className="alert error" role="alert">
                                    {saveError}
                                </div>
                            )}
                        </>
                    )}
                    <footer className="workspace-footer">
                        REVIEW PROTOTYPE <span>·</span> Sample content only <span>·</span> Saved in
                        this browser, never sent to the public website.
                    </footer>
                </main>
            </div>
            <Dialog
                open={!!preview}
                onOpenChange={open => {
                    if (!open) setPreview(null);
                }}
            >
                <DialogContent className="admin-dialog preview-dialog">
                    <DialogTitle>Content preview</DialogTitle>
                    <DialogDescription>
                        Reflects your current edits. Links below open external destinations; this is
                        not a published page.
                    </DialogDescription>
                    {preview && <Preview record={preview} />}
                </DialogContent>
            </Dialog>
            <Dialog
                open={!!confirm}
                onOpenChange={open => {
                    if (!open) setConfirm(null);
                }}
            >
                <DialogContent className="admin-dialog">
                    <DialogTitle>{confirm?.title}</DialogTitle>
                    <DialogDescription>{confirm?.description}</DialogDescription>
                    <div className="dialog-actions">
                        <Action secondary onClick={() => setConfirm(null)}>
                            Keep working
                        </Action>
                        <Action
                            onClick={() => {
                                const action = confirm?.action;
                                setConfirm(null);
                                action?.();
                            }}
                        >
                            {confirm?.label}
                        </Action>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

function SectionTitle({
    number,
    title,
    description,
}: {
    number: string;
    title: string;
    description: string;
}) {
    return (
        <div className="form-heading">
            <span>{number}</span>
            <div>
                <h2>{title}</h2>
                <p>{description}</p>
            </div>
        </div>
    );
}

function Field({
    fieldKey,
    label,
    value,
    error,
    onChange,
    required = false,
    hint,
    choices,
    type = "text",
    area = false,
}: {
    fieldKey: string;
    label: string;
    value: string;
    error?: string;
    onChange: (value: string) => void;
    required?: boolean;
    hint?: string;
    choices?: readonly string[] | [string, string][];
    type?: string;
    area?: boolean;
}) {
    const props = {
        id: `field-${fieldKey}`,
        name: fieldKey,
        value,
        required,
        "aria-invalid": !!error,
        "aria-describedby":
            `${hint ? `hint-${fieldKey}` : ""} ${error ? `error-${fieldKey}` : ""}`.trim() ||
            undefined,
        onChange: (
            e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
        ) => onChange(e.target.value),
    };
    return (
        <div className="field">
            <label htmlFor={props.id}>
                {label}
                {required && <span aria-hidden="true"> *</span>}
            </label>
            {choices ? (
                <select {...props}>
                    {choices.map(option => {
                        const [val, text] =
                            typeof option === "string" ? [option, humanize(option)] : option;
                        return (
                            <option key={val} value={val}>
                                {text}
                            </option>
                        );
                    })}
                </select>
            ) : area ? (
                <Textarea {...props} rows={5} className="admin-input" />
            ) : (
                <Input {...props} type={type} className="admin-input" />
            )}
            {hint && (
                <p className="field-hint" id={`hint-${fieldKey}`}>
                    {hint}
                </p>
            )}
            {error && (
                <p className="field-error" id={`error-${fieldKey}`}>
                    {error}
                </p>
            )}
        </div>
    );
}

function Preview({ record }: { record: DemoRecord }) {
    const [locale, setLocale] = useState("En");
    const f = record.fields;
    return (
        <div className="content-preview">
            {record.kind === "events" ? (
                <>
                    <fieldset className="language-tabs" aria-label="Preview language">
                        {["En", "Fr"].map(l => (
                            <button
                                key={l}
                                type="button"
                                aria-pressed={locale === l}
                                onClick={() => setLocale(l)}
                            >
                                {l === "En" ? "English" : "Français"}
                            </button>
                        ))}
                    </fieldset>
                    <img
                        className="event-image"
                        src={safeUrl(f.imageUrl ?? "", true) ? f.imageUrl : "/demo-event.svg"}
                        alt={f[`imageAlt${locale}`] || "Event artwork preview"}
                        onError={e => {
                            e.currentTarget.src = "/demo-event.svg";
                        }}
                    />
                    <span className="badge">{f.type || "Event type"}</span>
                    <div lang={locale === "Fr" ? "fr" : "en"}>
                        <h2>{f[`title${locale}`] || "Add an event title"}</h2>
                        <p className="preview-description">
                            {f[`description${locale}`] || "Add a description to see it here."}
                        </p>
                    </div>
                    <p>
                        {formatDate(f.startTime ?? "")} · {formatTime(f.startTime ?? "")}–
                        {formatTime(f.endTime ?? "")}
                    </p>
                    <p>{f.location || "Add a location"}</p>
                    <div className="preview-links">
                        <SafeLink href={f.detailsUrl} label="Event details" />
                        <SafeLink href={f.registrationUrl} label="Register" />
                    </div>
                </>
            ) : record.kind === "resources" ? (
                <>
                    <span className="eyebrow">{f.category}</span>
                    <h2>{f.title || "Add a resource title"}</h2>
                    <p>
                        {f.course || "General resource"} · {f.format} · {f.pricing}
                    </p>
                    <p>Languages: {f.locale?.toUpperCase().replace(",", " / ")}</p>
                    <p>Access: {f.accessibility}</p>
                    <SafeLink href={f.source} label="Open resource" />
                </>
            ) : (
                <>
                    <img
                        className="member-image"
                        src={safeUrl(f.imageUrl ?? "", true) ? f.imageUrl : "/demo-member.svg"}
                        alt={`${f.name || "Demo member"} profile`}
                        onError={e => {
                            e.currentTarget.src = "/demo-member.svg";
                        }}
                    />
                    <h2>{f.name || "Add a name"}</h2>
                    <p>
                        {humanize(f.teamKey ?? "")} · {humanize(f.roleKey ?? "")}
                    </p>
                    {f.email && <p>{f.email}</p>}
                    <div className="preview-links">
                        <SafeLink href={f.linkedinUrl} label="LinkedIn" />
                        <SafeLink href={f.githubUrl} label="GitHub" />
                        <SafeLink href={f.portfolioUrl} label="Portfolio" />
                    </div>
                </>
            )}
        </div>
    );
}

function SafeLink({ href, label }: { href?: string; label: string }) {
    return href && safeUrl(href) ? (
        <a className="admin-button secondary" href={href} target="_blank" rel="noreferrer">
            {label} <ExternalLink size={14} />
        </a>
    ) : null;
}
function humanize(text: string) {
    return text.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, c => c.toUpperCase());
}
function initials(name: string) {
    return name
        .split(" ")
        .map(p => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
}
function formatDate(value: string) {
    return Number.isFinite(Date.parse(value)) ? DATE.format(new Date(value)) : "Date to be added";
}
function formatTime(value: string) {
    return Number.isFinite(Date.parse(value))
        ? new Date(value).toLocaleTimeString("en-CA", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
          })
        : "—";
}
