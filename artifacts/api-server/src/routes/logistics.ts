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
  "redirect_coords": [<latitude>, <longitude>]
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
    });
  } catch (err) {
    req.log.error({ err }, "Gemini call failed, using fallback");
    res.json({
      headline: "BREAKING: Port of Tilbury Shut Down — 3,800 Dock Workers Walk Out in Landmark Strike Action",
      risk_score: 9,
      redirect_route:
        "Immediate diversion to Port of Rotterdam. Cargo to be transshipped via Rhine corridor to inland Germany hubs. Alternative: Antwerp container terminal on standby.",
      redirect_coords: [51.9225, 4.4792],
    });
  }
});

export default router;
