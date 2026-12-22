// Récupère les sorties des trois sources ouvertes, produit public/sorties.json et, avec la clé secrète, les range dans la base (DEC-26).
// Les règles appliquées ici viennent de docs/decisions.md (DEC-07, DEC-09, DEC-13, DEC-14, DEC-15, DEC-43)
// et les sources sont décrites dans docs/spike-donnees.md.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { dansUneZone, distanceKm } from "../src/lib/geo.ts";
import { SUPABASE_URL } from "../src/lib/base.ts";

export type Pilule = "Spectacles" | "Ateliers et jeux" | "Histoires" | "Expos et visites" | "Fêtes et marchés";

export interface Sortie {
  id: string;
  source: "metropole" | "region" | "datatourisme" | "ajout";
  titre: string;
  description: string | null;
  date: string; // AAAA-MM-JJ
  debut: string | null; // HH:MM
  fin: string | null;
  lieu: string | null;
  adresse: string | null;
  ville: string | null;
  lat: number;
  lon: number;
  ageMin: number | null;
  ageMax: number | null;
  pilule: Pilule | null;
  type: string | null; // le type tel que la source l'écrit
  gratuit: boolean | null;
  prix: string | null;
  reservation: boolean | null; // true seulement si la source le dit en toutes lettres
  complet: boolean | null;
  image: string | null;
  lienSource: string | null;
  lienOrganisateur: string | null;
  accesFauteuil: boolean | null;
}

const HEURE_MAX = "20:00"; // rien qui commence à 20 h ou plus (DEC-13)
const AGE_MIN = 3;
const AGE_MAX = 9;
const AJOUTS = "donnees/sorties-ajoutees.json";
const DELAI_MS = 120_000; // une source qui ne répond pas fait échouer la nuit au lieu de la bloquer
const NB_JOURS = 4; // aujourd'hui + 3 : le site garde de la marge si la mise à jour de la nuit échoue

const METROPOLE_API =
  "https://data.nantesmetropole.fr/api/explore/v2.1/catalog/datasets/244400404_agenda-evenements-nantes-metropole_v3/exports/json";
const REGION_API =
  "https://data.paysdelaloire.fr/api/explore/v2.1/catalog/datasets/234400034_070-002_offre-touristique-fetes_et_manifestations-rpdl/exports/json";
// L'export Bretagne de DATAtourisme, refait chaque nuit ; cette adresse data.gouv.fr mène toujours au dernier fichier (DEC-43).
export const DATATOURISME_BRETAGNE = "https://www.data.gouv.fr/api/1/datasets/r/ab746af8-d21a-42d1-acae-fdfb2e52ecd5";

// Les 24 communes de Nantes Métropole : couvertes par l'agenda métropolitain, donc ignorées dans la base régionale.
const COMMUNES_METROPOLE = [
  "Basse-Goulaine", "Bouaye", "Bouguenais", "Brains", "Carquefou", "Couëron", "Indre",
  "La Chapelle-sur-Erdre", "La Montagne", "Le Pellerin", "Les Sorinières", "Mauves-sur-Loire",
  "Nantes", "Orvault", "Rezé", "Saint-Aignan-Grandlieu", "Saint-Herblain", "Saint-Jean-de-Boiseau",
  "Saint-Léger-les-Vignes", "Saint-Sébastien-sur-Loire", "Sainte-Luce-sur-Loire", "Sautron",
  "Thouaré-sur-Loire", "Vertou",
];

