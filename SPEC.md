# じぶん英語アプリ — 仕様書（Claude Code 用）

> このファイルは Claude Code に渡す実装仕様書です。
> プロジェクトのルートに `SPEC.md` として置き、Claude Code に
> 「このSPEC.mdに沿ってMVPから順に実装して」と指示してください。

---

## 0. 概要

第二言語習得論（SLA）に基づく自学用の英語学習Webアプリ。
CEFRレベル別に「インプット10ステップ」「アウトプット7ステップ」の
学習フローを提供する。教材（英文）はすべてAIが動的生成し（固定教材は持たない）、
生成物はキャッシュに保存して復習時に再利用する。英文をネイティブ音声で
読み上げ（OpenAI TTS）、音読・シャドーイングを支援する。学習ログを永続化し、
週次・月次の振り返りを行う。

学習者プロフィール（既定値）:
- 日本在住・日本語ネイティブ / 開始 A0〜A1 / 目標 B2
- 用途: 日常会話＋IT業界英語 / 1日10〜30分 / 想定3〜6ヶ月

---

## 1. 技術スタック（確定）

| 層 | 採用 | 補足 |
|----|------|------|
| フロント | React + Vite + TypeScript | SPA。拡張しやすさ重視 |
| スタイル | Tailwind CSS | 任意。素のCSSでも可 |
| バックエンド | Node.js + Express (TypeScript) | APIキーをサーバーで秘匿 |
| TTS | OpenAI TTS API（`/v1/audio/speech`） | **必ずサーバー経由**。キーをフロントに出さない。音声はローカルにキャッシュ |
| 音読評価 | OpenAI 文字起こし（`gpt-4o-mini-transcribe`） | 録音→文字起こし→お手本と比較。サーバー経由 |
| 教材生成 | OpenAI API（chat/completions） | **全教材をAI動的生成**。生成物はキャッシュ保存し復習時に再利用 |
| ログ保存 | SQLite（`better-sqlite3`） | 単一ファイルDB。軽量で永続化可 |
| APIキー管理 | `.env`（`dotenv`） | リポジトリにコミットしない |
| 接続先切替 | フロントの`VITE_API_BASE`環境変数 | ローカル/LAN/デプロイを切替可能に |

> 重要: OpenAI APIキーは**サーバー側の環境変数のみ**で扱う。
> フロントエンドのコードや返却JSONに絶対に含めない。

> 利用形態: 既定は**シングルユーザー**（ログインなし）。
> - ローカル: 自PCで`npm run dev`して使う
> - 同一LAN: スマホから同じWi-Fi経由でPCのローカルIP（例 `http://192.168.x.x:3001`）にアクセス。デプロイ不要
> - 外部デプロイ（任意・後回し可）: 外出先からも使う場合のみ。APIキーが公開サーバーに乗るため、簡易パスワード認証を必ず付ける

---

## 2. ディレクトリ構成（提案）

```
jibun-eigo/
├── SPEC.md
├── .env.example          # キーのテンプレ（実キーは .env に。.env は .gitignore）
├── .gitignore
├── package.json
├── server/
│   ├── index.ts          # Express起動
│   ├── routes/
│   │   ├── tts.ts        # POST /api/tts  → 音声バイナリ返却
│   │   ├── material.ts   # POST /api/material → 教材生成/取得
│   │   └── logs.ts       # GET/POST /api/logs, /api/review
│   ├── db.ts             # SQLite初期化・クエリ（教材キャッシュ含む）
│   └── prompts/          # 教材生成・添削用のシステムプロンプト
├── src/                  # フロント
│   ├── main.tsx
│   ├── App.tsx
│   ├── pages/
│   │   ├── InputFlow.tsx     # インプット10ステップ
│   │   ├── OutputFlow.tsx    # アウトプット7ステップ
│   │   ├── Drills.tsx        # 応用トレーニング
│   │   └── Logs.tsx          # ログ・週次/月次レビュー
│   ├── components/
│   │   ├── AudioButton.tsx   # TTS再生ボタン
│   │   ├── ScriptView.tsx    # スクリプト表示（発音記号・下線等）
│   │   ├── SlashReader.tsx   # スラッシュリーディング表示
│   │   ├── WpmTimer.tsx      # WPM計測
│   │   └── StepNav.tsx       # ステップ進行UI
│   ├── lib/
│   │   ├── api.ts            # バックエンド呼び出し
│   │   └── cefr.ts           # レベル別仕様の定数
│   └── types.ts
└── README.md
```

---

## 3. CEFRレベル別 教材仕様（定数化して `cefr.ts` に持つ）

