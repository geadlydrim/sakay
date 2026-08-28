import type { LatLng } from "./types";

export const CONE_HALF_ANGLE_DEG = 35;
export const MAX_AHEAD_M = 1500;
export const BESIDE_M = 40;

const EARTH_M = 6_371_000;
const TO_RAD = Math.PI / 180;
const TO_DEG = 180 / Math.PI;

export function metersBetween(a: LatLng, b: LatLng): number {
  const dLat = (b.lat - a.lat) * TO_RAD;
  const dLng = (b.lng - a.lng) * TO_RAD;
  const lat1 = a.lat * TO_RAD;
  const lat2 = b.lat * TO_RAD;
  const x = dLng * Math.cos((lat1 + lat2) / 2);
  const y = dLat;
  return Math.sqrt(x * x + y * y) * EARTH_M;
}

export function offsetMeters(pos: LatLng, eastM: number, northM: number): LatLng {
  const dLat = (northM / EARTH_M) * TO_DEG;
  const dLng = (eastM / (EARTH_M * Math.cos(pos.lat * TO_RAD))) * TO_DEG;
  return { lat: pos.lat + dLat, lng: pos.lng + dLng };
}

export function headingUnit(headingDeg: number): { east: number; north: number } {
  const r = headingDeg * TO_RAD;
  return { east: Math.sin(r), north: Math.cos(r) };
}

function eastNorth(from: LatLng, to: LatLng): { east: number; north: number } {
  const north = (to.lat - from.lat) * TO_RAD * EARTH_M;
  const east =
    (to.lng - from.lng) * TO_RAD * EARTH_M * Math.cos(from.lat * TO_RAD);
  return { east, north };
}

export function isAhead(
  driverPos: LatLng,
  headingDeg: number,
  hailPickup: LatLng,
): boolean {
  const dist = metersBetween(driverPos, hailPickup);
  if (dist > MAX_AHEAD_M) return false;
  if (dist <= BESIDE_M) return true;
  const u = headingUnit(headingDeg);
  const v = eastNorth(driverPos, hailPickup);
  const dot = (u.east * v.east + u.north * v.north) / dist;
  return dot >= Math.cos(CONE_HALF_ANGLE_DEG * TO_RAD);
}

export function destinationAlongHeading(
  driverPos: LatLng,
  headingDeg: number,
  hailDest: LatLng,
): boolean {
  const u = headingUnit(headingDeg);
  const v = eastNorth(driverPos, hailDest);
  return u.east * v.east + u.north * v.north > 0;
}

export function headingBetween(from: LatLng, to: LatLng): number {
  const v = eastNorth(from, to);
  const deg = Math.atan2(v.east, v.north) * TO_DEG;
  return (deg + 360) % 360;
}

export function moveAlongHeading(
  pos: LatLng,
  headingDeg: number,
  meters: number,
): LatLng {
  const u = headingUnit(headingDeg);
  return offsetMeters(pos, u.east * meters, u.north * meters);
}

export function conePolygon(
  pos: LatLng,
  headingDeg: number,
  rangeM: number,
  halfAngleDeg: number,
): LatLng[] {
  const points: LatLng[] = [pos];
  const start = headingDeg - halfAngleDeg;
  const end = headingDeg + halfAngleDeg;
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const h = start + ((end - start) * i) / steps;
    points.push(moveAlongHeading(pos, h, rangeM));
  }
  return points;
}

export function formatAhead(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m ahead`;
  return `${(meters / 1000).toFixed(1)} km ahead`;
}

const AYALA: LatLng = { lat: 14.557, lng: 121.0218 };
const east400 = offsetMeters(AYALA, 400, 0);
const east2000 = offsetMeters(AYALA, 2000, 0);
console.assert(isAhead(AYALA, 90, east400), "east hail should be ahead");
console.assert(!isAhead(AYALA, 270, east400), "west heading should miss east hail");
console.assert(!isAhead(AYALA, 90, east2000), "2 km should be beyond cone");
