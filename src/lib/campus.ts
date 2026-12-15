// =====================================================================
// 世新大學校園資料：大樓、樓層、教室
// ---------------------------------------------------------------------
// 這個檔案就是整個系統的「場地清單」。要新增 / 修改教室，只要改這裡。
//
// 資料來源：
//  - 大樓代碼：世新圖傳系《新生報YOU知》2-4 教室代碼與地圖
//  - J、C、S 各樓層教室：Dcard 世新板《我世新人求生指南 地圖篇》
//  - 大禮堂小閣樓、戶外場地名稱：世新大學校內空間借用申請表
//  - R、M、G、L、W、A、V 等上課教室：115-1 學期開課一覽表（出現在課表上的教室）
// 教室容量多為預估值；世新會館（U）查無課表資料，仍為「示意資料」。
// =====================================================================

export const EQUIPMENT = ["投影機", "電腦", "音響", "麥克風", "白板", "攝影燈光"] as const;
export type Equip = (typeof EQUIPMENT)[number];

export type RoomKind =
  | "classroom" // 一般教室
  | "computer" // 電腦教室
  | "lab" // 專業教室 / 工作室
  | "studio" // 攝影棚 / 直播室
  | "meeting" // 研討室 / 會議室
  | "hall" // 演講廳 / 多功能廳
  | "discussion" // 討論室
  | "outdoor" // 戶外場地
  | "office" // 辦公室（不開放借用）
  | "service"; // 廁所、餐廳等設施（不開放借用）

export const KIND_LABEL: Record<RoomKind, string> = {
  classroom: "教室",
  computer: "電腦教室",
  lab: "專業教室",
  studio: "攝影棚",
  meeting: "研討室",
  hall: "演講廳",
  discussion: "討論室",
  outdoor: "戶外場地",
  office: "辦公室",
  service: "設施",
};

export interface Room {
  id: string; // 房號，也是資料庫裡的 room_id，例如 J301
  name: string; // 顯示名稱
  kind: RoomKind;
  capacity: number;
  equipment: Equip[];
  bookable: boolean;
  span?: number; // 平面圖上的相對寬度（預設依容量計算）
  sample?: boolean; // true = 示意資料
}

export interface Floor {
  level: string; // "B1" "1F" ...
  rooms: Room[];
  note?: string;
}

export interface Building {
  code: string; // URL 用代碼
  letter: string; // 教室代碼字母
  name: string;
  floors: Floor[]; // 由低到高
  map: { x: number; y: number; w: number; h: number; tall?: boolean };
  sample?: boolean; // 整棟為示意資料
  bookable?: boolean; // false = 只顯示在地圖上
  description?: string;
}

// ---------- 建立教室的小工具 ----------
const STD: Equip[] = ["投影機", "白板", "音響", "麥克風"];

function cls(id: string, capacity = 60, name?: string, extra: Partial<Room> = {}): Room {
  return { id, name: name ?? id, kind: "classroom", capacity, equipment: STD, bookable: true, ...extra };
}
function pc(id: string, name = "電腦教室", capacity = 50, extra: Partial<Room> = {}): Room {
  return { id, name, kind: "computer", capacity, equipment: [...STD, "電腦"], bookable: true, ...extra };
}
function meet(id: string, name = "教學研討室", capacity = 20, extra: Partial<Room> = {}): Room {
  return { id, name, kind: "meeting", capacity, equipment: ["投影機", "白板"], bookable: true, ...extra };
}
function lab(id: string, name: string, capacity = 30, equipment: Equip[] = ["投影機", "白板"], extra: Partial<Room> = {}): Room {
  return { id, name, kind: "lab", capacity, equipment, bookable: true, ...extra };
}
function studio(id: string, name: string, capacity = 20, extra: Partial<Room> = {}): Room {
  return { id, name, kind: "studio", capacity, equipment: ["攝影燈光", "音響", "麥克風"], bookable: true, ...extra };
}
function hall(id: string, name: string, capacity: number, extra: Partial<Room> = {}): Room {
  return { id, name, kind: "hall", capacity, equipment: ["投影機", "音響", "麥克風", "電腦"], bookable: true, ...extra };
}
function off(id: string, name: string, span = 1, extra: Partial<Room> = {}): Room {
  return { id, name, kind: "office", capacity: 0, equipment: [], bookable: false, span, ...extra };
}
function svc(id: string, name: string, span = 1): Room {
  return { id, name, kind: "service", capacity: 0, equipment: [], bookable: false, span };
}

