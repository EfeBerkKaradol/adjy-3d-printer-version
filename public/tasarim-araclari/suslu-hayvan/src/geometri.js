/* ==========================================================================
   SÜSLÜ HAYVANLAR — geometri (DOM ve three yok)

   Figürler özgün ADJY yontusudur (scripts/suslu-hayvan). figur/<ad>.bin tam
   ayrıntılıdır, baskıya bu ağ gider. Birim mm, Z yukarı, ön −Y, taban Z = 0.
   ========================================================================== */
import { orguAc, orguBoyu } from "../../_adjy/orgu.js";
import { TAU, RAD, copKur, onbellek, agdanKati, harfKati } from "../../_adjy/kati-ortak.js";
export const KAIDELER = ["oval", "kare", "yok"];
export const SINIR = { boy: [120, 200] };
// Geyiğin boynuz uçları 15 cm'nin altında 2,5 mm'den inceliyor
export const enAz = (hayvan) => (hayvan === "geyik" ? 150 : SINIR.boy[0]);
export const YAZI = { h: 8 };
export const HAYVAN = ["kurt", "ayi", "aslan", "at", "geyik", "ceylan"];
const GOM = 1.2, HK = 10;

export function figurOku(buf, ad) {
  const [n, t] = new Uint32Array(buf, 0, 2), k = [...new Float32Array(buf, 8, 6)];
  return { ad, boy: k[5], ...orguAc(new Uint8Array(buf, 32, orguBoyu(n, t * 3)), n, t * 3, k.slice(0, 3), k.slice(3)) };
}
const elips = (n, cy, rx, ry, u) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a); return [rx * Math.sign(c) * Math.abs(c) ** (2 / u), cy + ry * Math.sign(s) * Math.abs(s) ** (2 / u)]; });

/** F: figürün ağı; S: { boy (mm), kaide }; A: { pay }; yazi: null ya da { dong, w, h } → { parca, olcu } */
export function heykel(G, F, S, A, yazi) {
  copKur(G);
  const k = S.boy / F.boy, l = [], fig = onbellek(`hayvan:${F.ad}`, () => ({ m: agdanKati(G, F.kose, F.uc) })).m.scale([k, k, k]);
  if (String(fig.status()) !== "NoError") throw new Error(`Heykel ağı kapalı değil: ${fig.status()}`);
  const var_ = S.kaide !== "yok", z0 = var_ ? HK - GOM : 0, b = fig.slice(0.6).bounds();
  let kEn = 0, kDerin = 0, yArka = b.max[1], yOn = b.min[1], V = 0, cK = 0;
  l.push({ ad: "heykel", grup: "heykel", m: fig.translate([0, 0, z0]), b: fig, ac: [0, 0, 0] });
  if (var_) {
    // Pençe ve bacaklar taban izinden taşabilir: kaide alt 16 mm'yi de kapsar, yazı önlerinde kalır
    const alt = [4, 8, 12, 16].map((z) => fig.slice(z * k * F.boy / 150).bounds()), uc = (i, j, f) => f(...alt.map((q) => q[i][j]));
    const on = yazi ? 21 : 8, rx = Math.max(-b.min[0] + 11, b.max[0] + 11, 4 - uc("min", 0, Math.min), 4 + uc("max", 0, Math.max));
    const y0 = Math.min(b.min[1] - on, uc("min", 1, Math.min) - (yazi ? 16 : 5)), y1 = Math.max(b.max[1] + 11, uc("max", 1, Math.max) + 4), cy = (y0 + y1) / 2, ry = (y1 - y0) / 2;
    const cs = G.CS.ofPolygons([elips(220, cy, rx, ry, S.kaide === "kare" ? 8 : 2.6)], "NonZero"), kat = (o, z, h) => cs.offset(-o, "Round").extrude(h).translate([0, 0, z]);
    const iz = fig.slice(GOM * 0.5).offset(A.pay + 0.15, "Round").extrude(GOM + 2).translate([0, 0, HK - GOM]);
    const m = kat(0.5, 0, 0.6).add(kat(0, 0.5, HK - 4)).add(kat(1.1, HK - 3.6, 0.9)).add(kat(0, HK - 2.8, 2)).add(kat(0.8, HK - 1, 1)).subtract(iz);
    l.push({ ad: "kaide", grup: "kaide", m, b: m, ac: [0, 0, -34] });
    if (yazi) { const h = harfKati(G, yazi.dong, 0.9, HK).translate([0, y0 + (S.kaide === "kare" ? 8.5 : 9.5), 0]); l.push({ ad: "yazi", grup: "yazi", m: h, b: h, ac: [0, 0, -34] }); }
    kEn = 2 * rx; kDerin = y1 - y0; yArka = y1; yOn = y0; V = m.volume() * 0.35; cK = cy;
  }
  // Devrilme: ağırlık merkezi yüksekliğin %42'sinde
  const mF = fig.volume() * 0.75, z = (mF * (z0 + 0.42 * S.boy) + V * HK * 0.5) / (mF + V), y = (mF * 6 * k + V * cK) / (mF + V), aci = Math.atan2(Math.min(yArka - y, y - yOn) - 1, z) / RAD;
  const bb = fig.boundingBox();
  return { parca: l, olcu: { en: Math.max(kEn, bb.max[0] - bb.min[0]), derin: Math.max(kDerin, bb.max[1] - bb.min[1]), boy: z0 + S.boy, heykel: S.boy, aci: Math.min(aci, 45) } };
}
export { copSil, tablaDiz } from "../../_adjy/kati-ortak.js";
