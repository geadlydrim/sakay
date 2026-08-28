import type { Hail } from "../lib/types";
import {
  destinationAlongHeading,
  formatAhead,
  metersBetween,
} from "../lib/geo";
import { isSeedHail } from "../lib/store";
import type { LatLng } from "../lib/types";

type Props = {
  hails: Hail[];
  driverPos: LatLng;
  headingDeg: number;
  claimedHailId?: string;
  onSakay: (hailId: string) => void;
};

export function HailList({
  hails,
  driverPos,
  headingDeg,
  claimedHailId,
  onSakay,
}: Props) {
  if (hails.length === 0) {
    return (
      <p className="empty">
        No one ahead on this heading. Try rotating.
      </p>
    );
  }

  return (
    <ul className="hail-list">
      {hails.map((hail) => {
        const ahead = metersBetween(driverPos, hail.pickup);
        const along = destinationAlongHeading(driverPos, headingDeg, hail.dest);
        const sample = isSeedHail(hail.id);
        const claimed = hail.status === "claimed";
        const mine = claimedHailId === hail.id;
        return (
          <li key={hail.id} className={`hail-card ${along ? "along" : "away"}`}>
            <div className="hail-top">
              <strong>{hail.commuterName}</strong>
              <span>{formatAhead(ahead)}</span>
            </div>
            <p className="hail-dest">Going to {hail.destLabel}</p>
            {along ? (
              <p className="badge along">Along your way</p>
            ) : (
              <p className="badge away">
                Going the other way — skip unless they’re right in front
              </p>
            )}
            {sample && <p className="badge sample">SAMPLE roadside hail</p>}
            <button
              type="button"
              className="btn primary"
              disabled={sample || (claimed && !mine)}
              onClick={() => onSakay(hail.id)}
            >
              {mine ? "Sakay · they’re waiting" : "Sakay"}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
