import type { LatLng } from "../lib/types";

export type Place = {
  id: string;
  label: string;
  lat: number;
  lng: number;
};

export const MAP_CENTER: LatLng = { lat: 14.5547, lng: 121.0244 };
export const MAP_ZOOM = 15;

export const PLACES: Place[] = [
  { id: "ayala", label: "Ayala Triangle", lat: 14.557, lng: 121.0218 },
  { id: "guadalupe", label: "Guadalupe", lat: 14.5665, lng: 121.0454 },
  { id: "bgc", label: "BGC High Street", lat: 14.5515, lng: 121.051 },
  { id: "magallanes", label: "Magallanes", lat: 14.5418, lng: 121.019 },
  { id: "ortigas", label: "Ortigas", lat: 14.5869, lng: 121.0583 },
  { id: "moa", label: "MOA", lat: 14.5352, lng: 120.9822 },
];

export const PLACE_BY_ID = Object.fromEntries(PLACES.map((p) => [p.id, p]));

export function nearestPlaceLabel(point: LatLng): string {
  let best = PLACES[0];
  let bestD = Infinity;
  for (const p of PLACES) {
    const dLat = p.lat - point.lat;
    const dLng = p.lng - point.lng;
    const d = dLat * dLat + dLng * dLng;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best.label;
}

export function asLatLng(place: Place): LatLng {
  return { lat: place.lat, lng: place.lng };
}
