import dizin from "./kaliplar.json";

// ==========================================
// ALÇI ÜRÜNLERİN SİLİKON KALIP DOSYALARI
//
// Basılan parçaların içine silikon dökülür; çıkan silikon kalıba
// alçı dökülerek ürün çoğaltılır. Dosyalar ozel/kaliplar altında,
// gzip'li durur ve yalnızca yöneticiye açılır
// (/api/admin/kaliplar). Üretimi: scripts/alci-kalip.py, ardından
// scripts/alci-kalip-paketle.py.
//
// Ölçüler ürünün mağazadaki standart boyuna göredir.
// ==========================================

export interface KalipDosyasi {
  ad: string;
  dosya: string;
  /** Bayt, açılmış STL */
  boyut: number;
  /** Baskı duruşunda en × boy × yükseklik, mm */
  olcu: number[];
}

export interface Kalip {
  /** Bütün kalıplar için gereken silikon */
  silikonMl: number;
  /** Bir takım ürünün hacmi */
  alciMl: number;
  dosyalar: KalipDosyasi[];
}

export const KALIPLAR: Record<string, Kalip> = dizin;

export const KALIP_ONIZLEME = "onizleme.webp";

export function kalipBul(slug: string): Kalip | null {
  return Object.hasOwn(KALIPLAR, slug) ? KALIPLAR[slug] : null;
}

export function kalipAdresi(slug: string, dosya: string): string {
  return `/api/admin/kaliplar/${slug}/${dosya}`;
}

const yuvarla = (v: number, adim: number) => Math.ceil(v / adim) * adim;

/** %10 fire payıyla tartılacak miktarlar */
export function dokumMiktari(k: Kalip) {
  return {
    // Dökme silikon yaklaşık 1,1 g/ml
    silikonGr: yuvarla(k.silikonMl * 1.1 * 1.1, 10),
    // Kuru kalıp alçısı: hacmin ml'si başına ~1 g toz, ~0,63 ml su
    alciGr: yuvarla(k.alciMl * 1.0 * 1.1, 5),
    suMl: yuvarla(k.alciMl * 0.63 * 1.1, 5),
  };
}
