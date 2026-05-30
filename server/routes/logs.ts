import { Router } from "express";
import { insertLog, listLogs } from "../db.js";

export const logsRouter = Router();

// GET /api/logs → 学習ログ一覧
logsRouter.get("/", (_req, res) => {
  res.json({ logs: listLogs() });
});

// POST /api/logs → 1件追加
logsRouter.post("/", (req, res) => {
  const { date, level, theme, material, wpm, note } = req.body ?? {};

  if (!date || !level || !theme) {
    return res.status(400).json({ error: "date, level, theme は必須です" });
  }

  const id = insertLog({
    date,
    level,
    theme,
    material: material ?? null,
    wpm: typeof wpm === "number" ? wpm : null,
    note: note ?? null,
  });

  return res.json({ id });
});
