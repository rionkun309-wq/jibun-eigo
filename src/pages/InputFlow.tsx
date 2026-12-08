import { useEffect, useState } from "react";
import { fetchMaterial, saveLog, fetchCachedList, fetchCachedById } from "../lib/api";
import { countWords } from "../lib/cefr";
import type { Material, CachedMaterialMeta } from "../types";
import { AudioButton } from "../components/AudioButton";
import { WpmTimer } from "../components/WpmTimer";
import { StepNav } from "../components/StepNav";
import { RecordEvaluator } from "../components/RecordEvaluator";
import {
  INTERVALS,
  INTERVAL_LABELS,
  scheduledMap,
  toggleReview,
  getDueReviews,
  completeReview,
  todayISO,
  type ReviewItem,
  type MaterialRef,
} from "../lib/reviewSchedule";
import { useDataVersion } from "../lib/events";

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

export function InputFlow({ level, theme, onThemeUsed }: Props) {
  const [material, setMaterial] = useState<Material | null>(null);
  // 教材のレベル・テーマは「開いた時点」のものを保持（上の設定を後から変えてもズレない）
  const [materialRef, setMaterialRef] = useState<MaterialRef | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);

  // ステップ内の入力
  const [prediction, setPrediction] = useState("");
  const [wpm, setWpm] = useState<number | null>(null);
  const [scheduled, setScheduled] = useState({ next: false, day3: false, week: false });
  const [reflect, setReflect] = useState({ notice: "", good: "", improve: "", retry: "" });
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [cacheList, setCacheList] = useState<CachedMaterialMeta[]>([]);
  const [dueReviews, setDueReviews] = useState<ReviewItem[]>([]);
  const dataVersion = useDataVersion();

  // 復習用に過去の教材一覧・今日の復習予定を読む（生成前画面で使う）
  useEffect(() => {
    if (!material) {
      fetchCachedList().then(setCacheList).catch(() => {});
      setDueReviews(getDueReviews());
    }
  }, [material, dataVersion]);

  // 共通: 教材をセットしてステップ1から開始
  function startWith(m: Material, ref: Omit<MaterialRef, "title" | "id">) {
    const r: MaterialRef = { id: m.id, title: m.title, ...ref };
    setMaterial(m);
    setMaterialRef(r);
    setStep(0);
    setPrediction("");
    setWpm(null);
    setReflect({ notice: "", good: "", improve: "", retry: "" });
    setSaveMsg(null);
    setScheduled(scheduledMap(r));
  }

  // 過去の教材を開く。成功したら true。
  async function startReview(meta: CachedMaterialMeta): Promise<boolean> {
    setError(null);
    setLoading(true);
    try {
      const m = await fetchCachedById(meta.id);
      startWith({ ...m, id: meta.id }, { level: meta.level, theme: meta.theme });
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "読み込みに失敗しました");
      return false;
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
      startWith(m, { level, theme });
      onThemeUsed(theme); // 履歴更新は親に任せる
    } catch (e) {
      setError(e instanceof Error ? e.message : "生成に失敗しました");
    } finally {
      setLoading(false);
    }
  }

  // 復習予定のチェック切替（翌日/3日後/1週間後）
  function handleToggleReview(interval: (typeof INTERVALS)[number]) {
    if (!materialRef) return;
    toggleReview(materialRef, interval);
    setScheduled(scheduledMap(materialRef));
  }

  // 「今日の復習」から教材を開いて開始。IDがあればIDで、旧データはタイトルで照合。
  async function startDueReview(item: ReviewItem) {
    let list = cacheList;
    if (list.length === 0) {
      try {
        list = await fetchCachedList();
        setCacheList(list);
      } catch {
        // 下でエラー表示
      }
    }
    const hit =
      item.materialId != null
        ? list.find((c) => c.id === item.materialId)
        : list.find((c) => c.title === item.title && c.level === item.level);
    if (!hit) {
      setError("この教材のキャッシュが見つかりませんでした（「スキップ」で予定から外せます）");
      return;
    }
    // 教材を開けたときだけ予定から外す（失敗時は残す）
    if (await startReview(hit)) completeReview(item);
  }

  function dismissDue(item: ReviewItem) {
    completeReview(item);
    setDueReviews(getDueReviews());
  }

  async function finish() {
    if (!material || !materialRef) return;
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
        date: todayISO(),
        level: materialRef.level,
        theme: materialRef.theme,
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
    const today = todayISO();
    return (
      <>
      {dueReviews.length > 0 && (
        <section className="card due-card">
          <h2>📅 今日の復習（{dueReviews.length}）</h2>
          <p className="muted small">予定日が来た教材です。間隔をあけた復習で記憶を定着させましょう。</p>
          <ul className="cache-items">
            {dueReviews.map((r) => (
              <li key={`${r.materialId ?? r.title}-${r.interval}`}>
                <div className="due-item">
                  <span className="badge cached">{r.level}</span>
                  <span className="cache-title">{r.title}</span>
                  <span className="muted small">
                    {INTERVAL_LABELS[r.interval]}の復習
                    {r.due < today ? "（期限切れ）" : r.due === today ? "（今日）" : ""}
                  </span>
                  <span className="due-actions">
                    <button onClick={() => startDueReview(r)} disabled={loading}>復習する</button>
                    <button className="secondary" onClick={() => dismissDue(r)} disabled={loading}>スキップ</button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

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
                    onClick={() => startReview(m)}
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
      </>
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
            <p className="muted">
              記憶の定着には間隔をあけた復習が有効。チェックすると復習予定日が記録され、
              その日が来たら「インプット」画面の冒頭に「📅 今日の復習」として出ます。
            </p>
            {INTERVALS.map((iv) => (
              <label className="check" key={iv}>
                <input
                  type="checkbox"
                  checked={scheduled[iv]}
                  onChange={() => handleToggleReview(iv)}
                />
                {INTERVAL_LABELS[iv]}にもう一度読む・聞く
              </label>
            ))}
          </div>
        )}

        {/* 7. 速読（WPM） */}
        {step === 7 && (
          <div>
            <h3>速読（WPM計測）</h3>
            <p className="muted">スタート→下の英文を読み切ったらストップ。理解度も入力。</p>
            <WpmTimer wordCount={wordCount} onResult={setWpm} />
            <p className="script">{material.script}</p>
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
