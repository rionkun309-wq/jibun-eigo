import OpenAI from "openai";

// OpenAIクライアントはサーバー側のみで初期化（APIキーをフロントに出さない）。
// キー未設定でもサーバー自体は起動できるよう、呼び出し時にチェックする。
let client: OpenAI | null = null;

export function getOpenAI(): OpenAI {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error(
      "OPENAI_API_KEY が未設定です。.env.example を .env にコピーしてキーを記入してください。"
    );
  }
  if (!client) {
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
}

export const MODELS = {
  text: () => process.env.OPENAI_TEXT_MODEL || "gpt-4o-mini",
  tts: () => process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts",
  ttsVoice: () => process.env.OPENAI_TTS_VOICE || "alloy",
  transcribe: () =>
    process.env.OPENAI_TRANSCRIBE_MODEL || "gpt-4o-mini-transcribe",
};
