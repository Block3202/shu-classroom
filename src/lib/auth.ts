import { createHash } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { databaseUrl, db, ensureSchema, type UserRow } from "./db";

const COOKIE = "shu_session";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 天

// 簽章金鑰：有設定 AUTH_SECRET 就用它；沒設定時由資料庫連線字串推導（同樣不會公開），部署時可以少設一個變數
function secret() {
  let s = process.env.AUTH_SECRET || "";
  if (s.length < 16) {
    const url = databaseUrl();
    if (!url) throw new Error("AUTH_SECRET 或 DATABASE_URL 尚未設定");
    s = createHash("sha256").update("shu-booking-auth|" + url).digest("hex");
  }
  return new TextEncoder().encode(s);
}

export type SessionUser = Pick<UserRow, "id" | "email" | "name" | "role" | "student_id" | "department" | "phone">;

export async function createSession(userId: number) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const uid = Number(payload.uid);
    if (!uid) return null;
    await ensureSchema();
    const rows = await db()<SessionUser[]>`
      SELECT id, email, name, role, student_id, department, phone FROM users WHERE id = ${uid}`;
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export function allowedEmail(email: string): boolean {
  const domain = process.env.ALLOWED_EMAIL_DOMAIN?.trim().toLowerCase();
  if (!domain) return true;
  return email.toLowerCase().endsWith("@" + domain);
}