// DEC-15 : les types des sources, regroupés en 5 pilules.
// L'ordre compte : quand une sortie a plusieurs types, la pilule vient du premier type de cette liste,
// du plus précis au plus vague (un marché de Noël noté aussi « Exposition » reste un marché).
const PILULES: Record<string, Pilule> = {
  "Marchés - Vide-grenier - Brocante": "Fêtes et marchés",
  "Théâtre - Humour": "Spectacles",
  "Cirque - Magie - Marionnettes": "Spectacles",
  "Contes - Lecture - Poésie": "Histoires",
  "Stage - Atelier - Activité à partager": "Ateliers et jeux",
  "Jeux - Jeux vidéo": "Ateliers et jeux",
  "Danse - Performance - Bal": "Spectacles",
  "Concert - Musique": "Spectacles",
  "Projection": "Spectacles",
  "Fête - Festival": "Fêtes et marchés",
  "Défilé - Parade": "Fêtes et marchés",
  "Exposition": "Expos et visites",
  "Visite - Balade": "Expos et visites",
  // catégories de la base régionale (une seule par sortie)
  "Spectacle": "Spectacles",
  "Stages-Atelier-Jeux": "Ateliers et jeux",
  "Contes et lectures": "Histoires",
  "Visites et sorties à thèmes": "Expos et visites",
  "Animations de Noël": "Fêtes et marchés",
  "Marché": "Fêtes et marchés",
  "Fêtes populaires": "Fêtes et marchés",
};

// DEC-14 : hors métropole, seules ces catégories sont gardées.
const CATEGORIES_REGION = new Set([
  "Animations de Noël", "Stages-Atelier-Jeux", "Contes et lectures", "Marché",
  "Visites et sorties à thèmes", "Fêtes populaires", "Spectacle",
]);

// DEC-17 : la base régionale ne dit pas pour qui c'est. Ces catégories sont gardées entières…
const CATEGORIES_REGION_ENTIERES = new Set(["Animations de Noël", "Contes et lectures", "Spectacle"]);
// …les autres seulement si le titre parle d'enfants.
// shortcut: liste de mots à la main, à remplacer par un tri par IA si la couverture régionale est trop maigre.
const MOTS_ENFANTS =
  /enfant|famil|parent|\d+\s*(a|-)\s*\d+\s*ans|\d+\s*ans|kid|junior|p'?tit|conte|histoire|pere noel|noel|manege|marionnette|cirque|magie|gouter|chasse aux|jeux?\b|ludique|ferme/;

export function titreParleDEnfants(titre: string): boolean {
  return MOTS_ENFANTS.test(normaliserTitre(titre));
}

// DEC-23 : dans l'agenda métropole, une sortie marquée « enfants : non » passe si son titre annonce une fête
// pour les familles. Liste plus courte que MOTS_ENFANTS : « histoire », « parent », « jeu » y font entrer des sorties pour adultes.
const MOTS_FETES = /enfant|famil|kid|noel|parade|manege/;
const MOTS_ADULTES = /concert|conference|concours|portes ouvertes/;

export function titreAnnonceUneFete(titre: string): boolean {
  const t = normaliserTitre(titre);
  return MOTS_FETES.test(t) && !MOTS_ADULTES.test(t);
}

/** Sans accents, en minuscules : la forme sur laquelle portent les listes de mots. */
function normaliserTitre(titre: string): string {
  return titre.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

// ---------- utilitaires ----------

export function normaliser(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z]/g, "").toLowerCase();
}
const METROPOLE_NORM = new Set(COMMUNES_METROPOLE.map(normaliser));

/** Les jours couverts, à l'heure de Paris, au format AAAA-MM-JJ. */
export function joursCouverts(maintenant: Date, nb: number): string[] {
  const fmt = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });
  const jours: string[] = [];
  for (let i = 0; i < nb; i++) jours.push(fmt.format(new Date(maintenant.getTime() + i * 86_400_000)));
  return jours;
}

/** DEC-07 : on garde si la sortie convient à au moins un enfant de 3 à 9 ans. Âge inconnu = gardée. */
export function convientAuxAges(ageMin: number | null, ageMax: number | null): boolean {
  if (ageMin !== null && ageMin > AGE_MAX) return false;
  if (ageMax !== null && ageMax < AGE_MIN) return false;
  return true;
}

export function commenceAvant20h(debut: string | null): boolean {
  return debut === null || debut < HEURE_MAX;
}

/** Ne dit « réservation » que si le texte l'écrit explicitement ; sinon null (non précisé). */
export function reservationExplicite(...textes: (string | null | undefined)[]): boolean | null {
  const t = textes.filter(Boolean).join(" ").toLowerCase();
  // « sans réservation » d'abord, puis « sur réservation », qui l'emporte sur « entrée libre » (« entrée libre sur réservation »).
  if (/sans (r[ée]servation|inscription)/.test(t)) return false;
  if (/sur (r[ée]servation|inscription)|r[ée]servation (obligatoire|n[ée]cessaire|conseill[ée]e|indispensable)|inscription (obligatoire|n[ée]cessaire|conseill[ée]e|indispensable)/.test(t)) return true;
  if (/entr[ée]e libre/.test(t)) return false;
  return null;
}

