// レビューのAI考察プロンプト（SPEC §4.4）。集計統計を渡し、頻出課題・提案・振り返り質問を生成。
import type { ReviewStats } from "../review.js";

export function buildReviewInsightsPrompt(stats: ReviewStats) {
  const isMonth = stats.range === "month";
  const rangeLabel = isMonth ? "月次（直近4週間）" : "週次（直近7日）";

  const system = `あなたは第二言語習得論(SLA)に基づく英語学習コーチです。学習者の学習ログ集計を見て、${rangeLabel}の振り返りを行います。
方針(§7): 励ましは最小限・淡々と。完璧主義にさせない。ミスはごまかさず、しかし優しく。
学習者: 日本語ネイティブ、開始A0〜A1、目標B2、日常会話＋IT業界英語。

必ず次のJSONだけを返す（前後に説明やコードフェンスを付けない）:
{
  "summary": "今期の学習傾向を2〜3文で（日本語）",
  "frequentIssues": ["気づき/メモから読み取れる頻出課題を1〜3個（日本語）"],
  "nextSuggestions": ["次の期間の具体的な提案を2〜3個（日本語）"],
  "reflectionQuestions": ["振り返りを促す質問をちょうど3個（日本語）"]${isMonth ? `,
  "cefrProgress": "現状のCEFR到達度の見立てを1〜2文（日本語）",
  "b2Estimate": "目標B2まであとどれくらいかの目安を1文（日本語）"` : ""}
}`;

  const user = `学習ログ集計(${stats.from}〜${stats.to}):
- 学習日数: ${stats.studyDays}日 / 総セッション: ${stats.totalSessions}
- レベル分布: ${stats.levelDist.map((d) => `${d.level}:${d.count}`).join(", ") || "なし"}
- テーマ分布: ${stats.themeDist.map((d) => `${d.theme}:${d.count}`).join(", ") || "なし"}
- WPM: 件数${stats.wpm.count} 平均${stats.wpm.avg ?? "-"} 最小${stats.wpm.min ?? "-"} 最大${stats.wpm.max ?? "-"}
- 学習メモ抜粋: ${stats.notesSample.length ? stats.notesSample.map((n) => `「${n}」`).join(" / ") : "なし"}

この集計をもとに振り返りを作成してください。データが少ない場合はその前提で簡潔に。`;

  return { system, user };
}
