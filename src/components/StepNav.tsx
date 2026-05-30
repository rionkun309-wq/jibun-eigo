interface Props {
  steps: string[]; // 各ステップのタイトル
  current: number; // 0始まり
  onJump: (i: number) => void;
}

// ステップ進行UI（ドット＋前後ボタン）。SPEC §2 StepNav。
export function StepNav({ steps, current, onJump }: Props) {
  return (
    <div className="stepnav">
      <div className="stepnav-dots">
        {steps.map((title, i) => (
          <button
            key={i}
            className={`dot ${i === current ? "active" : ""} ${i < current ? "done" : ""}`}
            onClick={() => onJump(i)}
            title={`${i + 1}. ${title}`}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div className="stepnav-bar">
        <button
          className="secondary"
          onClick={() => onJump(current - 1)}
          disabled={current === 0}
        >
          ← 前へ
        </button>
        <span className="stepnav-title">
          STEP {current + 1}/{steps.length}: <strong>{steps[current]}</strong>
        </span>
        <button
          onClick={() => onJump(current + 1)}
          disabled={current === steps.length - 1}
        >
          次へ →
        </button>
      </div>
    </div>
  );
}
