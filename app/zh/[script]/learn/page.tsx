import { collectionMetadata } from "@/lib/hanzi/metadata";
import Link from "next/link";
import { Tiles } from "@/components/Hanzi/Collection";
import { Search } from "@/components/Hanzi/Search";
import { Progress } from "@/components/Hanzi/Progress";
import { entries, home, title, type Script } from "@/lib/hanzi";

export async function generateMetadata({ params }: { params: Promise<{ script: Script }> }) {
    return collectionMetadata((await params).script, "/learn");
}

export default async function Learn({ params }: { params: Promise<{ script: Script }> }) {
    const { script } = await params;
    return (
        <section className="hanzi">
            <p className="eyebrow">{title(script)} Chinese · 137 characters</p>
            <h1 className="mt-2">Learn hanzi</h1>
            <p className="mt-4 mb-6 max-w-xl text-lg text-ink-2">Meet a character, say it in Mandarin and follow its shape through three ancient scripts. Each card teaches one reading and meaning.</p>
            <div className="max-w-lg"><Search script={script} /></div>
            <Progress script={script} />
            <div className="mt-12 mb-5 flex flex-wrap items-baseline justify-between gap-2">
                <h2>Start with nature</h2>
                <Link className="link" href={home(script) + "/browse"}>Browse all {entries.length} →</Link>
            </div>
            <Tiles script={script} items={entries.slice(0, 8)} />
        </section>
    );
}
