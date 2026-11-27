"use client";
/**
 * [INPUT]: depends on useStore; useNav; ui kit (Swatch carries category/format colors); model
 *          (blankResource, validateResource, diff); option lists and slots; errorText from ./EventForm.
 * [OUTPUT]: ResourcesList (level-2 tabs = categories, each with its own color; format filter chips)
 *           and ResourceForm (create / edit / read-only).
 * [POS]: the Resources section. Category color is the entity's identity everywhere (tabs, rows,
 *        dashboard chart), so a reader learns it once.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { ExternalLink, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNav } from "@/components/nav";
import { Btn, Check2, Empty, Field, Panel, Select, Swatch, Tabs, TextInput } from "@/components/ui";
import { label } from "@/lib/i18n";
import { blankResource, diff, type Errors, validateResource } from "@/lib/model";
import {
    CATEGORY_SLOT,
    FORMAT_SLOT,
    RESOURCE_ACCESSIBILITY,
    RESOURCE_CATEGORIES,
    RESOURCE_FORMATS,
    RESOURCE_PRICING,
    RESOURCE_TIERS,
    slotFor,
} from "@/lib/options";
import { useStore } from "@/lib/store";
import type { Resource } from "@/lib/types";
import { errorText } from "./EventForm";

export function ResourcesList({ category }: { category: string }) {
    const { t, data, can } = useStore();
    const { go } = useNav();
    const [q, setQ] = useState("");
    const [format, setFormat] = useState("all");
    const cats = [...new Set([...RESOURCE_CATEGORIES, ...data.resources.map(r => r.category)])];
    const term = q.trim().toLowerCase();
    const rows = data.resources
        .filter(
            r =>
                (category === "all" || r.category === category) &&
                (format === "all" || r.format === format),
        )
        .filter(r => `${r.title} ${r.course ?? ""}`.toLowerCase().includes(term))
        .sort((a, b) => a.tier - b.tier || a.title.localeCompare(b.title));
    const pendingCount = data.changeRequests.filter(
        c => c.entityType === "resource" && c.status === "pending",
    ).length;
    return (
        <div className="page">
            <div className="page-head">
                <h1>{t("resources")}</h1>
                <div className="page-actions">
                    {pendingCount > 0 && (
                        <Btn
                            variant="ghost"
                            onClick={() => go("/permission?tab=resource&state=pending")}
                        >
                            {t("pending")} · {pendingCount}
                        </Btn>
                    )}
                    {(can("resource.create") || can("resource.propose")) && (
                        <Btn variant="primary" onClick={() => go("/resources/new")}>
                            <Plus size={14} /> {t("newResource")}
                        </Btn>
                    )}
                </div>
            </div>
            <Tabs
                label={t("category")}
                items={[
                    { key: "all", label: t("all"), count: data.resources.length },
                    ...cats.map(c => ({
                        key: c,
                        label: label(t, c),
                        count: data.resources.filter(r => r.category === c).length,
                        slot: slotFor(c, CATEGORY_SLOT),
                    })),
                ]}
                value={category}
                onChange={k => go(`/resources?category=${k}`)}
            />
            <div className="toolbar">
                <div className="search">
                    <Search size={14} />
                    <TextInput
                        value={q}
                        onChange={setQ}
                        placeholder={`${t("search")} · ${t("course")}`}
                        aria-label={t("search")}
                    />
                </div>
                <div className="chips">
                    {["all", ...RESOURCE_FORMATS].map(f => (
                        <button
                            key={f}
                            type="button"
                            aria-pressed={format === f}
                            className={f === "all" ? "" : "has-slot"}
                            style={
                                f === "all"
                                    ? undefined
                                    : ({
                                          "--c": `var(--slot-${slotFor(f, FORMAT_SLOT)})`,
                                      } as React.CSSProperties)
                            }
                            onClick={() => setFormat(f)}
                        >
                            {f !== "all" && <i className="dot" aria-hidden="true" />}
                            {label(t, f)}
                        </button>
                    ))}
                </div>
            </div>
            <div className="res table">
                <div className="tr th">
                    <span>{t("title")}</span>
                    <span>{t("category")}</span>
                    <span>{t("format")}</span>
                    <span>{t("tier")}</span>
                    <span>{t("languages")}</span>
                </div>
                {rows.map(r => (
                    <button
                        key={r.id}
                        type="button"
                        className="tr"
                        onClick={() => go(`/resources/${r.id}`)}
                        style={
                            {
                                "--c": `var(--slot-${slotFor(r.category, CATEGORY_SLOT)})`,
                            } as React.CSSProperties
                        }
                    >
                        <span className="cell-title edge">
                            <span>
                                <strong>{r.title}</strong>
                                <small>
                                    {r.course ?? "—"} · {label(t, r.pricing)}
                                </small>
                            </span>
                        </span>
                        <span>
                            <Swatch slot={slotFor(r.category, CATEGORY_SLOT)}>
                                {label(t, r.category)}
                            </Swatch>
                        </span>
                        <span>
                            <Swatch slot={slotFor(r.format, FORMAT_SLOT)}>
                                {label(t, r.format)}
                            </Swatch>
                        </span>
                        <span>
                            <span className={`tier tier-${r.tier}`}>{RESOURCE_TIERS[r.tier]}</span>
                        </span>
                        <span className="muted">
                            {r.locale.map(l => l.toUpperCase()).join(" / ")}
                        </span>
                    </button>
                ))}
                {!rows.length && <Empty>{t("noMatch")}</Empty>}
            </div>
        </div>
    );
}

export function ResourceForm({ resource }: { resource?: Resource }) {
    const { t, mode, save, can, remove } = useStore();
    const { go, setDirty, toast, confirm } = useNav();
    const isNew = !resource;
    const original = useMemo(() => resource ?? blankResource(), [resource]);
    const [draft, setDraft] = useState<Resource>(() => structuredClone(original));
    const [errors, setErrors] = useState<Errors>({});
    const m = mode("resource", isNew ? "create" : "update");
    const readOnly = m === "denied";
    const dirty =
        Object.keys(
            diff(
                original as unknown as Record<string, unknown>,
                draft as unknown as Record<string, unknown>,
            ),
        ).length > 0;
    useEffect(() => setDirty(dirty), [dirty, setDirty]);
    useEffect(() => () => setDirty(false), [setDirty]);
    const set = <K extends keyof Resource>(k: K, v: Resource[K]) =>
        setDraft(d => ({ ...d, [k]: v }));
    const err = (k: string) => errorText(t, errors[k]);
    const toggle = <V extends string>(list: V[], v: V, on: boolean) =>
        on ? [...new Set([...list, v])] : list.filter(x => x !== v);

    const submit = () => {
        const next = validateResource(draft);
        setErrors(next);
        if (Object.keys(next).length) return;
        const result = save("resource", draft, isNew, draft.title);
        setDirty(false);
        toast(result === "request" ? t("requestSent") : t("applied"));
        go(result === "request" ? "/permission?tab=resource&state=pending" : "/resources");
    };

    return (
        <div className="page">
            <div className="page-head">
                <h1>{isNew ? t("newResource") : original.title}</h1>
                <div className="page-actions">
                    {!isNew && (
                        <a
                            className="btn ghost md"
                            href={original.source}
                            target="_blank"
                            rel="noreferrer"
                        >
                            <ExternalLink size={13} /> {t("source")}
                        </a>
                    )}
                    {!isNew && can("resource.delete") && (
                        <Btn
                            variant="danger"
                            onClick={() =>
                                confirm({
                                    title: `${t("delete")} · ${original.title}`,
                                    confirm: t("delete"),
                                    danger: true,
                                    action: () => {
                                        setDirty(false);
                                        remove("resource", original.id);
                                        toast(t("applied"));
                                        go("/resources");
                                    },
                                })
                            }
                        >
                            <Trash2 size={13} /> {t("delete")}
                        </Btn>
                    )}
                </div>
            </div>
            <form
                className="form"
                noValidate
                onSubmit={e => {
                    e.preventDefault();
                    submit();
                }}
            >
                <fieldset disabled={readOnly} className="form-grid">
                    <Panel title={t("details")}>
                        <div className="fields">
                            <Field label={t("title")} error={err("title")} wide>
                                {id => (
                                    <TextInput
                                        id={id}
                                        value={draft.title}
                                        onChange={v => set("title", v)}
                                    />
                                )}
                            </Field>
                            <Field label={t("source")} error={err("source")} wide>
                                {id => (
                                    <TextInput
                                        id={id}
                                        type="url"
                                        value={draft.source}
                                        onChange={v => set("source", v)}
                                    />
                                )}
                            </Field>
                            <Field label={t("category")} error={err("category")}>
                                {id => (
                                    <Select
                                        id={id}
                                        value={draft.category}
                                        onChange={v => set("category", v)}
                                        options={RESOURCE_CATEGORIES.map(c => [c, label(t, c)])}
                                    />
                                )}
                            </Field>
                            <Field label={`${t("course")} · ${t("optional")}`}>
                                {id => (
                                    <TextInput
                                        id={id}
                                        value={draft.course ?? ""}
                                        placeholder="SEG2900"
                                        onChange={v => set("course", v || null)}
                                    />
                                )}
                            </Field>
                            <Field label={t("format")}>
                                {id => (
                                    <Select
                                        id={id}
                                        value={draft.format}
                                        onChange={v => set("format", v)}
                                        options={RESOURCE_FORMATS.map(f => [f, label(t, f)])}
                                    />
                                )}
                            </Field>
                            <Field label={t("pricing")}>
                                {id => (
                                    <Select
                                        id={id}
                                        value={draft.pricing}
                                        onChange={v => set("pricing", v)}
                                        options={RESOURCE_PRICING.map(p => [p, label(t, p)])}
                                    />
                                )}
                            </Field>
                            <Field label={t("tier")} error={err("tier")}>
                                {id => (
                                    <Select
                                        id={id}
                                        value={String(draft.tier)}
                                        onChange={v => set("tier", Number(v))}
                                        options={RESOURCE_TIERS.map((x, i) => [String(i), x])}
                                    />
                                )}
                            </Field>
                        </div>
                    </Panel>
                    <Panel title={t("languages")}>
                        <div className="fields one">
                            <Check2
                                label={t("english")}
                                checked={draft.locale.includes("en")}
                                onChange={v => set("locale", toggle(draft.locale, "en", v))}
                            />
                            <Check2
                                label={t("french")}
                                checked={draft.locale.includes("fr")}
                                onChange={v => set("locale", toggle(draft.locale, "fr", v))}
                            />
                            {errors.locale && <span className="field-error">{t("required")}</span>}
                            <h3 className="sub">{t("access")}</h3>
                            {RESOURCE_ACCESSIBILITY.map(a => (
                                <Check2
                                    key={a}
                                    label={a}
                                    checked={draft.accessibility.includes(a)}
                                    onChange={v =>
                                        set("accessibility", toggle(draft.accessibility, a, v))
                                    }
                                />
                            ))}
                        </div>
                    </Panel>
                </fieldset>
                {!readOnly && (
                    <div className="savebar">
                        <span className={dirty ? "dirty" : ""}>{dirty ? t("unsaved") : ""}</span>
                        <Btn onClick={() => go("/resources")}>{t("cancel")}</Btn>
                        <Btn type="submit" variant="primary" disabled={!dirty && !isNew}>
                            {m === "request"
                                ? t("submitRequest")
                                : isNew
                                  ? t("publish")
                                  : t("saveChanges")}
                        </Btn>
                    </div>
                )}
            </form>
        </div>
    );
}
