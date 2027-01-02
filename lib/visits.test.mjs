import test from "node:test";
import assert from "node:assert/strict";
import { localDay, parseVisit, recordVisit } from "./visits.ts";

test("a first visit is new, and the same day is counted once", () => {
    const first = recordVisit(null, "2027-01-02");
    assert.deepEqual(first, { record: { last: "2027-01-02", days: 1 }, gap: "new", days: "1" });
    assert.equal(recordVisit(first.record, "2027-01-02"), null);
});

test("gaps fall into the right bucket, across months and years", () => {
    const gap = (last, today) => recordVisit({ last, days: 1 }, today).gap;
    assert.equal(gap("2026-12-31", "2027-01-01"), "1");
    assert.equal(gap("2026-12-31", "2027-01-02"), "2-7");
    assert.equal(gap("2026-12-31", "2027-01-07"), "2-7");
    assert.equal(gap("2026-12-31", "2027-01-08"), "8-30");
    assert.equal(gap("2026-12-31", "2027-01-31"), "31+");
});

test("days are bucketed but stored exactly", () => {
    const v = recordVisit({ last: "2027-01-01", days: 9 }, "2027-01-02");
    assert.equal(v.record.days, 10);
    assert.equal(v.days, "8+");
});

test("a clock that went back sends nothing", () => assert.equal(recordVisit({ last: "2027-01-05", days: 2 }, "2027-01-02"), null));

test("damaged storage counts as no record", () => {
    for (const raw of [null, "", "{", "3", '{"last":"x","days":1}', '{"last":"2027-01-01","days":0}']) assert.equal(parseVisit(raw), null);
    assert.deepEqual(parseVisit('{"last":"2027-01-01","days":2}'), { last: "2027-01-01", days: 2 });
});

test("the day is the visitor's own calendar day", () => assert.equal(localDay(new Date(2027, 0, 2, 23, 59)), "2027-01-02"));
