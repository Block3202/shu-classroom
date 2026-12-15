import { db, ensureSchema } from "@/lib/db";
import { addDays, isValidDate } from "@/lib/time";
import { classBlocksOn } from "@/lib/timetable";
import { err, json } from "../_util";

// 總表：只回傳場地、時段、使用單位與狀態，不回傳申請人個資
export async function GET(req: Request) {
  const u = new URL(req.url);
  const from = u.searchParams.get("from");
  if (!isValidDate(from)) return err("日期格式錯誤");
  const to = addDays(from, 6);
  await ensureSchema();
  const rows = await db()`
    SELECT id, room_id, to_char(date,'YYYY-MM-DD') AS date, start_min, end_min, unit, status
    FROM bookings
    WHERE date BETWEEN ${from} AND ${to} AND status IN ('pending','approved')
    ORDER BY date, start_min`;
  const classes = Array.from({ length: 7 }, (_, i) => classBlocksOn(addDays(from, i))).flat();
  return json({ from, to, bookings: rows, classes });
}
