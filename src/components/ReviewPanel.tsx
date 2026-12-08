import { useEffect, useState } from "react";
import { fetchReview, fetchReviewInsights } from "../lib/api";
import type { ReviewRange, ReviewStats, ReviewInsights } from "../types";
import { useDataVersion } from "../lib/events";

// 週次・月次レビュー（SPEC §4.4）。統計は無料・即時、AI考察はボタン押下時のみ。
export function ReviewPanel() {
  const [range, setRange] = useState<ReviewRange>("week");
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [insights, setInsights] = useState<ReviewInsights | null>(null);
  const [loadingIns, setLoadingIns] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 期間切替時は考察をリセット。ログ追加時は統計だけ取り直す。
  useEffect(() => {
    setInsights(null);
    setError(null);
  }, [range]);

  const dataVersion = useDataVersion();
  useEffect(() => {
    fetchReview(range).then(setStats).catch(() => setStats(null));
  }, [range, dataVersion]);

  async function getInsights() {
    setError(null);
    setLoadingIns(true);
    setInsights(null);
    try {
      setInsights(await fetchReviewInsights(range));
    } catch (e) {
      setError(e instanceof Error ? e.message : "考察の生成に失敗しました");
    } finally {
      setLoadingIns(false);
    }
  }

  const maxTheme = stats ? Math.max(1, ...stats.themeDist.map((t) => t.count)) : 1;

  return (
    <section className="card">
      <div className="material-head">
        <h2>振り返りレビュー</h2>
        <div className="material-toolbar">
          <button className={range === "week" ? "" : "secondary"} onClick={() => setRange("week")}>週次</button>
          <button className={range === "month" ? "" : "secondary"} onClick={() => setRange("month")}>月次</button>
        </div>
      </div>

      {!stats || stats.totalSessions === 0 ? (
        <p className="muted">この期間（{stats?.from}〜{stats?.to}）の学習ログはまだありません。</p>
      ) : (
        <>
          <p className="muted small">{stats.from} 〜 {stats.to}</p>

          {/* サマリー数値 */}
          <div className="stat-row">
            <div className="stat-box"><div className="stat-num">{stats.studyDays}</div><div className="stat-label">学習日数</div></div>
            <div className="stat-box"><div className="stat-num">{stats.totalSessions}</div><div className="stat-label">セッション</div></div>
            <div className="stat-box"><div className="stat-num">{stats.wpm.avg ?? "-"}</div><div className="stat-label">平均WPM</div></div>
            <div className="stat-box"><div className="stat-num">{stats.wpm.max ?? "-"}</div><div className="stat-label">最高WPM</div></div>
          </div>

          {/* レベル分布 */}
          <h4>レベル分布</h4>
          <div className="chips-label">
            {stats.levelDist.map((d) => (
              <span key={d.level} className="badge cached" style={{ marginRight: 6 }}>
                {d.level}: {d.count}
              </span>
            ))}
          </div>

          {/* テーマ分布（簡易バー） */}
          <h4>テーマ分布</h4>
          <div className="theme-bars">
            {stats.themeDist.map((t) => (
              <div key={t.theme} className="theme-bar-row">
                <span className="theme-bar-label">{t.theme}</span>
                <span className="theme-bar" style={{ width: `${(t.count / maxTheme) * 100}%` }} />
                <span className="theme-bar-count">{t.count}</span>
              </div>
            ))}
          </div>

          {/* WPM推移 */}
          {stats.wpm.series.length > 0 && (
            <>
              <h4>WPM推移</h4>
              <div className="wpm-trend">
                {stats.wpm.series.map((p, i) => (
                  <span key={i} className="wpm-point" title={`${p.date}: ${p.wpm}`}>
                    {p.date.slice(5)}:<strong>{p.wpm}</strong>
                  </span>
                ))}
              </div>
            </>
          )}

          {/* AI考察 */}
          <div className="material-toolbar" style={{ marginTop: 16 }}>
            <button onClick={getInsights} disabled={loadingIns}>
              {loadingIns ? "考察中…" : "🤖 AIに振り返ってもらう"}
            </button>
            <span className="muted small">※ ここだけOpenAI課金あり</span>
          </div>
          {error && <p className="error">⚠ {error}</p>}

          {insights && (
            <div className="insights">
              <h4>傾向</h4>
              <p>{insights.summary}</p>

              {insights.frequentIssues?.length > 0 && (
                <><h4>頻出課題</h4><ul>{insights.frequentIssues.map((s, i) => <li key={i}>{s}</li>)}</ul></>
              )}
              {insights.nextSuggestions?.length > 0 && (
                <><h4>次への提案</h4><ul>{insights.nextSuggestions.map((s, i) => <li key={i}>{s}</li>)}</ul></>
              )}
              {insights.reflectionQuestions?.length > 0 && (
                <><h4>振り返りの問い</h4><ol>{insights.reflectionQuestions.map((s, i) => <li key={i}>{s}</li>)}</ol></>
              )}
              {insights.cefrProgress && (
                <><h4>CEFR到達度</h4><p>{insights.cefrProgress}</p></>
              )}
              {insights.b2Estimate && (
                <p className="b2-estimate">🎯 {insights.b2Estimate}</p>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
