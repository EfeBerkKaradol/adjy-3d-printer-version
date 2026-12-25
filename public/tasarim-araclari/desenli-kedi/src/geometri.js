/* ==========================================================================
   DESENLİ KEDİ — gövde kabuğu, tasma, kaide (DOM'suz)

   Gövde, baş ve tasma nominal ölçüde (kulak ucu 182 mm) kurulur, boya göre
   ölçeklenir; gövde ve baş önceden kurulup pakete konur (scripts/desenli-kedi-uret.mjs),
   tasma ve kaide tarayıcıda kurulur. Kaide, LED mum yeri ve plaka gerçek ölçüdedir.
   Baskı: hepsi ayakta, tasma ters; desenin tavanları 45° dolgulu.
   ========================================================================== */
import { clamp, smin, smax, izgara, doldur, yuzey, yumusat, kati } from "../../_adjy/yontu.js";
import { govde, bas, bacaklar, boyun, kuyrukKur, BOY } from "./bicim.js";
import { pencereKur } from "./desen.js";
import { plaketKati } from "../../_adjy/plaket-kati.js";

export { BOY };
export const KES = 117, BAS = 122, KABUK = 3.1; // gövde üstü, baş altı (arada tasma), et
const PIM = { r: 9, y: -11, duz: 5.5 }, LED = { r: 19.8, y: 20 }; // geçme pimi (arkası düz), mum yeri
const KUTU = { one: [-54, -70, 74, 72], yana: [-54, -60, 94, 80], yukari: [-54, -60, 54, 110] };
const TEPE = BAS + 7; // pim ucu

/** Arkası düz pim ya da yuvası: r artar (c), ucu 45° */
const pim = (c) => (x, y, z) => Math.max(Math.hypot(x, y - PIM.y) - PIM.r - c, y - PIM.y - PIM.duz - c, (Math.hypot(x, y - PIM.y) + z - (TEPE + PIM.r - 2.2) - c * 1.4) * 0.707);
/** Başa geçen gövde alanı (tasma hizasında ikisi aynı kesittedir) */
function govdeBoyun() { const g = govde(); return (x, y, z) => smin(g(x, y, z), boyun(x, y, z), 8); }

/** Baş alanı: altı düz, içinde pim yuvası (yuvanın tavanı koni) */
export function basAlani(kulak, goz) {
  const b = bas(kulak, goz), g = govdeBoyun(), p = pim(0.3);
  return { dis: (x, y, z) => smin(b(x, y, z), g(x, y, z), 8), yuva: (x, y, z) => -p(x, y, z) };
}

/** Desensiz alanlar: gövde (G) ve kol–bacak–kuyruk (L); kuyruk türü başına bir kez */
export function hamKur(kuyruk, h = 0.8) {
  const b = KUTU[kuyruk], l0 = bacaklar(), t = kuyrukKur(kuyruk), k = [b[0], b[1], -2.5 * h, b[2], b[3], TEPE + 9];
  return { IG: izgara(govdeBoyun(), k, h, 1.6), IL: izgara((x, y, z) => smin(l0(x, y, z), t(x, y, z), 1), k, h, 1.8), h };
}

