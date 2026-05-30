import { useEffect, useState } from "react";
import { fetchMaterial, saveLog, fetchCachedList, fetchCachedById } from "../lib/api";
import { countWords } from "../lib/cefr";
import type { Material, CachedMaterialMeta } from "../types";
import { AudioButton } from "../components/AudioButton";
import { WpmTimer } from "../components/WpmTimer";
import { StepNav } from "../components/StepNav";
import { RecordEvaluator } from "../components/RecordEvaluator";

interface Props {
  level: string;
  theme: string;
  onThemeUsed: (theme: string) => void;
}

const STEP_TITLES = [
  "予測（Pre-Input）",
  "音声を聞く",
  "黙読＋理解チェック",
  "スラッシュリーディング",
  "発音ポイント",
  "音読（聞き比べ）",
  "再読・再聴",
  "速読（WPM）",
  "シャドーイング",
  "振り返り（Post-Input）",
];

// 再読フラグはlocalStorageに材料タイトル単位で保存
function reReadKey(title: string) {
  return `jibun-eigo:reread:${title}`;
}
function loadReRead(title: string): { next: boolean; day3: boolean } {
  try {
    const raw = localStorage.getItem(reReadKey(title));
    return raw ? JSON.parse(raw) : { next: false, day3: false };
  } catch {
    return { next: false, day3: false };
  }
}

