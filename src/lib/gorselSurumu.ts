/**
 * Ürün karesi ya da videosunun adresine içerik sürümünü ekler: dosya
 * yenilenince adres değişir, tarayıcı eskisini göstermez. Sürüm derlemede
 * hesaplanır (next.config.ts).
 */
export function surumlu(adres: string): string {
  return `${adres}?v=${process.env.GORSEL_SURUMU}`;
}
