import { Router } from "express";
import { getOpenAI, MODELS } from "../openai.js";
import {
  buildChunksPrompt,
  buildDictationPrompt,
  buildWordPrompt,
  buildAssessPrompt,
  buildParaphrasePrompt,
  buildExpressPrompt,
} from "../prompts/drills.js";

export const drillsRouter = Router();

// 1つのエンドポイントで kind により分岐（SPEC §4.3 の各Drill）。
// POST /api/drills { kind, level?, theme?, word?, text? } → kindごとのJSON
drillsRouter.post("/", async (req, res) => {
  const { kind, level, theme, word, text } = req.body ?? {};

  // kindごとにプロンプトを選ぶ
  let prompt: { system: string; user: string } | null = null;
  switch (kind) {
    case "chunks":
      prompt = buildChunksPrompt(level ?? "A1", theme);
      break;
    case "dictation":
      prompt = buildDictationPrompt(level ?? "A1", theme);
      break;
    case "word":
      if (!word) return res.status(400).json({ error: "word は必須です" });
      prompt = buildWordPrompt(level ?? "A1", word);
      break;
    case "assess":
      if (!text) return res.status(400).json({ error: "text は必須です" });
      prompt = buildAssessPrompt(text);
      break;
    case "paraphrase":
      if (!text) return res.status(400).json({ error: "text は必須です" });
      prompt = buildParaphrasePrompt(level ?? "B2", text);
      break;
    case "express":
      if (!text) return res.status(400).json({ error: "text は必須です" });
      prompt = buildExpressPrompt(level ?? "A1", text);
      break;
    default:
      return res.status(400).json({ error: `未知の kind: ${kind}` });
  }

  try {
    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: MODELS.text(),
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
      ],
      response_format: { type: "json_object" },
      temperature: 0.6,
    });
    const content = completion.choices[0]?.message?.content ?? "{}";
    return res.json(JSON.parse(content));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[drills] error:", message);
    return res.status(500).json({ error: message });
  }
});