/** Desenli gövde: kapalı ağ, altı açık, üstünde baş pimi */
export function govdeKur({ IG, IL, h }, desen, yog) {
  const { nx, ny, nz, x0, y0, z0 } = IG, kat = nx * ny, A = new Float32Array(IG.A.length), p = pim(0);
  const bak = (B) => (x, y, z) => { // ızgaradan üç doğrusal ara değer
    const a = clamp((x - x0) / h, 0, nx - 1.001), b = clamp((y - y0) / h, 0, ny - 1.001), c = clamp((z - z0) / h, 0, nz - 1.001), i = a | 0, j = b | 0, k = c | 0, q = k * kat + j * nx + i, s = a - i, t = b - j, w = c - k;
    const d = (o) => (B[o] * (1 - s) + B[o + 1] * s) * (1 - t) + (B[o + nx] * (1 - s) + B[o + nx + 1] * s) * t;
    return d(q) * (1 - w) + d(q + kat) * w;
  };
  const pencere = pencereKur(bak(IG.A), bak(IL.A), desen, yog);
  for (let k = 0, o = 0; k < nz; k++) {
    const z = z0 + k * h;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) {
      const g = IG.A[o], l = IL.A[o], x = x0 + i * h, y = y0 + j * h;
      if (z > KES + 3 && y > 40) { A[o] = l; continue; } // yukarı kalkan kuyruk
      let s = Math.max(g, -(g + KABUK));
      if (g < 3 && g > -9 && z > 4 && z < 110) s = smax(s, -pencere(x, y, z), 1);
      if (z > 98) s = Math.min(s, Math.max(g, 103 - z)); // boyun dolu: pimin altı
      let d = Math.max(smin(s, Math.max(l, -(g + KABUK)), g < 3 ? 2.2 : 0), -z);
      if (y < 40) { d = Math.max(d, z - KES); if (z > KES - 4) d = Math.min(d, Math.max(p(x, y, z), KES - 3 - z)); }
      A[o] = d;
    }
  }
  const I = { A, nx, ny, nz, x0, y0, z0, h };
  doldur(I, 1.08);
  const ag = yuzey(I), { v } = ag, z = v.slice();
  // Izgara izi düzlenir; taban ve boyun kesiti düz kalır
  yumusat(ag, () => 9, 1, Math.round(4.5 / h ** 2), 0, -0.53);
  for (let i = 2; i < v.length; i += 3) { if (z[i] < 0.05 * h) v[i] = 0; else if (v[i - 1] < 40 && Math.abs(z[i] - KES) < 0.05 * h) v[i] = KES; }
  return ag;
}
/** Ağ → temiz katı (serpinti parça atılır) ve tabandaki izler: ayak (dış nokta bulutu), ic (kabuğun iç ağzı) */
export function govdeKati(w, ag) {
  const M = kati(w, ag), durum = String(M.status()), p = M.decompose().sort((a, b) => b.volume() - a.volume()), m = p[0];
  for (const q of p.slice(1)) q.delete();
  M.delete();
  const c = m.slice(0.6), d = c.toPolygons(), alan = (q) => q.reduce((t, a, i) => { const b = q[(i + 1) % q.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
  c.delete();
  return { m, durum, atilan: p.length - 1, ayak: d.filter((q) => alan(q) > 0).flat(), ic: d.filter((q) => alan(q) < 0).sort((a, b) => alan(a) - alan(b))[0] };
}

/** Tasma: boyun kesitini izleyen halka ve öndeki çan (nominal, yerinde) */
export function tasmaKur(w) {
  const { Manifold: M } = w, g = govdeBoyun(), N = 72;
  const kesit = (z, k) => Array.from({ length: N }, (_, i) => { // ışınla kesit
    const a = (i / N) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); let r = 10;
    for (let n = 0; n < 30; n++) r -= g(c * r, PIM.y + s * r, z) * 0.9;
    return [c * (r + k), PIM.y + s * (r + k), z];
  });
  const kat = (z, k, y) => kesit(z, k).map(([a, b]) => [a, b, y]);
  const halka = M.hull([...kat(KES, 0.5, KES + 0.15), ...kat(KES, 1.9, KES + 1.4), ...kat(BAS, 1.9, BAS - 1.4), ...kat(BAS, 0.5, BAS - 0.05)]);
  const on = Math.min(...kesit(113, 0).map((p) => p[1])), y = on - 4.9, z = BAS - 5.8;
  const can = M.hull([M.sphere(4.6, 40).translate([0, y, z]), M.cylinder(0.4, 1.3, 1.3, 24).translate([0, y, BAS - 0.45])]);
  const bag = M.hull([M.cube([5, 3, 1.2], true).translate([0, on, BAS - 0.65]), M.cube([3, 2, 5], true).translate([0, on, BAS - 2.55]), M.cube([3, 0.5, 4], true).translate([0, y + 2, BAS - 3])]);
  const yarik = M.cube([1.3, 9, 5], true).translate([0, y - 4.4, z - 2.6]).add(M.cylinder(9, 1.2, 1.2, 20, true).rotate([90, 0, 0]).translate([0, y - 4.4, z]));
  const delik = M.cylinder(20, PIM.r + 0.3, PIM.r + 0.3, 64, true).trimByPlane([0, -1, 0], -(PIM.duz + 0.3)).translate([0, PIM.y, KES + 2]);
  return halka.add(can).add(bag).subtract(delik).subtract(yarik);
}

/** Kaide: kedinin taban izini saran gövde, içeri giren konum dudağı, LED yeri, plaka yuvası */
export function kaideKur(w, { s, ayak, ic, led, yazi }) {
  const { Manifold: M, CrossSection: CS } = w, H = yazi ? 17 : 9, pay = 7;
  const p = ayak.map(([x, y]) => [x * s, y * s]), yOn = Math.min(...p.map((q) => q[1])) - pay;
  if (yazi) for (const e of [-1, 1]) p.push([e * (yazi.w / 2 + 3), yOn + pay], [e * (yazi.w / 2 + 3), yOn + pay + 6]);
  const iz = CS.hull(p), kat = (k, z) => iz.offset(k, "Round", 2, 64).toPolygons()[0].map(([x, y]) => [x, y, z]);
  let k = M.hull([...kat(pay - 0.8, 0), ...kat(pay, 0.8), ...kat(pay, H - 2), ...kat(pay - 2, H)]);
  const dudak = CS.ofPolygons([ic.slice().reverse().map(([x, y]) => [x * s, y * s])], "NonZero").offset(-0.55, "Round", 2, 32).simplify(0.05);
  k = k.add(dudak.extrude(3.2).translate([0, 0, H - 0.01]));
  if (led) k = k.subtract(M.cylinder(60, LED.r, LED.r, 96, true).translate([0, LED.y * s, 0]));
  let plaket = null, yaziY = 0;
  if (yazi) {
    k = k.subtract(plaketKati(M, yazi.w, yazi.h, 0.2).translate([0, yOn, 0]));
    plaket = plaketKati(M, yazi.w, yazi.h).translate([0, yOn, 0]);
    yaziY = yOn;
  }
  return { kaide: k, plaket, yaziY, H };
}
