import "dotenv/config";
import express from "express";
import cors from "cors";
import { materialRouter } from "./routes/material.js";
import { ttsRouter } from "./routes/tts.js";
import { logsRouter } from "./routes/logs.js";
import { correctRouter } from "./routes/correct.js";
import { drillsRouter } from "./routes/drills.js";
import { reviewRouter } from "./routes/review.js";
import { transcribeRouter } from "./routes/transcribe.js";
import "./db.js"; // 起動時にDB初期化

const app = express();
const PORT = Number(process.env.PORT) || 3001;

// ローカル開発用CORS（フロントの開発サーバーから叩けるように）
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// ヘルスチェック（APIキー設定状況も返す）
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, hasApiKey: Boolean(process.env.OPENAI_API_KEY) });
});

app.use("/api/material", materialRouter);
app.use("/api/tts", ttsRouter);
app.use("/api/logs", logsRouter);
app.use("/api/correct", correctRouter);
app.use("/api/drills", drillsRouter);
app.use("/api/review", reviewRouter);
app.use("/api/transcribe", transcribeRouter);

// 0.0.0.0 で待ち受け → 同一LANのスマホからもアクセス可能
app.listen(PORT, "0.0.0.0", () => {
  console.log(`[server] http://localhost:${PORT} で起動しました`);
  if (!process.env.OPENAI_API_KEY) {
    console.warn(
      "[server] 警告: OPENAI_API_KEY が未設定です。.env を作成してキーを記入してください（教材生成・TTSが動きません）。"
    );
  }
});
