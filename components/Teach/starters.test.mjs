import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

import { decodeSet, encodeSet, sharedRadical } from "../../lib/teach-set.ts";
import { STARTER_SETS, starterOf } from "./starters.ts";
import { kanjivgUrl } from "./strokes.ts";

const atlas = JSON.parse(readFileSync(new URL("../../lib/atlas/kanji-atlas.json", import.meta.url), "utf8"));
const kanji = new Map(atlas.kanji.map((k) => [k.char, k]));

test("every starter survives the URL with all its kanji", () => {
    for (const s of STARTER_SETS) {
        const set = decodeSet(encodeSet(s), (c) => kanji.has(c));
        assert.deepEqual(set, { chars: Array.from(s.chars), title: s.title }, s.id);
        assert.equal(starterOf(set), s);
    }
    assert.equal(new Set(STARTER_SETS.map((s) => s.id)).size, STARTER_SETS.length);
});

test("every starter kanji has a stroke-order file", () => {
    for (const c of STARTER_SETS.flatMap((s) => Array.from(s.chars))) {
        assert.ok(existsSync(new URL(`../../public${kanjivgUrl(c)}`, import.meta.url)), c);
    }
});

test("the water set shares one radical", () => {
    const water = STARTER_SETS.find((s) => s.id === "water");
    assert.ok(sharedRadical(Array.from(water.chars), (c) => kanji.get(c)?.radical?.key));
});

test("an edited or renamed starter is the visitor's own set", () => {
    const [first] = STARTER_SETS;
    const chars = Array.from(first.chars);
    assert.equal(starterOf({ chars: chars.slice(1), title: first.title }), undefined);
    assert.equal(starterOf({ chars, title: "Lesson 7" }), undefined);
    assert.equal(starterOf({ chars: [], title: "" }), undefined);
});
