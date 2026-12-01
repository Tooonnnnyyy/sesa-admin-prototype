"use client";
/**
 * [INPUT]: depends on useStore (save, mode, can); useNav; ui kit; model (blankEvent, validateEvent, diff).
 * [OUTPUT]: EventForm (page), EventFields (field panels, EN/FR level-3 tabs), errorText, firstLang.
 * [POS]: the only event editor. The save button names what will happen for this member:
 *        "Publish"/"Save changes" (direct) or "Save draft" / "Submit for review" (a change
 *        request). EventFields is shared with the request Edit modal in Permission.tsx.
 *        Events leads with event.updateLocation save a location-only change directly.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { useEffect, useMemo, useState } from "react";
import { useNav } from "@/components/nav";
import { Area, Btn, Check2, Field, Panel, Select, Tabs, TextInput } from "@/components/ui";
import { label, type T } from "@/lib/i18n";
import { blankEvent, diff, type Errors, safeUrl, validateEvent } from "@/lib/model";
import { EVENT_TYPES } from "@/lib/options";
import { useStore } from "@/lib/store";
import type { SesaEvent } from "@/lib/types";

const toLocal = (iso: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const fromLocal = (v: string) =>
    v && Number.isFinite(Date.parse(v)) ? new Date(v).toISOString() : "";

export function errorText(t: T, code?: string) {
    if (!code) return undefined;
    return (
        {
            required: t("required"),
            url: t("errUrl"),
            afterStart: t("errAfterStart"),
            email: t("errEmail"),
            duplicate: t("errDuplicate"),
            invalid: t("errInvalid"),
        } as Record<string, string>
    )[code];
}

export function EventForm({ event }: { event?: SesaEvent }) {
    const { t, save, mode, can, prefs, data } = useStore();
    const { go, setDirty, toast } = useNav();
    const isNew = !event;
    const original = useMemo(() => event ?? blankEvent(), [event]);
    const [draft, setDraft] = useState<SesaEvent>(() => structuredClone(original));
    const [lang, setLang] = useState<"en" | "fr">(prefs.locale);
    const [errors, setErrors] = useState<Errors>({});
    const changes = diff(
        original as unknown as Record<string, unknown>,
        draft as unknown as Record<string, unknown>,
    );
    const dirty = Object.keys(changes).length > 0;
    useEffect(() => setDirty(dirty), [dirty, setDirty]);
    useEffect(() => () => setDirty(false), [setDirty]);

    const onlyLocation = !isNew && Object.keys(changes).every(k => k === "location") && dirty;
    const m = mode("event", isNew ? "create" : "update");
    const effective = m === "request" && onlyLocation && can("event.updateLocation") ? "direct" : m;

    const submit = (asDraft = false) => {
        const next = asDraft ? {} : validateEvent(draft);
        setErrors(next);
        if (Object.keys(next).length) {
            const l = firstLang(next);
            if (l) setLang(l);
            return;
        }
        const result = save(
            "event",
            onlyLocation ? { ...original, location: draft.location } : draft,
            isNew,
            draft.i18n.en.title,
            {
                locationOnly: onlyLocation && effective === "direct" && m === "request",
                draft: asDraft,
            },
        );
        setDirty(false);
        toast(asDraft ? t("draftSaved") : result === "request" ? t("requestSent") : t("applied"));
        go(
            result === "request"
                ? "/permission?tab=mine"
                : isNew
                  ? "/events"
                  : `/events/${draft.id}`,
        );
    };

    const pendingForThis =
        !isNew && data.changeRequests.some(c => c.entityId === event?.id && c.status === "pending");

    return (
        <form
            className="form"
            noValidate
            onSubmit={e => {
                e.preventDefault();
                submit();
            }}
        >
            <EventFields
                draft={draft}
                setDraft={setDraft}
                errors={errors}
                lang={lang}
                setLang={setLang}
            />
            <div className="savebar">
                <span className={dirty ? "dirty" : ""}>{dirty ? t("unsaved") : ""}</span>
                <Btn onClick={() => go(isNew ? "/events" : `/events/${original.id}`)}>
                    {t("cancel")}
                </Btn>
                {effective === "request" && (
                    <Btn
                        disabled={(!dirty && !isNew) || pendingForThis}
                        onClick={() => submit(true)}
                    >
                        {t("saveDraft")}
                    </Btn>
                )}
                <Btn
                    type="submit"
                    variant="primary"
                    disabled={
                        (!dirty && !isNew) ||
                        effective === "denied" ||
                        (pendingForThis && effective === "request")
                    }
                >
                    {effective === "request"
                        ? t("submitRequest")
                        : isNew
                          ? t("publish")
                          : t("saveChanges")}
                </Btn>
            </div>
        </form>
    );
}

/** Event fields shared by the event page and the request Edit modal (issue #437). */
export function EventFields({
    draft,
    setDraft,
    errors,
    lang,
    setLang,
}: {
    draft: SesaEvent;
    setDraft: React.Dispatch<React.SetStateAction<SesaEvent>>;
    errors: Errors;
    lang: "en" | "fr";
    setLang: (l: "en" | "fr") => void;
}) {
    const { t, data } = useStore();
    const set = <K extends keyof SesaEvent>(key: K, value: SesaEvent[K]) =>
        setDraft(d => ({ ...d, [key]: value }));
    const setText = (l: "en" | "fr", key: "title" | "description" | "imageAlt", value: string) =>
        setDraft(d => ({ ...d, i18n: { ...d.i18n, [l]: { ...d.i18n[l], [key]: value } } }));
    const err = (key: string) => errorText(t, errors[key]);
    const langTabs = (["en", "fr"] as const).map(l => ({
        key: l,
        label: `${t(l === "en" ? "english" : "french")}${Object.keys(errors).some(k => k.startsWith(`i18n.${l}`)) ? " •" : ""}`,
    }));
    return (
        <div className="form-grid">
            <Panel title={t("when")}>
                <div className="fields">
                    <Field label={t("start")} error={err("startTime")}>
                        {id => (
                            <TextInput
                                id={id}
                                type="datetime-local"
                                value={toLocal(draft.startTime)}
                                onChange={v => set("startTime", fromLocal(v))}
                            />
                        )}
                    </Field>
                    <Field label={t("end")} error={err("endTime")}>
                        {id => (
                            <TextInput
                                id={id}
                                type="datetime-local"
                                value={toLocal(draft.endTime)}
                                onChange={v => set("endTime", fromLocal(v))}
                            />
                        )}
                    </Field>
                    <Field label={t("type")} error={err("type")}>
                        {id => (
                            <Select
                                id={id}
                                value={draft.type}
                                onChange={v => set("type", v)}
                                options={EVENT_TYPES.map(x => [x, label(t, x)])}
                            />
                        )}
                    </Field>
                    <Field label={t("location")} error={err("location")}>
                        {id => (
                            <TextInput
                                id={id}
                                value={draft.location}
                                onChange={v => set("location", v)}
                            />
                        )}
                    </Field>
                    <Field label={t("capacity")} error={err("capacity")}>
                        {id => (
                            <TextInput
                                id={id}
                                type="number"
                                min={0}
                                value={String(draft.capacity)}
                                onChange={v =>
                                    set("capacity", Math.max(0, Math.round(Number(v) || 0)))
                                }
                            />
                        )}
                    </Field>
                </div>
            </Panel>
            <Panel
                title={t("content")}
                actions={
                    <Tabs
                        level={3}
                        label={t("languages")}
                        items={langTabs}
                        value={lang}
                        onChange={k => setLang(k as "en" | "fr")}
                    />
                }
            >
                <div className="fields one" lang={lang}>
                    <Field label={t("title")} error={err(`i18n.${lang}.title`)}>
                        {id => (
                            <TextInput
                                id={id}
                                value={draft.i18n[lang].title}
                                onChange={v => setText(lang, "title", v)}
                            />
                        )}
                    </Field>
                    <Field label={t("description")} error={err(`i18n.${lang}.description`)}>
                        {id => (
                            <Area
                                id={id}
                                value={draft.i18n[lang].description}
                                onChange={v => setText(lang, "description", v)}
                            />
                        )}
                    </Field>
                    <Field label={t("imageAlt")} error={err(`i18n.${lang}.imageAlt`)}>
                        {id => (
                            <TextInput
                                id={id}
                                value={draft.i18n[lang].imageAlt}
                                onChange={v => setText(lang, "imageAlt", v)}
                            />
                        )}
                    </Field>
                </div>
            </Panel>
            <Panel title={t("links")}>
                <div className="fields one">
                    <Field label={t("image")} error={err("imageUrl")}>
                        {id => (
                            <TextInput
                                id={id}
                                type="url"
                                value={draft.imageUrl}
                                onChange={v => set("imageUrl", v)}
                            />
                        )}
                    </Field>
                    {safeUrl(draft.imageUrl, true) && (
                        <img
                            className="form-preview"
                            src={draft.imageUrl}
                            alt={draft.i18n[lang].imageAlt}
                        />
                    )}
                    <Field label={t("detailsUrl")} error={err("detailsUrl")}>
                        {id => (
                            <TextInput
                                id={id}
                                type="url"
                                value={draft.detailsUrl}
                                onChange={v => set("detailsUrl", v)}
                            />
                        )}
                    </Field>
                    <Field
                        label={`${t("registrationUrl")} · ${t("optional")}`}
                        error={err("registrationUrl")}
                    >
                        {id => (
                            <TextInput
                                id={id}
                                type="url"
                                value={draft.registrationUrl ?? ""}
                                onChange={v => set("registrationUrl", v || null)}
                            />
                        )}
                    </Field>
                </div>
            </Panel>
            <Panel title={t("channels")}>
                <div className="fields one">
                    <Check2
                        label={t("website")}
                        checked={draft.channels.website}
                        onChange={v => set("channels", { ...draft.channels, website: v })}
                    />
                    <Check2
                        label={`${t("discord")} · #${data.integrations.discord.announceChannel}`}
                        checked={draft.channels.discord}
                        onChange={v => set("channels", { ...draft.channels, discord: v })}
                    />
                </div>
            </Panel>
        </div>
    );
}

/** Switch the language tab to the first invalid bilingual field. */
export function firstLang(errors: Errors): "en" | "fr" | null {
    const first = Object.keys(errors).find(k => k.startsWith("i18n."));
    return first ? (first.split(".")[1] as "en" | "fr") : null;
}
