// ==========================================
// YAZICININ BASTIĞI ÜRÜNLER
//
// Yazıcı mağazadaki bütün aktif ürünleri rastgele sırayla basar.
// Aşağıdaki beş ürünün piksel hâli elle çizildi; diğer her ürün
// için kategorisine uyan bir tür seçilip slug'ından türetilen
// renk ve oranlarla üretilir (sprites.ts → spriteFor).
//
// Veritabanına ulaşılamazsa yalnızca bu beşi, kategori
// bağlantılarıyla oynar.
// ==========================================

export interface PrintableDef {
  /** sprites.ts içindeki anahtar */
  key: string;
  slug: string;
  /** Veritabanına ulaşılamazsa gösterilecek ad */
  fallbackName: string;
  /** Ürün bulunamazsa gidilecek kategori */
  categorySlug: string;
}

export const PRINTABLES: PrintableDef[] = [
  { key: "vazo", slug: "tasarla-dalgali-vazo", fallbackName: "Dalgalı Vazo", categorySlug: "vazo-saksi-vazolar" },
  { key: "mantar", slug: "tasarla-mantar-lamba", fallbackName: "Mantar Masa Lambası", categorySlug: "aydinlatma-masa-gece" },
  { key: "saksi", slug: "tasarla-sulamali-saksi", fallbackName: "Kendinden Sulamalı Saksı", categorySlug: "vazo-saksi-saksilar" },
  { key: "ay", slug: "tasarla-litofan-lamba", fallbackName: "Fotoğraflı Litofan Lamba", categorySlug: "aydinlatma-litofan" },
  { key: "agac", slug: "tasarla-burgulu-yilbasi-agaci", fallbackName: "Burgulu Yılbaşı Ağacı", categorySlug: "aydinlatma-masa-gece" },
];

/** Karşılamaya giden, istemciye hazır hâli */
export interface PrintItem {
  key: string;
  name: string;
  href: string;
  /** Biçimlenmiş fiyat; ürün bulunamadıysa yok */
  price: string | null;
}

/** Elle çizilmiş sprite'ı olan ürünler: slug → sprite anahtarı */
export const HAND_DRAWN: Record<string, string> = Object.fromEntries(
  PRINTABLES.map((p) => [p.slug, p.key])
);
