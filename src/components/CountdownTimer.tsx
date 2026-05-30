import { useEffect, useRef, useState } from "react";

interface Props {
  minutes: number;
  label: string;
  onDone?: () => void;
}

// カウントダウンタイマー（4-3-2トレーニング用）。SPEC §4.3。
export function CountdownTimer({ minutes, label, onDone }: Props) {
  const [remaining, setRemaining] = useState(minutes * 60); // 秒
  const [running, setRunning] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setRemaining(minutes * 60);
    setRunning(false);
    if (timerRef.current) clearInterval(timerRef.current);
  }, [minutes]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  function start() {
    setRunning(true);
    timerRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setRunning(false);
          onDone?.();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
  }

  function reset() {
    if (timerRef.current) clearInterval(timerRef.current);
    setRunning(false);
    setRemaining(minutes * 60);
  }

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");

  return (
    <div className="countdown">
      <div className="countdown-label">{label}</div>
      <div className={`countdown-time ${remaining === 0 ? "done" : ""}`}>
        {mm}:{ss}
      </div>
      <div className="material-toolbar">
        {!running ? (
          <button onClick={start} disabled={remaining === 0}>▶ スタート</button>
        ) : (
          <button onClick={() => { if (timerRef.current) clearInterval(timerRef.current); setRunning(false); }}>
            ⏸ 一時停止
          </button>
        )}
        <button className="secondary" onClick={reset}>リセット</button>
      </div>
    </div>
  );
}