const ouiNon = (v: unknown): boolean | null => (v === "oui" ? true : v === "non" ? false : null);
const texte = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
/** Un lien web, ou null : un « javascript: » venu d'une source ne doit jamais devenir un lien cliquable. */
export const lienWeb = (v: unknown): string | null => {
  const t = texte(v)?.replace(/^www\./i, "https://www.");
  return t && /^https?:\/\//i.test(t) ? t : null;
};
/** Une heure de fin qui n'est pas après le début (après minuit, ou « 10 h – 10 h ») est inconnue. */
const finApres = (debut: string | null, fin: string | null) => (fin && debut && fin <= debut ? null : fin);
const liste = (v: unknown): string[] => (Array.isArray(v) ? v : typeof v === "string" && v ? v.split(", ") : []);

export async function lireJson(url: string): Promise<any[]> {
  const rep = await fetch(url, { signal: AbortSignal.timeout(DELAI_MS) });
  if (!rep.ok) throw new Error(`${url} → HTTP ${rep.status}`);
  return (await rep.json()) as any[];
}

export async function lireTexte(url: string): Promise<string> {
  const rep = await fetch(url, { signal: AbortSignal.timeout(DELAI_MS) });
  if (!rep.ok) throw new Error(`${url} → HTTP ${rep.status}`);
  return rep.text();
}

/** Un fichier CSV (champs entre guillemets possibles) en lignes nommées par l'en-tête. */
export function lireCsv(texteCsv: string, separateur = ","): Record<string, string>[] {
  if (texteCsv.startsWith("\uFEFF")) texteCsv = texteCsv.slice(1);
  const lignes: string[][] = [];
  let ligne: string[] = [], champ = "", guillemets = false;
  for (let i = 0; i < texteCsv.length; i++) {
    const c = texteCsv[i]!;
    if (guillemets) {
      if (c === '"' && texteCsv[i + 1] === '"') { champ += '"'; i++; }
      else if (c === '"') guillemets = false;
      else champ += c;
    } else if (c === '"') guillemets = true;
    else if (c === separateur) { ligne.push(champ); champ = ""; }
    else if (c === "\n") { ligne.push(champ.replace(/\r$/, "")); lignes.push(ligne); ligne = []; champ = ""; }
    else champ += c;
  }
  if (champ || ligne.length) { ligne.push(champ); lignes.push(ligne); }
  const [entete, ...reste] = lignes;
  return reste.filter((l) => l.length > 1).map((l) => Object.fromEntries(entete!.map((nom, i) => [nom, l[i] ?? ""])));
}

// ---------- source 1 : Nantes Métropole ----------

