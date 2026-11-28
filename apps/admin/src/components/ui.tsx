"use client";
/**
 * [INPUT]: depends on @repo/ui Dialog primitives; lucide-react icons; STATUS_TONE from @/lib/model.
 * [OUTPUT]: Btn, Badge, Status, Tabs, Field/TextInput/Select/Area/Check, Avatar, Panel, Empty,
 *           Confirm, Swatch, Toast (tone + optional action button; ToastOpts/ToastState).
 * [POS]: the admin component kit. Views compose only these pieces so density, focus rings and
 *        tones stay identical everywhere (pattern borrowed from Astryx: one convention per part).
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@repo/ui/components/dialog";
import { AlertTriangle, Check, CircleDashed, CircleX, Clock, Info } from "lucide-react";
import { useId, useState } from "react";
import { STATUS_TONE, type Tone } from "@/lib/model";

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "ghost" | "danger";
    size?: "sm" | "md";
};
export function Btn({
    variant = "secondary",
    size = "md",
    className = "",
    type = "button",
    ...rest
}: BtnProps) {
    return <button type={type} className={`btn ${variant} ${size} ${className}`} {...rest} />;
}

const TONE_ICON: Record<Tone, React.ComponentType<{ size?: number }>> = {
    neutral: CircleDashed,
    info: Clock,
    good: Check,
    warn: AlertTriangle,
    critical: CircleX,
    muted: Info,
};
export function Badge({
    tone = "neutral",
    children,
    icon = false,
}: {
    tone?: Tone;
    children: React.ReactNode;
    icon?: boolean;
}) {
    const Icon = TONE_ICON[tone];
    return (
        <span className={`badge tone-${tone}`}>
            {icon && <Icon size={11} />}
            {children}
        </span>
    );
}
export function Status({ value, label }: { value: string; label: string }) {
    return (
        <Badge tone={STATUS_TONE[value] ?? "neutral"} icon>
            {label}
        </Badge>
    );
}

/** A colored identity chip: slot 1-8 from the validated categorical palette. */
export function Swatch({ slot, children }: { slot: number; children: React.ReactNode }) {
    return (
        <span className="swatch" style={{ "--c": `var(--slot-${slot})` } as React.CSSProperties}>
            {children}
        </span>
    );
}

export type TabItem = { key: string; label: string; count?: number; slot?: number };
export function Tabs({
    items,
    value,
    onChange,
    label,
    level = 2,
}: {
    items: TabItem[];
    value: string;
    onChange: (key: string) => void;
    label: string;
    level?: 2 | 3;
}) {
    return (
        <div className={`tabs level-${level}`} role="tablist" aria-label={label}>
            {items.map(item => (
                <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={value === item.key}
                    onClick={() => onChange(item.key)}
                    style={
                        item.slot
                            ? ({ "--c": `var(--slot-${item.slot})` } as React.CSSProperties)
                            : undefined
                    }
                    className={item.slot ? "has-slot" : undefined}
                >
                    {item.slot && <i className="dot" aria-hidden="true" />}
                    {item.label}
                    {item.count !== undefined && <span className="count">{item.count}</span>}
                </button>
            ))}
        </div>
    );
}

