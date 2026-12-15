import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { err, json } from "../../_util";

export async function GET() {
  const user = await currentUser();
  if (user?.role !== "admin") return err("沒有權限", 403);
  const rows = await db()`
    SELECT id, email, name, student_id, department, role, created_at FROM users ORDER BY created_at DESC LIMIT 1000`;
  return json({ users: rows });
}
