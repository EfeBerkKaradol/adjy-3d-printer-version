// ==========================================
// YILBAŞI KAMPANYASI — 1 ALANA 1 BEDAVA
//
// Kural: sepetteki her adet ayrı bir ürün sayılır, adetler birim
// fiyata göre pahalıdan ucuza dizilir. En pahalı yarısı ödenir,
// kalan ucuz yarısı bedavadır.
//   2 adet → en pahalı 1'i ödenir
//   4 adet → en pahalı 2'si ödenir
//   6 adet → en pahalı 3'ü ödenir
//   Tek sayıda artan adet ödenir: 3 adet → en pahalı 2'si ödenir
//
// Dev boy fındıkkıran ile TUMU_HARIC'teki araçlar dışında tüm ürünler
// kampanyaya dahildir.
// Kapsam dışı ürün hep ödenir ve sayıma girmez: yanındaki ürünü de
// bedava yapmaz. Hesap sunucuda (/api/orders) yeniden yapılır; sepette
// görünen indirim yalnızca bilgi içindir.
//
// Kuponlarla birleşme:
//   - Kargo kuponu (FREE_SHIPPING, ör. KARGO100) kampanyayla
//     birlikte geçerlidir; kargoya uygulanır.
//   - Yüzde/tutar indirim kuponları kampanya indirimi doğan
//     sepette kullanılmaz (indirim üstüne indirim olmasın). Tek
//     ürünlük sepette kampanya bir şey vermediği için kupon geçer.
//
// Tarihleri değiştirmek kampanyayı açıp kapatmaya yeter.
// ==========================================

export const BIRE_BIR = {
  /** Kampanyanın başladığı an (TSİ) */
  baslangic: new Date("2026-12-16T00:00:00+03:00"),
  /** Kampanyanın bittiği an: yılbaşı (1 Ocak 00:00 TSİ) */
  bitis: new Date("2027-01-01T00:00:00+03:00"),
  ad: "1 alana 1 bedava",
  /** "Tüm ürünlerde" denen her yerde yazılır */
  istisna: "Dev boy fındıkkıran, mantar lamba, sulamalı saksı ve masa istasyonu hariç",
} as const;

export function kampanyaAktif(an: Date = new Date()): boolean {
  return an >= BIRE_BIR.baslangic && an < BIRE_BIR.bitis;
}

/**
 * Kampanya dışı kurulumlar: aracın bu ağırlıktan (gram) ağır hâlleri.
 * Boy adına değil ağırlığa bakılır, çünkü fiyat da ağırlıktan çıkar:
 * tarayıcıdan gelen metni değiştirmek kuralı aşmaya yetmez.
 * Asker: Büyük en çok 927 g, Dev en az 2.988 g.
 */
const HARIC: Record<string, number> = { "findikkiran-asker": 1500 };

/**
 * Her ayarı kampanya dışı araçlar: fiyatları maliyetlerinin iki katına
 * varmıyor (1,5–1,6), çift satılınca zarar ettiriyorlar.
 */
const TUMU_HARIC = new Set(["mantar-lamba", "sulamali-saksi", "masa-istasyonu"]);

/** Ürün sayfasındaki kampanya istisnası cümlesi; ürün tümüyle dâhilse null */
export function kampanyaIstisnaYazisi(aracId: string): string | null {
  if (TUMU_HARIC.has(aracId)) return `Bu ürün ${BIRE_BIR.ad} kampanyasına dâhil değildir.`;
  if (aracId in HARIC) return `${BIRE_BIR.ad}: Dev boy hariç.`;
  return null;
}

/** Sepet/sipariş satırının parametrelerine göre kampanya dışı mı? */
export function kampanyaDisiMi(parametreler: Record<string, unknown> | null | undefined): boolean {
  const aracId = String(parametreler?.tasarimAraci);
  if (TUMU_HARIC.has(aracId)) return true;
  const sinir = HARIC[aracId];
  const olcum = parametreler?.olcum as { kutleG?: unknown } | null | undefined;
  return sinir !== undefined && Number(olcum?.kutleG) > sinir;
}

export type KampanyaSatiri = {
  /** Birim fiyat (TL) */
  birimFiyat: number;
  adet: number;
  /** Kampanya dışı ürün (kampanyaDisiMi): ödenir, sayılmaz */
  haric?: boolean;
};

export type KampanyaSonucu = {
  aktif: boolean;
  /** Kampanyaya giren adet */
  toplamAdet: number;
  /** Kampanya dışı adet */
  haricAdet: number;
  odenenAdet: number;
  bedavaAdet: number;
  /** Kampanya indirimi (TL, kuruşa yuvarlı) */
  indirim: number;
};

const BOS: KampanyaSonucu = {
  aktif: false,
  toplamAdet: 0,
  haricAdet: 0,
  odenenAdet: 0,
  bedavaAdet: 0,
  indirim: 0,
};

/** Sepet satırlarından kampanya indirimini hesaplar. */
export function kampanyaHesapla(
  satirlar: KampanyaSatiri[],
  an: Date = new Date()
): KampanyaSonucu {
  if (!kampanyaAktif(an)) return BOS;

  // Kuruşla çalış: kayan nokta toplamı kuruş kaydırmasın
  const birimler: number[] = [];
  let haricAdet = 0;
  for (const s of satirlar) {
    const kurus = Math.max(0, Math.round(Number(s.birimFiyat) * 100));
    const adet = Math.max(0, Math.floor(Number(s.adet)));
    if (!Number.isFinite(kurus)) continue;
    if (s.haric) {
      haricAdet += adet;
      continue;
    }
    for (let i = 0; i < adet; i++) birimler.push(kurus);
  }

  const toplamAdet = birimler.length;
  const odenenAdet = Math.ceil(toplamAdet / 2);
  const bedavaAdet = toplamAdet - odenenAdet;
  if (bedavaAdet === 0) {
    return { ...BOS, aktif: true, toplamAdet, haricAdet, odenenAdet };
  }

  birimler.sort((a, b) => b - a);
  const indirimKurus = birimler.slice(odenenAdet).reduce((t, k) => t + k, 0);

  return {
    aktif: true,
    toplamAdet,
    haricAdet,
    odenenAdet,
    bedavaAdet,
    indirim: indirimKurus / 100,
  };
}
