import "dotenv/config";
import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { materialRouter } from "./routes/material.js";
import { ttsRouter } from "./routes/tts.js";
import { logsRouter } from "./routes/logs.js";
import { correctRouter } from "./routes/correct.js";
import { drillsRouter } from "./routes/drills.js";
import { reviewRouter } from "./routes/review.js";
import { transcribeRouter } from "./routes/transcribe.js";
import { basicAuth } from "./auth.js";
import "./db.js"; // 起動時にDB初期化

const app = express();
const PORT = Number(process.env.PORT) || 3001;

// 本番モード（NODE_ENV=production）では、ビルド済みフロント（npm run build の出力 dist/）も
// 同じサーバーから配信する。ローカルの npm run dev では従来どおり Vite(5173) が配信。
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, "..", "dist");
const serveFrontend =
  process.env.NODE_ENV === "production" && fs.existsSync(path.join(distDir, "index.html"));

// 公開時のパスワード保護（APP_PASSWORD 未設定なら何もしない）
app.use(basicAuth(process.env.APP_PASSWORD));

// 開発時は別ポート(5173)のフロントから叩くのでCORSを許可。本番は同一オリジンなので不要。
if (!serveFrontend) app.use(cors());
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

if (serveFrontend) {
  app.use(express.static(distDir));
  // /api 以外はすべてフロント（SPA）を返す
  app.get(/^(?!\/api\/).*/, (_req, res) => {
    res.sendFile(path.join(distDir, "index.html"));
  });
}

// 0.0.0.0 で待ち受け → 同一LANのスマホからもアクセス可能
app.listen(PORT, "0.0.0.0", () => {
  console.log(`[server] http://localhost:${PORT} で起動しました`);
  if (serveFrontend) console.log("[server] 本番モード: dist/ のフロントも配信しています");
  if (process.env.APP_PASSWORD) console.log("[server] パスワード保護: 有効");
  if (!process.env.OPENAI_API_KEY) {
    console.warn(
      "[server] 警告: OPENAI_API_KEY が未設定です。.env を作成してキーを記入してください（教材生成・TTSが動きません）。"
    );
  }
});
