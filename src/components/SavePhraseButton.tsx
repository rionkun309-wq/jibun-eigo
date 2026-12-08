import { useEffect, useState } from "react";
import { addPhrase, hasPhrase } from "../lib/phrasebook";
import { useDataVersion } from "../lib/events";

interface Props {
  en: string;
  cue: string; // 練習のときに出す日本語
  source: string;
  level: string;
}

// 表現を「マイフレーズ」に保存するボタン。保存済みなら ✓ 表示。
export function SavePhraseButton({ en, cue, source, level }: Props) {
  const version = useDataVersion();
  const [saved, setSaved] = useState(() => hasPhrase(en));
  useEffect(() => setSaved(hasPhrase(en)), [en, version]);

  return (
    <button
      type="button"
      className="save-phrase"
      disabled={saved}
      title={saved ? "マイフレーズに保存済み" : "マイフレーズに保存して、あとで言えるか練習する"}
      onClick={() => {
        addPhrase({ en, cue, source, level });
        setSaved(true);
      }}
    >
      {saved ? "✓ 保存済み" : "📌 保存"}
    </button>
  );
}
