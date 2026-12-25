/* Ağ (köşe + üçgen) verisinin küçük inen biçimi. Yazan: scripts/orgu-kodla.mjs
   Köşeler ilk kullanım sırasında, öncekiyle farkı (zikzak) alınmış ve bayt düzlemlerine
   ayrılmış durur; üçgen uçları "şimdiye kadarki en büyük köşe − uç" olarak yazılır.
   Böylece sunucunun kendi sıkıştırması (brotli) 3-4 kat daha iyi iş görür. */
const TAM = 16383;
export const orguBoyu = (nv, nt) => nv * 6 + nt * 3;
/** u8: tam orguBoyu kadar bayt · mn, d: kutunun köşesi ve boyları → { kose, uc } */
export function orguAc(u8, nv, nt, mn, d) {
  const kose = new Float32Array(nv * 3), uc = new Uint32Array(nt);
  for (let e = 0; e < 3; e++) {
    const a = e * 2 * nv, b = a + nv, m = mn[e], k = d[e] / TAM; let s = 0;
    for (let i = 0; i < nv; i++) { const z = u8[a + i] | (u8[b + i] << 8); s += (z >>> 1) ^ -(z & 1); kose[i * 3 + e] = m + s * k; }
  }
  const a = nv * 6, b = a + nt, c = b + nt; let y = 0;
  for (let i = 0; i < nt; i++) { const f = u8[a + i] | (u8[b + i] << 8) | (u8[c + i] << 16); uc[i] = y - f; if (!f) y++; }
  return { kose, uc };
}
