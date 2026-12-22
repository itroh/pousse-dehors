import { test } from "node:test";
import assert from "node:assert/strict";
import { depuisEquipement, horairesDuJour, type LigneHoraire } from "./lieux.ts";

const ligne = (l: Partial<LigneHoraire>): LigneHoraire => ({
  id_obj: "17", jour: null, datedebut: null, datefin: null, heuredebut: null, heurefin: null, jour_exception: null, type_horaire: "Ouverture normale", h24: "Non", ...l,
});
const normale = (jour: string, debut: string, fin: string) =>
  ligne({ jour, datedebut: "2026-08-30", datefin: "2027-07-02", heuredebut: debut, heurefin: fin });

// 2026-12-09 est un mercredi, 2026-12-13 un dimanche.
const mediatheque = [normale("mercredi", "10:00", "12:30"), normale("mercredi", "14:00:00", "19:00:00"), normale("samedi", "10:00", "19:00")];

test("horaires : les plages du jour, dans l'ordre, à la minute", () => {
  assert.deepEqual(horairesDuJour(mediatheque, "2026-12-09"), [{ debut: "10:00", fin: "12:30" }, { debut: "14:00", fin: "19:00" }]);
});

test("horaires : un jour absent d'une période connue est fermé", () => {
  assert.deepEqual(horairesDuJour(mediatheque, "2026-12-13"), []);
});

test("horaires : hors de toute période, on ne sait pas", () => {
  assert.equal(horairesDuJour(mediatheque, "2027-08-04"), null);
  assert.equal(horairesDuJour([], "2026-12-09"), null);
});

test("horaires : une exception datée l'emporte", () => {
  const ferme = [...mediatheque, ligne({ jour: "mercredi", jour_exception: "2026-12-09", type_horaire: "Fermeture exceptionnelle" })];
  assert.deepEqual(horairesDuJour(ferme, "2026-12-09"), []);
  const autre = [...mediatheque, ligne({ jour: "mercredi", jour_exception: "2026-12-09", type_horaire: "Ouverture exceptionnelle", heuredebut: "15:00:00", heurefin: "17:00:00" })];
  assert.deepEqual(horairesDuJour(autre, "2026-12-09"), [{ debut: "15:00", fin: "17:00" }]);
});

test("horaires : fermeture longue et ouverture 24 h sur 24", () => {
  const travaux = [...mediatheque, ligne({ type_horaire: "Fermeture longue", datedebut: "2026-12-01", datefin: "2026-12-31" })];
  assert.deepEqual(horairesDuJour(travaux, "2026-12-09"), []);
  assert.deepEqual(horairesDuJour([ligne({ jour: "mercredi", datedebut: "2026-01-01", datefin: "2027-01-01", h24: "Oui" })], "2026-12-09"), [{ debut: "00:00", fin: "24:00" }]);
});

test("lieux : seuls les types retenus entrent ; le lien de la source est gardé", () => {
  const base = { idobj_equipub: "1016", nom_complet: "Jardin des Plantes", adresse: "Rue Stanislas Baudry", commune: "Nantes", geo_point_2d: { lat: 47.22, lon: -1.54 } };
  const parc = depuisEquipement({ ...base, type: "Parc", site_web: null, url_nantesfr: "https://metropole.nantes.fr/infonantes/equipement/E1016" }, [], ["2026-12-09"]);
  assert.equal(parc?.type, "Parcs et aires de jeux");
  assert.equal(parc?.lien, "https://metropole.nantes.fr/infonantes/equipement/E1016");
  assert.deepEqual(parc?.horaires, { "2026-12-09": null });
  assert.equal(depuisEquipement({ ...base, type: "Château" }, [], []), null);
  assert.equal(depuisEquipement({ ...base, type: "Pataugeoire" }, [], []), null);
  assert.equal(depuisEquipement({ ...base, type: "Parc", geo_point_2d: null }, [], []), null);
});

test("lieux : un lien qui n'est pas http(s) est ignoré", () => {
  const l = depuisEquipement({ idobj_equipub: "1", nom_complet: "Parc", type: "Parc", geo_point_2d: { lat: 47.22, lon: -1.54 }, site_web: "javascript:alert(1)", url_nantesfr: null }, [], []);
  assert.equal(l?.lien, null);
});
