export type Role = "commuter" | "driver";

export type LatLng = { lat: number; lng: number };

export type Hail = {
  id: string;
  commuterId: string;
  commuterName: string;
  pickup: LatLng;
  dest: LatLng;
  destLabel: string;
  createdAt: number;
  status: "open" | "claimed" | "canceled";
  claimedByDriverId?: string;
};

export type DriverState = {
  id: string;
  name: string;
  pos: LatLng;
  headingDeg: number;
  cruising: boolean;
  claimedHailId?: string;
};

export type WireEvent =
  | { type: "hail:upsert"; hail: Hail }
  | { type: "hail:cancel"; id: string }
  | { type: "driver:upsert"; driver: DriverState }
  | { type: "driver:leave"; id: string }
  | { type: "claim"; hailId: string; driverId: string };

export type SharedState = {
  hails: Record<string, Hail>;
  drivers: Record<string, DriverState>;
};
