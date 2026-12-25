import { aracBul } from "./catalog";
import { hazirPaketler } from "./pricing";

// ==========================================
// HAZIR YILBAŞI PAKETLERİ
//
// Araçların içindeki hazır paketlerden yılbaşında öne çıkanlar.
// sira: aracın hazır paket düğmelerindeki sırası (1'den). Görsel,
// adres ve fiyat ürün sayfasındaki paket şeridiyle aynı yerden gelir
// (pricing.ts, hazirPaketler).
// ==========================================

const PAKETLER = [
  { arac: "yilbasi-hediye-kutusu", sira: 1, ad: "4'lü Aile Kutusu", alt: "Dört isimli süs, bölmeli kutuda" },
  { arac: "yilbasi-hediye-kutusu", sira: 2, ad: "İkili Çift Kutusu", alt: "İki madalyon, kutulu" },
  { arac: "findikkiran-asker", sira: 1, ad: "Fındıkkıran Asker", alt: "Masa boyu, 24 cm" },
  { arac: "findikkiran-asker", sira: 4, ad: "İsimli Asker", alt: "Kaidesinde isim ve yıl" },
  { arac: "yilbasi-hediye-kutusu", sira: 3, ad: "Kurumsal 4'lü", alt: "Logolu madalyonlar, kutulu" },
  { arac: "isikli-yilbasi-feneri", sira: 1, ad: "Nordik Fener", alt: "Geyikli, ışıklı" },
  { arac: "isimli-yilbasi-susu", sira: 1, ad: "İsimli Madalyon", alt: "Kar tanesi, isim, yıl" },
  { arac: "isimli-yilbasi-celengi", sira: 1, ad: "Aile Çelengi", alt: "Kapıya, isimli" },
];

export interface YilbasiPaketi {
  ad: string;
  alt: string;
  gorsel: string;
  adres: string;
  fiyat: number;
  baskiDk: number;
}

export function yilbasiPaketleri(): YilbasiPaketi[] {
  return PAKETLER.flatMap(({ arac: id, sira, ad, alt }) => {
    const arac = aracBul(id);
    const paket = arac && hazirPaketler(arac)[sira - 1];
    return paket ? [{ ...paket, ad, alt }] : [];
  });
}
