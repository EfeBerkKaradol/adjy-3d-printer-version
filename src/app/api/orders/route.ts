import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { randomUUID } from "node:crypto";
import { createOrderSchema } from "@/lib/validations/order";
import { calculatePrice, clampParameterValues } from "@/lib/priceCalculator";
import { mobilyaUrunuMu, yapilandirmayiCoz } from "@/lib/furniture/order";
import {
  durumuSinirla,
  kisaOzet,
  secimleriTemizle,
  skudanArac,
  tasarimiCoz,
} from "@/lib/tasarim/order";
import { applyShippingCoupon, getShippingPrice } from "@/lib/shipping";
import { BIRE_BIR, kampanyaDisiMi, kampanyaHesapla } from "@/lib/kampanya";
import { parseAttachmentIds, getAttachmentPriceMap } from "@/lib/panelAttachmentPricing";
import { CUSTOM_PRINT_SLUG, isCustomPrintParams } from "@/lib/customPrint";
import { estimatePrint, calculatePrintPrice, MAX_MODEL_DIMENSION_MM } from "@/lib/slicer";
import { ZodError } from "zod";
import { invalidateCache, CACHE_KEYS } from "@/lib/cache";

// ==========================================
// GET /api/orders
// Kullanıcının siparişlerini listeler.
// ==========================================

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Giriş yapmanız gerekiyor" },
        { status: 401 }
      );
    }

    const orders = await prisma.order.findMany({
      where: { userId: session.user.id },
      include: {
        items: {
          select: {
            id: true,
            productName: true,
            quantity: true,
            unitPrice: true,
            lineTotal: true,
            printStatus: true,
          },
        },
        payments: {
          select: {
            id: true,
            status: true,
            amount: true,
            cardLastFour: true,
            paidAt: true,
          },
        },
        shipment: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ orders });
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { error: "Siparişler yüklenirken bir hata oluştu" },
      { status: 500 }
    );
  }
}

