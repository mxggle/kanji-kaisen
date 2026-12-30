# Reusing Kanji Kaisen

The learning site remains free. The source is public. The noncommercial condition means this is source-available software, outside the [OSI Open Source Definition](https://opensource.org/osd).

From the revision introducing this notice onward, Harry Sui offers only the application code he owns under [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0). The [unmodified licence](../LICENSE) defines permitted purposes, including noncommercial use and specific organizational uses, and the rules for changes, distribution and notices. For uses outside those permissions, such as selling a hosted copy of covered new code, [ask Harry about commercial licensing](mailto:muggle6594@gmail.com).

## What changed

The [previous main snapshot](https://github.com/mxggle/kanji-kaisen/tree/4aa030822931b0109a3ea8abb18bdcb71c9ae016) carried the [MIT notice](../LICENSES/MIT.txt). Prior MIT grants continue to cover the material released under them, including unchanged portions reused here. Commercial use of that material remains possible under MIT, with its notice requirements. New code covered only by PolyForm is outside that grant.

The package identifier describes the application licence. It does not override separate terms, even for material embedded in source files. Commit authorship alone does not establish ownership. Third-party contributions and portions of uncertain ownership retain their existing terms. This includes any such work in assistant-authored or co-authored commits and the Vercel analytics integration in [0ec8f1c](https://github.com/mxggle/kanji-kaisen/commit/0ec8f1c717e8b1274d13fa817fed1053f1a956c3).

## Exceptions and credits

- [Data credits](../README.md#data-sources-and-credits) and [Chinese edition sources](hanzi.md) apply to data and adaptations wherever stored. This includes JSON datasets, generated indexes, stories, evidence, media, the `kanji_alive_media` gitlink and assets under `public/`. No new restrictions apply to them.
- KanjiVG assets, extracted components and the strokes in `components/Motion/SiteIntro.tsx` retain CC BY-SA 3.0. Kanji alive data retains CC BY 4.0. EDRDG dictionary data, JmdictFurigana and Wiktionary adaptations (including origins in `lib/gallery/kanji.ts`) retain CC BY-SA 4.0. Keep [Wiktionary attribution](../lib/core/etymology.wiktionary.NOTICE.txt) and source-specific notices.
- Unihan data retains [Unicode v3](../lib/core/UNICODE-LICENSE.txt). See [per-file credits](../lib/core/ancient-forms.json) for public-domain and CC0 forms. Fonts retain their own licences, including [OFL 1.1 for Noto subsets](../public/hanzi/OFL.txt). See the gallery credits for Shippori Mincho B1.
- `lib/qr.ts` stays MIT. Preserve both the original project notice and the [Project Nayuki MIT notice](../LICENSES/Nayuki.txt) for the reference implementation.
- Vendored material (including the entire `public/kanjivg/` tree), dependencies and their notices retain upstream terms. Consult each package at the version in [the lockfile](../pnpm-lock.yaml), including kanji-recognizer (MIT), Lucide (ISC with MIT portions), Google Generative AI (Apache-2.0) and Vercel Analytics (MPL-2.0).
