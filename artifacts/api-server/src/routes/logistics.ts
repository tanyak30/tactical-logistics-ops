import { Router, type IRouter } from "express";
import { ai } from "@workspace/integrations-gemini-ai";

const router: IRouter = Router();

// ── Haversine formula ────────────────────────────────────────────────────────
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ── Nominatim geocoding ──────────────────────────────────────────────────────
async function geocode(city: string): Promise<{ lat: number; lon: number } | null> {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(city)}&format=json&limit=1`;
  const res = await fetch(url, {
    headers: { "User-Agent": "TacticalLogisticsOpsDashboard/1.0" },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as Array<{ lat: string; lon: string }>;
  if (!data.length) return null;
  return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
}

// ── Geocode endpoint ─────────────────────────────────────────────────────────
router.post("/logistics/geocode", async (req, res): Promise<void> => {
  const { city } = req.body as { city?: string };
  if (!city || typeof city !== "string") {
    res.status(400).json({ city: "", found: false, error: "city is required" });
    return;
  }

  try {
    const coords = await geocode(city.trim());
    if (!coords) {
      res.json({ city, found: false, error: `City not found: "${city}"` });
      return;
    }
    res.json({ city, found: true, lat: coords.lat, lon: coords.lon });
  } catch (err) {
    req.log.error({ err }, "Geocoding failed");
    res.json({ city, found: false, error: "Geocoding service unavailable" });
  }
});

// ── Strike simulation ────────────────────────────────────────────────────────
const LONDON: [number, number] = [51.5074, -0.1278];
const LONDON_LABEL = "London, UK";

const FALLBACK_REDIRECT = {
  coords: [51.9225, 4.4792] as [number, number],
  label: "Rotterdam",
};

// Default origin/destination
const DEFAULT_ORIGIN = { lat: 28.5355, lon: 77.391 };
const DEFAULT_DEST = { lat: 41.8781, lon: -87.6298 };

router.post("/logistics/simulate-strike", async (req, res): Promise<void> => {
  req.log.info("Simulating port strike");

  const body = req.body as {
    origin_city?: string;
    origin_lat?: number;
    origin_lon?: number;
    destination_city?: string;
    destination_lat?: number;
    destination_lon?: number;
  };

  const originLat = typeof body.origin_lat === "number" ? body.origin_lat : DEFAULT_ORIGIN.lat;
  const originLon = typeof body.origin_lon === "number" ? body.origin_lon : DEFAULT_ORIGIN.lon;
  const destLat = typeof body.destination_lat === "number" ? body.destination_lat : DEFAULT_DEST.lat;
  const destLon = typeof body.destination_lon === "number" ? body.destination_lon : DEFAULT_DEST.lon;
  const originLabel = body.origin_city ?? "Noida";
  const destLabel = body.destination_city ?? "Chicago";

  // Ask Gemini for headline + strategic rationale + best redirect hub
  const prompt = `You are a logistics intelligence AI. A port strike has just shut down all operations at the Port of London/Tilbury.

The cargo is currently in transit from ${originLabel} to ${destLabel}, routing through London.

Return ONLY valid JSON with exactly these fields:
{
  "headline": "a realistic, dramatic breaking news headline (max 20 words) about a logistics/port crisis at the Port of London or Tilbury",
  "risk_score": <integer 7-10>,
  "redirect_hub": "city name of the best alternative European port (e.g. Rotterdam, Hamburg, Antwerp, Le Havre)",
  "redirect_coords": [<latitude>, <longitude>],
  "strategic_rationale": "2-3 sentences. First: exactly why London/Tilbury is being avoided. Second: why the chosen hub is superior (customs speed, capacity, rail connections). Third: one specific operational advantage."
}

