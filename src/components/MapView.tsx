import { useEffect, useRef } from "react";
import L from "leaflet";
import type { LatLng } from "../lib/types";
import {
  CONE_HALF_ANGLE_DEG,
  MAX_AHEAD_M,
  conePolygon,
} from "../lib/geo";
import { MAP_CENTER, MAP_ZOOM } from "../data/places";

export type MapHail = {
  id: string;
  pickup: LatLng;
  sample?: boolean;
  active?: boolean;
};

export type MapCab = {
  id: string;
  pos: LatLng;
  headingDeg: number;
  self?: boolean;
  approaching?: boolean;
};

type Props = {
  self: LatLng;
  selfKind: "commuter" | "driver";
  headingDeg?: number;
  dest?: LatLng | null;
  pulsing?: boolean;
  showCone?: boolean;
  hails?: MapHail[];
  cabs?: MapCab[];
  onMapClick: (point: LatLng) => void;
};

function divIcon(html: string, className: string, size = 28) {
  return L.divIcon({
    className,
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export function MapView({
  self,
  selfKind,
  headingDeg = 90,
  dest,
  pulsing,
  showCone,
  hails = [],
  cabs = [],
  onMapClick,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clickRef = useRef(onMapClick);
  const layersRef = useRef<{
    self?: L.Marker;
    dest?: L.Marker;
    cone?: L.Polygon;
    hails: Map<string, L.Marker>;
    cabs: Map<string, L.Marker>;
  }>({ hails: new Map(), cabs: new Map() });

  clickRef.current = onMapClick;

  useEffect(() => {
    if (!wrapRef.current || mapRef.current) return;
    const map = L.map(wrapRef.current, {
      zoomControl: true,
      attributionControl: true,
    }).setView([MAP_CENTER.lat, MAP_CENTER.lng], MAP_ZOOM);

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      maxZoom: 19,
      subdomains: "abcd",
    }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      clickRef.current({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    mapRef.current = map;
    requestAnimationFrame(() => map.invalidateSize());
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const layers = layersRef.current;

    const selfHtml =
      selfKind === "driver"
        ? `<div class="cab-marker" style="transform:rotate(${headingDeg}deg)"><span>▲</span></div>`
        : `<div class="pin-dot ${pulsing ? "pulse" : ""}"></div>`;

    const selfIcon = divIcon(
      selfHtml,
      selfKind === "driver" ? "pin pin-cab" : "pin pin-you",
      selfKind === "driver" ? 32 : 28,
    );

    if (!layers.self) {
      layers.self = L.marker([self.lat, self.lng], {
        icon: selfIcon,
        zIndexOffset: 800,
      }).addTo(map);
    } else {
      layers.self.setLatLng([self.lat, self.lng]);
      layers.self.setIcon(selfIcon);
    }

    if (dest) {
      const destIcon = divIcon(
        `<div class="pin-flag">DEST</div>`,
        "pin pin-dest",
        36,
      );
      if (!layers.dest) {
        layers.dest = L.marker([dest.lat, dest.lng], {
          icon: destIcon,
          zIndexOffset: 700,
        }).addTo(map);
      } else {
        layers.dest.setLatLng([dest.lat, dest.lng]);
        layers.dest.setIcon(destIcon);
      }
    } else if (layers.dest) {
      layers.dest.remove();
      layers.dest = undefined;
    }

    if (showCone) {
      const ring = conePolygon(
        self,
        headingDeg,
        MAX_AHEAD_M,
        CONE_HALF_ANGLE_DEG,
      );
      const latlngs = ring.map((p) => [p.lat, p.lng] as [number, number]);
      if (!layers.cone) {
        layers.cone = L.polygon(latlngs, {
          color: "#f5c518",
          weight: 1,
          opacity: 0.7,
          fillColor: "#f5c518",
          fillOpacity: 0.18,
        }).addTo(map);
      } else {
        layers.cone.setLatLngs(latlngs);
      }
    } else if (layers.cone) {
      layers.cone.remove();
      layers.cone = undefined;
    }

    const hailIds = new Set(hails.map((h) => h.id));
    for (const [id, marker] of layers.hails) {
      if (!hailIds.has(id)) {
        marker.remove();
        layers.hails.delete(id);
      }
    }
    for (const hail of hails) {
      const html = `<div class="pin-dot hail ${hail.sample ? "sample" : ""} ${hail.active ? "active" : ""}"></div>`;
      const icon = divIcon(html, "pin pin-hail", 22);
      const existing = layers.hails.get(hail.id);
      if (!existing) {
        const m = L.marker([hail.pickup.lat, hail.pickup.lng], {
          icon,
          zIndexOffset: 500,
        }).addTo(map);
        layers.hails.set(hail.id, m);
      } else {
        existing.setLatLng([hail.pickup.lat, hail.pickup.lng]);
        existing.setIcon(icon);
      }
    }

    const cabIds = new Set(cabs.map((c) => c.id));
    for (const [id, marker] of layers.cabs) {
      if (!cabIds.has(id)) {
        marker.remove();
        layers.cabs.delete(id);
      }
    }
    for (const cab of cabs) {
      const html = `<div class="cab-marker ${cab.approaching ? "approaching" : ""}" style="transform:rotate(${cab.headingDeg}deg)"><span>▲</span></div>`;
      const icon = divIcon(html, "pin pin-cab other", 28);
      const existing = layers.cabs.get(cab.id);
      if (!existing) {
        const m = L.marker([cab.pos.lat, cab.pos.lng], {
          icon,
          zIndexOffset: 600,
        }).addTo(map);
        layers.cabs.set(cab.id, m);
      } else {
        existing.setLatLng([cab.pos.lat, cab.pos.lng]);
        existing.setIcon(icon);
      }
    }
  }, [self, selfKind, headingDeg, dest, pulsing, showCone, hails, cabs]);

  return <div ref={wrapRef} className="map" />;
}
