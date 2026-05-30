import { useEffect, useState } from "react";
import { fetchLogs, saveLog } from "../lib/api";
import type { LogRow } from "../types";
import { ReviewPanel } from "../components/ReviewPanel";

interface Props {
  level: string;
  theme: string;
}

// 学習ログの一覧表示＋手動での1行記録（SPEC §4.4 のMVP範囲）。
// 週次/月次レビューはフェーズ4で追加予定。
export function Logs({ level, theme }: Props) {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [note, setNote] = useState("");
  const [wpm, setWpm] = useState("");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  async function reload() {
    try {
      setLogs(await fetchLogs());
    } catch {
      // サーバー未起動時などは無視
    }
  }

  useEffect(() => {
    reload();
  }, []);

  async function add() {
    setSaveMsg(null);
    try {
      await saveLog({
        date: new Date().toISOString().slice(0, 10),
        level,
        theme,
        material: null,
        wpm: wpm ? Number(wpm) : null,
        note: note || null,
      });
      setNote("");
      setWpm("");
      setSaveMsg("保存しました ✓");
      reload();
    } catch (e) {
      setSaveMsg(e instanceof Error ? e.message : "保存に失敗しました");
    }
  }

  return (
    <>
    <ReviewPanel />
    <section className="card">
      <h2>学習ログ</h2>

      <div className="controls">
        <span className="muted">
          今日（{new Date().toISOString().slice(0, 10)}）/ {level} / {theme}
        </span>
        <input
          className="note-input"
          placeholder="気づき（1行）"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <input
          style={{ width: 90 }}
          placeholder="WPM"
          value={wpm}
          onChange={(e) => setWpm(e.target.value)}
        />
        <button onClick={add}>記録する</button>
        {saveMsg && <span className="save-msg">{saveMsg}</span>}
      </div>

      {logs.length > 0 ? (
        <table className="logs">
          <thead>
            <tr>
              <th>日付</th><th>Lv</th><th>テーマ</th><th>教材</th><th>WPM</th><th>気づき</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td>{l.date}</td>
                <td>{l.level}</td>
                <td>{l.theme}</td>
                <td>{l.material ?? "-"}</td>
                <td>{l.wpm ?? "-"}</td>
                <td>{l.note ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="muted">まだ記録がありません。学習を進めると貯まっていきます。</p>
      )}
    </section>
    </>
  );
}
