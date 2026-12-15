import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { describeBooking, STATUS_LABEL } from "@/lib/bookings";
import { appUrl, sendMail } from "@/lib/mail";
import { body, err, json, str } from "../../../_util";

// 審核：action = approve | reject，applySeries = true 時同一批申請一起處理
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await currentUser();
  if (admin?.role !== "admin") return err("沒有權限", 403);
  const { id } = await ctx.params;
  const b = await body(req);
  const status = b.action === "approve" ? "approved" : b.action === "reject" ? "rejected" : null;
  if (!status) return err("action 必須是 approve 或 reject");
  const note = str(b.note, 300) || null;

  const [target] = await db()<{ series_id: string | null }[]>`SELECT series_id FROM bookings WHERE id = ${Number(id)}`;
  if (!target) return err("找不到這筆預約", 404);

  const updated = await db()<
    { id: number; room_id: string; date: string; start_min: number; end_min: number; email: string; name: string; unit: string }[]
  >`
    UPDATE bookings b SET status = ${status}, admin_note = ${note}, reviewed_by = ${admin.id}, reviewed_at = now()
    FROM users u
    WHERE u.id = b.user_id AND b.status = 'pending'
      AND ${b.applySeries && target.series_id ? db()`b.series_id = ${target.series_id}` : db()`b.id = ${Number(id)}`}
    RETURNING b.id, b.room_id, to_char(b.date,'YYYY-MM-DD') AS date, b.start_min, b.end_min, u.email, u.name, b.unit`;

  if (!updated.length) return err("這筆預約已經審核過了", 409);

  const first = updated[0];
  const lines = updated.map((r) => "・" + describeBooking(r)).join("\n");
  await sendMail(
    first.email,
    `【世新教室借用】申請${STATUS_LABEL[status]}`,
    `${first.name} 你好：\n\n你為「${first.unit}」送出的借用申請${status === "approved" ? "已經核准" : "未獲核准"}。\n\n${lines}\n${note ? `\n管理員備註：${note}\n` : ""}\n查看所有申請：${appUrl()}/my`,
  );
  return json({ ok: true, count: updated.length });
}
