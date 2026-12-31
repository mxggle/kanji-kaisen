"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Check } from "lucide-react";
import { useEffect, useRef } from "react";
import { edition, entries, scripts, switchPath, title, type Script } from "@/lib/hanzi";
import { peekHeader } from "./useTuckedHeader";

/** Real links also work before hydration. Resolve the live hash on activation:
 * arrow navigation on the wall can be slightly ahead of the address bar.
 * `compact` shortens the label on phones, where atlas pages also show their path. */
export function EditionMenu({ compact = false }: { compact?: boolean }) {
    const path = usePathname();
    // Read request parameters only on routes that render against a request.
    // Static galleries and detail pages keep their full pre-rendered menus.
    const queryPage = path === "/search" || (edition(path) && /\/(search|practice)$/.test(path));
    return queryPage ? <RequestMenu path={path} compact={compact} /> : <Menu path={path} compact={compact} />;
}

function RequestMenu({ path, compact }: { path: string; compact: boolean }) {
    const query = useSearchParams();
    return <Menu path={path} query={query.toString()} compact={compact} />;
}

function Menu({ path, query = "", compact }: { path: string; query?: string; compact: boolean }) {
    const router = useRouter();
    const current = edition(path);
    const menu = useRef<HTMLDetailsElement>(null);
    useEffect(() => {
        const el = menu.current!;
        const dismiss = (e: Event) => {
            if (!el.contains(e.target as Node)) el.open = false;
        };
        document.addEventListener("pointerdown", dismiss);
        document.addEventListener("focusin", dismiss);
        return () => {
            document.removeEventListener("pointerdown", dismiss);
            document.removeEventListener("focusin", dismiss);
        };
    }, []);

    function destination(target?: Script) {
        const wall = document.querySelector<HTMLElement>("[data-gallery][data-view=one]");
        const hash = wall ? entries[Number(wall.dataset.index)]?.anchor : location.hash;
        return switchPath(path, target, hash, location.search);
    }

    return (
        <details ref={menu} className="group relative" onKeyDown={e => {
            if (e.key === "Escape" && e.currentTarget.open) {
                e.preventDefault();
                e.currentTarget.open = false;
                e.currentTarget.querySelector("summary")?.focus();
            }
        }} onToggle={e => {
            if (e.currentTarget.open) {
                e.currentTarget.querySelectorAll("a").forEach(a => {
                    a.href = destination(a.dataset.script as Script | undefined);
                });
            }
        }}>
            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-1 rounded-lg px-2 text-sm font-bold text-ink-2 hover:text-ink [&::-webkit-details-marker]:hidden">
                <span className={compact ? "max-sm:sr-only" : "max-[359px]:sr-only"}>{current ? "Chinese" : "Japanese"}</span>
                <span aria-hidden className={compact ? "sm:hidden" : "min-[360px]:hidden"}>{current ? "ZH" : "JA"}</span>
                {current && <span className="hidden text-xs font-normal text-ink-3 xl:inline">· {title(current)}</span>}
                <ChevronDown aria-hidden size={14} className="group-open:rotate-180" />
            </summary>
            <nav aria-label="Writing system" className="absolute top-full left-1/2 z-40 w-56 -translate-x-1/2 rounded-2xl border border-line-2 bg-card p-2 shadow-xl max-sm:translate-x-[-44%]">
                {[undefined, ...scripts].map(script => (
                    <a key={script ?? "ja"} data-script={script} href={switchPath(path, script, "", query)}
                        aria-current={script === current ? "true" : undefined}
                        className="flex min-h-12 items-center gap-2 rounded-xl px-3 text-sm text-ink-2 hover:bg-raise aria-current:bg-raise aria-current:text-ink"
                        onClick={e => {
                            if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button) return;
                            e.preventDefault();
                            menu.current!.open = false;
                            if (script === current) return;
                            const href = destination(script);
                            window.dispatchEvent(new CustomEvent("kk:edition", { detail: href }));
                            peekHeader(false);
                            router.push(href);
                        }}>
                        <span lang={script ? script === "simplified" ? "zh-Hans" : "zh-Hant" : "ja"} className={script ? "text-lg" : "font-jp text-lg"} aria-hidden>{script ? script === "simplified" ? "马" : "馬" : "日"}</span>
                        {script ? "Chinese" : "Japanese"}
                        {script && <span className="text-xs text-ink-3">{title(script)}</span>}
                        {script === current && <Check size={15} className="ml-auto" aria-hidden />}
                    </a>
                ))}
            </nav>
        </details>
    );
}
