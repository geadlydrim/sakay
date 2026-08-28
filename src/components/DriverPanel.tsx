import { useEffect, useMemo, useRef, useState } from "react";
import { PLACES, asLatLng } from "../data/places";
import { HailList } from "./HailList";
import { MapView } from "./MapView";
import { headingBetween, isAhead, moveAlongHeading } from "../lib/geo";
import {
  claimHail,
  isSeedHail,
  leaveDriver,
  upsertDriver,
  useSharedState,
} from "../lib/store";
import { clearIdentity, type Identity } from "../lib/identity";
import type { LatLng } from "../lib/types";

const DEFAULT_POS: LatLng = { lat: 14.5572, lng: 121.0165 };
const SNAPS = [
  { label: "N", deg: 0 },
  { label: "E", deg: 90 },
  { label: "S", deg: 180 },
  { label: "W", deg: 270 },
];

type Props = { identity: Identity };

export function DriverPanel({ identity }: Props) {
  const shared = useSharedState();
  const [pos, setPos] = useState<LatLng>(DEFAULT_POS);
  const [headingDeg, setHeadingDeg] = useState(90);
  const [cruising, setCruising] = useState(false);
  const posRef = useRef(pos);
  const headingRef = useRef(headingDeg);
  posRef.current = pos;
  headingRef.current = headingDeg;

  const me = shared.drivers[identity.id];
  const claimedHailId = me?.claimedHailId;

  const aheadHails = useMemo(() => {
    return Object.values(shared.hails).filter(
      (h) =>
        h.status !== "canceled" &&
        (h.status === "open" || h.claimedByDriverId === identity.id) &&
        isAhead(pos, headingDeg, h.pickup),
    );
  }, [shared.hails, pos, headingDeg, identity.id]);

  useEffect(() => {
    upsertDriver({
      id: identity.id,
      name: identity.name,
      pos,
      headingDeg,
      cruising,
      claimedHailId,
    });
  }, [identity.id, identity.name, pos, headingDeg, cruising, claimedHailId]);

  useEffect(() => {
    const leave = () => leaveDriver(identity.id);
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [identity.id]);

  useEffect(() => {
    if (!cruising) return;
    const id = window.setInterval(() => {
      const next = moveAlongHeading(posRef.current, headingRef.current, 1.74);
      posRef.current = next;
      setPos(next);
    }, 250);
    return () => window.clearInterval(id);
  }, [cruising]);

  return (
    <div className="shell">
      <MapView
        self={pos}
        selfKind="driver"
        headingDeg={headingDeg}
        showCone
        hails={aheadHails.map((h) => ({
          id: h.id,
          pickup: h.pickup,
          sample: isSeedHail(h.id),
          active: h.claimedByDriverId === identity.id,
        }))}
        onMapClick={(point) => {
          if (!cruising) setPos(point);
        }}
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
              leaveDriver(identity.id);
              clearIdentity();
              window.location.reload();
            }}
          >
            Switch role
          </button>
        </header>

        <p className="hint">
          Tap the map to place the cab. People only appear if they’re in the
          yellow cone — already ahead, no reroute.
        </p>

        <label className="heading-label">
          Heading {Math.round(headingDeg)}°
          <input
            type="range"
            min={0}
            max={359}
            value={Math.round(headingDeg)}
            onChange={(e) => setHeadingDeg(Number(e.target.value))}
          />
        </label>
        <div className="chips">
          {SNAPS.map((s) => (
            <button
              key={s.label}
              type="button"
              className={Math.round(headingDeg) === s.deg ? "chip on" : "chip"}
              onClick={() => setHeadingDeg(s.deg)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="hint tight">Point at</p>
        <div className="chips">
          {PLACES.map((p) => (
            <button
              key={p.id}
              type="button"
              className="chip"
              onClick={() => setHeadingDeg(headingBetween(pos, asLatLng(p)))}
            >
              {p.label}
            </button>
          ))}
        </div>

        <label className="cruise">
          <input
            type="checkbox"
            checked={cruising}
            onChange={(e) => setCruising(e.target.checked)}
          />
          Cruise (~25 km/h along heading)
        </label>

        <HailList
          hails={aheadHails}
          driverPos={pos}
          headingDeg={headingDeg}
          claimedHailId={claimedHailId}
          onSakay={(id) => claimHail(id, identity.id)}
        />
      </aside>
    </div>
  );
}
