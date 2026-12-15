"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { BUILDINGS, EQUIPMENT, KIND_LABEL, bookableRooms, getBuilding, getRoom, roomLabel, shortName, type Equip, type Room } from "@/lib/campus";
import { minToHHMM, shortDate } from "@/lib/time";
import TimeModal, { type Slot } from "./TimeModal";
import CampusMap, { type Count } from "./CampusMap";
import BuildingSection from "./BuildingSection";
import FloorPlan, { type RoomState } from "./FloorPlan";
import BookingForm from "./BookingForm";

type View = { t: "map" } | { t: "building"; code: string } | { t: "floor"; code: string; level: string };
const STORE = "shu-book-v1";

export default function BookFlow() {
  const params = useSearchParams();
  const router = useRouter();
  const mode = params.get("mode") === "match" ? "match" : "venue";

  const [slot, setSlot] = useState<Slot | null>(null);
  const [showTime, setShowTime] = useState(false);
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [used, setUsed] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [loadErr, setLoadErr] = useState("");
  const [view, setView] = useState<View>({ t: "map" });
  const [selected, setSelected] = useState<string[]>([]);
  const [equip, setEquip] = useState<Equip[]>([]);
  const [step, setStep] = useState<"pick" | "form">("pick");
  const [restored, setRestored] = useState(false);

  // 還原上次的選擇（例如登入後回來）
  useEffect(() => {
    try {
      const s = JSON.parse(sessionStorage.getItem(STORE) || "null");
      if (s?.slot) setSlot(s.slot);
      if (Array.isArray(s?.selected)) setSelected(s.selected.filter((id: string) => getRoom(id)));
      if (s?.view) setView(s.view);
      if (s?.slot && s?.step === "form") setStep("form");
      if (!s?.slot) setShowTime(true);
    } catch {
      setShowTime(true);
    }
    setRestored(true);
  }, []);
  useEffect(() => {
    if (!restored) return;
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ slot, selected, view, step }));
    } catch {}
  }, [slot, selected, view, step, restored]);

  const loadBusy = useCallback(async (s: Slot) => {
    setLoading(true);
    setLoadErr("");
    try {
      const r = await fetch(`/api/availability?date=${s.date}&start=${s.start}&end=${s.end}`, { cache: "no-store" });
      const j = await r.json().catch(() => ({ error: "伺服器錯誤" }));
      if (!r.ok) throw new Error(j.error || "讀取失敗");
      const set = new Set<string>(j.busy);
      const u = new Set<string>(j.used ?? []);
      setBusy(set);
      setUsed(u);
      setSelected((prev) => prev.filter((id) => !set.has(id) && !u.has(id)));
    } catch (e) {
      setLoadErr(e instanceof Error ? e.message : "讀取失敗");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    if (slot) loadBusy(slot);
  }, [slot, loadBusy]);

  const matches = useCallback((r: Room) => equip.every((e) => r.equipment.includes(e)), [equip]);
  const isFree = useCallback((r: Room) => r.bookable && matches(r) && !busy.has(r.id) && !used.has(r.id), [busy, used, matches]);

  const stateOf = useCallback(
    (r: Room): RoomState => {
      if (!r.bookable) return "off";
      if (selected.includes(r.id)) return "sel";
      if (slot && used.has(r.id)) return "used";
      if (slot && busy.has(r.id)) return "busy";
      if (!matches(r)) return "nomatch";
      return "free";
    },
    [selected, slot, busy, used, matches],
  );

  const toggle = (r: Room) => {
    if (!slot) return setShowTime(true);
    setSelected((prev) => (prev.includes(r.id) ? prev.filter((x) => x !== r.id) : prev.length >= 5 ? prev : [...prev, r.id]));
  };

  const buildingCounts = useMemo(() => {
    const out: Record<string, Count> = {};
    for (const b of BUILDINGS) {
      const rooms = bookableRooms(b).map((x) => x.room);
      out[b.code] = { total: rooms.length, free: rooms.filter(isFree).length };
    }
    return out;
  }, [isFree]);

  const outdoorFree = useMemo(() => {
    const o: Record<string, boolean> = {};
    for (const x of bookableRooms(getBuilding("OUT"))) o[x.room.id] = !slot || isFree(x.room);
    return o;
  }, [isFree, slot]);

  const building = view.t !== "map" ? getBuilding(view.code) : undefined;
  const floorCounts = useMemo(() => {
    const out: Record<string, Count> = {};
    for (const f of building?.floors ?? []) {
      const rooms = f.rooms.filter((r) => r.bookable);
      out[f.level] = { total: rooms.length, free: rooms.filter(isFree).length };
    }
    return out;
  }, [building, isFree]);
  const selectedPerFloor = useMemo(() => {
    const o: Record<string, number> = {};
    for (const id of selected) {
      const r = getRoom(id);
      if (r && r.building === building) o[r.floor.level] = (o[r.floor.level] ?? 0) + 1;
    }
    return o;
  }, [selected, building]);

  const openBuilding = (code: string) => {
    const b = getBuilding(code);
    if (!b) return;
    if (b.floors.length === 1) setView({ t: "floor", code, level: b.floors[0].level });
    else setView({ t: "building", code });
  };

  const setMode = (m: "venue" | "match") => router.replace(`/book?mode=${m}`);

  if (step === "form" && slot && selected.length) {
    return (
      <BookingForm
        slot={slot}
        roomIds={selected}
        onBack={() => setStep("pick")}
        onDone={() => {
          setSelected([]);
          setStep("pick");
          try {
            sessionStorage.removeItem(STORE);
          } catch {}
        }}
        onConflict={() => slot && loadBusy(slot)}
      />
    );
  }

  return (
    <main className="page">
      <div className="slotbar">
        <button className="slotbtn" onClick={() => setShowTime(true)}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="8" cy="8" r="6.5" />
            <path d="M8 4.5V8l2.5 1.5" />
          </svg>
          {slot ? `${shortDate(slot.date)} ${minToHHMM(slot.start)}–${minToHHMM(slot.end)}` : "選擇使用時間"}
          {loading && <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>更新中…</span>}
        </button>
        <div className="seg">
          <button className={mode === "venue" ? "on" : ""} onClick={() => setMode("venue")}>
            平面圖
          </button>
          <button className={mode === "match" ? "on" : ""} onClick={() => setMode("match")}>
            幫我找
          </button>
        </div>
      </div>
      {!slot && <div className="hint">請先選擇使用時間，才會顯示哪些教室有空。</div>}
      {loadErr && <div className="errline">{loadErr}（請確認資料庫設定）</div>}

      <div className="chips">
        需要的設備
        {EQUIPMENT.map((e) => (
          <button
            key={e}
            className={`chip ${equip.includes(e) ? "on" : ""}`}
            onClick={() => setEquip((p) => (p.includes(e) ? p.filter((x) => x !== e) : [...p, e]))}
          >
            {e}
          </button>
        ))}
      </div>

      {mode === "match" ? (
        <MatchMode isFree={isFree} selected={selected} onToggle={toggle} hasSlot={!!slot} />
      ) : (
        <>
          <div className="crumbs">
            <button onClick={() => setView({ t: "map" })}>校園地圖</button>
            {building && building.code !== "OUT" && (
              <>
                ›<button onClick={() => setView({ t: "building", code: building.code })}>{building.name}</button>
              </>
            )}
            {view.t === "floor" && (
              <>
                ›<span>{building?.code === "OUT" ? "戶外場地" : view.level}</span>
              </>
            )}
          </div>

          {view.t === "map" && (
            <>
              <CampusMap
                counts={buildingCounts}
                outdoorFree={outdoorFree}
                hasSlot={!!slot}
                onPick={openBuilding}
                onPickOutdoor={() => openBuilding("OUT")}
              />
              <p className="center muted" style={{ fontSize: 13 }}>
                點大樓看各樓層，點黃色圓點看戶外場地。
              </p>
            </>
          )}

          {view.t === "building" && building && (
            <BuildingSection
              building={building}
              counts={floorCounts}
              selectedPerFloor={selectedPerFloor}
              hasSlot={!!slot}
              onPick={(level) => setView({ t: "floor", code: building.code, level })}
            />
          )}

          {view.t === "floor" && building && (
            <FloorView
              building={building.code}
              level={view.level}
              stateOf={stateOf}
              onToggle={toggle}
              selectedPerFloor={selectedPerFloor}
              onLevel={(level) => setView({ t: "floor", code: building.code, level })}
              onBuilding={() => setView({ t: "building", code: building.code })}
            />
          )}

          <div className="legend">
            <span><i className="free" />可借</span>
            <span><i className="used" />已使用（上課中）</span>
            <span><i className="busy" />已被預約／不符條件</span>
            <span><i className="sel" />已選</span>
            <span><i className="off" />不開放</span>
          </div>
        </>
      )}

      {selected.length > 0 && (
        <div className="tray">
          <div>
            <div className="pills">
              {selected.map((id) => (
                <span key={id} className="pill">
                  {roomLabel(id)}
                  <button onClick={() => setSelected((p) => p.filter((x) => x !== id))} aria-label="移除">
                    ✕
                  </button>
                </span>
              ))}
            </div>
            <b>已選 {selected.length} 個場地</b> <span className="muted" style={{ fontSize: 12 }}>（一次最多 5 個）</span>
          </div>
          <button className="btn primary" style={{ height: 44 }} onClick={() => setStep("form")}>
            下一步 →
          </button>
        </div>
      )}

      {showTime && (
        <TimeModal
          initial={slot}
          onClose={slot ? () => setShowTime(false) : undefined}
          onConfirm={(s) => {
            setSlot(s);
            setShowTime(false);
          }}
        />
      )}
    </main>
  );
}

