import { test } from "node:test";
import assert from "node:assert/strict";
import type { Sortie } from "../../scripts/sorties.ts";
import type { Lieu } from "../../scripts/lieux.ts";
import { age, convientA, dateLongue, estTerminee, filtrer, horaire, lieuxDuJour, ouverture, plagesDuJour, resumeAges, resumeFiltres, sansHorairesSource, sortiesDuJour, troisJours, type LieuEnBase } from "./affichage.ts";
import { NANTES, VANNES } from "./geo.ts";

const base = {
  id: "x", source: "metropole", titre: "T", description: null, date: "2026-12-05", debut: "10:00", fin: "12:00",
  lieu: null, adresse: null, ville: null, lat: 47.218, lon: -1.554, ageMin: null, ageMax: null, pilule: null,
  type: null, gratuit: null, prix: null, reservation: null, complet: null, image: null, lienSource: null,
  lienOrganisateur: null, accesFauteuil: null,
} satisfies Sortie;

test("trois jours à partir d'aujourd'hui, heure de Paris", () => {
  // 23 h 30 à Paris le 4 décembre = 22 h 30 UTC
  assert.deepEqual(troisJours(new Date("2026-12-04T22:30:00Z")), ["2026-12-04", "2026-12-05", "2026-12-06"]);
  assert.deepEqual(troisJours(new Date("2026-12-04T23:30:00Z")), ["2026-12-05", "2026-12-06", "2026-12-07"]);
});

test("une sortie finie aujourd'hui disparaît, une sortie sans fin reste (DEC-09)", () => {
  assert.equal(estTerminee(base, "2026-12-05", "12:30"), true);
  assert.equal(estTerminee(base, "2026-12-05", "11:00"), false);
  assert.equal(estTerminee({ ...base, fin: null }, "2026-12-05", "23:00"), false);
});

test("horaires : à venir, en cours, inconnus", () => {
  assert.equal(horaire(base, "2026-12-05", "09:00"), "10 h – 12 h");
  assert.equal(horaire(base, "2026-12-05", "11:00"), "Jusqu'à 12 h");
  assert.equal(horaire({ ...base, debut: "14:30", fin: null }, "2026-12-04", "09:00"), "14 h 30");
  assert.equal(horaire({ ...base, debut: null }, "2026-12-05", "09:00"), "Horaires non précisés");
});

test("âge écrit en toutes lettres, jamais deviné", () => {
  assert.equal(age({ ...base, ageMin: 4, ageMax: 6 }), "4-6 ans");
  assert.equal(age({ ...base, ageMin: 6 }), "Dès 6 ans");
  assert.equal(age(base), "Âge non précisé");
});

test("les sorties du jour sont triées par distance", () => {
  const loin = { ...base, id: "loin", lat: 47.5 };
  const pres = { ...base, id: "pres" };
  const autreJour = { ...base, id: "autre", date: "2026-12-06" };
  const r = sortiesDuJour([loin, pres, autreJour], "2026-12-05", NANTES, new Date("2026-12-05T08:00:00Z"), "nantes");
  assert.deepEqual(r.map((s) => s.id), ["pres", "loin"]);
});

test("seules les sorties de la zone choisie s'affichent (DEC-44)", () => {
  const vannes = { ...base, id: "vannes", lat: VANNES.lat, lon: VANNES.lon };
  const nantes = { ...base, id: "nantes", lat: NANTES.lat, lon: NANTES.lon };
  const maintenant = new Date("2026-12-05T08:00:00Z");
  assert.deepEqual(sortiesDuJour([vannes, nantes], "2026-12-05", NANTES, maintenant, "nantes").map((s) => s.id), ["nantes"]);
  // Zone Vannes choisie depuis Nantes : on voit Vannes, distances comptées depuis le parent.
  const r = sortiesDuJour([vannes, nantes], "2026-12-05", NANTES, maintenant, "vannes");
  assert.deepEqual(r.map((s) => [s.id, Math.round(s.km)]), [["vannes", 103]]);
});

test("fratrie : garde si au moins un enfant peut y aller, et l'âge inconnu (DEC-07)", () => {
  const pourGrands = { ...base, id: "grands", ageMin: 6 };
  const pourPetits = { ...base, id: "petits", ageMax: 3 };
  const inconnu = { ...base, id: "inconnu" };
  const ids = (ages: number[]) => filtrer([pourGrands, pourPetits, inconnu], ages, []).map((s) => s.id);
  assert.deepEqual(ids([3, 6]), ["grands", "petits", "inconnu"]);
  assert.deepEqual(ids([4]), ["inconnu"]);
  assert.deepEqual(ids([]), ["grands", "petits", "inconnu"]);
  assert.equal(convientA(pourGrands, 3), false);
  assert.equal(convientA(inconnu, 3), null);
});

