import test from "node:test";
import assert from "node:assert/strict";
import { birthDateFromAge, canSearchStays, childBandsText, defaultStayOption, overbookedTypes, penaltyNeedsReview, splitOptions, supplementLabel, teensAsAdults, problemsOf, retryAfterSeconds, sortStayResults, staySearchQuery, visibleCancellation } from "../lib/stays.ts";

test("serializza camere e bambini nel formato rooms[i][...] di Laravel (§1.3)", () => {
  const query = staySearchQuery({ destination: "hurghada", check_in: "2027-01-10", check_out: "2027-01-17", rooms: [{ adults: 2, children: [10, 8] }, { adults: 1, children: [] }] });
  const params = new URLSearchParams(query);
  assert.equal(params.get("destination"), "hurghada");
  assert.equal(params.get("rooms[0][adults]"), "2");
  assert.deepEqual(params.getAll("rooms[0][children][]"), ["10", "8"]);
  assert.equal(params.get("rooms[1][adults]"), "1");
  assert.equal(params.getAll("rooms[1][children][]").length, 0);
  assert.ok(query.includes("rooms%5B0%5D%5Badults%5D=2"), "le parentesi devono essere codificate");
  assert.ok(!query.includes("rooms=") && !query.includes("%7B"), "niente JSON né chiavi ripetute");
});

test("senza destinazione la ricerca copre tutte le destinazioni", () => {
  assert.equal(new URLSearchParams(staySearchQuery({ check_in: "2027-01-10", check_out: "2027-01-12", rooms: [{ adults: 2, children: [] }] })).has("destination"), false);
});

test("cerca solo con date coerenti, 1-4 camere ed età di ogni bambino", () => {
  const rooms = [{ adults: 2, children: [] }];
  assert.equal(canSearchStays({ check_in: "2027-01-10", check_out: "2027-01-17", rooms }), true);
  assert.equal(canSearchStays({ check_in: "2027-01-10", check_out: "2027-01-10", rooms }), false);
  assert.equal(canSearchStays({ check_in: "2027-01-10", rooms }), false);
  assert.equal(canSearchStays({ check_in: "2027-01-10", check_out: "2027-01-17", rooms: [{ adults: 2, children: [null] }] }), false);
  assert.equal(canSearchStays({ check_in: "2027-01-10", check_out: "2027-01-17", rooms: Array(5).fill({ adults: 1, children: [] }) }), false);
});

test("mantiene l'ordine del backend e sposta in fondo su richiesta e non disponibili", () => {
  const hit = (id, status) => ({ packageId: id, status });
  assert.deepEqual(sortStayResults([hit(1, "unavailable"), hit(2, "available"), hit(3, "on_request"), hit(4, "available")]).map((value) => value.packageId), [2, 4, 3, 1]);
});

test("propone la camera disponibile più economica, poi quella su richiesta", () => {
  const option = (id, status) => ({ roomTypeId: id, status });
  assert.equal(defaultStayOption([option(1, "unavailable"), option(2, "on_request"), option(3, "available")]).roomTypeId, 3);
  assert.equal(defaultStayOption([option(1, "unavailable"), option(2, "on_request")]).roomTypeId, 2);
  assert.equal(defaultStayOption([option(1, "unavailable")]), null);
});

test("nasconde la fascia gratuita già scaduta e segnala le penali da verificare (§2.5)", () => {
  const bands = [
    { from: null, to: "2026-12-14", label: "Cancellazione gratuita", penalty: 0, manualReview: false },
    { from: "2026-12-15", to: "2027-01-09", label: "Penale 2 notti", penalty: null, manualReview: false },
    { from: "2027-01-10", to: null, label: "No-show", penalty: 721, manualReview: true },
  ];
  assert.deepEqual(visibleCancellation(bands, "2026-12-15").map((band) => band.label), ["Penale 2 notti", "No-show"]);
  assert.equal(visibleCancellation(bands, "2026-12-14").length, 3);
  assert.equal(penaltyNeedsReview(bands[0]), false);
  assert.equal(penaltyNeedsReview(bands[1]), true);
  assert.equal(penaltyNeedsReview(bands[2]), true);
});

