import { test } from "node:test";
import assert from "node:assert/strict";
import { agesValides, zoneValide } from "./preferences.ts";
import { AURAY, NANTES, VANNES, centreDe, zoneDe } from "./geo.ts";

test("préférences : on ne relit que des âges de 3 à 9 ans et une zone connue (DEC-44)", () => {
  assert.deepEqual(agesValides([4, 7, 4, 12, "5", 3.5]), [4, 7]);
  assert.deepEqual(agesValides("n'importe quoi"), []);
  assert.equal(zoneValide("vannes"), "vannes");
  assert.equal(zoneValide("paris"), null);
});

test("zones : la zone d'un point, et d'où compter sans position", () => {
  assert.equal(zoneDe(NANTES), "nantes");
  assert.equal(zoneDe(AURAY), "vannes");
  assert.equal(zoneDe({ lat: 48.85, lon: 2.35 }), null); // Paris
  assert.deepEqual(centreDe("vannes"), VANNES);
});
