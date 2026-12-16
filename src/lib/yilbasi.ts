// ==========================================
// YILBAŞI DÖNEMİ
//
// Sezon teması (şerit, ana sayfa vitrini, piksel kar, logodaki
// şapka) yalnızca bu tarihler arasında görünür; dönem bitince
// kendiliğinden kapanır, kod silinmeden gelecek yıl tarihleri
// güncellemek yeter.
//
// Geri sayım, yılbaşına 5 gün kalana kadar sürer (27 Aralık
// 00:00 TSİ); 1 alana 1 bedava kampanyası da aynı anda biter
// (lib/kampanya.ts). Bu tarih yılbaşından önce teslim sözü
// değildir: teslimat politikasına göre büyük ürünler 10 iş
// günü sürebildiği için yazılarda "teslim" denmiyor.
// ==========================================

export const YILBASI = {
  /** Temanın görünmeye başladığı an (TSİ) */
  baslangic: new Date("2026-11-15T00:00:00+03:00"),
  /** Temanın kalktığı an — 6 Ocak'tan sonra */
  bitis: new Date("2027-01-07T00:00:00+03:00"),
  /** Geri sayımın bittiği an: yılbaşına 5 gün kala */
  sonSiparis: new Date("2026-12-27T00:00:00+03:00"),
  sonSiparisYazi: "26 Aralık Cumartesi",
  /** Mağazadaki yılbaşı koleksiyonunun etiketi */
  koleksiyon: "koleksiyon-yilbasi",
} as const;

export const YILBASI_KOLEKSIYON_ADRESI = `/products?koleksiyon=${YILBASI.koleksiyon}`;

export function yilbasiAktif(an: Date = new Date()): boolean {
  return an >= YILBASI.baslangic && an < YILBASI.bitis;
}
