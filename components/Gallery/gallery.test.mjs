import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { GALLERY, INK_BATCH, INK_COLS, inkFile, wallFile } from "../../lib/gallery/kanji.ts";
import { arrangeWall, cleanRef, groupCount, mod, nearest } from "./layout.ts";

const root = new URL("../../", import.meta.url);
const json = (file) => JSON.parse(fs.readFileSync(new URL(file, root), "utf8"));
const atlas = new Map(json("lib/atlas/kanji-atlas.json").kanji.map((k) => [k.char, k]));
const ancient = json("lib/core/ancient-forms.json");
const etymology = json("lib/core/etymology.wiktionary.json").entries;
const STAGES = ["oracle", "bronze", "seal"];

const THEMES = ["A", "B", "C"];
const kanji = Array.from({ length: 40 }, (_, i) => ({ char: String(i), theme: i % 3, strokes: 1 + (i % 15), jlpt: `N${1 + (i % 5)}` }));

test("the gallery holds every atlas kanji with all three ancient forms, once", () => {
    const chars = GALLERY.map(([char]) => char);
    assert.equal(new Set(chars).size, chars.length);
    const complete = Object.keys(ancient.chars).filter((c) => atlas.has(c) && STAGES.every((s) => ancient.files[ancient.chars[c][s]]?.src));
    assert.deepEqual([...chars].sort(), complete.sort());
});

test("every origin shown has a source", () => {
    for (const [char, meaning, origin] of GALLERY) {
        assert.ok(meaning, char);
        if (origin) assert.ok(etymology[char]?.text, `${char}: "${origin}" has no Wiktionary entry`);
    }
});

test("every ink file is there, and a batch never spans two texture rows", () => {
    assert.equal(INK_COLS % INK_BATCH, 0);
    for (const kind of ["ancient", "today"]) assert.ok(fs.existsSync(new URL(`public${wallFile(kind)}`, root)), wallFile(kind));
    for (let b = 0; b < Math.ceil(GALLERY.length / INK_BATCH); b++) {
        for (const kind of ["ancient", "today"]) assert.ok(fs.existsSync(new URL(`public${inkFile(kind, b)}`, root)), inkFile(kind, b));
    }
});

test("the wall gives every kanji and heading its own cell, whatever the sort and size", () => {
    for (const sort of ["theme", "strokes", "jlpt"]) {
        for (const [cols, rows] of [[4, 6], [6, 9], [11, 5], [30, 20]]) {
            const wall = arrangeWall(kanji, sort, THEMES, cols, rows);
            const cells = [...wall.cells, ...wall.groups.map((g) => g.cell)];
            assert.equal(wall.cells.length, kanji.length);
            assert.equal(new Set(cells).size, cells.length, `${sort} ${cols}x${rows}`);
            assert.ok(Math.max(...cells) < wall.cols * wall.rows);
            assert.ok(wall.cols >= cols && wall.rows >= rows);
        }
    }
});

test("wall labels use kanji by default and character counts in both Chinese scripts", () => {
    assert.equal(groupCount(24), "24 kanji");
    assert.equal(groupCount(1), "1 kanji");
    for (const script of ["simplified", "traditional"]) {
        assert.equal(groupCount(24, script), "24 characters");
        assert.equal(groupCount(1, script), "1 character");
    }
});

test("a heading stands before its kanji, never at the end of a row", () => {
    const wall = arrangeWall(kanji, "strokes", THEMES, 9, 5);
    for (const g of wall.groups) {
        assert.equal(wall.cells[g.items[0]], g.cell + 1);
        assert.ok(g.cell % wall.cols < wall.cols - 1);
    }
});

test("without headings the kanji close ranks", () => {
    const wall = arrangeWall(kanji, "jlpt", THEMES, 4, 6, false);
    assert.deepEqual([...wall.cells].sort((a, b) => a - b), kanji.map((_, i) => i));
    assert.ok(wall.groups.every((g) => g.cell === -1));
    // Every cell is taken, and what is repeated stands far away.
    for (const [cols, rows] of [[6, 9], [11, 7], [26, 14]]) {
        const w = arrangeWall(kanji, "theme", THEMES, cols, rows, false);
        const cells = [...w.cells, ...w.repeats.map((r) => r.cell)];
        assert.deepEqual(cells.sort((a, b) => a - b), Array.from({ length: w.cols * w.rows }, (_, i) => i));
        assert.ok(w.repeats.every((r) => r.item >= 0 && r.item < kanji.length));
    }
});

test("groups are named and ordered", () => {
    const names = (sort) => arrangeWall(kanji, sort, THEMES, 9, 5).groups.map((g) => g.name);
    assert.deepEqual(names("theme"), THEMES);
    assert.deepEqual(names("jlpt"), ["N5", "N4", "N3", "N2", "N1"]);
    assert.equal(names("strokes")[0], "1 stroke");
    assert.equal(names("strokes").at(-1), "12 or more");
});

test("positions wrap, and moves take the short way round", () => {
    assert.equal(mod(-1, 5), 4);
    assert.equal(nearest(1, 9, 10), -2);
    assert.equal(nearest(9, 1, 10), 2);
    assert.equal(nearest(3, 5, 10), 2);
});

test("source references lose their placeholders", () => {
    assert.equal(cleanRef("ˍ婦簋 (西周早期)"), "婦簋 (西周早期)");
    assert.equal(cleanRef("合5431"), "合5431");
    for (const junk of ["From Xiaoxuetang.", "005", "s01374", "", undefined, "甲\uE72B"]) assert.equal(cleanRef(junk), "");
});
