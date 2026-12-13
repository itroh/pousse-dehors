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
  { id: "nantes", centres: [NANTES], rayonKm: 70 },
  { id: "vannes", centres: [VANNES, AURAY], rayonKm: 50 },
] as const;

export type IdZone = (typeof ZONES)[number]["id"];
const zone = (id: IdZone) => ZONES.find((z) => z.id === id)!;

/** Le point est-il dans cette zone ? */
export function dansZone(id: IdZone, p: Point): boolean {
  return zone(id).centres.some((c) => distanceKm(c, p) <= zone(id).rayonKm);
}

/** Le point est-il dans une des zones couvertes ? */
export function dansUneZone(p: Point): boolean {
  return zoneDe(p) !== null;
}

/** La zone où se trouve le point (la plus proche s'il est dans les deux), ou null. */
export function zoneDe(p: Point): IdZone | null {
  const proches = ZONES.filter((z) => dansZone(z.id, p))
    .map((z) => ({ id: z.id, km: Math.min(...z.centres.map((c) => distanceKm(c, p))) }))
    .sort((a, b) => a.km - b.km);
  return proches[0]?.id ?? null;
}

/** D'où mesurer les distances sans la position du parent : la ville qui donne son nom à la zone. */
export function centreDe(id: IdZone): Point {
  return zone(id).centres[0];
}

/** Distance à vol d'oiseau, en km. */
export function distanceKm(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
