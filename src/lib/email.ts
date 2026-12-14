import nodemailer from "nodemailer";

// ==========================================
// SMTP AYARI
//
// Projede iki ayrı ad takımı kullanılmıştı: .env.example ve şifre
// sıfırlama SMTP_* adlarını, sipariş e-postaları EMAIL_SERVER_*
// adlarını okuyordu. Vercel'e .env.example'a bakılarak SMTP_*
// girilince sipariş e-postaları hiç gitmiyor, kod da bunu
// "başarılı" sayıp sessizce geçiyordu. Artık ikisi de geçerli;
// tüm e-postalar bu dosyadan gider.
// ==========================================

const env = (...names: string[]) => {
  for (const n of names) {
    const v = process.env[n];
    if (v && v.trim()) return v.trim();
  }
  return undefined;
};

const SMTP_USER = env("SMTP_USER", "EMAIL_SERVER_USER");
const SMTP_PASS = env("SMTP_PASS", "EMAIL_SERVER_PASSWORD");
const SMTP_HOST = env("SMTP_HOST", "EMAIL_SERVER_HOST") || "smtp.gmail.com";
const SMTP_PORT = Number(env("SMTP_PORT", "EMAIL_SERVER_PORT")) || 587;
const SMTP_SECURE = env("SMTP_SECURE", "EMAIL_SERVER_SECURE") === "true" || SMTP_PORT === 465;

/** Gönderen: SMTP_FROM tam adres ("ADJY <info@...>") olabilir */
function fromHeader(): string {
  const full = env("SMTP_FROM");
  if (full) return full;
  const name = env("EMAIL_FROM_NAME") || "ADJY";
  const address = env("EMAIL_FROM_ADDRESS") || SMTP_USER || "";
  return `"${name}" <${address}>`;
}

export function isEmailConfigured(): boolean {
  return !!(SMTP_USER && SMTP_PASS);
}

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_SECURE,
  auth: { user: SMTP_USER, pass: SMTP_PASS },
});

/** Sağlık kontrolü için: ayar var mı, SMTP sunucusu girişi kabul ediyor mu */
export async function emailHealth(): Promise<"ok" | "not_configured" | "error"> {
  if (!isEmailConfigured()) return "not_configured";
  try {
    await transporter.verify();
    return "ok";
  } catch (error) {
    console.error(
      "SMTP doğrulanamadı:",
      error instanceof Error ? error.message : "bilinmeyen hata"
    );
    return "error";
  }
}

type SendEmailOptions = {
  to: string;
  subject: string;
  html: string;
};

export type SendEmailResult =
  | { success: true; messageId: string }
  | { success: false; reason: "not_configured" | "send_failed"; error?: string };

export async function sendEmail({ to, subject, html }: SendEmailOptions): Promise<SendEmailResult> {
  if (!isEmailConfigured()) {
    console.error(
      `E-posta gönderilemedi: SMTP ayarlı değil (SMTP_USER/SMTP_PASS). Konu: ${subject}`
    );
    return { success: false, reason: "not_configured" };
  }

  try {
    const info = await transporter.sendMail({ from: fromHeader(), to, subject, html });
    console.log("E-posta gönderildi: %s", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    const message = error instanceof Error ? error.message : "bilinmeyen hata";
    console.error("E-posta gönderim hatası:", message);
    return { success: false, reason: "send_failed", error: message };
  }
}

import { OrderConfirmationEmail } from "@/components/emails/order-confirmation";
import { OrderStatusEmail } from "@/components/emails/order-status";

export async function sendOrderConfirmation(
  to: string,
  customerName: string,
  orderNumber: string,
  itemsDetails: { name: string, quantity: number, price: number }[],
  grandTotal: number
) {
  const html = OrderConfirmationEmail(orderNumber, customerName, itemsDetails, grandTotal);
  return sendEmail({
    to,
    subject: `Siparişiniz Alındı - #${orderNumber}`,
    html,
  });
}

export async function sendStatusUpdate(params: {
  customerName: string;
  customerEmail: string;
  orderNumber: string;
  orderId: string;
  oldStatus?: string;
  newStatus: string;
  notes?: string;
  trackingNumber?: string;
  carrier?: string;
}) {
  const html = OrderStatusEmail(
    params.orderNumber,
    params.customerName,
    params.newStatus,
    params.trackingNumber,
    params.carrier
  );

  return sendEmail({
    to: params.customerEmail,
    subject: `Sipariş Durumunuz Güncellendi - #${params.orderNumber}`,
    html,
  });
}