redirect_coords must be the coordinates of redirect_hub.
Return ONLY the JSON object, no markdown, no explanation.`;

  let headline = "";
  let risk_score = 9;
  let redirect_coords: [number, number] = FALLBACK_REDIRECT.coords;
  let strategic_rationale = "";
  let redirect_hub = FALLBACK_REDIRECT.label;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { maxOutputTokens: 8192 },
    });

    const text = (response.text ?? "").trim().replace(/```json|```/g, "").trim();
    const data = JSON.parse(text);
    headline = data.headline ?? "";
    risk_score = data.risk_score ?? 9;
    strategic_rationale = data.strategic_rationale ?? "";
    redirect_hub = data.redirect_hub ?? FALLBACK_REDIRECT.label;
    if (Array.isArray(data.redirect_coords) && data.redirect_coords.length === 2) {
      redirect_coords = [data.redirect_coords[0], data.redirect_coords[1]];
    }
  } catch (err) {
    req.log.error({ err }, "Gemini call failed, using fallback");
    headline = "BREAKING: Port of Tilbury Shut Down — 3,800 Dock Workers Walk Out in Landmark Strike Action";
    strategic_rationale =
      "London Tilbury is fully closed due to an indefinite walkout by 3,800 dock workers, with all berths suspended and no resumption timeline. Rotterdam's Maasvlakte II terminal offers 24-hour automated processing with customs clearance averaging 4 hours, significantly below Tilbury's 18-hour pre-strike average. Direct Rhine barge connections to Duisburg and Frankfurt ensure inland distribution continues without road freight bottlenecks.";
  }

  // ── Mathematical calculations using Haversine ────────────────────────────
  const SPEED_KM_PER_DAY = 800;
  const COST_PER_KM = 0.25;

  // Original route: Origin → London → Destination
  const distOriginLondon = haversineKm(originLat, originLon, LONDON[0], LONDON[1]);
  const distLondonDest = haversineKm(LONDON[0], LONDON[1], destLat, destLon);
  const directRouteKm = distOriginLondon + distLondonDest;

  // Redirect route: Origin → Redirect Hub → Destination
  const distOriginHub = haversineKm(originLat, originLon, redirect_coords[0], redirect_coords[1]);
  const distHubDest = haversineKm(redirect_coords[0], redirect_coords[1], destLat, destLon);
  const redirectRouteKm = distOriginHub + distHubDest;

  const extra_km = Math.max(0, redirectRouteKm - directRouteKm);
  const operational_delay_days = parseFloat((extra_km / SPEED_KM_PER_DAY).toFixed(2));
  const cost_increase_usd = parseFloat((extra_km * COST_PER_KM).toFixed(2));

  // Risk mitigation: capped between 70–95, weighted by reroute efficiency
  const efficiency = Math.min(1, directRouteKm / Math.max(1, redirectRouteKm));
  const risk_mitigation_pct = Math.round(70 + efficiency * 25);

  // Redirect route label for the route card
  const extraKmDisplay = extra_km < 1 ? extra_km.toFixed(1) : Math.round(extra_km).toLocaleString();
  const delayDisplay = operational_delay_days < 0.1 ? operational_delay_days.toFixed(2) : operational_delay_days.toFixed(1);
  const costDisplay = cost_increase_usd < 1 ? cost_increase_usd.toFixed(2) : Math.round(cost_increase_usd).toLocaleString();
  const redirect_route = `Reroute cargo via ${redirect_hub} port, bypassing ${LONDON_LABEL}. Origin: ${originLabel}. Destination: ${destLabel}. Extra distance: ${extraKmDisplay} km (+${delayDisplay} days, +$${costDisplay}).`;

  res.json({
    headline,
    risk_score,
    redirect_route,
    redirect_coords,
    redirect_hub,
    operational_delay_days,
    cost_increase_usd,
    risk_mitigation_pct,
    strategic_rationale,
    // Extra info for frontend map
    origin_lat: originLat,
    origin_lon: originLon,
    destination_lat: destLat,
    destination_lon: destLon,
    direct_route_km: Math.round(directRouteKm),
    redirect_route_km: Math.round(redirectRouteKm),
  });
});

export default router;