export function Field({
    label,
    error,
    children,
    wide = false,
}: {
    label: string;
    error?: string;
    children: (id: string) => React.ReactNode;
    wide?: boolean;
}) {
    const id = useId();
    return (
        <div className={`field ${wide ? "wide" : ""} ${error ? "invalid" : ""}`}>
            <label htmlFor={id}>{label}</label>
            {children(id)}
            {error && (
                <span className="field-error" role="alert">
                    {error}
                </span>
            )}
        </div>
    );
}

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
    value: string;
    onChange: (v: string) => void;
};
export function TextInput({ value, onChange, ...rest }: InputProps) {
    return (
        <input className="input" value={value} onChange={e => onChange(e.target.value)} {...rest} />
    );
}
export function Area({
    value,
    onChange,
    ...rest
}: Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value"> & {
    value: string;
    onChange: (v: string) => void;
}) {
    return (
        <textarea
            className="input"
            rows={4}
            value={value}
            onChange={e => onChange(e.target.value)}
            {...rest}
        />
    );
}
export function Select({
    value,
    onChange,
    options,
    ...rest
}: Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value"> & {
    value: string;
    onChange: (v: string) => void;
    options: [string, string][];
}) {
    return (
        <select className="input" value={value} onChange={e => onChange(e.target.value)} {...rest}>
            {options.map(([v, l]) => (
                <option key={v} value={v}>
                    {l}
                </option>
            ))}
        </select>
    );
}
export function Check2({
    checked,
    onChange,
    label,
    disabled,
}: {
    checked: boolean;
    onChange: (v: boolean) => void;
    label: string;
    disabled?: boolean;
}) {
    return (
        <label className={`check ${disabled ? "disabled" : ""}`}>
            <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={e => onChange(e.target.checked)}
            />
            <span>{label}</span>
        </label>
    );
}

export function Avatar({
    src,
    name,
    size = 28,
}: {
    src?: string | null;
    name: string;
    size?: number;
}) {
    const [failed, setFailed] = useState(false);
    const initials = name
        .split(" ")
        .map(p => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
    return src && !failed ? (
        <img
            className="avatar"
            src={src}
            alt=""
            width={size}
            height={size}
            style={{ width: size, height: size }}
            loading="lazy"
            onError={() => setFailed(true)}
        />
    ) : (
        <span className="avatar fallback" style={{ width: size, height: size }} aria-hidden="true">
            {initials}
        </span>
    );
}

export function Panel({
    title,
    actions,
    children,
    className = "",
}: {
    title?: React.ReactNode;
    actions?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <section className={`panel ${className}`}>
            {(title || actions) && (
                <header className="panel-head">
                    {title && <h2>{title}</h2>}
                    {actions && <div className="panel-actions">{actions}</div>}
                </header>
            )}
            {children}
        </section>
    );
}

export function Empty({ children }: { children: React.ReactNode }) {
    return <div className="empty">{children}</div>;
}

export type ConfirmState = {
    title: string;
    body?: string;
    confirm: string;
    danger?: boolean;
    action: () => void;
} | null;
export function Confirm({
    state,
    onClose,
    cancel,
}: {
    state: ConfirmState;
    onClose: () => void;
    cancel: string;
}) {
    return (
        <Dialog open={!!state} onOpenChange={open => !open && onClose()}>
            <DialogContent className="admin-dialog">
                <DialogTitle>{state?.title}</DialogTitle>
                <DialogDescription>{state?.body ?? ""}</DialogDescription>
                <div className="dialog-actions">
                    <Btn onClick={onClose}>{cancel}</Btn>
                    <Btn
                        variant={state?.danger ? "danger" : "primary"}
                        onClick={() => {
                            const action = state?.action;
                            onClose();
                            action?.();
                        }}
                    >
                        {state?.confirm}
                    </Btn>
                </div>
            </DialogContent>
        </Dialog>
    );
}

export type ToastOpts = {
    tone?: "good" | "warn" | "critical";
    action?: { label: string; run: () => void };
};
export type ToastState = ({ message: string } & ToastOpts) | null;
export function Toast({ state, onClose }: { state: ToastState; onClose: () => void }) {
    if (!state) return null;
    const tone = state.tone ?? "good";
    const Icon = tone === "good" ? Check : tone === "warn" ? AlertTriangle : CircleX;
    return (
        <output className={`toast ${tone}`}>
            <Icon size={14} />
            <span>{state.message}</span>
            {state.action && (
                <button
                    type="button"
                    className="toast-action"
                    onClick={() => {
                        const run = state.action?.run;
                        onClose();
                        run?.();
                    }}
                >
                    {state.action.label}
                </button>
            )}
            <button type="button" aria-label="Dismiss" onClick={onClose}>
                ×
            </button>
        </output>
    );
}
