// CEFRレベル別仕様（SPEC §3）。UI表示と既定値に使う。

export interface CefrSpec {
  level: string;
  words: string;
  wpm: string;
  grammar: string;
  vocab: string;
  answerLang: string;
  // アウトプット型テンプレ（SPEC §3 末尾）
  outputTemplate: string;
}

export const CEFR_LEVELS: CefrSpec[] = [
  {
    level: "A0",
    words: "80–120",
    wpm: "80–100",
    grammar: "be動詞・現在形",
    vocab: "800–1300",
    answerLang: "日本語OK",
    outputTemplate: "I am ... . I like ... .",
  },
  {
    level: "A1",
    words: "100–150",
    wpm: "90–110",
    grammar: "未来・過去・助動詞・比較",
    vocab: "1000–2100",
    answerLang: "日本語OK",
    outputTemplate: "Yesterday I ... . Tomorrow I will ... .",
  },
  {
    level: "A2",
    words: "~150",
    wpm: "100–120",
    grammar: "現在完了・関係代名詞・if文",
    vocab: "1000–2000産出",
    answerLang: "日/英OK",
    outputTemplate: "Japan is ... because ... .",
  },
  {
    level: "B1",
    words: "~170",
    wpm: "120–150",
    grammar: "受動態・関係副詞・句動詞",
    vocab: "2000–3000産出",
    answerLang: "なるべく英語",
    outputTemplate: "One thing I have learned is that ... .",
  },
  {
    level: "B2",
    words: "200+",
    wpm: "150–200",
    grammar: "高度な句動詞・イディオム・未来完了",
    vocab: "3000–5000産出",
    answerLang: "全て英語",
    outputTemplate: "The person who influenced me the most is ... .",
  },
];

// テーマ候補（日常会話＋IT業界英語）
export const THEME_SUGGESTIONS = [
  "自己紹介",
  "私の一日",
  "好きな食べ物",
  "週末の予定",
  "私の仕事（IT）",
  "好きな技術・ツール",
  "リモートワーク",
  "最近読んだ記事",
];

// 候補からランダムに1つ選ぶ（おまかせテーマ用）。
// 直前と同じものは避ける。
export function randomTheme(exclude?: string): string {
  const pool = THEME_SUGGESTIONS.filter((t) => t !== exclude);
  const list = pool.length > 0 ? pool : THEME_SUGGESTIONS;
  return list[Math.floor(Math.random() * list.length)];
}

// 英文の語数をざっくり数える（WPM計算用）
export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
