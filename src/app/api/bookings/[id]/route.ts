import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { err, json } from "../../_util";

// 申請人取消自己的預約（審核中或已核准、且尚未開始）
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return err("請先登入", 401);
  const { id } = await ctx.params;
  const rows = await db()`
    UPDATE bookings SET status = 'cancelled'
    WHERE id = ${Number(id)} AND user_id = ${user.id} AND status IN ('pending','approved')
      AND date >= (now() AT TIME ZONE 'Asia/Taipei')::date
    RETURNING id`;
  if (!rows.length) return err("無法取消這筆預約", 404);
  return json({ ok: true });
}
