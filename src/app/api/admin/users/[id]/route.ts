import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { body, err, json } from "../../../_util";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await currentUser();
  if (admin?.role !== "admin") return err("沒有權限", 403);
  const { id } = await ctx.params;
  const b = await body(req);
  const role = b.role === "admin" ? "admin" : b.role === "student" ? "student" : null;
  if (!role) return err("role 錯誤");
  if (Number(id) === admin.id && role !== "admin") return err("不能移除自己的管理員權限");
  await db()`UPDATE users SET role = ${role} WHERE id = ${Number(id)}`;
  return json({ ok: true });
}
