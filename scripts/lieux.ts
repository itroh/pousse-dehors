// Récupère les lieux ouverts sans programmation (DEC-38) et leurs horaires, produit public/lieux.json et,
// avec la clé secrète, les range dans la base sans toucher aux horaires saisis à la main (DEC-40).
// Sources : équipements publics et horaires de Nantes Métropole (docs/spike-donnees.md, « Les lieux ouverts sans programmation ») ;
// autour de Vannes et d'Auray, quatre sources nationales (DEC-46, scripts/lieux-vannes.ts).

import { mkdir, writeFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "../src/lib/base.ts";
import { joursCouverts, lienWeb, lireJson } from "./sorties.ts";
import { jourDe, type JourSemaine } from "../src/lib/horaires.ts";
import { lieuxVannes } from "./lieux-vannes.ts";

export type TypeLieu = "Parcs et aires de jeux" | "Musées et châteaux" | "Bibliothèques et ludothèques" | "Piscines et patinoires";

export interface Plage {
  debut: string; // HH:MM
  fin: string;
}

export interface Lieu {
  id: string;
  nom: string;
  type: TypeLieu;
  adresse: string | null;
  ville: string | null;
  lat: number;
  lon: number;
  lien: string | null;
  // Par date (AAAA-MM-JJ) : les créneaux d'ouverture ; [] = fermé ce jour ; null = horaires non précisés.
  horaires: Record<string, Plage[] | null>;
}

// Le champ « type » de la source. Écartés : les châteaux de la métropole (des demeures privées pour la plupart ;
// le Château des ducs est rangé dans les musées) et les pataugeoires (ouvertes l'été seulement).
const TYPES: Record<string, TypeLieu> = {
  Parc: "Parcs et aires de jeux",
  Musée: "Musées et châteaux",
  Bibliothèque: "Bibliothèques et ludothèques",
  Médiathèque: "Bibliothèques et ludothèques",
  Ludothèque: "Bibliothèques et ludothèques",
  Piscine: "Piscines et patinoires",
  Patinoire: "Piscines et patinoires",
};

const API = "https://data.nantesmetropole.fr/api/explore/v2.1/catalog/datasets";
const EQUIPEMENTS = `${API}/244400404_equipements-publics-nantes-metropole/exports/json`;
const HORAIRES = `${API}/244400404_horaires-equipements-publics-nantes-metropole/exports/json`;
const NB_JOURS = 4; // comme les sorties : de la marge si la mise à jour de la nuit échoue

export interface LigneHoraire {
  id_obj: string | null;
  jour: string | null;
  datedebut: string | null;
  datefin: string | null;
  heuredebut: string | null;
  heurefin: string | null;
  jour_exception: string | null;
  type_horaire: string | null;
  h24: string | null;
}

/** Les horaires saisis à la main par la gérante, par jour de la semaine ; [] = fermé, jour absent = non précisé. */
export type HorairesSemaine = Partial<Record<JourSemaine, Plage[]>>;

function plages(lignes: LigneHoraire[]): Plage[] {
  const vus = new Map<string, Plage>();
  for (const l of lignes) {
    if (!l.heuredebut || !l.heurefin) continue;
    const c = { debut: l.heuredebut.slice(0, 5), fin: l.heurefin.slice(0, 5) };
    vus.set(`${c.debut}-${c.fin}`, c);
  }
  return [...vus.values()].sort((a, b) => a.debut.localeCompare(b.debut));
}

/**
 * Les créneaux d'un lieu pour une date. Une exception datée l'emporte ; sinon, les horaires normaux de la période
 * qui contient la date. Aucune période ne la couvre : on ne sait pas (null). Une période la couvre sans ce jour : fermé ([]).
 */
export function horairesDuJour(lignes: LigneHoraire[], date: string): Plage[] | null {
  const exceptions = lignes.filter((l) => l.jour_exception === date);
  if (exceptions.some((l) => l.type_horaire === "Fermeture exceptionnelle")) return [];
  const ouvertures = exceptions.filter((l) => l.type_horaire === "Ouverture exceptionnelle");
  if (ouvertures.length) return plages(ouvertures);
  const dans = (l: LigneHoraire) => !!l.datedebut && !!l.datefin && l.datedebut <= date && date <= l.datefin;
  if (lignes.some((l) => l.type_horaire === "Fermeture longue" && dans(l))) return [];
  const periode = lignes.filter((l) => l.type_horaire === "Ouverture normale" && dans(l));
  if (!periode.length) return null;
  const jour = jourDe(date);
  const duJour = periode.filter((l) => l.jour === jour);
  if (duJour.some((l) => l.h24 === "Oui")) return [{ debut: "00:00", fin: "24:00" }];
  return plages(duJour);
}

/** Un équipement de la source devient un lieu, ou null s'il n'entre pas dans les types retenus. */
export function depuisEquipement(e: any, lignes: LigneHoraire[], jours: string[]): Lieu | null {
  const type = TYPES[e.type];
  const point = e.geo_point_2d;
  if (!type || !point || !e.nom_complet) return null;
  return {
    id: `lieu-${e.idobj_equipub}`,
    nom: e.nom_complet,
    type,
    adresse: e.adresse ?? null,
    ville: e.commune ?? null,
    lat: point.lat,
    lon: point.lon,
    lien: lienWeb(e.site_web) ?? lienWeb(e.url_nantesfr),
    horaires: Object.fromEntries(jours.map((j) => [j, lignes.length ? horairesDuJour(lignes, j) : null])),
  };
}

async function main() {
  const jours = joursCouverts(new Date(), NB_JOURS);
  const [equipements, horaires, vannes] = await Promise.all([lireJson(EQUIPEMENTS), lireJson(HORAIRES), lieuxVannes(jours)]);
  const parLieu = new Map<string, LigneHoraire[]>();
  for (const h of horaires as LigneHoraire[]) {
    if (!h.id_obj) continue;
    parLieu.set(h.id_obj, [...(parLieu.get(h.id_obj) ?? []), h]);
  }
  const lieux = [
    ...equipements
      .map((e) => depuisEquipement(e, parLieu.get(String(e.idobj_equipub)) ?? [], jours))
      .filter((l): l is Lieu => l !== null),
    ...vannes.lieux,
  ].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

  await mkdir("public", { recursive: true });
  await writeFile("public/lieux.json", JSON.stringify({ genereLe: new Date().toISOString(), jours, lieux }));
  console.log(`${lieux.length} lieux écrits dans public/lieux.json`);
  console.log(`  dont ${vannes.lieux.length} autour de Vannes et d'Auray`);
  if (process.env.SUPABASE_SECRET_KEY) await rangerDansLaBase(lieux, vannes.absents);
  else console.log("Pas de SUPABASE_SECRET_KEY : la base n'est pas mise à jour.");
  for (const t of new Set(lieux.map((l) => l.type))) {
    const duType = lieux.filter((l) => l.type === t);
    console.log(`  ${t} : ${duType.length}, dont ${duType.filter((l) => l.horaires[jours[0]!] !== null).length} avec horaires aujourd'hui`);
  }
}

/**
 * Ajoute ou met à jour les lieux sans toucher aux horaires saisis à la main, puis retire ceux que les sources ne donnent plus.
 * Une source qui n'a pas répondu garde ses lieux jusqu'à la nuit suivante (`absents` : le début de leurs identifiants).
 */
async function rangerDansLaBase(lieux: Lieu[], absents: string[]) {
  const base = createClient(SUPABASE_URL, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
  const vuLe = new Date().toISOString();
  for (let i = 0; i < lieux.length; i += 500) {
    const { error } = await base.from("lieux").upsert(lieux.slice(i, i + 500).map((l) => ({ ...l, vuLe })));
    if (error) throw new Error(`Base : envoi refusé (${error.message})`);
  }
  // Un lieu renseigné à la main reste, même absent un soir de la source : la saisie de la gérante ne se perd pas.
  let anciens = base.from("lieux").delete().lt("vuLe", vuLe).is("horairesManuels", null);
  for (const prefixe of absents) anciens = anciens.not("id", "like", `${prefixe}%`);
  const { error } = await anciens;
  if (error) throw new Error(`Base : nettoyage refusé (${error.message})`);
  console.log(`${lieux.length} lieux rangés dans la base`);
}

if (import.meta.main) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
