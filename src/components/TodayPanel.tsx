import { useEffect, useState } from "react";
import { fetchLogs } from "../lib/api";
import { addDaysISO, todayISO } from "../lib/date";
import { useDataVersion } from "../lib/events";
import { getDueReviews } from "../lib/reviewSchedule";
import { getDuePhrases } from "../lib/phrasebook";

interface Props {
  onGoInput: () => void;
  onGoOutput: () => void;
  onGoPhrases: () => void;
}

// 連続学習日数。今日まだ学習していなくても、昨日まで続いていれば途切れていない扱い。
function calcStreak(dates: Set<string>): number {
  const now = new Date();
  let offset = dates.has(todayISO()) ? 0 : -1;
  let streak = 0;
  while (dates.has(addDaysISO(offset, now))) {
    streak++;
    offset--;
  }
  return streak;
}

// 画面上部の「今日」パネル：続ける力（streak）と、今日やることを一目で。
export function TodayPanel({ onGoInput, onGoOutput, onGoPhrases }: Props) {
  const version = useDataVersion();
  const [streak, setStreak] = useState(0);
  const [todaySessions, setTodaySessions] = useState(0);
  const [dueMaterials, setDueMaterials] = useState(0);
  const [duePhrases, setDuePhrases] = useState(0);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    setDueMaterials(getDueReviews().length);
    setDuePhrases(getDuePhrases().length);
    fetchLogs()
      .then((logs) => {
        setOffline(false);
        const dates = new Set(logs.map((l) => l.date));
        setStreak(calcStreak(dates));
        setTodaySessions(logs.filter((l) => l.date === todayISO()).length);
      })
      .catch(() => setOffline(true));
  }, [version]);

  const studiedToday = todaySessions > 0;
  const allClear = studiedToday && dueMaterials === 0 && duePhrases === 0;

  return (
    <section className="card today-card">
      <div className="today-stats">
        <div className="today-stat">
          <div className="today-num">🔥 {streak}</div>
          <div className="stat-label">日連続</div>
        </div>
        <div className="today-stat">
          <div className="today-num">{todaySessions}</div>
          <div className="stat-label">今日の学習</div>
        </div>
        <div className="today-stat">
          <div className="today-num">{dueMaterials}</div>
          <div className="stat-label">教材の復習</div>
        </div>
        <div className="today-stat">
          <div className="today-num">{duePhrases}</div>
          <div className="stat-label">フレーズ練習</div>
        </div>
      </div>

      {offline ? (
        <p className="muted small">⚠ サーバーに接続できません（npm run dev が動いているか確認）</p>
      ) : allClear ? (
        <p className="today-msg">🎉 今日のノルマ達成！この調子で明日も続けよう。</p>
      ) : (
        <div className="today-todo">
          <span className="muted small">今日やること:</span>
          {dueMaterials > 0 && (
            <button className="chip" onClick={onGoInput}>📅 教材の復習 {dueMaterials}</button>
          )}
          {duePhrases > 0 && (
            <button className="chip" onClick={onGoPhrases}>📌 フレーズ練習 {duePhrases}</button>
          )}
          {!studiedToday && (
            <>
              <button className="chip" onClick={onGoInput}>📖 インプット1本</button>
              <button className="chip" onClick={onGoOutput}>✍️ アウトプット1本</button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
