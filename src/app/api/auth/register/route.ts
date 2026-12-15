import bcrypt from "bcryptjs";
import { db, ensureSchema } from "@/lib/db";
import { allowedEmail, createSession } from "@/lib/auth";
import { body, err, json, str } from "../../_util";

export async function POST(req: Request) {
  const b = await body(req);
  const email = str(b.email, 120).toLowerCase();
  const password = typeof b.password === "string" ? b.password : "";
  const name = str(b.name, 40);
  const studentId = str(b.studentId, 20);
  const department = str(b.department, 40);
  const phone = str(b.phone, 20);

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err("Email 格式不正確");
  if (!allowedEmail(email)) return err(`只接受 @${process.env.ALLOWED_EMAIL_DOMAIN} 的學校信箱`);
  if (password.length < 8) return err("密碼至少 8 個字元");
  if (!name) return err("請填寫姓名");
  if (!studentId) return err("請填寫學號");

  await ensureSchema();
  const exists = await db()`SELECT 1 FROM users WHERE email = ${email}`;
  if (exists.length) return err("這個 Email 已經註冊過了");

  const hash = await bcrypt.hash(password, 10);
  // 管理員：Email 等於 ADMIN_EMAIL，或系統裡還沒有任何管理員時，第一個註冊的人自動成為管理員
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const [{ count }] = await db()<{ count: number }[]>`SELECT count(*)::int AS count FROM users WHERE role = 'admin'`;
  const role = email === adminEmail || (!adminEmail && count === 0) ? "admin" : "student";
  const [u] = await db()<{ id: number }[]>`
    INSERT INTO users (email, password_hash, name, student_id, department, phone, role)
    VALUES (${email}, ${hash}, ${name}, ${studentId}, ${department || null}, ${phone || null}, ${role})
    RETURNING id`;
  await createSession(u.id);
  return json({ ok: true });
}
