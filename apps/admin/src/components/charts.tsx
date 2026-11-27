"use client";
/**
 * [INPUT]: depends on useState from react.
 * [OUTPUT]: Columns (single-series time bars), Bars (categorical horizontal bars), Meter, ChartFrame.
 * [POS]: dependency-free SVG/HTML charts for dashboard widgets. Rules from the dataviz method:
 *        one axis, thin marks with rounded data-ends, 2px gaps, recessive grid, hover tooltip,
 *        a table view toggle, text in ink tokens while marks carry --slot-N identity colors.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { useState } from "react";

export type Datum = { key: string; label: string; value: number; slot?: number; note?: string };

export function ChartFrame({
    data,
    tableLabels,
    chart,
}: {
    data: Datum[];
    tableLabels: [string, string, string, string];
    chart: React.ReactNode;
}) {
    const [table, setTable] = useState(false);
    const [, , chartLabel, tableLabel] = tableLabels;
    return (
        <div className="chart-frame">
            <fieldset className="chart-toggle">
                <button type="button" aria-pressed={!table} onClick={() => setTable(false)}>
                    {chartLabel}
                </button>
                <button type="button" aria-pressed={table} onClick={() => setTable(true)}>
                    {tableLabel}
                </button>
            </fieldset>
            {table ? (
                <table className="mini-table">
                    <thead>
                        <tr>
                            <th>{tableLabels[0]}</th>
                            <th className="num">{tableLabels[1]}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map(d => (
                            <tr key={d.key}>
                                <td>{d.label}</td>
                                <td className="num">{d.value}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                chart
            )}
        </div>
    );
}

/** Vertical columns for a single series over time. The title names the series; no legend. */
export function Columns({ data, height = 140 }: { data: Datum[]; height?: number }) {
    const [hover, setHover] = useState<number | null>(null);
    const max = Math.max(1, ...data.map(d => d.value));
    const ticks = [0, Math.ceil(max / 2), max];
    const w = 100 / data.length;
    return (
        <div className="columns" style={{ height }}>
            <div className="grid">
                {ticks
                    .slice()
                    .reverse()
                    .map(t => (
                        <span key={t}>{t}</span>
                    ))}
            </div>
            <svg
                viewBox={`0 0 100 ${height}`}
                preserveAspectRatio="none"
                role="img"
                aria-label={data.map(d => `${d.label}: ${d.value}`).join(", ")}
            >
                {data.map((d, i) => {
                    const h = (d.value / max) * (height - 4);
                    return (
                        <rect
                            key={d.key}
                            className={`col ${hover === i ? "on" : ""}`}
                            x={i * w + w * 0.18}
                            y={height - h}
                            width={w * 0.64}
                            height={Math.max(h, d.value ? 2 : 0)}
                            rx={1.2}
                        />
                    );
                })}
            </svg>
            <div className="hit-row">
                {data.map((d, i) => (
                    <button
                        key={d.key}
                        type="button"
                        aria-label={`${d.note ?? d.label}: ${d.value}`}
                        onMouseEnter={() => setHover(i)}
                        onMouseLeave={() => setHover(null)}
                        onFocus={() => setHover(i)}
                        onBlur={() => setHover(null)}
                    />
                ))}
            </div>
            <div className="x-labels">
                {data.map((d, i) => (
                    <span key={d.key}>{i % 2 === 0 ? d.label : ""}</span>
                ))}
            </div>
            {hover !== null && data[hover] && (
                <div className="tip" style={{ left: `${(hover + 0.5) * w}%` }}>
                    <strong>{data[hover].value}</strong>
                    <span>{data[hover].note ?? data[hover].label}</span>
                </div>
            )}
        </div>
    );
}

/** Horizontal categorical bars, each direct-labeled; color follows the entity (slot). */
export function Bars({ data, onSelect }: { data: Datum[]; onSelect?: (key: string) => void }) {
    const max = Math.max(1, ...data.map(d => d.value));
    return (
        <ul className="bars">
            {data.map(d => (
                <li key={d.key}>
                    <button
                        type="button"
                        onClick={() => onSelect?.(d.key)}
                        disabled={!onSelect}
                        title={`${d.label}: ${d.value}`}
                    >
                        <span className="bar-label">{d.label}</span>
                        <span className="bar-track">
                            <span
                                className="bar-fill"
                                style={{
                                    width: `${(d.value / max) * 100}%`,
                                    background: `var(--slot-${d.slot ?? 1})`,
                                }}
                            />
                        </span>
                        <span className="bar-value">{d.value}</span>
                    </button>
                </li>
            ))}
        </ul>
    );
}

export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
    const pct = max ? Math.min(100, (value / max) * 100) : 0;
    return (
        <span className="meter" title={label}>
            <span
                className={`meter-fill ${pct >= 100 ? "full" : ""}`}
                style={{ width: `${pct}%` }}
            />
        </span>
    );
}
