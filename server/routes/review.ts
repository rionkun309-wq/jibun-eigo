import { Router } from "express";
import { computeReviewStats, type ReviewRange } from "../review.js";
import { getOpenAI, MODELS } from "../openai.js";
import { buildReviewInsightsPrompt } from "../prompts/review.js";

export const reviewRouter = Router();

function parseRange(value: unknown): ReviewRange {
  return value === "month" ? "month" : "week";
}

// GET /api/review?range=week|month → 決定論的な集計統計（無料・即時）
reviewRouter.get("/", (req, res) => {
  const range = parseRange(req.query.range);
  res.json(computeReviewStats(range));
});

// POST /api/review/insights { range } → 集計をもとにAI考察（課金あり）
reviewRouter.post("/insights", async (req, res) => {
  const range = parseRange(req.body?.range);
  const stats = computeReviewStats(range);

  if (stats.totalSessions === 0) {
    return res.status(400).json({ error: "対象期間に学習ログがありません" });
  }

  try {
    const { system, user } = buildReviewInsightsPrompt(stats);
    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: MODELS.text(),
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
      temperature: 0.5,
    });
    const content = completion.choices[0]?.message?.content ?? "{}";
    return res.json(JSON.parse(content));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[review] error:", message);
    return res.status(500).json({ error: message });
  }
});