test("types : les sorties sans pilule ne sortent que sans filtre de type (DEC-15)", () => {
  const conte = { ...base, id: "conte", pilule: "Histoires" as const };
  const sansPilule = { ...base, id: "rare" };
  assert.deepEqual(filtrer([conte, sansPilule], [], ["Histoires"]).map((s) => s.id), ["conte"]);
  assert.deepEqual(filtrer([conte, sansPilule], [], []).map((s) => s.id), ["conte", "rare"]);
});

test("date en toutes lettres", () => {
  assert.equal(dateLongue("2026-12-05"), "Samedi 5 décembre");
});

test("bouton Âge : une suite en fourchette, au-delà de 3 âges épars le nombre", () => {
  assert.equal(resumeAges([5]), "5 ans");
  assert.equal(resumeAges([7, 3]), "3, 7 ans");
  assert.equal(resumeAges([5, 3, 4, 6]), "3-6 ans");
  assert.equal(resumeAges([3, 5, 7]), "3, 5, 7 ans");
  assert.equal(resumeAges([3, 5, 7, 9]), "4 âges");
  assert.equal(resumeFiltres([], 0), null);
  assert.equal(resumeFiltres([4, 5, 6], 2), "4-6 ans · 2 types");
  assert.equal(resumeFiltres([], 1), "1 type");
});

test("lieux : ce que dit la ligne des horaires (DEC-38)", () => {
  const journee = [{ debut: "10:00", fin: "12:30" }, { debut: "14:00", fin: "19:00" }];
  assert.equal(ouverture(journee, "2026-12-09", "2026-12-07", "15:00"), "Ouvert 10 h – 12 h 30, 14 h – 19 h");
  assert.equal(ouverture(journee, "2026-12-09", "2026-12-09", "11:00"), "Ouvert jusqu'à 12 h 30, puis 14 h – 19 h");
  assert.equal(ouverture(journee, "2026-12-09", "2026-12-09", "13:00"), "Ouvert 14 h – 19 h");
  assert.equal(ouverture(journee, "2026-12-09", "2026-12-09", "19:00"), null); // déjà fermé pour aujourd'hui
  assert.equal(ouverture([], "2026-12-09", "2026-12-07", "10:00"), null); // fermé ce jour
  assert.equal(ouverture(null, "2026-12-09", "2026-12-07", "10:00"), "Horaires non précisés");
  assert.equal(ouverture(undefined, "2026-12-09", "2026-12-07", "10:00"), "Horaires non précisés");
  assert.equal(ouverture([{ debut: "00:00", fin: "24:00" }], "2026-12-09", "2026-12-09", "23:00"), "Ouvert toute la journée");
});

const lieu = (id: string, lat: number, type: Lieu["type"], plages: Lieu["horaires"][string], horairesManuels: LieuEnBase["horairesManuels"] = null): LieuEnBase => ({
  id, nom: id, type, adresse: null, ville: null, lat, lon: -1.554, lien: null, horaires: { "2026-12-09": plages }, horairesManuels,
});

test("lieux : fermés écartés, filtre de type, ouverts d'abord puis par distance", () => {
  const journee = [{ debut: "10:00", fin: "18:00" }];
  const lieux = [lieu("loin", 47.3, "Parcs et aires de jeux", null), lieu("pres", 47.22, "Parcs et aires de jeux", null), lieu("ferme", 47.218, "Musées et châteaux", []), lieu("musee", 47.219, "Musées et châteaux", null), lieu("ouvert", 47.25, "Parcs et aires de jeux", journee)];
  const midi = new Date("2026-12-07T11:00:00Z");
  assert.deepEqual(lieuxDuJour(lieux, "2026-12-09", NANTES, midi, [], "nantes").map((l) => l.id), ["ouvert", "musee", "pres", "loin"]);
  assert.deepEqual(lieuxDuJour(lieux, "2026-12-09", NANTES, midi, ["Parcs et aires de jeux"], "nantes").map((l) => l.id), ["ouvert", "pres", "loin"]);
});

test("lieux : les horaires saisis à la main comblent le silence de la source, jamais plus (DEC-40)", () => {
  const manuels = { mercredi: [{ debut: "09:00", fin: "17:00" }], jeudi: [] };
  // 2026-12-09 est un mercredi
  assert.deepEqual(plagesDuJour(lieu("a", 47.2, "Musées et châteaux", null, manuels), "2026-12-09"), [{ debut: "09:00", fin: "17:00" }]);
  assert.deepEqual(plagesDuJour(lieu("a", 47.2, "Musées et châteaux", [], manuels), "2026-12-09"), []); // la source dit fermé
  assert.equal(plagesDuJour(lieu("a", 47.2, "Musées et châteaux", null, { jeudi: [] }), "2026-12-09"), null); // mercredi non saisi
  assert.equal(sansHorairesSource(lieu("a", 47.2, "Musées et châteaux", null)), true);
  assert.equal(sansHorairesSource(lieu("a", 47.2, "Musées et châteaux", [])), false);
});
