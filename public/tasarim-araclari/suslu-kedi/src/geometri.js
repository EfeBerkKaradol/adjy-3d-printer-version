/* ==========================================================================
   SÜSLÜ KEDİ — geometri (DOM ve three yok)

   Kedi, OverdoseCreative'in "Ornate Cat" modelidir. figur/kedi.bin yalnız
   önizlemedir (kaba ağ); üretimde atölye asıl STL'yi bilgisayarından seçer
   (bkz. scripts/suslu-kedi.mjs). Birim mm, Z yukarı, ön −Y, tam boy 200,6 mm.
   ========================================================================== */
import { TAU, RAD, copKur, onbellek, agdanKati, harfKati } from "../../_adjy/kati-ortak.js";
export const KAIDELER = ["oval", "kare", "yok"];
export const SINIR = { boy: [120, 200] };
export const YAZI = { h: 8 };
const TAM = 200.649, GOM = 1.2, HK = 10;

export function figurOku(buf) {
  const [n, t] = new Uint32Array(buf, 0, 2), k = new Float32Array(buf, 8, 6), q = new Uint16Array(buf, 32, n * 3), kose = new Float32Array(n * 3);
  for (let i = 0; i < kose.length; i++) kose[i] = k[i % 3] + (q[i] / 65535) * k[3 + (i % 3)];
  return { ad: "onizleme", kose, uc: new Uint32Array(buf, 32 + n * 6 + (n & 1 ? 2 : 0), t * 3) };
}
/** Asıl STL (ikili) → aynı biçim; modele göre ortalanır */
export function stlOku(buf, ad) {
  const g = new DataView(buf), t = g.getUint32(80, true);
  if (buf.byteLength < 84 + t * 50) throw new Error("STL okunamadı");
  const H = new Map(), k = [], uc = [], mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < t; i++) {
    const u = [];
    for (let c = 0; c < 3; c++) {
      const p = [0, 1, 2].map((a) => g.getFloat32(84 + i * 50 + 12 + c * 12 + a * 4, true)), s = p.map((v) => Math.round(v * 1e4)).join();
      let j = H.get(s);
      if (j === undefined) { j = k.length / 3; H.set(s, j); k.push(...p); for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], p[a]); mx[a] = Math.max(mx[a], p[a]); } }
      u.push(j);
    }
    if (u[0] !== u[1] && u[1] !== u[2] && u[0] !== u[2]) uc.push(...u);
  }
  const kose = Float32Array.from(k, (v, i) => v - [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, mn[2]][i % 3]);
  return { ad, kose, uc: Uint32Array.from(uc), boy: mx[2] - mn[2] };
}

const elips = (n, cy, rx, ry, u) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a); return [rx * Math.sign(c) * Math.abs(c) ** (2 / u), cy + ry * Math.sign(s) * Math.abs(s) ** (2 / u)]; });

/** F: figürün ağı; S: { boy (mm), kaide }; A: { pay }; yazi: null ya da { dong, w, h } → { parca, olcu } */
export function kedi(G, F, S, A, yazi) {
  copKur(G);
  const k = S.boy / TAM, l = [], fig = onbellek(`kedi:${F.ad}`, () => ({ m: agdanKati(G, F.kose, F.uc) })).m.scale([k, k, k]);
  if (String(fig.status()) !== "NoError") throw new Error(`Kedi ağı kapalı değil: ${fig.status()}`);
  const var_ = S.kaide !== "yok", z0 = var_ ? HK - GOM : 0, b = fig.slice(0.6).bounds();
  let kEn = 0, kDerin = 0, yArka = b.max[1], yOn = b.min[1], V = 0, cK = 0;
  l.push({ ad: "kedi", grup: "kedi", m: fig.translate([0, 0, z0]), b: fig, ac: [0, 0, 0] });
  if (var_) {
    const on = yazi ? 21 : 8, rx = Math.max(-b.min[0], b.max[0]) + 11, y0 = b.min[1] - on, y1 = b.max[1] + 11, cy = (y0 + y1) / 2, ry = (y1 - y0) / 2;
    const cs = G.CS.ofPolygons([elips(220, cy, rx, ry, S.kaide === "kare" ? 8 : 2.6)], "NonZero"), kat = (o, z, h) => cs.offset(-o, "Round").extrude(h).translate([0, 0, z]);
    const iz = fig.slice(GOM * 0.5).offset(A.pay + 0.15, "Round").extrude(GOM + 2).translate([0, 0, HK - GOM]);
    const m = kat(0.5, 0, 0.6).add(kat(0, 0.5, HK - 4)).add(kat(1.1, HK - 3.6, 0.9)).add(kat(0, HK - 2.8, 2)).add(kat(0.8, HK - 1, 1)).subtract(iz);
    l.push({ ad: "kaide", grup: "kaide", m, b: m, ac: [0, 0, -34] });
    if (yazi) { const h = harfKati(G, yazi.dong, 0.9, HK).translate([0, y0 + (S.kaide === "kare" ? 8.5 : 9.5), 0]); l.push({ ad: "yazi", grup: "yazi", m: h, b: h, ac: [0, 0, -34] }); }
    kEn = 2 * rx; kDerin = y1 - y0; yArka = y1; yOn = y0; V = m.volume() * 0.35; cK = cy;
  }
  // Devrilme: ağırlık merkezi yüksekliğin %42'sinde (kafesin kesit alanından)
  const mF = fig.volume() * 0.75, z = (mF * (z0 + 0.42 * S.boy) + V * HK * 0.5) / (mF + V), y = (mF * 6 * k + V * cK) / (mF + V), aci = Math.atan2(Math.min(yArka - y, y - yOn) - 1, z) / RAD;
  const bb = fig.boundingBox();
  return { parca: l, olcu: { en: Math.max(kEn, bb.max[0] - bb.min[0]), derin: Math.max(kDerin, bb.max[1] - bb.min[1]), boy: z0 + S.boy, kedi: S.boy, asil: F.ad !== "onizleme", aci: Math.min(aci, 45) } };
}
export { copSil, tablaDiz } from "../../_adjy/kati-ortak.js";
