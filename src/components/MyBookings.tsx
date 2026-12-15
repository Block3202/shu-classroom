"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { roomLabel } from "@/lib/campus";
import { minToHHMM, todayTW, weekday } from "@/lib/time";

interface B {
  id: number;
  room_id: string;
  date: string;
  start_min: number;
  end_min: number;
  unit: string;
  purpose: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  admin_note: string | null;
}
const LABEL = { pending: "審核中", approved: "已核准", rejected: "未核准", cancelled: "已取消" };

export default function MyBookings() {
  const [rows, setRows] = useState<B[] | null>(null);
  const [needLogin, setNeedLogin] = useState(false);
  const [tab, setTab] = useState<"up" | "past">("up");

  async function load() {
    const r = await fetch("/api/bookings", { cache: "no-store" });
    if (r.status === 401) return setNeedLogin(true);
    const j = await r.json();
    setRows(j.bookings ?? []);
  }
  useEffect(() => {
    load();
  }, []);

  async function cancel(id: number) {
    if (!confirm("確定要取消這筆預約嗎？")) return;
    const r = await fetch(`/api/bookings/${id}`, { method: "DELETE" });
    if (!r.ok) alert((await r.json()).error);
    load();
  }

  if (needLogin)
    return (
      <main className="page">
        <div className="card auth center">
          <p>登入後就能查看你的預約。</p>
          <Link className="btn primary" href="/login?next=/my">
            登入
          </Link>
        </div>
      </main>
    );

  const today = todayTW();
  const list = (rows ?? []).filter((b) => (tab === "up" ? b.date >= today : b.date < today));
  if (tab === "up") list.sort((a, b) => a.date.localeCompare(b.date) || a.start_min - b.start_min);

  return (
    <main className="page">
      <h1 className="pg">我的預約</h1>
      <div className="tabs">
        <button className={tab === "up" ? "on" : ""} onClick={() => setTab("up")}>
          即將到來
        </button>
        <button className={tab === "past" ? "on" : ""} onClick={() => setTab("past")}>
          過去的
        </button>
      </div>
      {rows === null ? (
        <p className="muted">載入中…</p>
      ) : list.length === 0 ? (
        <p className="muted">
          沒有預約。<Link href="/book" style={{ color: "var(--navy)" }}>去借教室 →</Link>
        </p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>日期</th>
                <th>時間</th>
                <th>場地</th>
                <th>單位・目的</th>
                <th>狀態</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.map((b) => (
                <tr key={b.id}>
                  <td className="mono">
                    {b.date}（{weekday(b.date)}）
                  </td>
                  <td className="mono">
                    {minToHHMM(b.start_min)}–{minToHHMM(b.end_min)}
                  </td>
                  <td>{roomLabel(b.room_id)}</td>
                  <td>
                    {b.unit}
                    <br />
                    <span className="muted">{b.purpose}</span>
                  </td>
                  <td>
                    <span className={`st ${b.status}`}>{LABEL[b.status]}</span>
                    {b.admin_note && <div className="muted" style={{ fontSize: 12 }}>備註：{b.admin_note}</div>}
                  </td>
                  <td>
                    {tab === "up" && (b.status === "pending" || b.status === "approved") && (
                      <button className="btn sm danger" onClick={() => cancel(b.id)}>
                        取消
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