function FloorView({
  building: code,
  level,
  stateOf,
  onToggle,
  selectedPerFloor,
  onLevel,
  onBuilding,
}: {
  building: string;
  level: string;
  stateOf: (r: Room) => RoomState;
  onToggle: (r: Room) => void;
  selectedPerFloor: Record<string, number>;
  onLevel: (l: string) => void;
  onBuilding: () => void;
}) {
  const b = getBuilding(code)!;
  const floor = b.floors.find((f) => f.level === level) ?? b.floors[0];
  const rail = [...b.floors].reverse();
  const outdoor = b.code === "OUT";
  const bookableNames = floor.rooms.filter((r) => r.bookable).map((r) => r.name);
  return (
    <div className="plan-layout">
      <div>
        <div className="plan-head">
          {!outdoor && <span className="lv">{floor.level}</span>}
          <span className="nm">
            {outdoor ? "戶外場地" : `${b.name}`}
            {bookableNames.length > 0 && <span className="muted" style={{ fontWeight: 400 }}>　{bookableNames.length} 間可借</span>}
          </span>
          {(b.sample || floor.rooms.some((r) => r.sample)) && <span className="sample-tag">含示意資料</span>}
        </div>
        <div className="plan-box">
          <FloorPlan floor={floor} stateOf={stateOf} onToggle={onToggle} outdoor={outdoor} />
        </div>
        {floor.note && <div className="floor-note">※ {floor.note}</div>}
        <RoomDetails rooms={floor.rooms.filter((r) => r.bookable)} />
      </div>
      {!outdoor && (
        <div className="floor-rail">
          <button className="bld-btn" onClick={onBuilding}>
            ▦<br />
            大樓
          </button>
          {rail.map((f) => (
            <button key={f.level} className={f.level === floor.level ? "on" : ""} onClick={() => onLevel(f.level)}>
              {f.level}
              {selectedPerFloor[f.level] ? <span className="n">{selectedPerFloor[f.level]}</span> : null}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function RoomDetails({ rooms }: { rooms: Room[] }) {
  if (!rooms.length) return <p className="muted center" style={{ fontSize: 13 }}>這層樓沒有開放借用的場地。</p>;
  return (
    <details style={{ marginTop: 10, fontSize: 13 }}>
      <summary className="muted" style={{ cursor: "pointer" }}>
        這層樓的場地設備
      </summary>
      <table className="tbl" style={{ marginTop: 6 }}>
        <thead>
          <tr>
            <th>場地</th>
            <th>類型</th>
            <th>人數</th>
            <th>設備</th>
          </tr>
        </thead>
        <tbody>
          {rooms.map((r) => (
            <tr key={r.id}>
              <td>{shortName(r)}</td>
              <td>{KIND_LABEL[r.kind]}</td>
              <td>{r.capacity}</td>
              <td>{r.equipment.join("、") || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

function MatchMode({
  isFree,
  selected,
  onToggle,
  hasSlot,
}: {
  isFree: (r: Room) => boolean;
  selected: string[];
  onToggle: (r: Room) => void;
  hasSlot: boolean;
}) {
  const [people, setPeople] = useState(30);
  const [bcode, setBcode] = useState("");
  const [kind, setKind] = useState("");
  const all = useMemo(() => {
    return bookableRooms()
      .filter((x) => (!bcode || x.building.code === bcode) && (!kind || x.room.kind === kind))
      .filter((x) => x.room.capacity >= people && (selected.includes(x.room.id) || isFree(x.room)))
      .sort((a, b) => a.room.capacity - b.room.capacity);
  }, [people, bcode, kind, isFree, selected]);
  const list = all.slice(0, 60);
  const kinds = [...new Set(bookableRooms().map((x) => x.room.kind))];

  return (
    <>
      <div className="match-form">
        <div className="field" style={{ width: 110 }}>
          <label>使用人數</label>
          <input type="number" min={1} value={people} onChange={(e) => setPeople(Math.max(1, Number(e.target.value) || 1))} />
        </div>
        <div className="field" style={{ width: 170 }}>
          <label>大樓</label>
          <select value={bcode} onChange={(e) => setBcode(e.target.value)}>
            <option value="">全部大樓</option>
            {BUILDINGS.filter((b) => b.bookable !== false).map((b) => (
              <option key={b.code} value={b.code}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field" style={{ width: 150 }}>
          <label>場地類型</label>
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">不限</option>
            {kinds.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </div>
        <span className="muted" style={{ fontSize: 13, paddingBottom: 8 }}>
          {hasSlot ? `找到 ${all.length} 個有空的場地${all.length > 60 ? "，先列出容量最接近的 60 個" : "（容量由小到大）"}` : "先選時間才能確認是否有空"}
        </span>
      </div>
      <div className="rlist">
        {list.map(({ room, building, floor }) => (
          <button key={room.id} className={`ritem ${selected.includes(room.id) ? "on" : ""}`} onClick={() => onToggle(room)}>
            <div className="t">
              {shortName(room)} {room.sample && <span className="sample-tag">示意</span>}
            </div>
            <div className="s">
              {building.code === "OUT" ? "戶外" : `${building.name} ${floor.level}`}・{KIND_LABEL[room.kind]}・{room.capacity} 人
            </div>
            <div className="eq">
              {room.equipment.map((e) => (
                <span key={e}>{e}</span>
              ))}
            </div>
          </button>
        ))}
      </div>
      {list.length === 0 && (
        <p className="center muted">
          沒有符合條件的場地，試試調整人數或設備，或 <Link href="/board">看總表</Link>。
        </p>
      )}
    </>
  );
}
