/**
 * [INPUT]: depends on useEffect/useState/useCallback from react.
 * [OUTPUT]: useHashRoute(blocked?) → { path, segments, go, back, canGoBack }; parentOf(path).
 * [POS]: client routing for the static export. Hash paths keep deep links and the browser
 *        Back button working without a server. Shell reads segments to draw the breadcrumb.
 *        `blocked(next)` runs on every hash change, including browser Back: when it returns
 *        true the old hash is put back, so unsaved edits survive until the user confirms.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { useCallback, useEffect, useRef, useState } from "react";

const read = () => (typeof window === "undefined" ? "/" : window.location.hash.slice(1) || "/");

export function parentOf(path: string): string {
    const parts = path.split("/").filter(Boolean);
    return parts.length <= 1 ? "/" : `/${parts.slice(0, -1).join("/")}`;
}

const base = (p: string) => p.split("?")[0] ?? p;

export function useHashRoute(blocked?: (next: string) => boolean) {
    const [path, setPath] = useState("/");
    const stack = useRef<string[]>([]);
    const blockedRef = useRef(blocked);
    blockedRef.current = blocked;

    useEffect(() => {
        const first = read();
        stack.current = [first];
        setPath(first);
        const onChange = () => {
            const next = read();
            const s = stack.current;
            const prev = s.at(-1) ?? "/";
            if (next !== prev && blockedRef.current?.(next)) {
                window.history.pushState(null, "", `#${prev}`);
                return;
            }
            if (s.at(-2) === next) s.pop();
            else if (s.at(-1) !== next) s.push(next);
            setPath(next);
            // Opening or closing a request modal keeps the list where it was.
            if (!(base(next).startsWith("/permission") && base(prev).startsWith("/permission")))
                window.scrollTo({ top: 0 });
        };
        window.addEventListener("hashchange", onChange);
        return () => window.removeEventListener("hashchange", onChange);
    }, []);

    const go = useCallback((next: string) => {
        if (next === read()) return;
        window.location.hash = next;
    }, []);

    const back = useCallback(() => {
        if (stack.current.length > 1) window.history.back();
        else window.location.hash = parentOf(read());
    }, []);

    const segments = path.split("/").filter(Boolean);
    return { path, segments, go, back, canGoBack: path !== "/" };
}
