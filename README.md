# 世新大學教室借用系統

參考「合一堂場地借用系統」的版面做成的世新大學校園版本：
**校園地圖 → 大樓剖面圖 → 樓層平面圖 → 點教室 → 填表送出 → 管理員審核 → Email 通知**。

技術：Next.js 16（App Router）＋ PostgreSQL，部署在 Vercel。

## 功能

| 頁面 | 說明 |
|---|---|
| `/` | 首頁：「我知道要借哪裡」、「幫我找教室」兩個入口 |
| `/book?mode=venue` | 先選時間 → 校園地圖（各棟顯示幾間有空）→ 大樓剖面圖（各樓層 x/y 空）→ 樓層平面圖點選教室，一次最多 5 間 |
| `/book?mode=match` | 輸入人數、設備、大樓、類型，列出有空的場地 |
| `/board` | 場地總表：一週 × 某棟大樓，看哪些時段被借走（只顯示使用單位，不顯示個資） |
| `/my` | 我的預約：查狀態、取消 |
| `/admin` | 管理員：核准 / 不核准（可加備註、同一批一次核准）、管理使用者權限 |
| `/login`、`/register` | 帳號（可限制只能用學校信箱註冊） |

其他：
- 同一時段同一間教室不會被重複借走（送出時資料庫鎖定檢查）
- 「每週固定使用」可一次申請連續 2–18 週
- 審核中的時段也會先佔住，避免兩個人同時申請同一間
- 送出申請、審核結果都會寄 Email；沒設定 SMTP 時只會印在伺服器 log

## 學期課表（上課中的教室 = 已使用，無法租借）

`src/data/timetable-115-1.json` 是從世新「學期開課一覽表」（在校生 → 開課查課）擷取的 115 學年度第 1 學期課表：
126 間教室、1,758 個上課時段（不含 Y 開頭的虛擬教室、上海專班 N 教室）。

- 上課期間 2026-09-14 ～ 2027-01-16，國定假日不算上課
- 節次換算：第 1 節 08:10–09:00 … 第 14 節 21:10–22:00
- 單週／雙週課程只擋對應的週次
- 借教室時，上課中的教室在平面圖上顯示「已使用（無法租借）」，送出申請也會被擋下；總表會列出課名和時間

換學期時：重新擷取課表、產生新的 JSON（格式同上），在 `src/lib/timetable.ts` 改 import 的檔名和學期日期即可。

## 修改教室資料

**所有大樓、樓層、教室都在 `src/lib/campus.ts`**，改這個檔案就好，不用動資料庫。

- `J` 新聞大樓、`C` 傳播大廈、`S` 舍我樓辦公區的房號來自公開資料
- 上課教室（R、M、G、L、W、A、V、CB…）已依 115-1 課表換成真實房號；**容量是預估值**，拿到正確數字再改
- 世新會館（U）查無課表資料，仍是「示意資料」
- 平面圖是依教室清單自動排出來的示意格局（左邊樓梯電梯廁所、教室排在走廊兩側），不是真實比例
- 校園地圖上各棟的位置在每棟大樓的 `map: { x, y, w, h }`，畫布大小 1000 × 660

## 本機執行

需要 Node.js 20 以上和一個 PostgreSQL 資料庫（本機或 Neon 都可以）。

```bash
npm install
cp .env.example .env      # 填入 DATABASE_URL、AUTH_SECRET、ADMIN_EMAIL、ADMIN_PASSWORD
npm run db:setup          # 建資料表 + 建管理員帳號（可省略，第一次連線也會自動建表）
npm run dev               # 打開 http://localhost:3000
```

## 部署到 Vercel

1. 把這個資料夾 push 成 GitHub repo（`.env` 在 `.gitignore` 裡，不會被上傳）。
2. Vercel → Add New → Project → 匯入這個 repo → Deploy。
3. 專案的 **Storage** 分頁 → Create Database → **Neon**（免費方案）→ 連到這個專案。Vercel 會自動加上 `DATABASE_URL`／`POSTGRES_URL`。
4. Deployments → 最新一次 → Redeploy，讓新的環境變數生效。
5. 打開網站 → 註冊。**第一個註冊的帳號會自動成為管理員**，所以請自己先註冊。

不用另外建資料表（第一次連線會自動建立），也不一定要設 `AUTH_SECRET`（沒設定時會由資料庫連線字串推導）。
其他環境變數都是選填：`ADMIN_EMAIL`（指定管理員信箱）、`ALLOWED_EMAIL_DOMAIN`（只收學校信箱）、`SMTP_*`（寄信）、`APP_URL`。

### 寄信（Gmail 範例）

Google 帳戶開兩步驟驗證 → 建立「應用程式密碼」，然後：

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=你的帳號@gmail.com
SMTP_PASS=16 碼應用程式密碼
MAIL_FROM="世新教室借用系統 <你的帳號@gmail.com>"
ADMIN_NOTIFY_EMAIL=管理員信箱
```

## 檔案結構

```
src/
  lib/campus.ts        ← 大樓 / 樓層 / 教室資料（最常改的檔案）
  lib/bookings.ts      預約邏輯、衝突檢查
  lib/auth.ts          登入（JWT cookie）
  lib/mail.ts          寄信
  lib/time.ts          日期時間工具（可借時段 07:00–22:00，可在這裡改）
  components/
    BookFlow.tsx       借教室主流程
    CampusMap.tsx      校園地圖
    BuildingSection.tsx 大樓剖面圖
    FloorPlan.tsx      樓層平面圖（自動排版）
    BookingForm.tsx    申請表
    Board.tsx          場地總表
    Admin.tsx          管理員審核
  app/api/...          後端 API
db/schema.sql          資料表
scripts/setup-db.mjs   建表 + 建管理員
```

## 之後可以加的

- 註冊時寄驗證信（確認是本人的學校信箱）
- 管理員在後台封鎖某間教室某段時間（例如上課時段）
- 匯入學校課表，上課中的教室自動顯示為不可借
- LINE 通知
