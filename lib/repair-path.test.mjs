import test from "node:test";
import assert from "node:assert/strict";
import { repairDoubleEncoded } from "./repair-path.ts";

test("restores a kanji encoded twice, encoded or already decoded once", () => {
    assert.equal(repairDoubleEncoded("%C3%A4%C2%B9%C2%9E"), "乞");
    assert.equal(repairDoubleEncoded(decodeURIComponent("%C3%A9%C2%A0%C2%93")), "頓");
});

test("leaves everything else alone", () => {
    for (const s of ["乞", "%E4%B9%9E", "abc", "%C3%A4", "%", ""]) assert.equal(repairDoubleEncoded(s), null);
});
