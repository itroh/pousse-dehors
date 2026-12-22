import { test } from "node:test";
import assert from "node:assert/strict";
import {
  commenceAvant20h, convientAuxAges, creneaux, depuisAjout, depuisDatatourisme, depuisMetropole, depuisRegion, erreurAjout, lireCsv,
  reservationExplicite, sansDoublons,
} from "./sorties.ts";

test("âges : garde si au moins un enfant de 3 à 9 ans peut y aller (DEC-07)", () => {
  assert.equal(convientAuxAges(4, 6), true);
  assert.equal(convientAuxAges(null, null), true); // âge inconnu : gardée, « Âge non précisé »
  assert.equal(convientAuxAges(10, null), false);
  assert.equal(convientAuxAges(null, 2), false);
  assert.equal(convientAuxAges(9, 12), true);
});

test("rien qui commence à 20 h ou plus (DEC-13)", () => {
  assert.equal(commenceAvant20h("19:59"), true);
  assert.equal(commenceAvant20h("20:00"), false);
  assert.equal(commenceAvant20h(null), true);
});

test("réservation : seulement si c'est écrit", () => {
  assert.equal(reservationExplicite("Gratuit, sur inscription au 02…"), true);
  assert.equal(reservationExplicite("Entrée libre"), false);
  assert.equal(reservationExplicite("Un spectacle plein de poésie"), null);
});

const metro = {
  id_agenda_in: "1_0", nom: "Lecture en musique", accueil_enfant: "oui", annule: "non",
  precisions_public: "Jeune Public - Age minimum : 5 et Age maximum : 9", heure_debut: "11:00", heure_fin: "12:00",
  latitude: 47.2, longitude: -1.5, date: "2026-12-05", types_libelles: ["Contes - Lecture - Poésie"],
  gratuit: "oui", complet: "non", h_moteur: "oui",
};

test("métropole : sortie pour enfants convertie, pilule Histoires", () => {
  const s = depuisMetropole(metro)!;
  assert.equal(s.pilule, "Histoires");
  assert.deepEqual([s.ageMin, s.ageMax, s.gratuit, s.complet], [5, 9, true, false]);
});

test("métropole : « Age maximum : 99 » veut dire sans maximum", () => {
  const s = depuisMetropole({ ...metro, precisions_public: "Tout public - Age minimum : 3 et Age maximum : 99" })!;
  assert.equal(s.ageMax, null);
});

test("métropole : écarte les sorties annulées, du soir ou pour les plus grands", () => {
  assert.equal(depuisMetropole({ ...metro, annule: "oui" }), null);
  assert.equal(depuisMetropole({ ...metro, heure_debut: "20:30" }), null);
  assert.equal(depuisMetropole({ ...metro, precisions_public: "Tout public - Age minimum : 10 et Age maximum : 99" }), null);
});

test("métropole : rattrape « Jeune Public » même si le marquage enfants dit non", () => {
  assert.notEqual(depuisMetropole({ ...metro, accueil_enfant: "non", precisions_public: "Jeune Public, Tout public" }), null);
  assert.equal(depuisMetropole({ ...metro, accueil_enfant: "non", precisions_public: "Adulte" }), null);
});

test("région : découpe des créneaux", () => {
  assert.deepEqual(creneaux("19/12/2026||20/12/2026||14:00||16:00||||"), [
    { du: "2026-12-19", au: "2026-12-20", debut: "14:00", fin: "16:00", joursSemaine: null },
  ]);
});

test("région : un marché récurrent ne sort que le jour indiqué", () => {
  const marche = { ...region, categorie: "Marché", ouverturegranule: "01/01/2019||31/12/2030||||||Jeudi de 16h à 20h  ||" };
  // 2026-12-03 est un jeudi, 2026-12-05 un samedi
  const s = depuisRegion(marche, ["2026-12-03", "2026-12-05"]);
  assert.deepEqual(s.map((x) => [x.date, x.debut]), [["2026-12-03", "16:00"]]);
});

test("région : une longue période sans jour précisé est écartée", () => {
  assert.deepEqual(creneaux("01/01/2019||31/12/2030||||||||"), []);
});

const region = {
  nomoffre: "A la rencontre du Père Noël", categorie: "Animations de Noël", commune: "GUERANDE",
  latitude: 47.33, longitude: -2.43, ouverturegranule: "05/12/2026||06/12/2026||14:00||18:00||||", tarifgratuit: "oui",
};

test("région : une sortie par jour couvert, pilule Fêtes et marchés", () => {
  const s = depuisRegion(region, ["2026-12-05", "2026-12-06", "2026-12-07"]);
  assert.equal(s.length, 2);
  assert.equal(s[0]!.pilule, "Fêtes et marchés");
  assert.equal(s[0]!.ageMin, null);
});

