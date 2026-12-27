// The wall's arithmetic: which group a kanji is in, and which cell of the
// endless (wrapping) grid it takes. Pure; tests in gallery.test.mjs.

import type { GalleryData, GalleryKanji, WallSort } from "./types";

export interface WallGroup {
    id: number;
    name: string;
    /** Indexes into the gallery, in gallery order. */
    items: number[];
    /** Cell of the heading; -1 without headings. */
    cell: number;
}

export interface Wall {
    cols: number;
    rows: number;
    groups: WallGroup[];
    /** Cell of each kanji, by gallery index. */
    cells: number[];
    /** Without headings: the kanji shown a second time in each cell left over. */
    repeats: { cell: number; item: number }[];
}

/** Stroke counts from here on share one group. */
const MANY_STROKES = 12;

/** Always positive, so positions wrap both ways. */
export const mod = (v: number, m: number) => ((v % m) + m) % m;

/** The offset from `from` to `to` on a circle of length `size`, the short way round. */
export const nearest = (from: number, to: number, size: number) => mod(to - from + size / 2, size) - size / 2;

function groupId(kanji: GalleryKanji, sort: WallSort): number {
    if (sort === "theme") return kanji.theme;
    if (sort === "jlpt") return 5 - Number(kanji.jlpt[1]);
    return Math.min(kanji.strokes, MANY_STROKES);
}

export function groupCount(count: number, script?: GalleryData["script"]): string {
    if (!script) return `${count} kanji`;
    return `${count} ${count === 1 ? "character" : "characters"}`;
}

function groupName(id: number, sort: WallSort, themes: readonly string[]): string {
    if (sort === "theme") return themes[id];
    if (sort === "jlpt") return `N${5 - id}`;
    if (id === MANY_STROKES) return `${id} or more`;
    return id === 1 ? "1 stroke" : `${id} strokes`;
}

/**
 * Lays the groups out one after another, each behind its heading, on a grid
 * that covers at least `minCols` × `minRows` cells (so a wrapped copy of a
 * kanji never shows beside itself). A heading never sits at the end of a row,
 * away from its kanji. Without `headings` the kanji close ranks and the cells
 * left over repeat the kanji furthest from them, so the wall has no holes. Of the grids about half again as wide as tall, it takes
 * the one with the fewest empty cells.
 */
export function arrangeWall(kanji: readonly GalleryKanji[], sort: WallSort, themes: readonly string[], minCols: number, minRows: number, headings = true): Wall {
    const byId = new Map<number, number[]>();
    kanji.forEach((k, i) => {
        const id = groupId(k, sort);
        byId.set(id, [...(byId.get(id) ?? []), i]);
    });
    const ordered = [...byId].sort((a, b) => a[0] - b[0]);
    const slots = kanji.length + (headings ? ordered.length : 0);
    const ideal = Math.max(minCols, Math.round(Math.sqrt(slots * 1.5)));

    const lay = (cols: number): Wall => {
        const cells: number[] = [];
        let n = 0;
        const groups = ordered.map(([id, items]) => {
            if (headings && n % cols > cols - 3) n += cols - (n % cols);
            const cell = headings ? n++ : -1;
            for (const i of items) cells[i] = n++;
            return { id, name: groupName(id, sort, themes), items, cell };
        });
        return { cols, rows: Math.max(minRows, Math.ceil(n / cols)), groups, cells, repeats: [] };
    };
    const wall = Array.from({ length: 7 }, (_, k) => lay(Math.max(minCols, ideal - 3) + k)).reduce((a, b) => (b.cols * b.rows < a.cols * a.rows ? b : a));
    if (!headings) {
        const itemAt = new Map(wall.cells.map((cell, item) => [cell, item]));
        for (let cell = kanji.length; cell < wall.cols * wall.rows; cell++) {
            const row = (Math.floor(cell / wall.cols) + (wall.rows >> 1)) % wall.rows, col = ((cell % wall.cols) + (wall.cols >> 1)) % wall.cols;
            wall.repeats.push({ cell, item: itemAt.get(row * wall.cols + col) ?? itemAt.get(cell % kanji.length)! });
        }
    }
    return wall;
}

/**
 * A source reference fit to show beside a glyph: catalogue numbers and vessel
 * names, without the notes and placeholders some files carry instead.
 */
export function cleanRef(ref: string | undefined): string {
    const text = (ref ?? "").replace(/^[\s_ˍ?□\p{Co}]+/u, "").trim();
    if (/\p{Co}/u.test(text) || /^from /i.test(text) || /^[a-z]?\d+$/i.test(text)) return "";
    return text;
}
