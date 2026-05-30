import { Router } from "express";
import multer from "multer";
import { toFile } from "openai";
import { getOpenAI, MODELS } from "../openai.js";

export const transcribeRouter = Router();

// 録音はメモリに受ける（最大25MB＝OpenAIの上限相当）
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

// 語単位に正規化（小文字化・記号除去）
function normalize(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

// お手本と文字起こしの語単位diff（SPEC §5。単純な集合ベースで十分）
function diff(reference: string, transcript: string) {
  const ref = normalize(reference);
  const hyp = normalize(transcript);
  const hypSet = new Set(hyp);
  const refSet = new Set(ref);

  const matched = ref.filter((w) => hypSet.has(w));
  const missedWords = [...new Set(ref.filter((w) => !hypSet.has(w)))];
  const extraWords = [...new Set(hyp.filter((w) => !refSet.has(w)))];
  const matchRate = ref.length
    ? Math.round((matched.length / ref.length) * 100)
    : 0;

  return { matchRate, missedWords, extraWords };
}

// 拡張子をmimeから推定（OpenAIはファイル名の拡張子を見るため）
function extFromMime(mime: string | undefined): string {
  if (!mime) return "webm";
  if (mime.includes("webm")) return "webm";
  if (mime.includes("mp4") || mime.includes("m4a")) return "mp4";
  if (mime.includes("mpeg") || mime.includes("mp3")) return "mp3";
  if (mime.includes("wav")) return "wav";
  if (mime.includes("ogg")) return "ogg";
  return "webm";
}

// POST /api/transcribe  (multipart: audio ファイル + referenceText)
// → { transcript, matchRate, missedWords[], extraWords[] }
transcribeRouter.post("/", upload.single("audio"), async (req, res) => {
  const referenceText = req.body?.referenceText;
  if (!req.file) {
    return res.status(400).json({ error: "audio ファイルが必要です" });
  }
  if (!referenceText || typeof referenceText !== "string") {
    return res.status(400).json({ error: "referenceText は必須です" });
  }

  try {
    const openai = getOpenAI();
    const ext = extFromMime(req.file.mimetype);
    const file = await toFile(req.file.buffer, `recording.${ext}`, {
      type: req.file.mimetype || "audio/webm",
    });

    const result = await openai.audio.transcriptions.create({
      model: MODELS.transcribe(),
      file,
      language: "en",
    });

    const transcript = result.text ?? "";
    return res.json({ transcript, ...diff(referenceText, transcript) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[transcribe] error:", message);
    return res.status(500).json({ error: message });
  }
});
