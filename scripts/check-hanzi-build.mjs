// Run after pnpm build with the production server on 127.0.0.1:3023.
// A successful build can still contain static 404 responses for encoded URLs.
import assert from "node:assert/strict";
import { entries, entryPath, home, scripts, lang } from "../lib/hanzi/index.ts";

const base = "http://127.0.0.1:3023";
const html = async (url) => {
    const response = await fetch(base + url);
    assert.equal(response.status, 200, url);
    return (await response.text()).split("<script>self.__next_f")[0];
};
for (const script of scripts) {
    const wall = await html(home(script));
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
            assert.equal((page.match(/class="trace /g) ?? []).length, 3, path);
        }
    }
    await Promise.all(Array.from({ length: 5 }, check));
    console.log(script, entries.length, "wall links and detail pages verified");
}
