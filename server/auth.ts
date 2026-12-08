import type { RequestHandler } from "express";
import { timingSafeEqual } from "node:crypto";

// 簡易パスワード認証（HTTP Basic認証）。
// 環境変数 APP_PASSWORD が設定されているときだけ有効（ローカル開発では無効のまま）。
// ブラウザ標準のログイン画面が出て、一度入れればそのタブの間は自動で送られる。
// ユーザー名は何でもよく、パスワードだけを照合する。
export function basicAuth(password: string | undefined): RequestHandler {
  if (!password) return (_req, _res, next) => next();

  const expected = Buffer.from(password);

  return (req, res, next) => {
    // ホスティングの死活監視用にヘルスチェックだけは素通し
    if (req.path === "/api/health") return next();

    const header = req.headers.authorization ?? "";
    if (header.startsWith("Basic ")) {
      const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
      const given = Buffer.from(decoded.slice(decoded.indexOf(":") + 1));
      if (given.length === expected.length && timingSafeEqual(given, expected)) {
        return next();
      }
    }
    res.setHeader("WWW-Authenticate", 'Basic realm="jibun-eigo", charset="UTF-8"');
    res.status(401).send("パスワードが必要です");
  };
}
