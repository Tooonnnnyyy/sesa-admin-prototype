"use client";
/**
 * [INPUT]: depends on useStore; useNav; ui kit; model (blankMember, validateMember, validateTeam, diff);
 *          TEAM_SLOT/slotFor; errorText from ./EventForm.
 * [OUTPUT]: TeamsOverview (team cards with counts + photo stacks), TeamPage (members of one team,
 *           Active / Retired tabs, team editor), MemberForm (add / edit / retire / self-edit request,
 *           Save draft) and MemberFields (shared with the request Edit modal).
 * [POS]: the Team section. Teams are editable here; built-in team keys mirror the upstream
 *        team_key_enum, so a custom team needs a migration before it can ship (see FLOWS.md).
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { Pencil, Plus, Trash2, UserMinus, UserPlus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNav } from "@/components/nav";
import {
    Avatar,
    Badge,
    Btn,
    Empty,
    Field,
    Panel,
    Select,
    Swatch,
    Tabs,
    TextInput,
} from "@/components/ui";
import { blankMember, diff, type Errors, validateMember, validateTeam } from "@/lib/model";
import { slotFor, TEAM_SLOT } from "@/lib/options";
import { useStore } from "@/lib/store";
import type { Member, Team } from "@/lib/types";
import { errorText } from "./EventForm";

const teamStyle = (key: string) =>
    ({ "--c": `var(--slot-${slotFor(key, TEAM_SLOT)})` }) as React.CSSProperties;

export function TeamsOverview() {
    const { t, data, prefs, can } = useStore();
    const { go } = useNav();
    return (
        <div className="page">
            <div className="page-head">
                <h1>{t("team")}</h1>
                <div className="page-actions">
                    {can("member.create") && (
                        <Btn onClick={() => go("/team/new-team")}>
                            <Plus size={14} /> {t("newTeam")}
                        </Btn>
                    )}
                    {can("member.create") && (
                        <Btn variant="primary" onClick={() => go("/team/new")}>
                            <UserPlus size={14} /> {t("newMember")}
                        </Btn>
                    )}
                </div>
            </div>
            <div className="team-grid">
                {data.teams.map(team => {
                    const members = data.members.filter(
                        m => m.teamKey === team.key && !m.retiredAt,
                    );
                    const leads = members.filter(m => m.roleKey === "lead");
                    return (
                        <button
                            key={team.key}
                            type="button"
                            className="team-card"
                            style={teamStyle(team.key)}
                            onClick={() => go(`/team/${team.key}`)}
                        >
                            <span className="team-top">
                                <strong>{team.name[prefs.locale]}</strong>
                                <span className="team-count">{members.length}</span>
                            </span>
                            <small>{team.description[prefs.locale]}</small>
                            <span className="face-stack">
                                {members.slice(0, 6).map(m => (
                                    <Avatar key={m.id} src={m.imageUrl} name={m.name} size={26} />
                                ))}
                                {members.length > 6 && (
                                    <span className="more">+{members.length - 6}</span>
                                )}
                            </span>
                            <small className="muted">
                                {leads.map(l => l.name.split(" ")[0]).join(", ") || "—"}
                            </small>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export function TeamPage({ team, tab }: { team: Team; tab: string }) {
    const { t, data, prefs, can, setRetired } = useStore();
    const { go, confirm, toast } = useNav();
    const all = data.members.filter(m => m.teamKey === team.key);
    const rows = all
        .filter(m => (tab === "retired" ? !!m.retiredAt : !m.retiredAt))
        .sort((a, b) =>
            a.roleKey === b.roleKey ? a.name.localeCompare(b.name) : a.roleKey === "lead" ? -1 : 1,
        );
    return (
        <div className="page">
            <div className="page-head" style={teamStyle(team.key)}>
                <div>
                    <h1 className="team-title">
                        <i className="dot big" aria-hidden="true" /> {team.name[prefs.locale]}
                    </h1>
                    <span className="page-meta">{team.description[prefs.locale]}</span>
                </div>
                <div className="page-actions">
                    {can("member.create") && (
                        <Btn onClick={() => go(`/team/${team.key}/settings`)}>
                            <Pencil size={13} /> {t("editTeam")}
                        </Btn>
                    )}
                    {can("member.create") && (
                        <Btn variant="primary" onClick={() => go(`/team/new?team=${team.key}`)}>
                            <UserPlus size={14} /> {t("newMember")}
                        </Btn>
                    )}
                </div>
            </div>
            <Tabs
                label={t("members")}
                items={[
                    {
                        key: "active",
                        label: t("active"),
                        count: all.filter(m => !m.retiredAt).length,
                    },
                    {
                        key: "retired",
                        label: t("retired"),
                        count: all.filter(m => m.retiredAt).length,
                    },
                ]}
                value={tab}
                onChange={k => go(`/team/${team.key}${k === "active" ? "" : "?tab=retired"}`)}
            />
            <div className="member-grid">
                {rows.map(m => (
                    <div key={m.id} className="member-card">
                        <button
                            type="button"
                            className="member-main"
                            onClick={() => go(`/team/${team.key}/${m.id}`)}
                        >
                            <Avatar src={m.imageUrl} name={m.name} size={44} />
                            <span>
                                <strong>{m.name}</strong>
                                <small>{m.title}</small>
                            </span>
                            {m.roleKey === "lead" && <Badge tone="info">{t("lead")}</Badge>}
                        </button>
                        {can("member.retire") && (
                            <button
                                type="button"
                                className="icon-btn"
                                aria-label={`${m.retiredAt ? t("restore") : t("retire")} ${m.name}`}
                                title={m.retiredAt ? t("restore") : t("retire")}
                                onClick={() =>
                                    confirm({
                                        title: `${m.retiredAt ? t("restore") : t("retire")} · ${m.name}`,
                                        confirm: m.retiredAt ? t("restore") : t("retire"),
                                        danger: !m.retiredAt,
                                        action: () => {
                                            setRetired(m.id, !m.retiredAt);
                                            toast(t("applied"));
                                        },
                                    })
                                }
                            >
                                {m.retiredAt ? <UserPlus size={14} /> : <UserMinus size={14} />}
                            </button>
                        )}
                    </div>
                ))}
                {!rows.length && <Empty>{t("none")}</Empty>}
            </div>
        </div>
    );
}

export function TeamSettings({ team }: { team?: Team }) {
    const { t, data, saveTeam, deleteTeam } = useStore();
    const { go, toast, confirm, setDirty } = useNav();
    const isNew = !team;
    const [draft, setDraft] = useState<Team>(
        () =>
            team ?? {
                key: "",
                name: { en: "", fr: "" },
                description: { en: "", fr: "" },
                builtIn: false,
            },
    );
    const [errors, setErrors] = useState<Errors>({});
    useEffect(() => () => setDirty(false), [setDirty]);
    const active = data.members.filter(m => m.teamKey === draft.key && !m.retiredAt).length;
    const set = (
        path: "key" | "name.en" | "name.fr" | "description.en" | "description.fr",
        v: string,
    ) => {
        setDirty(true);
        setDraft(d => {
            if (path === "key") return { ...d, key: v.toLowerCase() };
            const [group, l] = path.split(".") as ["name" | "description", "en" | "fr"];
            return { ...d, [group]: { ...d[group], [l]: v } };
        });
    };
    const err = (k: string) => errorText(t, errors[k]);
    return (
        <div className="page">
            <div className="page-head">
                <h1>{isNew ? t("newTeam") : t("editTeam")}</h1>
                {!isNew && !draft.builtIn && (
                    <Btn
                        variant="danger"
                        disabled={active > 0}
                        title={active > 0 ? `${active} ${t("active")}` : undefined}
                        onClick={() =>
                            confirm({
                                title: t("deleteTeam"),
                                confirm: t("delete"),
                                danger: true,
                                action: () => {
                                    setDirty(false);
                                    deleteTeam(draft.key);
                                    go("/team");
                                },
                            })
                        }
                    >
                        <Trash2 size={13} /> {t("deleteTeam")}
                    </Btn>
                )}
            </div>
            <form
                className="form"
                noValidate
                onSubmit={e => {
                    e.preventDefault();
                    const next = validateTeam(draft, data.teams, isNew);
                    setErrors(next);
                    if (Object.keys(next).length) return;
                    saveTeam(draft, isNew);
                    setDirty(false);
                    toast(t("applied"));
                    go(`/team/${draft.key}`);
                }}
            >
                <Panel>
                    <div className="fields">
                        <Field label={t("teamName")} error={err("name.en")}>
                            {id => (
                                <TextInput
                                    id={id}
                                    value={draft.name.en}
                                    onChange={v => set("name.en", v)}
                                />
                            )}
                        </Field>
                        <Field label={t("nameFr")} error={err("name.fr")}>
                            {id => (
                                <TextInput
                                    id={id}
                                    value={draft.name.fr}
                                    onChange={v => set("name.fr", v)}
                                />
                            )}
                        </Field>
                        <Field label={t("teamKeyHint")} error={err("key")}>
                            {id => (
                                <TextInput
                                    id={id}
                                    value={draft.key}
                                    disabled={!isNew}
                                    placeholder="design"
                                    onChange={v => set("key", v)}
                                />
                            )}
                        </Field>
                        <span className="field preview-swatch">
                            <Swatch slot={slotFor(draft.key || "x", TEAM_SLOT)}>
                                {draft.name.en || "—"}
                            </Swatch>
                        </span>
                        <Field label={t("description")} wide>
                            {id => (
                                <TextInput
                                    id={id}
                                    value={draft.description.en}
                                    onChange={v => set("description.en", v)}
                                />
                            )}
                        </Field>
                        <Field label={t("descriptionFr")} wide>
                            {id => (
                                <TextInput
                                    id={id}
                                    value={draft.description.fr}
                                    onChange={v => set("description.fr", v)}
                                />
                            )}
                        </Field>
                    </div>
                </Panel>
                <div className="savebar">
                    <span />
                    <Btn onClick={() => go(isNew ? "/team" : `/team/${draft.key}`)}>
                        {t("cancel")}
                    </Btn>
                    <Btn type="submit" variant="primary">
                        {t("save")}
                    </Btn>
                </div>
            </form>
        </div>
    );
}

export function MemberForm({ member, teamKey }: { member?: Member; teamKey?: string }) {
    const { t, data, prefs, mode, save } = useStore();
    const { go, setDirty, toast } = useNav();
    const isNew = !member;
    const original = useMemo(
        () => member ?? blankMember(teamKey ?? data.teams[0]?.key ?? "development"),
        [member, teamKey, data.teams],
    );
    const [draft, setDraft] = useState<Member>(() => structuredClone(original));
    const [errors, setErrors] = useState<Errors>({});
    const subject = { kind: "member" as const, id: original.id, teamKey: original.teamKey };
    const m = mode("member", isNew ? "create" : "update", subject);
    const readOnly = m === "denied";
    const dirty =
        Object.keys(
            diff(
                original as unknown as Record<string, unknown>,
                draft as unknown as Record<string, unknown>,
            ),
        ).length > 0;
    const pending =
        !isNew &&
        data.changeRequests.some(c => c.entityId === original.id && c.status === "pending");
    useEffect(() => setDirty(dirty), [dirty, setDirty]);
    useEffect(() => () => setDirty(false), [setDirty]);
    const submit = (asDraft: boolean) => {
        const next = asDraft ? {} : validateMember(draft, data.members);
        setErrors(next);
        if (Object.keys(next).length) return;
        const result = save("member", draft, isNew, draft.name, { draft: asDraft });
        setDirty(false);
        toast(asDraft ? t("draftSaved") : result === "request" ? t("requestSent") : t("applied"));
        go(result === "request" ? "/permission?tab=mine" : `/team/${draft.teamKey}`);
    };
    return (
        <div className="page">
            <div className="record-head">
                <Avatar src={draft.imageUrl} name={draft.name || "?"} size={56} />
                <div>
                    <h1>{isNew ? t("newMember") : original.name}</h1>
                    <div className="meta-row">
                        <Swatch slot={slotFor(draft.teamKey, TEAM_SLOT)}>
                            {data.teams.find(x => x.key === draft.teamKey)?.name[prefs.locale]}
                        </Swatch>
                        {!isNew && <span>{original.title}</span>}
                        {original.retiredAt && <Badge tone="muted">{t("retired")}</Badge>}
                        {pending && <Badge tone="warn">{t("editPending")}</Badge>}
                    </div>
                </div>
            </div>
            <form
                className="form"
                noValidate
                onSubmit={e => {
                    e.preventDefault();
                    submit(false);
                }}
            >
                <fieldset disabled={readOnly} className="form-grid">
                    <MemberFields
                        draft={draft}
                        setDraft={setDraft}
                        errors={errors}
                        lockRole={m === "request"}
                    />
                </fieldset>
                {!readOnly && (
                    <div className="savebar">
                        <span className={dirty ? "dirty" : ""}>{dirty ? t("unsaved") : ""}</span>
                        <Btn onClick={() => go(`/team/${original.teamKey}`)}>{t("cancel")}</Btn>
                        {m === "request" && (
                            <Btn
                                disabled={(!dirty && !isNew) || pending}
                                onClick={() => submit(true)}
                            >
                                {t("saveDraft")}
                            </Btn>
                        )}
                        <Btn
                            type="submit"
                            variant="primary"
                            disabled={(!dirty && !isNew) || (pending && m === "request")}
                        >
                            {m === "request" ? t("submitRequest") : t("save")}
                        </Btn>
                    </div>
                )}
            </form>
        </div>
    );
}

/** Member profile fields shared by the member page and the request Edit modal (issue #437). */
export function MemberFields({
    draft,
    setDraft,
    errors,
    lockRole,
}: {
    draft: Member;
    setDraft: React.Dispatch<React.SetStateAction<Member>>;
    errors: Errors;
    lockRole: boolean;
}) {
    const { t, data, prefs } = useStore();
    const set = <K extends keyof Member>(k: K, v: Member[K]) => setDraft(d => ({ ...d, [k]: v }));
    const err = (k: string) => errorText(t, errors[k]);
    const url = (k: "linkedinUrl" | "githubUrl" | "portfolioUrl", name: string) => (
        <Field label={`${name} · ${t("optional")}`} error={err(k)}>
            {id => (
                <TextInput
                    id={id}
                    type="url"
                    value={draft[k] ?? ""}
                    onChange={v => set(k, v || null)}
                />
            )}
        </Field>
    );
    return (
        <>
            <Panel title={t("details")}>
                <div className="fields">
                    <Field label={t("name")} error={err("name")}>
                        {id => (
                            <TextInput id={id} value={draft.name} onChange={v => set("name", v)} />
                        )}
                    </Field>
                    <Field label={t("publicTitle")} error={err("title")}>
                        {id => (
                            <TextInput
                                id={id}
                                value={draft.title}
                                placeholder="Events Coordinator"
                                onChange={v => set("title", v)}
                            />
                        )}
                    </Field>
                    <Field label={t("team")}>
                        {id => (
                            <Select
                                id={id}
                                value={draft.teamKey}
                                disabled={lockRole}
                                onChange={v => set("teamKey", v)}
                                options={data.teams.map(x => [x.key, x.name[prefs.locale]])}
                            />
                        )}
                    </Field>
                    <Field label={t("role")}>
                        {id => (
                            <Select
                                id={id}
                                value={draft.roleKey}
                                disabled={lockRole}
                                onChange={v => set("roleKey", v as Member["roleKey"])}
                                options={[
                                    ["lead", t("lead")],
                                    ["member", t("member")],
                                ]}
                            />
                        )}
                    </Field>
                    <Field label={t("photo")} error={err("imageUrl")} wide>
                        {id => (
                            <TextInput
                                id={id}
                                type="url"
                                value={draft.imageUrl}
                                onChange={v => set("imageUrl", v)}
                            />
                        )}
                    </Field>
                </div>
            </Panel>
            <Panel title={t("links")}>
                <div className="fields one">
                    {url("linkedinUrl", "LinkedIn")}
                    {url("githubUrl", "GitHub")}
                    {url("portfolioUrl", "Portfolio")}
                    <Field label={`${t("email")} · ${t("optional")}`} error={err("email")}>
                        {id => (
                            <TextInput
                                id={id}
                                type="email"
                                value={draft.email ?? ""}
                                onChange={v => set("email", v || null)}
                            />
                        )}
                    </Field>
                    <Field label={`Discord ID · ${t("optional")}`}>
                        {id => (
                            <TextInput
                                id={id}
                                value={draft.discordId ?? ""}
                                onChange={v => set("discordId", v || null)}
                            />
                        )}
                    </Field>
                </div>
            </Panel>
        </>
    );
}
