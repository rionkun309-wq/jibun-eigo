import { Router } from "express";
import { getOpenAI, MODELS } from "../openai.js";
import { buildCorrectPrompt } from "../prompts/correct.js";

export const correctRouter = Router();

// POST /api/correct  { level, text } → { corrected, changes[] }
correctRouter.post("/", async (req, res) => {
  const { level, text } = req.body ?? {};

  if (!level || !text || typeof text !== "string") {
    return res.status(400).json({ error: "level と text は必須です" });
  }
  if (text.length > 4000) {
    return res.status(400).json({ error: "text が長すぎます（最大4000文字）" });
  }

  try {
    const { system, user } = buildCorrectPrompt(level, text);
    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: MODELS.text(),
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    const content = completion.choices[0]?.message?.content ?? "{}";
    const result = JSON.parse(content);
    return res.json({
      corrected: result.corrected ?? text,
      changes: Array.isArray(result.changes) ? result.changes : [],
      suggestions: Array.isArray(result.suggestions) ? result.suggestions : [],
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[correct] error:", message);
    return res.status(500).json({ error: message });
  }
});
