"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useRef } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { entryPath, home, lang } from "@/lib/hanzi";
import { buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { startGallery } from "./engine";
import { learnPath } from "./learn-path";
import type { GalleryData } from "./types";
import s from "./gallery.module.css";

/** Without JS there is no canvas: the wall is a plain list of links. */
const NO_SCRIPT = `
header[data-tucked]{position:relative!important;transform:none!important}
header[data-tucked]>button{display:none!important}
[data-gallery]{height:auto!important;container-type:inline-size!important}
[data-gallery] [data-g="frame"]{position:relative!important}
[data-gallery] :is([data-g="canvas"],[data-g="slot"],[data-g="left"],[data-g="right"]),[data-gallery] [data-chromeless]{display:none!important}
[data-gallery] [data-g="wall"]{position:static!important;visibility:visible!important;opacity:1!important;display:flex;flex-wrap:wrap;justify-content:center;gap:20px;padding:40px 20px}
[data-gallery] [data-g="wall"] a{position:static!important;width:88px!important;height:auto!important}
[data-gallery] [data-g="wall"] a>span{opacity:1!important}
[data-gallery] [data-g="wall"] a>span:first-child{display:block!important}`;

/**
 * The home page: 137 kanji on an endless wall, flowing from oracle bone to
 * today, each of which opens on its own. Fills the screen
 * above the phone tab bar; the site header is tucked behind a handle. Names and
 * groups are off until the Labels switch turns them on.
 *
 * React renders this once; engine.ts moves everything after that, finding its
 * parts by data-g. Keep state out of here, or a re-render would undo its work.
 */
export function Gallery({ data }: { data: GalleryData }) {
    const root = useRef<HTMLElement>(null);
    const about = useRef<HTMLDialogElement>(null);
    const router = useRouter();

    useEffect(
        () =>
            startGallery(root.current!, data, {
                onLink: (href) => startTransition(() => router.push(href)),
                onPrefetch: (href) => router.prefetch(href),
                onEvent: trackEvent,
            }),
        [data, router],
    );

    const { script } = data;
    const language = lang(script);
    const noun = script ? "character" : "kanji";
    const first = data.kanji[0];
    const credit = (
        <>
            Built by{" "}
            <a href="https://www.harrysui.me/" target="_blank" rel="noopener noreferrer" className="text-ink underline underline-offset-4">
                Harry
            </a>
        </>
    );
    return (
        <section ref={root} data-gallery data-edition={script} data-view="wall" aria-label={script ? "Chinese character gallery" : "Kanji gallery"} className={s.gallery}>
            <noscript>
                <style>{NO_SCRIPT}</style>
                <p className="pt-6 text-center text-sm text-ink-2">{credit}</p>
            </noscript>
            <h1 className="sr-only">Kanji Kaisen · {data.kanji.length} {script ? "Chinese characters" : "kanji"} from oracle bone to today</h1>
            <div data-g="frame" className={s.frame}>
                <div data-g="slot" className={s.slot}>
                    <span data-g="plain" lang={language} aria-hidden className={s.plain}>
                        {first.char}
                    </span>
                </div>
                <canvas data-g="canvas" aria-hidden className={s.canvas} />

                <div data-g="wall" className={s.wall}>
                    {data.kanji.map((k) => (
                        <a key={k.char} href={entryPath(k.char, script)} draggable={false} className={s.tile}>
                            <span lang={language} className={s.tileGlyph}>
                                {k.char}
                            </span>
                            <span className="sr-only" lang={language}>
                                {k.char}
                            </span>{" "}
                            <span className={s.name}>{script && `${k.readings[0]} · `}{k.meaning}</span>
                        </a>
                    ))}
                </div>

                <button type="button" data-chromeless data-g="view-wall" className={s.back}>
                    Back to the wall
                    <X aria-hidden />
                </button>

                <div data-g="left" className={cn(s.side, s.left)}>
                    <p data-g="stage-jp" lang={language} className={s.stageJp}>
                        楷書
                    </p>
                    <p data-g="stage" className={s.stage}>
                        Today’s form
                    </p>
                    <p data-g="when" className={s.when}>
                        Brush and print
                    </p>
                    <div data-g="source" className={s.source} hidden>
                        <a data-g="source-link" target="_blank" rel="noopener noreferrer">
                            Source <span data-g="source-char" lang="zh-Hant" />
                            <ArrowUpRight size={13} aria-hidden />
                        </a>
                        <span data-g="source-ref" className={s.reference} />
                    </div>
                </div>

                <div data-g="right" aria-live="polite" className={cn(s.side, s.right)}>
                    <h2 data-g="meaning" className={s.meaning}>
                        {first.meaning}
                    </h2>
                    <p data-g="readings" lang={script ? "zh-Latn-pinyin" : "ja"} className={s.readings}>
                        {first.readings.join("　")}
                    </p>
                    <p data-g="facts" className={s.facts}>
                        {first.strokes} strokes, {script ? "Mandarin" : `JLPT ${first.jlpt}`}, {data.themes[first.theme].name}
                    </p>
                    <p data-g="origin" className={s.origin}>
                        {first.origin}
                    </p>
                    {/* Plain links: the engine moves their hrefs along and navigates through the router. */}
                    <div className={s.ways}>
                        <a data-g="open" href={learnPath(first.char, script)} draggable={false} className={s.open}>
                            Learn{" "}
                            <span data-g="open-char" lang={language}>
                                {first.char}
                            </span>
                        </a>
                        {!script && (
                            <a data-g="details" href={entryPath(first.char, script)} draggable={false} className={s.open}>
                                View details
                            </a>
                        )}
                    </div>
                </div>

                <div data-chromeless className={s.foot}>
                    {/* What this is, until the visitor moves the wall, and where to start. */}
                    <div className={s.intro}>
                        <p>
                            <strong>{script ? "Chinese characters, from oracle bone to today." : "Learn kanji by the parts they’re built from."}</strong>{" "}
                            {script ? "Meanings, pinyin and origins, free." : "Stories, readings and stroke order, free."}
                        </p>
                        <div>
                            <Link href={script ? `${home(script)}/learn` : "/learn"} className={buttonClass({ variant: "primary" })}>
                                Start learning
                            </Link>
                            <Link href={script ? `${home(script)}/search` : "/search"} className={cn(buttonClass(), "bg-bg")}>
                                {script ? "Find a character" : "Find a kanji"}
                            </Link>
                        </div>
                    </div>
                    <div data-g="jump" role="group" aria-label="Go to a group" className={s.jump} />
                    <div className={s.row}>
                        <div className={s.start}>
                            <div data-g="step" className={s.step}>
                                <button type="button" data-g="prev" aria-label={`Previous ${noun}`}>
                                    ←
                                </button>
                                <span data-g="count">1 of {data.kanji.length}</span>
                                <button type="button" data-g="next" aria-label={`Next ${noun}`}>
                                    →
                                </button>
                            </div>
                            <button type="button" role="switch" aria-checked="false" data-g="labels" className={s.labels}>
                                <span aria-hidden className={s.track} />
                                Labels
                            </button>
                            <div data-g="sort" role="group" aria-label="Arrange the wall by" className={s.sort}>
                                <button type="button" data-sort="theme" aria-pressed="true">
                                    Theme
                                </button>
                                <button type="button" data-sort="strokes" aria-pressed="false">
                                    Strokes
                                </button>
                                {!script && <button type="button" data-sort="jlpt" aria-pressed="false">JLPT</button>}
                            </div>
                        </div>
                        <div data-g="ages" role="group" aria-label="Age of the writing" className={s.ages}>
                            {["Oracle bone", "Bronze", "Seal", "Today"].map((label, i) => (
                                <button key={label} type="button" aria-pressed={i === 3} style={{ left: `${i * 25}%` }}>
                                    {label}
                                </button>
                            ))}
                            <div aria-hidden className={s.rail}>
                                <div data-g="dot" className={s.dot} />
                            </div>
                        </div>
                        <div className={s.end}>
                            <span className={s.hint}>
                                <span>Drag to look around, click a {noun} to open it</span>
                                <span>Scroll or use the arrow keys</span>
                            </span>
                            <button type="button" onClick={() => about.current?.showModal()}>
                                About
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <dialog ref={about} aria-labelledby="gallery-about" className={s.about} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
                <div>
                    <div>
                        <h2 id="gallery-about">About this gallery</h2>
                        <p className="mt-1">
                            {credit} ·{" "}
                            <a href="https://x.com/szyproto" target="_blank" rel="noopener noreferrer" className="text-ink underline underline-offset-4">
                                X (@szyproto)
                            </a>
                        </p>
                    </div>
                    {script ? (
                        <>
                            <p>Explore {data.kanji.length} Chinese characters in {script} form. Each shows one Mandarin reading and its meaning. Use the menu above the wall to change scripts or return to Japanese.</p>
                            <p>The ancient forms come from Wikimedia Commons and Academia Sinica 小學堂. Each caption gives the character listed for that particular image. The shapes between these records are artistic interpretations.</p>
                            <p>Mandarin and variants from Unicode Unihan. Modern glyphs from Noto Serif CJK. Origins adapted from Wiktionary (CC BY-SA 4.0). <Link href={home(script) + "/sources"}>Sources and licences</Link></p>
                        </>
                    ) : (
                        <>
                            <p>
                                These are {data.kanji.length} kanji whose oracle bone, bronze and seal forms are all on record. The shapes are the recorded glyphs. The flow between them is drawn here, and is not a claim about how scribes got from one to the next.
                            </p>
                            <p>A source can list an image under a different character from today’s kanji. Each historical caption links to its own record.</p>
                            <p>
                                Ancient forms: Wikimedia Commons and Academia Sinica 小學堂 (<Link href="/about/ancient-forms">credits for every file</Link>). Origins: shortened from Wiktionary, CC BY-SA 4.0. Readings: KANJIDIC2. Today’s form: Shippori Mincho B1. See <Link href="/about">all sources and licences</Link>.
                            </p>
                        </>
                    )}
                    <button type="button" className={buttonClass({ variant: "primary" })} onClick={() => about.current?.close()}>
                        Back to the gallery
                    </button>
                </div>
            </dialog>
        </section>
    );
}
