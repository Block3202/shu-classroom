import bcrypt from "bcryptjs";
import { db, ensureSchema, type UserRow } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { body, err, json, str } from "../../_util";

export async function POST(req: Request) {
  const b = await body(req);
  const email = str(b.email, 120).toLowerCase();
  const password = typeof b.password === "string" ? b.password : "";
  await ensureSchema();
  const [u] = await db()<UserRow[]>`SELECT * FROM users WHERE email = ${email}`;
  if (!u || !(await bcrypt.compare(password, u.password_hash))) return err("Email 或密碼錯誤", 401);
  await createSession(u.id);
  return json({ ok: true, role: u.role });
}
