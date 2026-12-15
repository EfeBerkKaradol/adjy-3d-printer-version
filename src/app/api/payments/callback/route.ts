import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { retrieveCheckoutForm } from "@/lib/iyzico";
import { getAbsoluteUrl } from "@/lib/url";
import { markPaymentFailed, markPaymentPaid } from "@/lib/paymentResult";

// ==========================================
// POST /api/payments/callback
// iyzico Checkout Form callback endpoint.
//
// iyzico ödeme sonrası kullanıcının tarayıcısını
// bu URL'e POST ile yönlendirir (form-urlencoded).
// Token ile ödeme sonucunu sorgular ve günceller.
// ==========================================

export async function POST(request: NextRequest) {
  const baseUrl = getAbsoluteUrl();

  try {
    // ---- 1. Token'ı oku ----
    // iyzico form-urlencoded gönderir ama farklı content-type'lar da olabilir
    const rawBody = await request.text();
    let token: string | null = null;

    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      try {
        token = JSON.parse(rawBody).token;
      } catch {
        // JSON parse başarısız
      }
    }
    if (!token) {
      const params = new URLSearchParams(rawBody);
      token = params.get("token");
    }

    if (!token) {
      return NextResponse.redirect(
        `${baseUrl}/checkout/failure?error=token_missing`,
        { status: 303 }
      );
    }

    // ---- 2. iyzico'dan ödeme sonucunu sorgula ----
    const result = await retrieveCheckoutForm(token);

    // ---- 3. Payment kaydını bul ----
    // conversationId retrieve'da dönmeyebilir, basketId (=orderId) ile fallback
    const findPayment = async (status?: "PENDING" | "PAID" | "FAILED") => {
      let payment = null;
      if (result.conversationId) {
        payment = await prisma.payment.findUnique({
          where: { iyzicoConversationId: result.conversationId },
        });
      }
      if (!payment && result.basketId) {
        payment = await prisma.payment.findFirst({
          where: {
            orderId: result.basketId,
            ...(status ? { status } : {}),
          },
          orderBy: { createdAt: "desc" },
        });
      }
      return payment;
    };

    // ---- 4. Başarılı ödeme ----
    // result.status yalnızca sorgunun çalıştığını söyler; ödemenin
    // gerçekten geçtiğini paymentStatus gösterir. Reddedilen bir
    // kartın token'ı da status "success" döner — eskiden bu yüzden
    // ödenmemiş sipariş "ödendi" sayılabiliyordu.
    const odemeGecti =
      result.status === "success" &&
      result.paymentStatus === "SUCCESS" &&
      // -1: iyzico'nun fraud kontrolü ödemeyi reddetti
      Number(result.fraudStatus) !== -1;

    if (odemeGecti) {
      const payment = await findPayment("PENDING");

      // Ödeme kaydı bu siparişe ait olmalı ve alınan tutar
      // beklenen tutardan az olmamalı
      const eslesiyor =
        !!payment &&
        result.basketId === payment.orderId &&
        Math.round(Number(result.paidPrice) * 100) >=
          Math.round(Number(payment.amount) * 100);

      if (payment && !eslesiyor) {
        console.error(
          `iyzico CF sonucu eşleşmedi — ödeme ${payment.id}, sepet ${result.basketId ?? "?"}`
        );
        await markPaymentFailed(payment, "MISMATCH", "Ödeme doğrulanamadı", result);
        return NextResponse.redirect(
          `${baseUrl}/checkout/failure?orderId=${payment.orderId}&error=${encodeURIComponent("Ödeme doğrulanamadı")}`,
          { status: 303 }
        );
      }

      if (payment) {
        await markPaymentPaid(payment, result, result);

        return NextResponse.redirect(
          `${baseUrl}/checkout/success?orderId=${payment.orderId}`,
          { status: 303 }
        );
      }

      // Payment bulunamadı ama ödeme başarılı — zaten işlenmiş olabilir
      // basketId ile order'ı kontrol et
      if (result.basketId) {
        const order = await prisma.order.findUnique({
          where: { id: result.basketId },
        });
        if (order?.paymentStatus === "PAID") {
          // Zaten ödenmiş, success'e yönlendir
          return NextResponse.redirect(
            `${baseUrl}/checkout/success?orderId=${order.id}`,
            { status: 303 }
          );
        }
      }
    }

    // ---- 5. Başarısız ödeme ----
    const payment = await findPayment("PENDING");

    if (payment) {
      const hata = result.errorMessage || (result.paymentStatus ? `Ödeme durumu: ${result.paymentStatus}` : undefined);
      await markPaymentFailed(payment, result.errorCode, hata, result);

      return NextResponse.redirect(
        `${baseUrl}/checkout/failure?orderId=${payment.orderId}&error=${encodeURIComponent(hata || "payment_failed")}`,
        { status: 303 }
      );
    }

    return NextResponse.redirect(
      `${baseUrl}/checkout/failure?error=unknown`,
      { status: 303 }
    );
  } catch (error) {
    console.error(
      "POST /api/payments/callback error:",
      error instanceof Error ? error.message : "bilinmeyen hata"
    );
    return NextResponse.redirect(
      `${baseUrl}/checkout/failure?error=server_error`,
      { status: 303 }
    );
  }
}
