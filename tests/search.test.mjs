import test from "node:test";
import assert from "node:assert/strict";
import { isIsoDate, monthStart, monthWeeks, nightsBetween, shiftDays, shortDate } from "../lib/calendar.ts";
import { checkSearchDates, friendlySearchErrors } from "../lib/search-validation.ts";

test("griglia del mese a partire dal lunedì", () => {
  const weeks = monthWeeks("2027-01-01"); // 1/1/2027 è venerdì
  assert.deepEqual(weeks[0], [null, null, null, null, "2027-01-01", "2027-01-02", "2027-01-03"]);
  assert.equal(weeks.flat().filter(Boolean).length, 31);
  assert.ok(weeks.every((week) => week.length === 7));
  assert.equal(monthWeeks("2027-02-01").flat().filter(Boolean).length, 28);
  assert.equal(monthWeeks("2028-02-01").flat().filter(Boolean).length, 29);
});

test("mesi, giorni e notti", () => {
  assert.equal(monthStart("2026-12-18", 1), "2027-01-01");
  assert.equal(monthStart("2027-01-31", -1), "2026-12-01");
  assert.equal(shiftDays("2026-12-31", 1), "2027-01-01");
  assert.equal(nightsBetween("2027-03-27", "2027-04-03"), 7); // passaggio all'ora legale
  assert.equal(isIsoDate("2027-02-30"), false);
  assert.equal(isIsoDate("2027-02-28"), true);
  assert.equal(shortDate("2027-01-13"), "mer 13 gen");
});

test("date della ricerca: messaggi chiari invece di 'after:today'", () => {
  const today = "2026-12-18";
  assert.deepEqual(checkSearchDates("", "", today), { ok: true });
  assert.equal(checkSearchDates("2026-12-10", "2026-12-15", today).message, "La data di arrivo è già passata: scegli un giorno da domani in poi.");
  assert.match(checkSearchDates("2026-12-18", "2026-12-20", today).message, /oggi/);
  assert.equal(checkSearchDates("2027-01-10", "", today).field, "check_out");
  assert.equal(checkSearchDates("2027-01-10", "2027-01-10", today).field, "check_out");
  assert.match(checkSearchDates("2027-01-10", "2027-02-20", today).message, /fino a 30 notti.*09\/02\/2027/);
  assert.deepEqual(checkSearchDates("2026-12-19", "2027-01-18", today), { ok: true });
});

test("errori 422 del backend in frasi semplici, senza duplicati", () => {
  const messages = friendlySearchErrors({ check_in: ["Il campo check in deve essere una data successiva a today."], "rooms.0.adults": ["x"], "rooms.1.children.0": ["y"] });
  assert.equal(messages.length, 2);
  assert.ok(messages.every((message) => !/today|campo/.test(message)));
  assert.deepEqual(friendlySearchErrors(undefined), []);
});
