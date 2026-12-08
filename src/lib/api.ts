import type {
  Material,
  LogRow,
  Correction,
  ChunkItem,
  WordAspects,
  Assessment,
  ParaphraseItem,
  ExpressionItem,
  CachedMaterialMeta,
  ReviewRange,
  ReviewStats,
  ReviewInsights,
  TranscribeResult,
} from "../types";
import { notifyDataChanged } from "./events";

// 接続先（環境で切替）。
// - 開発時: 別ポートのサーバー（VITE_API_BASE、未設定なら http://localhost:3001）
// - 本番ビルド: 同じサーバーがフロントも配信するので常に同一オリジン（""）
const API_BASE = import.meta.env.PROD
  ? ""
  : import.meta.env.VITE_API_BASE || "http://localhost:3001";

async function asJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) msg = data.error;
    } catch {
      // JSONでないエラーはそのまま
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

// 教材生成/取得
export async function fetchMaterial(
  level: string,
  theme: string,
  forceNew = false
): Promise<Material> {
  const res = await fetch(`${API_BASE}/api/material`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ level, theme, forceNew }),
  });
  return asJson<Material>(res);
}

// TTS音声を取得して再生可能なURLにする
export async function fetchTtsUrl(text: string, speed = 1.0): Promise<string> {
  const res = await fetch(`${API_BASE}/api/tts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, speed }),
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) msg = data.error;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

// AI添削
export async function correctText(
  level: string,
  text: string
): Promise<Correction> {
  const res = await fetch(`${API_BASE}/api/correct`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ level, text }),
  });
  return asJson<Correction>(res);
}

// ===== Drills =====
async function postDrill<T>(body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${API_BASE}/api/drills`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return asJson<T>(res);
}

export function fetchChunks(level: string, theme?: string) {
  return postDrill<{ items: ChunkItem[] }>({ kind: "chunks", level, theme });
}
export function fetchDictation(level: string, theme?: string) {
  return postDrill<{ sentences: string[] }>({ kind: "dictation", level, theme });
}
export function fetchWordAspects(level: string, word: string) {
  return postDrill<WordAspects>({ kind: "word", level, word });
}
export function assessLevel(text: string) {
  return postDrill<Assessment>({ kind: "assess", text });
}
export function fetchParaphrases(level: string, text: string) {
  return postDrill<{ items: ParaphraseItem[] }>({ kind: "paraphrase", level, text });
}
export function fetchExpressions(level: string, text: string) {
  return postDrill<{ items: ExpressionItem[] }>({ kind: "express", level, text });
}

// ===== 復習: キャッシュ一覧 =====
export async function fetchCachedList(): Promise<CachedMaterialMeta[]> {
  const res = await fetch(`${API_BASE}/api/material/cache`);
  const data = await asJson<{ items: CachedMaterialMeta[] }>(res);
  return data.items;
}
export async function fetchCachedById(id: number): Promise<Material> {
  const res = await fetch(`${API_BASE}/api/material/cache/${id}`);
  return asJson<Material>(res);
}

// ===== 音読評価 =====
export async function transcribeAudio(
  audio: Blob,
  referenceText: string
): Promise<TranscribeResult> {
  const form = new FormData();
  // 拡張子はBlobのtypeに合わせる（webm/mp4等）
  const ext = audio.type.includes("mp4") ? "mp4" : "webm";
  form.append("audio", audio, `recording.${ext}`);
  form.append("referenceText", referenceText);
  const res = await fetch(`${API_BASE}/api/transcribe`, {
    method: "POST",
    body: form, // Content-Typeはブラウザが自動設定（boundary付き）
  });
  return asJson<TranscribeResult>(res);
}

// ===== レビュー =====
export async function fetchReview(range: ReviewRange): Promise<ReviewStats> {
  const res = await fetch(`${API_BASE}/api/review?range=${range}`);
  return asJson<ReviewStats>(res);
}

export async function fetchReviewInsights(range: ReviewRange): Promise<ReviewInsights> {
  const res = await fetch(`${API_BASE}/api/review/insights`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ range }),
  });
  return asJson<ReviewInsights>(res);
}

// 学習ログ
export async function fetchLogs(): Promise<LogRow[]> {
  const res = await fetch(`${API_BASE}/api/logs`);
  const data = await asJson<{ logs: LogRow[] }>(res);
  return data.logs;
}

export interface NewLog {
  date: string;
  level: string;
  theme: string;
  material?: string | null;
  wpm?: number | null;
  note?: string | null;
}

export async function saveLog(log: NewLog): Promise<number> {
  const res = await fetch(`${API_BASE}/api/logs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(log),
  });
  const data = await asJson<{ id: number }>(res);
  notifyDataChanged(); // ログ画面・今日パネルを再読み込みさせる
  return data.id;
}
