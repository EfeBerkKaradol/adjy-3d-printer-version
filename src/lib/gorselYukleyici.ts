// next/image yükleyicisi (next.config.ts → images.loaderFile).
//
// Vercel görsel optimizasyonu kotası dolunca /_next/image 402 döndü;
// sunucuda küçültme yok. Tasarım aracı kareleri için derlemeden önce
// WebP kopyalar üretiliyor (scripts/gorsel-webp.mjs) ve burada
// tarayıcının istediği genişliğe uyan kopya seçiliyor: 1100 px'lik
// 90 KB JPEG yerine 6–25 KB WebP iner.
//
// Diğer bütün görseller (veritabanındaki ürün görselleri, svg'ler)
// eskisi gibi olduğu gibi sunulur.

import { surumlu } from "./gorselSurumu";

const KARE = /^\/tasarim-araclari\/_gorsel\/([a-z0-9-]+)\.jpg$/;

// scripts/gorsel-webp.mjs ile aynı liste
const GENISLIKLER = [384, 640, 1100];

export default function gorselYukleyici({ src, width }: { src: string; width: number }): string {
  const m = KARE.exec(src);
  if (!m) return src;
  const w = GENISLIKLER.find((g) => g >= width) ?? GENISLIKLER[GENISLIKLER.length - 1];
  return surumlu(`/tasarim-araclari/_gorsel/w/${m[1]}-${w}.webp`);
}