test("availabilityProblems vuoto arriva come [] da PHP", () => {
  assert.deepEqual(problemsOf([]), {});
  assert.deepEqual(problemsOf({ "items.0.rooms.0": "Release superato" }), { "items.0.rooms.0": "Release superato" });
  assert.deepEqual(problemsOf(undefined), {});
});

test("Retry-After in secondi o come data HTTP", () => {
  assert.equal(retryAfterSeconds("12"), 12);
  assert.equal(retryAfterSeconds(null), 60);
  assert.equal(retryAfterSeconds("abc"), 60);
  assert.equal(retryAfterSeconds("9999"), 120);
  const now = Date.parse("2026-12-15T10:00:00Z");
  assert.equal(retryAfterSeconds("Tue, 15 Dec 2026 10:00:30 GMT", now), 30);
});

test("filtri stelle e nome passano al backend (§9.5)", () => {
  const params = new URLSearchParams(staySearchQuery({ check_in: "2027-01-10", check_out: "2027-01-12", rooms: [{ adults: 2, children: [] }], stars: "4", search: "  Palacio " }));
  assert.equal(params.get("stars"), "4");
  assert.equal(params.get("search"), "Palacio");
});

test("anno di nascita da giorno, mese ed età al check-in", () => {
  // 11 anni al 13/01/2027: compleanno già passato → 2016, ancora da compiere → 2015.
  assert.equal(birthDateFromAge(5, 1, 11, "2027-01-13"), "2016-01-05");
  assert.equal(birthDateFromAge(13, 1, 11, "2027-01-13"), "2016-01-13");
  assert.equal(birthDateFromAge(14, 1, 11, "2027-01-13"), "2015-01-14");
  assert.equal(birthDateFromAge(10, 3, 11, "2027-01-13"), "2015-03-10");
  assert.equal(birthDateFromAge(29, 2, 3, "2027-06-01"), "2024-02-29");
  assert.equal(birthDateFromAge(29, 2, 4, "2027-06-01"), null);
  assert.equal(birthDateFromAge(31, 4, 4, "2027-06-01"), null);
});

test("ragazzi che il listino conta come adulti e fasce dei bambini (§9.2)", () => {
  const rules = { adultFromAge: 13, childMaxAge: 12, children: [{ position: 1, ageBands: [{ minAge: 0, maxAge: 12 }] }, { position: 2, ageBands: [{ minAge: 0, maxAge: 6 }, { minAge: 7, maxAge: 12 }] }] };
  assert.equal(teensAsAdults([15, 12, 13, 17, null], rules), 3);
  assert.equal(teensAsAdults([15], null), 0);
  assert.equal(childBandsText(rules), "1° bambino 0–12 anni; 2° bambino 0–6 o 7–12 anni");
});

test("separa le camere escluse per occupazione (§9.4)", () => {
  const { fitting, excluded } = splitOptions([{ roomTypeId: 6, reasonCode: null }, { roomTypeId: 10, reasonCode: "occupancy" }, { roomTypeId: 7 }]);
  assert.deepEqual(fitting.map((option) => option.roomTypeId), [6, 7]);
  assert.deepEqual(excluded.map((option) => option.roomTypeId), [10]);
});

test("segnala camere dello stesso tipo oltre quelle libere (§8.2)", () => {
  const sea = { roomTypeId: 7, availableRooms: 1, status: "available", name: "Sea View" };
  const lagoon = { roomTypeId: 6, availableRooms: 7, status: "available", name: "Lagoon" };
  assert.deepEqual(overbookedTypes([sea, sea, lagoon]), [{ name: "Sea View", requested: 2, free: 1 }]);
  assert.deepEqual(overbookedTypes([sea, lagoon, null]), []);
});

test("nome del supplemento nella lingua del sito (§9.6)", () => {
  assert.equal(supplementLabel({ label: "Cenone di Natale", labelEn: "Christmas Eve dinner" }, "en"), "Christmas Eve dinner");
  assert.equal(supplementLabel({ label: "Cenone di Natale", labelEn: null }, "en"), "Cenone di Natale");
  assert.equal(supplementLabel({ label: "Cenone di Natale", labelEn: "Christmas Eve dinner" }, "it"), "Cenone di Natale");
});
