import { THEME_SUGGESTIONS, randomTheme } from "../lib/cefr";
import { removeThemeHistory } from "../lib/themeHistory";

interface Props {
  theme: string;
  onChange: (theme: string) => void;
  history: string[];
  onHistoryChange: (history: string[]) => void;
  disabled?: boolean;
}

// レベル横断で使うテーマ選択UI（自由入力＋候補チップ＋おまかせ＋履歴）。
export function ThemeSelector({
  theme,
  onChange,
  history,
  onHistoryChange,
  disabled,
}: Props) {
  return (
    <div className="theme-selector">
      <label>
        テーマ（自由入力もOK）
        <input
          value={theme}
          onChange={(e) => onChange(e.target.value)}
          placeholder="例: 自己紹介 / 下のボタンで選択も可"
          disabled={disabled}
        />
      </label>

      <div className="theme-chips">
        <span className="chips-label">候補:</span>
        {THEME_SUGGESTIONS.map((t) => (
          <button
            key={t}
            className={`chip ${theme === t ? "active" : ""}`}
            onClick={() => onChange(t)}
            disabled={disabled}
          >
            {t}
          </button>
        ))}
        <button
          className="chip random"
          onClick={() => onChange(randomTheme(theme))}
          disabled={disabled}
          title="候補からランダムに選ぶ"
        >
          🎲 おまかせ
        </button>
      </div>

      {history.length > 0 && (
        <div className="theme-chips">
          <span className="chips-label">履歴:</span>
          {history.map((t) => (
            <span key={t} className={`chip history ${theme === t ? "active" : ""}`}>
              <button
                className="chip-main"
                onClick={() => onChange(t)}
                disabled={disabled}
              >
                {t}
              </button>
              <button
                className="chip-del"
                onClick={() => onHistoryChange(removeThemeHistory(t))}
                disabled={disabled}
                title="履歴から削除"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
