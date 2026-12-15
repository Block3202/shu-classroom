import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import Admin from "@/components/Admin";

export const metadata = { title: "審核 - 世新大學教室借用系統" };

export default async function Page() {
  const user = await currentUser().catch(() => null);
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") return <main className="page"><p className="center">這個頁面只有管理員可以使用。</p></main>;
  return <Admin />;
}
