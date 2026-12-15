// 學期課表：上課中的教室在對應時段顯示「已使用（無法租借）」
// 資料來源：世新大學 學期開課一覽表（src/data/timetable-115-1.json）
// 換學期時：重新擷取課表、產生新的 JSON，改下面的 import 即可。
import data from "@/data/timetable-115-1.json";
import { parseDate } from "./time";

// [星期(0=日), 開始節次, 結束節次, 週別(""=每週, "o"=單週, "e"=雙週), 課名]
type Session = [number, number, number, string, string];

const ROOMS = data.rooms as unknown as Record<string, Session[]>;
const HOLIDAYS = new Set<string>(data.holidays);

export const TERM = { label: data.label, start: data.start, end: data.end, source: data.source };

/** 第 n 節的時間（世新：第 1 節 08:10–09:00，每節 50 分鐘，第 14 節到 22:00） */
export function periodStart(p: number) {
  return (7 + p) * 60 + 10;
}
export function periodEnd(p: number) {
  return (8 + p) * 60;
}

export interface ClassBlock {
  room_id: string;
  date: string;
  start_min: number;
  end_min: number;
  name: string;
}

function weekNo(date: string) {
  return Math.floor((parseDate(date).getTime() - parseDate(data.week1Sunday).getTime()) / (7 * 86400_000)) + 1;
}

/** 這一天是否在學期上課期間（不含國定假日） */
export function isTeachingDay(date: string) {
  return date >= data.start && date <= data.end && !HOLIDAYS.has(date);
}

/** 某一天所有上課中的教室時段 */
export function classBlocksOn(date: string, roomIds?: Iterable<string>): ClassBlock[] {
  if (!isTeachingDay(date)) return [];
  const dow = parseDate(date).getUTCDay();
  const odd = weekNo(date) % 2 === 1;
  const out: ClassBlock[] = [];
  const ids = roomIds ? [...roomIds] : Object.keys(ROOMS);
  for (const id of ids) {
    for (const [d, a, b, w, name] of ROOMS[id] ?? []) {
      if (d !== dow) continue;
      if (w === "o" && !odd) continue;
      if (w === "e" && odd) continue;
      out.push({ room_id: id, date, start_min: periodStart(a), end_min: periodEnd(b), name });
    }
  }
  return out.sort((x, y) => x.start_min - y.start_min);
}

/** 指定時段內有課的教室 */
export function roomsInClass(date: string, start: number, end: number): string[] {
  return [...new Set(classBlocksOn(date).filter((c) => c.start_min < end && c.end_min > start).map((c) => c.room_id))];
}

/** 某間教室在某時段是否有課，有的話回傳那堂課 */
export function classConflict(roomId: string, date: string, start: number, end: number): ClassBlock | undefined {
  return classBlocksOn(date, [roomId]).find((c) => c.start_min < end && c.end_min > start);
}
