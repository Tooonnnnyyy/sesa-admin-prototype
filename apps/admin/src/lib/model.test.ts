/**
 * [INPUT]: depends on node:test; model, permissions and seed from this folder.
 * [OUTPUT]: unit tests for fixtures, validation, change-request diffs, statuses, permissions and
 *           the issue #437 review rules (draft status, conflict check, no self-review).
 * [POS]: the regression net for apps/admin domain logic (run: pnpm --filter admin test).
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import assert from "node:assert/strict";
import test from "node:test";
import {
    applyPayload,
    decode,
    diff,
    encode,
    eventStatus,
    hasConflict,
    project,
    registrationsCsv,
    safeUrl,
    validateEvent,
    validateMember,
    validateResource,
    weeklyRegistrations,
} from "./model.ts";
import { can, canDecide, settingsTabsFor, widgetsFor, writeMode } from "./permissions.ts";
import { seed } from "./seed.ts";

const NOW = new Date("2026-11-27T12:00:00Z");
const data = seed(NOW);
const member = (id: string) => {
    const m = data.members.find(x => x.id === id);
    assert.ok(m, id);
    return m;
};

test("fixtures mirror the live roster and pass validation", () => {
    assert.equal(data.members.length, 36);
    assert.equal(data.teams.length, 7);
    for (const e of data.events) assert.deepEqual(validateEvent(e), {}, e.id);
    for (const r of data.resources) assert.deepEqual(validateResource(r), {}, r.id);
    for (const m of data.members) assert.deepEqual(validateMember(m, data.members), {}, m.id);
    assert.ok(
        data.members.every(m => m.email === null),
        "no personal emails in fixtures",
    );
    assert.deepEqual(decode(encode(data)), data);
});

test("decode refuses unknown data instead of overwriting it", () => {
    assert.throws(() => decode(JSON.stringify({ version: 1, records: [] })));
    assert.throws(() => decode("[]"));
});

test("event lifecycle follows go-live, end time and cancellation", () => {
    const base = structuredClone(data.events.find(e => e.id === "resume-night-2026"));
    assert.ok(base);
    const now = NOW.getTime();
    assert.equal(eventStatus(base, now), "scheduled");
    assert.equal(eventStatus({ ...base, goLiveAt: null, announcedAt: null }, now), "ready");
    assert.equal(eventStatus({ ...base, announcedAt: NOW.toISOString() }, now), "live");
    assert.equal(eventStatus({ ...base, cancelledAt: NOW.toISOString() }, now), "cancelled");
    assert.equal(eventStatus(data.events[0] ?? base, now), "completed");
});

test("validation blocks bad dates, missing French and unsafe links", () => {
    const e = structuredClone(data.events[3]);
    assert.ok(e);
    e.endTime = e.startTime;
    e.i18n.fr.title = " ";
    e.detailsUrl = "javascript:alert(1)";
    const errors = validateEvent(e);
    assert.equal(errors.endTime, "afterStart");
    assert.equal(errors["i18n.fr.title"], "required");
    assert.equal(errors.detailsUrl, "url");
    assert.equal(safeUrl("//example.org", true), false);
    assert.equal(safeUrl("data:text/html,x"), false);
});

test("change-request payload holds only changed fields and applies back", () => {
    const before = data.events[4];
    assert.ok(before);
    const after = structuredClone(before);
    after.location = "CRX C140";
    after.i18n.fr.title = "Soirée sociale";
    const payload = diff(before as never, after as never);
    assert.deepEqual(payload, { location: "CRX C140", i18n: { fr: { title: "Soirée sociale" } } });
    const applied = applyPayload(before as never, payload) as typeof before;
    assert.equal(applied.i18n.fr.title, "Soirée sociale");
    assert.equal(applied.i18n.en.title, before.i18n.en.title);
});

test("permissions: events team requests, communications approves", () => {
    const g = data.grants;
    assert.equal(writeMode(member("yanis-siani"), "event", "create", g), "request");
    assert.equal(writeMode(member("sophia-hopkins"), "event", "create", g), "direct");
    assert.equal(can(member("sophia-hopkins"), "event.approve", g), true);
    assert.equal(can(member("zachary-velker"), "event.approve", g), false);
    assert.equal(can(member("zachary-velker"), "event.announce", g), true, "granted in fixtures");
    assert.equal(can(member("mehdi-semmar"), "event.updateLocation", g), true);
    assert.equal(can(member("mehdi-semmar"), "event.update", g), false);
    assert.equal(writeMode(member("thomas-li"), "resource", "create", g), "request");
    assert.equal(
        writeMode(member("kouakou-jedidiah-ange-emmanuel"), "resource", "create", g),
        "direct",
    );
    assert.equal(can(member("rolf-addoumie"), "permission.grant", g), true);
    assert.equal(writeMode(member("adam-thompson-sharpe"), "event", "create", g), "denied");
});

test("profile edits: self-edit is a request, leads approve only their own team", () => {
    const g = data.grants;
    const fatima = member("fatima-kanj");
    const self = { kind: "member" as const, id: fatima.id, teamKey: fatima.teamKey };
    assert.equal(writeMode(fatima, "member", "update", g, self), "request");
    assert.equal(
        writeMode(fatima, "member", "update", g, { ...self, id: "zachary-velker" }),
        "denied",
    );
    assert.equal(can(member("sophia-hopkins"), "member.approve", g, self), true);
    assert.equal(can(member("mehdi-semmar"), "member.approve", g, self), false);
});

test("registrations report: weekly counts and CSV escaping", () => {
    const weeks = weeklyRegistrations(data.events, NOW.getTime());
    assert.equal(weeks.length, 8);
    assert.ok(weeks.reduce((s, w) => s + w.count, 0) > 0);
    const e = structuredClone(data.events[3]);
    assert.ok(e?.registrations[0]);
    e.registrations[0].name = 'Lee, "Sam"';
    assert.match(registrationsCsv(e), /"Lee, ""Sam"""/);
});

test("review flow #437: conflict check compares the live record with the submitted base", () => {
    const event = data.events.find(e => e.id === "hackthehill-info-2027");
    assert.ok(event);
    const target = event as unknown as Record<string, unknown>;
    const payload = { location: "STM 117", i18n: { fr: { title: "Nouveau" } } };
    const base = project(target, payload);
    assert.deepEqual(base, {
        location: event.location,
        i18n: { fr: { title: event.i18n.fr.title } },
    });
    const cr = { operation: "update" as const, base };
    assert.equal(hasConflict(cr, target), false);
    assert.equal(hasConflict(cr, { ...target, location: "Elsewhere" }), true);
    assert.equal(hasConflict(cr, undefined), true);
    assert.equal(hasConflict({ operation: "create", base: null }, undefined), false);
    // The seeded Hack the Hill request is stale on purpose (capacity moved after submit).
    const stale = data.changeRequests.find(c => c.id === "cr-hth-location");
    assert.ok(stale);
    assert.equal(hasConflict(stale, target), true);
});

test("review flow #437: nobody decides their own request; seed shows every status", () => {
    const sophia = member("sophia-hopkins");
    const own = data.changeRequests.find(c => c.id === "cr-profile-sophia");
    const other = data.changeRequests.find(c => c.id === "cr-profile-fatima");
    assert.ok(own && other);
    const subject = { kind: "member" as const, id: "", teamKey: "communications" };
    assert.equal(
        canDecide(sophia, own, data.grants, { ...subject, id: own.entityId ?? "" }),
        false,
    );
    assert.equal(canDecide(sophia, other, data.grants, { ...subject, id: "fatima-kanj" }), true);
    assert.equal(canDecide(member("rayen-ben-tamarzizt"), own, data.grants), true);
    const yanis = data.changeRequests.filter(c => c.requesterId === "yanis-siani");
    assert.deepEqual([...new Set(yanis.map(c => c.status))].sort(), [
        "approved",
        "draft",
        "pending",
        "rejected",
    ]);
});

test("decode migrates pre-#437 saves: withdrawn becomes draft, base and syncFailedAt default to null", () => {
    const old = JSON.parse(encode(data));
    old.changeRequests[0].status = "withdrawn";
    delete old.changeRequests[0].base;
    delete old.changeRequests[0].syncFailedAt;
    const next = decode(JSON.stringify(old));
    assert.equal(next.changeRequests[0]?.status, "draft");
    assert.equal(next.changeRequests[0]?.base, null);
    assert.equal(next.changeRequests[0]?.syncFailedAt, null);
});

test("seeded requests carry no Discord sync failure", () => {
    assert.ok(data.changeRequests.every(c => c.syncFailedAt === null));
});

test("department scope: technical tools stay with Development and Co-Directors", () => {
    const g = data.grants;
    const comms = member("zachary-velker");
    const dev = data.members.find(m => m.teamKey === "development" && !m.retiredAt);
    assert.ok(dev);
    assert.deepEqual(settingsTabsFor(comms, g), ["general"]);
    assert.ok(settingsTabsFor(dev, g).includes("integrations"));
    assert.equal(settingsTabsFor(member("rayen-ben-tamarzizt"), g).length, 5);
    assert.ok(!widgetsFor(comms, g).includes("github"));
    assert.ok(widgetsFor(comms, g).includes("schedule"));
    assert.ok(widgetsFor(dev, g).includes("github"));
    assert.ok(!widgetsFor(member("yanis-siani"), g).includes("discord"));
});
