"use client";
/**
 * [INPUT]: depends on useStore; widgetsFor (department scope) from @/lib/permissions;
 *          WIDGET_RENDER/WIDGET_TITLE from ./widgets.
 * [OUTPUT]: Dashboard: a per-member grid of widgets with Customize mode (add, remove, resize, reorder).
 * [POS]: the landing page after sign-in. Layout is saved per member (Data.layouts) and starts from
 *        the team default, so each role sees its own work first.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { ArrowDown, ArrowUp, Plus, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { Btn, Panel } from "@/components/ui";
import { widgetsFor } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import type { Layout, WidgetSize } from "@/lib/types";
import { WIDGET_RENDER, WIDGET_TITLE } from "./widgets";

export function Dashboard() {
    const { t, me, data, setLayout, resetLayout, prefs } = useStore();
    const [editing, setEditing] = useState(false);
    // Department scope: a widget outside this member's team never renders or appears in "Add".
    const allowed = widgetsFor(me, data.grants);
    const layout: Layout = ((me && data.layouts[me.id]) || []).filter(w => allowed.includes(w.id));
    const team = data.teams.find(x => x.key === me?.teamKey);
    const missing = allowed.filter(id => !layout.some(w => w.id === id));
    const update = (next: Layout) => setLayout(next);
    const move = (i: number, d: -1 | 1) => {
        const next = [...layout];
        const [item] = next.splice(i, 1);
        if (item) next.splice(i + d, 0, item);
        update(next);
    };

    return (
        <div className="page">
            <div className="page-head">
                <div>
                    <h1>{t("dashboard")}</h1>
                    <span className="page-meta">
                        {me?.name.split(" ")[0]} · {team?.name[prefs.locale]}
                    </span>
                </div>
                <div className="page-actions">
                    {editing && (
                        <>
                            <label className="add-widget">
                                <Plus size={13} />
                                <select
                                    aria-label={t("addWidget")}
                                    value=""
                                    onChange={e =>
                                        e.target.value &&
                                        update([
                                            ...layout,
                                            {
                                                id: e.target.value as Layout[number]["id"],
                                                size: "m",
                                            },
                                        ])
                                    }
                                >
                                    <option value="">{t("addWidget")}</option>
                                    {missing.map(id => (
                                        <option key={id} value={id}>
                                            {t(WIDGET_TITLE[id])}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <Btn size="sm" variant="ghost" onClick={resetLayout}>
                                <RotateCcw size={13} /> {t("reset")}
                            </Btn>
                        </>
                    )}
                    <Btn
                        size="sm"
                        variant={editing ? "primary" : "secondary"}
                        onClick={() => setEditing(e => !e)}
                    >
                        <SlidersHorizontal size={13} /> {editing ? t("done") : t("customize")}
                    </Btn>
                </div>
            </div>
            <div className={`widget-grid ${editing ? "editing" : ""}`}>
                {layout.map((w, i) => {
                    const Render = WIDGET_RENDER[w.id];
                    return (
                        <Panel
                            key={w.id}
                            className={`widget size-${w.size}`}
                            title={t(WIDGET_TITLE[w.id])}
                            actions={
                                editing && (
                                    <div className="widget-tools">
                                        {(["s", "m", "l"] as WidgetSize[]).map(s => (
                                            <button
                                                key={s}
                                                type="button"
                                                aria-pressed={w.size === s}
                                                aria-label={s}
                                                onClick={() =>
                                                    update(
                                                        layout.map((x, j) =>
                                                            j === i ? { ...x, size: s } : x,
                                                        ),
                                                    )
                                                }
                                            >
                                                {t(
                                                    s === "s"
                                                        ? "small"
                                                        : s === "m"
                                                          ? "medium"
                                                          : "large",
                                                )}
                                            </button>
                                        ))}
                                        <button
                                            type="button"
                                            aria-label={t("moveUp")}
                                            disabled={i === 0}
                                            onClick={() => move(i, -1)}
                                        >
                                            <ArrowUp size={12} />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={t("moveDown")}
                                            disabled={i === layout.length - 1}
                                            onClick={() => move(i, 1)}
                                        >
                                            <ArrowDown size={12} />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={t("remove")}
                                            onClick={() => update(layout.filter((_, j) => j !== i))}
                                        >
                                            <X size={12} />
                                        </button>
                                    </div>
                                )
                            }
                        >
                            <Render />
                        </Panel>
                    );
                })}
            </div>
        </div>
    );
}
