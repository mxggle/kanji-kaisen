export type WallSort = "theme" | "strokes" | "jlpt";

/** 0 oracle bone, 1 bronze, 2 seal, 3 today; in between, one form flows into the next. */
export type Age = number;

/** One kanji as the gallery needs it (slim: it is sent to the browser). */
export interface GalleryKanji {
    char: string;
    meaning: string;
    readings: string[];
    strokes: number;
    jlpt: string;
    /** Index into GalleryData.themes. */
    theme: number;
    /** What its oldest form shows; "" when no source says. */
    origin: string;
    /** Oracle, bronze, seal. Each linked record names its own catalogue character. */
    forms: { char: string; when: string; ref: string; href: string }[];
}

export interface GalleryData {
    script?: import("@/lib/hanzi").Script;
    kanji: GalleryKanji[];
    themes: { name: string; color: string }[];
}
