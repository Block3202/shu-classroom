"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const params = useSearchParams();
  const next = params.get("next")?.startsWith("/") ? params.get("next")! : "/book";
  const [f, setF] = useState({ email: "", password: "", name: "", studentId: "", department: "", phone: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const r = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(f),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "失敗");
      location.href = mode === "login" && j.role === "admin" && next === "/book" ? "/admin" : next;
    } catch (e) {
      setError(e instanceof Error ? e.message : "失敗");
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <form className="card auth" onSubmit={submit}>
        <h1>{mode === "login" ? "登入" : "註冊帳號"}</h1>
        {mode === "register" && (
          <>
            <div className="field">
              <label>姓名</label>
              <input type="text" required value={f.name} onChange={set("name")} />
            </div>
            <div className="field">
              <label>學號</label>
              <input type="text" required value={f.studentId} onChange={set("studentId")} />
            </div>
            <div className="field">
              <label>系級 <small>（選填）</small></label>
              <input type="text" placeholder="例如：資管三" value={f.department} onChange={set("department")} />
            </div>
            <div className="field">
              <label>聯絡電話 <small>（選填）</small></label>
              <input type="tel" value={f.phone} onChange={set("phone")} />
            </div>
          </>
        )}
        <div className="field">
          <label>Email {mode === "register" && <small>（審核結果會寄到這裡）</small>}</label>
          <input type="email" required autoComplete="email" value={f.email} onChange={set("email")} />
        </div>
        <div className="field">
          <label>密碼 {mode === "register" && <small>（至少 8 個字元）</small>}</label>
          <input
            type="password"
            required
            minLength={mode === "register" ? 8 : undefined}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={f.password}
            onChange={set("password")}
          />
        </div>
        {error && <div className="errline">{error}</div>}
        <button className="btn primary" style={{ width: "100%", height: 42, marginTop: 6 }} disabled={busy}>
          {busy ? "處理中…" : mode === "login" ? "登入" : "註冊並登入"}
        </button>
        <p className="center muted" style={{ fontSize: 13, marginBottom: 0 }}>
          {mode === "login" ? (
            <>
              還沒有帳號？<Link href={`/register?next=${encodeURIComponent(next)}`} style={{ color: "var(--navy)" }}>註冊</Link>
            </>
          ) : (
            <>
              已經有帳號？<Link href={`/login?next=${encodeURIComponent(next)}`} style={{ color: "var(--navy)" }}>登入</Link>
            </>
          )}
        </p>
      </form>
    </main>
  );
}
