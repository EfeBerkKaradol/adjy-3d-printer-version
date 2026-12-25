/* ==========================================================================
   KAİDE PLAKETİ — kabartma yazılı, alttan sürülen plaket (heykelsi araçlar)

   Plaket kaidenin ön yüzünde; arkası geniş kızak, üstü 45°. Kaideye alttan
   girer, sırtüstü basılır, harfler ayrı renkte üstüne biner.
   ========================================================================== */
import { maske, konturlar, clamp } from "./arac-ortak.js";
export { plaketKati, harfKati, PLAKET } from "./plaket-kati.js";

export const YAZI_TIPI = {
  klasik: { aile: '"SH Cormorant"', agirlik: 700, ad: "Klasik" },
  modern: { aile: '"SH Poppins"', agirlik: 700, ad: "Modern" },
  el: { aile: '"Pacifico"', agirlik: 400, ad: "El yazısı" },
  daktilo: { aile: '"SH Zilla"', agirlik: 700, ad: "Daktilo" },
};
const olcer = document.createElement("canvas").getContext("2d");
/** Tek satır yazının konturu (mm, ortalı) → { dong, w: plaketin eni } */
export function yaziKontur(metin, tipAd, { enAz = 40, enCok, h }) {
  if (!metin) return null;
  const tip = YAZI_TIPI[tipAd] || YAZI_TIPI.modern, font = (b) => `${tip.agirlik} ${b}px ${tip.aile}, "Geist", sans-serif`;
  // Küçük büyük harfli tipte i noktasız basılıyor: nokta ayrıca eklenir
  const m0 = tipAd === "klasik" ? metin.replace(/i/g, "i\u0307") : metin;
  olcer.font = font(100);
  const o = olcer.measureText(m0), H = olcer.measureText("H").actualBoundingBoxAscent / 100;
  const ust = o.actualBoundingBoxAscent / 100, alt = o.actualBoundingBoxDescent / 100, gen = o.width / 100;
  const boy = Math.min((0.48 * h) / H, (enCok - 11) / gen, (h - 5) / (ust + alt));
  const m = maske(gen * boy + 8, h + 8, 24, (c) => {
    c.scale(1, -1);
    c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
    c.lineWidth = 0.32; // ince çizgiler 0,4 mm memeyle çıkabilsin
    c.font = font(boy);
    const y = ((ust - alt) * boy) / 2;
    c.fillText(m0, 0, y);
    c.strokeText(m0, 0, y);
  });
  const dong = konturlar(m, 0.02).map((d) => d.map((p) => [p.x, p.y]));
  if (!dong.length) return null;
  let x0 = Infinity, x1 = -Infinity;
  for (const d of dong) for (const [x] of d) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  return { dong: dong.map((d) => d.map(([x, y]) => [x - (x0 + x1) / 2, y])), w: Math.ceil(clamp(x1 - x0 + 10, enAz, enCok)) };
}
/** Yazı tipleri yüklenince (en çok 4 sn) döner */
export async function tipleriBekle() {
  if (!document.fonts) return;
  const l = Object.values(YAZI_TIPI).map((t) => document.fonts.load(`${t.agirlik} 40px ${t.aile}`, "ĞğŞşİıÖöÜüÇç&2027"));
  await Promise.race([Promise.allSettled(l), new Promise((r) => setTimeout(r, 4000))]);
}
