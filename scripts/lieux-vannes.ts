// Les lieux ouverts sans programmation autour de Vannes et d'Auray (DEC-46). Nantes Métropole ne couvre pas cette zone :
// on croise quatre sources ouvertes, décrites dans docs/spike-donnees.md (« Lieux autour de Vannes et d'Auray »).
// Aucune ne donne d'horaires : la gérante les saisit à la main si besoin (DEC-40).

import { DATATOURISME_BRETAGNE, lireCsv, lireJson, lireTexte, normaliser } from "./sorties.ts";
import { ZONES, distanceKm, zoneDe, type Point } from "../src/lib/geo.ts";
import { readFile, writeFile } from "node:fs/promises";
import type { Lieu, TypeLieu } from "./lieux.ts";

const VANNES = ZONES.find((z) => z.id === "vannes")!;
const dansLaZone = (p: Point) => zoneDe(p) === "vannes";
const sansHoraires = (jours: string[]) => Object.fromEntries(jours.map((j) => [j, null]));
const texte = (s: unknown) => (typeof s === "string" && s.trim() ? s.trim() : null);
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const premierLien = (...valeurs: unknown[]) =>
  valeurs.map((v) => (typeof v === "string" ? v.match(/https?:\/\/[^|#\s<>]+/)?.[0] : undefined)).find(Boolean) ?? null;

// ---------- DATAtourisme Bretagne : musées, parcs et jardins, médiathèques, avec leur site ----------

const TYPES_DATATOURISME: [RegExp, TypeLieu][] = [
  // Parcs animaliers et parcs de loisirs (Branféré, Tropical Parc) : rangés avec les musées, à la demande de la gérante (DEC-46).
  [/#(Museum|InterpretationCentre|ZooAnimalPark|ThemePark)\b/, "Musées et châteaux"],
  [/#ParkAndGarden\b/, "Parcs et aires de jeux"],
  [/#Library\b/, "Bibliothèques et ludothèques"],
];

export function depuisDatatourismeLieu(r: Record<string, string>, jours: string[]): Lieu | null {
  const categories = r.Categories_de_POI ?? "";
  if (categories.includes("EntertainmentAndEvent")) return null; // une sortie, lue par scripts/sorties.ts
  const type = TYPES_DATATOURISME.find(([motif]) => motif.test(categories))?.[1];
  const point = { lat: Number(r.Latitude), lon: Number(r.Longitude) };
  const nom = texte(r.Nom_du_POI);
  if (!type || !nom || !point.lat || !point.lon || !dansLaZone(point)) return null;
  const [codePostal, ville] = (r.Code_postal_et_commune ?? "").split("#");
  return {
    id: `lieu-dt-${(r.URI_ID_du_POI ?? "").split("/").pop() || normaliser(nom)}`,
    nom: nom.replace(/\s+/g, " "),
    type,
    adresse: [r.Adresse_postale, codePostal].map(texte).filter(Boolean).join(", ") || null,
    ville: texte(ville),
    ...point,
    lien: premierLien(r.Contacts_du_POI),
    horaires: sansHoraires(jours),
  };
}

// ---------- Basilic, ministère de la Culture : médiathèques et musées de France ----------

export const BASILIC = "https://www.data.gouv.fr/api/1/datasets/r/dced78ee-0823-4b61-86e6-57717308d4e4";

export function depuisBasilic(r: Record<string, string>, jours: string[]): Lieu | null {
  const nom = texte(r.Nom);
  const genre = r["Type équipement ou lieu"];
  // Les « bibliothèques » sans ce mot dans le nom sont des sièges de réseau ou des services (« 56 - Vannes »), pas des salles ouvertes.
  const type: TypeLieu | null =
    genre === "Bibliothèque" && /biblioth|m[ée]diath|ludoth|lecture/i.test(nom ?? "") ? "Bibliothèques et ludothèques"
    : genre === "Musée" && r["Label et appellation"] === "Musée de France" ? "Musées et châteaux"
    : null;
  const point = { lat: Number(r.Latitude), lon: Number(r.Longitude) };
  if (!type || !nom || !point.lat || !point.lon || !dansLaZone(point)) return null;
  if (r.Demographie_AP && r.Demographie_AP !== "Actif") return null;
  return {
    id: `lieu-basilic-${r.Identifiant_deps_a_partir_de_2022 || r.Ident || normaliser(nom)}`,
    nom: majuscule(nom),
    type,
    adresse: [r.Adresse, r["Code Postal"]].map(texte).filter(Boolean).join(", ") || null,
    ville: texte(r.libelle_geographique),
    ...point,
    lien: null,
    horaires: sansHoraires(jours),
  };
}

// ---------- Data ES, ministère des Sports : piscines et patinoires publiques ----------

const autour = (champ: string) =>
  VANNES.centres.map((c) => `within_distance(${champ}, geom'POINT(${c.lon} ${c.lat})', ${VANNES.rayonKm}km)`).join(" or ");
export const DATA_ES =
  "https://equipements.sports.gouv.fr/api/explore/v2.1/catalog/datasets/data-es/exports/json?" +
  new URLSearchParams({
    select: "inst_numero,inst_nom,inst_adresse,inst_cp,new_name,inst_obs,equip_url,equip_coordonnees,equip_type_name,equip_prop_type,equip_saison",
    // Les bassins des campings, des hôtels et des thalassos sont privés : on ne garde que ceux des communes et des intercommunalités.
    where: `(${autour("equip_coordonnees")}) and (equip_type_name like "Bassin%" or equip_type_name like "%glace%") and (equip_prop_type = "Commune" or equip_prop_type = "EPCI")`,
  });

/** Une installation (une piscine, une patinoire) regroupe plusieurs équipements (ses bassins). */
export function depuisDataEs(equipements: any[], jours: string[]): Lieu[] {
  const parInstallation = new Map<string, any[]>();
  for (const e of equipements) parInstallation.set(e.inst_numero, [...(parInstallation.get(e.inst_numero) ?? []), e]);
  const lieux: Lieu[] = [];
  for (const [numero, bassins] of parInstallation) {
    // Ouverte l'été seulement (piscine de plein air) : écartée, comme les pataugeoires de Nantes (DEC-39).
    if (bassins.every((b) => b.equip_saison === true || b.equip_saison === "true")) continue;
    const e = bassins[0];
    const point = { lat: e.equip_coordonnees?.lat, lon: e.equip_coordonnees?.lon };
    if (typeof point.lat !== "number" || typeof point.lon !== "number" || !texte(e.inst_nom) || !dansLaZone(point)) continue;
    lieux.push({
      id: `lieu-es-${numero}`,
      nom: texte(e.inst_nom)!,
      type: "Piscines et patinoires",
      adresse: [e.inst_adresse, e.inst_cp].map(texte).filter(Boolean).join(", ") || null,
      ville: texte(e.new_name),
      ...point,
      lien: premierLien(...bassins.map((b) => b.equip_url), e.inst_obs),
      horaires: sansHoraires(jours),
    });
  }
  return lieux;
}

// ---------- OpenStreetMap : parcs qui portent un nom, aires de jeux (nommées « Aire de jeux » sans nom) ----------
// Les serveurs publics d'Overpass refusent ou saturent depuis GitHub Actions (essais du 2026-12-13) : on garde un
// instantané dans donnees/osm-vannes.json, lu chaque nuit, et on le rafraîchit à la main (`npm run osm`) de temps en temps.

export const INSTANTANE_OSM = "donnees/osm-vannes.json";

// Les serveurs publics d'Overpass sont souvent saturés : trois serveurs, deux tours, une pause entre les deux.
const OVERPASS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];
// Quatre petites requêtes (deux centres, parcs puis aires de jeux) : une seule grosse est refusée (HTTP 504).
export const REQUETES_OSM = VANNES.centres.flatMap((c) =>
  ['["leisure"="park"]["name"]', '["leisure"="playground"]'].map(
    (filtre) => `[out:json][timeout:120];nwr${filtre}(around:${VANNES.rayonKm * 1000},${c.lat},${c.lon});out center tags;`,
  ),
);

export async function lireOsm(): Promise<any[]> {
  return JSON.parse(await readFile(INSTANTANE_OSM, "utf8")).elements;
}

/** Interroge Overpass et écrit l'instantané, réduit à ce que lit depuisOsm. */
export async function rafraichirOsm(): Promise<void> {
  const garder = ["name", "leisure", "access", "website", "contact:website", "addr:housenumber", "addr:street", "addr:city"];
  const vus = new Map<string, any>();
  for (const requete of REQUETES_OSM) for (const e of await interrogerOverpass(requete)) vus.set(`${e.type}${e.id}`, e);
  const elements = [...vus.values()]
    .filter((e) => e.tags?.name || e.tags?.leisure === "playground")
    .map((e) => ({
      type: e.type, id: e.id, lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon,
      tags: Object.fromEntries(Object.entries(e.tags).filter(([k]) => garder.includes(k))),
    }))
    .sort((a, b) => `${a.type}${a.id}`.localeCompare(`${b.type}${b.id}`));
  const date = new Date().toISOString().slice(0, 10);
  await writeFile(INSTANTANE_OSM, JSON.stringify({ source: "© les contributeurs d'OpenStreetMap, ODbL", date, elements }, null, 1) + "\n");
  console.log(`${elements.length} parcs et aires de jeux écrits dans ${INSTANTANE_OSM} : relis la différence, puis pousse le fichier`);
}

async function interrogerOverpass(requete: string): Promise<any[]> {
  const erreurs: string[] = [];
  for (const [tour, serveur] of [...OVERPASS, ...OVERPASS].entries()) {
    if (tour === OVERPASS.length) await new Promise((fin) => setTimeout(fin, 30_000));
    try {
      const rep = await fetch(serveur, { method: "POST", body: new URLSearchParams({ data: requete }), signal: AbortSignal.timeout(180_000) });
      if (!rep.ok) throw new Error(`${serveur} → HTTP ${rep.status}`);
      // Surchargé, Overpass peut répondre 200 sans liste, avec seulement une remarque : c'est un échec.
      const json = (await rep.json()) as any;
      if (!Array.isArray(json?.elements)) throw new Error(`${serveur} → ${json?.remark ?? "réponse sans lieux"}`);
      return json.elements;
    } catch (e) {
      erreurs.push(String(e));
    }
  }
  throw new Error(erreurs.join(" ; "));
}

export function depuisOsm(e: any, jours: string[], communeDe: (p: Point) => string | null): Lieu | null {
  const t = e.tags ?? {};
  const point = { lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon };
  const nom = texte(t.name) ?? (t.leisure === "playground" ? "Aire de jeux" : null);
  if (!nom || typeof point.lat !== "number" || typeof point.lon !== "number" || !dansLaZone(point)) return null;
  if (["private", "no", "customers"].includes(t.access)) return null; // l'aire de jeux d'un camping ou d'une école
  return {
    id: `lieu-osm-${e.type}-${e.id}`,
    nom: majuscule(nom),
    type: "Parcs et aires de jeux",
    adresse: texte([t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ")),
    ville: texte(t["addr:city"]) ?? communeDe(point),
    ...point,
    lien: premierLien(t.website, t["contact:website"]),
    horaires: sansHoraires(jours),
  };
}

// La commune d'un point, par les contours des communes (API Découpage administratif) : OpenStreetMap la donne rarement.
const DEPARTEMENTS = ["56", "29", "35", "44", "22"];

export async function lireCommunes(): Promise<(p: Point) => string | null> {
  const contours = (
    await Promise.all(
      DEPARTEMENTS.map((d) =>
        fetch(`https://geo.api.gouv.fr/departements/${d}/communes?fields=nom&format=geojson&geometry=contour`).then((r) => {
          if (!r.ok) throw new Error(`communes du ${d} → HTTP ${r.status}`);
          return r.json() as Promise<any>;
        }),
      ),
    )
  ).flatMap((g) => g.features);
  return (p) => contours.find((f) => dansContour(p, f.geometry))?.properties.nom ?? null;
}

/** Le point est-il dans ce polygone GeoJSON (Polygon ou MultiPolygon, trous compris) ? */
export function dansContour(p: Point, geometrie: any): boolean {
  const polygones: number[][][][] = geometrie?.type === "Polygon" ? [geometrie.coordinates] : geometrie?.type === "MultiPolygon" ? geometrie.coordinates : [];
  const dansAnneau = (anneau: number[][]) => {
    let dedans = false;
    for (let i = 0, j = anneau.length - 1; i < anneau.length; j = i++) {
      const [xi, yi] = anneau[i]!, [xj, yj] = anneau[j]!;
      if (yi! > p.lat !== yj! > p.lat && p.lon < ((xj! - xi!) * (p.lat - yi!)) / (yj! - yi!) + xi!) dedans = !dedans;
    }
    return dedans;
  };
  return polygones.some(([exterieur, ...trous]) => dansAnneau(exterieur!) && !trous.some(dansAnneau));
}

// ---------- doublons entre sources ----------

const MOTS_COMMUNS = new Set([
  "musee", "musees", "parc", "jardin", "jardins", "square", "aire", "jeux", "enfants", "mediatheque", "bibliotheque",
  "municipale", "municipal", "piscine", "centre", "aquatique", "espace", "public", "ville", "maison", "des", "les", "domaine",
]);
const motsDistinctifs = (nom: string) =>
  new Set(nom.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter((m) => m.length >= 4 && !MOTS_COMMUNS.has(m)));

/**
 * Le même lieu vu par deux sources : même type, à moins de 300 m, et un mot du nom en commun (hors mots comme « musée »).
 * On garde le premier venu : les sources sont rangées de la plus riche (avec un site) à la plus pauvre.
 */
export function sansDoublonsLieux(lieux: Lieu[]): Lieu[] {
  const gardes: Lieu[] = [];
  for (const l of lieux) {
    const mots = motsDistinctifs(l.nom);
    const double = gardes.find(
      (g) => g.type === l.type && distanceKm(g, l) < 0.3 && (g.nom === l.nom || [...motsDistinctifs(g.nom)].some((m) => mots.has(m))),
    );
    if (!double) gardes.push(l);
    else if (!double.lien && l.lien) double.lien = l.lien;
  }
  return gardes;
}

// ---------- tout ensemble ----------

/**
 * Les lieux de la zone, et le début des identifiants des sources qui n'ont pas répondu :
 * leurs lieux restent dans la base cette nuit-là.
 */
export async function lieuxVannes(jours: string[]): Promise<{ lieux: Lieu[]; absents: string[] }> {
  const [datatourisme, esportifs, basilic, osm, communes] = await Promise.allSettled([
    lireTexte(DATATOURISME_BRETAGNE).then((t) => lireCsv(t)),
    lireJson(DATA_ES),
    lireTexte(BASILIC).then((t) => lireCsv(t, ";")),
    lireOsm(),
    lireCommunes(),
  ]);
  const absents: string[] = [];
  const valeur = <T>(r: PromiseSettledResult<T>, nom: string, parDefaut: T, prefixe?: string): T => {
    if (r.status === "fulfilled" && (!Array.isArray(parDefaut) || Array.isArray(r.value))) return r.value;
    if (prefixe) absents.push(prefixe);
    console.warn(`${nom} : pas de réponse (${r.status === "rejected" ? r.reason : "pas une liste"})`);
    return parDefaut;
  };
  const communeDe = valeur(communes, "Contours des communes", () => null);
  const lieux = sansDoublonsLieux([
    ...valeur(datatourisme, "DATAtourisme", [], "lieu-dt-").map((r) => depuisDatatourismeLieu(r, jours)),
    ...depuisDataEs(valeur(esportifs, "Data ES", [], "lieu-es-"), jours),
    ...valeur(basilic, "Basilic", [], "lieu-basilic-").map((r) => depuisBasilic(r, jours)),
    ...valeur(osm, "OpenStreetMap", [], "lieu-osm-").map((e) => depuisOsm(e, jours, communeDe)),
  ].filter((l): l is Lieu => l !== null));
  return { lieux, absents };
}

if (import.meta.main) {
  rafraichirOsm().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