export function depuisMetropole(r: any): Sortie | null {
  const pub = texte(r.precisions_public) ?? "";
  // Le marquage « enfants » de la source rate des sorties « Jeune public », des fêtes de Noël, des parades (DEC-23) : on les rattrape.
  if (r.accueil_enfant !== "oui" && !/Jeune Public/i.test(pub) && !titreAnnonceUneFete(r.nom ?? "")) return null;
  if (r.annule === "oui") return null;
  if (typeof r.date !== "string" || !DATE.test(r.date)) return null;
  if (typeof r.latitude !== "number" || typeof r.longitude !== "number") return null;
  const ageMin = Number(pub.match(/Age minimum : (\d+)/)?.[1] ?? NaN);
  const ageMaxBrut = Number(pub.match(/Age maximum : (\d+)/)?.[1] ?? NaN);
  const aMin = Number.isNaN(ageMin) ? null : ageMin;
  // « Age maximum : 99 » veut dire « pas de maximum ».
  const aMax = Number.isNaN(ageMaxBrut) || ageMaxBrut >= 99 ? null : ageMaxBrut;
  if (!convientAuxAges(aMin, aMax)) return null;
  const debut = texte(r.heure_debut);
  if (!commenceAvant20h(debut)) return null;
  const types = liste(r.types_libelles);
  const type = Object.keys(PILULES).find((t) => types.includes(t)) ?? types[0] ?? null;
  return {
    id: `m-${r.id_agenda_in ?? r.id_manif}`,
    source: "metropole",
    titre: texte(r.nom) ?? "Sans titre",
    description: texte(r.description_evt),
    date: r.date,
    debut,
    fin: finApres(debut, texte(r.heure_fin)),
    lieu: texte(r.lieu),
    adresse: texte(r.adresse),
    ville: texte(r.ville),
    lat: r.latitude,
    lon: r.longitude,
    ageMin: aMin,
    ageMax: aMax,
    pilule: type ? PILULES[type] ?? null : null,
    type,
    gratuit: ouiNon(r.gratuit),
    prix: texte(r.precisions_tarifs_evt),
    reservation: reservationExplicite(r.description_evt, r.precisions_tarifs_evt, r.info_suppl_evt),
    complet: ouiNon(r.complet),
    image: lienWeb(r.media_url),
    lienSource: lienWeb(r.lien_agenda),
    lienOrganisateur: lienWeb(r.url_site),
    accesFauteuil: ouiNon(r.h_moteur),
  };
}

// ---------- source 2 : Pays de la Loire ----------

export interface Creneau {
  du: string;
  au: string;
  debut: string | null;
  fin: string | null;
  joursSemaine: number[] | null; // 0 = dimanche ; null = tous les jours de la période
}

const JOURS_SEMAINE = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const LONGUE_PERIODE_JOURS = 31;

/**
 * « 19/12/2026||19/12/2026||14:00||16:00||||,… » → créneaux.
 * Les rendez-vous récurrents (un marché « du 01/01/2019 au 31/12/2030 ») donnent leur jour
 * en texte libre après les heures (« Jeudi de 16h à 20h ») : on le lit, et si une longue
 * période ne dit pas quel jour, on l'écarte plutôt que de l'afficher tous les jours.
 */
export function creneaux(granule: string | null): Creneau[] {
  if (!granule) return [];
  const iso = (d: string) => {
    const m = d.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
  };
  return granule.split(",").flatMap((p) => {
    const f = p.split("||");
    const du = iso(f[0] ?? "");
    const au = iso(f[1] ?? "");
    if (!du || !au) return [];
    const precision = f.slice(4).join(" ").toLowerCase();
    // « 1er dimanche du mois », « 2e samedi » : on ne sait pas lequel, on écarte plutôt que d'afficher tous les dimanches.
    if (new RegExp(`\\d+\\s*(er|e|eme|ème)\\s+(${JOURS_SEMAINE.join("|")})`).test(precision)) return [];
    // Les jours cités après « sauf » ou « fermé » sont retirés (« tous les jours sauf le lundi »).
    const [ouverts = "", ...fermes] = precision.split(/\bsauf\b|fermé|fermeture/);
    const cites = (t: string) => JOURS_SEMAINE.flatMap((j, i) => (t.includes(j) ? [i] : []));
    const exclus = cites(fermes.join(" "));
    let nommes = cites(ouverts);
    if (exclus.length) nommes = (nommes.length ? nommes : [0, 1, 2, 3, 4, 5, 6]).filter((i) => !exclus.includes(i));
    const longue = (Date.parse(au) - Date.parse(du)) / 86_400_000 > LONGUE_PERIODE_JOURS;
    if (longue && nommes.length === 0) return [];
    // Une heure annoncée (« de 14h », « à 15h30 ») ; jamais une durée (« 1h30 »).
    const heure = precision.match(/(?:^|\s)(?:de|d[èe]s|[àa])\s+(\d{1,2})\s*h\s*(\d{2})?/);
    const lue = heure && Number(heure[1]) < 24 ? `${heure[1]!.padStart(2, "0")}:${heure[2] ?? "00"}` : null;
    const debut = texte(f[2]) ?? lue;
    return [{ du, au, debut, fin: finApres(debut, texte(f[3])), joursSemaine: nommes.length ? nommes : null }];
  });
}

