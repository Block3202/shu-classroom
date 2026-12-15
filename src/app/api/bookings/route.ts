import { currentUser } from "@/lib/auth";
import { db, type BookingRow } from "@/lib/db";
import { BOOKING_COLS, ConflictError, createBookings, describeBooking, roomExists, validateSlot } from "@/lib/bookings";
import { appUrl, sendMail } from "@/lib/mail";
import { body, err, json, str } from "../_util";

// 我的預約
export async function GET() {
  const user = await currentUser();
  if (!user) return err("請先登入", 401);
  const rows = await db().unsafe<BookingRow[]>(
    `SELECT ${BOOKING_COLS} FROM bookings WHERE user_id = $1 ORDER BY date DESC, start_min DESC LIMIT 300`,
    [user.id],
  );
  return json({ bookings: rows });
}

// 送出申請
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return err("請先登入", 401);
  const b = await body(req);

  const bad = validateSlot(b.date, b.start, b.end);
  if (bad) return err(bad);
  const roomIds = Array.isArray(b.roomIds) ? [...new Set(b.roomIds.map(String))] : [];
  if (roomIds.length === 0) return err("請選擇至少一個場地");
  if (roomIds.length > 5) return err("一次最多申請 5 個場地");
  if (!roomIds.every(roomExists)) return err("場地不存在或不開放借用");

  const unit = str(b.unit, 60);
  const purpose = str(b.purpose, 200);
  const attendees = Math.max(1, Math.min(2000, Number(b.attendees) || 1));
  const weeks = b.weekly ? Math.max(2, Math.min(18, Number(b.weeks) || 2)) : 1;
  if (!unit) return err("請填寫使用單位");
  if (!purpose) return err("請填寫使用目的");

  try {
    const created = await createBookings({
      userId: user.id,
      roomIds,
      date: b.date as string,
      start: Number(b.start),
      end: Number(b.end),
      unit,
      purpose,
      attendees,
      note: str(b.note, 500) || undefined,
      weeks,
    });

    const lines = created.map((c) => "・" + describeBooking(c)).join("\n");
    await sendMail(
      user.email,
      "【世新教室借用】已收到你的申請",
      `${user.name} 你好：\n\n我們已收到你的借用申請，審核完成後會再寄信通知你。\n\n${lines}\n\n使用單位：${unit}\n使用目的：${purpose}\n\n查看申請狀態：${appUrl()}/my`,
    );
    if (process.env.ADMIN_NOTIFY_EMAIL)
      await sendMail(
        process.env.ADMIN_NOTIFY_EMAIL,
        `【待審核】${unit} 申請借用 ${created.length} 筆`,
        `申請人：${user.name}（${user.student_id ?? ""} ${user.email}）\n使用單位：${unit}\n目的：${purpose}\n人數：${attendees}\n\n${lines}\n\n前往審核：${appUrl()}/admin`,
      );
    return json({ ok: true, count: created.length });
  } catch (e) {
    if (e instanceof ConflictError) return err("你選的時段無法借用", 409, { conflicts: e.conflicts });
    throw e;
  }
}
