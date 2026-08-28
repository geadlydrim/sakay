import { grabEstimate, meteredEstimate, pesos } from "../lib/fare";

type Props = {
  distanceKm: number;
};

export function FareCard({ distanceKm }: Props) {
  const meter = meteredEstimate(distanceKm);
  const grab = grabEstimate(distanceKm);
  const save = Math.max(0, grab - meter);
  const km = distanceKm < 0.1 ? distanceKm.toFixed(2) : distanceKm.toFixed(1);

  return (
    <div className="fare-card">
      <div className="fare-row">
        <div>
          <span className="fare-label">Metered taxi</span>
          <strong className="fare-meter">{pesos(meter)}</strong>
        </div>
        <div>
          <span className="fare-label">Typical Grab-like</span>
          <strong className="fare-grab">{pesos(grab)}</strong>
        </div>
      </div>
      {save > 0 && (
        <p className="fare-save">
          About {pesos(save)} less on the meter · {km} km
        </p>
      )}
      <p className="fare-note">
        Estimate only. Real taxi uses the government meter.
      </p>
    </div>
  );
}
