"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLinks({ admin }: { admin: boolean }) {
  const p = usePathname();
  const items = [
    { href: "/book", label: "借教室" },
    { href: "/board", label: "總表" },
    ...(admin ? [{ href: "/admin", label: "審核" }] : []),
  ];
  return (
    <nav className="nav">
      {items.map((i) => (
        <Link key={i.href} href={i.href} className={p.startsWith(i.href) ? "on" : ""}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
