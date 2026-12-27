"""Compare each selected reading and its gloss evidence to the pinned Unihan release.

This checks provenance. Unihan does not pair every kDefinition sense with a
pronunciation. The sense selected for a card remains an editorial decision.
"""
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile

root = Path(__file__).resolve().parent.parent
archive = Path(sys.argv[1])
if sha256(archive.read_bytes()).hexdigest() != "4c93ea9c1f636451729a840978f1667a53886af37ba854fdcce109721c63d43e":
    raise ValueError("Expected the Unihan 18.0.0 archive documented in docs/hanzi.md")
entries = json.loads((root / "lib/hanzi/entries.json").read_text())
evidence = json.loads((root / "lib/hanzi/evidence.json").read_text())
chars = {c for row in entries for c in row[1:3]}
data = defaultdict(dict)
with ZipFile(archive) as release:
    for part in ("Variants", "Readings", "IRGSources"):
        for line in release.open(f"Unihan_{part}.txt"):
            if line.startswith(b"U+"):
                code, field, value = line.decode().strip().split("\t")
                char = chr(int(code[2:], 16))
                if char in chars:
                    data[char][field] = value


def supports(char, field, locator, pinyin):
    """Only the cited location of this code point counts."""
    value = data[char].get(field, "")
    if field == "kMandarin":
        return not locator and pinyin in value.split()
    if field not in ("kXHC1983", "kHanyuPinyin") or not locator:
        return False
    for group in value.split():
        ref, readings = group.split(":", 1)
        if ref == locator and pinyin in readings.split(","):
            return True
    return False


def variants(char, field):
    return {chr(int(code, 16)) for code in re.findall(r"U\+([0-9A-F]+)", data[char].get(field, ""))}


if len(entries) != 137 or set(evidence) != {row[0] for row in entries}:
    raise ValueError("Expected one evidence record per gallery slot")
for anchor, sc, tc, pinyin, meaning, simple, traditional in entries:
    record = evidence[anchor]
    if set(record["reading"]) != {sc, tc}:
        raise ValueError(f"{anchor}: missing or unrelated reading reference")
    for char, count in [(sc, simple), (tc, traditional)]:
        if int(data[char]["kTotalStrokes"].split()[0]) != count:
            raise ValueError(f"{char}: incorrect stroke count")
        field, locator = record["reading"][char]
        if not supports(char, field, locator, pinyin):
            raise ValueError(f"{char}: {pinyin} absent from {field} {locator}")
    if sc != tc and (tc not in variants(sc, "kTraditionalVariant") or sc not in variants(tc, "kSimplifiedVariant")):
        raise ValueError(f"{anchor}: unconfirmed variant pair {sc} / {tc}")
    source = record["source"]
    if source not in {sc, tc} or record["sense"] != meaning or not record["terms"]:
        raise ValueError(f"{anchor}: missing or stale selected sense")
    definition = data[source]["kDefinition"]
    for term in record["terms"]:
        if not term or not re.search(r"\b" + re.escape(term) + r"\b", definition):
            raise ValueError(f"{anchor}: {term!r} absent from {source} kDefinition")

print(f"{len(entries)} cards, {2 * len(entries)} script-specific reading and stroke checks.")
print("Selected English glosses match the reviewed list and cited terms. Sense pairing remains editorial.")
