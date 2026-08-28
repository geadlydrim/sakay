export function meteredEstimate(distanceKm: number): number {
  const extraKm = Math.max(0, distanceKm - 0.5);
  const waitMin = Math.max(2, distanceKm * 2.4);
  return Math.round(45 + extraKm * 13.5 + waitMin * 2);
}

export function grabEstimate(distanceKm: number): number {
  return Math.round((65 + 18 * distanceKm) / 5) * 5;
}

export function pesos(n: number): string {
  return `₱${n.toLocaleString("en-PH")}`;
}
