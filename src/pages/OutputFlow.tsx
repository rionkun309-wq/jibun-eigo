import { useState } from "react";
import { correctText, saveLog } from "../lib/api";
import { CEFR_LEVELS } from "../lib/cefr";
import type { Correction } from "../types";
import { AudioButton } from "../components/AudioButton";
import { StepNav } from "../components/StepNav";
import { SavePhraseButton } from "../components/SavePhraseButton";
import { todayISO } from "../lib/date";

interface Props {
  level: string;
  theme: string;
}

const STEP_TITLES = [
  "概念化",
  "文章化",
  "AI添削",
  "音声化",
  "独り言トレーニング",
  "英会話準備（3C）",
  "メタ認知",
];

// 5文型ガイド（SPEC §4.2-2）
const FIVE_PATTERNS = [
  "SV（主語＋動詞）: I run.",
  "SVC（〜は…だ）: She is happy.",
  "SVO（〜を…する）: I like coffee.",
  "SVOO（〜に〜を）: He gave me a book.",
  "SVOC（〜を…にする）: We call him Ken.",
];

// 3Cフレーズ（SPEC §4.2-6）
const THREE_C = {
  Clarification: ["Could you say that again, please?", "What do you mean by ~?"],
  Confirmation: ["So you mean ~, right?", "Let me make sure I understand ~."],
  Comprehension: ["Does that make sense?", "Am I understanding correctly?"],
};

