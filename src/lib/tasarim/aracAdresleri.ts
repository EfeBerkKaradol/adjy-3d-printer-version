// Araç adresleri. Katalogdan ayrı durur: tarayıcıda yalnız adres isteyen
// bileşen kataloğun tamamını (150 KB) indirmesin.

/** Ürünün tanıtım sayfası */
export function aracAdresi(id: string): string {
  return `/tasarla/${id}`;
}

/** Tasarım aracının açıldığı sayfa — ürün sayfasından gidilir */
export function aracOzellestirmeAdresi(id: string): string {
  return `/tasarla/${id}/ozellestir`;
}

/** Aracın müşteri yüzü (çerçevenin kaynağı); yayında sürümlü klasörden (next.config.ts, aracSurumu) */
export function aracKaynagi(id: string): string {
  const s = process.env.ARAC_SURUMU;
  return `/tasarim-araclari/${s ? `s/${s}/` : ""}${id}/index.html`;
}

/** Aracın atölye yüzü — yalnızca yönetici oturumuyla sunulur */
export function aracUretimKaynagi(id: string): string {
  return `/admin/uretim-araci/${id}/index.html`;
}

/** Ürün kartlarında ve sepette kullanılan hazır görsel */
export function aracGorseli(id: string): string {
  return `/tasarim-araclari/_gorsel/${id}.jpg`;
}