| Level | 語数 | WPM | 主な文法 | 産出語彙 | 回答言語 |
|-------|------|-----|----------|----------|----------|
| A0 | 80–120 | 80–100 | be動詞・現在形 | 800–1300 | 日本語OK |
| A1 | 100–150 | 90–110 | 未来・過去・助動詞・比較 | 1000–2100 | 日本語OK |
| A2 | ~150 | 100–120 | 現在完了・関係代名詞・if文 | 1000–2000産出 | 日/英OK |
| B1 | ~170 | 120–150 | 受動態・関係副詞・句動詞 | 2000–3000産出 | なるべく英語 |
| B2 | 200+ | 150–200 | 高度な句動詞・イディオム・未来完了 | 3000–5000産出 | 全て英語 |

各レベルにアウトプット型のテンプレ文字列も保持する（例: A2 = `"Japan is ... because ..."`、B2 = `"The person who influenced me the most is ..."`）。

---

## 4. 機能要件

### 4.1 インプット10ステップ（InputFlow）
1. Pre-Input: タイトル提示→内容予測・単語推測の入力欄
2. 音声を聞く: TTSで全文再生（2〜3回想定、リピートボタン）
3. スクリプト黙読: 全文表示＋解説ボックス（3〜4点）＋理解チェック2〜3問
4. スラッシュリーディング: 意味のかたまりで区切り表示（A2はS/V/O/M）
5. 発音ポイント: 内容語に下線、アクセント●、音変化⌒、抑揚↑↓を表示
6. 音読: ユーザーが音読→TTSと聞き比べ（再生ボタン）。**録音して`/api/transcribe`で評価**（一致率・抜けた語を表示）
7. 再読・再聴: 翌日・3日後のリマインド記録（フラグ保存）
8. 速読: WPM計測（タイマー）。`WPM = 語数 ÷ 分 × 理解度%`
9. シャドーイング: 区間ごとTTS再生→追いかけ発話。**録音→評価で自己チェック可**
10. Post-Input: 気づき/うまくいった点/改善点/再挑戦したい点を入力→ログ保存

### 4.2 アウトプット7ステップ（OutputFlow）
1. 概念化: キーワード抽出（入力欄）
2. 文章化: 5文型＋レベル別応用型のガイド表示
3. AI添削: ユーザー英文→OpenAIでレベル別に添削（直した箇所に下線＋解説）
4. 音声化: 添削後の文をTTS再生して音読
5. 独り言トレーニング: お題提示→自由発話（録音は任意/後回し可）
6. オンライン英会話準備: 3Cフレーズ（Clarification/Confirmation/Comprehension）表示
7. メタ認知フィードバック: Pre計画→During→Post振り返りを入力→ログ保存

### 4.3 応用トレーニング（Drills）
- ディクテーション: TTS再生→書き取り→正誤比較
- 4/3/2カウントダウン: 同一トピックを4→3→2分でタイマー
- チャンク10個: 現レベルの定型表現を10個表示（AI生成）
- 単語の9側面（Nation）: カタチ/意味/使い方の3×3で語を提示
- WPM計算機: 語数・分・理解度% → スコア算出
- レベル判定: 入力英文のCEFR推定（OpenAI）
- パラフレーズ: B2向け別表現を3つ生成

### 4.4 学習ログ・レビュー（Logs）
- 今日の記録: 日付/レベル/テーマ/教材/WPM/気づき を1行追加
- テーブル表示（過去分を一覧）＋記録後の短いコメント1行
- 週次レビュー: 直近7日を集計（学習日数・レベル/テーマ分布・WPM推移・頻出課題・次週提案・振り返り質問3つ）
- 月次レビュー: 4週分集計＋CEFR進歩度＋B2まで残り目安

---

## 5. API設計（バックエンド）

### POST `/api/tts`
- 入力: `{ text: string, voice?: string, speed?: number }`
- 処理: OpenAI `/v1/audio/speech`（model例 `gpt-4o-mini-tts` または `tts-1`）を呼び、音声バイナリ（mp3）を返す
- 出力: `audio/mpeg` バイナリ
- 注意: テキスト長の上限を設ける。同一textの音声はサーバー側＋ブラウザ側でキャッシュし、オフラインでも再生できるようにする（§4.1）

### POST `/api/transcribe`（音読評価）
- 入力: `{ audio: <録音バイナリ>, referenceText: string }`
- 処理: OpenAI `gpt-4o-mini-transcribe` で録音を文字起こし → `referenceText`（お手本）と比較
- 出力: `{ transcript, matchRate, missedWords[], extraWords[] }`（一致率・抜けた語・余分な語）
- 補足: 比較は単純な語単位のdiffで十分。発音の厳密判定までは行わない（MVP範囲）

### POST `/api/material`
- 入力: `{ level: string, theme: string, forceNew?: boolean }`
- 処理:
  1. まず `materials_cache` を `(level, theme)` で検索。ヒットすればそれを返す（API課金なし）。
  2. ヒットしない、または `forceNew: true` の場合のみ OpenAI で生成。
  3. 生成時は §3 のレベル仕様（語数・WPM・文法・語彙）を**数値でプロンプトに明記**し、レベルから外れないようにする。
  4. 生成結果は `materials_cache` に自動保存してから返す。
