"use client";
import { useState } from "react";
import { addDays, END_OPTIONS, fmtDate, MAX_DAYS_AHEAD, minToHHMM, parseDate, START_OPTIONS, todayTW } from "@/lib/time";

export interface Slot {
  date: string;
  start: number;
  end: number;
}

export default function TimeModal({
  initial,
  onConfirm,
  onClose,
}: {
  initial: Slot | null;
  onConfirm: (s: Slot) => void;
  onClose?: () => void;
}) {
  const today = todayTW();
  const last = addDays(today, MAX_DAYS_AHEAD);
  const [date, setDate] = useState<string | null>(initial?.date ?? null);
  const [start, setStart] = useState<number | "">(initial?.start ?? "");
  const [end, setEnd] = useState<number | "">(initial?.end ?? "");
  const [month, setMonth] = useState(() => (initial?.date ?? today).slice(0, 7));
  const [error, setError] = useState("");

  const [y, m] = month.split("-").map(Number);
  const first = parseDate(`${month}-01`);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = first.getUTCDay();
  const cells: (string | null)[] = [
    ...Array(lead).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
  ];
  const shiftMonth = (n: number) => {
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    setMonth(fmtDate(d).slice(0, 7));
  };
  const canPrev = month > today.slice(0, 7);
  const canNext = month < last.slice(0, 7);

  function confirm() {
    if (!date) return setError("請在月曆上點選日期");
    if (start === "" || end === "") return setError("請選擇開始與結束時間");
    if (end <= start) return setError("結束時間要晚於開始時間");
    onConfirm({ date, start, end });
  }

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="modal" role="dialog" aria-label="選擇使用時間">
        <h3>先選使用時間</h3>
        <div className="cal-head">
          <button onClick={() => shiftMonth(-1)} disabled={!canPrev} aria-label="上個月">
            ‹
          </button>
          <b>
            {y} 年 {m} 月
          </b>
          <button onClick={() => shiftMonth(1)} disabled={!canNext} aria-label="下個月">
            ›
          </button>
        </div>
        <div className="cal">
          {["日", "一", "二", "三", "四", "五", "六"].map((d) => (
            <div key={d} className="dow">
              {d}
            </div>
          ))}
          {cells.map((c, i) =>
            c ? (
              <button
                key={c}
                disabled={c < today || c > last}
                className={`${c === date ? "on" : ""} ${c === today ? "today" : ""}`}
                onClick={() => {
                  setDate(c);
                  setError("");
                }}
              >
                {Number(c.slice(8))}
              </button>
            ) : (
              <span key={"e" + i} />
            ),
          )}
        </div>
        <div className="timerow">
          <select value={start} onChange={(e) => setStart(e.target.value === "" ? "" : Number(e.target.value))} aria-label="開始時間">
            <option value="">開始時間</option>
            {START_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {minToHHMM(t)}
              </option>
            ))}
          </select>
          <span className="muted">–</span>
          <select value={end} onChange={(e) => setEnd(e.target.value === "" ? "" : Number(e.target.value))} aria-label="結束時間">
            <option value="">結束時間</option>
            {END_OPTIONS.filter((t) => start === "" || t > start).map((t) => (
              <option key={t} value={t}>
                {minToHHMM(t)}
              </option>
            ))}
          </select>
        </div>
        {error && <div className="errline">{error}</div>}
        <button className="btn primary" onClick={confirm}>
          確定 <span>→</span>
        </button>
      </div>
    </div>
  );
}
