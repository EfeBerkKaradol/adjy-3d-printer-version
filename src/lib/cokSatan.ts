import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";

// ==========================================
// GERÇEK SATIŞLAR
//
// "Çok satan" sözü yalnızca ödenmiş, iptal edilmemiş siparişe dayanır.
// Örnek siparişlerin ödemesi beklemede durur, sayılmaz. Yeterli satış
// yokken vitrin elle seçilen sırayı gösterir (catalog.ts, oneCikanlar)
// ve "çok satan" demez.
// ==========================================

export const SATIS_GUN = 90;
/** Bundan az satan ürün "çok satan" sayılmaz */
const EN_AZ_ADET = 2;

export interface UrunSatisi {
  productId: string;
  adet: number;
  siparis: number;
}

/** Son 90 günde satılanlar, çok satandan aza */
export async function urunSatislari(): Promise<UrunSatisi[]> {
  const rows = await prisma.orderItem.groupBy({
    by: ["productId"],
    _sum: { quantity: true },
    _count: { _all: true },
    where: {
      order: {
        paymentStatus: "PAID",
        status: { not: "CANCELLED" },
        createdAt: { gte: new Date(Date.now() - SATIS_GUN * 86_400_000) },
      },
    },
  });
  return rows
    .map((r) => ({ productId: r.productId, adet: r._sum.quantity ?? 0, siparis: r._count._all }))
    .sort((a, b) => b.adet - a.adet || b.siparis - a.siparis);
}

/** Vitrin için: çok satan ürünlerin kimlikleri (5 dk önbellekli) */
export const cokSatanlar = unstable_cache(
  async (): Promise<string[]> => {
    try {
      return (await urunSatislari()).filter((u) => u.adet >= EN_AZ_ADET).map((u) => u.productId);
    } catch {
      return [];
    }
  },
  ["cok-satanlar"],
  { revalidate: 300 }
);
