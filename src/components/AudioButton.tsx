import { useState, useRef } from "react";
import { fetchTtsUrl } from "../lib/api";

interface Props {
  text: string;
  label?: string;
  speed?: number;
}

// TTS再生ボタン。初回クリックでサーバーから音声を取得し、以降は再利用。
export function AudioButton({ text, label = "▶ 再生", speed = 1.0 }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const urlRef = useRef<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  async function play() {
    setError(null);
    try {
      if (!urlRef.current) {
        setLoading(true);
        urlRef.current = await fetchTtsUrl(text, speed);
        setLoading(false);
      }
      if (!audioRef.current) {
        audioRef.current = new Audio(urlRef.current);
      }
      audioRef.current.currentTime = 0;
      await audioRef.current.play();
    } catch (e) {
      setLoading(false);
      setError(e instanceof Error ? e.message : "再生に失敗しました");
    }
  }

  return (
    <span className="audio-btn">
      <button onClick={play} disabled={loading || !text}>
        {loading ? "読込中…" : label}
      </button>
      {error && <span className="error-inline"> {error}</span>}
    </span>
  );
}
