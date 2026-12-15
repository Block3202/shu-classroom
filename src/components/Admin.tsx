"use client";
import { useEffect, useState } from "react";
import { roomLabel } from "@/lib/campus";
import { minToHHMM, weekday } from "@/lib/time";

type Status = "pending" | "approved" | "rejected" | "cancelled";
interface Row {
  id: number;
  room_id: string;
  date: string;
  start_min: number;
  end_min: number;
  unit: string;
  purpose: string;
  attendees: number;
  note: string | null;
  status: Status;
  series_id: string | null;
  admin_note: string | null;
  user_name: string;
  user_email: string;
  student_id: string | null;
  department: string | null;
  phone: string | null;
}
interface U {
  id: number;
  email: string;
  name: string;
  student_id: string | null;
  department: string | null;
  role: "student" | "admin";
}
const TABS: [Status | "all" | "users", string][] = [
  ["pending", "待審核"],
  ["approved", "已核准"],
  ["rejected", "未核准"],
  ["cancelled", "已取消"],
  ["all", "全部"],
  ["users", "使用者"],
];
const LABEL = { pending: "審核中", approved: "已核准", rejected: "未核准", cancelled: "已取消" };

export default function Admin() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("pending");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [users, setUsers] = useState<U[] | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  async function load() {
    if (tab === "users") {
      const j = await (await fetch("/api/admin/users", { cache: "no-store" })).json();
      setUsers(j.users ?? []);
    } else {
      setRows(null);
      const j = await (await fetch(`/api/admin/bookings?status=${tab}`, { cache: "no-store" })).json();
      setRows(j.bookings ?? []);
    }
  }
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const seriesCount = (sid: string | null) => (sid ? (rows ?? []).filter((r) => r.series_id === sid && r.status === "pending").length : 1);

  async function review(r: Row, action: "approve" | "reject", applySeries: boolean) {
    setBusyId(r.id);
    const res = await fetch(`/api/admin/bookings/${r.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, applySeries, note: notes[r.id] ?? "" }),
    });
    if (!res.ok) alert((await res.json()).error);
    setBusyId(null);
    load();
  }

  async function setRole(u: U, role: "student" | "admin") {
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (!res.ok) alert((await res.json()).error);
    load();
  }

  return (
    <main className="page" style={{ maxWidth: 1300 }}>
      <h1 className="pg">管理員審核</h1>
      <div className="tabs">
        {TABS.map(([k, l]) => (
          <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
            {l}
          </button>
        ))}
      </div>

      {tab === "users" ? (
        <table className="tbl">
          <thead>
            <tr>
              <th>姓名</th>
              <th>學號</th>
              <th>系級</th>
              <th>Email</th>
              <th>身分</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {(users ?? []).map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td className="mono">{u.student_id}</td>
                <td>{u.department}</td>
                <td>{u.email}</td>
                <td>{u.role === "admin" ? "管理員" : "學生"}</td>
                <td>
                  {u.role === "admin" ? (
                    <button className="btn sm" onClick={() => setRole(u, "student")}>
                      取消管理員
                    </button>
                  ) : (
                    <button className="btn sm" onClick={() => setRole(u, "admin")}>
                      設為管理員
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : rows === null ? (
        <p className="muted">載入中…</p>
      ) : rows.length === 0 ? (
        <p className="muted">{tab === "pending" ? "目前沒有待審核的申請 🎉" : "沒有資料"}</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>日期・時間</th>
                <th>場地</th>
                <th>申請人</th>
                <th>單位・目的</th>
                <th>狀態</th>
                <th style={{ width: 280 }}>審核</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const n = seriesCount(r.series_id);
                return (
                  <tr key={r.id}>
                    <td className="mono">
                      {r.date}（{weekday(r.date)}）
                      <br />
                      {minToHHMM(r.start_min)}–{minToHHMM(r.end_min)}
                    </td>
                    <td>{roomLabel(r.room_id)}</td>
                    <td>
                      {r.user_name} <span className="mono muted">{r.student_id}</span>
                      <br />
                      <span className="muted" style={{ fontSize: 12 }}>
                        {r.department} {r.user_email} {r.phone}
                      </span>
                    </td>
                    <td>
                      {r.unit}・{r.attendees} 人
                      <br />
                      <span className="muted">{r.purpose}</span>
                      {r.note && <div style={{ fontSize: 12, color: "var(--warn)" }}>備註：{r.note}</div>}
                    </td>
                    <td>
                      <span className={`st ${r.status}`}>{LABEL[r.status]}</span>
                      {r.admin_note && <div className="muted" style={{ fontSize: 12 }}>{r.admin_note}</div>}
                    </td>
                    <td>
                      {r.status === "pending" && (
                        <>
                          <input
                            type="text"
                            placeholder="給申請人的備註（選填）"
                            value={notes[r.id] ?? ""}
                            onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                            style={{ height: 30, marginBottom: 6 }}
                          />
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            <button className="btn sm primary" disabled={busyId === r.id} onClick={() => review(r, "approve", false)}>
                              核准
                            </button>
                            <button className="btn sm danger" disabled={busyId === r.id} onClick={() => review(r, "reject", false)}>
                              不核准
                            </button>
                            {n > 1 && (
                              <button className="btn sm" disabled={busyId === r.id} onClick={() => review(r, "approve", true)}>
                                同批 {n} 筆全部核准
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
