import { test } from "node:test";
import assert from "node:assert/strict";
import { imageASupprimer, nomDeFichier, note } from "./captures.ts";

test("captures : une note complète passe", () => {
  assert.deepEqual(note(["abc.jpg", "publiee", "", "a-c-abc-1,a-c-abc-2"]), {
    chemin: "abc.jpg", etat: "publiee", motif: null, sortieIds: ["a-c-abc-1", "a-c-abc-2"],
  });
  assert.equal(note(["abc.jpg", "illisible", "date absente"]).motif, "date absente");
});

test("captures : on refuse une note incomplète", () => {
  assert.throws(() => note(["abc.jpg", "en_attente"]), /usage/);
  assert.throws(() => note(["abc.jpg", "publiee"]), /ids/); // une sortie publiée doit se retrouver
  assert.throws(() => note(["abc.jpg", "a_revoir", "heure lue sur la capture"]), /ids/);
  assert.throws(() => note(["abc.jpg", "ecartee"]), /motif/);
  assert.throws(() => note(["abc.jpg", "publiee", "", "c-abc-1"]), /a-/);
});

test("captures : on garde l'image tant que la gérante doit la regarder", () => {
  assert.equal(imageASupprimer("publiee"), true);
  assert.equal(imageASupprimer("ecartee"), true);
  assert.equal(imageASupprimer("a_revoir"), false);
  assert.equal(imageASupprimer("illisible"), false);
});

test("captures : un chemin n'est qu'un nom de fichier, jamais un chemin vers un autre dossier", () => {
  assert.equal(nomDeFichier("3f2a9b1c-0000-4000-8000-000000000000.jpg"), true);
  assert.equal(nomDeFichier("../.github/workflows/x.yml"), false);
  assert.equal(nomDeFichier("a/b.jpg"), false);
  assert.throws(() => note(["../x.jpg", "illisible", "motif"]), /chemin/);
});
