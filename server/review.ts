// 学習ログのレビュー集計（決定論的・無料）。SPEC §4.4。
import { listLogsSince, type LogRecord } from "./db.js";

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

// ローカル日付（YYYY-MM-DD）。ログの date もフロントでローカル日付で記録している。
// クラウドで動かす場合は環境変数 TZ=Asia/Tokyo を設定すること。
function isoOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function computeReviewStats(range: ReviewRange): ReviewStats {
  const days = range === "week" ? 7 : 28;
  const from = isoOffset(days - 1);
  const to = isoOffset(0);
  const logs: LogRecord[] = listLogsSince(from);

  const studyDays = new Set(logs.map((l) => l.date)).size;

  const levelMap = new Map<string, number>();
  const themeMap = new Map<string, number>();
  for (const l of logs) {
    levelMap.set(l.level, (levelMap.get(l.level) ?? 0) + 1);
    themeMap.set(l.theme, (themeMap.get(l.theme) ?? 0) + 1);
  }

  const wpmRows = logs.filter((l) => typeof l.wpm === "number") as (LogRecord & { wpm: number })[];
  const wpmValues = wpmRows.map((l) => l.wpm);

  return {
    range,
    from,
    to,
    studyDays,
    totalSessions: logs.length,
    levelDist: [...levelMap.entries()]
      .map(([level, count]) => ({ level, count }))
      .sort((a, b) => a.level.localeCompare(b.level)),
    themeDist: [...themeMap.entries()]
      .map(([theme, count]) => ({ theme, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    wpm: {
      count: wpmValues.length,
      avg: wpmValues.length ? Math.round(wpmValues.reduce((a, b) => a + b, 0) / wpmValues.length) : null,
      min: wpmValues.length ? Math.min(...wpmValues) : null,
      max: wpmValues.length ? Math.max(...wpmValues) : null,
      series: wpmRows.map((l) => ({ date: l.date, wpm: l.wpm })),
    },
    notesSample: logs
      .map((l) => l.note)
      .filter((n): n is string => Boolean(n && n.trim()))
      .slice(-15),
  };
}
