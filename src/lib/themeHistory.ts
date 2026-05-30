// 自分で入力したテーマの履歴を localStorage に保存し、次回から候補に出す。
// 既定の候補（THEME_SUGGESTIONS）と重複するものは履歴に入れない。
import { THEME_SUGGESTIONS } from "./cefr";

const KEY = "jibun-eigo:theme-history";
const MAX = 12;

export function getThemeHistory(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? list.filter((t): t is string => typeof t === "string") : [];
  } catch {
    return [];
  }
}

function save(list: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // localStorage不可（プライベートモード等）は無視
  }
}

// テーマを履歴に追加（新しいものを先頭に・重複排除・既定候補は除外）。更新後の配列を返す。
export function addThemeHistory(theme: string): string[] {
  const t = theme.trim();
  if (!t || THEME_SUGGESTIONS.includes(t)) return getThemeHistory();
  const next = [t, ...getThemeHistory().filter((x) => x !== t)].slice(0, MAX);
  save(next);
  return next;
}

// 履歴から1件削除。更新後の配列を返す。
export function removeThemeHistory(theme: string): string[] {
  const next = getThemeHistory().filter((x) => x !== theme);
  save(next);
  return next;
}
