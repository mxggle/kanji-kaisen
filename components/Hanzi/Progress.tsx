"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { entries, entryPath, home, lang, progressKey, type Entry, type Script } from "@/lib/hanzi";

// A private set per Chinese script. The Japanese store and account sync never see it.
const volatile = new Map<string, string>();
const signal = "kk:hanzi-progress";

function read(key: string) {
    if (volatile.has(key)) return volatile.get(key)!;
    try { return localStorage.getItem(key) ?? ""; } catch { return ""; }
}
function subscribe(notify: () => void) {
    window.addEventListener(signal, notify);
    window.addEventListener("storage", notify);
    return () => {
        window.removeEventListener(signal, notify);
        window.removeEventListener("storage", notify);
    };
}
function useProgress(script: Script) {
    const key = progressKey(script);
    const raw = useSyncExternalStore(subscribe, () => read(key), () => "");
    const known = entries.filter(e => raw.includes(e[script]));
    function mark(char: string, state: boolean) {
        const set = new Set(read(key));
        if (state) set.add(char);
        else set.delete(char);
        const next = [...set].join("");
        try { localStorage.setItem(key, next); volatile.delete(key); } catch { volatile.set(key, next); }
        window.dispatchEvent(new Event(signal));
    }
    return { known, mark, temporary: volatile.has(key) };
}

export function Progress({ script }: { script: Script }) {
    const { known, temporary } = useProgress(script);
    const next = entries.find(e => !known.includes(e)) ?? entries[0];
    return (
        <div className="mt-8 rounded-2xl border border-line bg-card p-6">
            <div className="js-hanzi flex flex-wrap items-center justify-between gap-4">
                <p className="eyebrow">Your progress</p>
                <span className="text-sm text-ink-2">{known.length} of {entries.length} learned · {temporary ? "This visit" : "This browser"}</span>
            </div>
            <div className="js-hanzi mt-3 mb-7 h-1 overflow-hidden rounded-full bg-line">
                <div className="h-full bg-ink" style={{ width: `${100 * known.length / entries.length}%` }} />
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <Link className="action primary" href={entryPath(next[script], script)}>{known.length ? "Continue" : "Start with"} <span lang={lang(script)} className="ml-2 text-xl">{next[script]}</span></Link>
                <Link className="action" href={home(script) + "/practice"}>Practice recall</Link>
            </div>
        </div>
    );
}

export function Mark({ script, item }: { script: Script; item: Entry }) {
    const { known, mark, temporary } = useProgress(script);
    const learned = known.some(e => e.anchor === item.anchor);
    return (
        <div className="js-hanzi">
            <button type="button" className="action primary" aria-pressed={learned} onClick={() => mark(item[script], !learned)}>
                {learned ? "✓ Learned" : "Mark as learned"}
            </button>
            {temporary && <p className="mt-2 text-xs text-ink-2">Storage is unavailable. Progress lasts for this visit.</p>}
        </div>
    );
}
