import "server-only";
import evidence from "@/lib/hanzi/evidence.json";
import { lang, type Entry, type Script } from "@/lib/hanzi";

type Evidence = {
    reading: Record<string, string[]>;
    sense: string;
    source: string;
    terms: string[];
    note?: string;
};

const records: Record<string, Evidence> = evidence;
const code = (c: string) => "U+" + c.codePointAt(0)!.toString(16).toUpperCase();

export function ReadingEvidence({ item, script }: { item: Entry; script: Script }) {
    const record = records[item.anchor];
    // Shared code points follow the active region. Other examples in the
    // editorial notes (such as 髮 and 幹) are traditional forms.
    const region = (char: string) => lang(
        char === item.simplified && char === item.traditional ? script
            : char === item.simplified ? "simplified" : "traditional",
    );
    return (
        <details className="mt-7 border-t border-line pt-4 text-sm leading-relaxed text-ink-2">
            <summary className="cursor-pointer py-2 text-ink">Mandarin reading and meaning sources</summary>
            {record.note && <p className="my-2 max-w-2xl">
                {record.note.split(/(\p{Script=Han})/u).map((part, i) =>
                    i % 2 ? <span key={i} lang={region(part)}>{part}</span> : part)}
            </p>}
            <ul className="my-3 space-y-1">
                {Object.entries(record.reading).map(([char, [field, ref]]) => (
                    <li key={char}>
                        <span lang={region(char)}>{char}</span> {code(char)} · {item.pinyin} ·{" "}
                        <a className="link" href={`https://www.unicode.org/reports/tr38/#${field}`}>{field}</a> {ref}
                    </li>
                ))}
                <li>
                    English gloss · {record.terms.map(t => `“${t}”`).join(" and ")}{" "}
                    {record.terms.join(", ") !== record.sense && `(adapted as “${record.sense}”) `}
                    from{" "}
                    <span lang={region(record.source)}>{record.source}</span> {code(record.source)} ·{" "}
                    <a className="link" href="https://www.unicode.org/reports/tr38/#kDefinition">kDefinition</a>.
                </li>
            </ul>
            <p className="max-w-2xl">Unicode Unihan 18.0 lists pronunciations and definitions separately. The reading paired with this English sense is an editorial choice.</p>
        </details>
    );
}
