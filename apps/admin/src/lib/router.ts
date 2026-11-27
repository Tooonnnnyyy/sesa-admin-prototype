/**
 * [INPUT]: depends on useEffect/useState/useCallback from react.
 * [OUTPUT]: useHashRoute() → { path, segments, go, back, canGoBack }; parentOf(path).
 * [POS]: client routing for the static export. Hash paths keep deep links and the browser
 *        Back button working without a server. Shell reads segments to draw the breadcrumb.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { useCallback, useEffect, useRef, useState } from "react";

const read = () => (typeof window === "undefined" ? "/" : window.location.hash.slice(1) || "/");

export function parentOf(path: string): string {
    const parts = path.split("/").filter(Boolean);
    return parts.length <= 1 ? "/" : `/${parts.slice(0, -1).join("/")}`;
}

export function useHashRoute(guard?: () => boolean) {
    const [path, setPath] = useState("/");
    const stack = useRef<string[]>([]);

    useEffect(() => {
        const first = read();
        stack.current = [first];
        setPath(first);
        const onChange = () => {
            const next = read();
            const s = stack.current;
            if (s.at(-2) === next) s.pop();
            else if (s.at(-1) !== next) s.push(next);
            setPath(next);
            window.scrollTo({ top: 0 });
        };
        window.addEventListener("hashchange", onChange);
        return () => window.removeEventListener("hashchange", onChange);
    }, []);

    const go = useCallback(
        (next: string) => {
            if (guard && !guard()) return;
            if (next === read()) return;
            window.location.hash = next;
        },
        [guard],
    );

    const back = useCallback(() => {
        if (guard && !guard()) return;
        if (stack.current.length > 1) window.history.back();
        else window.location.hash = parentOf(read());
    }, [guard]);

    const segments = path.split("/").filter(Boolean);
    return { path, segments, go, back, canGoBack: path !== "/" };
}
