import { useEffect, useState } from "react";

// 学習データ（ログ・復習予定・マイフレーズ）が変わったことを画面全体に知らせる。
// タブは「隠すだけ」で常にマウントされているので、各画面はこれを見て再読み込みする。
const EVENT = "jibun-eigo:data-changed";

export function notifyDataChanged() {
  window.dispatchEvent(new Event(EVENT));
}

// データが変わるたびに増える番号。useEffect の依存配列に入れて再読み込みに使う。
export function useDataVersion(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(EVENT, bump);
    // 別タブ（ブラウザの）での localStorage 変更にも追従
    window.addEventListener("storage", bump);
    // 開きっぱなしで日付が変わっても「今日」が更新されるよう、画面に戻ったときにも更新
    const onVisible = () => {
      if (document.visibilityState === "visible") bump();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(EVENT, bump);
      window.removeEventListener("storage", bump);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return version;
}
