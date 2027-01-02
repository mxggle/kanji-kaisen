"""Builds lib/ja/word-frequency.json: how common each example word is.

    pip install wordfreq && python3 scripts/build-word-frequency.py

Worksheets use it to choose the two words per kanji. Values are Zipf
frequencies times 10 (50 = about 100 times per million words). Words that
wordfreq doesn't know are left out.
"""
import json
import math
from importlib.metadata import version
from pathlib import Path

from wordfreq import get_frequency_dict

ROOT = Path(__file__).resolve().parent.parent
kanji = json.loads((ROOT / "lib/atlas/kanji-atlas.json").read_text())["kanji"]
known = get_frequency_dict("ja", "best")

words = {}
for record in kanji:
    for example in record["examples"]:
        word = example["word"]
        if len(word) > 4 or example.get("special"):
            continue
        hit = known.get(word) or known.get(word.removesuffix("する"))
        if hit:
            words[word] = round(10 * (math.log10(hit) + 9))

out = {
    "source": f"wordfreq {version('wordfreq')} by Robyn Speer, https://github.com/rspeer/wordfreq",
    "license": "CC BY-SA 4.0",
    "note": "Built by scripts/build-word-frequency.py. words = Zipf frequency times 10.",
    "words": dict(sorted(words.items())),
}
(ROOT / "lib/ja/word-frequency.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
print(len(words), "words")