test("région : écarte les catégories non gardées, la métropole et le trop loin", () => {
  const jours = ["2026-12-05"];
  assert.equal(depuisRegion({ ...region, categorie: "Concert" }, jours).length, 0);
  assert.equal(depuisRegion({ ...region, commune: "REZE" }, jours).length, 0);
  assert.equal(depuisRegion({ ...region, latitude: 48.5 }, jours).length, 0);
});

test("région : hors catégories entières, le titre doit parler d'enfants (DEC-17)", () => {
  const jours = ["2026-12-05"];
  assert.equal(depuisRegion({ ...region, categorie: "Stages-Atelier-Jeux", nomoffre: "Atelier créatif 3-10 ans" }, jours).length, 1);
  assert.equal(depuisRegion({ ...region, categorie: "Stages-Atelier-Jeux", nomoffre: "Atelier cosmétique : rouge à lèvres" }, jours).length, 0);
  assert.equal(depuisRegion({ ...region, categorie: "Marché", nomoffre: "Marché de Vallet" }, jours).length, 0);
  assert.equal(depuisRegion({ ...region, categorie: "Spectacle", nomoffre: "Gala de danse" }, jours).length, 1);
});

test("métropole : avec plusieurs types, la pilule vient du plus précis", () => {
  const p = (types: string[]) => depuisMetropole({ ...metro, types_libelles: types })!.pilule;
  assert.equal(p(["Exposition", "Marchés - Vide-grenier - Brocante", "Défilé - Parade"]), "Fêtes et marchés");
  assert.equal(p(["Contes - Lecture - Poésie", "Théâtre - Humour"]), "Spectacles");
  assert.equal(p(["Exposition", "Stage - Atelier - Activité à partager"]), "Ateliers et jeux");
});

test("doublons : même séance au même endroit, titre qui commence comme l'autre", () => {
  const a = depuisMetropole(metro)!;
  const b = { ...a, id: "m-autre", titre: a.titre.toUpperCase() + ", la suite" };
  const ailleurs = { ...b, id: "m-ailleurs", lat: a.lat + 0.1 };
  const plusTard = { ...b, id: "m-tard", debut: "18:00" };
  const autreTitre = { ...b, id: "m-autre-titre", titre: "Tout autre chose" };
  assert.deepEqual(
    sansDoublons([a, b, { ...a }, ailleurs, plusTard, autreTitre]).map((s) => s.id),
    [a.id, "m-ailleurs", "m-tard", "m-autre-titre"],
  );
});

test("doublons : mêmes mots hors lieu et à quelques mètres près, mais pas deux sorties du même lieu", () => {
  const a = { ...depuisMetropole(metro)!, titre: "Contes de Noël – Librairie Coiffard", lieu: "Librairie Coiffard" };
  const capture = { ...a, id: "a-capture", titre: "Contes de Noël pour enfants", lat: a.lat + 0.0002 };
  const variante = { ...a, id: "r-variante", titre: "Contes Noël" };
  const voisine = { ...a, id: "m-voisine", titre: "Noël au Château – Les vitrines", lieu: "Château" };
  const autre = { ...voisine, id: "m-autre", titre: "Noël au Château – Grandir comme la rivière" };
  const queLeLieu = { ...a, id: "m-lieu", titre: "Librairie Coiffard" };
  assert.deepEqual(
    sansDoublons([a, capture, variante, voisine, autre, queLeLieu]).map((s) => s.id),
    [a.id, "m-voisine", "m-autre", "m-lieu"],
  );
});

test("métropole : marquée « enfants : non », une fête pour les familles passe (DEC-23)", () => {
  const non = { ...metro, accueil_enfant: "non", precisions_public: "Tout public" };
  assert.notEqual(depuisMetropole({ ...non, nom: "Kids Etc. – Le festival des familles" }), null);
  assert.notEqual(depuisMetropole({ ...non, nom: "La Parade des oiseaux" }), null);
  assert.notEqual(depuisMetropole({ ...non, nom: "Marché de Noël de Carquefou" }), null);
  assert.equal(depuisMetropole({ ...non, nom: "Concert de Noël – Saison ONPL" }), null);
  assert.equal(depuisMetropole({ ...non, nom: "Conférence : la conserverie à Nantes, une histoire" }), null);
});

const ajout = {
  titre: "Merlin, les nouvelles aventures", date: "2026-12-12", debut: "15:00", fin: "16:00",
  lieu: "Théâtre 100 Noms", ville: "Nantes", lat: 47.2047, lon: -1.5622, ageMin: 5, ageMax: null,
  pilule: "Spectacles", lienOrganisateur: "https://theatre100noms.com/",
};

