// マイフレーズ帳（localStorage）。
// ドリルや添削で出会った「使える表現」を保存し、間隔反復で“言えるか”を練習する。
// SLA的な狙い: 理解した表現（インテイク）を、想起＝産出の練習で使える知識に変える。
import { addDaysISO, todayISO } from "./date";
import { notifyDataChanged } from "./events";

export interface Phrase {
  id: string;
  en: string; // 英語表現（答え）
  cue: string; // 出題に使う日本語（言いたいこと・意味・ニュアンス）
  source: string; // どこで保存したか（言いたいこと/チャンク/パラフレーズ/添削）
  level: string;
  added: string; // YYYY-MM-DD
  stage: number; // 何回連続で言えたか
  due: string; // 次に練習する日 YYYY-MM-DD
}

const KEY = "jibun-eigo:phrases";
// 言えた回数ごとの次回までの日数（1→3→7→14→30日）
const STAGE_DAYS = [1, 3, 7, 14, 30];
export const MASTERED_STAGE = STAGE_DAYS.length;

export function getPhrases(): Phrase[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? (list as Phrase[]) : [];
  } catch {
    return [];
  }
}

function save(list: Phrase[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // 無視
  }
  notifyDataChanged();
}

function normalize(en: string) {
  return en.trim().toLowerCase().replace(/\s+/g, " ");
}

export function hasPhrase(en: string): boolean {
  const n = normalize(en);
  return getPhrases().some((p) => normalize(p.en) === n);
}

export function addPhrase(p: { en: string; cue: string; source: string; level: string }) {
  if (!p.en.trim() || hasPhrase(p.en)) return;
  const today = todayISO();
  save([
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      en: p.en.trim(),
      cue: p.cue.trim(),
      source: p.source,
      level: p.level,
      added: today,
      stage: 0,
      due: today, // 保存したその日から練習できる
    },
    ...getPhrases(),
  ]);
}

export function removePhrase(id: string) {
  save(getPhrases().filter((p) => p.id !== id));
}

// 練習結果を記録。言えた → 間隔を伸ばす / まだ → 最初から（明日もう一度）
export function gradePhrase(id: string, ok: boolean) {
  save(
    getPhrases().map((p) => {
      if (p.id !== id) return p;
      if (!ok) return { ...p, stage: 0, due: addDaysISO(1) };
      const stage = Math.min(p.stage + 1, MASTERED_STAGE);
      return { ...p, stage, due: addDaysISO(STAGE_DAYS[Math.min(p.stage, STAGE_DAYS.length - 1)]) };
    })
  );
}

export function getDuePhrases(): Phrase[] {
  const today = todayISO();
  return getPhrases()
    .filter((p) => p.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due));
}