function jourSemaine(jour: string): number {
  return new Date(`${jour}T12:00:00Z`).getUTCDay();
}

export function depuisRegion(r: any, jours: string[]): Sortie[] {
  if (!CATEGORIES_REGION.has(r.categorie)) return [];
  if (!CATEGORIES_REGION_ENTIERES.has(r.categorie) && !titreParleDEnfants(r.nomoffre ?? "")) return [];
  if (r.commune && METROPOLE_NORM.has(normaliser(r.commune))) return [];
  if (typeof r.latitude !== "number" || typeof r.longitude !== "number") return [];
  if (!dansUneZone({ lat: r.latitude, lon: r.longitude })) return [];
  const sorties: Sortie[] = [];
  const base = `r-${normaliser(r.nomoffre ?? "")}-${r.codeinseecommune ?? ""}`;
  for (const c of creneaux(r.ouverturegranule)) {
    for (const jour of jours) {
      if (jour < c.du || jour > c.au || !commenceAvant20h(c.debut)) continue;
      if (c.joursSemaine && !c.joursSemaine.includes(jourSemaine(jour))) continue;
      sorties.push({
        id: `${base}-${jour}-${c.debut ?? ""}`,
        source: "region",
        titre: texte(r.nomoffre) ?? "Sans titre",
        description: null,
        date: jour,
        debut: c.debut,
        fin: c.fin,
        lieu: texte(r.adresse1),
        adresse: [r.adresse1, r.adresse2, r.codepostal].map(texte).filter(Boolean).join(", ") || null,
        ville: texte(r.commune),
        lat: r.latitude,
        lon: r.longitude,
        ageMin: null,
        ageMax: null,
        pilule: PILULES[r.categorie] ?? null,
        type: texte(r.categorie),
        gratuit: ouiNon(r.tarifgratuit),
        prix: texte(r.tarifs),
        reservation: reservationExplicite(r.tarifs),
        complet: null,
        image: null,
        lienSource: null,
        lienOrganisateur: lienWeb(r.commweb),
        accesFauteuil: null,
      });
    }
  }
  return sorties;
}

// ---------- source 3 : DATAtourisme, la base des offices de tourisme (Bretagne, DEC-43) ----------

// Les types DATAtourisme (fin de l'adresse de chaque catégorie), regroupés en 5 pilules (DEC-15).
// L'ordre compte, du plus précis au plus vague, comme PILULES.
const PILULES_DATATOURISME: [string, Pilule][] = [
  ["Market", "Fêtes et marchés"], ["GarageSale", "Fêtes et marchés"], ["BricABrac", "Fêtes et marchés"],
  ["Reading", "Histoires"],
  ["Cirque", "Spectacles"], ["TheaterEvent", "Spectacles"], ["ShowEvent", "Spectacles"], ["ScreeningEvent", "Spectacles"],
  ["Traineeship", "Ateliers et jeux"], ["Game", "Ateliers et jeux"], ["Practice", "Ateliers et jeux"],
  ["Exhibition", "Expos et visites"], ["Visit", "Expos et visites"],
  ["Parade", "Fêtes et marchés"], ["Carnival", "Fêtes et marchés"], ["Festival", "Fêtes et marchés"],
  ["TraditionalCelebration", "Fêtes et marchés"], ["SaleEvent", "Fêtes et marchés"], ["FairOrShow", "Fêtes et marchés"],
];
// Les offices classent souvent une sortie dans un type vague (« CulturalEvent ») ou faux (un marché noté spectacle) :
// le titre décide d'abord, le type ensuite. Même ordre, du plus précis au plus vague.
const PILULES_PAR_TITRE: [RegExp, Pilule][] = [
  [/conte|lecture|histoire/, "Histoires"],
  [/spectacle|cirque|marionnette|theatre|cinema|projection|boum|magie/, "Spectacles"],
  [/atelier|jeu|dessin|chasse aux/, "Ateliers et jeux"],
  [/expo|visite|creche/, "Expos et visites"],
  [/marche|noel|fete|feu d.artifice|village|parade|carnaval/, "Fêtes et marchés"],
];
// Comme DEC-14 : sans la marque « enfants » de l'office (ChildrensEvent), ces types-là ne sont jamais gardés.
const TYPES_DATATOURISME_ECARTES = new Set([
  "Concert", "Conference", "SportsEvent", "SportsCompetition", "Rally", "OpenDay", "ReligiousEvent", "Commemoration",
]);

