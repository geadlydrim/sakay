import { useEffect, useState } from "react";
import type { DriverState, Hail, SharedState, WireEvent } from "./types";
import { asLatLng, PLACE_BY_ID } from "../data/places";
import { offsetMeters } from "./geo";

const CHANNEL = "tabi-v1";
const STORAGE = "tabi-v1-state";

function seedHails(): Record<string, Hail> {
  const ayala = asLatLng(PLACE_BY_ID.ayala);
  const guadalupe = asLatLng(PLACE_BY_ID.guadalupe);
  const magallanes = asLatLng(PLACE_BY_ID.magallanes);
  const ortigas = asLatLng(PLACE_BY_ID.ortigas);
  const bgc = asLatLng(PLACE_BY_ID.bgc);
  const now = Date.now();
  const seeds: Hail[] = [
    {
      id: "seed-ayala",
      commuterId: "seed",
      commuterName: "SAMPLE",
      pickup: offsetMeters(ayala, 70, 90),
      dest: bgc,
      destLabel: "BGC High Street",
      createdAt: now,
      status: "open",
    },
    {
      id: "seed-guadalupe",
      commuterId: "seed",
      commuterName: "SAMPLE",
      pickup: guadalupe,
      dest: ortigas,
      destLabel: "Ortigas",
      createdAt: now,
      status: "open",
    },
    {
      id: "seed-magallanes",
      commuterId: "seed",
      commuterName: "SAMPLE",
      pickup: magallanes,
      dest: ayala,
      destLabel: "Ayala Triangle",
      createdAt: now,
      status: "open",
    },
  ];
  return Object.fromEntries(seeds.map((h) => [h.id, h]));
}

export function isSeedHail(id: string): boolean {
  return id.startsWith("seed-");
}

function emptyState(): SharedState {
  return { hails: seedHails(), drivers: {} };
}

function mergeSeeds(state: SharedState): SharedState {
  return { ...state, hails: { ...seedHails(), ...state.hails } };
}

function loadState(): SharedState {
  try {
    const raw = localStorage.getItem(STORAGE);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as SharedState;
    if (!parsed.hails || !parsed.drivers) return emptyState();
    const hails = { ...parsed.hails };
    for (const id of Object.keys(hails)) {
      if (hails[id].status === "canceled") delete hails[id];
    }
    return mergeSeeds({ hails, drivers: parsed.drivers });
  } catch {
    return emptyState();
  }
}

let state: SharedState = loadState();
const listeners = new Set<() => void>();
let channel: BroadcastChannel | null = null;

function emit() {
  for (const fn of listeners) fn();
}

function persist() {
  localStorage.setItem(STORAGE, JSON.stringify(state));
}

function apply(event: WireEvent, persistAfter = true) {
  const next: SharedState = {
    hails: { ...state.hails },
    drivers: { ...state.drivers },
  };

  switch (event.type) {
    case "hail:upsert":
      next.hails[event.hail.id] = event.hail;
      break;
    case "hail:cancel":
      if (isSeedHail(event.id)) break;
      delete next.hails[event.id];
      for (const id of Object.keys(next.drivers)) {
        if (next.drivers[id].claimedHailId === event.id) {
          next.drivers[id] = { ...next.drivers[id], claimedHailId: undefined };
        }
      }
      break;
    case "driver:upsert":
      next.drivers[event.driver.id] = event.driver;
      break;
    case "driver:leave":
      delete next.drivers[event.id];
      break;
    case "claim": {
      if (isSeedHail(event.hailId)) break;
      const hail = next.hails[event.hailId];
      if (!hail || hail.status !== "open") break;
      next.hails[event.hailId] = {
        ...hail,
        status: "claimed",
        claimedByDriverId: event.driverId,
      };
      const driver = next.drivers[event.driverId];
      if (driver) {
        next.drivers[event.driverId] = {
          ...driver,
          claimedHailId: event.hailId,
        };
      }
      break;
    }
  }

  state = mergeSeeds(next);
  if (persistAfter) persist();
  emit();
}

function broadcast(event: WireEvent) {
  channel?.postMessage(event);
}

function ensureChannel() {
  if (channel || typeof BroadcastChannel === "undefined") return;
  channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = (msg: MessageEvent<WireEvent>) => {
    apply(msg.data, true);
  };
}

ensureChannel();

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE || !e.newValue) return;
    try {
      state = mergeSeeds(JSON.parse(e.newValue) as SharedState);
      emit();
    } catch {
      /* ignore */
    }
  });
}

export function getState(): SharedState {
  return state;
}

export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function upsertHail(hail: Hail) {
  apply({ type: "hail:upsert", hail });
  broadcast({ type: "hail:upsert", hail });
}

export function cancelHail(id: string) {
  apply({ type: "hail:cancel", id });
  broadcast({ type: "hail:cancel", id });
}

export function upsertDriver(driver: DriverState) {
  apply({ type: "driver:upsert", driver });
  broadcast({ type: "driver:upsert", driver });
}

export function leaveDriver(id: string) {
  apply({ type: "driver:leave", id });
  broadcast({ type: "driver:leave", id });
}

export function claimHail(hailId: string, driverId: string) {
  apply({ type: "claim", hailId, driverId });
  broadcast({ type: "claim", hailId, driverId });
}

export function useSharedState(): SharedState {
  const [snap, setSnap] = useState(getState);
  useEffect(() => subscribe(() => setSnap({ ...getState() })), []);
  return snap;
}
