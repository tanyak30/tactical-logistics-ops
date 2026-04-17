import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import TacticalMap from "@/components/TacticalMap";

interface StrikeResult {
  headline: string;
  risk_score: number;
  redirect_route: string;
  redirect_coords: [number, number];
  operational_delay_days: number;
  cost_increase_usd: number;
  risk_mitigation_pct: number;
  strategic_rationale: string;
}

async function simulateStrike(): Promise<StrikeResult> {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const res = await fetch(`${base}/api/logistics/simulate-strike`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Strike simulation failed");
  return res.json();
}

function SidebarLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        fontFamily: "'Share Tech Mono', monospace",
        fontSize: "0.6rem",
        letterSpacing: "0.22em",
        color: "var(--text-dim)",
        textTransform: "uppercase",
        marginBottom: "4px",
      }}
    >
      {children}
    </div>
  );
}

function MetricBox({
  value,
  label,
  color = "var(--neon-green)",
}: {
  value: string;
  label: string;
  color?: string;
}) {
  return (
    <div
      style={{
        flex: 1,
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
        borderRadius: "3px",
        padding: "10px 14px",
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontFamily: "'Orbitron', monospace",
          fontSize: "1rem",
          fontWeight: 700,
          color,
          textShadow: `0 0 8px ${color}`,
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontFamily: "'Share Tech Mono', monospace",
          fontSize: "0.52rem",
          letterSpacing: "0.2em",
          color: "var(--text-dim)",
          marginTop: "3px",
        }}
      >
        {label}
      </div>
    </div>
  );
}

function ImpactStat({
  value,
  label,
  color,
}: {
  value: string;
  label: string;
  color: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0,0,0,0.25)",
        border: `1px solid ${color}40`,
        borderRadius: "3px",
        padding: "8px 10px",
        flex: 1,
        minWidth: 0,
      }}
    >
      <div
        style={{
          fontFamily: "'Orbitron', monospace",
          fontSize: "1.1rem",
          fontWeight: 900,
          color,
          textShadow: `0 0 10px ${color}`,
          lineHeight: 1,
          whiteSpace: "nowrap",
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontFamily: "'Share Tech Mono', monospace",
          fontSize: "0.5rem",
          letterSpacing: "0.18em",
          color: "var(--text-dim)",
          marginTop: "5px",
          textAlign: "center",
        }}
      >
        {label}
      </div>
    </div>
  );
}

