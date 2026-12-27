import Link from "next/link";
import { entries, entryPath, home, lang, matches, title, type Entry, type Script } from "@/lib/hanzi";
import { Search } from "./Search";

export function Tiles({ items, script }: { items: Entry[]; script: Script }) {
    return <div className="grid-ink">
        {items.map(item => (
            <Link key={item.anchor} prefetch={false} href={entryPath(item[script], script)}>
                <span lang={lang(script)} className="text-[clamp(40px,6vw,54px)] leading-tight">{item[script]}</span>
                <span lang="zh-Latn-pinyin" className="mt-2 font-bold">{item.pinyin}</span>
                <span className="text-ink-2">{item.meaning}</span>
            </Link>
        ))}
    </div>;
}

export function Collection({ script, q = "" }: { script: Script; q?: string }) {
    const results = entries.filter(item => matches(item, q));
    return (
        <section className="hanzi">
            <p className="eyebrow">{title(script)} Chinese · Mandarin</p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-5">
                <h1>{q ? "Search results" : "Browse hanzi"}</h1>
                <div className="w-full sm:max-w-sm"><Search key={q} initial={q} script={script} /></div>
            </div>
            <div className="my-6 flex flex-wrap justify-between gap-3 border-t border-line pt-4 text-sm text-ink-2">
                <p role="status" className="break-all">{results.length} {results.length === 1 ? "character" : "characters"}{q && ` for “${q}”`}</p>
                {q ? <Link className="link" href={home(script) + "/browse"}>Clear search</Link> :
                    <span>Try {["馬", "ma3", "water"].map(term => <Link key={term} href={home(script) + "/search?q=" + term} className="link ml-2">{term}</Link>)}</span>}
            </div>
            <Tiles items={results} script={script} />
            {!results.length && <p className="max-w-lg text-ink-2">This collection covers 137 characters. Try one character, a pinyin syllable with or without a tone, or an English meaning.</p>}
        </section>
    );
}
