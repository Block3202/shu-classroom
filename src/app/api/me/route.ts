import { currentUser } from "@/lib/auth";
import { json } from "../_util";

export async function GET() {
  return json({ user: await currentUser() });
}
