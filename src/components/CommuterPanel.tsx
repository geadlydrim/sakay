import { useEffect, useMemo, useState } from "react";
import { PLACES, PLACE_BY_ID, asLatLng, nearestPlaceLabel } from "../data/places";
import { FareCard } from "./FareCard";
import { MapView } from "./MapView";
import { metersBetween, isAhead } from "../lib/geo";
import {
  cancelHail,
  upsertHail,
  useSharedState,
} from "../lib/store";
import { clearIdentity, type Identity } from "../lib/identity";
import type { LatLng } from "../lib/types";

type Mode = "pickup" | "dest";

const AYALA = asLatLng(PLACE_BY_ID.ayala);
const BGC = asLatLng(PLACE_BY_ID.bgc);

type Props = { identity: Identity };

export function CommuterPanel({ identity }: Props) {
  const shared = useSharedState();
  const [pickup, setPickup] = useState<LatLng>(AYALA);
  const [dest, setDest] = useState<LatLng>(BGC);
  const [mode, setMode] = useState<Mode>("pickup");
  const hailId = `hail-${identity.id}`;
  const myHail = shared.hails[hailId];
  const hailing = myHail?.status === "open";
  const claimed = myHail?.status === "claimed";

  const destLabel = nearestPlaceLabel(dest);
  const distanceKm = metersBetween(pickup, dest) / 1000;

  const approaching = useMemo(() => {
    if (!claimed || !myHail?.claimedByDriverId) return null;
    return shared.drivers[myHail.claimedByDriverId] ?? null;
  }, [claimed, myHail, shared.drivers]);

  const taxisThisWay = useMemo(() => {
    return Object.values(shared.drivers).filter((d) =>
      isAhead(d.pos, d.headingDeg, pickup),
    );
  }, [shared.drivers, pickup]);

  useEffect(() => {
    const onLeave = () => cancelHail(hailId);
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [hailId]);

  function placeOnMap(point: LatLng) {
    if (hailing || claimed) return;
    if (mode === "pickup") setPickup(point);
    else setDest(point);
  }

  function pickChip(point: LatLng) {
    placeOnMap(point);
  }

  function unos() {
    upsertHail({
      id: hailId,
      commuterId: identity.id,
      commuterName: identity.name,
      pickup,
      dest,
      destLabel,
      createdAt: Date.now(),
      status: "open",
    });
  }

  function cancel() {
    cancelHail(hailId);
  }

  return (
    <div className="shell">
      <MapView
        self={pickup}
        selfKind="commuter"
        dest={dest}
        pulsing={hailing}
        hails={myHail ? [{ id: myHail.id, pickup: myHail.pickup, active: true }] : []}
        cabs={
          approaching
            ? [
                {
                  id: approaching.id,
                  pos: approaching.pos,
                  headingDeg: approaching.headingDeg,
                  approaching: true,
                },
              ]
            : taxisThisWay.map((d) => ({
                id: d.id,
                pos: d.pos,
                headingDeg: d.headingDeg,
              }))
        }
        onMapClick={placeOnMap}
      />
      <aside className="sheet">
        <header className="sheet-head">
          <div>
            <p className="brand-mini">Tabi</p>
            <h2>{identity.name}</h2>
          </div>
          <button
            type="button"
            className="linkish"
            onClick={() => {
              cancelHail(hailId);
              clearIdentity();
              window.location.reload();
            }}
          >
            Switch role
          </button>
        </header>

        {claimed && approaching ? (
          <p className="banner go" role="status">
            White taxi approaching · still metered
            <span>
              {approaching.name} ·{" "}
              {Math.round(metersBetween(approaching.pos, pickup))} m
            </span>
          </p>
        ) : hailing ? (
          <p className="banner wait" role="status">
            Signal is up. Cruising taxis headed this way can see you.
          </p>
        ) : null}

        <div className="modes">
          <button
            type="button"
            className={mode === "pickup" ? "chip on" : "chip"}
            disabled={hailing || claimed}
            onClick={() => setMode("pickup")}
          >
            Set pickup
          </button>
          <button
            type="button"
            className={mode === "dest" ? "chip on" : "chip"}
            disabled={hailing || claimed}
            onClick={() => setMode("dest")}
          >
            Set destination
          </button>
        </div>

        <div className="chips">
          {PLACES.map((p) => (
            <button
              key={p.id}
              type="button"
              className="chip"
              disabled={hailing || claimed}
              onClick={() => pickChip(asLatLng(p))}
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="hint">
          {mode === "pickup"
            ? "Tap the map or a place to set where you’re standing."
            : "Tap the map or a place to set where you’re going."}
        </p>

        <FareCard distanceKm={distanceKm} />

        {hailing || claimed ? (
          <button type="button" className="btn ghost" onClick={cancel}>
            Cancel signal
          </button>
        ) : (
          <button type="button" className="btn primary" onClick={unos}>
            Unos taxi
          </button>
        )}

        {hailing && !claimed && (
          <div className="seen-by">
            {taxisThisWay.length === 0 ? (
              <p className="empty">
                No taxi has seen you yet — they’re cruising, not being dispatched.
              </p>
            ) : (
              <p className="hint">
                {taxisThisWay.length} taxi
                {taxisThisWay.length === 1 ? "" : "s"} headed this way
              </p>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
