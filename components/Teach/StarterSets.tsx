"use client";

import { Undo2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { STARTER_SETS, type StarterSet } from "./starters";
import { FOCUS } from "./ui";

interface StarterSetsProps {
    /** Id of the starter that is open now, untouched. */
    current?: string;
    onOpen: (starter: StarterSet) => void;
    /** Size of the visitor's own set that a starter replaced (0: none). */
    replacedCount: number;
    onRestore: () => void;
}

/** Ready-made sets above the builder: one tap fills it, so the worksheet is there to print. */
export function StarterSets({ current, onOpen, replacedCount, onRestore }: StarterSetsProps) {
    return (
        <section aria-labelledby="teach-starters" className="flex flex-col gap-3">
            <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <h2 id="teach-starters" className="type-label">
                    Start with a ready-made set
                </h2>
                {replacedCount > 0 && (
                    <Button size="sm" variant="quiet" onClick={onRestore} className="px-0">
                        <Undo2 aria-hidden /> Bring back my set ({replacedCount})
                    </Button>
                )}
            </div>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {STARTER_SETS.map((s) => (
                    <li key={s.id}>
                        <button
                            type="button"
                            aria-pressed={current === s.id}
                            onClick={() => onOpen(s)}
                            className={cn(
                                "group flex h-full w-full cursor-pointer flex-col gap-1.5 rounded-2xl border border-line bg-card px-4 py-3 text-left transition-[color,background-color,border-color,scale] hover:border-ink-3 active:scale-[.98] aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bg motion-reduce:active:scale-100",
                                FOCUS,
                            )}
                        >
                            <span lang="ja" aria-hidden className="font-jp text-[22px] font-extrabold leading-none">
                                {Array.from(s.chars).slice(0, 4).join("")}
                            </span>
                            <span className="text-sm leading-snug">
                                {s.title} <span className="text-ink-3 group-aria-pressed:text-bg">· {s.chars.length}</span>
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
