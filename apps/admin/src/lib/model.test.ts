import assert from "node:assert/strict";
import test from "node:test";
import {
    blankRecord,
    decodeStore,
    encodeStore,
    eventStatus,
    filterRecords,
    fixtures,
    safeUrl,
    validate,
} from "./model.ts";

const data = fixtures(new Date("2026-11-13T12:00:00Z"));
test("all synthetic fixtures satisfy schema requirements and round-trip", () => {
    for (const r of data) assert.deepEqual(validate(r, data), {});
    assert.deepEqual(decodeStore(encodeStore(data)).records, data);
});
test("event dates, both translations and unsafe links cannot be saved", () => {
    const record = structuredClone(data[0]);
    assert.ok(record);
    record.fields.endTime = record.fields.startTime ?? "";
    record.fields.titleFr = " ";
    record.fields.detailsUrl = "javascript:alert(1)";
    const errors = validate(record);
    assert.ok(errors.endTime);
    assert.ok(errors.titleFr);
    assert.ok(errors.detailsUrl);
    assert.equal(safeUrl("//example.org", true), false);
    assert.equal(safeUrl("data:text/html,x"), false);
});
test("upcoming is derived from end time; search and tabs compose", () => {
    const now = new Date("2026-11-13T12:00:00Z").getTime();
    assert.equal(filterRecords(data, "events", "", "upcoming", "default", now).length, 3);
    assert.equal(filterRecords(data, "events", "git", "past", "default", now).length, 1);
    assert.equal(eventStatus(data[0]!, Date.parse(data[0]!.fields.endTime!) + 1), "Past");
});
test("public member retirement is reversible and not an authorization change", () => {
    const records = structuredClone(data);
    const member = records.find(r => r.kind === "members");
    assert.ok(member);
    member.retiredAt = new Date().toISOString();
    assert.equal(filterRecords(records, "members", "", "active").length, 3);
    assert.equal(filterRecords(records, "members", "", "retired").length, 1);
    member.retiredAt = null;
    assert.equal(filterRecords(records, "members", "", "active").length, 4);
    const duplicate = blankRecord("members", "new");
    duplicate.fields.email = member.fields.email?.toUpperCase() ?? "";
    assert.ok(validate(duplicate, records).email);
});
test("bad persisted data is rejected instead of silently replaced", () => {
    assert.throws(() => decodeStore('{"version":9,"records":[]}'));
    assert.throws(() => decodeStore('{"version":1,"records":[{}]}'));
    assert.throws(() => decodeStore(encodeStore([data[0]!, data[0]!])));
});
