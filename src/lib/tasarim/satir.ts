import { aracAnimasyonu, aracBul, slugdanAracId } from "./catalog";
import { tasarimBaslangicFiyati } from "./pricing";

/**
 * Veritabanından okunan bir ürün satırının gösterilecek fiyatı ve adı.
 * Kendin Tasarla ürünlerinde (slug: tasarla-…) katalogdan gelir: satır
 * eşitlenmeden önce oluşmuş önbellekli bir sayfa (ana sayfa 5 dk)
 * eski fiyatı göstermesin. Diğer ürünlerde satır olduğu gibi.
 */
export function satirGosterimi(satir: {
  slug: string;
  name: string;
  basePrice: unknown;
}): {
  name: string;
  basePrice: number;
  /** Tasarım aracının kimliği ve kart animasyonu. Kart bunları buradan
   *  alır; kataloğun tamamı (150 KB) tarayıcıya inmez. */
  tasarimId: string | null;
  animasyon: string | null;
} {
  const arac = aracBul(slugdanAracId(satir.slug));
  if (!arac) {
    return {
      name: satir.name,
      basePrice: Number(satir.basePrice),
      tasarimId: null,
      animasyon: null,
    };
  }
  return { name: arac.ad, basePrice: tasarimBaslangicFiyati(arac), tasarimId: arac.id, animasyon: aracAnimasyonu(arac) };
}
