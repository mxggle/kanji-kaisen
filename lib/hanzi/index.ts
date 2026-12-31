import rows from "./entries.json" with { type: "json" };

export const scripts = ["simplified", "traditional"] as const;
export type Script = typeof scripts[number];
export function isScript(value: string): value is Script {
    return value === "simplified" || value === "traditional";
}
export const lang = (script?: Script) => script ? script === "simplified" ? "zh-Hans" : "zh-Hant" : "ja";
export const title = (script: Script) => script === "simplified" ? "Simplified" : "Traditional";
export const home = (script?: Script) => script ? `/zh/${script}` : "/";
export const entryPath = (char: string, script?: Script) =>
    `${script ? home(script) + "/hanzi" : "/kanji"}/${encodeURIComponent(char)}`;

type Row = [anchor: string, simplified: string, traditional: string, pinyin: string, meaning: string, sc: number, tc: number];
// The anchor identifies the source record and texture slot. It is never a Mandarin reading.
export const entries = (rows as Row[]).map(([anchor, simplified, traditional, pinyin, meaning, sc, tc]) =>
    ({ anchor, simplified, traditional, pinyin, meaning, strokes: { simplified: sc, traditional: tc } }));
export type Entry = typeof entries[number];

export const lookup = (char: string) => entries.find(e => e.simplified === char || e.traditional === char || e.anchor === char);
export const progressKey = (script: Script) => `kk:hanzi:v1:${script}`;

export function edition(path: string): Script | undefined {
    const [, root, script] = path.split("/");
    return root === "zh" && isScript(script) ? script : undefined;
}

export function decodeChar(text: string) {
    try { return decodeURIComponent(text); } catch { return ""; }
}

// Preserve the subject, including a zoomed character. Japanese-only tools stay Japanese.
export function switchPath(path: string, target?: Script, hash = "", query = "") {
    const source = edition(path);
    const local = source ? path.slice(home(source).length) || "/" : path;
    const base = home(target);
    const prefix = target ? base : "";
    if (local === "/") {
        const item = lookup(decodeChar(hash.replace(/^#/, "")));
        return item ? base + "#" + encodeURIComponent(item[target ?? "anchor"]) : base;
    }
    if (/^\/(kanji|hanzi)\//.test(local)) {
        const item = lookup(decodeChar(local.split("/")[2]));
        return item ? entryPath(item[target ?? "anchor"], target) : prefix + "/browse";
    }
    if (local === "/browse" || local === "/search") {
        const q = new URLSearchParams(query).get("q");
        return prefix + (q ? "/search?q=" + encodeURIComponent(q) : "/browse");
    }
    if (local === "/practice" && target) {
        const item = lookup(new URLSearchParams(query).get("char") ?? "");
        return prefix + "/practice" + (item ? "?char=" + encodeURIComponent(item[target]) : "");
    }
    if (local === "/sources" && target) return prefix + local;
    if (local === "/learn" || local === "/practice") return prefix + local;
    return base;
}

function plain(value: string) {
    return value.normalize("NFD").replace(/[\u0300\u0301\u0304\u030c]/g, "").normalize("NFC");
}
// " sun day": every word follows a space, so " d" finds only the starts of words.
const words = (text: string) => " " + text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(" ");

export function matches(entry: Entry, input: string) {
    const q = input.trim().toLowerCase().normalize("NFC").replace(/u:|v/g, "ü");
    if (!q || [entry.simplified, entry.traditional, entry.anchor].includes(q)) return true;
    // From the start of a word: "ma" is not a search for "woman" or "small".
    if (/[\p{L}\p{N}]/u.test(input) && words(entry.meaning).includes(words(input))) return true;
    const p = entry.pinyin;
    const tone = ["\u0304", "\u0301", "\u030c", "\u0300"].findIndex(mark => p.normalize("NFD").includes(mark)) + 1;
    if (/\d$/.test(q)) return q === plain(p) + tone;
    return plain(q) === q ? plain(p).startsWith(q) : p === q;
}

/** The matching entries, with a whole character, syllable or word ahead of a partial one. */
export function search(input: string): Entry[] {
    const q = input.trim().toLowerCase().normalize("NFC");
    if (!q) return entries;
    const syllable = q.replace(/u:|v/g, "ü").replace(/\d$/, "");
    const partial = (e: Entry) =>
        ![e.simplified, e.traditional, e.anchor, e.pinyin, plain(e.pinyin)].includes(syllable) &&
        !(words(e.meaning) + " ").includes(words(q) + " ");
    return entries.filter(e => matches(e, input)).sort((a, b) => Number(partial(a)) - Number(partial(b)));
}
