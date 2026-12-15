import { busyRoomIds, validateSlot } from "@/lib/bookings";
import { roomsInClass } from "@/lib/timetable";
import { err, json } from "../_util";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const date = u.searchParams.get("date");
  const start = Number(u.searchParams.get("start"));
  const end = Number(u.searchParams.get("end"));
  const bad = validateSlot(date, start, end);
  if (bad) return err(bad);
  return json({ busy: await busyRoomIds(date!, start, end), used: roomsInClass(date!, start, end) });
}
