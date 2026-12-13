import { test } from "node:test";
import assert from "node:assert/strict";
import { lireCsv } from "./sorties.ts";
import { dansContour, depuisBasilic, depuisDataEs, depuisDatatourismeLieu, depuisOsm, sansDoublonsLieux } from "./lieux-vannes.ts";
import type { Lieu } from "./lieux.ts";

const jours = ["2026-12-13"];
const sansCommune = () => null;

test("Vannes, DATAtourisme : musées, parcs et médiathèques de la zone, avec leur site", () => {
  const ligne = {
    Nom_du_POI: "Musée de Préhistoire de Carnac", Categories_de_POI: "https://www.datatourisme.fr/ontology/core#CulturalSite|https://www.datatourisme.fr/ontology/core#Museum",
    Latitude: "47.584", Longitude: "-3.078", Adresse_postale: "10 place de la Chapelle", Code_postal_et_commune: "56340#Carnac",
    Contacts_du_POI: "#musee@carnac.fr|http://www.museedecarnac.com/", URI_ID_du_POI: "https://data.datatourisme.fr/10/abc-123",
  };
  const musee = depuisDatatourismeLieu(ligne, jours);
  assert.equal(musee?.id, "lieu-dt-abc-123");
  assert.equal(musee?.type, "Musées et châteaux");
  assert.equal(musee?.ville, "Carnac");
  assert.equal(musee?.lien, "http://www.museedecarnac.com/");
  assert.deepEqual(musee?.horaires, { "2026-12-13": null });
  // Une sortie, un camping, un musée de Brest : rien.
  assert.equal(depuisDatatourismeLieu({ ...ligne, Categories_de_POI: ligne.Categories_de_POI + "|core#EntertainmentAndEvent" }, jours), null);
  assert.equal(depuisDatatourismeLieu({ ...ligne, Categories_de_POI: "core#Camping" }, jours), null);
  assert.equal(depuisDatatourismeLieu({ ...ligne, Latitude: "48.39", Longitude: "-4.49" }, jours), null);
});

test("Vannes, Basilic : les médiathèques ouvertes et les musées de France, pas les sièges de réseau", () => {
  const [mediatheque, siege, musee, microfolie] = lireCsv(
    "﻿Nom;Adresse;Code Postal;libelle_geographique;Type équipement ou lieu;Label et appellation;Latitude;Longitude;Demographie_AP;Identifiant_deps_a_partir_de_2022\n" +
      "Médiathèque de Ménimur;18 r. Marie Laurencin;56000;Vannes;Bibliothèque;;47.672;-2.765;Actif;BIB_1\n" +
      "56 - Vannes;7 r. Montaigne;56000;Vannes;Bibliothèque;;47.643;-2.776;Actif;BIB_2\n" +
      "musée des beaux-arts;15 pl. Saint-Pierre;56000;Vannes;Musée;Musée de France;47.657;-2.757;Actif;MUS_1\n" +
      "MICRO-FOLIE PLOËRMEL;r. X;56800;Ploërmel;Musée;Microfolie;47.93;-2.39;Actif;MUS_2\n",
    ";",
  );
  const m = depuisBasilic(mediatheque!, jours);
  assert.equal(m?.type, "Bibliothèques et ludothèques");
  assert.equal(m?.adresse, "18 r. Marie Laurencin, 56000");
  assert.equal(depuisBasilic(siege!, jours), null);
  assert.equal(depuisBasilic(musee!, jours)?.nom, "Musée des beaux-arts");
  assert.equal(depuisBasilic(microfolie!, jours), null);
  assert.equal(depuisBasilic({ ...mediatheque!, Demographie_AP: "Fermé" }, jours), null);
});

test("Vannes, Data ES : une piscine par installation, sans les piscines d'été", () => {
  const bassin = (inst: string, nom: string, saison: string, url: string | null = null) => ({
    inst_numero: inst, inst_nom: nom, inst_adresse: "Rue X", inst_cp: "56000", new_name: "Vannes", inst_obs: null, equip_url: url,
    equip_coordonnees: { lat: 47.65, lon: -2.77 }, equip_saison: saison,
  });
  const lieux = depuisDataEs(
    [bassin("I1", "Piscine de Kercado", "false"), bassin("I1", "Piscine de Kercado", "false", "https://piscines.vannes.fr"), bassin("I2", "Piscine d'été", "true")],
    jours,
  );
  assert.equal(lieux.length, 1);
  assert.equal(lieux[0]?.id, "lieu-es-I1");
  assert.equal(lieux[0]?.type, "Piscines et patinoires");
  assert.equal(lieux[0]?.lien, "https://piscines.vannes.fr");
});

test("Vannes, OpenStreetMap : les parcs qui ont un nom et les aires de jeux, ouverts au public, avec leur commune", () => {
  const parc = { type: "way", id: 42, center: { lat: 47.67, lon: -2.75 }, tags: { leisure: "park", name: "Kerizac" } };
  const l = depuisOsm(parc, jours, () => "Vannes");
  assert.equal(l?.id, "lieu-osm-way-42");
  assert.equal(l?.ville, "Vannes");
  assert.equal(depuisOsm({ ...parc, tags: { ...parc.tags, "addr:city": "Saint-Avé" } }, jours, () => "Vannes")?.ville, "Saint-Avé");
  assert.equal(depuisOsm({ ...parc, tags: { leisure: "playground" } }, jours, () => "Séné")?.nom, "Aire de jeux");
  assert.equal(depuisOsm({ ...parc, tags: { leisure: "park" } }, jours, sansCommune), null);
  assert.equal(depuisOsm({ ...parc, tags: { ...parc.tags, access: "private" } }, jours, sansCommune), null);
});

test("Vannes : un point dans le contour d'une commune, trous compris", () => {
  const carre = { type: "Polygon", coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], [[4, 4], [6, 4], [6, 6], [4, 6], [4, 4]]] };
  assert.equal(dansContour({ lat: 2, lon: 2 }, carre), true);
  assert.equal(dansContour({ lat: 5, lon: 5 }, carre), false);
  assert.equal(dansContour({ lat: 11, lon: 2 }, { type: "MultiPolygon", coordinates: [carre.coordinates] }), false);
});

test("Vannes : le même lieu vu par deux sources n'apparaît qu'une fois, deux musées voisins restent deux", () => {
  const lieu = (id: string, nom: string, lat: number, lien: string | null = null): Lieu => ({
    id, nom, type: "Musées et châteaux", adresse: null, ville: "Vannes", lat, lon: -2.7577, lien, horaires: {},
  });
  const gardes = sansDoublonsLieux([
    lieu("dt", "Centre Aquatique Alré'O", 47.6567, "https://alreo.fr"),
    lieu("es", "Centre Aquatique ALRE'O", 47.6568),
    lieu("b1", "Musée d'histoire et d'archéologie", 47.6567),
    lieu("b2", "Musée des beaux-arts", 47.6575),
  ]);
  assert.deepEqual(gardes.map((l) => l.id), ["dt", "b1", "b2"]);
});
