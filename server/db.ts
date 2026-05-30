import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import path from "node:path";

// DBファイルはプロジェクトルートの jibun-eigo.db に置く（.gitignore済み）
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, "..", "jibun-eigo.db");

export const db = new DatabaseSync(dbPath);

// テーブル初期化（SPEC §6）
db.exec(`
  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    level TEXT NOT NULL,
    theme TEXT NOT NULL,
    material TEXT,
    wpm INTEGER,
    note TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS materials_cache (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    level TEXT,
    theme TEXT,
    payload TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

// ===== 教材キャッシュ =====
export function findCachedMaterial(level: string, theme: string) {
  const row = db
    .prepare(
      "SELECT payload FROM materials_cache WHERE level = ? AND theme = ? ORDER BY id DESC LIMIT 1"
    )
    .get(level, theme) as { payload: string } | undefined;
  return row ? JSON.parse(row.payload) : null;
}

export function saveCachedMaterial(level: string, theme: string, payload: unknown) {
  db.prepare(
    "INSERT INTO materials_cache (level, theme, payload) VALUES (?, ?, ?)"
  ).run(level, theme, JSON.stringify(payload));
}

// キャッシュ一覧（復習用）。本文は含めず見出しだけ返す。
export function listCachedMaterials() {
  const rows = db
    .prepare(
      "SELECT id, level, theme, payload, created_at FROM materials_cache ORDER BY id DESC LIMIT 100"
    )
    .all() as { id: number; level: string; theme: string; payload: string; created_at: string }[];
  return rows.map((r) => {
    let title = r.theme;
    try {
      title = JSON.parse(r.payload).title ?? r.theme;
    } catch {
      // payloadが壊れていてもthemeで代替
    }
    return { id: r.id, level: r.level, theme: r.theme, title, created_at: r.created_at };
  });
}

export function getCachedMaterialById(id: number) {
  const row = db
    .prepare("SELECT payload FROM materials_cache WHERE id = ?")
    .get(id) as { payload: string } | undefined;
  return row ? JSON.parse(row.payload) : null;
}

// ===== 学習ログ =====
export interface LogInput {
  date: string;
  level: string;
  theme: string;
  material?: string | null;
  wpm?: number | null;
  note?: string | null;
}

export function insertLog(log: LogInput) {
  const info = db
    .prepare(
      "INSERT INTO logs (date, level, theme, material, wpm, note) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(
      log.date,
      log.level,
      log.theme,
      log.material ?? null,
      log.wpm ?? null,
      log.note ?? null
    );
  return Number(info.lastInsertRowid);
}

export function listLogs() {
  return db
    .prepare("SELECT * FROM logs ORDER BY id DESC LIMIT 200")
    .all();
}

export interface LogRecord {
  id: number;
  date: string;
  level: string;
  theme: string;
  material: string | null;
  wpm: number | null;
  note: string | null;
  created_at: string;
}

// 指定日(ISO 'YYYY-MM-DD')以降のログを古い順に取得（レビュー集計用）
export function listLogsSince(cutoff: string): LogRecord[] {
  return db
    .prepare("SELECT * FROM logs WHERE date >= ? ORDER BY date ASC, id ASC")
    .all(cutoff) as unknown as LogRecord[];
}
