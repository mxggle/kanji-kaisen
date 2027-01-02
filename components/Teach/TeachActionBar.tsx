"use client";

import { useEffect, useState, type RefObject } from "react";
import { Eye, Pencil, Printer } from "lucide-react";
import { ActionBar } from "@/components/ui/ActionBar";
import { Button, buttonClass } from "@/components/ui/Button";

interface TeachActionBarProps {
    /** Undefined until the page knows its set. */
    printHref?: string;
    example: boolean;
    /** The output side of the page; while it is on screen, Preview becomes Edit set. */
    outputRef: RefObject<HTMLElement | null>;
    onPreview: () => void;
    onEdit: () => void;
}

/** Phones and tablets: Print, and a way between the form and the sheet, pinned above the tab bar. */
export function TeachActionBar({ printHref, example, outputRef, onPreview, onEdit }: TeachActionBarProps) {
    const [atOutput, setAtOutput] = useState(false);

    useEffect(() => {
        const output = outputRef.current;
        if (!output) return;
        // "On screen" once it reaches the middle of the window.
        const io = new IntersectionObserver(([entry]) => setAtOutput(entry.isIntersecting), { rootMargin: "-50% 0px -50% 0px" });
        io.observe(output);
        return () => io.disconnect();
    }, [outputRef]);

    return (
        <ActionBar label="Worksheet actions">
            <a href={printHref} target="_blank" rel="noopener" aria-disabled={!printHref} className={buttonClass({ variant: "primary" })}>
                <Printer aria-hidden /> {example ? "Print example" : "Print sheet"}
            </a>
            <Button onClick={atOutput ? onEdit : onPreview}>
                {atOutput ? <Pencil aria-hidden /> : <Eye aria-hidden />} {atOutput ? "Edit set" : "Preview"}
            </Button>
        </ActionBar>
    );
}
