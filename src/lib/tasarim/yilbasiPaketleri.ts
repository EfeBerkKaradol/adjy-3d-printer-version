import { aracBul, aracOzellestirmeAdresi } from "./catalog";
import { tasarimFiyati } from "./pricing";

// ==========================================
// HAZIR YILBAŞI PAKETLERİ
//
// Araçların içindeki hazır paketlerden yılbaşında öne çıkanlar.
// sira: aracın hazır paket düğmelerindeki sırası (1'den); kart
// aracı o paket seçili açar (?hazir=sira). Görsel, hazır paketin
// küçük resmi (scripts/hazir-kareleri.py). Kütle ve süre paketin
// ölçümü; fiyat katalogdaki formülle hesaplanır.
// ==========================================

const PAKETLER = [
  { arac: "yilbasi-hediye-kutusu", sira: 1, ad: "4'lü Aile Kutusu", alt: "Dört isimli süs, bölmeli kutuda", kutleG: 457.1, sureSaat: 13.71 },
  { arac: "yilbasi-hediye-kutusu", sira: 2, ad: "İkili Çift Kutusu", alt: "İki madalyon, kutulu", kutleG: 299.4, sureSaat: 9.29 },
  { arac: "yilbasi-hediye-kutusu", sira: 3, ad: "Kurumsal 4'lü", alt: "Logolu madalyonlar, kutulu", kutleG: 465.8, sureSaat: 13.95 },
  { arac: "isikli-yilbasi-feneri", sira: 1, ad: "Nordik Fener", alt: "Geyikli, ışıklı", kutleG: 152, sureSaat: 5.3 },
  { arac: "isimli-yilbasi-susu", sira: 1, ad: "İsimli Madalyon", alt: "Kar tanesi, isim, yıl", kutleG: 23.95, sureSaat: 0.9 },
  { arac: "isimli-yilbasi-celengi", sira: 1, ad: "Aile Çelengi", alt: "Kapıya, isimli", kutleG: 43.4, sureSaat: 1.53 },
];

export interface YilbasiPaketi {
  ad: string;
  alt: string;
  gorsel: string;
  adres: string;
  fiyat: number;
}

export function yilbasiPaketleri(): YilbasiPaketi[] {
  return PAKETLER.flatMap((p) => {
    const arac = aracBul(p.arac);
    if (!arac) return [];
    return [{
      ad: p.ad,
      alt: p.alt,
      gorsel: `/tasarim-araclari/_gorsel/hazir/${p.arac}-${p.sira}.webp`,
      adres: `${aracOzellestirmeAdresi(p.arac)}?hazir=${p.sira}`,
      fiyat: tasarimFiyati(arac, { kutleG: p.kutleG, sureSaat: p.sureSaat }),
    }];
  });
}