export default function OpsCenter() {
  const [strikeResult, setStrikeResult] = useState<StrikeResult | null>(null);

  const mutation = useMutation({
    mutationFn: simulateStrike,
    onSuccess: (data) => setStrikeResult(data),
  });

  const riskVal = strikeResult?.risk_score ?? null;
  const riskColor =
    riskVal !== null && riskVal >= 7
      ? "#ff3b3b"
      : riskVal !== null && riskVal >= 4
        ? "#ffb300"
        : "var(--neon-green)";

  const barPct = riskVal !== null ? (riskVal / 10) * 100 : 0;

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        width: "100vw",
        background: "var(--bg-base)",
        overflow: "hidden",
      }}
    >
      {/* ── Sidebar ── */}
      <aside
        style={{
          width: "220px",
          minWidth: "220px",
          background: "var(--bg-panel)",
          borderRight: "1px solid var(--border)",
          display: "flex",
          flexDirection: "column",
          padding: "16px 14px",
          overflowY: "auto",
        }}
      >
        {/* Brand */}
        <div style={{ paddingBottom: "14px" }}>
          <div
            style={{
              fontFamily: "'Orbitron', monospace",
              fontSize: "0.7rem",
              color: "var(--neon-green)",
              textShadow: "0 0 8px var(--neon-green)",
              letterSpacing: "0.15em",
            }}
          >
            &#x2B21; OPS COMMAND
          </div>
          <div
            style={{
              fontFamily: "'Share Tech Mono', monospace",
              fontSize: "0.52rem",
              color: "var(--text-dim)",
              letterSpacing: "0.2em",
              marginTop: "4px",
            }}
          >
            LOGISTICS INTELLIGENCE UNIT
          </div>
        </div>

        <hr style={{ borderColor: "var(--border)", margin: "0 0 14px" }} />

        {/* Status */}
        <SidebarLabel>System Status</SidebarLabel>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
          <div
            style={{
              width: "10px",
              height: "10px",
              borderRadius: "50%",
              background: "var(--neon-green)",
              boxShadow: "0 0 6px var(--neon-green), 0 0 14px var(--neon-green)",
              animation: "pulse-green 2s ease-in-out infinite",
              flexShrink: 0,
            }}
          />
          <div
            style={{
              fontFamily: "'Orbitron', monospace",
              fontSize: "0.72rem",
              color: "var(--neon-green)",
              textShadow: "0 0 8px var(--neon-green)",
              letterSpacing: "0.1em",
            }}
          >
            ONLINE
          </div>
        </div>

        <hr style={{ borderColor: "var(--border)", margin: "0 0 14px" }} />

        {/* Active Route */}
        <SidebarLabel>Active Route</SidebarLabel>
        <div
          style={{
            fontFamily: "'Share Tech Mono', monospace",
            fontSize: "0.58rem",
            color: "var(--text-dim)",
            letterSpacing: "0.1em",
            lineHeight: 1.9,
            marginBottom: "14px",
          }}
        >
          ORIGIN &nbsp;&nbsp;: NOIDA, IN
          <br />
          DEST &nbsp;&nbsp;&nbsp;&nbsp;: CHICAGO, US
          <br />
          STATUS &nbsp;&nbsp;: LIVE TRACKING
          <br />
          PROTOCOL: SEA + AIR
        </div>

        <hr style={{ borderColor: "var(--border)", margin: "0 0 14px" }} />

        {/* Threat Simulation */}
        <SidebarLabel>Threat Simulation</SidebarLabel>
        <div
          style={{
            fontFamily: "'Share Tech Mono', monospace",
            fontSize: "0.58rem",
            color: "var(--text-dim)",
            letterSpacing: "0.1em",
            marginBottom: "10px",
          }}
        >
          LONDON NODE — STRIKE PROTOCOL
        </div>

        <button
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          style={{
            background: "transparent",
            border: "1px solid var(--neon-red)",
            color: "var(--neon-red)",
            fontFamily: "'Orbitron', monospace",
            fontSize: "0.6rem",
            letterSpacing: "0.15em",
            padding: "10px 12px",
            width: "100%",
            cursor: mutation.isPending ? "wait" : "pointer",
            textShadow: "0 0 8px var(--neon-red)",
            boxShadow: "0 0 10px rgba(255,59,59,0.25), inset 0 0 10px rgba(255,59,59,0.05)",
            borderRadius: "2px",
            transition: "all 0.2s",
            opacity: mutation.isPending ? 0.6 : 1,
          }}
        >
          {mutation.isPending ? "SIMULATING..." : "\u26A1  SIMULATE PORT STRIKE"}
        </button>

        {strikeResult && (
          <>
            <hr style={{ borderColor: "var(--border)", margin: "14px 0" }} />
            <SidebarLabel>Threat Log</SidebarLabel>
            <div
              style={{
                fontFamily: "'Share Tech Mono', monospace",
                fontSize: "0.58rem",
                color: "var(--text-dim)",
                letterSpacing: "0.1em",
                lineHeight: 1.9,
              }}
            >
              INCIDENT : PORT STRIKE
              <br />
              LOCATION : LONDON, UK
              <br />
              SEVERITY : CRITICAL
            </div>
          </>
        )}

        <div style={{ flex: 1 }} />

        <hr style={{ borderColor: "var(--border)", margin: "14px 0 0" }} />
        <div
          style={{
            fontFamily: "'Share Tech Mono', monospace",
            fontSize: "0.55rem",
            color: "var(--text-dim)",
            letterSpacing: "0.1em",
            lineHeight: 1.9,
            marginTop: "8px",
          }}
        >
          SYS &nbsp;&nbsp;: TAC-DASH v2.4.1
          <br />
          NODE &nbsp;: IN-001 / US-047
          <br />
          UPTIME: 99.97%
        </div>
      </aside>

      {/* ── Main ── */}
      <main
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          padding: "16px 20px 12px",
          gap: "10px",
          overflow: "hidden",
          minWidth: 0,
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            paddingBottom: "12px",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <div>
            <div
              style={{
                fontFamily: "'Orbitron', monospace",
                fontWeight: 900,
                fontSize: "1.45rem",
                letterSpacing: "0.15em",
                color: "var(--neon-green)",
                textShadow: "0 0 12px var(--neon-green), 0 0 30px rgba(0,255,136,0.3)",
                lineHeight: 1,
              }}
            >
              &#9654; TACTICAL LOGISTICS OPS CENTER
            </div>
            <div
              style={{
                fontFamily: "'Share Tech Mono', monospace",
                fontSize: "0.62rem",
                color: "var(--text-dim)",
                letterSpacing: "0.25em",
                textTransform: "uppercase",
                marginTop: "5px",
              }}
            >
              GLOBAL SUPPLY CHAIN INTELLIGENCE PLATFORM &nbsp;|&nbsp;{" "}
              <span className="blink" style={{ color: "var(--neon-green)" }}>
                &#x25CF;
              </span>{" "}
              LIVE
            </div>
          </div>
        </div>

        {/* Metrics Row */}
        <div style={{ display: "flex", gap: "10px" }}>
          <MetricBox value="2" label="ACTIVE ROUTES" />
          <MetricBox value="14,220 KM" label="ROUTE DISTANCE" color="var(--neon-cyan)" />
          <MetricBox
            value={riskVal !== null ? `${riskVal}/10` : "—"}
            label="THREAT INDEX"
            color={riskColor}
          />
          <MetricBox
            value={riskVal !== null && riskVal >= 7 ? "CRITICAL" : "NOMINAL"}
            label="LONDON STATUS"
            color={riskVal !== null && riskVal >= 7 ? "#ff3b3b" : "#ffb300"}
          />
        </div>

        {/* ── Strike Results ── */}
        {strikeResult && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px",
              animation: "slide-in 0.3s ease",
            }}
          >
            {/* LEFT — Alert Card */}
            <div
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--neon-amber)",
                borderLeft: "3px solid var(--neon-amber)",
                padding: "12px 14px",
                borderRadius: "3px",
                boxShadow: "0 0 20px rgba(255,179,0,0.1)",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              {/* Breaking tag + headline */}
              <div>
                <div
                  style={{
                    display: "inline-block",
                    fontFamily: "'Share Tech Mono', monospace",
                    fontSize: "0.56rem",
                    letterSpacing: "0.2em",
                    color: "var(--neon-red)",
                    border: "1px solid var(--neon-red)",
                    padding: "2px 8px",
                    borderRadius: "2px",
                    textShadow: "0 0 6px var(--neon-red)",
                    marginBottom: "8px",
                  }}
                >
                  &#x26A0; BREAKING — LONDON NODE
                </div>
                <div
                  style={{
                    fontFamily: "'Orbitron', monospace",
                    fontSize: "0.8rem",
                    color: "var(--neon-amber)",
                    textShadow: "0 0 8px rgba(255,179,0,0.6)",
                    letterSpacing: "0.04em",
                    lineHeight: 1.5,
                  }}
                >
                  {strikeResult.headline}
                </div>
              </div>

              {/* Impact Metrics */}
              <div>
                <div
                  style={{
                    fontFamily: "'Share Tech Mono', monospace",
                    fontSize: "0.55rem",
                    letterSpacing: "0.25em",
                    color: "var(--text-dim)",
                    marginBottom: "7px",
                  }}
                >
                  QUANTIFIABLE IMPACT
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <ImpactStat
                    value={`+${strikeResult.operational_delay_days.toFixed(1)}d`}
                    label="OPERATIONAL DELAY"
                    color="#ff3b3b"
                  />
                  <ImpactStat
                    value={`+$${strikeResult.cost_increase_usd.toLocaleString()}`}
                    label="COST INCREASE"
                    color="#ffb300"
                  />
                  <ImpactStat
                    value={`${strikeResult.risk_mitigation_pct}%`}
                    label="RISK AVOIDED"
                    color="var(--neon-green)"
                  />
                </div>
              </div>
            </div>

            {/* RIGHT — Risk + Route Card */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {/* Risk Score */}
              <div
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                  borderRadius: "3px",
                  padding: "10px 14px",
                }}
              >
                <div
                  style={{
                    fontFamily: "'Share Tech Mono', monospace",
                    fontSize: "0.55rem",
                    letterSpacing: "0.25em",
                    color: "var(--text-dim)",
                    marginBottom: "5px",
                  }}
                >
                  COMPOSITE RISK SCORE
                </div>
                <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
                  <div
                    style={{
                      fontFamily: "'Orbitron', monospace",
                      fontSize: "2rem",
                      fontWeight: 900,
                      lineHeight: 1,
                      color: riskColor,
                      textShadow: `0 0 12px ${riskColor}`,
                    }}
                  >
                    {strikeResult.risk_score}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Share Tech Mono', monospace",
                      fontSize: "0.7rem",
                      color: "var(--text-dim)",
                    }}
                  >
                    /10
                  </div>
                </div>
                <div
                  style={{
                    height: "5px",
                    background: "var(--bg-base)",
                    borderRadius: "3px",
                    marginTop: "7px",
                    overflow: "hidden",
                    border: "1px solid var(--border)",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${barPct}%`,
                      background: riskColor,
                      boxShadow: `0 0 10px ${riskColor}`,
                      borderRadius: "3px",
                      transition: "width 1s ease",
                    }}
                  />
                </div>
              </div>

              {/* Redirect Route + Strategic Rationale */}
              <div
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--neon-cyan)",
                  borderLeft: "3px solid var(--neon-cyan)",
                  padding: "12px 14px",
                  borderRadius: "3px",
                  boxShadow: "0 0 14px rgba(0,229,255,0.08)",
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                {/* Redirect Route */}
                <div>
                  <div
                    style={{
                      fontFamily: "'Share Tech Mono', monospace",
                      fontSize: "0.55rem",
                      letterSpacing: "0.25em",
                      color: "var(--text-dim)",
                      marginBottom: "5px",
                    }}
                  >
                    REDIRECT ROUTE — AI RECOMMENDATION
                  </div>
                  <div
                    style={{
                      fontFamily: "'Rajdhani', sans-serif",
                      fontSize: "0.92rem",
                      color: "var(--neon-cyan)",
                      textShadow: "0 0 8px rgba(0,229,255,0.4)",
                      lineHeight: 1.5,
                    }}
                  >
                    {strikeResult.redirect_route}
                  </div>
                </div>

                {/* Divider */}
                <div style={{ borderTop: "1px solid var(--border)" }} />

                {/* Strategic Rationale */}
                <div>
                  <div
                    style={{
                      fontFamily: "'Share Tech Mono', monospace",
                      fontSize: "0.55rem",
                      letterSpacing: "0.25em",
                      color: "var(--text-dim)",
                      marginBottom: "5px",
                    }}
                  >
                    STRATEGIC RATIONALE
                  </div>
                  <div
                    style={{
                      fontFamily: "'Rajdhani', sans-serif",
                      fontSize: "0.88rem",
                      color: "var(--text-mid)",
                      lineHeight: 1.55,
                    }}
                  >
                    {strikeResult.strategic_rationale}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Map */}
        <div style={{ flex: 1, minHeight: 0 }}>
          <TacticalMap strikeResult={strikeResult} />
        </div>

        {/* Status Bar */}
        <div
          style={{
            borderTop: "1px solid var(--border)",
            paddingTop: "8px",
            display: "flex",
            gap: "20px",
            flexWrap: "wrap",
          }}
        >
          {[
            ["SIGNAL", "STRONG"],
            ["ENCRYPTION", "AES-256"],
            ["FEED", "LIVE"],
            ["NODES", "47 ACTIVE"],
            ["LAST SYNC", "00:00:01 AGO"],
          ].map(([k, v]) => (
            <span
              key={k}
              style={{
                fontFamily: "'Share Tech Mono', monospace",
                fontSize: "0.52rem",
                color: "var(--text-dim)",
                letterSpacing: "0.15em",
              }}
            >
              <span style={{ color: "var(--border)" }}>&#9656;</span> {k}:{" "}
              <span style={{ color: "var(--text-mid)" }}>{v}</span>
            </span>
          ))}
        </div>
      </main>
    </div>
  );
}