test("ajouts : une sortie complète passe, avec son lien vers l'organisateur", () => {
  assert.equal(erreurAjout(ajout), null);
  const s = depuisAjout(ajout, ["2026-12-12"])!;
  assert.equal(s.source, "ajout");
  assert.equal(s.lienOrganisateur, "https://theatre100noms.com/");
  assert.equal(depuisAjout(ajout, ["2026-12-13"]), null); // hors des jours couverts
  assert.equal(depuisAjout({ ...ajout, id: "c-3f2a9b1c-1" }, ["2026-12-12"])!.id, "a-c-3f2a9b1c-1"); // DEC-28
});

test("ajouts : on refuse ce qui est incomplet ou hors règles", () => {
  assert.match(erreurAjout({ ...ajout, lienOrganisateur: undefined })!, /lienOrganisateur/);
  assert.match(erreurAjout({ ...ajout, date: "12/12/2026" })!, /date/);
  assert.match(erreurAjout({ ...ajout, lat: 48.85, lon: 2.35 })!, /zones/);
  assert.equal(erreurAjout({ ...ajout, ville: "Vannes", lat: 47.658, lon: -2.76 }), null); // DEC-43
  assert.match(erreurAjout({ ...ajout, pilule: "Concerts" })!, /pilule/);
  assert.match(erreurAjout({ ...ajout, id: "Avec Espace" })!, /id/);
  assert.equal(depuisAjout({ ...ajout, ageMin: 12 }, ["2026-12-12"]), null); // DEC-07
  assert.equal(depuisAjout({ ...ajout, debut: "20:30" }, ["2026-12-12"]), null); // DEC-13
});

test("ajouts : le fichier du dépôt est valide", async () => {
  const { readFile } = await import("node:fs/promises");
  const ajouts = JSON.parse(await readFile("donnees/sorties-ajoutees.json", "utf8"));
  assert.ok(Array.isArray(ajouts));
  for (const a of ajouts) assert.equal(erreurAjout(a), null, `${a?.titre} : ${erreurAjout(a)}`);
  const ids = ajouts.filter((a: any) => a.id).map((a: any) => a.id);
  assert.equal(new Set(ids).size, ids.length, "deux ajouts ont le même id");
});

// ---------- DATAtourisme (DEC-43) ----------

const enTete = "Nom_du_POI,Categories_de_POI,Latitude,Longitude,Adresse_postale,Code_postal_et_commune,Periodes_regroupees,Contacts_du_POI,Description,URI_ID_du_POI";
const cat = (...t: string[]) => t.map((x) => `https://www.datatourisme.fr/ontology/core#${x}`).join("|");
const dt = {
  Nom_du_POI: "Heure du conte", Categories_de_POI: cat("ChildrensEvent", "CulturalEvent", "EntertainmentAndEvent", "PointOfInterest"),
  Latitude: "47.668", Longitude: "-2.982", Adresse_postale: "Place de la République", Code_postal_et_commune: "56400#Auray",
  Periodes_regroupees: "2026-12-12<->2026-12-13|2026-12-20<->2026-12-20", Contacts_du_POI: "Médiathèque#https://mediatheque.example.fr/|#",
  Description: "", URI_ID_du_POI: "https://data.datatourisme.fr/38/abc-123",
};

test("CSV : guillemets, virgules et retours à la ligne dans un champ", () => {
  const l = lireCsv(`a,b\n"x, ""y""","deux\nlignes"\r\nz,w\n`);
  assert.deepEqual(l, [{ a: 'x, "y"', b: "deux\nlignes" }, { a: "z", b: "w" }]);
  assert.equal(lireCsv(`${enTete}\n`).length, 0);
});

test("DATAtourisme : une sortie par jour couvert, sans heure ni âge inventés", () => {
  const s = depuisDatatourisme(dt, ["2026-12-12", "2026-12-13", "2026-12-14"]);
  assert.deepEqual(s.map((x) => x.date), ["2026-12-12", "2026-12-13"]);
  assert.deepEqual([s[0]!.id, s[0]!.ville, s[0]!.pilule, s[0]!.debut, s[0]!.ageMin], ["d-abc-123-2026-12-12", "Auray", "Histoires", null, null]);
  assert.equal(s[0]!.lienOrganisateur, "https://mediatheque.example.fr/");
});

test("DATAtourisme : sans la marque enfants, le titre doit en parler, sans concert ni vente (DEC-17)", () => {
  const jours = ["2026-12-12"];
  const sansMarque = (Nom_du_POI: string, ...types: string[]) =>
    depuisDatatourisme({ ...dt, Nom_du_POI, Categories_de_POI: cat("EntertainmentAndEvent", ...types) }, jours).length;
  assert.equal(sansMarque("Marché de Noël de Belz", "SaleEvent"), 1);
  assert.equal(sansMarque("Atelier d'écriture", "Traineeship"), 0);
  assert.equal(sansMarque("Concert de Noël", "Concert"), 0);
  assert.equal(sansMarque("Vente directe des glaces de la ferme", "SaleEvent"), 0);
});

