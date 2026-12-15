"use client";
import { BUILDINGS, OUTDOOR_PINS, getRoom } from "@/lib/campus";

export interface Count {
  free: number;
  total: number;
}

// 校園示意圖：位置依「前校門、新聞大樓在左、世界大樓在右、管理學院在山坡上」等描述排列，非實際比例
export default function CampusMap({
  counts,
  outdoorFree,
  hasSlot,
  onPick,
  onPickOutdoor,
}: {
  counts: Record<string, Count>;
  outdoorFree: Record<string, boolean>;
  hasSlot: boolean;
  onPick: (code: string) => void;
  onPickOutdoor: () => void;
}) {
  const trees: [number, number, number][] = [
    [120, 160, 16], [150, 470, 14], [96, 330, 12], [880, 150, 18], [920, 300, 14], [860, 600, 12],
    [360, 120, 12], [720, 120, 14], [180, 560, 13], [950, 420, 11], [300, 300, 9], [610, 470, 9],
  ];
  return (
    <div className="map-wrap">
      <svg viewBox="0 0 1000 660" role="img" aria-label="世新大學校園示意圖">
        <defs>
          <pattern id="grass" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#eef1e4" />
            <circle cx="2" cy="2" r=".7" fill="#d2dbc0" />
          </pattern>
        </defs>
        <rect width="1000" height="660" fill="url(#grass)" />
        {/* hill contours */}
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            d={`M0 ${190 - i * 34} C 220 ${130 - i * 30}, 380 ${40 - i * 26}, 520 ${30 - i * 24} S 860 ${110 - i * 30}, 1000 ${170 - i * 34}`}
            fill="none"
            stroke="#cfd6bd"
            strokeDasharray="4 5"
          />
        ))}
        {/* 木新路 */}
        <rect x="0" y="618" width="1000" height="42" fill="#d6d2c8" />
        <line x1="0" y1="639" x2="1000" y2="639" stroke="#fff" strokeWidth="2" strokeDasharray="18 14" />
        <text x="24" y="645" fontSize="13" fill="#6b665d" fontWeight="700">
          木新路
        </text>
        {/* campus walkways */}
        <path
          d="M505 618 L505 500 L505 360 L495 340 M505 470 L340 470 M505 470 L690 470 M505 360 L340 340 L270 320 M505 360 L700 330 M495 210 L530 160 L530 152 M700 330 L860 500"
          fill="none"
          stroke="#e6dfcf"
          strokeWidth="16"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M520 196 l14 -10 m-8 22 l14 -10 m-8 22 l14 -10" stroke="#c9c0ab" strokeWidth="2" />
        {/* main gate */}
        <g>
          <rect x="472" y="600" width="8" height="22" fill="#4a5363" />
          <rect x="530" y="600" width="8" height="22" fill="#4a5363" />
          <rect x="468" y="594" width="74" height="7" fill="#4a5363" />
          <text x="505" y="588" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#3b4656">
            前校門
          </text>
        </g>
        {trees.map(([x, y, r], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={r} fill="#d6e3c4" stroke="#aebf96" />
          </g>
        ))}

        {BUILDINGS.filter((b) => b.map.w > 0).map((b) => {
          const { x, y, w, h, tall } = b.map;
          const dx = tall ? 18 : 12;
          const dy = tall ? -14 : -9;
          const c = counts[b.code];
          const dim = b.bookable === false;
          return (
            <g
              key={b.code}
              className={`bld ${dim ? "dim" : ""}`}
              onClick={() => !dim && onPick(b.code)}
              role={dim ? undefined : "button"}
              aria-label={dim ? b.name : `${b.name}，${c ? `${c.free} 間有空` : ""}`}
            >
              <path className="roof" d={`M${x} ${y} l${dx} ${dy} h${w} l${-dx} ${-dy}z M${x + w} ${y} l${dx} ${dy} v${h} l${-dx} ${-dy}z`} />
              <rect className="face" x={x} y={y} width={w} height={h} />
              <text className="nm" x={x + w / 2} y={y + h / 2 - (dim ? 0 : 6)} textAnchor="middle">
                {b.name}
              </text>
              {!dim && (
                <>
                  <text className="cd" x={x + 8} y={y + 17}>
                    {b.letter}
                  </text>
                  <text className={`fr ${hasSlot && c && c.free === 0 ? "none" : ""}`} x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle">
                    {hasSlot && c ? `${c.free}/${c.total} 空` : c ? `${c.total} 間可借` : ""}
                  </text>
                  {b.sample && (
                    <text x={x + w - 6} y={y + h - 6} textAnchor="end" fontSize="10" fill="#a0701a">
                      示意資料
                    </text>
                  )}
                </>
              )}
            </g>
          );
        })}

        {OUTDOOR_PINS.map((p) => {
          const r = getRoom(p.roomId);
          if (!r) return null;
          const free = outdoorFree[p.roomId] ?? true;
          return (
            <g key={p.roomId} className="pin" onClick={onPickOutdoor} role="button" aria-label={r.room.name}>
              <circle cx={p.x} cy={p.y} r="7" style={{ fill: free ? undefined : "#aab2bb" }} />
              <text x={p.x + 11} y={p.y + 4}>
                {r.room.name}
              </text>
            </g>
          );
        })}

        <text x="986" y="606" textAnchor="end" fontSize="11" fill="#8b8678">
          校園示意圖・非實際比例
        </text>
      </svg>
    </div>
  );
}
