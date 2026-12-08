// 間隔復習（spaced repetition）のスケジュール管理。localStorageに保存。
// 教材ごとに「翌日 / 3日後 / 1週間後」の復習予定日を記録し、
// 予定日が来たものを「今日の復習」として提示する。
import { addDaysISO, todayISO } from "./date";
import { notifyDataChanged } from "./events";

export { todayISO };

export type Interval = "next" | "day3" | "week";

export interface ReviewItem {
  materialId?: number; // 教材キャッシュのID（旧データには無い → タイトルで照合）
  title: string;
  level: string;
  theme: string;
  interval: Interval;
  due: string; // YYYY-MM-DD（ローカル日付）
}

export interface MaterialRef {
  id?: number;
  title: string;
  level: string;
  theme: string;
}

const KEY = "jibun-eigo:reviews";
const OFFSETS: Record<Interval, number> = { next: 1, day3: 3, week: 7 };
export const INTERVAL_LABELS: Record<Interval, string> = {
  next: "翌日",
  day3: "3日後",
  week: "1週間後",
};
export const INTERVALS: Interval[] = ["next", "day3", "week"];

// 同じ教材かどうか。IDがあればIDで、なければタイトル＋レベルで判定。
function sameMaterial(r: ReviewItem, m: { id?: number; title: string; level?: string }): boolean {
  if (r.materialId != null && m.id != null) return r.materialId === m.id;
  return r.title === m.title && (m.level == null || r.level === m.level);
}

export function getReviews(): ReviewItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? (list as ReviewItem[]) : [];
  } catch {
    return [];
  }
}

function save(list: ReviewItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // localStorage不可は無視
  }
  notifyDataChanged();
}

export function isScheduled(m: MaterialRef, interval: Interval): boolean {
  return getReviews().some((r) => r.interval === interval && sameMaterial(r, m));
}

export function scheduledMap(m: MaterialRef): Record<Interval, boolean> {
  return {
    next: isScheduled(m, "next"),
    day3: isScheduled(m, "day3"),
    week: isScheduled(m, "week"),
  };
}

// 予定の追加/解除（同じ教材・同じ間隔が既にあれば解除）。更新後の一覧を返す。
export function toggleReview(m: MaterialRef, interval: Interval): ReviewItem[] {
  const list = getReviews();
  const match = (r: ReviewItem) => r.interval === interval && sameMaterial(r, m);
  const next = list.some(match)
    ? list.filter((r) => !match(r))
    : [
        ...list,
        {
          materialId: m.id,
          title: m.title,
          level: m.level,
          theme: m.theme,
          interval,
          due: addDaysISO(OFFSETS[interval]),
        },
      ];
  save(next);
  return next;
}

// 予定日が今日以前（=期限到来・期限切れ）のものを、近い順に返す
export function getDueReviews(): ReviewItem[] {
  const today = todayISO();
  return getReviews()
    .filter((r) => r.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due));
}

// 復習完了 → その予定を削除。更新後の一覧を返す。
export function completeReview(item: ReviewItem): ReviewItem[] {
  const next = getReviews().filter(
    (r) =>
      !(
        r.interval === item.interval &&
        r.title === item.title &&
        r.level === item.level &&
        r.materialId === item.materialId
      )
  );
  save(next);
  return next;
}
