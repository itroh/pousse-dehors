// DEC-44 : ce que le parent choisit une fois et retrouve à chaque visite, gardé sur l'appareil comme les favoris (DEC-10).
import { ZONES, type IdZone } from "./geo.ts";

const CLE_AGES = "pousse-dehors:ages";
const CLE_ZONE = "pousse-dehors:zone";

/** Les âges gardés, s'ils sont lisibles : des entiers de 3 à 9 ans, sans doublon. */
export function agesValides(v: unknown): number[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((a): a is number => Number.isInteger(a) && a >= 3 && a <= 9))];
}

export function zoneValide(v: unknown): IdZone | null {
  return ZONES.find((z) => z.id === v)?.id ?? null;
}

function lire(cle: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(cle) ?? "null");
  } catch {
    return null; // stockage illisible ou bloqué : comme une première visite
  }
}

function ecrire(cle: string, v: unknown): void {
  try {
    localStorage.setItem(cle, JSON.stringify(v));
  } catch {
    // navigation privée ou stockage plein : le choix ne survit pas à la visite, rien d'autre à faire
  }
}

export const lireAges = (): number[] => agesValides(lire(CLE_AGES));
export const ecrireAges = (ages: number[]): void => ecrire(CLE_AGES, ages);
export const lireZone = (): IdZone | null => zoneValide(lire(CLE_ZONE));
export const ecrireZone = (zone: IdZone): void => ecrire(CLE_ZONE, zone);
