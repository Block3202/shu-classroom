import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { err, json } from "../../_util";

export async function GET(req: Request) {
  const user = await currentUser();
  if (user?.role !== "admin") return err("沒有權限", 403);
  const status = new URL(req.url).searchParams.get("status") || "pending";
  const statuses = status === "all" ? ["pending", "approved", "rejected", "cancelled"] : [status];
  const rows = await db()`
    SELECT b.id, b.room_id, to_char(b.date,'YYYY-MM-DD') AS date, b.start_min, b.end_min, b.unit, b.purpose,
           b.attendees, b.note, b.status, b.series_id, b.admin_note, b.created_at,
           u.name AS user_name, u.email AS user_email, u.student_id, u.department, u.phone
    FROM bookings b JOIN users u ON u.id = b.user_id
    WHERE b.status = ANY(${statuses})
    ORDER BY ${status === "pending" ? db()`b.created_at ASC` : db()`b.date DESC, b.start_min DESC`}
    LIMIT 500`;
  return json({ bookings: rows });
}
