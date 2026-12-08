import { useEffect, useState } from "react";
import {
  getPhrases,
  getDuePhrases,
  gradePhrase,
  removePhrase,
  MASTERED_STAGE,
  type Phrase,
} from "../lib/phrasebook";
import { useDataVersion } from "../lib/events";
import { AudioButton } from "./AudioButton";

// マイフレーズ練習：日本語を見て英語で言ってみる → 答えを確認 → 自己判定。
export function PhraseReview() {
  const version = useDataVersion();
  const [all, setAll] = useState<Phrase[]>([]);
  const [due, setDue] = useState<Phrase[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [doneCount, setDoneCount] = useState(0);

  useEffect(() => {
    setAll(getPhrases());
    setDue(getDuePhrases());
  }, [version]);

  const current = due[0];

  function grade(ok: boolean) {
    if (!current) return;
    gradePhrase(current.id, ok);
    setRevealed(false);
    setDoneCount((n) => n + 1);
  }

  return (
    <>
      <section className="card">
        <h3>📌 マイフレーズ練習</h3>
        <p className="muted">
          日本語を見て、<strong>声に出して英語で言ってみる</strong>→答えを確認。
          言えた表現は間隔をあけて（1→3→7→14→30日）また出てきます。
        </p>

        {all.length === 0 ? (
          <p className="muted">
            まだフレーズがありません。「言いたいことを英語で」「チャンク10個」「パラフレーズ」「AI添削」で
            <strong>📌 保存</strong>を押すとここに貯まります。
          </p>
        ) : !current ? (
          <p className="done-msg">
            🎉 今日の練習はおわり！{doneCount > 0 && `（${doneCount}問）`}
            次は {nextDueLabel(all)} です。
          </p>
        ) : (
          <div className="flashcard">
            <div className="flash-meta muted small">
              残り {due.length} ・ {current.source} ・ {current.level}
            </div>
            <p className="flash-cue">{current.cue || "（ヒントなし）"}</p>
            {!revealed ? (
              <button onClick={() => setRevealed(true)}>答えを見る</button>
            ) : (
              <>
                <div className="flash-answer">
                  <span>{current.en}</span>
                  <AudioButton text={current.en} label="▶" />
                </div>
                <div className="material-toolbar">
                  <button onClick={() => grade(true)}>⭕ 言えた</button>
                  <button className="secondary" onClick={() => grade(false)}>🔁 まだ</button>
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {all.length > 0 && (
        <section className="card">
          <details>
            <summary>保存したフレーズ一覧（{all.length}）</summary>
            <ul className="phrase-list">
              {all.map((p) => (
                <li key={p.id}>
                  <div className="phrase-en">
                    {p.en}
                    {p.stage >= MASTERED_STAGE && <span className="badge cached">定着</span>}
                  </div>
                  <div className="muted small">
                    {p.cue} ・ 次回 {p.due}
                  </div>
                  <button className="link-danger" onClick={() => removePhrase(p.id)}>
                    削除
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}
    </>
  );
}

function nextDueLabel(all: Phrase[]): string {
  const next = all.map((p) => p.due).sort()[0];
  return next ?? "-";
}