/** « 2026-12-18<->2026-12-18|2026-12-01<->2027-01-05 » : les périodes, sans heures dans cet export. */
function periodesDatatourisme(champ: string): { du: string; au: string }[] {
  return champ.split("|").flatMap((p) => {
    const [du, au] = p.split("<->").map((d) => d.slice(0, 10));
    if (!du || !au || !DATE.test(du) || !DATE.test(au)) return [];
    // Comme pour la région : une période de plus d'un mois, c'est une ouverture, pas une sortie datée.
    if ((Date.parse(au) - Date.parse(du)) / 86_400_000 > LONGUE_PERIODE_JOURS) return [];
    return [{ du, au }];
  });
}

export function depuisDatatourisme(r: Record<string, string>, jours: string[]): Sortie[] {
  const types = (r.Categories_de_POI ?? "").split("|").filter((c) => c.includes("datatourisme")).map((c) => c.split("#").pop()!);
  if (!types.includes("EntertainmentAndEvent")) return [];
  const titre = texte(r.Nom_du_POI);
  if (!titre) return [];
  // DEC-17 : sans âge dans la source, il faut la marque « enfants » de l'office, ou un titre qui parle d'enfants.
  if (!types.includes("ChildrensEvent")) {
    if (types.some((t) => TYPES_DATATOURISME_ECARTES.has(t))) return [];
    if (!titreParleDEnfants(titre) || MOTS_ADULTES.test(normaliserTitre(titre)) || /vente/.test(normaliserTitre(titre))) return [];
  }
  const lat = Number(r.Latitude), lon = Number(r.Longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !dansUneZone({ lat, lon })) return [];
  const [codePostal, ville] = (r.Code_postal_et_commune ?? "").split("#");
  const type = PILULES_DATATOURISME.find(([t]) => types.includes(t));
  const pilule = PILULES_PAR_TITRE.find(([mots]) => mots.test(normaliserTitre(titre)))?.[1] ?? type?.[1] ?? null;
  // Contacts : « nom#site|nom#site » ; on prend le premier site.
  const site = (r.Contacts_du_POI ?? "").match(/https?:\/\/[^|#\s]+/)?.[0] ?? null;
  const uid = (r.URI_ID_du_POI ?? "").split("/").pop() || normaliser(titre);
  const joursCouvertsParLaSortie = new Set<string>();
  for (const p of periodesDatatourisme(r.Periodes_regroupees ?? "")) for (const j of jours) if (j >= p.du && j <= p.au) joursCouvertsParLaSortie.add(j);
  return [...joursCouvertsParLaSortie].sort().map((jour) => ({
    id: `d-${uid}-${jour}`,
    source: "datatourisme",
    titre,
    description: texte(r.Description),
    date: jour,
    debut: null, // l'export ne donne pas les heures : « Horaires non précisés »
    fin: null,
    lieu: null,
    adresse: [r.Adresse_postale, codePostal].map(texte).filter(Boolean).join(", ") || null,
    ville: texte(ville),
    lat,
    lon,
    ageMin: null,
    ageMax: null,
    pilule,
    type: type?.[0] ?? null,
    gratuit: null,
    prix: null,
    reservation: reservationExplicite(r.Description),
    complet: null,
    image: null,
    lienSource: null,
    lienOrganisateur: site,
    accesFauteuil: null,
  }));
}

// ---------- source 4 : sorties ajoutées (veille des lieux, docs/veille.md) ----------

const PILULES_VALIDES: (Pilule | null)[] = ["Spectacles", "Ateliers et jeux", "Histoires", "Expos et visites", "Fêtes et marchés", null];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
const dateReelle = (d: string) => DATE.test(d) && new Date(`${d}T12:00:00Z`).toISOString().startsWith(d);
const ID_AJOUT = /^[a-z0-9-]+$/;

/** Ce qui ne va pas dans une sortie ajoutée, ou null si elle est complète. Le fichier est écrit par un agent : on vérifie tout. */
export function erreurAjout(a: any): string | null {
  if (!texte(a?.titre)) return "titre manquant";
  if (a.id != null && (typeof a.id !== "string" || !ID_AJOUT.test(a.id))) return "id en minuscules, chiffres et tirets attendu";
  if (typeof a.date !== "string" || !dateReelle(a.date)) return "date au format AAAA-MM-JJ attendue";
  for (const h of ["debut", "fin"]) if (a[h] != null && !HEURE.test(a[h])) return `${h} au format HH:MM attendu`;
  if (a.debut && a.fin && a.fin <= a.debut) return "fin après le début attendue";
  if (typeof a.lat !== "number" || typeof a.lon !== "number") return "lat et lon (nombres) attendus";
  if (!dansUneZone({ lat: a.lat, lon: a.lon })) return "hors des zones couvertes (70 km de Nantes, 50 km de Vannes ou d'Auray)";
  if (!/^https:\/\//.test(a.lienOrganisateur ?? "")) return "lienOrganisateur (https://…) attendu : la source doit toujours être là";
  for (const k of ["ageMin", "ageMax"]) if (a[k] != null && !Number.isInteger(a[k])) return `${k} entier ou null attendu`;
  if (a.ageMin != null && a.ageMax != null && a.ageMin > a.ageMax) return "ageMin plus petit que ageMax attendu";
  if (!PILULES_VALIDES.includes(a.pilule ?? null)) return `pilule inconnue : ${a.pilule}`;
  return null;
}

export function depuisAjout(a: any, jours: string[]): Sortie | null {
  if (erreurAjout(a) || !jours.includes(a.date)) return null;
  const ageMin = a.ageMin ?? null;
  const ageMax = a.ageMax ?? null;
  if (!convientAuxAges(ageMin, ageMax) || !commenceAvant20h(a.debut ?? null)) return null;
  return {
    // Un id fixe (ajouts par capture, DEC-28) survit à une correction du titre ou de l'heure.
    id: a.id ? `a-${a.id}` : `a-${normaliser(a.titre)}-${a.date}-${a.debut ?? ""}`,
    source: "ajout",
    titre: texte(a.titre)!,
    description: texte(a.description),
    date: a.date,
    debut: a.debut ?? null,
    fin: a.fin ?? null,
    lieu: texte(a.lieu),
    adresse: texte(a.adresse),
    ville: texte(a.ville),
    lat: a.lat,
    lon: a.lon,
    ageMin,
    ageMax,
    pilule: a.pilule ?? null,
    type: null,
    gratuit: typeof a.gratuit === "boolean" ? a.gratuit : null,
    prix: texte(a.prix),
    reservation: typeof a.reservation === "boolean" ? a.reservation : null,
    complet: null,
    image: null,
    lienSource: null,
    lienOrganisateur: a.lienOrganisateur,
    accesFauteuil: null,
  };
}

// ---------- assemblage ----------

const MOTS_VIDES = new Set(["de", "du", "des", "la", "le", "les", "au", "aux", "et", "en", "pour", "un", "une", "avec", "sur"]);
const DOUBLON_KM = 0.2; // deux sources placent le même lieu à quelques dizaines de mètres près

/** Les mots qui portent le sens d'un titre, sans ceux du lieu (« Contes de Noël – Librairie Coiffard » → contes, noel). */
function motsDuTitre(s: Sortie): string[] {
  const mots = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter((m) => m.length > 1 && !MOTS_VIDES.has(m));
  const duLieu = new Set(mots(s.lieu ?? ""));
  return mots(s.titre).filter((m) => !duLieu.has(m));
}

/**
 * Une même séance peut apparaître deux fois : même id, ou même jour, même heure, au même endroit (à 200 m près)
 * et tous les mots d'un titre se retrouvent dans l'autre (« Journée Noël au Domaine Delaunay » / « Journée de Noël… »,
 * « Contes de Noël – Librairie Coiffard » / « Contes de Noël pour enfants » à la Librairie Coiffard).
 * On garde la première.
 */
export function sansDoublons(sorties: Sortie[]): Sortie[] {
  const gardees: Sortie[] = [];
  for (const s of sorties) {
    const t = motsDuTitre(s);
    const doublon = gardees.some((g) => {
      if (g.id === s.id) return true;
      if (g.date !== s.date || g.debut !== s.debut || distanceKm(g, s) > DOUBLON_KM) return false;
      const tg = motsDuTitre(g);
      const court = t.length <= tg.length ? t : tg;
      const long = new Set(court === t ? tg : t);
      return court.length > 0 && court.every((m) => long.has(m));
    });
    if (!doublon) gardees.push(s);
  }
  return gardees;
}

async function main() {
  const jours = joursCouverts(new Date(), NB_JOURS);
  const filtre = encodeURIComponent(`date>="${jours[0]}" and date<="${jours[jours.length - 1]}"`);
  const [metro, region, bretagne] = await Promise.all([
    lireJson(`${METROPOLE_API}?where=${filtre}`),
    lireJson(REGION_API),
    lireTexte(DATATOURISME_BRETAGNE).then(lireCsv),
  ]);

  const ajouts: any[] = JSON.parse(await readFile(AJOUTS, "utf8"));
  for (const a of ajouts) {
    const e = erreurAjout(a);
    if (e) console.warn(`Sortie ajoutée ignorée (${a?.titre ?? "sans titre"}) : ${e}`);
  }

  // Les sources ouvertes d'abord : en cas de doublon, sansDoublons garde leur fiche.
  const sorties = [
    ...metro.map(depuisMetropole).filter((s): s is Sortie => s !== null),
    ...region.flatMap((r) => depuisRegion(r, jours)),
    ...bretagne.flatMap((r) => depuisDatatourisme(r, jours)),
    ...ajouts.map((a) => depuisAjout(a, jours)).filter((s): s is Sortie => s !== null),
  ];
  const uniques = sansDoublons(sorties).sort(
    (a, b) => a.date.localeCompare(b.date) || (a.debut ?? "").localeCompare(b.debut ?? ""),
  );

  await mkdir("public", { recursive: true });
  await writeFile(
    "public/sorties.json",
    JSON.stringify({ genereLe: new Date().toISOString(), jours, sorties: uniques }),
  );

  console.log(`${uniques.length} sorties écrites dans public/sorties.json`);
  if (process.env.SUPABASE_SECRET_KEY) await rangerDansLaBase(uniques, jours[0]!);
  else console.log("Pas de SUPABASE_SECRET_KEY : la base n'est pas mise à jour.");
  for (const j of jours) {
    const du = uniques.filter((s) => s.date === j);
    const nb = (source: Sortie["source"]) => du.filter((s) => s.source === source).length;
    console.log(`  ${j} : ${nb("metropole")} métropole, ${nb("region")} région, ${nb("datatourisme")} DATAtourisme, ${nb("ajout")} ajoutées`);
  }
}

/** Ajoute ou met à jour les sorties sans toucher au statut ni à la correction, puis retire celles que les sources ne donnent plus. */
async function rangerDansLaBase(sorties: Sortie[], aujourdhui: string) {
  const base = createClient(SUPABASE_URL, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
  const vuLe = new Date().toISOString();
  for (let i = 0; i < sorties.length; i += 500) {
    const { error } = await base.from("sorties").upsert(sorties.slice(i, i + 500).map((s) => ({ ...s, vuLe })));
    if (error) throw new Error(`Base : envoi refusé (${error.message})`);
  }
  // Une sortie à venir absente de ce passage a été retirée par sa source ; une sortie passée ne sert plus (les favoris gardent leur copie).
  // Une sortie masquée reste (invisible, elle garde son masquage si elle revient) ; une source qui n'a rien donné garde ses sorties.
  const sources = [...new Set(sorties.map((s) => s.source))];
  const retirees = await base.from("sorties").delete().gte("date", aujourdhui).lt("vuLe", vuLe).neq("statut", "inactif").in("source", sources);
  const passees = await base.from("sorties").delete().lt("date", aujourdhui);
  if (retirees.error || passees.error) throw new Error(`Base : nettoyage refusé (${(retirees.error ?? passees.error)!.message})`);
  console.log(`${sorties.length} sorties rangées dans la base`);
}

if (import.meta.main) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
