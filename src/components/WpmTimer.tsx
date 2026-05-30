import { useState, useRef, useMemo, useEffect } from "react";

interface Props {
  wordCount: number;
  onResult?: (wpm: number) => void;
}

// WPM計測。Start→Stopで経過秒を確定し、理解度%を掛けてスコア算出（SPEC §4.1-8）。
// WPM = 語数 ÷ 分 × 理解度%
// 計測後に理解度を変えても結果が自動で再計算される。
export function WpmTimer({ wordCount, onResult }: Props) {
  const [running, setRunning] = useState(false);
  const [liveElapsed, setLiveElapsed] = useState(0); // 計測中の表示用（秒）
  const [measuredSec, setMeasuredSec] = useState<number | null>(null); // 確定した秒数
  const [comprehension, setComprehension] = useState(100); // 理解度%
  const startRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function start() {
    setMeasuredSec(null);
    setLiveElapsed(0);
    startRef.current = Date.now();
    setRunning(true);
    timerRef.current = setInterval(() => {
      setLiveElapsed((Date.now() - startRef.current) / 1000);
    }, 100);
  }

  function stop() {
    if (timerRef.current) clearInterval(timerRef.current);
    setRunning(false);
    const seconds = (Date.now() - startRef.current) / 1000;
    setMeasuredSec(seconds);
    setLiveElapsed(seconds);
  }

  // 確定秒数・理解度・語数のどれかが変われば自動で再計算
  const wpm = useMemo(() => {
    if (measuredSec === null || measuredSec <= 0) return null;
    const minutes = measuredSec / 60;
    return Math.round((wordCount / minutes) * (comprehension / 100));
  }, [measuredSec, comprehension, wordCount]);

  // 計算結果を親（ログ用）へ反映
  useEffect(() => {
    if (wpm !== null) onResult?.(wpm);
  }, [wpm, onResult]);

  // アンマウント時にタイマー掃除
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const shownElapsed = running ? liveElapsed : measuredSec ?? 0;

  return (
    <div className="wpm-timer">
      <div className="wpm-row">
        <span>語数: <strong>{wordCount}</strong></span>
        <span>経過: <strong>{shownElapsed.toFixed(1)}</strong> 秒</span>
        <label>
          理解度:
          <input
            type="number"
            min={0}
            max={100}
            value={comprehension}
            onChange={(e) => setComprehension(Number(e.target.value))}
            style={{ width: 56, marginLeft: 4 }}
          />
          %
        </label>
      </div>
      <div className="wpm-row">
        {!running ? (
          <button onClick={start}>⏱ 速読スタート</button>
        ) : (
          <button onClick={stop}>⏹ ストップ</button>
        )}
        {wpm !== null && (
          <span className="wpm-result">WPM = <strong>{wpm}</strong></span>
        )}
      </div>
      {wpm !== null && (
        <p className="wpm-hint">
          ※ 理解度を変えると結果が自動で再計算されます
        </p>
      )}
    </div>
  );
}
