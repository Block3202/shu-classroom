// 首頁的線稿插畫：簡化的校園大樓（原創示意，不是實景照片）
export default function HeroArt() {
  const towerFloors = Array.from({ length: 12 }, (_, i) => i);
  const lowFloors = Array.from({ length: 5 }, (_, i) => i);
  return (
    <svg className="hero-art" viewBox="0 0 420 340" fill="none" stroke="#2b3546" strokeWidth="1.2" aria-hidden>
      <defs>
        <linearGradient id="glass" x1="0" x2="1">
          <stop offset="0" stopColor="#d7e9f8" />
          <stop offset="1" stopColor="#f4f9fd" />
        </linearGradient>
      </defs>
      {/* ground */}
      <line x1="10" y1="318" x2="410" y2="318" strokeWidth="1.6" />
      {/* tower */}
      <rect x="170" y="30" width="120" height="288" fill="#fffdf8" />
      <rect x="182" y="18" width="96" height="12" fill="#ede7da" />
      {towerFloors.map((i) => (
        <g key={i}>
          <line x1="170" x2="290" y1={54 + i * 22} y2={54 + i * 22} strokeOpacity=".55" />
          {[0, 1, 2, 3, 4].map((j) => (
            <rect key={j} x={178 + j * 22} y={36 + i * 22} width="16" height="13" fill="url(#glass)" strokeOpacity=".6" />
          ))}
        </g>
      ))}
      {/* low block */}
      <rect x="40" y="200" width="130" height="118" fill="#fffdf8" />
      {lowFloors.map((i) => (
        <g key={i}>
          <line x1="40" x2="170" y1={222 + i * 22} y2={222 + i * 22} strokeOpacity=".5" />
          {[0, 1, 2, 3, 4].map((j) => (
            <rect key={j} x={50 + j * 23} y={205 + i * 22} width="15" height="12" fill="url(#glass)" strokeOpacity=".6" />
          ))}
        </g>
      ))}
      {/* right wing */}
      <rect x="290" y="150" width="90" height="168" fill="#fffdf8" />
      <path d="M290 150 L335 128 L380 150" fill="#ede7da" />
      {Array.from({ length: 7 }, (_, i) => (
        <line key={i} x1="290" x2="380" y1={172 + i * 22} y2={172 + i * 22} strokeOpacity=".5" />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} x="300" y={155 + i * 22} width="70" height="10" fill="url(#glass)" strokeOpacity=".5" />
      ))}
      {/* entrance + trees */}
      <rect x="215" y="290" width="30" height="28" fill="#e2eef8" />
      <circle cx="28" cy="296" r="14" fill="#e3ecd8" />
      <line x1="28" y1="310" x2="28" y2="318" />
      <circle cx="398" cy="298" r="11" fill="#e3ecd8" />
      <line x1="398" y1="309" x2="398" y2="318" />
      {/* clouds */}
      <path d="M40 70 q8 -14 22 -6 q8 -10 20 0 q12 0 10 10 h-56 q-6 -4 4 -4z" fill="#fff" />
      <path d="M330 60 q6 -10 16 -4 q8 -8 16 0 q10 0 8 8 h-44z" fill="#fff" />
    </svg>
  );
}
