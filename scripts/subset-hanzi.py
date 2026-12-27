"""Subset Noto Serif CJK Regular 2.003 (OFL 1.1). Needs fonttools[woff]."""
import json
import pathlib
import sys
from fontTools import subset
from fontTools.ttLib import TTFont

root = pathlib.Path(__file__).resolve().parent.parent
entries = json.loads((root / "lib/hanzi/entries.json").read_text())
extra = "永甲骨文金篆書书楷学學探習习練练墨教解鳳豊冎㓞"
manifest = json.loads((root / "lib/core/ancient-forms.json").read_text())
labels = "".join(
    manifest["files"][manifest["chars"][anchor][stage]]["char"]
    for anchor, *_ in entries for stage in ("oracle", "bronze", "seal")
)
evidence = json.loads((root / "lib/hanzi/evidence.json").read_text())
examples = "".join(c for row in evidence.values() for c in row.get("note", "") if "\u3400" <= c <= "\u9fff")
text = extra + labels + examples + "".join(s + t for _, s, t, *_ in entries)
for face, region in [(2, "SC"), (3, "TC")]:
    font = TTFont(sys.argv[1], fontNumber=face, recalcTimestamp=False)
    assert font["name"].getDebugName(1) == "Noto Serif CJK " + region
    assert not set(map(ord, text)).difference(font.getBestCmap())
    options = subset.Options()
    options.name_IDs += [0, 13, 14]
    options.layout_features = []
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    font.flavor = "woff2"
    font.save(root / f"public/hanzi/{region}.woff2")
