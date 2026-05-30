import { Router } from "express";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";
import { getOpenAI, MODELS } from "../openai.js";

export const ttsRouter = Router();

// 音声キャッシュの保存先（同一textの再生成を避けコスト削減・オフライン再生）
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cacheDir = path.join(__dirname, "cache");
fs.mkdirSync(cacheDir, { recursive: true });

const MAX_TEXT_LEN = 2000; // 入力長の上限（コスト暴走防止）

// POST /api/tts  { text, voice?, speed? } → audio/mpeg バイナリ
ttsRouter.post("/", async (req, res) => {
  const { text, voice, speed } = req.body ?? {};

  if (!text || typeof text !== "string") {
    return res.status(400).json({ error: "text は必須です" });
  }
  if (text.length > MAX_TEXT_LEN) {
    return res
      .status(400)
      .json({ error: `text が長すぎます（最大${MAX_TEXT_LEN}文字）` });
  }

  const usedVoice = voice || MODELS.ttsVoice();
  const usedSpeed = typeof speed === "number" ? speed : 1.0;

  // キャッシュキー
  const key = createHash("sha256")
    .update(`${MODELS.tts()}|${usedVoice}|${usedSpeed}|${text}`)
    .digest("hex");
  const cacheFile = path.join(cacheDir, `${key}.mp3`);

  try {
    let buffer: Buffer;

    if (fs.existsSync(cacheFile)) {
      buffer = fs.readFileSync(cacheFile);
    } else {
      const openai = getOpenAI();
      const response = await openai.audio.speech.create({
        model: MODELS.tts(),
        voice: usedVoice,
        input: text,
        speed: usedSpeed,
      });
      buffer = Buffer.from(await response.arrayBuffer());
      fs.writeFileSync(cacheFile, buffer);
    }

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "public, max-age=31536000");
    return res.send(buffer);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[tts] error:", message);
    return res.status(500).json({ error: message });
  }
});
