// Nichijō's picture words -> lib/nichijo-words.json, for the "See it in a picture" links on
// kanji pages. Run again when Nichijō publishes new words: pnpm data:nichijo
import fs from "node:fs";

const response = await fetch("https://nichijo.nihongo.day/en/words/");
if (!response.ok) throw new Error(`Nichijō word list: HTTP ${response.status}`);
const html = await response.text();

const text = (row, name) => row.match(new RegExp(`class="word-row-${name}"[^>]*>([^<]*)<`))?.[1].trim() ?? "";
const entities = { "&amp;": "&", "&#39;": "'", "&#x27;": "'", "&quot;": '"' };
const words = [];
// Rows marked "is-also" are related words; each page's picture shows its main word only.
for (const [, slug, row] of html.matchAll(/<a class="word-row" href="\/en\/episodes\/([a-z0-9-]+)\/">([\s\S]*?)<\/a>/g)) {
    const word = text(row, "term");
    const gloss = text(row, "gloss").replace(/&(?:amp|#39|#x27|quot);/g, (e) => entities[e]);
    if (/\p{Script=Han}/u.test(word)) words.push({ slug, word, reading: text(row, "reading"), gloss });
}
if (!words.length) throw new Error("No words found: has the page's markup changed?");
words.sort((a, b) => a.slug.localeCompare(b.slug));
fs.writeFileSync("lib/nichijo-words.json", `[\n${words.map((w) => `  ${JSON.stringify(w)}`).join(",\n")}\n]\n`);
console.log(`${words.length} words`);
