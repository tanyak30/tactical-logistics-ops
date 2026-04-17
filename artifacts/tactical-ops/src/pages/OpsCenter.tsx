import { useState, useCallback, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import TacticalMap from "@/components/TacticalMap";

interface GeoResult {
  city: string;
  found: boolean;
  lat?: number;
  lon?: number;
  error?: string;
}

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
  direct_route_km: number;
  redirect_route_km: number;
}

const DEFAULT_ORIGIN_CITY = "Noida";
const DEFAULT_DEST_CITY = "Chicago";
const DEFAULT_ORIGIN_COORDS: [number, number] = [28.5355, 77.391];
const DEFAULT_DEST_COORDS: [number, number] = [41.8781, -87.6298];

async function geocodeCity(city: string): Promise<GeoResult> {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const res = await fetch(`${base}/api/logistics/geocode`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ city }),
  });
  return res.json();
}

async function simulateStrike(payload: {
  origin_city: string;
  origin_lat: number;
  origin_lon: number;
  destination_city: string;
  destination_lat: number;
  destination_lon: number;
}): Promise<StrikeResult> {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const res = await fetch(`${base}/api/logistics/simulate-strike`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Strike simulation failed");
  return res.json();
}

// ── Styles ───────────────────────────────────────────────────────────────────
const mono: React.CSSProperties = { fontFamily: "'Share Tech Mono', monospace" };
const orbitron: React.CSSProperties = { fontFamily: "'Orbitron', monospace" };
const rajdhani: React.CSSProperties = { fontFamily: "'Rajdhani', sans-serif" };

function SidebarLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ ...mono, fontSize: "0.56rem", letterSpacing: "0.22em", color: "var(--text-dim)", textTransform: "uppercase", marginBottom: "4px" }}>
      {children}
    </div>
  );
}

function MetricBox({ value, label, color = "var(--neon-green)" }: { value: string; label: string; color?: string }) {
  return (
    <div style={{ flex: 1, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "3px", padding: "8px 10px", textAlign: "center" }}>
      <div style={{ ...orbitron, fontSize: "0.9rem", fontWeight: 700, color, textShadow: `0 0 8px ${color}` }}>{value}</div>
      <div style={{ ...mono, fontSize: "0.46rem", letterSpacing: "0.18em", color: "var(--text-dim)", marginTop: "2px" }}>{label}</div>
    </div>
  );
}

function InlineStat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "baseline", gap: "5px" }}>
      <span style={{ ...mono, fontSize: "0.5rem", letterSpacing: "0.15em", color: "var(--text-dim)" }}>{label}</span>
      <span style={{ ...orbitron, fontSize: "0.82rem", fontWeight: 900, color, textShadow: `0 0 8px ${color}` }}>{value}</span>
    </span>
  );
}

