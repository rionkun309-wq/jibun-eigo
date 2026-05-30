import { useRef, useState } from "react";
import { transcribeAudio } from "../lib/api";
import type { TranscribeResult } from "../types";

interface Props {
  referenceText: string;
}

// 録音 → 文字起こし → お手本と比較して一致率・抜けた語を表示（SPEC §4.1-6/9, §5）。
// 注意: マイク利用(getUserMedia)は localhost か https でのみ動作。
//       LANのIP直アクセス(http)では使えない点に留意。
export function RecordEvaluator({ referenceText }: Props) {
  const [state, setState] = useState<"idle" | "recording" | "processing">("idle");
  const [result, setResult] = useState<TranscribeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const supported =
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof window !== "undefined" &&
    "MediaRecorder" in window;

  async function start() {
    setError(null);
    setResult(null);
    setAudioUrl(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";
      const recorder = mime
        ? new MediaRecorder(stream, { mimeType: mime })
        : new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        // マイクを解放
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        setAudioUrl(URL.createObjectURL(blob));
        setState("processing");
        try {
          setResult(await transcribeAudio(blob, referenceText));
        } catch (e) {
          setError(e instanceof Error ? e.message : "評価に失敗しました");
        } finally {
          setState("idle");
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setState("recording");
    } catch (e) {
      setError(
        e instanceof Error && e.name === "NotAllowedError"
          ? "マイクの使用が許可されませんでした"
          : e instanceof Error
            ? e.message
            : "録音を開始できませんでした"
      );
    }
  }

  function stop() {
    recorderRef.current?.stop();
  }

  if (!supported) {
    return (
      <p className="muted small">
        ※ この環境ではマイク録音が使えません（localhost か https でのみ動作します）。
      </p>
    );
  }

  return (
    <div className="record-eval">
      <div className="material-toolbar">
        {state === "recording" ? (
          <button onClick={stop} className="recording">⏹ 録音停止</button>
        ) : (
          <button onClick={start} disabled={state === "processing"}>
            {state === "processing" ? "評価中…" : "🎤 録音して評価"}
          </button>
        )}
        {state === "recording" && <span className="rec-indicator">● 録音中…</span>}
        {audioUrl && <audio src={audioUrl} controls />}
      </div>

      {error && <p className="error">⚠ {error}</p>}

      {result && (
        <div className="transcribe-result">
          <p className="wpm-result">一致率 <strong>{result.matchRate}%</strong></p>
          <p className="muted small">あなたの発話（文字起こし）:</p>
          <p className="script">{result.transcript || "（聞き取れませんでした）"}</p>

          {result.missedWords.length > 0 && (
            <p>
              <strong>抜けた語:</strong>{" "}
              {result.missedWords.map((w, i) => (
                <span key={i} className="w-miss">{w} </span>
              ))}
            </p>
          )}
          {result.extraWords.length > 0 && (
            <p>
              <strong>余分な語:</strong>{" "}
              <span className="muted">{result.extraWords.join(", ")}</span>
            </p>
          )}
          {result.missedWords.length === 0 && (
            <p className="muted">抜けた語はありません。よく読めています。</p>
          )}
        </div>
      )}
    </div>
  );
}
