// Run after pnpm build with the production server on 127.0.0.1:3023.
// A successful build can still contain static 404 responses for encoded URLs.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { entries, entryPath, home, scripts, lang } from "../lib/hanzi/index.ts";

const base = "http://127.0.0.1:3023";
const html = async (url) => {
    const response = await fetch(base + url);
    assert.equal(response.status, 200, url);
    return (await response.text()).split("<script>self.__next_f")[0];
};
const origin = "https://kanji-kaisen.nihongo.day";
const sitemap = await html("/sitemap.xml");
const urls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), m => m[1]).filter(url => url.includes("/zh/"));
const expected = scripts.flatMap(script => [
    home(script), home(script) + "/learn", home(script) + "/browse",
    ...entries.map(e => entryPath(e[script], script)),
]);
assert.deepEqual(urls.sort(), expected.map(path => origin + path).sort());
function verifyMetadata(page, path) {
    assert.ok(page.includes('rel="canonical" href="' + origin + path + '"'), path + " canonical");
    assert.ok(page.includes('property="og:url" content="' + origin + path + '"'), path + " OG");
}
for (const path of expected.filter(path => !path.includes("/hanzi/"))) verifyMetadata(await html(path), path);

const ancient = JSON.parse(readFileSync(new URL("../lib/core/ancient-forms.json", import.meta.url)));
const evidence = JSON.parse(readFileSync(new URL("../lib/hanzi/evidence.json", import.meta.url)));
const stages = ["oracle", "bronze", "seal"];
let checked = 0, japanese = 0;
function verifyImages(page, entry, path) {
    const cards = [...page.matchAll(/<a class="trace [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
    assert.equal(cards.length, 3, path);
    for (const [i, stage] of stages.entries()) {
        const file = ancient.files[ancient.chars[entry.anchor][stage]];
        const [, href, content] = cards[i];
        const label = path + " " + stage;
        assert.equal(href.replaceAll("&amp;", "&"), file.url, label + " href");
        const img = content.match(/<img [^>]+>/)?.[0];
        assert.ok(img?.includes('src="' + file.src + '"'), label + " src");
        assert.ok(img.includes('alt="' + file.char + " · " + stage + '"'), label + " alt");
        assert.equal(content.match(/<span data-record-char[^>]*>([^<]+)<\/span>/)?.[1], file.char, label + " caption");
        checked++;
    }
}

for (const script of scripts) {
    const wall = await html(home(script));
    const target = home(scripts.find(other => other !== script));
    for (const [source, expected] of [
        ["/practice?char=" + (script === "simplified" ? "齿" : "齒"), "/practice?char=" + encodeURIComponent(script === "simplified" ? "齒" : "齿")],
        ["/search?q=chi3", "/search?q=chi3"],
    ]) {
        const response = await html(home(script) + source);
        // A streamed partial outside the header is inaccessible without JavaScript.
        const header = response.match(/<header[\s\S]*?<\/header>/)?.[0];
        assert.ok(header?.includes('href="' + target + expected + '"'), script + source);
    }
    const todo = [...entries];
    async function check() {
        while (todo.length) {
            const entry = todo.pop();
            const char = entry[script];
            const path = entryPath(char, script);
            assert.ok(wall.includes('href="' + path + '"'), path);
            const page = await html(path);
            assert.ok(page.includes('class="specimen" lang="' + lang(script) + '">' + char + '</div>'), path);
            assert.ok(page.includes(entry.pinyin), path);
            assert.ok(page.includes(entry.meaning), path);
            verifyMetadata(page, path);
            verifyImages(page, entry, path);
            const record = evidence[entry.anchor];
            const note = page.split("Mandarin reading and meaning sources")[1]?.split("</details>")[0];
            assert.ok(note?.includes("kDefinition"), path + " meaning source");
            for (const [form, [field, locator]] of Object.entries(record.reading)) {
                assert.ok(note.includes("U+" + form.codePointAt(0).toString(16).toUpperCase()), path + " code point");
                assert.ok(note.includes(field) && note.includes(locator), path + " reading source");
            }
            if (script === "simplified") {
                await html(entryPath(entry.anchor));
                japanese++;
            }
        }
    }
    await Promise.all(Array.from({ length: 5 }, check));
    console.log(script, entries.length, "wall links and detail pages verified");
}
assert.equal(checked, 822);
assert.equal(japanese, 137);
console.log(checked, "recorded image positions and", japanese, "Japanese routes verified");
