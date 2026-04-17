import { Router, type IRouter } from "express";
import { ai } from "@workspace/integrations-gemini-ai";

const router: IRouter = Router();

router.post("/logistics/simulate-strike", async (req, res): Promise<void> => {
  req.log.info("Simulating port strike");

  const prompt = `You are a logistics intelligence AI. Generate a JSON response for a simulated port strike crisis in London.

Return ONLY valid JSON with exactly these fields:
{
  "headline": "a realistic, dramatic breaking news headline (max 20 words) about a logistics/port crisis at the Port of London or Tilbury",
  "risk_score": <integer 7-10>,
  "redirect_route": "a 2-3 sentence operational redirect route suggestion avoiding London, naming specific alternative ports/cities",
  "redirect_coords": [<latitude>, <longitude>],
  "operational_delay_days": <float, e.g. 2.5, representing additional days of delay caused by the disruption>,
  "cost_increase_usd": <integer, e.g. 4800, representing estimated additional freight cost in USD per container>,
  "risk_mitigation_pct": <integer 70-95, representing percentage of supply chain risk mitigated by the redirect>,
  "strategic_rationale": "2-3 sentences. First sentence: exactly why London/Tilbury is being avoided (strike cause, congestion level, berth closure). Second sentence: why the chosen alternative hub is superior (customs speed, capacity, rail connections, or transit time advantage). Third sentence: one specific operational advantage of the redirect."
}

redirect_coords should be for the primary alternative port city (e.g., Rotterdam, Hamburg, Antwerp).
Return ONLY the JSON object, no markdown, no explanation.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { maxOutputTokens: 8192 },
    });

    const text = (response.text ?? "").trim().replace(/```json|```/g, "").trim();
    const data = JSON.parse(text);

    res.json({
      headline: data.headline,
      risk_score: data.risk_score,
      redirect_route: data.redirect_route,
      redirect_coords: data.redirect_coords,
      operational_delay_days: data.operational_delay_days,
      cost_increase_usd: data.cost_increase_usd,
      risk_mitigation_pct: data.risk_mitigation_pct,
      strategic_rationale: data.strategic_rationale,
    });
  } catch (err) {
    req.log.error({ err }, "Gemini call failed, using fallback");
    res.json({
      headline: "BREAKING: Port of Tilbury Shut Down — 3,800 Dock Workers Walk Out in Landmark Strike Action",
      risk_score: 9,
      redirect_route:
        "Immediate diversion to Port of Rotterdam. Cargo to be transshipped via Rhine corridor to inland Germany hubs. Alternative: Antwerp container terminal on standby.",
      redirect_coords: [51.9225, 4.4792],
      operational_delay_days: 3.0,
      cost_increase_usd: 5200,
      risk_mitigation_pct: 87,
      strategic_rationale:
        "London Tilbury is fully closed due to an indefinite walkout by 3,800 dock workers, with all berths suspended and no resumption timeline. Rotterdam's Maasvlakte II terminal offers 24-hour automated processing with customs clearance averaging 4 hours, significantly below Tilbury's 18-hour pre-strike average. Direct Rhine barge connections to Duisburg and Frankfurt ensure inland distribution continues without road freight bottlenecks.",
    });
  }
});

export default router;