// ==========================================
// POST /api/orders
// Client-side sepet verisiyle sipariş oluşturur.
//
// Akış:
// 1. Auth kontrolü
// 2. Body'den sepet ürünlerini al
// 3. Sunucu tarafında fiyat doğrulaması yap
// 4. Kargo ücreti hesapla
// 5. Order + OrderItems oluştur (transaction)
// ==========================================

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const body = await request.json();
    const validatedData = createOrderSchema.parse(body);

    // ==========================================
    // ALICIYI BELİRLE
    //
    // Sipariş her zaman bir kullanıcıya bağlanır; misafir
    // siparişinde de şifresiz bir kayıt açılır. Müşteri
    // açısından üyelik adımı yoktur, veri tarafında ise
    // siparişin sahibi bellidir.
    //
    // Güvenlik kuralı: e-posta ŞİFRESİ OLAN bir hesaba aitse
    // misafir siparişi o hesaba bağlanmaz. Aksi hâlde birinin
    // e-postasını bilen herkes o hesaba sipariş iliştirebilirdi.
    // ==========================================
    let buyerId: string;
    let isGuest = false;
    let guestToken: string | null = null;

    if (session?.user?.id) {
      buyerId = session.user.id;
    } else {
      const guest = validatedData.guest;
      if (!guest) {
        return NextResponse.json(
          { error: "Giriş yapın ya da iletişim bilgilerinizi girin" },
          { status: 401 }
        );
      }

      const email = guest.email.trim().toLowerCase();
      const existing = await prisma.user.findUnique({
        where: { email },
        select: { id: true, passwordHash: true, fullName: true },
      });

      if (existing?.passwordHash) {
        return NextResponse.json(
          {
            error:
              "Bu e-posta ile kayıtlı bir hesap var. Siparişi tamamlamak için giriş yapın.",
            code: "ACCOUNT_EXISTS",
          },
          { status: 409 }
        );
      }

      const buyer =
        existing ??
        (await prisma.user.create({
          data: { email, fullName: guest.fullName.trim(), phone: guest.phone.trim() },
          select: { id: true, passwordHash: true, fullName: true },
        }));

      buyerId = buyer.id;
      isGuest = true;
      guestToken = randomUUID();
    }

    // Sipariş numarası üret
    const orderNumber = `ADJ-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    // Ürünleri DB'den çekip fiyat doğrulaması yap
    const productIds = validatedData.items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        name: true,
        slug: true,
        sku: true,
        basePrice: true,
        isActive: true,
        stockQty: true,
        customMouldFee: true,
        parameters: {
          select: {
            name: true,
            type: true,
            minValue: true,
            maxValue: true,
            affectsPrice: true,
            priceFormula: true,
            defaultValue: true,
          },
        },
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    // ==========================================
    // SATIŞTA MI, STOK YETİYOR MU?
    // Pasif ürün siparişe girmesin; aynı ürün sepette birkaç
    // satırda olabileceği için adetler toplanarak bakılır.
    // Özel baskı (müşteri yüklemesi) stoktan düşmez.
    // ==========================================
    const istenenAdet = new Map<string, number>();
    for (const item of validatedData.items) {
      istenenAdet.set(item.productId, (istenenAdet.get(item.productId) ?? 0) + item.quantity);
    }
    for (const [productId, adet] of istenenAdet) {
      const product = productMap.get(productId);
      // Özel baskı ürünü ve mobilya satırları bilerek pasif
      // (katalogda görünmesinler diye); özel baskı fiyat
      // hesaplayıcıdan, mobilya kendi yapılandırıcısından sipariş
      // alır. Bunlar pasif diye reddedilirse o siparişler kırılır.
      const bilerekPasif =
        product?.slug === CUSTOM_PRINT_SLUG || (!!product && mobilyaUrunuMu(product.sku));
      if (!product || (!product.isActive && !bilerekPasif)) {
        return NextResponse.json(
          { error: `Sepetteki bir ürün artık satışta değil${product ? `: ${product.name}` : ""}` },
          { status: 409 }
        );
      }
      if (product.slug !== CUSTOM_PRINT_SLUG && product.stockQty < adet) {
        return NextResponse.json(
          {
            error:
              product.stockQty > 0
                ? `${product.name} için stokta ${product.stockQty} adet var`
                : `${product.name} stokta yok`,
          },
          { status: 409 }
        );
      }
    }

    // customizationId'lerin gerçekte DB'de var olduğunu doğrula
    const customizationIds = validatedData.items
      .map((i) => i.customizationId)
      .filter((id): id is string => !!id);

    const validCustomizationIds = new Set<string>();
    if (customizationIds.length > 0) {
      const existing = await prisma.customization.findMany({
        where: { id: { in: customizationIds } },
        select: { id: true },
      });
      existing.forEach((c) => validCustomizationIds.add(c.id));
    }

    // Panel eklentisi fiyatları: tüm kalemlerdeki eklenti slug'ları için
    // güncel ürün fiyatlarını tek sorguda çek (sunucu tarafı doğrulama)
    const allAttachmentIds = validatedData.items.flatMap((item) =>
      parseAttachmentIds(item.customParams as Record<string, unknown> | null)
    );
    const attachmentPriceMap = await getAttachmentPriceMap([...new Set(allAttachmentIds)]);

    // Transaction ile sipariş oluştur
    const order = await prisma.$transaction(async (tx) => {
      const itemsWithPrice = validatedData.items.map((item) => {
        const product = productMap.get(item.productId);
        if (!product) throw new Error(`Ürün bulunamadı: ${item.productId}`);

        const basePrice = Number(product.basePrice);
        let customParams = item.customParams as Record<string, number | string> | null;

        // Sunucu tarafında fiyat hesapla (manipülasyon önleme)
        let unitPrice: number;

        if (product.slug === CUSTOM_PRINT_SLUG && isCustomPrintParams(customParams)) {
          // Müşteri yüklemesi: slicer motoru ile KDV dahil birim fiyat.
          //
          // Dosya yalnızca bizim Cloudinary hesabımızdan olabilir.
          // Hacim/yüzey/yükseklik hâlâ tarayıcıda ölçülüyor; burada
          // en azından fiziksel olarak mümkün aralığa oturtulur
          // (baskı alanından büyük, sıfır ya da negatif olamaz).
          const bulut = process.env.CLOUDINARY_CLOUD_NAME;
          if (
            bulut &&
            !String(customParams.fileUrl).startsWith(`https://res.cloudinary.com/${bulut}/`)
          ) {
            throw new Error("Model dosyası doğrulanamadı");
          }
          const kenar = MAX_MODEL_DIMENSION_MM;
          const sinirla = (v: unknown, min: number, max: number, yedek: number) => {
            const n = Number(v);
            return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : yedek;
          };
          const estimate = estimatePrint({
            volumeMm3: sinirla(customParams.volumeMm3, 1, kenar ** 3, 1),
            areaMm2: sinirla(customParams.areaMm2, 1, 6 * kenar ** 2, 1),
            heightMm: sinirla(customParams.heightMm, 0.1, kenar, 1),
            infillPercent: Number(customParams.infillPercent) || 20,
            layerHeight: Number(customParams.layerHeight) || 0.6,
            materialId: String(customParams.materialId),
          });
          const breakdown = calculatePrintPrice(estimate, {
            materialId: String(customParams.materialId),
            quantity: item.quantity,
            layerHeight: Number(customParams.layerHeight) || 0.6,
            infillPercent: Number(customParams.infillPercent) || 20,
            colorId: String(customParams.colorId || ""),
          });
          unitPrice = breakdown.unitPriceGross;
        } else if (skudanArac(product.sku)) {
          // Tasarım aracıyla kurulan ürün. Fiyat, aracın bildirdiği
          // filament ve süreden yeniden hesaplanır; ölçüm aracın
          // üretim aralığına oturtulduğu için tarayıcıdan gelen bir
          // sayı fiyatı en küçük ürünün fiyatının altına çekemez.
          //
          // Kayıt, yapılandırma hiç gelmese de yazılır: mağaza
          // kartından eklenen ürün aracın varsayılan hâlidir ve
          // atölye onu da aynı ekrandan açar.
          const arac = skudanArac(product.sku)!;
          const ham = customParams as Record<string, unknown> | null;
          const cozum = tasarimiCoz(arac, ham);
          const secimler = secimleriTemizle(ham?.secimler);
          unitPrice = cozum.fiyat;
          customParams = {
            tasarimAraci: arac.id,
            ozet: kisaOzet(secimler, 4) || "Varsayılan yapılandırma",
            secimler,
            olcum: cozum.olcum,
            durum: durumuSinirla(ham?.durum),
          } as unknown as Record<string, number | string>;
        } else if (mobilyaUrunuMu(product.sku)) {
          // Mobilyanın veritabanında parametre satırı yok; fiyat
          // kesim listesinden çıkıyor. Genel formül motoruna
          // bıraksaydık müşteri hangi ölçüyü kurarsa kursun
          // varsayılan fiyattan ücretlendirilirdi.
          const cozum = yapilandirmayiCoz(
            customParams as Record<string, unknown> | null
          );
          if (!cozum) {
            throw new Error(
              `Mobilya yapılandırması okunamadı: ${product.name}`
            );
          }
          unitPrice = cozum.fiyat;
        } else {
          // Ölçüler ürünün aralığına oturtulur; aksi hâlde fiyat
          // formülü sınırsız bir değerle 0'a kadar düşebiliyordu.
          // Kalıp ücreti ürün sayfasındaki fiyatla aynı hesaplanır.
          if (customParams) {
            customParams = clampParameterValues(product.parameters, customParams);
          }
          const mouldFee = product.customMouldFee ? Number(product.customMouldFee) : null;
          unitPrice = customParams
            ? calculatePrice(basePrice, product.parameters, customParams, { mouldFee })
            : basePrice;

          // Seçili panel eklentilerinin güncel ürün fiyatlarını ekle
          for (const attId of parseAttachmentIds(customParams)) {
            unitPrice += attachmentPriceMap.get(attId) ?? 0;
          }
        }

        // customizationId sadece DB'de gerçekten varsa kullan
        const validCustId = item.customizationId && validCustomizationIds.has(item.customizationId)
          ? item.customizationId
          : undefined;

        return {
          productId: product.id,
          productName: product.name,
          customizationId: validCustId,
          customParams: customParams ?? undefined,
          quantity: item.quantity,
          unitPrice,
          lineTotal: unitPrice * item.quantity,
        };
      });

      // Toplam tutarı hesapla
      const totalAmount = itemsWithPrice.reduce(
        (sum, item) => sum + item.lineTotal,
        0
      );

      // ==========================================
      // YILBAŞI: 1 ALANA 1 BEDAVA (bkz. lib/kampanya.ts)
      // Sunucunun hesapladığı birim fiyatlarla yapılır; tarayıcıdaki
      // sepet ne gösterirse göstersin indirim buradan çıkar.
      // ==========================================
      const kampanya = kampanyaHesapla(
        itemsWithPrice.map((i) => ({
          birimFiyat: i.unitPrice,
          adet: i.quantity,
          haric: kampanyaDisiMi(i.customParams),
        }))
      );
      const kampanyaIndirimi = kampanya.indirim;
      // Ücretsiz kargo sınırı ve kupon alt limiti ödenecek ürün
      // tutarına bakar (bedava ürünler sayılmaz).
      const odenecekUrunTutari = Math.max(0, totalAmount - kampanyaIndirimi);

      // Kargo ücreti
      let shippingCost = getShippingPrice(
        validatedData.shippingMethod,
        odenecekUrunTutari
      );

      // Kupon indirimi hesapla
      let discountAmount = 0;
      let couponCode: string | undefined;

      if (validatedData.couponCode) {
        const coupon = await tx.coupon.findUnique({
          where: { code: validatedData.couponCode.toUpperCase() },
        });

        if (coupon && coupon.isActive) {
          const now = new Date();
          const validDate = (!coupon.validTo || now <= coupon.validTo) && now >= coupon.validFrom;
          // Hak ödeme onaylanınca düşüyor; o yüzden ödemesi süren
          // siparişler de ayrılmış sayılır. Aksi hâlde tek kullanımlık
          // bir kupon önce birkaç sipariş açılıp sonra hepsi ödenerek
          // birden çok kez kullanılabiliyordu. Alıcının kendi yarım
          // kalan denemeleri sayılmaz ki yeniden deneyebilsin.
          let ayrilmis = 0;
          if (coupon.maxUses) {
            ayrilmis = await tx.order.count({
              where: {
                couponCode: coupon.code,
                paymentStatus: { not: "PAID" },
                status: { not: "CANCELLED" },
                userId: { not: buyerId },
                createdAt: { gte: new Date(now.getTime() - 48 * 60 * 60 * 1000) },
              },
            });
          }
          const validUses = !coupon.maxUses || coupon.usedCount + ayrilmis < coupon.maxUses;
          const minOk =
            !coupon.minOrderAmount || odenecekUrunTutari >= Number(coupon.minOrderAmount);
          // Yüzde/tutar kuponu kampanya indirimiyle birleşmez;
          // kargo kuponu birleşir.
          const kampanyaylaUyumlu =
            coupon.type === "FREE_SHIPPING" || kampanyaIndirimi <= 0;

          if (validDate && validUses && minOk && kampanyaylaUyumlu) {
            const val = Number(coupon.value);
            if (coupon.type === "FREE_SHIPPING") {
              // Kargo kuponu ürünlere değil kargoya uygulanır;
              // sipariş kaydında kargo ücreti indirimli hâliyle durur.
              shippingCost = applyShippingCoupon(shippingCost, val);
            } else {
              discountAmount = coupon.type === "PERCENTAGE"
                ? Math.min((odenecekUrunTutari * val) / 100, odenecekUrunTutari)
                : Math.min(val, odenecekUrunTutari);
              discountAmount = Math.round(discountAmount * 100) / 100;
            }
            couponCode = coupon.code;
            // Kullanım sayısı burada artmıyor: ödeme onaylanınca
            // (lib/paymentResult → markPaymentPaid) artar. Eskiden
            // ödemesi yarım kalan her deneme bir hak harcıyordu.
          }
        }
      }

      // Kampanya indirimi de siparişin indirim tutarına girer; ödeme
      // tarafı (lib/paymentOrder) toplam indirimi ürün satırlarına
      // dağıtır, iyzico sepeti kuruşu kuruşuna tutar.
      discountAmount = Math.round((discountAmount + kampanyaIndirimi) * 100) / 100;

      // Grand total
      const grandTotal = totalAmount + shippingCost - discountAmount;

      // Fatura adresi (aynı adres mi?)
      const billingAddress = validatedData.useSameAddress
        ? validatedData.shippingAddress
        : validatedData.billingAddress || validatedData.shippingAddress;

      // Order oluştur
      const newOrder = await tx.order.create({
        data: {
          userId: buyerId,
          isGuest,
          guestToken,
          orderNumber,
          totalAmount,
          discountAmount,
          couponCode: couponCode || null,
          shippingCost,
          shippingMethod: validatedData.shippingMethod,
          grandTotal,
          notes: validatedData.notes,
          items: {
            create: itemsWithPrice,
          },
          address: {
            create: {
              shippingLine1: validatedData.shippingAddress.addressLine,
              shippingCity: validatedData.shippingAddress.city,
              shippingState: validatedData.shippingAddress.state,
              shippingZip: validatedData.shippingAddress.postalCode,
              shippingCountry: validatedData.shippingAddress.country,
              billingLine1: billingAddress.addressLine,
              billingCity: billingAddress.city,
              billingState: billingAddress.state,
              billingZip: billingAddress.postalCode,
              billingCountry: billingAddress.country,
              // Fatura bilgisi sipariş anındaki hâliyle saklanır;
              // müşteri sonradan değiştirse bile kesilen fatura
              // bu kayda dayanır.
              invoiceType: validatedData.invoice?.type ?? "BIREYSEL",
              identityNumber:
                validatedData.invoice?.type === "KURUMSAL"
                  ? null
                  : validatedData.invoice?.identityNumber?.trim() ||
                    validatedData.billingAddress?.identityNumber ||
                    null,
              invoiceTitle:
                validatedData.invoice?.type === "KURUMSAL"
                  ? validatedData.invoice.title?.trim() || null
                  : null,
              invoiceTaxOffice:
                validatedData.invoice?.type === "KURUMSAL"
                  ? validatedData.invoice.taxOffice?.trim() || null
                  : null,
              invoiceTaxNumber:
                validatedData.invoice?.type === "KURUMSAL"
                  ? validatedData.invoice.taxNumber?.trim() || null
                  : null,
            },
          },
          history: {
            create: {
              status: "PENDING",
              changedBy: "system",
              notes:
                kampanyaIndirimi > 0
                  ? `Sipariş oluşturuldu · Yılbaşı ${BIRE_BIR.ad}: ${kampanya.bedavaAdet} adet bedava, −${kampanyaIndirimi.toFixed(2)} TL`
                  : "Sipariş oluşturuldu",
            },
          },
        },
        include: {
          items: true,
          address: true,
        },
      });

      return newOrder;
    });

    // "Siparişiniz alındı" e-postası artık ödeme onaylanınca
    // gidiyor (lib/paymentResult → notifyOrderPaid). Eskiden
    // burada, ödemeden önce gönderiliyordu: kartı reddedilen
    // müşteri de "siparişiniz alındı" mesajı alıyordu.

    // Admin stats cache'ini invalidate et
    invalidateCache(CACHE_KEYS.ADMIN_STATS).catch(() => { });

    return NextResponse.json(
      { message: "Sipariş oluşturuldu", order },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/orders error:", error);

    if (error instanceof ZodError) {
      const messages = error.issues.map((e) => `${String(e.path?.join(".") ?? "")}: ${e.message}`);
      return NextResponse.json(
        { error: messages.join(", ") || "Geçersiz form bilgileri" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Sipariş oluşturulurken bir hata oluştu" },
      { status: 500 }
    );
  }
}
