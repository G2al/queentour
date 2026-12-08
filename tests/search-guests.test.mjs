import test from "node:test";
import assert from "node:assert/strict";
import { parseSearchRooms, fitsSearchRooms, roomOccupants } from "../lib/search-guests.ts";
test("camere e bambini mantengono le età attraverso la query senza creare date di nascita", () => {
  const rooms = [{ adults: 2, children: [0, 7] }, { adults: 1, children: [15] }];
  assert.deepEqual(parseSearchRooms(JSON.stringify(rooms)), rooms);
  assert.equal(roomOccupants(rooms[0]), 4);
  assert.equal(JSON.stringify(rooms).includes("birth_date"), false);
});
test("capienza: ogni gruppo deve poter stare in una tipologia disponibile", () => {
  const rooms = [{ adults: 2, children: [6] }, { adults: 1, children: [] }];
  assert.equal(fitsSearchRooms([2], rooms), false);
  assert.equal(fitsSearchRooms([2, 4], rooms), true);
});
test("rifiuta zero adulti, oltre quattro ospiti, età mancanti e oltre quattro camere", () => {
  for (const invalid of [[], [{ adults: 0, children: [6] }], [{ adults: 3, children: [4, 8] }], [{ adults: 2, children: [null] }], [{ adults: 2, children: [-1] }], Array.from({ length: 5 }, () => ({ adults: 1, children: [] }))]) assert.throws(() => parseSearchRooms(JSON.stringify(invalid)));
  assert.throws(() => parseSearchRooms("invalid"));
  assert.equal(parseSearchRooms(undefined), null);
});
