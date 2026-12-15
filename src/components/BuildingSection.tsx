"use client";
import type { Building, Floor } from "@/lib/campus";
import type { Count } from "./CampusMap";

function summary(f: Floor) {
  const names = f.rooms.filter((r) => r.bookable).map((r) => r.name.replace(/\s*[A-Z]{1,2}B?\d{3,4}(-\d)?$/, "") || r.id);
  const uniq = [...new Set(names)];
  if (uniq.length === 0) return f.rooms.map((r) => r.name).slice(0, 2).join("・");
  return uniq.slice(0, 2).join("・") + (uniq.length > 2 ? " 等" : "");
}

export default function BuildingSection({
  building,
  counts,
  selectedPerFloor,
  hasSlot,
  onPick,
}: {
  building: Building;
  counts: Record<string, Count>; // key = level
  selectedPerFloor: Record<string, number>;
  hasSlot: boolean;
  onPick: (level: string) => void;
}) {
  const above = building.floors.filter((f) => !f.level.startsWith("B")).reverse();
  const below = building.floors
    .filter((f) => f.level.startsWith("B"))
    .sort((a, b) => Number(a.level.slice(1)) - Number(b.level.slice(1)));

  const card = (f: Floor) => {
    const c = counts[f.level];
    const bookable = c && c.total > 0;
    const n = selectedPerFloor[f.level];
    return (
      <button
        key={f.level}
        className={`floor-card ${!bookable ? "nobook" : hasSlot && c.free === 0 ? "full" : ""}`}
        onClick={() => onPick(f.level)}
      >
        <span className="lv">{f.level}</span>
        <span>
          <span className="nm">{summary(f)}</span>
          <br />
          <span className="ct" style={!bookable ? { color: "var(--muted)" } : undefined}>{!bookable ? "不開放借用" : hasSlot ? `${c.free}/${c.total} 空` : `${c.total} 間可借`}</span>
        </span>
        {n ? <span className="badge">已選 {n}</span> : null}
        {f.rooms.some((r) => r.sample && r.bookable) && <span className="sample-tag" style={{ marginLeft: n ? 8 : "auto" }}>含示意</span>}
      </button>
    );
  };

  return (
    <div className="section-wrap">
      <div className="section">
        <div className="sky" />
        <div className="bname">
          {building.name} {building.letter && <span className="mono">({building.letter})</span>}{" "}
          {building.sample && <span className="sample-tag">示意資料</span>}
          {building.description && <small>{building.description}</small>}
        </div>
        <div className="floors">{above.map(card)}</div>
        <div className="ground" />
        {below.length > 0 && <div className="under">{below.map(card)}</div>}
      </div>
    </div>
  );
}
