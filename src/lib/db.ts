import postgres from "postgres";

declare global {
  // eslint-disable-next-line no-var
  var __sql: ReturnType<typeof postgres> | undefined;
}

/** 資料庫連線字串：自己設定的 DATABASE_URL，或 Vercel 的 Neon 整合自動提供的 POSTGRES_URL */
export function databaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

function create() {
  const url = databaseUrl();
  if (!url) throw new Error("DATABASE_URL 尚未設定");
  return postgres(url, {
    ssl: /sslmode=require|neon\.tech|supabase/.test(url) ? "require" : undefined,
    max: 5,
    idle_timeout: 20,
    prepare: false, // 相容 Neon / Supabase 的連線池
  });
}

export function db() {
  if (!globalThis.__sql) globalThis.__sql = create();
  return globalThis.__sql;
}

// 第一次連線時自動建立資料表（已存在就跳過），部署後不用另外執行 db:setup
const SCHEMA = `CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name          TEXT NOT NULL,
  student_id    TEXT,
  department    TEXT,
  phone         TEXT,
  role          TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student','admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bookings (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  room_id     TEXT NOT NULL,
  date        DATE NOT NULL,
  start_min   INTEGER NOT NULL,
  end_min     INTEGER NOT NULL,
  unit        TEXT NOT NULL,
  purpose     TEXT NOT NULL,
  attendees   INTEGER NOT NULL DEFAULT 1,
  note        TEXT,
  status      TEXT NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending','approved','rejected','cancelled')),
  series_id   TEXT,
  admin_note  TEXT,
  reviewed_by INTEGER REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_min > start_min)
);

CREATE INDEX IF NOT EXISTS bookings_room_date ON bookings (room_id, date);
CREATE INDEX IF NOT EXISTS bookings_date ON bookings (date);
CREATE INDEX IF NOT EXISTS bookings_user ON bookings (user_id);
CREATE INDEX IF NOT EXISTS bookings_status ON bookings (status);
`;
let schemaReady: Promise<unknown> | null = null;
export function ensureSchema() {
  if (!schemaReady) {
    schemaReady = db()
      .unsafe(SCHEMA)
      .catch((e) => {
        schemaReady = null;
        throw e;
      });
  }
  return schemaReady;
}

export interface UserRow {
  id: number;
  email: string;
  password_hash: string;
  name: string;
  student_id: string | null;
  department: string | null;
  phone: string | null;
  role: "student" | "admin";
  created_at: Date;
}

export interface BookingRow {
  id: number;
  user_id: number;
  room_id: string;
  date: string;
  start_min: number;
  end_min: number;
  unit: string;
  purpose: string;
  attendees: number;
  note: string | null;
  status: "pending" | "approved" | "rejected" | "cancelled";
  series_id: string | null;
  admin_note: string | null;
  reviewed_at: Date | null;
  created_at: Date;
}

/** 讓 DATE 欄位以字串回傳（避免時區位移） */
export const DATE_STR = (col: string) => `to_char(${col}, 'YYYY-MM-DD')`;
