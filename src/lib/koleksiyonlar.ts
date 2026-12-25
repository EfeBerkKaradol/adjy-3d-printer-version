// ==========================================
// KOLEKSİYONLAR — tek liste
//
// Menü, mağaza şeridi, koleksiyon sayfası ve katalog etiketleri
// buradan okunur; sıra da buradaki sıradır.
//
// Yeni koleksiyon açmadan önce: bir kategoriyle (Aydınlatma,
// Dekorasyon…) ya da buradaki bir koleksiyonla aynı şeyi
// söylüyorsa açmayın. Eski "Hediye Fikirleri", "Anı" ve
// "Heykelsi" bu yüzden birleştirildi (göç 20261225130000).
//
// Ürün bağları veritabanında (tags, product_tags). Kendin Tasarla
// ürünü etiketi ilk açılışta catalog.ts → etiketler'den alır.
// ==========================================

export interface Koleksiyon {
  slug: string;
  ad: string;
  aciklama: string;
}

export const KOLEKSIYONLAR: Koleksiyon[] = [
  { slug: "koleksiyon-yilbasi", ad: "Yılbaşı", aciklama: "Süsler, ışıklı parçalar ve hediye kutuları" },
  { slug: "koleksiyon-kisiye-ozel", ad: "Kişiye Özel Hediye", aciklama: "İsim, fotoğraf ya da ses: onun için yapılmış" },
  { slug: "koleksiyon-figur", ad: "Figür & Heykel", aciklama: "Raf ve masa için figürler, soyut heykeller" },
  { slug: "koleksiyon-alci", ad: "Alçı", aciklama: "Elde dökülen tütsülük, şamdan ve biblolar" },
  { slug: "koleksiyon-kum-tepesi", ad: "Kum Tepesi", aciklama: "Çölün dokusu: tepeler, dalgalar, kurtlar" },
  { slug: "koleksiyon-oyun-odasi", ad: "Oyun Odası", aciklama: "Ejderha lamba, kulaklık standı, zar tepsisi, tank maketi" },
];

export function koleksiyonBul(slug: string | null | undefined): Koleksiyon | null {
  return KOLEKSIYONLAR.find((k) => k.slug === slug) ?? null;
}

export function koleksiyonAdresi(slug: string): string {
  return `/products?koleksiyon=${slug}`;
}
