"use client";
import type { Floor, Room } from "@/lib/campus";
import { KIND_LABEL } from "@/lib/campus";

export type RoomState = "free" | "busy" | "used" | "sel" | "off" | "nomatch";

const UNIT = 96;
const ROW_H = 104;
const CORR = 46;
const CORE_W = 120;

const CODE_RE = /^[A-Z]{1,2}B?\d{3,4}(-\d)?$/;

function width(r: Room) {
  if (r.span) return r.span;
  if (!r.bookable) return 1;
  if (r.kind === "hall") return Math.min(4, Math.max(1.6, r.capacity / 70));
  if (r.capacity >= 60) return 1.5;
  if (r.capacity >= 30) return 1.25;
  return 1;
}

function labels(r: Room): [string, string] {
  const isCode = CODE_RE.test(r.id);
  const rest = r.name.replace(r.id, "").trim();
  if (r.bookable) {
    const cap = `${r.capacity} 人`;
    if (isCode) return [r.id, rest ? `${rest}・${cap}` : cap];
    return [r.name, cap];
  }
  if (isCode && rest) return [rest, r.id];
  return [r.name, KIND_LABEL[r.kind] === r.name ? "" : ""];
}

function fit(text: string, w: number, base: number) {
  const est = [...text].reduce((s, ch) => s + (ch.charCodeAt(0) > 255 ? 1 : 0.58), 0);
  return Math.max(9, Math.min(base, ((w - 10) / Math.max(est, 1)) * 0.98));
}

// 自動排版：左側是樓梯、電梯、廁所的核心區，教室沿著走廊排在上下兩側（示意，非實際格局）
export default function FloorPlan({
  floor,
  stateOf,
  onToggle,
  outdoor = false,
}: {
  floor: Floor;
  stateOf: (r: Room) => RoomState;
  onToggle: (r: Room) => void;
  outdoor?: boolean;
}) {
  const rows: Room[][] = [[], []];
  const sums = [0, 0];
  for (const r of floor.rooms) {
    const i = sums[0] <= sums[1] ? 0 : 1;
    rows[i].push(r);
    sums[i] += width(r);
  }
  if (rows[1].length === 0 && rows[0].length > 1) {
    // 只有一排時拆成兩排比較好看
    rows[1] = rows[0].splice(Math.ceil(rows[0].length / 2));
  }
  const rowW = (row: Room[]) => row.reduce((s, r) => s + width(r), 0);
  const total = Math.max(rowW(rows[0]), rowW(rows[1]), 2) * UNIT;
  const core = outdoor ? 0 : CORE_W;
  const W = core + total;
  const H = ROW_H * 2 + CORR;
  const pad = 10;

  const cells: { r: Room; x: number; y: number; w: number; h: number }[] = [];
  rows.forEach((row, ri) => {
    const sw = rowW(row) || 1;
    let x = core;
    for (const r of row) {
      const w = (width(r) / sw) * total;
      cells.push({ r, x, y: ri === 0 ? 0 : ROW_H + CORR, w, h: ROW_H });
      x += w;
    }
  });

  return (
    <svg viewBox={`${-pad} ${-pad} ${W + pad * 2} ${H + pad * 2}`} width={W + pad * 2} style={{ minWidth: Math.min(W, 520) }}>
      <defs>
        <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#e1e5ea" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="#c3cad2" strokeWidth="2" />
        </pattern>
      </defs>
      {/* outer wall */}
      <rect x="-4" y="-4" width={W + 8} height={H + 8} fill={outdoor ? "#eef1e4" : "#f7f5ef"} stroke="#222" strokeWidth={outdoor ? 1 : 5} rx={outdoor ? 8 : 0} />
      {/* corridor */}
      <rect x={core} y={ROW_H} width={total} height={CORR} fill={outdoor ? "#e6dfcf" : "#f3f1ec"} />
      <text x={core + total / 2} y={ROW_H + CORR / 2 + 4} textAnchor="middle" fontSize="11" fill="#9a958b">
        {outdoor ? "校園步道" : "走廊"}
      </text>
      {/* core */}
      {!outdoor && (
        <g className="rm small">
          {[
            ["男廁", 0, 0, CORE_W / 3, ROW_H],
            ["樓梯", CORE_W / 3, 0, CORE_W / 3, ROW_H],
            ["女廁", (CORE_W * 2) / 3, 0, CORE_W / 3, ROW_H],
            ["梯廳", 0, ROW_H, CORE_W, CORR],
            ["電梯", 0, ROW_H + CORR, CORE_W, ROW_H],
          ].map(([t, x, y, w, h]) => (
            <g key={t as string}>
              <rect x={(x as number) + 1.5} y={(y as number) + 1.5} width={(w as number) - 3} height={(h as number) - 3} />
              <text x={(x as number) + (w as number) / 2} y={(y as number) + (h as number) / 2 + 5} fontSize="13" fill="#5f6670">
                {t}
              </text>
            </g>
          ))}
        </g>
      )}
      {cells.map(({ r, x, y, w, h }) => {
        const st = stateOf(r);
        const [t1, t2] = labels(r);
        const cls = st === "nomatch" ? "busy" : st;
        const busyText = st === "used" ? "已使用（無法租借）" : st === "busy" ? "已被預約" : st === "nomatch" ? "不符條件" : null;
        const clickable = st === "free" || st === "sel";
        return (
          <g
            key={r.id}
            className={`rm ${cls}`}
            onClick={() => clickable && onToggle(r)}
            role={clickable ? "button" : undefined}
            aria-pressed={st === "sel"}
            aria-label={`${t1} ${t2} ${busyText ?? ""}`}
          >
            <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} rx="1" />
            <text className="t1" x={x + w / 2} y={y + h / 2 - 2} style={{ fontSize: fit(t1, w, r.bookable ? 18 : 13) }}>
              {t1}
            </text>
            {(t2 || busyText) && (
              <text className="t2" x={x + w / 2} y={y + h / 2 + 17} style={{ fontSize: fit(busyText ?? t2, w, 12) }}>
                {busyText ?? t2}
              </text>
            )}
            {r.sample && (
              <text x={x + w - 7} y={y + 14} textAnchor="end" fontSize="9" fill={st === "sel" ? "#ffe3a3" : "#b07a17"}>
                示意
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
