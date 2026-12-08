import { useState } from "react";
import {
  fetchChunks,
  fetchDictation,
  fetchWordAspects,
  assessLevel,
  fetchParaphrases,
  fetchExpressions,
} from "../lib/api";
import type {
  ChunkItem,
  WordAspects,
  Assessment,
  ParaphraseItem,
  ExpressionItem,
} from "../types";
import { AudioButton } from "../components/AudioButton";
import { CountdownTimer } from "../components/CountdownTimer";
import { SavePhraseButton } from "../components/SavePhraseButton";
import { PhraseReview } from "../components/PhraseReview";

interface Props {
  level: string;
  theme: string;
  tool: Tool;
  onToolChange: (t: Tool) => void;
}

export type Tool =
  | "express"
  | "phrases"
  | "wpm"
  | "countdown"
  | "dictation"
  | "chunks"
  | "assess"
  | "paraphrase"
  | "word";

const TOOLS: { key: Tool; label: string }[] = [
  { key: "express", label: "言いたいことを英語で" },
  { key: "phrases", label: "📌 マイフレーズ" },
  { key: "wpm", label: "WPM計算機" },
  { key: "countdown", label: "4-3-2" },
  { key: "dictation", label: "ディクテーション" },
  { key: "chunks", label: "チャンク10個" },
  { key: "assess", label: "レベル判定" },
  { key: "paraphrase", label: "パラフレーズ" },
  { key: "word", label: "単語の9側面" },
];

