import { Router } from "express";

const router = Router();

router.post("/pricing/suggest", async (req, res) => {
  try {
    const { title, condition, category } = req.body;
    if (!title || typeof title !== "string" || title.trim().length === 0) {
      return res.status(400).json({ error: "title is required" });
    }

    const conditionLabel: Record<string, string> = {
      new: "Brand new / never used",
      like_new: "Like new — barely used, no visible wear",
      good: "Good — minor wear, fully functional",
      fair: "Fair — visible wear but works fine",
      poor: "Poor — heavy wear, may have defects",
    };

    const prompt = `You are a pricing expert for SELLO, a second-hand marketplace in Luxembourg (Europe).

Item title: "${title.trim().slice(0, 150)}"
Category: ${category ?? "other"}
Condition: ${conditionLabel[condition] ?? condition ?? "good"}

Suggest 3 realistic second-hand sale prices in EUR for this item in the Luxembourg market:
1. Sell Fast — aggressive undercut price for a quick sale within days
2. Balanced — fair market price, sells within 1–2 weeks  
3. Max Profit — top of the market, may take several weeks

Rules:
- Prices must be realistic and based on actual European second-hand market values
- Condition must significantly affect the prices (poor condition = much lower)
- All prices must be positive integers
- sellFast < balanced < maxProfit always
- For very cheap items (worth < €5) use small numbers like 1, 2, 3
- Return ONLY valid JSON, no extra text

Respond with exactly this JSON format:
{"sellFast": <number>, "balanced": <number>, "maxProfit": <number>}`;

    const { openai } = await import("@workspace/integrations-openai-ai-server");
    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 8192,
      messages: [{ role: "user", content: prompt }],
    });

    const raw = completion.choices[0]?.message?.content?.trim() ?? "";

    if (!raw) {
      console.error("AI price suggest empty response. finish_reason:", completion.choices[0]?.finish_reason, "full choice:", JSON.stringify(completion.choices[0]));
      return res.status(502).json({ error: "AI returned an empty response" });
    }

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("AI price suggest no JSON in response:", raw);
      return res.status(502).json({ error: "AI returned an invalid response" });
    }

    const parsed = JSON.parse(jsonMatch[0]);
    const sellFast = Math.max(1, Math.round(Number(parsed.sellFast)));
    const balanced = Math.max(sellFast + 1, Math.round(Number(parsed.balanced)));
    const maxProfit = Math.max(balanced + 1, Math.round(Number(parsed.maxProfit)));

    return res.json({ sellFast, balanced, maxProfit });
  } catch (err) {
    console.error("pricing suggest error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
