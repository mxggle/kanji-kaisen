"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import Link from "next/link";
import { entries, entryPath, home } from "@/lib/hanzi";
import styles from "./kanji.module.css";

export function ZhNote({ char, relation, summary, children, className }: { char: string; relation: string; summary: string; children: ReactNode; className?: string }) {
    const opened = useRef(false);
    const entry = entries.find(item => item.anchor === char);

    const onToggle = (e: React.SyntheticEvent<HTMLDetailsElement>) => {
        if (!e.currentTarget.open || opened.current) return;
        opened.current = true;
        trackEvent("zh_note_opened", { kanji: char, relation });
    };

    return (
        // Its rules are painted in as it scrolls in (brush follows the existing lines);
        // it opens and closes to its height (styles.zh).
        <details onToggle={onToggle} data-reveal="brush" className={cn("group border-y border-line", styles.zh, className)}>
            <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center gap-x-3.5 gap-y-1 py-3 text-[15px] text-ink [&::-webkit-details-marker]:hidden">
                <span lang="ja" aria-hidden className="font-jp text-lg font-extrabold">
                    中
                </span>
                <span className="font-bold">In Chinese</span>
                <span className="min-w-0 text-sm text-ink-2 max-sm:order-last max-sm:basis-full">{summary}</span>
                <span aria-hidden className="ml-auto text-sm text-ink-3">
                    <span className="group-open:hidden">Show</span>
                    <span className="hidden group-open:inline">Hide</span>
                </span>
            </summary>
            <div className="flex max-w-3xl flex-col gap-4 pb-5 text-sm leading-relaxed text-ink-2">
                {children}
                <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
                    <Link className="font-bold text-ink underline underline-offset-4" href={entry ? entryPath(entry.simplified, "simplified") : home("simplified")}>
                        {entry ? "Learn " + entry.simplified + " in Chinese" : "Explore the Chinese gallery"}
                    </Link>
                    {!entry && <span>This character is outside the 137-character Chinese collection.</span>}
                </div>
            </div>
        </details>
    );
}
