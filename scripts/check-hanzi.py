"""Check the curated Chinese gallery against a local Unicode Unihan 18 archive."""
from collections import defaultdict
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile

root = Path(__file__).resolve().parent.parent
entries = json.loads((root / "lib/hanzi/entries.json").read_text())
chars = {c for row in entries for c in row[:3]}
data = defaultdict(dict)
with ZipFile(sys.argv[1]) as archive:
    for part in ("Variants", "Readings", "IRGSources"):
        for line in archive.open(f"Unihan_{part}.txt"):
            if not line.startswith(b"U+"):
                continue
            code, field, value = line.decode().strip().split("\t")
            char = chr(int(code[2:], 16))
            if char in chars:
                data[char][field] = value

for anchor, sc, tc, pinyin, meaning, simple, traditional in entries:
    readings = set()
    for char, strokes in [(sc, simple), (tc, traditional)]:
        fields = data[char]
        assert int(fields["kTotalStrokes"].split()[0]) == strokes, (anchor, char)
        readings.update(fields.get("kMandarin", "").split())
        for group in fields.get("kHanyuPinyin", "").split():
            readings.update(group.split(":")[-1].split(","))
    assert pinyin in readings, (anchor, pinyin, readings)
    assert meaning and any(data[c].get("kDefinition") for c in (sc, tc)), anchor
    if sc != tc:
        variants = re.findall(r"U\+([0-9A-F]+)", data[sc]["kTraditionalVariant"])
        assert ord(tc) in {int(code, 16) for code in variants}, anchor
print(f"Verified {len(entries)} pairs, readings, stroke counts and definition coverage")