// ---------- 大樓資料 ----------
// 有出現在 115-1 課表上的教室 = 真實存在的上課教室（容量為預估值，拿到正確數字再改）
const cl = (ids: string[], capacity = 60) => ids.map((id) => cls(id, capacity));
const sport = (id: string, name: string, capacity = 40): Room => ({
  id, name, kind: "lab", capacity, equipment: ["音響"], bookable: true,
});

export const BUILDINGS: Building[] = [
  {
    code: "J",
    letter: "J",
    name: "新聞大樓",
    description: "新聞系、圖文傳播系；站在前校門口時位於左手邊",
    map: { x: 318, y: 520, w: 132, h: 78 },
    floors: [
      { level: "1F", rooms: [cls("J101"), lab("J102", "創意多媒體教室", 40, ["投影機", "電腦", "白板"]), cls("J103"), off("J104", "檔案室")] },
      {
        level: "2F",
        rooms: [
          cls("J201", 50),
          off("J202", "主任辦公室"),
          lab("J221", "網版印刷教室", 30),
          lab("J222", "J222 攝影教室", 40, ["投影機", "攝影燈光"]),
          studio("J223", "J223 影棚"),
          off("J224", "系學會"),
        ],
      },
      {
        level: "3F",
        rooms: [
          cls("J301"),
          meet("J302"),
          cls("J303"),
          cls("J306"),
          pc("J307", "多媒體電腦教室", 45),
          lab("J308", "流行音樂工作站", 20, ["音響", "麥克風", "電腦"]),
          cls("J310"),
          cls("J311"),
          cls("J312"),
        ],
      },
      { level: "4F", rooms: [cls("J401"), cls("J402"), cls("J403"), cls("J404"), off("J405", "器材室")] },
      {
        level: "5F",
        rooms: [
          off("J501", "色彩管理中心"),
          lab("J502", "數位攝影暨輸出中心", 20, ["電腦", "攝影燈光"]),
          studio("J503", "攝影棚 J503"),
          studio("J504", "攝影棚 J504"),
          off("J505", "攝影棚器材室"),
        ],
      },
    ],
  },
  {
    code: "W",
    letter: "W",
    name: "世界大廈",
    description: "站在前校門口時位於右手邊，與新聞大樓相對",
    map: { x: 560, y: 520, w: 120, h: 78 },
    floors: [
      { level: "1F", rooms: [off("W101", "電腦維修")] },
      { level: "3F", rooms: [sport("W301", "飛輪教室 W301", 30)] },
      { level: "4F", rooms: [cls("W401")] },
    ],
  },
  {
    code: "L",
    letter: "L",
    name: "圖書館",
    description: "1F 雲端學習區、6F 電話亭 KTV 與影音空間",
    map: { x: 250, y: 380, w: 130, h: 92 },
    floors: [
      { level: "1F", rooms: [off("L-1F", "雲端學習區", 3), cls("L101", 40)] },
      { level: "4F", rooms: [cls("L404", 40), cls("L405", 40), pc("L406", "電腦教室 L406"), cls("L407", 40)] },
      { level: "5F", rooms: [cls("L501"), pc("L502", "電腦教室 L502")] },
      {
        level: "6F",
        note: "電話亭 KTV 每組 30 分鐘",
        rooms: [
          { id: "L-KTV1", name: "電話亭KTV 1", kind: "discussion", capacity: 4, equipment: ["音響", "麥克風"], bookable: true },
          { id: "L-KTV2", name: "電話亭KTV 2", kind: "discussion", capacity: 4, equipment: ["音響", "麥克風"], bookable: true },
          off("L-6F", "影音欣賞・遊戲互動區", 3),
        ],
      },
    ],
  },
  {
    code: "ADMIN",
    letter: "",
    name: "行政大樓",
    bookable: false,
    description: "行政單位，不開放借用",
    map: { x: 410, y: 408, w: 96, h: 64 },
    floors: [],
  },
  {
    code: "A",
    letter: "A",
    name: "大禮堂",
    description: "大型活動、典禮；小閣樓位於 B1、1F、2F；4–6F 為體育教室",
    map: { x: 640, y: 390, w: 150, h: 90 },
    floors: [
      { level: "B2", rooms: [sport("A-B2", "體適能教室 AB201", 30)] },
      { level: "B1", rooms: [hall("A-B1", "小閣樓 B1", 60), svc("A-B1-s", "後台・儲藏")] },
      { level: "1F", rooms: [hall("A-1F", "大禮堂", 800, { span: 3 }), hall("A-1F-loft", "小閣樓 1F", 40), cls("A101", 50), cls("A103", 50)] },
      { level: "2F", rooms: [hall("A201", "A201 良彥講堂", 150), hall("A-2F", "小閣樓 2F", 40)] },
      { level: "4F", rooms: [sport("A402", "A402 室內球場", 100)] },
      { level: "5F", rooms: [sport("A501", "A501 體適能中心", 40)] },
      {
        level: "6F",
        rooms: [
          sport("A603", "A603 桌球教室", 30),
          sport("A604", "A604 柔道教室", 30),
          sport("A605", "A605 舞蹈教室", 30),
          sport("A606", "A606 光影互動教室", 30),
        ],
      },
    ],
  },
  {
    code: "U",
    letter: "U",
    name: "世新會館",
    sample: true,
    map: { x: 820, y: 470, w: 110, h: 78 },
    floors: [
      { level: "1F", rooms: [svc("U-lobby", "大廳", 2), hall("U101", "多功能會議廳", 120, { sample: true })] },
      { level: "2F", rooms: [meet("U201", "會議室 U201", 30, { sample: true }), meet("U202", "會議室 U202", 30, { sample: true })] },
      { level: "3F", rooms: [meet("U301", "會議室 U301", 20, { sample: true }), off("U-3F", "住宿區", 2, { sample: true })] },
    ],
  },
  {
    code: "V",
    letter: "V",
    name: "LVS 基地",
    description: "LVS 智能攝製基地・虛擬製作攝影棚",
    map: { x: 830, y: 330, w: 120, h: 70 },
    floors: [{ level: "1F", rooms: [studio("V101", "V101 LVS 虛擬攝影棚", 30)] }],
  },
  {
    code: "RS",
    letter: "R/S",
    name: "舍我樓",
    description: "出電梯左邊是 R 教室區、右邊是 S 辦公區",
    map: { x: 410, y: 210, w: 170, h: 120, tall: true },
    floors: [
      { level: "1F", rooms: [cls("R101"), cls("R102"), svc("S101", "S101 餐廳", 2), off("S102", "S102 醫務室（AED）")] },
      {
        level: "2F",
        rooms: [
          ...cl(["R201", "R202", "R203"]),
          lab("S201", "語言教室 S201", 45, ["投影機", "音響", "電腦"]),
          lab("S203", "語言教室 S203", 45, ["投影機", "音響", "電腦"]),
          lab("S205", "語言教室 S205", 45, ["投影機", "音響", "電腦"]),
          off("S206", "外語中心・英檢辦公室"),
        ],
      },
      {
        level: "3F",
        rooms: [
          ...cl(["R301", "R302", "R303"]),
          meet("S301", "教學研討室 S301"),
          pc("S303", "電腦教室 S303"),
          lab("S304", "語言教室 S304", 45, ["投影機", "音響", "電腦"]),
          cls("S305", 50, "S305 教室"),
        ],
      },
      { level: "4F", rooms: [...cl(["R401", "R402", "R403"]), off("S401", "廣電系辦"), off("S405", "教學發展中心"), meet("S406", "會議室 S406", 24)] },
      { level: "5F", rooms: [...cl(["R501", "R502", "R503"]), off("S501", "華語文中心"), off("S503", "S503–S516 教師研究室", 2)] },
      { level: "6F", rooms: [...cl(["R601", "R602", "R603"]), off("S601", "社心系辦"), off("S602", "S602–S616 教師研究室", 2)] },
      { level: "7F", rooms: [cls("R701"), cls("R704", 40), off("S701", "英語系辦"), meet("S702-2", "教學研討室 S702-2", 16)] },
      { level: "8F", rooms: [cls("R802", 40), off("S801", "法律系辦"), off("S804", "法律與智財資料中心")] },
      { level: "9F", rooms: [cls("R901"), lab("R903", "R903 數位聲音教室", 40, ["電腦", "音響"]), off("S901", "資訊傳播學系"), off("S902", "人社院・通識中心")] },
      { level: "10F", rooms: [cls("R1001"), off("S1002", "性別研究所"), off("S1004", "S1004–S1016 教師研究室", 2)] },
      { level: "11F", rooms: [off("S1101", "日文系辦"), off("S1102", "中文系辦"), off("S1103", "S1103–S1116 教師研究室", 2)] },
      {
        level: "12F",
        rooms: [
          off("S1201", "舍我紀念館", 2),
          hall("S1203", "會議廳 S1203", 80),
          hall("S1204", "會議廳 S1204", 60),
          off("S1208", "數位典藏室"),
        ],
      },
    ],
  },
  {
    code: "C",
    letter: "C",
    name: "傳播大廈",
    description: "傳播學院；地下有 CB1–CB3 三層",
    map: { x: 640, y: 215, w: 150, h: 110, tall: true },
    floors: [
      {
        level: "B3",
        rooms: [
          cls("CB301"),
          lab("CB302", "專業調光教室", 30, ["攝影燈光", "投影機"]),
          cls("CB303"),
          cls("CB304"),
          cls("CB305"),
          studio("CB306", "直播室", 15),
          cls("CB307"),
          cls("CB308"),
          hall("CB309", "多功能教室", 80),
        ],
      },
      { level: "B2", rooms: [cls("CB201"), cls("CB202"), cls("CB203"), off("CB204", "教師休息室"), cls("CB205"), cls("CB206")] },
      { level: "B1", rooms: [cls("CB101"), cls("CB103"), cls("CB105")] },
      {
        level: "1F",
        rooms: [
          cls("C101"),
          off("C102", "博士生自修室"),
          off("C103", "傳院辦公室"),
          off("C104", "影視製作暨實習中心"),
          meet("C105", "會議室 C105", 24),
          off("C106", "自由上網區"),
        ],
      },
      { level: "2F", rooms: [off("C201", "系辦公室"), meet("C203"), off("C204", "系學會"), off("C217", "教研室"), meet("C218"), cls("C219", 40), cls("C220")] },
      { level: "3F", rooms: [off("C301", "新聞系辦"), off("C317", "教研室"), cls("C318"), cls("C319", 40), cls("C320", 40)] },
      { level: "4F", rooms: [off("C401", "系辦公室"), off("C405", "系學會"), cls("C419")] },
      {
        level: "5F",
        rooms: [
          off("C501", "口傳系辦"),
          meet("C505", "會議室 C505", 24),
          off("C514", "系學會"),
          off("C515", "觀察室"),
          hall("C516", "多功能教室", 80),
          meet("C517", "教學研討室", 40),
        ],
      },
      { level: "6F", rooms: [off("C601", "數媒系辦"), off("C605", "系學會"), off("C617", "研究生自修室"), off("C618", "研究生自修室")] },
    ],
  },
  {
    code: "G",
    letter: "G",
    name: "通識大樓",
    map: { x: 200, y: 225, w: 130, h: 88 },
    floors: [
      { level: "3F", rooms: cl(["G301", "G302", "G303"]) },
      { level: "4F", rooms: cl(["G401", "G402", "G403"]) },
      { level: "5F", rooms: cl(["G501", "G502", "G503"]) },
      { level: "6F", rooms: [pc("G601", "電腦教室 G601"), pc("G602", "電腦教室 G602")] },
      { level: "7F", rooms: cl(["G701", "G702"]) },
    ],
  },
  {
    code: "M",
    letter: "M",
    name: "管理學院大樓",
    description: "資管、企管、觀光等系；B1 國際會議廳",
    map: { x: 430, y: 50, w: 200, h: 100, tall: true },
    floors: [
      { level: "B1", note: "國際會議廳另需繳費，送出後由總務處聯繫", rooms: [hall("M-B1", "國際會議廳", 300, { span: 4 }), svc("M-B1-s", "控制室")] },
      { level: "1F", rooms: [studio("MR101", "MR101 影棚", 40), svc("M-lobby", "大廳")] },
      { level: "2F", rooms: [cls("M201", 80)] },
      { level: "3F", rooms: [...cl(["M301", "M302"]), ...["M303", "M304", "M305", "M306", "M307", "M308"].map((id) => pc(id, `電腦教室 ${id}`))] },
      { level: "4F", rooms: cl(["M403", "M404", "M405", "M406", "M407", "M408", "M409", "M410", "M411", "M412", "M413"]) },
      { level: "5F", rooms: [off("M521", "管理學院辦公室"), cls("M532", 40)] },
      { level: "6F", rooms: [cls("M618", 40), off("M622", "資管系辦"), cls("M633", 80)] },
      { level: "7F", rooms: [cls("M735", 40), cls("M736", 40)] },
    ],
  },
  {
    code: "OUT",
    letter: "",
    name: "戶外場地",
    description: "舍我樓廣場、八風舞台、言論廣場、管院小舞台",
    map: { x: 0, y: 0, w: 0, h: 0 },
    floors: [
      {
        level: "戶外",
        rooms: [
          { id: "OUT-SW", name: "舍我樓廣場", kind: "outdoor", capacity: 300, equipment: [], bookable: true, span: 2 },
          { id: "OUT-8W", name: "八風舞台", kind: "outdoor", capacity: 200, equipment: ["音響"], bookable: true, span: 2 },
          { id: "OUT-YL", name: "言論廣場", kind: "outdoor", capacity: 150, equipment: [], bookable: true, span: 2 },
          { id: "OUT-MS", name: "管院小舞台", kind: "outdoor", capacity: 100, equipment: [], bookable: true, span: 2 },
        ],
      },
    ],
  },
];

