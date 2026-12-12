export interface Point {
  lat: number;
  lon: number;
}

export const NANTES: Point = { lat: 47.218, lon: -1.554 };
export const VANNES: Point = { lat: 47.658, lon: -2.760 };
export const AURAY: Point = { lat: 47.668, lon: -2.982 };

/**
 * Les zones couvertes, à vol d'oiseau : 1 h de voiture autour de Nantes (DEC-16),
 * 45 min autour de Vannes et d'Auray (DEC-43).
 */
export const ZONES = [
  { nom: "Nantes", centres: [NANTES], rayonKm: 70 },
  { nom: "Vannes et Auray", centres: [VANNES, AURAY], rayonKm: 50 },
] as const;

/** Le point est-il dans une des zones couvertes ? */
export function dansUneZone(p: Point): boolean {
  return ZONES.some((z) => z.centres.some((c) => distanceKm(c, p) <= z.rayonKm));
}

/** Distance à vol d'oiseau, en km. */
export function distanceKm(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
