import { useEffect, useState } from "react";
import { CEFR_LEVELS } from "./lib/cefr";
import { getThemeHistory, addThemeHistory } from "./lib/themeHistory";
import { ThemeSelector } from "./components/ThemeSelector";
import { InputFlow } from "./pages/InputFlow";
import { OutputFlow } from "./pages/OutputFlow";
import { Drills } from "./pages/Drills";
import { Logs } from "./pages/Logs";

type Tab = "input" | "output" | "drills" | "logs";

export default function App() {
  const [tab, setTab] = useState<Tab>("input");
  const [level, setLevel] = useState("A0");
  const [theme, setTheme] = useState("自己紹介");
  const [history, setHistory] = useState<string[]>([]);

  const spec = CEFR_LEVELS.find((c) => c.level === level)!;

  useEffect(() => {
    setHistory(getThemeHistory());
  }, []);

  return (
    <div className="container">
      <header>
        <h1>じぶん英語アプリ</h1>
        <p className="subtitle">SLAベースの自学英語学習</p>
      </header>

      {/* ===== 共通設定（レベル・テーマ）===== */}
      <section className="card">
        <div className="controls">
          <label>
            レベル
            <select value={level} onChange={(e) => setLevel(e.target.value)}>
              {CEFR_LEVELS.map((c) => (
                <option key={c.level} value={c.level}>{c.level}</option>
              ))}
            </select>
          </label>
        </div>
        <ThemeSelector
          theme={theme}
          onChange={setTheme}
          history={history}
          onHistoryChange={setHistory}
        />
        <p className="spec-hint">
          {spec.level}: {spec.words}語 / WPM {spec.wpm} / 文法: {spec.grammar} / 解説: {spec.answerLang}
        </p>
      </section>

      {/* ===== タブ ===== */}
      <nav className="tabs">
        <button className={tab === "input" ? "tab active" : "tab"} onClick={() => setTab("input")}>
          📖 インプット
        </button>
        <button className={tab === "output" ? "tab active" : "tab"} onClick={() => setTab("output")}>
          ✍️ アウトプット
        </button>
        <button className={tab === "drills" ? "tab active" : "tab"} onClick={() => setTab("drills")}>
          🏋️ ドリル
        </button>
        <button className={tab === "logs" ? "tab active" : "tab"} onClick={() => setTab("logs")}>
          📊 ログ
        </button>
      </nav>

      {/* ===== 各フロー ===== */}
      {tab === "input" && (
        <InputFlow
          level={level}
          theme={theme}
          onThemeUsed={(t) => setHistory(addThemeHistory(t))}
        />
      )}
      {tab === "output" && <OutputFlow level={level} theme={theme} />}
      {tab === "drills" && <Drills level={level} theme={theme} />}
      {tab === "logs" && <Logs level={level} theme={theme} />}

      <footer>
        <small>※ 教材生成・音声・添削はOpenAI APIを使用します（利用料が発生します）。</small>
      </footer>
    </div>
  );
}