export function InputFlow({ level, theme, onThemeUsed }: Props) {
  const [material, setMaterial] = useState<Material | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);

  // ステップ内の入力
  const [prediction, setPrediction] = useState("");
  const [wpm, setWpm] = useState<number | null>(null);
  const [reRead, setReRead] = useState({ next: false, day3: false });
  const [reflect, setReflect] = useState({ notice: "", good: "", improve: "", retry: "" });
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [cacheList, setCacheList] = useState<CachedMaterialMeta[]>([]);

  // 復習用に過去の教材一覧を読む（生成前画面で使う）
  useEffect(() => {
    if (!material) {
      fetchCachedList().then(setCacheList).catch(() => {});
    }
  }, [material]);

  // 共通: 教材をセットしてステップ1から開始
  function startWith(m: Material) {
    setMaterial(m);
    setStep(0);
    setPrediction("");
    setWpm(null);
    setReflect({ notice: "", good: "", improve: "", retry: "" });
    setSaveMsg(null);
    setReRead(loadReRead(m.title));
  }

  async function startReview(id: number) {
    setError(null);
    setLoading(true);
    try {
      startWith(await fetchCachedById(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "読み込みに失敗しました");
    } finally {
      setLoading(false);
    }
  }

  async function generate(forceNew = false) {
    setError(null);
    setLoading(true);
    setMaterial(null);
    try {
      const m = await fetchMaterial(level, theme, forceNew);
      startWith(m);
      onThemeUsed(theme); // 履歴更新は親に任せる
    } catch (e) {
      setError(e instanceof Error ? e.message : "生成に失敗しました");
    } finally {
      setLoading(false);
    }
  }

  function toggleReRead(which: "next" | "day3") {
    if (!material) return;
    const updated = { ...reRead, [which]: !reRead[which] };
    setReRead(updated);
    try {
      localStorage.setItem(reReadKey(material.title), JSON.stringify(updated));
    } catch {
      // 無視
    }
  }

  async function finish() {
    if (!material) return;
    setSaveMsg(null);
    const note = [
      reflect.notice && `気づき:${reflect.notice}`,
      reflect.good && `良かった点:${reflect.good}`,
      reflect.improve && `改善:${reflect.improve}`,
      reflect.retry && `再挑戦:${reflect.retry}`,
    ]
      .filter(Boolean)
      .join(" / ");
    try {
      await saveLog({
        date: new Date().toISOString().slice(0, 10),
        level,
        theme,
        material: material.title,
        wpm,
        note: note || "インプット完了",
      });
      setSaveMsg("学習ログを保存しました ✓");
    } catch (e) {
      setSaveMsg(e instanceof Error ? e.message : "保存に失敗しました");
    }
  }

  // ===== 生成前の画面 =====
  if (!material) {
    return (
      <section className="card">
        <h2>インプット学習をはじめる</h2>
        <p className="muted">
          現在の設定（レベル <strong>{level}</strong> / テーマ「<strong>{theme}</strong>」）で
          教材を生成し、10ステップの学習を始めます。
        </p>
        <button onClick={() => generate(false)} disabled={loading}>
          {loading ? "生成中…" : "教材を生成して開始"}
        </button>
        {error && <p className="error">⚠ {error}</p>}

        {cacheList.length > 0 && (
          <div className="review-list">
            <h3>復習：過去の教材から選ぶ</h3>
            <p className="muted small">一度生成した教材は再課金なしで読めます。</p>
            <ul className="cache-items">
              {cacheList.map((m) => (
                <li key={m.id}>
                  <button
                    className="cache-item"
                    onClick={() => startReview(m.id)}
                    disabled={loading}
                  >
                    <span className="badge cached">{m.level}</span>
                    <span className="cache-title">{m.title}</span>
                    <span className="muted small">{m.theme} ・ {m.created_at.slice(0, 10)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    );
  }

  const wordCount = countWords(material.script);

  return (
    <>
      <section className="card">
        <div className="material-head">
          <h2>{material.title}</h2>
          <span className={material.cached ? "badge cached" : "badge fresh"}>
            {material.cached ? "キャッシュ" : "新規生成"}
          </span>
        </div>
        <StepNav steps={STEP_TITLES} current={step} onJump={(i) => setStep(Math.max(0, Math.min(STEP_TITLES.length - 1, i)))} />
      </section>

      <section className="card step-body">
        {/* 0. Pre-Input */}
        {step === 0 && (
          <div>
            <h3>タイトルから内容を予測しよう</h3>
            <p className="muted">本文を読む前に。辞書は引かず、まず推測を。</p>
            <p className="title-big">{material.title}</p>
            <textarea
              rows={4}
              placeholder="どんな内容だと思う？／知らなそうな単語の意味を推測してみる"
              value={prediction}
              onChange={(e) => setPrediction(e.target.value)}
            />
          </div>
        )}

        {/* 1. 音声を聞く */}
        {step === 1 && (
          <div>
            <h3>まず音声で聞く（2〜3回）</h3>
            <p className="muted">文字を見ずに、音とリズムをつかむ。</p>
            <div className="material-toolbar">
              <AudioButton text={material.script} label="▶ 全文を聞く" />
              <AudioButton text={material.script} label="🐢 ゆっくり" speed={0.8} />
            </div>
          </div>
        )}

        {/* 2. 黙読＋理解チェック */}
        {step === 2 && (
          <div>
            <h3>スクリプト黙読</h3>
            <p className="script">{material.script}</p>
            {material.glossary?.length > 0 && (
              <details open>
                <summary>語句のヒント（{material.glossary.length}）</summary>
                <ul className="glossary">
                  {material.glossary.map((g, i) => (
                    <li key={i}><strong>{g.word}</strong> — {g.meaning}</li>
                  ))}
                </ul>
              </details>
            )}
            {material.comprehensionQs?.length > 0 && (
              <div className="comp-block">
                <h4>理解チェック</h4>
                <ol className="comp-qs">
                  {material.comprehensionQs.map((q, i) => (
                    <li key={i}>
                      {q.q}
                      <details className="answer"><summary>解答例</summary><span>{q.a}</span></details>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}

        {/* 3. スラッシュリーディング */}
        {step === 3 && (
          <div>
            <h3>スラッシュリーディング</h3>
            <p className="muted">意味のかたまりで区切って、前から理解する。</p>
            <p className="script slashed">{material.slashed || material.script}</p>
          </div>
        )}

        {/* 4. 発音ポイント */}
        {step === 4 && (
          <div>
            <h3>発音ポイント</h3>
            {material.pronunciation?.notes?.length ? (
              <ul>{material.pronunciation.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
            ) : (
              <p className="muted">（この教材には発音メモがありません）</p>
            )}
            <p className="script">{material.script}</p>
            <div className="material-toolbar">
              <AudioButton text={material.script} label="🐢 ゆっくり確認" speed={0.75} />
            </div>
          </div>
        )}

        {/* 5. 音読（聞き比べ） */}
        {step === 5 && (
          <div>
            <h3>音読 → お手本と聞き比べ</h3>
            <p className="muted">自分で声に出して読んだあと、お手本を再生して比べる。</p>
            <p className="script">{material.script}</p>
            <div className="material-toolbar">
              <AudioButton text={material.script} label="▶ お手本を聞く" />
            </div>
            <RecordEvaluator referenceText={material.script} />
          </div>
        )}

        {/* 6. 再読・再聴 */}
        {step === 6 && (
          <div>
            <h3>再読・再聴の予約</h3>
            <p className="muted">記憶の定着には間隔をあけた復習が有効。チェックして自分に約束。</p>
            <label className="check">
              <input type="checkbox" checked={reRead.next} onChange={() => toggleReRead("next")} />
              翌日にもう一度読む・聞く
            </label>
            <label className="check">
              <input type="checkbox" checked={reRead.day3} onChange={() => toggleReRead("day3")} />
              3日後にもう一度読む・聞く
            </label>
          </div>
        )}

        {/* 7. 速読（WPM） */}
        {step === 7 && (
          <div>
            <h3>速読（WPM計測）</h3>
            <p className="muted">スタート→読み終えたらストップ。理解度も入力。</p>
            <WpmTimer wordCount={wordCount} onResult={setWpm} />
          </div>
        )}

        {/* 8. シャドーイング */}
        {step === 8 && (
          <div>
            <h3>シャドーイング</h3>
            <p className="muted">音声を流しながら、少し遅れて影のように追いかけて発話する。</p>
            <div className="material-toolbar">
              <AudioButton text={material.script} label="▶ 通常速度" />
              <AudioButton text={material.script} label="🐢 ゆっくり" speed={0.8} />
            </div>
            <RecordEvaluator referenceText={material.script} />
          </div>
        )}

        {/* 9. Post-Input 振り返り */}
        {step === 9 && (
          <div>
            <h3>振り返り（Post-Input）</h3>
            <p className="muted">「気づき &gt; 完璧」。短くてOK。</p>
            <label className="field">気づいたこと
              <textarea rows={2} value={reflect.notice} onChange={(e) => setReflect({ ...reflect, notice: e.target.value })} />
            </label>
            <label className="field">うまくいった点
              <textarea rows={2} value={reflect.good} onChange={(e) => setReflect({ ...reflect, good: e.target.value })} />
            </label>
            <label className="field">改善したい点
              <textarea rows={2} value={reflect.improve} onChange={(e) => setReflect({ ...reflect, improve: e.target.value })} />
            </label>
            <label className="field">もう一度挑戦したい点
              <textarea rows={2} value={reflect.retry} onChange={(e) => setReflect({ ...reflect, retry: e.target.value })} />
            </label>
            <div className="material-toolbar">
              <button onClick={finish}>学習ログを保存して完了</button>
              {saveMsg && <span className="save-msg">{saveMsg}</span>}
            </div>
            {wpm !== null && <p className="muted small">今回のWPM: {wpm}</p>}
          </div>
        )}
      </section>

      <section className="card">
        <div className="material-toolbar">
          <button className="secondary" onClick={() => generate(true)} disabled={loading}>
            別バージョンを生成
          </button>
          <button className="secondary" onClick={() => setMaterial(null)}>
            教材を選び直す
          </button>
        </div>
      </section>
    </>
  );
}
