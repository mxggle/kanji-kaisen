import Link from "next/link";
import { home, title, type Script } from "@/lib/hanzi";
import { chineseMetadata } from "@/lib/hanzi/metadata";

export async function generateMetadata({ params }: { params: Promise<{ script: Script }> }) {
    const { script } = await params;
    return chineseMetadata(
        `${title(script)} Chinese sources and licences`,
        `Where the ${title(script)} Chinese readings, glosses, fonts and ancient forms on Kanji Kaisen come from, and their licences.`,
        home(script) + "/sources",
    );
}

export default async function Sources({ params }: { params: Promise<{ script: Script }> }) {
    const { script } = await params;
    return (
        <article className="hanzi space-y-5 [&_a]:underline [&_a]:underline-offset-4 [&_p]:max-w-2xl [&_p]:leading-relaxed [&_p]:text-ink-2">
            <Link className="inline-block py-2 text-sm" href={home(script)}>← Chinese gallery</Link>
            <h1>Sources and licences</h1>
            <h2>Modern Chinese</h2>
            <p>Each of the 137 characters has one selected Mandarin reading and English sense. Some have other readings, meanings or traditional equivalents. For example, 发 represents 發 in the sense “send out”. Each card cites a reading for each form and identifies the source of its English gloss. We selected the reading for that sense. Stroke counts are Unicode totals. Regional handwriting conventions can differ.</p>
            <p>Forms, readings, English glosses and counts adapted from <a href="https://www.unicode.org/reports/tr38/">Unicode Unihan 18.0</a>, © 1991–2026 Unicode, Inc., under <a href="/hanzi/UNICODE-LICENSE.txt">Unicode License v3</a>.</p>
            <p>Modern forms use subsets of <a href="https://github.com/notofonts/noto-cjk">Noto Serif CJK SC and TC</a> 2.003, © 2017–2024 Adobe, under the <a href="/hanzi/OFL.txt">SIL Open Font License 1.1</a>.</p>
            <h2>Early writing</h2>
            <p>Each character page links to the individual records from Wikimedia Commons (public domain or CC0) and Academia Sinica 小學堂 (CC0). The character beside each image comes from its individual catalogue entry. A difference in names alone does not establish an etymological relationship. The animation interpolates between these records. Its intermediate shapes are artistic interpretations.</p>
            <p>Origin notes are shortened from English Wiktionary under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Where available, each character page links to its source revision. The <Link href="/about/ancient-forms">shared ancient form catalogue</Link> lists all contributors and licences.</p>
        </article>
    );
}