export function OutputFlow({ level, theme }: Props) {
  const [step, setStep] = useState(0);
  const [keywords, setKeywords] = useState("");
  const [draft, setDraft] = useState("");
  const [correction, setCorrection] = useState<Correction | null>(null);
  const [correcting, setCorrecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [monologue, setMonologue] = useState("");
  const [meta, setMeta] = useState({ pre: "", during: "", post: "" });
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const spec = CEFR_LEVELS.find((c) => c.level === level)!;

  async function runCorrect() {
    if (!draft.trim()) return;
    setError(null);
    setCorrecting(true);
    setCorrection(null);
    try {
      setCorrection(await correctText(level, draft));
    } catch (e) {
      setError(e instanceof Error ? e.message : "添削に失敗しました");
    } finally {
      setCorrecting(false);
    }
  }

  async function finish() {
    setSaveMsg(null);
    const note = [
      meta.pre && `計画:${meta.pre}`,
      meta.during && `実行:${meta.during}`,
      meta.post && `振り返り:${meta.post}`,
    ]
      .filter(Boolean)
      .join(" / ");
    try {
      await saveLog({
        date: todayISO(),
        level,
        theme,
        material: correction?.corrected?.slice(0, 60) ?? "アウトプット",
        wpm: null,
        note: note || "アウトプット完了",
      });
      setSaveMsg("学習ログを保存しました ✓");
    } catch (e) {
      setSaveMsg(e instanceof Error ? e.message : "保存に失敗しました");
    }
  }

  return (
    <>
      <section className="card">
        <h2>アウトプット学習（テーマ: {theme}）</h2>
        <StepNav steps={STEP_TITLES} current={step} onJump={(i) => setStep(Math.max(0, Math.min(STEP_TITLES.length - 1, i)))} />
      </section>

      <section className="card step-body">
        {/* 0. 概念化 */}
        {step === 0 && (
          <div>
            <h3>概念化：言いたいことのキーワードを出す</h3>
            <p className="muted">まず日本語でOK。話したい中身のキーワードを並べる。</p>
            <textarea rows={4} placeholder="例: 自己紹介 / IT / 好きな言語 Python / 在宅勤務"
              value={keywords} onChange={(e) => setKeywords(e.target.value)} />
          </div>
        )}

        {/* 1. 文章化 */}
        {step === 1 && (
          <div>
            <h3>文章化：英文を書く</h3>
            <details open>
              <summary>5文型ガイド</summary>
              <ul>{FIVE_PATTERNS.map((p, i) => <li key={i}>{p}</li>)}</ul>
            </details>
            <p className="muted small">
              {level} 応用型テンプレ: <code>{spec.outputTemplate}</code>
            </p>
            {keywords && <p className="muted small">あなたのキーワード: {keywords}</p>}
            <textarea rows={5} placeholder="ここに英語で書く"
              value={draft} onChange={(e) => setDraft(e.target.value)} />
          </div>
        )}

        {/* 2. AI添削 */}
        {step === 2 && (
          <div>
            <h3>AI添削（レベル {level}）</h3>
            <textarea rows={5} value={draft} onChange={(e) => setDraft(e.target.value)}
              placeholder="添削したい英文（前のステップの続き）" />
            <div className="material-toolbar">
              <button onClick={runCorrect} disabled={correcting || !draft.trim()}>
                {correcting ? "添削中…" : "AIに添削してもらう"}
              </button>
            </div>
            {error && <p className="error">⚠ {error}</p>}
            {correction && (
              <div className="correction">
                <h4>添削後</h4>
                <p className="script corrected-text">{correction.corrected}</p>
                {correction.changes.length > 0 ? (
                  <>
                    <h4>🔧 直した箇所（必須・{correction.changes.length}）</h4>
                    <ul className="changes">
                      {correction.changes.map((c, i) => (
                        <li key={i}>
                          <span className="before">{c.before}</span>
                          <span className="arrow"> → </span>
                          <span className="after">{c.after}</span>
                          <div className="reason">{c.reason}</div>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="muted">🔧 文法・語法の誤りはありませんでした。よく書けています。</p>
                )}

                {correction.suggestions.length > 0 && (
                  <div className="suggestions">
                    <h4>💡 もっと自然な言い方（任意）</h4>
                    <p className="muted small">
                      ※ 間違いではありません。今のレベルで使えそうなものだけ取り入れればOK。
                    </p>
                    <ul className="suggest-list">
                      {correction.suggestions.map((s, i) => (
                        <li key={i}>
                          <div className="suggest-head">
                            <span className="suggest-text">{s.text}</span>
                            <AudioButton text={s.text} label="▶" />
                            <SavePhraseButton en={s.text} cue={s.note} source="添削" level={level} />
                          </div>
                          <div className="reason">{s.note}</div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 3. 音声化 */}
        {step === 3 && (
          <div>
            <h3>音声化：正しい文を音読</h3>
            {correction ? (
              <>
                <p className="script">{correction.corrected}</p>
                <div className="material-toolbar">
                  <AudioButton text={correction.corrected} label="▶ お手本を聞く" />
                  <AudioButton text={correction.corrected} label="🐢 ゆっくり" speed={0.8} />
                </div>
              </>
            ) : (
              <p className="muted">先にステップ3「AI添削」で英文を添削してください。</p>
            )}
          </div>
        )}

        {/* 4. 独り言トレーニング */}
        {step === 4 && (
          <div>
            <h3>独り言トレーニング</h3>
            <p className="muted">お題について、声に出して自由に話す（録音は任意）。</p>
            <p className="title-big">お題: {theme} について1分話す</p>
            <textarea rows={4} placeholder="話したことのメモ（任意）"
              value={monologue} onChange={(e) => setMonologue(e.target.value)} />
          </div>
        )}

        {/* 5. 英会話準備（3C） */}
        {step === 5 && (
          <div>
            <h3>オンライン英会話の準備（3Cフレーズ）</h3>
            <p className="muted">聞き取れない時・確認したい時に使う定型表現。</p>
            {Object.entries(THREE_C).map(([cat, phrases]) => (
              <div key={cat} className="threec">
                <strong>{cat}</strong>
                <ul>{phrases.map((p, i) => (
                  <li key={i}>
                    {p} <AudioButton text={p} label="▶" />
                  </li>
                ))}</ul>
              </div>
            ))}
          </div>
        )}

        {/* 6. メタ認知 */}
        {step === 6 && (
          <div>
            <h3>メタ認知フィードバック</h3>
            <label className="field">Pre（話す前の計画）
              <textarea rows={2} value={meta.pre} onChange={(e) => setMeta({ ...meta, pre: e.target.value })} />
            </label>
            <label className="field">During（話している間に気づいたこと）
              <textarea rows={2} value={meta.during} onChange={(e) => setMeta({ ...meta, during: e.target.value })} />
            </label>
            <label className="field">Post（終わってからの振り返り）
              <textarea rows={2} value={meta.post} onChange={(e) => setMeta({ ...meta, post: e.target.value })} />
            </label>
            <div className="material-toolbar">
              <button onClick={finish}>学習ログを保存して完了</button>
              {saveMsg && <span className="save-msg">{saveMsg}</span>}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
