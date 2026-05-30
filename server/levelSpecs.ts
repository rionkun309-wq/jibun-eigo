// CEFRレベル別仕様（SPEC §3）。教材生成・添削の両方のプロンプトで使う。

export interface LevelSpec {
  words: string;
  wpm: string;
  grammar: string;
  vocab: string;
  answerLang: string;
}

export const LEVEL_SPECS: Record<string, LevelSpec> = {
  A0: { words: "80-120", wpm: "80-100", grammar: "be動詞・現在形", vocab: "800-1300語", answerLang: "日本語OK" },
  A1: { words: "100-150", wpm: "90-110", grammar: "未来・過去・助動詞・比較", vocab: "1000-2100語", answerLang: "日本語OK" },
  A2: { words: "約150", wpm: "100-120", grammar: "現在完了・関係代名詞・if文", vocab: "1000-2000産出語彙", answerLang: "日/英OK" },
  B1: { words: "約170", wpm: "120-150", grammar: "受動態・関係副詞・句動詞", vocab: "2000-3000産出語彙", answerLang: "なるべく英語" },
  B2: { words: "200以上", wpm: "150-200", grammar: "高度な句動詞・イディオム・未来完了", vocab: "3000-5000産出語彙", answerLang: "全て英語" },
};

export function getLevelSpec(level: string): LevelSpec {
  return LEVEL_SPECS[level] ?? LEVEL_SPECS.A0;
}
