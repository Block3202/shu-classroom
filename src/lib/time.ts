// 時間工具：時間一律用「從 00:00 起算的分鐘數」存，日期用 YYYY-MM-DD 字串（台灣時間）
export const DAY_START = 7 * 60; // 07:00
export const DAY_END = 22 * 60; // 22:00
export const STEP = 30;

export function minToHHMM(m: number): string {
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export const START_OPTIONS = Array.from({ length: (DAY_END - DAY_START) / STEP }, (_, i) => DAY_START + i * STEP);
export const END_OPTIONS = START_OPTIONS.map((m) => m + STEP);

const WEEKDAY = ["日", "一", "二", "三", "四", "五", "六"];

/** 今天（台灣時間）YYYY-MM-DD */
export function todayTW(): string {
  return new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
export function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
export function addDays(s: string, n: number): string {
  const d = parseDate(s);
  d.setUTCDate(d.getUTCDate() + n);
  return fmtDate(d);
}
export function weekday(s: string): string {
  return WEEKDAY[parseDate(s).getUTCDay()];
}
/** 12/16（三） */
export function shortDate(s: string): string {
  const d = parseDate(s);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}（${weekday(s)}）`;
}
export function isValidDate(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parseDate(s).getTime());
}
/** 該週的星期一 */
export function mondayOf(s: string): string {
  const day = parseDate(s).getUTCDay();
  return addDays(s, day === 0 ? -6 : 1 - day);
}
export const MAX_DAYS_AHEAD = 90;
