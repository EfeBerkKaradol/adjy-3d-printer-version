// Tasarım aracı kareleri (public/tasarim-araclari/_gorsel/*.jpg) için
// küçük WebP kopyaları üretir: _gorsel/w/<ad>-<genişlik>.webp
//
// Vercel görsel optimizasyonu kapalı (kota), bu yüzden next/image
// dosyaları kendisi küçültemiyor. src/lib/gorselYukleyici.ts her
// <Image> için ekrandaki genişliğe uyan kopyayı seçer. 1100 px JPEG
// ortalama 90 KB; WebP kopyalar 384 px ~6 KB, 640 px ~13 KB,
// 1100 px ~25 KB.
//
// Kopyalar depoya girer. Derleme de bu betiği çalıştırır ve yalnızca
// eksik olanları üretir: yeni bir kare eklenip kopyası unutulursa
// sitede kırık görsel çıkmaz.
//
//   node scripts/gorsel-webp.mjs            eksikleri üret
//   node scripts/gorsel-webp.mjs --yeniden  hepsini baştan üret

import { existsSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";

// src/lib/gorselYukleyici.ts ile aynı liste
const GENISLIKLER = [384, 640, 1100];
const KAYNAK = path.join(process.cwd(), "public", "tasarim-araclari", "_gorsel");
const HEDEF = path.join(KAYNAK, "w");
const yeniden = process.argv.includes("--yeniden");

let sharp;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.warn("gorsel-webp: sharp yüklenemedi, WebP kopyaları üretilmedi");
  process.exit(0);
}

mkdirSync(HEDEF, { recursive: true });
const jpgler = readdirSync(KAYNAK).filter((d) => d.endsWith(".jpg"));
let uretilen = 0;
for (const dosya of jpgler) {
  const ad = dosya.slice(0, -4);
  for (const w of GENISLIKLER) {
    const cikti = path.join(HEDEF, `${ad}-${w}.webp`);
    if (!yeniden && existsSync(cikti)) continue;
    await sharp(path.join(KAYNAK, dosya))
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: 80, effort: 6 })
      .toFile(cikti);
    uretilen++;
  }
}
console.log(`gorsel-webp: ${jpgler.length} kare, ${uretilen} yeni WebP`);
