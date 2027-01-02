// Ready-made sets for /teach: one tap fills the builder, so a first visitor
// sees a real worksheet before picking any kanji. Every kanji must be in the
// atlas (starters.test.mjs checks). Pure and client-safe.

export interface StarterSet {
    id: string;
    /** Also the set's name, so it is printed at the top of the sheet. */
    title: string;
    /** Kanji concatenated, in teaching order. */
    chars: string;
}

export const STARTER_SETS: readonly StarterSet[] = [
    { id: "days", title: "Days of the week", chars: "月火水木金土日" },
    { id: "numbers", title: "Numbers 1 to 10", chars: "一二三四五六七八九十" },
    { id: "directions", title: "Directions", chars: "上下左右中東西南北" },
    { id: "verbs", title: "Everyday verbs", chars: "見聞読書話食飲行来" },
    { id: "family", title: "Family", chars: "父母兄弟姉妹子" },
    { id: "water", title: "Water radical", chars: "海池湖港泳洗流深" },
];

/** What the preview shows, and prints, until the visitor has a set of their own. */
export const EXAMPLE_SET = STARTER_SETS[0];

/** The starter this set still is, untouched, or undefined. */
export function starterOf(set: { chars: readonly string[]; title: string }): StarterSet | undefined {
    const chars = set.chars.join("");
    return STARTER_SETS.find((s) => s.chars === chars && s.title === set.title);
}
