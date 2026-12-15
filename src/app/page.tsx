import Link from "next/link";
import HeroArt from "@/components/HeroArt";

export default function Home() {
  return (
    <main>
      <section className="hero">
        <div>
          <h1>
            查空教室
            <br />
            <em>借場地</em>
          </h1>
          <p>
            選好時間和教室
            <br />
            管理員審核後 Email 通知
          </p>
        </div>
        <HeroArt />
      </section>

      <div className="entry">
        <Link href="/book?mode=venue" className="main">
          <span className="ico">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="2" y="2" width="14" height="14" />
              <path d="M2 7h14M7 7v9M11 2v5" />
            </svg>
          </span>
          <span>
            <b>我知道要借哪裡</b>
            <small>從校園地圖 → 大樓 → 樓層平面圖直接點教室</small>
          </span>
          <span className="arr">→</span>
        </Link>
        <Link href="/book?mode=match">
          <span className="ico">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="7.5" cy="7.5" r="5" />
              <path d="M11.5 11.5 16 16" />
            </svg>
          </span>
          <span>
            <b>幫我找教室</b>
            <small>依人數和設備，推薦有空的教室</small>
          </span>
          <span className="arr">→</span>
        </Link>
      </div>

      <div className="sublinks">
        <Link href="/board">場地總表</Link>
        <Link href="/my">查詢預約</Link>
        <Link href="/register">註冊帳號</Link>
      </div>
    </main>
  );
}
