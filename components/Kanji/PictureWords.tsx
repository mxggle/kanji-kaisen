import words from "@/lib/nichijo-words.json";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TrackedLink } from "@/components/ui/TrackedLink";

const MAX = 3;

/** Everyday words written with these kanji that have a picture page on Nichijō, or nothing. */
export function PictureWords({ chars, title, placement }: { chars: string[]; title: string; placement: "kanji_word" | "shared_set" }) {
    const found = words.filter((w) => chars.some((c) => w.word.includes(c))).slice(0, MAX);
    if (!found.length) return null;
    return (
        <section aria-labelledby="picture-words" className="mt-16 print:hidden">
            <SectionHeader jp="絵" title={title} id="picture-words" aside="Picture cards on Nichijō, our sister site" />
            <ul className="mt-4 flex flex-wrap gap-3">
                {found.map(({ slug, word, reading, gloss }) => (
                    <li key={slug}>
                        <TrackedLink
                            href={`https://nichijo.nihongo.day/en/episodes/${slug}/?utm_source=kanji_kaisen&utm_medium=referral&utm_campaign=nihongo_day&utm_content=${placement}`}
                            event="tool_click"
                            properties={{ name: "Nichijō", placement, word }}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex min-h-11 flex-col gap-0.5 rounded-2xl border border-line bg-card px-5 py-3 transition-colors duration-(--dur-ui) hover:border-line-2"
                        >
                            <span lang="ja" className="font-jp text-xl font-extrabold">
                                {word}
                            </span>
                            <span className="text-sm text-ink-2">
                                <span lang="ja">{reading}</span> · {gloss} ↗
                            </span>
                        </TrackedLink>
                    </li>
                ))}
            </ul>
        </section>
    );
}
