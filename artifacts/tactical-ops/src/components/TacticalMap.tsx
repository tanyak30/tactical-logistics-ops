import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface StrikeResult {
  headline: string;
  risk_score: number;
  redirect_route: string;
  redirect_coords: [number, number];
  operational_delay_days: number;
  cost_increase_usd: number;
  risk_mitigation_pct: number;
  strategic_rationale: string;
  origin_lat: number;
  origin_lon: number;
  destination_lat: number;
  destination_lon: number;
}

interface TacticalMapProps {
  strikeResult: StrikeResult | null;
  originCoords: [number, number];
  destCoords: [number, number];
  originLabel: string;
  destLabel: string;
}

const LONDON: [number, number] = [51.5074, -0.1278];

function pulseIcon(color: string) {
  return L.divIcon({
    className: "",
    html: `<div style="
      width:13px;height:13px;border-radius:50%;
      background:${color};
      box-shadow:0 0 8px ${color},0 0 20px ${color}80;
      border:2px solid ${color}cc;
    "></div>`,
    iconSize: [13, 13],
    iconAnchor: [6, 6],
  });
}

function strikeIcon() {
  return L.divIcon({
    className: "",
    html: `<div style="font-size:18px;filter:drop-shadow(0 0 8px #ff3b3b);margin:-9px 0 0 -9px;">&#9889;</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export default function TacticalMap({ strikeResult, originCoords, destCoords, originLabel, destLabel }: TacticalMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Init map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [30, 20],
      zoom: 2,
      zoomControl: false,
      attributionControl: false,
    });
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      subdomains: "abcd",
      maxZoom: 19,
    }).addTo(map);
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; };
  }, []);

  // Redraw whenever any prop changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!originCoords || !destCoords || originCoords.length < 2 || destCoords.length < 2) return;

    // Remove all non-tile layers
    map.eachLayer((l) => { if (!(l instanceof L.TileLayer)) map.removeLayer(l); });

    // Fit map to show origin + dest
    const bounds = L.latLngBounds([
      L.latLng(originCoords[0], originCoords[1]),
      L.latLng(destCoords[0], destCoords[1]),
      L.latLng(LONDON[0], LONDON[1]),
    ]);
    map.fitBounds(bounds, { padding: [40, 60] });

    // Interpolate a curved-ish path via midpoints
    const midLat = (originCoords[0] + destCoords[0]) / 2;
    const midLon = (originCoords[1] + destCoords[1]) / 2;
    const primaryRoute: [number, number][] = [
      originCoords,
      [midLat * 0.6 + LONDON[0] * 0.4, midLon * 0.6 + LONDON[1] * 0.4],
      LONDON,
      [(LONDON[0] + destCoords[0]) / 2, (LONDON[1] + destCoords[1]) / 2],
      destCoords,
    ];

    // Primary route (green)
    L.polyline(primaryRoute, { color: "#00ff88", weight: 3, opacity: 0.9 }).addTo(map);
    L.polyline(primaryRoute, { color: "#00ff88", weight: 10, opacity: 0.12 }).addTo(map);

    // Markers
    L.marker(originCoords, { icon: pulseIcon("#00ff88") })
      .bindTooltip(`ORIGIN: ${originLabel}`, { className: "tac-tooltip" })
      .addTo(map);

    L.marker(destCoords, { icon: pulseIcon("#00e5ff") })
      .bindTooltip(`DEST: ${destLabel}`, { className: "tac-tooltip" })
      .addTo(map);

    const londonColor = strikeResult ? "#ff3b3b" : "#ffb300";
    L.marker(LONDON, { icon: pulseIcon(londonColor) })
      .bindTooltip(strikeResult ? "PORT STRIKE ACTIVE" : "LONDON NODE", { className: "tac-tooltip" })
      .addTo(map);

    if (strikeResult) {
      const rc = strikeResult.redirect_coords;

      // Redirect route (red dashed)
      const redirectRoute: [number, number][] = [
        originCoords,
        [(originCoords[0] + rc[0]) / 2 + 3, (originCoords[1] + rc[1]) / 2],
        rc,
        [(rc[0] + destCoords[0]) / 2, (rc[1] + destCoords[1]) / 2 - 5],
        destCoords,
      ];

      L.polyline(redirectRoute, { color: "#ff3b3b", weight: 2.5, opacity: 0.85, dashArray: "8 5" }).addTo(map);
      L.polyline(redirectRoute, { color: "#ff3b3b", weight: 9, opacity: 0.12 }).addTo(map);

      L.marker(rc, { icon: pulseIcon("#ff3b3b") })
        .bindTooltip("REDIRECT HUB", { className: "tac-tooltip" })
        .addTo(map);

      L.marker(LONDON, { icon: strikeIcon() })
        .bindTooltip("PORT STRIKE ACTIVE", { className: "tac-tooltip" })
        .addTo(map);
    }
  }, [strikeResult, originCoords, destCoords, originLabel, destLabel]);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: "100%",
        border: "1px solid #1a4035",
        borderRadius: "4px",
        overflow: "hidden",
        boxShadow: "0 0 30px rgba(0,255,136,0.06)",
      }}
    />
  );
}
