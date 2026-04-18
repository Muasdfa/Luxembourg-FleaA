import { Router } from "express";

const router = Router();

const SYSTEM_PROMPT = `You are SELLO Support — a friendly, concise AI assistant for SELLO, Luxembourg's local marketplace app.

Key facts about SELLO:
- Free to list items, cash-on-pickup only, in-person meetups in Luxembourg
- 15 categories: electronics, clothing, furniture, vehicles, sports, books, toys, garden, jewelry, art, music, baby/kids, health/beauty, pets, other
- Up to 20 photos per listing
- Boost listings for €2.99 / €4.99 / €7.99 (7/14/30 days)
- Chat and offers system built in
- Verification via ID + selfie for trust badge
- Multilingual: EN, FR, DE, LB
- Admin panel for approved users (admin@sello.lu)

Answer in the same language the user writes in. Be helpful, clear, and under 100 words unless detail is truly needed.
If you don't know something, say so honestly and suggest contacting support@sello.lu.`;

router.post("/support/ask", async (req, res) => {
  try {
    const { question, history = [] } = req.body;
    if (!question || typeof question !== "string") {
      return res.status(400).json({ error: "Missing question" });
    }

    const messages: any[] = [
      { role: "system", content: SYSTEM_PROMPT },
      ...history.slice(-6).map((h: any) => ({ role: h.role, content: h.content })),
      { role: "user", content: question.slice(0, 500) },
    ];

    const { openai } = await import("@workspace/integrations-openai-ai-server");
    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 8192,
      messages,
    });

    const answer = completion.choices[0]?.message?.content ?? "Sorry, I couldn't process that. Please try again.";
    return res.json({ answer });
  } catch (err: any) {
    console.error("support/ask error", err?.message);
    return res.status(500).json({ error: "AI service unavailable" });
  }
});

export default router;
