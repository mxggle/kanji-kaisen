# Chinese character collection

The gallery has 137 stable slots. Each has a Japanese anchor and a reviewed Mandarin sense in [entries.json](../lib/hanzi/entries.json). Each row holds the Japanese anchor, simplified form, traditional form, pinyin, English gloss and the two Unicode stroke totals in that order. These are learning cards for one sense per character. They do not cover the entire Japanese atlas or all possible readings.

## Coverage and editorial choices

137 of 137 anchors have both modern forms, a Mandarin reading, a gloss, and three recorded early images. There are 137 distinct characters per script. No slots were dropped or filled with conjectural forms. 108 use the same code point in all three editions. The table lists every other slot, in Japanese, simplified Chinese and traditional Chinese order. Shared Unicode code points can still have regional design differences.

| Relationship | Count | All differences |
| --- | ---: | --- |
| Japanese matches traditional | 18 | 後后後 復复復 風风風 鬱郁鬱 員员員 係系係 備备備 見见見 遠远遠 門门門 冊册冊 馬马馬 鳥鸟鳥 魚鱼魚 貝贝貝 車车車 長长長 宮宫宮 |
| Japanese matches simplified | 6 | 礼礼禮 学学學 麦麦麥 画画畫 宝宝寶 黄黄黃 |
| Japanese has its own form | 1 | 黒黑黑 |
| All three differ | 4 | 歯齿齒 発发發 戸户戶 糸丝絲 |

- For ambiguous variants, the chosen sense determines the pair. 后 represents 後 for “behind”, 复 represents 復 for “return”, 郁 represents 鬱 for “gloomy”, 系 represents 係 for “connection”, and 发 represents 發 for “send out”. A query only searches this finite collection. There is no automatic conversion of arbitrary text.
- 长 / 長 is cháng for “long”, 教 is jiāo for “teach”, 斗 is dǒu for “dipper” and 干 is gān for “oppose”. 干 in this card represents the ancient 干 itself. The unrelated traditional forms 乾 and 幹 would require different evidence. 学 / 學 is xué for “learn”. 走 is zǒu for “walk” in modern Mandarin.
- Japanese remains at `/`. Chinese links start with `/zh/simplified` or `/zh/traditional`. A URL records the edition, so refreshing, bookmarking and using Back keep it. Choosing Japanese explicitly returns to the original routes. The Chinese practice and learned sets are local, with one key per script. There is no Japanese account sync for these sets.

## Reading and meaning evidence

Each [evidence record](../lib/hanzi/evidence.json) is keyed by the stable gallery anchor. It identifies the selected gloss, the source character for the English terms, and the field and locator for the chosen reading of each distinct form. For “send out”, for instance, the gloss comes from 發. For “long”, cháng is attested at 长 U+957F in `kXHC1983` 0121.040 and at 長 U+9577 in `kHanyuPinyin` 64050.010. The two forms have separate evidence. 學 and 学 have separate xué entries at 1308.121 and 1308.120. The four readings for 員, 宮, 戶 and 黃 use `kMandarin` directly without dictionary locators.

The checker verifies each cited pronunciation at its own code point, both directions of each distinct simplified/traditional mapping, stroke totals, the selected gloss against the reviewed list, and the presence of the cited English terms in that specific `kDefinition`. Unihan lists pronunciations and meanings independently. Pairing the reading with a particular sense and adapting the gloss require editorial judgment. A matching term alone cannot establish that pairing. The card’s expandable source note makes these choices inspectable.

## Image catalogue labels

Each link, alternative text and visible name follows the file for that stage in the [manifest](../lib/core/ancient-forms.json). The series-level `etymon` groups images. Eight stages have catalogue characters that differ from that field, affecting sixteen placements across both Chinese editions.

| Simplified / traditional | Series etymon | Oracle bone | Bronze | Seal |
| --- | --- | --- | --- | --- |
| 复 / 復 | 复 | 复 | 復 | 復 |
| 风 / 風 | 鳳 | 鳳 | 鳳 | 風 |
| 礼 / 禮 | 豊 | 豊 | 豊 | 禮 |
| 学 / 學 | 學 | 學 | 學 | 斆 |
| 骨 | 冎 | 冎 | 冎 | 骨 |
| 发 / 發 | 發 | 發 | 㢭 | 發 |
| 契 | 㓞 | 㓞 | 㓞 | 契 |

A catalogue name alone cannot establish an etymological relationship or an error in an image. Origin notes are separately attributed. Interpolations are visual transitions. The collection does not use Japanese stroke drawings to teach Chinese writing.

## Sources and reproduction

- [Unihan 18.0.0](https://www.unicode.org/Public/18.0.0/ucd/Unihan.zip), © 1991–2026 Unicode, Inc. [Unicode License v3](../public/hanzi/UNICODE-LICENSE.txt). The zip used here has SHA-256 `4c93ea9c1f636451729a840978f1667a53886af37ba854fdcce109721c63d43e`. The [UAX #38 fields](https://unicode.org/reports/tr38/) used were kSimplifiedVariant, kTraditionalVariant, kMandarin, kXHC1983, kHanyuPinyin, kDefinition and kTotalStrokes. For multiple stroke totals we use the first Unicode total for that code point. These counts can differ from local handwriting conventions. English glosses are short editorial adaptations. The downloadable archive is the input to the provenance checker.
- [Noto Serif CJK](https://github.com/notofonts/noto-cjk/tree/main/Serif) Regular 2.003, © 2017–2024 Adobe, under [SIL OFL 1.1](../public/hanzi/OFL.txt). SC and TC subsets include the character set and captions. The browser loads web fonts for text. The WebGL renderer uses each region's baked modern sheet and full-size batches. The original Japanese textures remain unchanged.
- Early writing uses the unchanged [ancient manifest](../lib/core/ancient-forms.json), Wikimedia Commons public-domain and CC0 files and Academia Sinica 小學堂 CC0 images. Origin notes are the existing English Wiktionary adaptations under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Revision IDs](../lib/core/etymology.wiktionary.json) stay in the source layer. The Chinese data table contains no copied origin notes.

With the corresponding archive in `data-cache/`, FontTools with WOFF2 support, the Noto collection, Playwright and Chromium available, run the following. Use `CHROMIUM_PATH` for a custom installation.

```sh
python3 scripts/check-hanzi.py data-cache/Unihan.zip
python3 scripts/subset-hanzi.py /path/to/NotoSerifCJK-Regular.ttc
pnpm data:gallery simplified
pnpm data:gallery traditional
pnpm test
```

After a production build, run `pnpm start --hostname 127.0.0.1 --port 3023` and `node --experimental-strip-types scripts/check-hanzi-build.mjs` to check 137 Japanese detail URLs, 274 Chinese wall links and detail pages, and all 822 image positions (image path, alternative text, visible name and record URL). The script also checks server-rendered menu links for 齿 / 齒 practice and `chi3` search in both directions.
