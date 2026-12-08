export interface GlossaryItem {
  word: string;
  meaning: string;
}

export interface ComprehensionQ {
  q: string;
  a: string;
}

export interface Material {
  id?: number; // 教材キャッシュのID
  title: string;
  script: string;
  glossary: GlossaryItem[];
  comprehensionQs: ComprehensionQ[];
  slashed?: string;
  pronunciation?: { notes: string[] };
  cached: boolean;
}

export interface CorrectionChange {
  before: string;
  after: string;
  reason: string;
}

export interface Suggestion {
  text: string; // より自然な別の言い方（英語）
  note: string; // ニュアンス・使いどころの解説
}

export interface Correction {
  corrected: string;
  changes: CorrectionChange[];
  suggestions: Suggestion[];
}

// ===== Drills =====
export interface ChunkItem {
  en: string;
  ja: string;
}
export interface WordAspect {
  category: string;
  points: string[];
}
export interface WordAspects {
  word: string;
  aspects: WordAspect[];
}
export interface Assessment {
  level: string;
  summary: string;
  strengths: string[];
  advice: string[];
}
export interface ParaphraseItem {
  text: string;
  note: string;
}

// 言いたいこと（日本語）→ 英語表現の提案
export interface ExpressionItem {
  text: string;
  note: string;
}

// ===== 音読評価（文字起こし）=====
export interface TranscribeResult {
  transcript: string;
  matchRate: number;
  missedWords: string[];
  extraWords: string[];
}

// ===== レビュー =====
export type ReviewRange = "week" | "month";

export interface ReviewStats {
  range: ReviewRange;
  from: string;
  to: string;
  studyDays: number;
  totalSessions: number;
  levelDist: { level: string; count: number }[];
  themeDist: { theme: string; count: number }[];
  wpm: {
    count: number;
    avg: number | null;
    min: number | null;
    max: number | null;
    series: { date: string; wpm: number }[];
  };
  notesSample: string[];
}

export interface ReviewInsights {
  summary: string;
  frequentIssues: string[];
  nextSuggestions: string[];
  reflectionQuestions: string[];
  cefrProgress?: string;
  b2Estimate?: string;
}

// キャッシュ一覧（復習用）
export interface CachedMaterialMeta {
  id: number;
  level: string;
  theme: string;
  title: string;
  created_at: string;
}

export interface LogRow {
  id: number;
  date: string;
  level: string;
  theme: string;
  material: string | null;
  wpm: number | null;
  note: string | null;
  created_at: string;
}