// 戶外場地在地圖上的位置（示意）
export const OUTDOOR_PINS: { roomId: string; x: number; y: number }[] = [
  { roomId: "OUT-SW", x: 495, y: 355 },
  { roomId: "OUT-8W", x: 595, y: 352 },
  { roomId: "OUT-YL", x: 520, y: 470 },
  { roomId: "OUT-MS", x: 660, y: 120 },
];

// ---------- 查詢工具 ----------
export interface RoomRef {
  room: Room;
  building: Building;
  floor: Floor;
}

const ROOM_INDEX = new Map<string, RoomRef>();
for (const b of BUILDINGS) for (const f of b.floors) for (const r of f.rooms) ROOM_INDEX.set(r.id, { room: r, building: b, floor: f });

export function getRoom(id: string): RoomRef | undefined {
  return ROOM_INDEX.get(id);
}
export function getBuilding(code: string): Building | undefined {
  return BUILDINGS.find((b) => b.code === code);
}
export function bookableRooms(b?: Building): RoomRef[] {
  return [...ROOM_INDEX.values()].filter((r) => r.room.bookable && (!b || r.building === b));
}
export function roomLabel(id: string): string {
  const ref = getRoom(id);
  if (!ref) return id;
  const { room, building, floor } = ref;
  const name = room.name === room.id ? room.id : room.name.includes(room.id) ? room.name : `${room.id} ${room.name}`;
  return building.code === "OUT" ? name : `${building.name} ${floor.level}・${name}`;
}

const CODE_RE = /^[A-Z]{1,2}B?\d{3,4}(-\d)?$/;
/** 房號＋名稱，例如「J221 網版印刷教室」「J301」「大禮堂」 */
export function shortName(r: Room): string {
  if (!CODE_RE.test(r.id)) return r.name;
  const rest = r.name.replace(r.id, "").trim();
  return rest ? `${r.id} ${rest}` : r.id;
}
