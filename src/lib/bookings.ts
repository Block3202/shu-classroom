import { randomUUID } from "node:crypto";
import { db, ensureSchema, type BookingRow } from "./db";
import { getRoom, roomLabel } from "./campus";
import { classConflict } from "./timetable";
import { addDays, DAY_END, DAY_START, isValidDate, MAX_DAYS_AHEAD, minToHHMM, shortDate, STEP, todayTW } from "./time";

export const STATUS_LABEL: Record<BookingRow["status"], string> = {
  pending: "審核中",
  approved: "已核准",
  rejected: "未核准",
  cancelled: "已取消",
};

export const BOOKING_COLS = `id, user_id, room_id, to_char(date,'YYYY-MM-DD') AS date, start_min, end_min, unit, purpose,
  attendees, note, status, series_id, admin_note, reviewed_at, created_at`;

/** 指定時段內已有「審核中或已核准」預約的場地 */
export async function busyRoomIds(date: string, start: number, end: number): Promise<string[]> {
  await ensureSchema();
  const rows = await db()<{ room_id: string }[]>`
    SELECT DISTINCT room_id FROM bookings
    WHERE date = ${date} AND status IN ('pending','approved')
      AND start_min < ${end} AND end_min > ${start}`;
  return rows.map((r) => r.room_id);
}

export function validateSlot(date: unknown, start: unknown, end: unknown): string | null {
  if (!isValidDate(date)) return "日期格式錯誤";
  const s = Number(start), e = Number(end);
  if (!Number.isInteger(s) || !Number.isInteger(e)) return "時間格式錯誤";
  if (s < DAY_START || e > DAY_END || e <= s || s % STEP || e % STEP) return "時間超出可借用範圍（07:00–22:00）";
  const today = todayTW();
  if (date < today) return "不能預約過去的日期";
  if (date > addDays(today, MAX_DAYS_AHEAD)) return `最多只能預約 ${MAX_DAYS_AHEAD} 天內的場地`;
  return null;
}

export interface NewBookingInput {
  userId: number;
  roomIds: string[];
  date: string;
  start: number;
  end: number;
  unit: string;
  purpose: string;
  attendees: number;
  note?: string;
  weeks: number; // 1 = 只借一次；>1 = 每週同一時段連續借幾週
}

export class ConflictError extends Error {
  constructor(public conflicts: string[]) {
    super("部分時段已被預約");
  }
}

export async function createBookings(input: NewBookingInput): Promise<BookingRow[]> {
  const dates = Array.from({ length: input.weeks }, (_, i) => addDays(input.date, i * 7));
  const seriesId = input.weeks > 1 || input.roomIds.length > 1 ? randomUUID() : null;

  return db().begin(async (tx) => {
    const conflicts: string[] = [];
    // 依 room+date 上鎖，避免兩個人同時搶到同一時段
    for (const roomId of input.roomIds)
      for (const date of dates) await tx`SELECT pg_advisory_xact_lock(hashtext(${roomId + "|" + date}))`;

    for (const roomId of input.roomIds) {
      for (const date of dates) {
        const hit = await tx`
          SELECT 1 FROM bookings
          WHERE room_id = ${roomId} AND date = ${date} AND status IN ('pending','approved')
            AND start_min < ${input.end} AND end_min > ${input.start} LIMIT 1`;
        const cls = classConflict(roomId, date, input.start, input.end);
        if (cls)
          conflicts.push(
            `${shortDate(date)} ${roomLabel(roomId)}：已使用（${minToHHMM(cls.start_min)}–${minToHHMM(cls.end_min)} 上課「${cls.name}」）`,
          );
        else if (hit.length) conflicts.push(`${shortDate(date)} ${roomLabel(roomId)}：已被預約`);
      }
    }
    if (conflicts.length) throw new ConflictError(conflicts);

    const created: BookingRow[] = [];
    for (const roomId of input.roomIds) {
      for (const date of dates) {
        const [row] = await tx.unsafe<BookingRow[]>(
          `INSERT INTO bookings (user_id, room_id, date, start_min, end_min, unit, purpose, attendees, note, series_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING ${BOOKING_COLS}`,
          [input.userId, roomId, date, input.start, input.end, input.unit, input.purpose, input.attendees, input.note ?? null, seriesId],
        );
        created.push(row);
      }
    }
    return created;
  });
}

export function describeBooking(b: Pick<BookingRow, "room_id" | "date" | "start_min" | "end_min">) {
  return `${shortDate(b.date)} ${minToHHMM(b.start_min)}–${minToHHMM(b.end_min)}　${roomLabel(b.room_id)}`;
}

export function roomExists(id: string) {
  const r = getRoom(id);
  return !!r && r.room.bookable;
}
