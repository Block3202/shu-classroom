"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getRoom, roomLabel } from "@/lib/campus";
import { addDays, minToHHMM, shortDate, weekday } from "@/lib/time";
import type { Slot } from "./TimeModal";

interface Me {
  name: string;
  email: string;
  student_id: string | null;
  department: string | null;
  phone: string | null;
}

const UNIT_TYPES = ["個人", "社團", "系學會", "系所", "其他"];

export default function BookingForm({
  slot,
  roomIds,
  onBack,
  onDone,
  onConflict,
}: {
  slot: Slot;
  roomIds: string[];
  onBack: () => void;
  onDone: () => void;
  onConflict: () => void;
}) {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [unitType, setUnitType] = useState("社團");
  const [unitName, setUnitName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [attendees, setAttendees] = useState(() => {
    const caps = roomIds.map((id) => getRoom(id)?.room.capacity ?? 0);
    return Math.min(20, Math.max(1, Math.min(...caps)));
  });
  const [weekly, setWeekly] = useState(false);
  const [weeks, setWeeks] = useState(4);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [conflicts, setConflicts] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setMe(j.user))
      .catch(() => setMe(null));
  }, []);

  const maxCap = Math.max(...roomIds.map((id) => getRoom(id)?.room.capacity ?? 0));
  const time = `${minToHHMM(slot.start)}–${minToHHMM(slot.end)}`;

  async function submit() {
    setError("");
    setConflicts([]);
    const unit = unitType === "個人" ? `個人（${me?.name ?? ""}）` : unitName.trim() ? `${unitType}・${unitName.trim()}` : "";
    if (!unit) return setError("請填寫單位名稱");
    if (!purpose.trim()) return setError("請填寫使用目的");
    if (attendees > maxCap) return setError(`人數超過場地容量（${maxCap} 人）`);
    setSending(true);
    try {
      const r = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...slot, roomIds, unit, purpose, attendees, weekly, weeks, note }),
      });
      const j = await r.json();
      if (r.status === 409) {
        setConflicts(j.conflicts ?? []);
        setError(j.error);
        onConflict();
      } else if (!r.ok) setError(j.error || "送出失敗");
      else setDone(j.count);
    } catch {
      setError("網路錯誤，請再試一次");
    } finally {
      setSending(false);
    }
  }

  if (done !== null) {
    return (
      <main className="page">
        <div className="card auth center">
          <h1>申請已送出 ✓</h1>
          <p>共 {done} 筆，審核結果會寄到 {me?.email}。</p>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 16 }}>
            <Link className="btn" href="/my">
              查看我的預約
            </Link>
            <button className="btn primary" onClick={onDone}>
              再借一間
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="summary">
        <b>已選時段與場地</b>
        {roomIds.map((id) => (
          <div key={id}>
            {slot.date}（{weekday(slot.date)}）{time}・{roomLabel(id)}
          </div>
        ))}
      </div>

      {me === undefined ? (
        <p className="muted">載入中…</p>
      ) : me === null ? (
        <div className="card center">
          <p>送出申請前請先登入，你剛剛選的時段和教室會保留。</p>
          <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
            <Link className="btn primary" href="/login?next=/book">
              登入
            </Link>
            <Link className="btn" href="/register?next=/book">
              註冊帳號
            </Link>
          </div>
        </div>
      ) : (
        <div className="form-grid">
          <div>
            <div className="field">
              <label>申請人</label>
              <input type="text" value={`${me.name}（${me.student_id ?? ""}）`} disabled />
            </div>
            <div className="field">
              <label>
                Email <small>（寄審核結果）</small>
              </label>
              <input type="email" value={me.email} disabled />
            </div>
            <div className="field">
              <label>使用人數</label>
              <input type="number" min={1} max={maxCap} value={attendees} onChange={(e) => setAttendees(Number(e.target.value) || 1)} />
            </div>
          </div>
          <div>
            <div className="field">
              <label>使用單位</label>
              <div className="seg" style={{ width: "fit-content", marginBottom: 6 }}>
                {UNIT_TYPES.map((u) => (
                  <button key={u} type="button" className={unitType === u ? "on" : ""} onClick={() => setUnitType(u)} style={{ height: 32 }}>
                    {u}
                  </button>
                ))}
              </div>
              {unitType !== "個人" && (
                <input
                  type="text"
                  placeholder={unitType === "社團" ? "例如：攝影社" : unitType === "系學會" ? "例如：資管系學會" : "單位名稱"}
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                />
              )}
            </div>
            <div className="field">
              <label>使用目的</label>
              <input type="text" placeholder="例如：社課、期末報告討論、成果展彩排" value={purpose} onChange={(e) => setPurpose(e.target.value)} />
            </div>
            <label className="check">
              <input type="checkbox" checked={weekly} onChange={(e) => setWeekly(e.target.checked)} />
              <b>每週固定使用</b>
              <span className="muted">（每週{weekday(slot.date)}、同時段）</span>
            </label>
            {weekly && (
              <div className="field" style={{ marginLeft: 26 }}>
                <label>連續幾週</label>
                <select value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>
                  {Array.from({ length: 17 }, (_, i) => i + 2).map((n) => (
                    <option key={n} value={n}>
                      {n} 週（到 {shortDate(addDays(slot.date, (n - 1) * 7))}）
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="field">
              <label>
                備註 <small>（選填）</small>
              </label>
              <textarea placeholder="其他需求，例如需要提前 30 分鐘進場布置、借延長線" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>
        </div>
      )}

      {error && <div className="errline">{error}</div>}
      {conflicts.length > 0 && (
        <ul className="errline">
          {conflicts.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}

      <div className="bottombar">
        <button className="btn" onClick={onBack}>
          ← 改場地
        </button>
        <button className="btn primary" style={{ height: 42 }} disabled={!me || sending} onClick={submit}>
          {sending ? "送出中…" : "送出申請 →"}
        </button>
      </div>
    </main>
  );
}
