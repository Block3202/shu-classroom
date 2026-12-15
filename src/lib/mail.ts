import nodemailer from "nodemailer";

let transporter: nodemailer.Transporter | null | undefined;

function getTransport() {
  if (transporter !== undefined) return transporter;
  const host = process.env.SMTP_HOST;
  if (!host) return (transporter = null);
  const port = Number(process.env.SMTP_PORT || 465);
  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  return transporter;
}

export async function sendMail(to: string | string[], subject: string, text: string) {
  const list = (Array.isArray(to) ? to : to.split(",")).map((s) => s.trim()).filter(Boolean);
  if (list.length === 0) return;
  const t = getTransport();
  if (!t) {
    console.log(`[mail:未設定 SMTP] to=${list.join(",")} subject=${subject}\n${text}`);
    return;
  }
  try {
    await t.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to: list, subject, text });
  } catch (e) {
    // 寄信失敗不影響預約本身
    console.error("[mail] 寄信失敗", e);
  }
}

export const appUrl = () =>
  (
    process.env.APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL : "http://localhost:3000")
  ).replace(/\/$/, "");
