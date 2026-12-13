import { test } from "node:test";
import assert from "node:assert/strict";
import { TAILLE_PAGE, toutLire } from "./base.ts";

const table = Array.from({ length: 1234 }, (_, i) => i);
const page = (de: number, a: number) => Promise.resolve({ data: table.slice(de, a + 1), error: null });

test("base : au-delà de 1 000 lignes, on lit toutes les pages", async () => {
  const { data } = await toutLire(page);
  assert.equal(data?.length, 1234);
  assert.deepEqual(data?.slice(TAILLE_PAGE - 1, TAILLE_PAGE + 1), [999, 1000]);
});

test("base : une page en erreur, et rien n'est rendu", async () => {
  const { data, error } = await toutLire((de) => Promise.resolve(de ? { data: null, error: "coupure" } : { data: table.slice(0, TAILLE_PAGE), error: null }));
  assert.equal(data, null);
  assert.equal(error, "coupure");
});