test("DATAtourisme : écarte le trop loin, les lieux et les longues périodes", () => {
  const jours = ["2026-12-12"];
  assert.equal(depuisDatatourisme({ ...dt, Latitude: "48.39", Longitude: "-4.49" }, jours).length, 0); // Brest
  assert.equal(depuisDatatourisme({ ...dt, Categories_de_POI: cat("Museum", "PointOfInterest") }, jours).length, 0);
  assert.equal(depuisDatatourisme({ ...dt, Periodes_regroupees: "2026-12-01<->2027-01-05" }, jours).length, 0);
});

// ---------- revue du 2026-12-22 ----------

test("liens : seuls http(s) passent ; un lien javascript: d'une source ne devient jamais un lien", () => {
  const s = depuisMetropole({ ...metro, url_site: "javascript:alert(1)", lien_agenda: "https://metropole.nantes.fr/agenda/1", media_url: "javascript:x" })!;
  assert.equal(s.lienOrganisateur, null);
  assert.equal(s.lienSource, "https://metropole.nantes.fr/agenda/1");
  assert.equal(s.image, null);
  assert.equal(depuisRegion({ ...region, commweb: " JavaScript:alert(1)" }, ["2026-12-05"])[0]!.lienOrganisateur, null);
  assert.equal(depuisRegion({ ...region, commweb: "http://mairie.example.fr" }, ["2026-12-05"])[0]!.lienOrganisateur, "http://mairie.example.fr");
  // La région écrit parfois « www.… » sans https:// : sans lui, le lien mènerait à une page du site.
  assert.equal(depuisRegion({ ...region, commweb: "www.maisondupotier.net" }, ["2026-12-05"])[0]!.lienOrganisateur, "https://www.maisondupotier.net");
});

test("réservation : « sur réservation » l'emporte sur « entrée libre »", () => {
  assert.equal(reservationExplicite("Réservation obligatoire, entrée libre dans la limite des places"), true);
  assert.equal(reservationExplicite("Gratuit, entrée libre sur réservation"), true);
  assert.equal(reservationExplicite("Entrée libre, sans réservation"), false);
  assert.equal(reservationExplicite("Sans réservation nécessaire"), false);
});

test("région : « sauf » et « fermé » retirent les jours cités", () => {
  const jours = (precision: string) => creneaux(`01/12/2026||31/12/2026||||||${precision}||`)[0]?.joursSemaine;
  assert.deepEqual(jours("Tous les jours sauf le lundi"), [0, 2, 3, 4, 5, 6]);
  assert.deepEqual(jours("Ouvert tous les jours et fermé les mardis"), [0, 1, 3, 4, 5, 6]);
  assert.deepEqual(jours("Jeudi et samedi mais fermé le samedi 26"), [4]);
  assert.deepEqual(jours("La ferme ouverte le samedi"), [6]); // une ferme n'est pas « fermé »
});

test("région : l'heure n'est lue que si elle est annoncée (« de 14h », « à 15h30 ») ; un rang de jour est trop flou", () => {
  const debut = (precision: string) => creneaux(`05/12/2026||06/12/2026||||||${precision}||`)[0]?.debut;
  assert.equal(debut("Durée 1h30"), null);
  assert.equal(debut("À partir de 14h30"), "14:30");
  assert.equal(debut("Le samedi à 9h"), "09:00");
  assert.deepEqual(creneaux("01/01/2026||31/12/2026||||||Le 1er dimanche du mois de 10h à 12h||"), []);
});

test("une fin qui n'est pas après le début est inconnue (après minuit, ou « 10 h – 10 h »)", () => {
  assert.equal(creneaux("05/12/2026||05/12/2026||10:00||10:00||||")[0]!.fin, null);
  assert.equal(depuisMetropole({ ...metro, heure_debut: "18:00", heure_fin: "00:30" })!.fin, null);
  assert.equal(depuisMetropole(metro)!.fin, "12:00");
});

test("métropole : une ligne sans date lisible est écartée (la base l'exige)", () => {
  assert.equal(depuisMetropole({ ...metro, date: undefined }), null);
  assert.equal(depuisMetropole({ ...metro, date: "05/12/2026" }), null);
});

test("ajouts : heure, date, âges et fin incohérents sont refusés", () => {
  assert.match(erreurAjout({ ...ajout, debut: "25:99" })!, /debut/);
  assert.match(erreurAjout({ ...ajout, date: "2026-02-30" })!, /date/);
  assert.match(erreurAjout({ ...ajout, debut: "16:00", fin: "15:00" })!, /fin/);
  assert.match(erreurAjout({ ...ajout, ageMin: 9, ageMax: 3 })!, /ageMin/);
});
