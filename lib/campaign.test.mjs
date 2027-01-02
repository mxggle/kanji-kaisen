import test from "node:test";
import assert from "node:assert/strict";
import { campaignFrom } from "./campaign.ts";

test("reads source and campaign next to a shared set", () => {
    assert.equal(campaignFrom("?k=手靴&utm_source=X&utm_campaign=teachers_jan27"), "x/teachers_jan27");
    assert.equal(campaignFrom("?utm_source=nichijo"), "nichijo");
});

test("ignores missing and unsafe tags", () => {
    for (const s of ["", "?k=手", "?utm_campaign=a", "?utm_source=a%40b.com", `?utm_source=${"a".repeat(41)}`]) assert.equal(campaignFrom(s), null);
});