// 語単位の正規化（ディクテーション照合用）
function norm(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function Drills({ level, theme, tool, onToolChange: setTool }: Props) {
  return (
    <>
      <section className="card">
        <h2>応用トレーニング（Drills）</h2>
        <div className="subtabs">
          {TOOLS.map((t) => (
            <button
              key={t.key}
              className={`subtab ${tool === t.key ? "active" : ""}`}
              onClick={() => setTool(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {tool === "express" && <ExpressInJapanese level={level} />}
      {tool === "phrases" && <PhraseReview />}
      {tool === "wpm" && <WpmCalculator />}
      {tool === "countdown" && <FourThreeTwo theme={theme} />}
      {tool === "dictation" && <Dictation level={level} theme={theme} />}
      {tool === "chunks" && <Chunks level={level} theme={theme} />}
      {tool === "assess" && <AssessLevel />}
      {tool === "paraphrase" && <Paraphrase level={level} />}
      {tool === "word" && <WordNineAspects level={level} />}
    </>
  );
}

// ===== 1. WPM計算機 =====
function WpmCalculator() {
  const [words, setWords] = useState("");
  const [minutes, setMinutes] = useState("");
  const [comp, setComp] = useState("100");
  const w = Number(words), m = Number(minutes), c = Number(comp);
  const wpm = w > 0 && m > 0 ? Math.round((w / m) * (c / 100)) : null;
  return (
    <section className="card">
      <h3>WPM計算機</h3>
      <p className="muted">WPM = 語数 ÷ 分 × 理解度%</p>
      <div className="controls">
        <label>語数<input value={words} onChange={(e) => setWords(e.target.value)} style={{ width: 90 }} /></label>
        <label>分<input value={minutes} onChange={(e) => setMinutes(e.target.value)} style={{ width: 90 }} /></label>
        <label>理解度%<input value={comp} onChange={(e) => setComp(e.target.value)} style={{ width: 90 }} /></label>
      </div>
      {wpm !== null && <p className="wpm-result">WPM = <strong>{wpm}</strong></p>}
    </section>
  );
}

// ===== 2. 4-3-2カウントダウン =====
function FourThreeTwo({ theme }: { theme: string }) {
  const [round, setRound] = useState<4 | 3 | 2>(4);
  return (
    <section className="card">
      <h3>4-3-2トレーニング</h3>
      <p className="muted">
        同じ話題「{theme}」を 4分→3分→2分 と短くしながら話す。時間を減らすほど流暢さが鍛えられる。
      </p>
      <div className="material-toolbar">
        {[4, 3, 2].map((r) => (
          <button
            key={r}
            className={round === r ? "" : "secondary"}
            onClick={() => setRound(r as 4 | 3 | 2)}
          >
            {r}分
          </button>
        ))}
      </div>
      <CountdownTimer minutes={round} label={`${round}分ラウンド`} />
    </section>
  );
}

// ===== 3. ディクテーション =====
function Dictation({ level, theme }: { level: string; theme: string }) {
  const [sentences, setSentences] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);
  const [input, setInput] = useState("");
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null); setLoading(true); setChecked(false); setInput("");
    try {
      const r = await fetchDictation(level, theme);
      setSentences(r.sentences ?? []);
      setIdx(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "取得に失敗しました");
    } finally {
      setLoading(false);
    }
  }

  const current = sentences[idx];
  const refWords = current ? norm(current) : [];
  const inWords = checked ? norm(input) : [];
  const inSet = new Set(inWords);
  const hit = refWords.filter((rw) => inSet.has(rw)).length;
  const rate = refWords.length ? Math.round((hit / refWords.length) * 100) : 0;

  return (
    <section className="card">
      <h3>ディクテーション</h3>
      <p className="muted">音声を聞いて書き取り、答え合わせ。文字は見ずに耳だけで。</p>
      {sentences.length === 0 ? (
        <button onClick={load} disabled={loading}>{loading ? "生成中…" : "問題を生成"}</button>
      ) : (
        <>
          <div className="material-toolbar">
            <AudioButton text={current} label="▶ 聞く" />
            <AudioButton text={current} label="🐢 ゆっくり" speed={0.8} />
            <span className="muted">{idx + 1} / {sentences.length}</span>
          </div>
          <textarea rows={2} placeholder="聞こえた英文を入力" value={input} onChange={(e) => setInput(e.target.value)} />
          <div className="material-toolbar">
            {!checked ? (
              <button onClick={() => setChecked(true)} disabled={!input.trim()}>答え合わせ</button>
            ) : (
              <span className="wpm-result">一致率 <strong>{rate}%</strong></span>
            )}
            {idx < sentences.length - 1 && (
              <button className="secondary" onClick={() => { setIdx(idx + 1); setInput(""); setChecked(false); }}>
                次の文 →
              </button>
            )}
            <button className="secondary" onClick={load}>新しい問題</button>
          </div>
          {checked && (
            <p className="dictation-answer">
              <strong>正解:</strong>{" "}
              {refWords.map((rw, i) => (
                <span key={i} className={inSet.has(rw) ? "w-hit" : "w-miss"}>
                  {current.split(/\s+/)[i] ?? rw}{" "}
                </span>
              ))}
            </p>
          )}
        </>
      )}
      {error && <p className="error">⚠ {error}</p>}
    </section>
  );
}

// ===== 4. チャンク10個 =====
function Chunks({ level, theme }: { level: string; theme: string }) {
  const [items, setItems] = useState<ChunkItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function load() {
    setError(null); setLoading(true);
    try { setItems((await fetchChunks(level, theme)).items ?? []); }
    catch (e) { setError(e instanceof Error ? e.message : "取得に失敗しました"); }
    finally { setLoading(false); }
  }
  return (
    <section className="card">
      <h3>チャンク10個（{level}）</h3>
      <p className="muted">テーマ「{theme}」に関連する、すぐ使える定型表現。</p>
      <button onClick={load} disabled={loading}>{loading ? "生成中…" : "10個生成"}</button>
      {error && <p className="error">⚠ {error}</p>}
      {items.length > 0 && (
        <ul className="chunk-list">
          {items.map((c, i) => (
            <li key={i}>
              <div className="chunk-en">
                {c.en} <AudioButton text={c.en} label="▶" />
                <SavePhraseButton en={c.en} cue={c.ja} source="チャンク" level={level} />
              </div>
              <div className="muted small">{c.ja}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ===== 5. レベル判定 =====
function AssessLevel() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run() {
    if (!text.trim()) return;
    setError(null); setLoading(true); setResult(null);
    try { setResult(await assessLevel(text)); }
    catch (e) { setError(e instanceof Error ? e.message : "判定に失敗しました"); }
    finally { setLoading(false); }
  }
  return (
    <section className="card">
      <h3>レベル判定（CEFR推定）</h3>
      <p className="muted">自分の書いた英文がどのレベルか、AIに推定してもらう。</p>
      <textarea rows={4} placeholder="判定したい英文を入力" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="material-toolbar">
        <button onClick={run} disabled={loading || !text.trim()}>{loading ? "判定中…" : "レベルを判定"}</button>
      </div>
      {error && <p className="error">⚠ {error}</p>}
      {result && (
        <div className="assess">
          <p className="title-big">推定: {result.level}</p>
          <p>{result.summary}</p>
          {result.strengths?.length > 0 && (
            <><h4>良い点</h4><ul>{result.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul></>
          )}
          {result.advice?.length > 0 && (
            <><h4>次への助言</h4><ul>{result.advice.map((s, i) => <li key={i}>{s}</li>)}</ul></>
          )}
        </div>
      )}
    </section>
  );
}

// ===== 言いたいことを英語で（和文→レベル相応の英語表現）=====
function ExpressInJapanese({ level }: { level: string }) {
  const [text, setText] = useState("");
  const [asked, setAsked] = useState(""); // 提案を出したときの日本語（保存時の出題に使う）
  const [items, setItems] = useState<ExpressionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run() {
    if (!text.trim()) return;
    setError(null); setLoading(true); setItems([]);
    try { setItems((await fetchExpressions(level, text)).items ?? []); setAsked(text.trim()); }
    catch (e) { setError(e instanceof Error ? e.message : "取得に失敗しました"); }
    finally { setLoading(false); }
  }
  return (
    <section className="card">
      <h3>言いたいことを英語で（レベル {level}）</h3>
      <p className="muted">
        言いたい内容を<strong>日本語</strong>で書くと、今のレベルで自然に言える英語表現を3つ提案します。
      </p>
      <textarea
        rows={3}
        placeholder="例: 週末は家でゆっくり過ごしたいな"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="material-toolbar">
        <button onClick={run} disabled={loading || !text.trim()}>
          {loading ? "考え中…" : "英語表現を提案"}
        </button>
      </div>
      {error && <p className="error">⚠ {error}</p>}
      {items.length > 0 && (
        <p className="muted small">
          気に入った表現は <strong>📌 保存</strong> → 「マイフレーズ」で、日本語を見て言えるか練習できます。
        </p>
      )}
      {items.length > 0 && (
        <ul className="suggest-list">
          {items.map((it, i) => (
            <li key={i}>
              <div className="suggest-head">
                <span className="suggest-text">{it.text}</span>
                <AudioButton text={it.text} label="▶" />
                <SavePhraseButton en={it.text} cue={`${asked}（${it.note}）`} source="言いたいこと" level={level} />
              </div>
              <div className="reason">{it.note}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ===== 6. パラフレーズ =====
function Paraphrase({ level }: { level: string }) {
  const [text, setText] = useState("");
  const [items, setItems] = useState<ParaphraseItem[]>([]);
  const [asked, setAsked] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run() {
    if (!text.trim()) return;
    setError(null); setLoading(true); setItems([]);
    try { setItems((await fetchParaphrases(level, text)).items ?? []); setAsked(text.trim()); }
    catch (e) { setError(e instanceof Error ? e.message : "取得に失敗しました"); }
    finally { setLoading(false); }
  }
  return (
    <section className="card">
      <h3>パラフレーズ（別の言い方を3つ）</h3>
      <textarea rows={3} placeholder="言い換えたい英文を入力" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="material-toolbar">
        <button onClick={run} disabled={loading || !text.trim()}>{loading ? "生成中…" : "3つ生成"}</button>
      </div>
      {error && <p className="error">⚠ {error}</p>}
      {items.length > 0 && (
        <ul className="suggest-list">
          {items.map((p, i) => (
            <li key={i}>
              <div className="suggest-head">
                <span className="suggest-text">{p.text}</span>
                <AudioButton text={p.text} label="▶" />
                <SavePhraseButton en={p.text} cue={`「${asked}」を言い換えると？（${p.note}）`} source="パラフレーズ" level={level} />
              </div>
              <div className="reason">{p.note}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ===== 7. 単語の9側面（Nation）=====
function WordNineAspects({ level }: { level: string }) {
  const [word, setWord] = useState("");
  const [result, setResult] = useState<WordAspects | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run() {
    if (!word.trim()) return;
    setError(null); setLoading(true); setResult(null);
    try { setResult(await fetchWordAspects(level, word.trim())); }
    catch (e) { setError(e instanceof Error ? e.message : "取得に失敗しました"); }
    finally { setLoading(false); }
  }
  return (
    <section className="card">
      <h3>単語の9側面（Nation）</h3>
      <p className="muted">1語を「形・意味・使い方」の3×3で多角的に知る。</p>
      <div className="controls">
        <input placeholder="調べたい単語（英語）" value={word} onChange={(e) => setWord(e.target.value)} />
        <AudioButton text={word} label="▶ 発音" />
        <button onClick={run} disabled={loading || !word.trim()}>{loading ? "生成中…" : "9側面を見る"}</button>
      </div>
      {error && <p className="error">⚠ {error}</p>}
      {result && (
        <div className="aspects">
          {result.aspects.map((a, i) => (
            <div key={i} className="aspect-card">
              <h4>{a.category}</h4>
              <ul>{a.points.map((p, j) => <li key={j}>{p}</li>)}</ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
