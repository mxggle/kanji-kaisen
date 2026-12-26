// Server-side view model of the home page gallery: the list in
// lib/gallery/kanji.ts joined with the atlas and the ancient forms.

import "server-only";

import { getKanji } from "@/lib/atlas";
import { CATEGORIES, getThemeColor, THEME_SHORT } from "@/lib/atlas/categories";
import { GALLERY } from "@/lib/gallery/kanji";
import { getAncientForms } from "@/lib/story";
import { cleanRef } from "./layout";
import type { GalleryData, GalleryKanji } from "./types";

/** Whole-word readings, on'yomi first; affix readings (‑び, み‑) are left out. */
function readings(onyomi: string[], kunyomi: string[]): string[] {
    const pick = (list: string[]) => [...new Set(list.filter((r) => !r.includes("-")).map((r) => r.replace(".", "")))].slice(0, 2);
    return [...pick(onyomi), ...pick(kunyomi)];
}

export function galleryData(): GalleryData {
    const kanji = GALLERY.map(([char, meaning, origin]): GalleryKanji => {
        const atlas = getKanji(char);
        const ancient = getAncientForms(char);
        if (!atlas || ancient?.stages.length !== 3) throw new Error(`Gallery: ${char} needs an atlas entry and all three ancient forms`);
        return {
            char,
            meaning,
            readings: readings(atlas.onyomi, atlas.kunyomi),
            strokes: atlas.strokeCount,
            jlpt: atlas.jlpt,
            theme: CATEGORIES.findIndex((c) => c === atlas.category),
            origin,
            older: ancient.etymon === char ? "" : ancient.etymon,
            forms: ancient.stages.map((s) => ({
                when: s.when ?? "",
                ref: cleanRef(ancient.files.find((f) => f.stage === s.stage && f.src === s.src)?.ref),
            })),
        };
    });
    return { kanji, themes: CATEGORIES.map((c) => ({ name: THEME_SHORT[c], color: getThemeColor(c) })) };
}
