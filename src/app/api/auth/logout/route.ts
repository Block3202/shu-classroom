import { clearSession } from "@/lib/auth";
import { json } from "../../_util";

export async function POST() {
  await clearSession();
  return json({ ok: true });
}
