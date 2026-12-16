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
// Tüm ürünler kampanyaya dahildir. Hesap sunucuda (/api/orders)
// yeniden yapılır; sepette görünen indirim yalnızca bilgi içindir.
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
  /** Kampanyanın bittiği an: yılbaşı geri sayımıyla aynı (27 Aralık 00:00) */
  bitis: new Date("2026-12-27T00:00:00+03:00"),
  ad: "1 alana 1 bedava",
  sonGunYazi: "26 Aralık Cumartesi",
} as const;

export function kampanyaAktif(an: Date = new Date()): boolean {
  return an >= BIRE_BIR.baslangic && an < BIRE_BIR.bitis;
}

export type KampanyaSatiri = {
  /** Birim fiyat (TL) */
  birimFiyat: number;
  adet: number;
};

export type KampanyaSonucu = {
  aktif: boolean;
  toplamAdet: number;
  odenenAdet: number;
  bedavaAdet: number;
  /** Kampanya indirimi (TL, kuruşa yuvarlı) */
  indirim: number;
};

const BOS: KampanyaSonucu = {
  aktif: false,
  toplamAdet: 0,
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
  for (const s of satirlar) {
    const kurus = Math.max(0, Math.round(Number(s.birimFiyat) * 100));
    const adet = Math.max(0, Math.floor(Number(s.adet)));
    if (!Number.isFinite(kurus)) continue;
    for (let i = 0; i < adet; i++) birimler.push(kurus);
  }

  const toplamAdet = birimler.length;
  const odenenAdet = Math.ceil(toplamAdet / 2);
  const bedavaAdet = toplamAdet - odenenAdet;
  if (bedavaAdet === 0) {
    return { ...BOS, aktif: true, toplamAdet, odenenAdet };
  }

  birimler.sort((a, b) => b - a);
  const indirimKurus = birimler.slice(odenenAdet).reduce((t, k) => t + k, 0);

  return {
    aktif: true,
    toplamAdet,
    odenenAdet,
    bedavaAdet,
    indirim: indirimKurus / 100,
  };
}
