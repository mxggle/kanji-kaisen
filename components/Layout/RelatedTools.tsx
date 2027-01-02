"use client";

import { useEffect, useRef } from "react";
import { trackEvent } from "@/lib/analytics";

const tools = [
    { name: "Nichijō", href: "https://nichijo.nihongo.day/en/", copy: "Learn Japanese words with illustrations." },
    { name: "Shadowing", href: "https://shadowing.nihongo.day/en#try", copy: "Listen to a Japanese story and repeat each line." },
    { name: "Captionary", href: "https://captionary.nihongo.day/", copy: "Study from YouTube with two lines of subtitles." },
    { name: "Katachi", href: "https://katachi.nihongo.day/", copy: "Practice Japanese conjugations." },
];

type Placement = "kanji" | "footer";

function Tool({ tool, placement }: { tool: typeof tools[number]; placement: Placement }) {
    const ref = useRef<HTMLAnchorElement>(null);
    const { name, href, copy } = tool;
    const url = new URL(href);
    url.search = new URLSearchParams({
        utm_source: "kanji_kaisen", utm_medium: "referral", utm_campaign: "nihongo_day", utm_content: placement,
    }).toString();

    useEffect(() => {
        if (!ref.current || !window.IntersectionObserver) return;
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.intersectionRatio >= 0.5)) {
                observer.disconnect();
                trackEvent("tool_impression", { name, placement });
            }
        }, { threshold: 0.5 });
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [name, placement]);

    return (
        <a ref={ref} href={url.href} target="_blank" rel="noopener noreferrer"
            onClick={() => trackEvent("tool_click", { name, placement })}
            className="group py-2 text-sm text-ink-2">
            <span className="block font-bold text-ink underline-offset-4 group-hover:underline">{name} ↗</span>
            {copy}
        </a>
    );
}

export function RelatedTools({ placement }: { placement: Placement }) {
    const study = placement === "kanji";
    return (
        <aside className="mt-12 border-t border-line py-6 print:hidden">
            <h2 className="text-sm font-bold text-ink-2">{study ? "Continue learning with Nihongo.day" : "More from Nihongo.day"}</h2>
            <div className={study ? "mt-2 grid gap-x-6 sm:grid-cols-2" : "mt-2 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-4"}>
                {tools.filter(t => !study || t.name === "Nichijō" || t.name === "Shadowing").map(tool =>
                    <Tool key={tool.name} tool={tool} placement={placement} />)}
            </div>
        </aside>
    );
}
