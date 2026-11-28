"use client";
/**
 * [INPUT]: depends on createContext/useContext from react; ConfirmState, ToastOpts from ./ui.
 * [OUTPUT]: NavContext, useNav() → { go, back, setDirty, toast, confirm }.
 * [POS]: view-to-shell bridge. Views navigate, show a toast or ask for confirmation through it,
 *        so the unsaved-changes guard lives in one place (App).
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { createContext, useContext } from "react";
import type { ConfirmState, ToastOpts } from "./ui";

export type Nav = {
    go: (path: string) => void;
    back: () => void;
    setDirty: (dirty: boolean) => void;
    toast: (message: string, opts?: ToastOpts) => void;
    confirm: (state: NonNullable<ConfirmState>) => void;
};
export const NavContext = createContext<Nav | null>(null);
export function useNav(): Nav {
    const nav = useContext(NavContext);
    if (!nav) throw new Error("useNav outside NavContext");
    return nav;
}