// City input with geocode-on-blur behaviour
function CityInput({
  label,
  value,
  onChange,
  onGeocoded,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onGeocoded: (result: GeoResult) => void;
  error?: string;
}) {
  const [loading, setLoading] = useState(false);

  const handleBlur = useCallback(async () => {
    if (!value.trim()) return;
    setLoading(true);
    const result = await geocodeCity(value.trim());
    setLoading(false);
    onGeocoded(result);
  }, [value, onGeocoded]);

  return (
    <div style={{ marginBottom: "8px" }}>
      <div style={{ ...mono, fontSize: "0.5rem", letterSpacing: "0.18em", color: "var(--text-dim)", marginBottom: "3px" }}>{label}</div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
        style={{
          width: "100%",
          background: "var(--bg-base)",
          border: `1px solid ${error ? "var(--neon-red)" : "var(--border)"}`,
          borderRadius: "2px",
          color: "var(--text-bright)",
          ...mono,
          fontSize: "0.68rem",
          letterSpacing: "0.05em",
          padding: "5px 8px",
          outline: "none",
          boxShadow: loading ? "0 0 8px rgba(0,229,255,0.3)" : "none",
          transition: "border-color 0.2s, box-shadow 0.2s",
        }}
        placeholder={`e.g. ${label === "ORIGIN CITY" ? "Noida" : "Chicago"}`}
      />
      {error && (
        <div style={{ ...mono, fontSize: "0.48rem", color: "var(--neon-red)", letterSpacing: "0.1em", marginTop: "3px" }}>
          &#x26A0; {error}
        </div>
      )}
      {loading && (
        <div style={{ ...mono, fontSize: "0.48rem", color: "var(--neon-cyan)", letterSpacing: "0.1em", marginTop: "3px", animation: "shimmer 1s ease-in-out infinite" }}>
          &#x2B83; GEOCODING...
        </div>
      )}
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────
export default function OpsCenter() {
  const [strikeResult, setStrikeResult] = useState<StrikeResult | null>(null);

  const [originCity, setOriginCity] = useState(DEFAULT_ORIGIN_CITY);
  const [destCity, setDestCity] = useState(DEFAULT_DEST_CITY);
  const [originCoords, setOriginCoords] = useState<[number, number]>(DEFAULT_ORIGIN_COORDS);
  const [destCoords, setDestCoords] = useState<[number, number]>(DEFAULT_DEST_COORDS);
  const [originError, setOriginError] = useState<string | undefined>();
  const [destError, setDestError] = useState<string | undefined>();

  // Track resolved coords for the API call
  const resolvedOrigin = useRef({ city: DEFAULT_ORIGIN_CITY, lat: DEFAULT_ORIGIN_COORDS[0], lon: DEFAULT_ORIGIN_COORDS[1] });
  const resolvedDest = useRef({ city: DEFAULT_DEST_CITY, lat: DEFAULT_DEST_COORDS[0], lon: DEFAULT_DEST_COORDS[1] });

  const handleOriginGeocoded = useCallback((result: GeoResult) => {
    if (result.found && result.lat !== undefined && result.lon !== undefined) {
      setOriginCoords([result.lat, result.lon]);
      setOriginError(undefined);
      resolvedOrigin.current = { city: result.city, lat: result.lat, lon: result.lon };
      setStrikeResult(null); // reset strike when route changes
    } else {
      setOriginError(result.error ?? "Not found");
    }
  }, []);

  const handleDestGeocoded = useCallback((result: GeoResult) => {
    if (result.found && result.lat !== undefined && result.lon !== undefined) {
      setDestCoords([result.lat, result.lon]);
      setDestError(undefined);
      resolvedDest.current = { city: result.city, lat: result.lat, lon: result.lon };
      setStrikeResult(null); // reset strike when route changes
    } else {
      setDestError(result.error ?? "Not found");
    }
  }, []);

  const mutation = useMutation({
    mutationFn: () => simulateStrike({
      origin_city: resolvedOrigin.current.city,
      origin_lat: resolvedOrigin.current.lat,
      origin_lon: resolvedOrigin.current.lon,
      destination_city: resolvedDest.current.city,
      destination_lat: resolvedDest.current.lat,
      destination_lon: resolvedDest.current.lon,
    }),
    onSuccess: (data) => setStrikeResult(data),
  });

  const riskVal = strikeResult?.risk_score ?? null;
  const riskColor = riskVal !== null && riskVal >= 7 ? "#ff3b3b" : riskVal !== null && riskVal >= 4 ? "#ffb300" : "var(--neon-green)";
  const barPct = riskVal !== null ? (riskVal / 10) * 100 : 0;

  return (
    <div style={{ display: "flex", height: "100vh", width: "100vw", background: "var(--bg-base)", overflow: "hidden" }}>

      {/* ── Sidebar ── */}
      <aside style={{ width: "214px", minWidth: "214px", background: "var(--bg-panel)", borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", padding: "14px 12px", overflowY: "auto" }}>

        <div style={{ paddingBottom: "10px" }}>
          <div style={{ ...orbitron, fontSize: "0.68rem", color: "var(--neon-green)", textShadow: "0 0 8px var(--neon-green)", letterSpacing: "0.15em" }}>&#x2B21; OPS COMMAND</div>
          <div style={{ ...mono, fontSize: "0.5rem", color: "var(--text-dim)", letterSpacing: "0.2em", marginTop: "4px" }}>LOGISTICS INTELLIGENCE UNIT</div>
        </div>

        <hr style={{ borderColor: "var(--border)", margin: "0 0 10px" }} />

        {/* ── Route Config ── */}
        <SidebarLabel>Route Configuration</SidebarLabel>
        <CityInput
          label="ORIGIN CITY"
          value={originCity}
          onChange={setOriginCity}
          onGeocoded={handleOriginGeocoded}
          error={originError}
        />
        <CityInput
          label="DESTINATION CITY"
          value={destCity}
          onChange={setDestCity}
          onGeocoded={handleDestGeocoded}
          error={destError}
        />

        <hr style={{ borderColor: "var(--border)", margin: "4px 0 10px" }} />

        {/* ── System Status ── */}
        <SidebarLabel>System Status</SidebarLabel>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
          <div style={{ width: "9px", height: "9px", borderRadius: "50%", background: "var(--neon-green)", boxShadow: "0 0 6px var(--neon-green), 0 0 14px var(--neon-green)", animation: "pulse-green 2s ease-in-out infinite", flexShrink: 0 }} />
          <div style={{ ...orbitron, fontSize: "0.7rem", color: "var(--neon-green)", textShadow: "0 0 8px var(--neon-green)", letterSpacing: "0.1em" }}>ONLINE</div>
        </div>

        <hr style={{ borderColor: "var(--border)", margin: "0 0 10px" }} />

        {/* ── Active Route ── */}
        <SidebarLabel>Active Route</SidebarLabel>
        <div style={{ ...mono, fontSize: "0.54rem", color: "var(--text-dim)", letterSpacing: "0.1em", lineHeight: 1.9, marginBottom: "10px" }}>
          ORIGIN &nbsp;&nbsp;: {resolvedOrigin.current.city.toUpperCase()}<br />
          DEST &nbsp;&nbsp;&nbsp;&nbsp;: {resolvedDest.current.city.toUpperCase()}<br />
          STATUS &nbsp;&nbsp;: LIVE TRACKING<br />
          PROTOCOL: SEA + AIR
        </div>

        <hr style={{ borderColor: "var(--border)", margin: "0 0 10px" }} />

        {/* ── Threat Simulation ── */}
        <SidebarLabel>Threat Simulation</SidebarLabel>
        <div style={{ ...mono, fontSize: "0.54rem", color: "var(--text-dim)", letterSpacing: "0.1em", marginBottom: "8px" }}>LONDON NODE — STRIKE PROTOCOL</div>

        <button
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || !!originError || !!destError}
          style={{ background: "transparent", border: "1px solid var(--neon-red)", color: "var(--neon-red)", ...orbitron, fontSize: "0.56rem", letterSpacing: "0.12em", padding: "9px 10px", width: "100%", cursor: mutation.isPending ? "wait" : "pointer", textShadow: "0 0 8px var(--neon-red)", boxShadow: "0 0 10px rgba(255,59,59,0.25), inset 0 0 10px rgba(255,59,59,0.05)", borderRadius: "2px", transition: "all 0.2s", opacity: mutation.isPending || !!originError || !!destError ? 0.5 : 1 }}
        >
          {mutation.isPending ? "SIMULATING..." : "\u26A1  SIMULATE PORT STRIKE"}
        </button>

        {mutation.isError && (
          <div style={{ ...mono, fontSize: "0.48rem", color: "var(--neon-red)", marginTop: "6px" }}>&#x26A0; Simulation failed. Retry.</div>
        )}

        {strikeResult && (
          <>
            <hr style={{ borderColor: "var(--border)", margin: "10px 0" }} />
            <SidebarLabel>Threat Log</SidebarLabel>
            <div style={{ ...mono, fontSize: "0.54rem", color: "var(--text-dim)", letterSpacing: "0.1em", lineHeight: 1.9 }}>
              INCIDENT : PORT STRIKE<br />LOCATION : LONDON, UK<br />SEVERITY : CRITICAL
            </div>
          </>
        )}

        <div style={{ flex: 1 }} />
        <hr style={{ borderColor: "var(--border)", margin: "10px 0 0" }} />
        <div style={{ ...mono, fontSize: "0.5rem", color: "var(--text-dim)", letterSpacing: "0.1em", lineHeight: 1.9, marginTop: "8px" }}>
          SYS &nbsp;&nbsp;: TAC-DASH v2.4.1<br />NODE &nbsp;: IN-001 / US-047<br />UPTIME: 99.97%
        </div>
      </aside>

      {/* ── Main ── */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", padding: "14px 18px 10px", gap: "8px", overflow: "hidden", minWidth: 0 }}>

        {/* Header */}
        <div style={{ paddingBottom: "10px", borderBottom: "1px solid var(--border)", flexShrink: 0 }}>
          <div style={{ ...orbitron, fontWeight: 900, fontSize: "1.35rem", letterSpacing: "0.15em", color: "var(--neon-green)", textShadow: "0 0 12px var(--neon-green), 0 0 30px rgba(0,255,136,0.3)", lineHeight: 1 }}>
            &#9654; TACTICAL LOGISTICS OPS CENTER
          </div>
          <div style={{ ...mono, fontSize: "0.6rem", color: "var(--text-dim)", letterSpacing: "0.25em", textTransform: "uppercase", marginTop: "4px" }}>
            GLOBAL SUPPLY CHAIN INTELLIGENCE PLATFORM &nbsp;|&nbsp;{" "}
            <span className="blink" style={{ color: "var(--neon-green)" }}>&#x25CF;</span> LIVE
          </div>
        </div>

        {/* Top metrics row */}
        <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
          <MetricBox value="2" label="ACTIVE ROUTES" />
          <MetricBox value={strikeResult ? `${strikeResult.direct_route_km.toLocaleString()} KM` : "—"} label="DIRECT DISTANCE" color="var(--neon-cyan)" />
          <MetricBox value={riskVal !== null ? `${riskVal}/10` : "—"} label="THREAT INDEX" color={riskColor} />
          <MetricBox value={riskVal !== null && riskVal >= 7 ? "CRITICAL" : "NOMINAL"} label="LONDON STATUS" color={riskVal !== null && riskVal >= 7 ? "#ff3b3b" : "#ffb300"} />
        </div>

        {/* ── Strike Results Panel ── */}
        {strikeResult && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", flexShrink: 0, animation: "slide-in 0.3s ease" }}>

            {/* LEFT — Alert + Executive Summary */}
            <div style={{ background: "var(--bg-card)", border: "1px solid var(--neon-amber)", borderLeft: "3px solid var(--neon-amber)", padding: "10px 12px", borderRadius: "3px", boxShadow: "0 0 20px rgba(255,179,0,0.08)", display: "flex", flexDirection: "column", gap: "8px" }}>
              <div>
                <div style={{ display: "inline-block", ...mono, fontSize: "0.52rem", letterSpacing: "0.18em", color: "var(--neon-red)", border: "1px solid var(--neon-red)", padding: "1px 7px", borderRadius: "2px", textShadow: "0 0 6px var(--neon-red)", marginBottom: "6px" }}>
                  &#x26A0; BREAKING — LONDON NODE
                </div>
                <div style={{ ...orbitron, fontSize: "0.74rem", color: "var(--neon-amber)", textShadow: "0 0 8px rgba(255,179,0,0.6)", letterSpacing: "0.04em", lineHeight: 1.45 }}>
                  {strikeResult.headline}
                </div>
              </div>
              {/* Executive Summary inline row */}
              <div style={{ borderTop: "1px solid var(--border)", paddingTop: "7px" }}>
                <div style={{ ...mono, fontSize: "0.48rem", letterSpacing: "0.2em", color: "var(--text-dim)", marginBottom: "5px" }}>EXECUTIVE SUMMARY — CALCULATED IMPACT</div>
                <div style={{ display: "flex", gap: "18px", flexWrap: "wrap", alignItems: "baseline" }}>
                  <InlineStat label="DELAY" value={`+${strikeResult.operational_delay_days < 0.1 ? strikeResult.operational_delay_days.toFixed(2) : strikeResult.operational_delay_days.toFixed(1)}d`} color="#ff3b3b" />
                  <InlineStat label="COST" value={`+$${strikeResult.cost_increase_usd < 1 ? strikeResult.cost_increase_usd.toFixed(2) : Math.round(strikeResult.cost_increase_usd).toLocaleString()}`} color="#ffb300" />
                  <InlineStat label="RISK AVOIDED" value={`${strikeResult.risk_mitigation_pct}%`} color="var(--neon-green)" />
                </div>
                <div style={{ ...mono, fontSize: "0.44rem", color: "var(--text-dim)", letterSpacing: "0.1em", marginTop: "5px" }}>
                  Haversine: direct {strikeResult.direct_route_km.toLocaleString()} km &rarr; redirect {strikeResult.redirect_route_km.toLocaleString()} km
                </div>
              </div>
            </div>

            {/* RIGHT — Risk score + Route + Rationale */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {/* Risk bar (compact inline) */}
              <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "3px", padding: "8px 12px", display: "flex", alignItems: "center", gap: "12px" }}>
                <div>
                  <div style={{ ...mono, fontSize: "0.48rem", letterSpacing: "0.2em", color: "var(--text-dim)", marginBottom: "2px" }}>RISK SCORE</div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
                    <span style={{ ...orbitron, fontSize: "1.55rem", fontWeight: 900, lineHeight: 1, color: riskColor, textShadow: `0 0 10px ${riskColor}` }}>{strikeResult.risk_score}</span>
                    <span style={{ ...mono, fontSize: "0.62rem", color: "var(--text-dim)" }}>/10</span>
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ height: "5px", background: "var(--bg-base)", borderRadius: "3px", overflow: "hidden", border: "1px solid var(--border)" }}>
                    <div style={{ height: "100%", width: `${barPct}%`, background: riskColor, boxShadow: `0 0 8px ${riskColor}`, borderRadius: "3px", transition: "width 1s ease" }} />
                  </div>
                </div>
              </div>

              {/* Route + Rationale */}
              <div style={{ background: "var(--bg-card)", border: "1px solid var(--neon-cyan)", borderLeft: "3px solid var(--neon-cyan)", padding: "10px 12px", borderRadius: "3px", boxShadow: "0 0 12px rgba(0,229,255,0.07)", display: "flex", flexDirection: "column", gap: "7px" }}>
                <div>
                  <div style={{ ...mono, fontSize: "0.48rem", letterSpacing: "0.2em", color: "var(--text-dim)", marginBottom: "3px" }}>REDIRECT ROUTE — AI RECOMMENDATION</div>
                  <div style={{ ...rajdhani, fontSize: "0.86rem", color: "var(--neon-cyan)", textShadow: "0 0 8px rgba(0,229,255,0.35)", lineHeight: 1.4 }}>
                    {strikeResult.redirect_route}
                  </div>
                </div>
                <div style={{ borderTop: "1px solid var(--border)" }} />
                <div>
                  <div style={{ ...mono, fontSize: "0.48rem", letterSpacing: "0.2em", color: "var(--text-dim)", marginBottom: "3px" }}>STRATEGIC RATIONALE</div>
                  <div style={{ ...rajdhani, fontSize: "0.82rem", color: "var(--text-mid)", lineHeight: 1.5, maxHeight: "64px", overflowY: "auto", paddingRight: "4px" }}>
                    {strikeResult.strategic_rationale}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Map — takes all remaining space */}
        <div style={{ flex: 1, minHeight: "220px" }}>
          <TacticalMap
            strikeResult={strikeResult}
            originCoords={originCoords}
            destCoords={destCoords}
            originLabel={resolvedOrigin.current.city}
            destLabel={resolvedDest.current.city}
          />
        </div>

        {/* Status bar */}
        <div style={{ borderTop: "1px solid var(--border)", paddingTop: "6px", display: "flex", gap: "18px", flexWrap: "wrap", flexShrink: 0 }}>
          {[["SIGNAL", "STRONG"], ["ENCRYPTION", "AES-256"], ["FEED", "LIVE"], ["NODES", "47 ACTIVE"], ["LAST SYNC", "00:00:01 AGO"]].map(([k, v]) => (
            <span key={k} style={{ ...mono, fontSize: "0.5rem", color: "var(--text-dim)", letterSpacing: "0.15em" }}>
              <span style={{ color: "var(--border)" }}>&#9656;</span> {k}: <span style={{ color: "var(--text-mid)" }}>{v}</span>
            </span>
          ))}
        </div>

      </main>
    </div>
  );
}
