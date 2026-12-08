import { Router } from "express";
import {
  findCachedMaterial,
  saveCachedMaterial,
  listCachedMaterials,
  getCachedMaterialById,
} from "../db.js";
import { getOpenAI, MODELS } from "../openai.js";
import { buildMaterialPrompt } from "../prompts/material.js";

export const materialRouter = Router();

// GET /api/material/cache → 過去に生成した教材の一覧（復習用）
materialRouter.get("/cache", (_req, res) => {
  res.json({ items: listCachedMaterials() });
});

// GET /api/material/cache/:id → キャッシュ済み教材を1件取得
materialRouter.get("/cache/:id", (req, res) => {
  const material = getCachedMaterialById(Number(req.params.id));
  if (!material) return res.status(404).json({ error: "見つかりません" });
  res.json({ ...material, cached: true });
});

// POST /api/material
// 入力: { level, theme, forceNew? }
// 1) キャッシュ検索 → ヒットすれば返す（課金なし）
// 2) なければ OpenAI で生成 → キャッシュ保存して返す
materialRouter.post("/", async (req, res) => {
  const { level, theme, forceNew } = req.body ?? {};

  if (!level || !theme) {
    return res.status(400).json({ error: "level と theme は必須です" });
  }

  try {
    // 1) キャッシュ
    if (!forceNew) {
      const cached = findCachedMaterial(level, theme);
      if (cached) {
        return res.json({ ...cached, cached: true });
      }
    }

    // 2) AI生成
    const { system, user } = buildMaterialPrompt(level, theme);
    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: MODELS.text(),
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    const content = completion.choices[0]?.message?.content ?? "{}";
    const material = JSON.parse(content);

    // 3) キャッシュ保存
    const id = saveCachedMaterial(level, theme, material);

    return res.json({ ...material, id, cached: false });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[material] error:", message);
    return res.status(500).json({ error: message });
  }
});
