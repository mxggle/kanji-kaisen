import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { getThemeColor } from "@/lib/atlas/categories";
import { RadicalSeal } from "@/components/ui/RadicalSeal";
import { HeaderPath } from "./HeaderPath";

/** What sits before a step's label: the theme's dot, the radical's seal, or the kanji. */
export type PathMark =
    | { kind: "dot"; category: string }
    | { kind: "seal"; char: string; category?: string | null; chars?: string }
    | { kind: "glyph"; char: string };

export interface PathStep {
    label: string;
    /** Shorter label for the phone header ("Body" for "Human Body & People"). */
    short?: string;
    /** Omitted on the last step (the current page). */
    href?: string;
    mark?: PathMark;
}

export interface PathNeighbour {
    href: string;
    /** The glyph shown (体). */
    glyph: string;
    /** Accessible name, e.g. "Previous in 亻: 体 body". */
    label: string;
}

interface AtlasPathProps {
    /** The steps after "Learn": theme › radical › kanji, the last one current. */
    steps: PathStep[];
    /** The previous and next item in the same parent. */
    prev?: PathNeighbour | null;
    next?: PathNeighbour | null;
    /** Phones show the path in the header; false keeps it out (demos). */
    inHeader?: boolean;
    /** A text link on the right instead of ‹ › neighbours (theme pages: "All ten themes"). */
    more?: { href: string; label: string };
    className?: string;
}

function Mark({ mark, compact }: { mark: PathMark; compact?: boolean }) {
    if (mark.kind === "dot") {
        return <span aria-hidden className="size-2 flex-none rounded-full bg-c" style={{ "--tc": getThemeColor(mark.category) } as CSSProperties} />;
    }
    if (mark.kind === "seal") {
        return <RadicalSeal char={mark.char} size="sm" category={mark.category} chars={mark.chars} orbClassName={compact ? "size-[22px] text-xs" : undefined} className="flex-none" />;
    }
    return (
        <span lang="ja" className="font-jp font-extrabold text-ink">
            {mark.char}
        </span>
    );
}

function Step({ step, compact }: { step: PathStep; compact?: boolean }) {
    const label = compact ? (step.short ?? step.label) : step.label;
    // On phones the current kanji shows as its glyph alone, and the steps above it
    // as their marks: there is no room for the names beside the header's buttons.
    const glyphOnly = compact && !step.href && step.mark?.kind === "glyph";
    const body: ReactNode = (
        <>
            {step.mark && <Mark mark={step.mark} compact={compact} />}
            {!glyphOnly && <span className={cn("min-w-0 truncate", compact && step.href && "max-sm:sr-only", compact && !step.href && step.mark?.kind === "seal" && "max-[413px]:sr-only")}>{label}</span>}
        </>
    );
    // The phone header clips overflow, so its focus ring sits inside the link.
    const cls = cn("inline-flex min-w-0 items-center", compact ? "gap-[5px] rounded-md focus-visible:outline-offset-[-2px]" : "gap-1.5");
    if (step.href) {
        return (
            <Link href={step.href} className={cn(cls, "transition-colors hover:text-ink")}>
                {body}
            </Link>
        );
    }
    return (
        <span aria-current="page" className={cn(cls, "text-ink", (!compact || glyphOnly) && "flex-none")}>
            {body}
        </span>
    );
}

/** A pill link on the right (neighbours, "All ten themes"): it answers hover with a fill and a press with a dip. */
const PILL =
    "group/pill inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-ink-2 transition-[color,background-color,transform] duration-(--dur-micro) ease-(--ease-out) hover:bg-card hover:text-ink active:scale-[.97] motion-reduce:transition-none";

/** The ‹ › arrow leans the way the link goes. */
const ARROW = "transition-transform duration-(--dur-ui) ease-(--ease-out) motion-reduce:transition-none";

const SEP = (
    <span aria-hidden className="flex-none opacity-55">
        ›
    </span>
);

/**
 * Learn › theme › radical › kanji, with ‹ › neighbours on the right. Every
 * atlas page (theme, radical, kanji) shows it; on phones it moves into the
 * header. Server-safe.
 *
 * Motion: it fades in first, before the plate's entrance (and again in the
 * phone header whenever a page puts it there).
 */
export function AtlasPath({ steps, prev, next, more, inHeader = true, className }: AtlasPathProps) {
    return (
        <>
            <nav aria-label="Atlas path" data-enter="fade" className={cn("hidden min-h-14 flex-wrap items-center gap-2.5 py-3 text-sm text-ink-3 lg:flex", className)}>
                <Link href="/learn" className="transition-colors hover:text-ink">
                    Learn
                </Link>
                {steps.map((step, i) => (
                    <span key={i} className="contents">
                        {SEP}
                        <Step step={step} />
                    </span>
                ))}
                {more && (
                    <Link href={more.href} className={cn(PILL, "ml-auto")}>
                        {more.label}
                    </Link>
                )}
                {!more && (prev || next) && (
                    <span className="ml-auto flex items-center gap-1">
                        {prev && (
                            <Link href={prev.href} aria-label={prev.label} className={PILL}>
                                <span aria-hidden className={cn(ARROW, "group-hover/pill:-translate-x-0.5")}>
                                    ‹
                                </span>
                                <span lang="ja" aria-hidden className="font-jp font-extrabold">
                                    {prev.glyph}
                                </span>
                            </Link>
                        )}
                        {next && (
                            <Link href={next.href} aria-label={next.label} className={PILL}>
                                <span lang="ja" aria-hidden className="font-jp font-extrabold">
                                    {next.glyph}
                                </span>
                                <span aria-hidden className={cn(ARROW, "group-hover/pill:translate-x-0.5")}>
                                    ›
                                </span>
                            </Link>
                        )}
                    </span>
                )}
            </nav>
            {/* On phones the path sits in the header; keep the same top space below it. */}
            {inHeader && <div aria-hidden className="h-4 lg:hidden" />}
            {inHeader && (
                <HeaderPath>
                    <nav aria-label="Atlas path" data-enter="fade" className="flex min-w-0 items-center gap-1.5 overflow-hidden whitespace-nowrap text-[13px] text-ink-3">
                        {/* The narrowest phones drop steps from the left, so the current one is never cut off. */}
                        {steps.map((step, i) => {
                            const above = steps.length - 1 - i;
                            return (
                                <span key={i} className={cn("contents", above > 0 && "max-[359px]:hidden", above > 1 && "max-[374px]:hidden")}>
                                    <Step step={step} compact />
                                    {above > 0 && SEP}
                                </span>
                            );
                        })}
                    </nav>
                </HeaderPath>
            )}
        </>
    );
}
