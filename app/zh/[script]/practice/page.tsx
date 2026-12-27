import Link from "next/link";
import { Mark } from "@/components/Hanzi/Progress";
import { entries, entryPath, home, lang, lookup, title, type Script } from "@/lib/hanzi";

// EditionMenu needs this request's query in the initial HTML, even with JS disabled.
export const dynamic = "force-dynamic";

export const metadata = { title: "Practice Chinese characters", robots: { index: false } };

export default async function Practice({ params, searchParams }: {
    params: Promise<{ script: Script }>;
    searchParams: Promise<{ char?: string }>;
}) {
    const { script } = await params;
    const item = lookup((await searchParams).char ?? "") ?? entries[0];
    const i = entries.indexOf(item);
    const card = (step: number) => home(script) + "/practice?char=" + entries[(i + step + entries.length) % entries.length][script];
    return (
        <section className="hanzi text-center">
            <p className="eyebrow">{title(script)} Chinese · {i + 1} / {entries.length}</p>
            <h1 className="mt-2 !text-4xl">Recall the sound and meaning</h1>
            <div className="mx-auto mt-6 max-w-md rounded-3xl border border-line bg-card p-6" key={item.anchor}>
                <span lang={lang(script)} className="block text-[min(35vw,160px)] leading-tight">{item[script]}</span>
                <details className="group mt-5">
                    <summary className="action"><span className="group-open:hidden">Show answer</span><span className="hidden group-open:inline">Hide answer</span></summary>
                    <p lang="zh-Latn-pinyin" className="mt-5 font-disp text-4xl font-semibold">{item.pinyin}</p>
                    <p className="mb-5 text-lg text-ink-2">{item.meaning}</p>
                    <Mark item={item} script={script} />
                    <Link className="link mt-4 inline-block text-sm" href={entryPath(item[script], script)}>Study this character</Link>
                </details>
            </div>
            <nav className="mx-auto mt-5 flex max-w-md items-center justify-between">
                <Link href={card(-1)} className="action">← Previous</Link>
                <Link href={card(1)} className="action">Next →</Link>
            </nav>
        </section>
    );
}
