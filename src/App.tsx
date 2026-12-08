import { useEffect, useState } from "react";
import { CEFR_LEVELS } from "./lib/cefr";
import { getThemeHistory, addThemeHistory } from "./lib/themeHistory";
import { ThemeSelector } from "./components/ThemeSelector";
import { InputFlow } from "./pages/InputFlow";
import { OutputFlow } from "./pages/OutputFlow";
import { Drills, type Tool } from "./pages/Drills";
import { Logs } from "./pages/Logs";
import { TodayPanel } from "./components/TodayPanel";

type Tab = "input" | "output" | "drills" | "logs";

const TABS: { key: Tab; icon: string; label: string }[] = [
  { key: "input", icon: "📖", label: "インプット" },
  { key: "output", icon: "✍️", label: "アウトプット" },
  { key: "drills", icon: "🏋️", label: "ドリル" },
  { key: "logs", icon: "📊", label: "ログ" },
];

export default function App() {
  const [tab, setTab] = useState<Tab>("input");
  const [drillTool, setDrillTool] = useState<Tool>("express");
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

      <TodayPanel
        onGoInput={() => setTab("input")}
        onGoOutput={() => setTab("output")}
        onGoPhrases={() => {
          setDrillTool("phrases");
          setTab("drills");
        }}
      />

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
        {TABS.map((t) => (
          <button
            key={t.key}
            className={tab === t.key ? "tab active" : "tab"}
            onClick={() => setTab(t.key)}
          >
            <span className="tab-icon">{t.icon}</span>
            <span className="tab-label">{t.label}</span>
          </button>
        ))}
      </nav>

      {/* ===== 各フロー =====
          タブ切替で破棄せず「隠すだけ」にして、入力内容を保持する。 */}
      <div style={{ display: tab === "input" ? undefined : "none" }}>
        <InputFlow
          level={level}
          theme={theme}
          onThemeUsed={(t) => setHistory(addThemeHistory(t))}
        />
      </div>
      <div style={{ display: tab === "output" ? undefined : "none" }}>
        <OutputFlow level={level} theme={theme} />
      </div>
      <div style={{ display: tab === "drills" ? undefined : "none" }}>
        <Drills level={level} theme={theme} tool={drillTool} onToolChange={setDrillTool} />
      </div>
      <div style={{ display: tab === "logs" ? undefined : "none" }}>
        <Logs level={level} theme={theme} />
      </div>

      <footer>
        <small>※ 教材生成・音声・添削はOpenAI APIを使用します（利用料が発生します）。</small>
      </footer>
    </div>
  );
}
