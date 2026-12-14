import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin, isUnauthorized } from "@/lib/admin";
import { isEmailConfigured } from "@/lib/email";
import { notifyOrderPaid } from "@/lib/paymentResult";

// ==========================================
// POST /api/admin/orders/[orderId]/notify
// Ödenmiş siparişin "siparişiniz alındı" (müşteri) ve "yeni
// sipariş" (yönetici) e-postalarını yeniden gönderir. SMTP ayarı
// sonradan düzeltildiğinde kaçan e-postalar buradan telafi edilir.
// ==========================================

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const admin = await requireAdmin();
  if (isUnauthorized(admin)) return admin;

  const { orderId } = await params;
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, paymentStatus: true },
  });
  if (!order) {
    return NextResponse.json({ error: "Sipariş bulunamadı" }, { status: 404 });
  }
  if (order.paymentStatus !== "PAID") {
    return NextResponse.json({ error: "Sipariş henüz ödenmemiş" }, { status: 400 });
  }
  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: "SMTP ayarlı değil: Vercel'de SMTP_USER ve SMTP_PASS girilmeli" },
      { status: 503 }
    );
  }

  const sonuc = await notifyOrderPaid(order.id);
  const musteriTamam = !sonuc?.musteri || sonuc.musteri.success;
  const yoneticiTamam = !sonuc?.yonetici || sonuc.yonetici.success;

  if (musteriTamam && yoneticiTamam) {
    return NextResponse.json({ message: "Sipariş e-postaları gönderildi" });
  }
  return NextResponse.json(
    { error: "E-posta gönderilemedi; SMTP kullanıcı adı/şifresini kontrol edin" },
    { status: 502 }
  );
}
