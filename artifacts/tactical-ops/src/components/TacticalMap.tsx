import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const NOIDA: [number, number] = [28.5355, 77.391];
const CHICAGO: [number, number] = [41.8781, -87.6298];
const LONDON: [number, number] = [51.5074, -0.1278];

interface StrikeResult {
  headline: string;
  risk_score: number;
  redirect_route: string;
  redirect_coords: [number, number];
}

interface TacticalMapProps {
  strikeResult: StrikeResult | null;
}

function createPulseIcon(color: string) {
  return L.divIcon({
    className: "",
    html: `<div style="
      width: 14px; height: 14px;
      border-radius: 50%;
      background: ${color};
      box-shadow: 0 0 8px ${color}, 0 0 20px ${color}80;
      border: 2px solid ${color}cc;
    "></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

function createStrikeIcon() {
  return L.divIcon({
    className: "",
    html: `<div style="
      font-size: 20px;
      filter: drop-shadow(0 0 8px #ff3b3b);
      margin-top: -10px;
      margin-left: -10px;
      animation: shimmer 1s ease-in-out infinite;
    ">&#9889;</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

export default function TacticalMap({ strikeResult }: TacticalMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [30, 20],
      zoom: 2,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      { subdomains: "abcd", maxZoom: 19 }
    ).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.eachLayer((layer) => {
      if (!(layer instanceof L.TileLayer)) {
        map.removeLayer(layer);
      }
    });

    const primaryRoute: [number, number][] = [
      NOIDA,
      [35, 60],
      [45, 30],
      [50, 0],
      [45, -40],
      CHICAGO,
    ];

    L.polyline(primaryRoute, {
      color: "#00ff88",
      weight: 3,
      opacity: 0.9,
    }).addTo(map);

    L.polyline(primaryRoute, {
      color: "#00ff88",
      weight: 10,
      opacity: 0.12,
    }).addTo(map);

    L.marker(NOIDA, { icon: createPulseIcon("#00ff88") })
      .bindTooltip("ORIGIN: Noida, India", { className: "tac-tooltip" })
      .addTo(map);

    L.marker(CHICAGO, { icon: createPulseIcon("#00e5ff") })
      .bindTooltip("DEST: Chicago, USA", { className: "tac-tooltip" })
      .addTo(map);

    const londonColor = strikeResult ? "#ff3b3b" : "#ffb300";
    L.marker(LONDON, { icon: createPulseIcon(londonColor) })
      .bindTooltip(strikeResult ? "PORT STRIKE ACTIVE" : "LONDON NODE", {
        className: "tac-tooltip",
      })
      .addTo(map);

    if (strikeResult) {
      const rc = strikeResult.redirect_coords;
      const redirectRoute: [number, number][] = [
        NOIDA,
        [28, 55],
        [35, 40],
        [40, 20],
        rc,
        [50, -10],
        [50, -30],
        CHICAGO,
      ];

      L.polyline(redirectRoute, {
        color: "#ff3b3b",
        weight: 2.5,
        opacity: 0.85,
        dashArray: "8 5",
      }).addTo(map);

      L.polyline(redirectRoute, {
        color: "#ff3b3b",
        weight: 9,
        opacity: 0.12,
      }).addTo(map);

      L.marker(rc, { icon: createPulseIcon("#ff3b3b") })
        .bindTooltip("REDIRECT HUB", { className: "tac-tooltip" })
        .addTo(map);

      L.marker(LONDON, { icon: createStrikeIcon() })
        .bindTooltip("PORT STRIKE ACTIVE", { className: "tac-tooltip" })
        .addTo(map);
    }
  }, [strikeResult]);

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
