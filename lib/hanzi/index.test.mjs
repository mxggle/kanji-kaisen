import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { GALLERY, INK_BATCH, wallFile, inkFile } from "../gallery/kanji.ts";
import { decodeChar, entries, scripts, lookup, home, entryPath, matches, search, switchPath, progressKey } from "./index.ts";

test("Chinese slots match all original gallery anchors and Unihan variants", () => {
    const atlas = JSON.parse(fs.readFileSync(new URL("../atlas/kanji-atlas.json", import.meta.url))).kanji;
    const ancient = JSON.parse(fs.readFileSync(new URL("../core/ancient-forms.json", import.meta.url)));
    assert.equal(entries.length, 137);
    assert.deepEqual(entries.map(x => x.anchor), GALLERY.map(x => x[0]));
    for (const script of scripts) {
        assert.equal(new Set(entries.map(x => x[script])).size, 137);
        for (const e of entries) {
            const form = e[script];
            assert.equal(atlas.find(k => k.char === e.anchor).zh[script], form);
            assert.equal(lookup(form), e);
            assert.equal(decodeChar(encodeURIComponent(form)), form);
            assert.equal(decodeChar(form), form);
            assert.ok(e.strokes[script] > 0 && e.pinyin && e.meaning);
            for (const stage of ["oracle", "bronze", "seal"]) {
                assert.ok(ancient.files[ancient.chars[e.anchor][stage]].url);
            }
        }
    }
    assert.equal(entries.filter(e => e.simplified !== e.anchor).length, 23);
    assert.equal(entries.filter(e => e.traditional !== e.anchor).length, 11);
});

test("only the modern ink changes and every wall and full-size batch exists", () => {
    for (const script of scripts) {
        assert.equal(wallFile("ancient", script), wallFile("ancient"));
        const sheet = wallFile("today", script);
        assert.notEqual(sheet, wallFile("today"));
        const files = [sheet];
        for (let i = 0; i < entries.length; i += INK_BATCH) {
            const batch = i / INK_BATCH;
            assert.equal(inkFile("ancient", batch, script), inkFile("ancient", batch));
            files.push(inkFile("today", batch, script));
        }
        for (const url of files) {
            const data = fs.readFileSync(new URL("../../public" + url, import.meta.url));
            assert.equal(data.subarray(8, 12).toString(), "WEBP");
            assert.ok(data.length > 1000);
        }
    }
    assert.notEqual(progressKey("traditional"), progressKey("simplified"));
    assert.ok(progressKey("simplified").startsWith("kk:hanzi:"));
});

test("search matches English from the start of a word and puts whole matches first", () => {
    const found = q => search(q).map(e => e.traditional);
    assert.equal(found("ma")[0], "馬");
    assert.ok(found("ma").includes("麥"), "a longer syllable still matches");
    for (const c of ["女", "小"]) assert.ok(!found("ma").includes(c), "not inside woMAn or sMAll");
    assert.equal(found("sun")[0], "日");
    assert.ok(found("day").includes("日"), "any word of the meaning");
    assert.ok(found("send o").includes("發"), "a phrase, still being typed");
    assert.equal(search("").length, entries.length);
    for (const e of entries) for (const q of [e.simplified, e.pinyin, e.meaning]) assert.ok(search(q).includes(e), q);
    assert.deepEqual(found("?"), []);
});

test("search accepts three writing systems, pinyin tones, keyboard spellings and English", () => {
    for (const word of ["馬", "马", "mǎ", "ma", "ma3", "mǎ".normalize("NFD"), "Horse"])
        assert.ok(matches(lookup("马"), word), word);
    for (const word of ["歯", "齒", "齿", "chǐ", "chi3"]) assert.ok(matches(lookup("齒"), word));
    assert.ok(matches(lookup("女"), "nv3"));
    assert.ok(matches(lookup("女"), "nü"));
    assert.ok(!matches(lookup("马"), "mā"));
    assert.ok(!matches(lookup("马"), "ma1"));
    assert.ok(matches(lookup("长"), "chang2"));
    assert.ok(!matches(lookup("长"), "zhang3"));
    for (const [c, pinyin, meaning] of [["斗", "dǒu", "dipper"], ["教", "jiāo", "teach"], ["走", "zǒu", "walk"], ["发", "fā", "send out"]]) {
        assert.equal(lookup(c).pinyin, pinyin);
        assert.equal(lookup(c).meaning, meaning);
    }
});

test("switches preserve the selected subject, safe routes and query", () => {
    for (const row of entries) {
        for (const source of [undefined, ...scripts]) for (const target of [undefined, ...scripts]) {
            const a = row[source ?? "anchor"], b = row[target ?? "anchor"];
            assert.equal(switchPath(home(source), target, "#" + encodeURIComponent(a)), home(target) + "#" + encodeURIComponent(b));
            assert.equal(switchPath(entryPath(a, source), target), entryPath(b, target));
        }
    }
    assert.equal(switchPath("/kanji/海", "simplified"), "/zh/simplified/browse");
    assert.equal(switchPath("/", "traditional", "#%AA"), "/zh/traditional");
    assert.equal(switchPath("/search", "simplified", "", "?q=ma3"), "/zh/simplified/search?q=ma3");
    assert.equal(switchPath("/zh/simplified/practice", "traditional", "", "?char=马"), "/zh/traditional/practice?char=" + encodeURIComponent("馬"));
});

test("each script cites its own reading and the selected gloss has a named source", () => {
    const evidence = JSON.parse(fs.readFileSync(new URL("./evidence.json", import.meta.url)));
    assert.equal(Object.keys(evidence).length, entries.length);
    for (const item of entries) {
        const record = evidence[item.anchor];
        const forms = new Set([item.simplified, item.traditional]);
        assert.deepEqual(new Set(Object.keys(record.reading)), forms);
        assert.ok(forms.has(record.source));
        assert.equal(record.sense, item.meaning);
        assert.ok(record.terms.length > 0);
    }
    assert.deepEqual(evidence.長.reading, { 长: ["kXHC1983", "0121.040"], 長: ["kHanyuPinyin", "64050.010"] });
    assert.equal(evidence.発.source, "發");
    for (const [c, pinyin, sense, other] of [
        ["长", "cháng", "long", "zhang3"], ["系", "xì", "connection", "ji4"],
        ["干", "gān", "oppose", "gan4"], ["行", "xíng", "go", "hang2"],
        ["角", "jiǎo", "horn, corner", "jue2"], ["发", "fā", "send out", "fa4"],
        ["斗", "dǒu", "dipper", "dou4"], ["教", "jiāo", "teach", "jiao4"],
        ["正", "zhèng", "correct", "zheng1"], ["學", "xué", "learn", "xue3"],
    ]) {
        const item = lookup(c);
        assert.ok(evidence[item.anchor].note);
        assert.deepEqual([item.pinyin, item.meaning], [pinyin, sense]);
        assert.ok(!matches(item, other));
    }
});

test("switching scripts retains search text and the exact practice card both ways", () => {
    for (const a of scripts) {
        const b = scripts.find(s => s !== a);
        for (const row of entries) {
            assert.equal(switchPath(home(a) + "/practice", b, "", "?char=" + encodeURIComponent(row[a])),
                home(b) + "/practice?char=" + encodeURIComponent(row[b]));
        }
        for (const q of ["chi3", "chǐ", "女", "nü3", "send out"]) {
            const query = "?q=" + encodeURIComponent(q);
            assert.equal(switchPath(home(a) + "/search", b, "", query), home(b) + "/search" + query);
        }
    }
});
