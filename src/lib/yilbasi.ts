// ==========================================
// YILBAŞI DÖNEMİ
//
// Sezon teması (şerit, ana sayfa vitrini, piksel kar, logodaki
// şapka) yalnızca bu tarihler arasında görünür; dönem bitince
// kendiliğinden kapanır, kod silinmeden gelecek yıl tarihleri
// güncellemek yeter.
//
// Geri sayım, yılbaşına yetişmesi için en geç sipariş verilmesi
// gereken güne kadar sürer: yılbaşına 5 gün kala, 26 Aralık
// Cumartesi gün sonu. Teslimat politikasına göre küçük ve orta
// boy ürünler (1–3 iş günü üretim + 1–3 iş günü kargo) bu tarihten
// sonra 28–31 Aralık iş günlerinde yetişir; büyük ürünler (4–7 iş
// günü üretim) için geri sayımın altında ayrıca uyarı var.
// 1 alana 1 bedava kampanyası ise yılbaşına kadar sürer
// (lib/kampanya.ts).
// ==========================================

export const YILBASI = {
  /** Temanın görünmeye başladığı an (TSİ) */
  baslangic: new Date("2026-11-15T00:00:00+03:00"),
  /** Temanın kalktığı an — 6 Ocak'tan sonra */
  bitis: new Date("2027-01-07T00:00:00+03:00"),
  /** Yılbaşına yetişmesi için son sipariş anı: yılbaşına 5 gün kala */
  sonSiparis: new Date("2026-12-27T00:00:00+03:00"),
  sonSiparisYazi: "26 Aralık Cumartesi",
  /** Mağazadaki yılbaşı koleksiyonunun etiketi */
  koleksiyon: "koleksiyon-yilbasi",
} as const;

export const YILBASI_KOLEKSIYON_ADRESI = `/products?koleksiyon=${YILBASI.koleksiyon}`;

export function yilbasiAktif(an: Date = new Date()): boolean {
  return an >= YILBASI.baslangic && an < YILBASI.bitis;
}

/** Kargo süresi (iş günü) — teslimat politikasıyla aynı */
const KARGO_GUNU = [1, 3] as const;

/** Bugünden sonraki n'inci iş günü (hafta sonu ve 1 Ocak sayılmaz) */
function isGunuSonra(an: Date, n: number): Date {
  const g = new Date(an);
  while (n > 0) {
    g.setDate(g.getDate() + 1);
    const tatil = g.getDay() % 6 === 0 || (g.getMonth() === 0 && g.getDate() === 1);
    if (!tatil) n--;
  }
  return g;
}

/**
 * Üretim metnindeki "3–5 iş günü" aralığından elinize ulaşacağı ilk ve
 * son gün. Metinde aralık yoksa null.
 */
export function tahminiTeslim(teslim: string, an: Date = new Date()): { ilk: Date; son: Date } | null {
  const m = /(\d+)\s*[–-]\s*(\d+)\s*iş günü/.exec(teslim);
  if (!m) return null;
  return {
    ilk: isGunuSonra(an, Number(m[1]) + KARGO_GUNU[0]),
    son: isGunuSonra(an, Number(m[2]) + KARGO_GUNU[1]),
  };
}
