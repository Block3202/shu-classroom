// 建立資料表並建立第一個管理員帳號
// 用法：先在 .env 設好 DATABASE_URL、ADMIN_EMAIL、ADMIN_PASSWORD，再執行 npm run db:setup
import { readFileSync, existsSync } from "node:fs";
import postgres from "postgres";
import bcrypt from "bcryptjs";

for (const f of [".env.local", ".env"]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^"(.*)"$/, "$1");
  }
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("找不到 DATABASE_URL，請先設定 .env");
  process.exit(1);
}
const sql = postgres(url, { ssl: url.includes("sslmode=require") ? "require" : undefined });

await sql.unsafe(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
console.log("✓ 資料表已建立");

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (email && password) {
  const hash = await bcrypt.hash(password, 10);
  await sql`
    INSERT INTO users (email, password_hash, name, role)
    VALUES (${email}, ${hash}, '管理員', 'admin')
    ON CONFLICT (email) DO UPDATE SET role = 'admin'`;
  console.log(`✓ 管理員帳號：${email}`);
}
await sql.end();
