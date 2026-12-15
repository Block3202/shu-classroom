import Link from "next/link";
import { currentUser, type SessionUser } from "@/lib/auth";
import NavLinks from "./NavLinks";
import LogoutButton from "./LogoutButton";

export default async function Header() {
  let user: SessionUser | null = null;
  try {
    user = await currentUser();
  } catch {
    user = null;
  }
  return (
    <header className="hdr">
      <Link href="/" className="brand">
        <span className="brand-mark">SHU</span>
        <span>
          世新<span className="full">大學</span>教室借用
        </span>
      </Link>
      <NavLinks admin={user?.role === "admin"} />
      <div className="hdr-right">
        <Link href="/my">查預約</Link>
        {user ? (
          <>
            <span className="who">{user.name}</span>
            <LogoutButton />
          </>
        ) : (
          <Link href="/login" className="btn primary sm">
            登入
          </Link>
        )}
      </div>
    </header>
  );
}
