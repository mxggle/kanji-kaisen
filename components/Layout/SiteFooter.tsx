"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/lib/analytics";
import { edition, home } from "@/lib/hanzi";
import { RelatedTools } from "./RelatedTools";
import { Logo } from "./Logo";

const LINK = "transition-colors duration-(--dur-ui) hover:text-ink";

/**
 * One row: logo, About & credits, Settings, Send feedback, GitHub, and the data
 * credits. Not on the home page: the gallery fills the screen and has its own notes.
 */
export function SiteFooter() {
    const path = usePathname();
    const script = edition(path);
    if (path === home(script)) return null;
    if (script) return (
        <footer data-chrome className="mx-auto mt-12 flex w-full max-w-5xl flex-wrap items-center gap-5 border-t border-line px-6 py-8 text-sm text-ink-2 print:hidden">
            <Logo size="sm" href={home(script)} />
            <Link className={LINK} href={home(script) + "/sources"}>Sources and licences</Link>
            <span className="ml-auto">Built by <a className="underline" href="https://www.harrysui.me/">Harry</a></span>
        </footer>
    );
    return (
        <footer data-chrome className="mx-auto mt-12 w-full max-w-[1200px] px-4 sm:px-10 print:hidden">
            {/* Kanji pages have their own copy. Hidden, not left out: the 404 page is prerendered
                without its URL, so an unknown /kanji/… would otherwise fail to hydrate. */}
            <div className={path.startsWith("/kanji/") ? "hidden" : undefined}>
                <RelatedTools placement="footer" />
            </div>
            {/* Fades in quietly the first time it scrolls into view; it stays across page changes. */}
            <div data-reveal="fade" className="flex flex-wrap items-center gap-x-7 gap-y-4 border-t border-line pt-8 pb-12 text-sm text-ink-3">
                <Logo size="sm" />
                <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-7 gap-y-3">
                    <Link href="/about" className={LINK}>
                        About &amp; credits
                    </Link>
                    <Link href="/settings" className={LINK}>
                        Settings
                    </Link>
                    <a
                        href="https://kanjikaisen.featurebase.app/"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackEvent("feedback_clicked", { source: "footer" })}
                        className={LINK}
                    >
                        Send feedback
                    </a>
                    <a href="https://github.com/mxggle/kanji-kaisen" target="_blank" rel="noopener noreferrer" className={LINK}>
                        GitHub
                    </a>
                </nav>
                <p className="lg:ml-auto">Strokes: KanjiVG, CC BY-SA 3.0 · Words: Kanji alive, CC BY 4.0</p>
            </div>
        </footer>
    );
}
