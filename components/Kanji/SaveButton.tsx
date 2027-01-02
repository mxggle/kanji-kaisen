"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import { useStudyStore, useStudyStoreHydrated } from "@/lib/study-store";
import { Button, type ButtonSize } from "@/components/ui/Button";
import styles from "./kanji.module.css";

/**
 * Save to My list (lib/study-store). A secondary button, or an icon button for
 * the phone action bar; the pressed state shows as a solid ink border. Fires
 * `kanji_saved` like the old StudyControls.
 */
export function SaveButton({ char, size = "lg", iconOnly = false, className }: { char: string; size?: ButtonSize; iconOnly?: boolean; className?: string }) {
    const hydrated = useStudyStoreHydrated();
    const entry = useStudyStore((state) => state.entries[char]);
    const toggle = useStudyStore((state) => state.toggle);
    const saved = hydrated && Boolean(entry);
    // Bumped on each press, so the icon that changed animates: saving presses
    // the mark like a seal, unsaving swaps it back with a short fade.
    const [pressed, setPressed] = useState(0);

    // The icon alone doesn't say where a kanji went: a line above the bar does, for a few seconds.
    const [told, setTold] = useState<"saved" | "removed" | null>(null);
    useEffect(() => {
        if (!told) return;
        const timer = setTimeout(() => setTold(null), 4000);
        return () => clearTimeout(timer);
    }, [told, pressed]);

    const onClick = () => {
        if (!hydrated) return;
        setPressed((n) => n + 1);
        toggle(char);
        if (iconOnly) setTold(saved ? "removed" : "saved");
        trackEvent("kanji_saved", { kanji: char, saved: !saved, source: "kanji_page" });
    };

    const button = (
        <Button
            size={size}
            iconOnly={iconOnly}
            onClick={onClick}
            aria-pressed={saved}
            aria-label={iconOnly ? `Save ${char} to My list` : undefined}
            className={cn(saved && "border-ink", styles.press, className)}
        >
            {saved ? (
                <BookmarkCheck key={`saved-${pressed}`} aria-hidden className={pressed ? styles.stamp : undefined} />
            ) : (
                <Bookmark key={`save-${pressed}`} aria-hidden className={pressed ? styles.fadeIn : undefined} />
            )}
            {!iconOnly && (
                // The name stays "Save 休 to My list"; aria-pressed carries the state.
                <span>
                    Save<span aria-hidden>{saved ? "d" : ""}</span>
                    <span className="sr-only"> {char} to My list</span>
                </span>
            )}
        </Button>
    );
    if (!iconOnly) return button;
    return (
        <>
            {button}
            <div role="status" className="pointer-events-none absolute inset-x-4 bottom-full mb-3 flex justify-center">
                {told && (
                    <p key={pressed} data-enter="fade" className="pointer-events-auto flex items-center gap-3 rounded-full border border-line-2 bg-card px-5 text-sm leading-[44px] text-ink">
                        {told === "saved" ? `Saved ${char} to My list` : `Removed ${char} from My list`}
                        {told === "saved" && (
                            <Link href="/my-list" className="underline decoration-line-2 underline-offset-4">
                                Open
                            </Link>
                        )}
                    </p>
                )}
            </div>
        </>
    );
}
