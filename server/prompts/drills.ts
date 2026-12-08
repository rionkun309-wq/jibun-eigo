// 応用トレーニング（Drills, SPEC §4.3）用のプロンプト群。
// レベル仕様(§3)を埋め込み、レベルから外れないようにする（§7）。
import { getLevelSpec } from "../levelSpecs.js";

// チャンク10個: 現レベルの定型表現
export function buildChunksPrompt(level: string, theme?: string) {
  const spec = getLevelSpec(level);
  const system = `あなたはCEFR ${level} の英語学習者向けに、すぐ使える定型表現（チャンク）を提示します。
- 文法/語彙レベル: ${spec.grammar} / ${spec.vocab} を超えない。
- ${theme ? `テーマ「${theme}」に関連した` : "日常会話＋IT業界で使える"}表現を選ぶ。
必ず次のJSONだけ返す:
{ "items": [ { "en": "英語の定型表現", "ja": "日本語の意味" } ] }
itemsはちょうど10個。`;
  return { system, user: "チャンクを10個出してください。" };
}

// ディクテーション: 短文を複数（書き取り用）
export function buildDictationPrompt(level: string, theme?: string) {
  const spec = getLevelSpec(level);
  const system = `あなたはCEFR ${level} 向けのディクテーション（書き取り）用の短文を作ります。
- 1文あたり ${level === "A0" || level === "A1" ? "5〜10語" : "8〜14語"} 程度。
- 文法/語彙: ${spec.grammar} / ${spec.vocab} を超えない。
- ${theme ? `テーマ「${theme}」に関連。` : "日常的な内容。"}
必ず次のJSONだけ返す:
{ "sentences": [ "英文1", "英文2", ... ] }
sentencesはちょうど5文。`;
  return { system, user: "ディクテーション用の短文を5つ作ってください。" };
}

// 単語の9側面（Nation）: Form / Meaning / Use の3カテゴリ×3観点
export function buildWordPrompt(level: string, word: string) {
  const spec = getLevelSpec(level);
  const system = `あなたは語彙指導の専門家です。Nationの「単語を知る9側面」に基づき、語を多角的に説明します。
学習者レベルCEFR ${level}（解説言語: ${spec.answerLang}）。
3カテゴリ（Form=形, Meaning=意味, Use=使い方）それぞれに3つの観点を挙げる。
- Form: 発音/つづり/語の構成
- Meaning: 中心的な意味/概念やイメージ/関連語・コロケーション
- Use: 文法的な使い方/よく使う組み合わせ/使う場面や制約
必ず次のJSONだけ返す:
{
  "word": "対象語",
  "aspects": [
    { "category": "Form（形）", "points": ["観点1", "観点2", "観点3"] },
    { "category": "Meaning（意味）", "points": ["観点1", "観点2", "観点3"] },
    { "category": "Use（使い方）", "points": ["観点1", "観点2", "観点3"] }
  ]
}`;
  return { system, user: `語「${word}」を9側面で説明してください。` };
}

// レベル判定: 入力英文のCEFR推定
export function buildAssessPrompt(text: string) {
  const system = `あなたはCEFR判定の専門家です。学習者が書いた英文のCEFRレベル(A0/A1/A2/B1/B2/C1)を推定します。
判断材料: 文法の幅・正確さ、語彙の難度、文の複雑さ、つながりの自然さ。
必ず次のJSONだけ返す:
{
  "level": "推定CEFR",
  "summary": "判定理由を日本語で2〜3文",
  "strengths": ["良い点を日本語で1〜2個"],
  "advice": ["次のレベルに上がるための助言を日本語で1〜2個"]
}`;
  return { system, user: `次の英文のレベルを判定してください:\n"""\n${text}\n"""` };
}

// 言いたいこと（日本語）→ レベル相応の自然な英語表現を提案
export function buildExpressPrompt(level: string, text: string) {
  const spec = getLevelSpec(level);
  const system = `あなたは翻訳と英語表現の専門家で、日本語ネイティブのCEFR ${level} 学習者を手伝います。

# タスク（厳守）
ユーザーが書いた日本語の「言いたいこと」を、**意味を変えずに**英語にします。
- 必ず入力された日本語と同じ意味にすること。意味の違う新しい例文を作ってはいけない。
- 同じ意味を保ったまま、表現・フォーマルさ・ニュアンスの異なる言い方を3つ出す。
- 文法・語彙は CEFR ${level}（${spec.grammar} / ${spec.vocab}）を大きく超えない、学習者が実際に口に出して使える自然な英語にする。
- note（解説）は日本語で、ニュアンスや使う場面を簡潔に。

# 出力
必ず次のJSONだけ返す（前後に説明を付けない）:
{ "items": [ { "text": "英語の表現", "note": "ニュアンス・使う場面（日本語）" } ] }
itemsはちょうど3個。`;
  const user = `次の日本語を、意味を変えずに英語にしてください:\n「${text}」`;
  return { system, user };
}

// パラフレーズ: 別表現を3つ（SPEC §4.3, B2向けだが全レベル対応）
export function buildParaphrasePrompt(level: string, text: string) {
  const spec = getLevelSpec(level);
  const system = `あなたはCEFR ${level} の学習者に、同じ意味の別の言い方（パラフレーズ）を示します。
- 文法/語彙: ${spec.grammar} / ${spec.vocab} を大きく超えない範囲で、より自然・多様な表現を出す。
- 解説言語: ${spec.answerLang}。
必ず次のJSONだけ返す:
{ "items": [ { "text": "別の言い方（英語）", "note": "ニュアンスの違いの解説" } ] }
itemsはちょうど3個。`;
  return { system, user: `次を言い換えてください:\n"""\n${text}\n"""` };
}
