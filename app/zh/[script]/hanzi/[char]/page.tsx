import { chineseMetadata } from "@/lib/hanzi/metadata";
import { ShareCardButton } from "@/components/ShareCard/ShareCardButton";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { decodeChar, entries, entryPath, home, isScript, lang, title, type Script } from "@/lib/hanzi";
import { GALLERY } from "@/lib/gallery/kanji";
import { getAncientForms, getEtymology } from "@/lib/story";
import { ReadingEvidence } from "@/components/Hanzi/ReadingEvidence";
import { Mark } from "@/components/Hanzi/Progress";

type Props = { params: Promise<{ script: Script; char: string }> };
export const dynamicParams = false;
export function generateStaticParams({ params }: { params: { script: string } }) {
    const { script } = params;
    return isScript(script) ? entries.map(e => ({ char: e[script] })) : [];
}

async function subject(params: Props["params"]) {
    const { script, char: segment } = await params;
    // Next may pass a percent-encoded segment during static generation.
    const char = decodeChar(segment);
    const index = entries.findIndex(item => item[script] === char);
    if (index < 0) notFound();
    return { script, char, index, item: entries[index] };
}

export async function generateMetadata({ params }: Props) {
    const { item, script, char } = await subject(params);
    return chineseMetadata(
        `${char} · ${item.pinyin} · ${item.meaning} in ${script} Chinese`,
        `Compare Japanese ${item.anchor}, simplified ${item.simplified} and traditional ${item.traditional}. Explore Mandarin pronunciation, sources and recorded forms.`,
        entryPath(char, script), true,
    );
}

export default async function Hanzi({ params }: Props) {
    const { item, script, char, index } = await subject(params);
    const ancient = getAncientForms(item.anchor)!;
    const origin = GALLERY[index][2];
    const credit = getEtymology(item.anchor);
    const wall = home(script);
    const neighbour = (step: number) => entries[(index + step + entries.length) % entries.length][script];
    const count = item.strokes[script];
    return (
        <article className="hanzi">
            <nav aria-label="Character" className="mb-7 flex items-center justify-between gap-4 text-sm text-ink-2">
                <Link href={wall + "/browse"} className="link">Browse hanzi</Link>
                <div className="flex items-center gap-4">
                    <Link className="py-2" href={entryPath(neighbour(-1), script)} aria-label="Previous character">← <span lang={lang(script)}>{neighbour(-1)}</span></Link>
                    <span>{index + 1} / {entries.length}</span>
                    <Link className="py-2" href={entryPath(neighbour(1), script)} aria-label="Next character"><span lang={lang(script)}>{neighbour(1)}</span> →</Link>
                </div>
            </nav>
            <div className="grid items-center gap-7 sm:grid-cols-[35%_1fr] sm:gap-[7%]">
                <div className="specimen" lang={lang(script)}>{char}</div>
                <div>
                    <p className="eyebrow">{title(script)} Chinese · {count} {count === 1 ? "stroke" : "strokes"}</p>
                    <h1 className="mt-2"><span className="sr-only">{char} </span>{item.meaning}</h1>
                    <p className="mt-2 text-ink-2"><span lang="zh-Latn-pinyin" className="mr-3 font-disp text-3xl font-semibold text-ink">{item.pinyin}</span> Mandarin</p>
                    <div className="my-5 flex flex-wrap gap-2">
                        <ShareCardButton char={char} comparison={item} script={script} category={null}
                            meanings={[item.meaning]} onyomi={[]} kunyomi={[]} components={[]} label="Share forms" />
                        <Mark script={script} item={item} />
                        <Link className="action" href={wall + "/practice?char=" + char}>Practice</Link>
                    </div>
                    <nav aria-label="Compare forms" className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4">
                        {(["simplified", "traditional", undefined] as const).map(mode => (
                            <Link key={mode ?? "ja"} aria-current={mode === script ? "page" : undefined}
                                className="flex items-center gap-2 text-sm text-ink-3 hover:text-ink aria-[current=page]:text-ink"
                                href={entryPath(item[mode ?? "anchor"], mode)}>
                                <span lang={lang(mode)} className="font-jp text-[26px]">{item[mode ?? "anchor"]}</span>
                                {mode ? title(mode) : "Japanese"}
                            </Link>
                        ))}
                    </nav>
                </div>
            </div>
            <section className="mt-10 border-t border-line pt-7">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <h2>Recorded forms</h2>
                    <Link href={wall + "#" + char} className="link">Open in gallery →</Link>
                </div>
                <div className="grid grid-cols-3 gap-3">
                    {ancient.stages.map((stage, i) => (
                        <a key={stage.stage} className="trace flex flex-col rounded-xl border border-line bg-card px-2 py-5 text-center hover:border-line-2" href={stage.credit.href}>
                            <div className="mx-auto mb-4 size-[min(15vw,108px)]">
                                <Image unoptimized width={108} height={108} src={stage.src} alt={`${stage.char} · ${stage.stage}`} />
                            </div>
                            <div className="font-bold max-sm:text-sm">{["Oracle bone", "Bronze", "Seal"][i]}</div>
                            <div className="mt-1 text-xs text-ink-3">{stage.when}</div>
                            <div className="mt-auto pt-2 text-xs text-ink-2">Listed as <span data-record-char="" lang="zh-Hant" className="text-base text-ink">{stage.char}</span></div>
                            <div className="link mt-1 text-xs text-ink-2">Source <ArrowUpRight className="inline" aria-hidden size={12} /></div>
                        </a>
                    ))}
                </div>
                {ancient.stages.some(stage => stage.char !== char) && (
                    <p className="mt-5 text-sm text-ink-2">Each label follows the individual image record. The catalogue name can differ from the modern character or vary across periods.</p>
                )}
                {origin && credit && <p className="mt-4 max-w-2xl text-ink-2">{origin} <a className="link text-sm" href={`https://en.wiktionary.org/w/index.php?oldid=${credit.revid}`}>Adapted from Wiktionary · CC BY-SA 4.0</a></p>}
            </section>
            <ReadingEvidence item={item} script={script} />
        </article>
    );
}