- 出力: `{ title, script, glossary[], comprehensionQs[], slashed[], pronunciation{}, cached: boolean }`
- 補足: 同じ `(level, theme)` で別バリエーションが欲しいときはユーザーが「新しく生成」（`forceNew`）を選べるUIにする。

### POST `/api/correct`
- 入力: `{ level: string, text: string }`
- 出力: `{ corrected: string, diff[], explanations[] }`（レベル別の添削方針を適用）

### GET `/api/logs` / POST `/api/logs`
- 学習ログのCRUD（SQLite）

### GET `/api/review?range=week|month`
- 集計結果を返す

---

## 6. データモデル（SQLite）

```sql
CREATE TABLE logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,          -- ISO日付
  level TEXT NOT NULL,         -- A0..B2
  theme TEXT NOT NULL,
  material TEXT,               -- 教材名/出典
  wpm INTEGER,                 -- 任意
  note TEXT,                   -- 気づき/改善点（1行）
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE materials_cache (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  level TEXT, theme TEXT,
  payload TEXT,                -- 生成済み教材JSON
  created_at TEXT DEFAULT (datetime('now'))
);
```

---

## 7. 学習指導の挙動ルール（プロンプト/UIに反映）

- 励まし・感情コメントは最小限、淡々と進める
- 辞書を引かせず文脈推測を促す（解説は推測の後）
- ミスは優しく、しかしごまかさず指摘
- 完璧主義にさせない（「気づき > 完璧」）
- 「簡単すぎ」→次レベル、「難しすぎ」→下レベルを提案
- 教材生成・添削のシステムプロンプトに、§3のレベル仕様（語数/WPM/文法/語彙）を必ず数値で埋め込む

---

## 8. `.env.example`

```
OPENAI_API_KEY=sk-xxxxxxxx     # 実キーは .env に書く。.env は .gitignore 済み
OPENAI_TTS_MODEL=gpt-4o-mini-tts
OPENAI_TTS_VOICE=alloy
OPENAI_TEXT_MODEL=gpt-4o-mini
OPENAI_TRANSCRIBE_MODEL=gpt-4o-mini-transcribe
PORT=3001

# フロント側（Vite）。接続先を環境で切替
VITE_API_BASE=http://localhost:3001    # LAN利用時は http://192.168.x.x:3001 に変更
```

---

## 9. セキュリティ / 注意

- `.env` は必ず `.gitignore`。`OPENAI_API_KEY` をフロントに渡さない
- TTS/生成APIはレート制限・入力長制限を設ける（コスト暴走防止）
- OpenAI利用料が発生する旨をREADMEに明記
- CORSはローカル開発用に限定設定

---

## 10. 実装順序（MVPから段階的に）

**フェーズ1（MVP / まず動かす）**
1. プロジェクト雛形（Vite + Express の最小構成、`.env`読み込み、SQLite初期化）
2. `POST /api/material` 実装（AI生成＋キャッシュ保存）→ A0「自己紹介」を生成して表示
3. `POST /api/tts` 実装 → 生成された英文に「再生ボタン」を付け、音声が鳴る所まで

**フェーズ2（学習フロー）**
4. InputFlow 10ステップのUI（ステップ送り・WPM計測・理解チェック）
5. OutputFlow 7ステップ＋ `POST /api/correct`（AI添削）

**フェーズ3（拡張）**
6. 教材のレベル/テーマ選択UI＋「新しく生成」ボタン（`forceNew`）。キャッシュ一覧から復習を選べるように
7. Drills（ディクテーション/4-3-2/チャンク/WPM計算/レベル判定/パラフレーズ）
8. 音声のローカルキャッシュ（オフラインでキャッシュ済み教材を再生）

**フェーズ4（記録）**
9. SQLiteログ + 今日の記録UI
10. 週次・月次レビュー集計

**フェーズ5（音読評価 / 最後でよい）**
11. 録音UI＋`POST /api/transcribe`。InputFlowの音読・シャドーイングで一致率と抜けた語を表示
    （完成度が不足なら外部アプリ併用に切替可。必須ではない）

各フェーズ完了時に動作確認してから次へ進むこと。

---

## 11. 受け入れ基準（MVP）

- [ ] `npm run dev` でフロント・サーバーが起動する
- [ ] レベルとテーマ（例: A0 / 自己紹介）を指定するとAIが英文を生成して表示する
- [ ] 同じレベル・テーマを再度開くとキャッシュから即表示される（再課金なし）
- [ ] 再生ボタンでOpenAI TTSの音声が鳴る（キーはサーバーのみ）
- [ ] WPM計測ボタンが動作し数値が出る
- [ ] 1件の学習ログを保存・一覧表示できる
