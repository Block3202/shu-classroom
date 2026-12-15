"use client";
import { useEffect, useMemo, useState } from "react";
import { BUILDINGS, getBuilding, shortName, type Room } from "@/lib/campus";
import { addDays, minToHHMM, mondayOf, todayTW } from "@/lib/time";

interface Ev {
  id: number | string;
  room_id: string;
  date: string;
  start_min: number;
  end_min: number;
  unit: string;
  status: "pending" | "approved" | "class";
}
const DOW = ["週一", "週二", "週三", "週四", "週五", "週六", "週日"];

export default function Board() {
  const today = todayTW();
  const [from, setFrom] = useState(() => mondayOf(today));
  const [code, setCode] = useState("RS");
  const [onlyUsed, setOnlyUsed] = useState(false);
  const [showClasses, setShowClasses] = useState(true);
  const [events, setEvents] = useState<Ev[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    fetch(`/api/board?from=${from}`, { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({ error: "伺服器錯誤，請確認資料庫設定" }));
        if (!r.ok) throw new Error(j.error);
        const cls: Ev[] = (j.classes ?? []).map(
          (c: { room_id: string; date: string; start_min: number; end_min: number; name: string }, i: number) => ({
            id: "c" + i, room_id: c.room_id, date: c.date, start_min: c.start_min, end_min: c.end_min, unit: c.name, status: "class",
          }),
        );
        setEvents([...cls, ...j.bookings].sort((a, b) => a.start_min - b.start_min));
      })
      .catch((e) => setError(e.message || "讀取失敗"));
  }, [from]);

  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const b = getBuilding(code)!;
  const byCell = useMemo(() => {
    const m = new Map<string, Ev[]>();
    for (const e of events) {
      if (!showClasses && e.status === "class") continue;
      const k = `${e.room_id}|${e.date}`;
      m.set(k, [...(m.get(k) ?? []), e]);
    }
    return m;
  }, [events, showClasses]);
  const used = new Set(events.map((e) => e.room_id));

  const groups = [...b.floors]
    .reverse()
    .map((f) => ({ f, rooms: f.rooms.filter((r) => r.bookable && (!onlyUsed || used.has(r.id))) }))
    .filter((g) => g.rooms.length);

  return (
    <main className="page" style={{ maxWidth: 1300 }}>
      <div className="board-top">
        <div className="weekbar">
          <button onClick={() => setFrom(addDays(from, -7))} aria-label="上一週">
            ‹
          </button>
          <b>
            {from.slice(5).replace("-", "/")} – {addDays(from, 6).slice(5).replace("-", "/")}
          </b>
          <button onClick={() => setFrom(addDays(from, 7))} aria-label="下一週">
            ›
          </button>
        </div>
        <select value={code} onChange={(e) => setCode(e.target.value)} style={{ width: 160, height: "auto" }}>
          {BUILDINGS.filter((x) => x.bookable !== false).map((x) => (
            <option key={x.code} value={x.code}>
              {x.name}
            </option>
          ))}
        </select>
        <button className={`btn ${onlyUsed ? "dark" : ""}`} style={{ height: "auto" }} onClick={() => setOnlyUsed(!onlyUsed)}>
          只看有預約的
        </button>
        <button className={`btn ${showClasses ? "dark" : ""}`} style={{ height: "auto" }} onClick={() => setShowClasses(!showClasses)}>
          顯示上課
        </button>
        <button className="btn" style={{ height: "auto" }} onClick={() => setFrom(mondayOf(today))}>
          本週
        </button>
      </div>
      {error && <div className="errline">{error}</div>}
      <div style={{ overflowX: "auto" }}>
        <table className="grid">
          <thead>
            <tr>
              <th>場地</th>
              {days.map((d, i) => (
                <th key={d} className={d === today ? "today" : ""}>
                  {DOW[i]}
                  <small>{d.slice(5).replace("-", "/")}</small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map(({ f, rooms }) => (
              <FloorRows key={f.level} level={f.level} rooms={rooms} days={days} today={today} byCell={byCell} />
            ))}
            {groups.length === 0 && (
              <tr>
                <td colSpan={8} className="center muted">
                  這週沒有預約
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="legend">
        <span><i style={{ background: "var(--navy)" }} />已核准</span>
        <span><i style={{ background: "#5d6b7a" }} />審核中</span>
        <span><i className="used" />已使用（上課中）</span>
      </div>
    </main>
  );
}

function FloorRows({
  level,
  rooms,
  days,
  today,
  byCell,
}: {
  level: string;
  rooms: Room[];
  days: string[];
  today: string;
  byCell: Map<string, Ev[]>;
}) {
  return (
    <>
      <tr className="grp">
        <td colSpan={8}>{level}</td>
      </tr>
      {rooms.map((r) => (
        <tr key={r.id}>
          <td className="rn">{shortName(r)}</td>
          {days.map((d) => (
            <td key={d} className={d < today ? "past" : d === today ? "todaycol" : ""}>
              {(byCell.get(`${r.id}|${d}`) ?? []).map((e) => (
                <div key={e.id} className={`ev ${e.status}`} title={e.status === "class" ? "已使用（上課中，無法租借）" : e.status === "pending" ? "審核中" : "已核准"}>
                  <span className="tm">
                    {minToHHMM(e.start_min)}–{minToHHMM(e.end_min)}
                  </span>
                  {e.unit}
                </div>
              ))}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
