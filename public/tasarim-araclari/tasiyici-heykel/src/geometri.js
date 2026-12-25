/* ==========================================================================
   TAŞIYICI HEYKEL — geometri (DOM ve three yok; ölçüm betikleri de kullanır)

   Figür hazır ağdan gelir (figur.js + scripts/tasiyici-figur.mjs), birimi
   baş boyu = 10. Yükün alt yarısı bütün taşınanlarda aynıdır (yuk-alt.js):
   başa oturur, ellerin arasından geçer, sonra açılır. Kaide çapı devrilme
   açısına göre bulunur. Birim mm, Z yukarı, ön −Y.
   ========================================================================== */
import { TAU, RAD, yumusak, karis, copKur, tut, onbellek, agdanKati, halkaKati, kutu, prizma, birlestir, enBuyuk, harfKati } from "../../_adjy/kati-ortak.js";
import { YUK_ALT, YUK_Z } from "./yuk-alt.js";

export const YUKLER = ["kase", "saksi", "telefon"];
export const POZLAR = ["ayakta", "diz"];
export const KOLLAR = ["iki", "tek"];
export const YUZEYLER = ["yumusak", "fasetli"];
export const DESENLER = ["duz", "yivli", "burgulu", "fasetli", "dalgali"];
export const KAIDELER = ["yuvarlak", "sekizgen", "kare"];
export const SINIR = { boy: [80, 120], cap: [80, 130] };
export const YAZI = { enCok: 52, h1: 6.4, h2: 4.2 };
const K0 = 1.95, INIS = { ayakta: 0, diz: 19 }, GOM = 1.6, ORT = 2.6;
/** Üstüne konan ağırlık (g) ve ağırlık merkezinin yükün tabanından kotu için pay (mm) */
const KONAN = { kase: [250, -8], saksi: [450, -20], telefon: [230, 60] };

/** .bin → { kose, uc } (biçim: scripts/tasiyici-figur.mjs) */
export function figurOku(buf) {
  const [n, t] = new Uint32Array(buf, 0, 2), k = new Float32Array(buf, 8, 6), q = new Uint16Array(buf, 32, n * 3), kose = new Float32Array(n * 3);
  for (let i = 0; i < kose.length; i++) kose[i] = k[i % 3] + (q[i] / 65535) * (k[3 + (i % 3)] - k[i % 3]);
  return { kose, uc: new Uint32Array(buf, 32 + n * 6 + (n & 1 ? 2 : 0), t * 3) };
}

// ---------------------------------------------------------------- YÜK
/** Yarıçap çarpanı/eki: yalnız ellerin üstünde (w: 0…1) */
function desenli(desen, a, r, u, w, R) {
  if (desen === "yivli") return r + w * (0.55 - 1.5 * Math.max(0, Math.cos(a * Math.round(R * 0.62))) ** 4);
  if (desen === "burgulu") return r + w * 1.15 * Math.sin(a * 14 + u * 2.6);
  if (desen === "fasetli") { const d = TAU / 10, b = ((a % d) + d) % d; return karis(r, (r * Math.cos(d / 2)) / Math.cos(b - d / 2) + 0.02 * r, w); }
  if (desen === "dalgali") return r + w * w * R * 0.055 * Math.cos(a * 9);
  return r;
}
function dis(tur, k, R) {
  const p = YUK_ALT.map(([r, z]) => [r * k, z * k]), [r0, z0] = p[p.length - 1], D = R - r0, H = 1.32 * D, son = tur === "saksi" ? 0.5 * R + 14 : 3;
  for (let i = 1; i <= 16; i++) { const t = i / 16; p.push([r0 + D * (1.25 * t - 0.25 * t ** 4), z0 + H * t]); }
  const z1 = z0 + H;
  for (let i = 1; i <= 6; i++) p.push([R + (tur === "saksi" ? 0.02 * R * (i / 6) : 0), z1 + (son * i) / 6]);
  return { p, z0, H: z1 + son };
}
function kap(G, tur, S, k, tabanEt) {
  const R = S.cap / 2, { p, z0, H } = dis(tur, k, R), n = 240, hal = [], ic = [];
  const rz = (z) => { for (let i = 1; i < p.length; i++) if (z <= p[i][1]) return karis(p[i - 1][0], p[i][0], (z - p[i - 1][1]) / (p[i][1] - p[i - 1][1] || 1)); return p[p.length - 1][0]; };
  const halka = (r, z, zt) => { const w = yumusak((z - z0 + 1) / 11), u = (z - z0) / 22; return Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, q = desenli(S.desen, a, r, u, w, R); return [q * Math.cos(a), q * Math.sin(a), zt ?? z]; }); };
  for (const [r, z] of p) hal.push(halka(z >= H - 0.01 ? r - 0.5 : r, z));
  hal.splice(hal.length - 1, 0, halka(p[p.length - 1][0], H - 0.5));
  // İç: dıştan yatayda ORT kadar içeride, taban düz ve kenarı yuvarlak
  const zt = tabanEt, N = 26;
  for (let i = 0; i <= N; i++) {
    const z = karis(zt, H, (i / N) ** 1.3), yv = 4 * (1 - Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, (z - zt) / 4)) ** 2)));
    ic.push(halka(rz(z) - ORT - yv, z));
  }
  ic.push(halka(rz(H) - ORT + 0.5, H + 0.5));
  return { m: halkaKati(G, hal).subtract(halkaKati(G, ic)), H, kot: H };
}
/** Telefon rafı: gövde yuvarlak kaptan köşesi yumuşak rafa açılır; sırtlık 18° yatık */
function raf(G, k) {
  const p = YUK_ALT.map(([r, z]) => [r * k, z * k]), [r0, z0] = p[p.length - 1], n = 160, X = 41, Y = 31, H = 1.25 * (X - r0), hal = [];
  const kose = (t, z) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a), u = 5, q = 1 / (Math.abs(c / X) ** u + Math.abs(s / Y) ** u) ** (1 / u), r = karis(r0, q, t);
    return [r * c, r * s, z];
  });
  for (const [r, z] of p) hal.push(Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU), z]));
  for (let i = 1; i <= 10; i++) hal.push(kose(i / 10, z0 + (H * i) / 10));
  const zr = z0 + H + 4.5;
  hal.push(kose(1, zr - 0.8), kose(0.975, zr));
  // Sırtlık: kemerli levha, telefonun dayandığı yüz öne bakar
  const yS = 5, yat = 18, boyS = 78, gen = 31, kem = [];
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI; kem.push([gen * Math.cos(a), boyS - gen * 0.82 + gen * 0.82 * Math.sin(a)]); }
  const cizgi = [[-gen, -12], [gen, -12], ...kem], cs = G.CS.ofPolygons([cizgi], "NonZero");
  let s = cs.extrude(5);
  const olukL = [];
  for (let i = -3; i <= 3; i++) olukL.push(prizma(G, [[-1.5, 0], [1.5, 0], [i * 1.4 + 2.6, 90], [i * 1.4 - 2.6, 90]], 3, 0).translate([i * 7, 8, 0]));
  // İki yüzde yelpaze oluklar; kenarda düz çerçeve
  const ol = birlestir(G, olukL).intersect(cs.offset(-4, "Round").extrude(9));
  s = s.subtract(ol.translate([0, 0, 3.9])).subtract(ol.translate([0, 0, -2.1]));
  s = s.rotate([90, 0, 0]).translate([0, 5, 0]).rotate([-yat, 0, 0]).translate([0, yS, zr]);
  let g = halkaKati(G, hal).add(s.trimByPlane([0, 0, 1], zr - 3));
  // Ön yarı basamak gibi yüksek: telefonun altı basamakla sırtlık arasında durur, yanlar açık
  g = g.add(halkaKati(G, [kose(1, zr - 1), kose(1, zr + 5.2), kose(0.975, zr + 6)]).subtract(kutu(G, -60, 60, yS - 14.5, 60, zr - 2, zr + 9)));
  // Ortadan öne çıkan kablo yolu
  const ky = [[-3, 0], [3, 0], [5, 2], [5, 30], [-5, 30], [-5, 2]];
  g = g.subtract(prizma(G, ky, 60).rotate([90, 0, 0]).translate([0, yS - 2.4, zr - 11]));
  return { m: enBuyuk(g), H: zr + boyS * Math.cos(yat * RAD), kot: zr };
}

// ---------------------------------------------------------------- KAİDE
const kaideR = (tur, a) => {
  if (tur === "yuvarlak") return 1;
  if (tur === "sekizgen") { const d = TAU / 8, b = (((a + d / 2) % d) + d) % d; return 1 / Math.cos(b - d / 2); }
  const u = 9;
  return 1 / (Math.abs(Math.cos(a)) ** u + Math.abs(Math.sin(a)) ** u) ** (1 / u);
};
const PROFIL = (h) => [[0.5, 0], [0, 0.5], [0, 2.8], [1.2, 4], [2.6, 4.6], [3.2, 5.8], [3.2, h - 5], [1.7, h - 3.4], [1.2, h - 2.6], [1.2, h - 0.6], [1.8, h]];

/**
 * F: { kose, uc } (figurOku); S: { yuk, poz, kol, yuzey, desen, cap (mm), boy (%), kaide }; A: { pay }
 * yazi: null ya da { l: [{ dong, y }], w, iki }  → { parca, olcu }
 */
export function tasiyici(G, F, S, A, yazi) {
  copKur(G);
  const pay = A.pay, k = (K0 * S.boy) / 100, taban = (YUK_Z - INIS[S.poz]) * k, l = [];
  const fig = onbellek(`fig:${S.poz}:${S.kol}:${S.yuzey}`, () => ({ m: enBuyuk(agdanKati(G, F.kose, F.uc)) })).m.scale([k, k, k]);

  // Yük: tabanında figürün dişine geçen altıgen yuva
  const tabanEt = 1.72 * k + 0.4 + 2, Y = S.yuk === "telefon" ? raf(G, k) : kap(G, S.yuk, S, k, tabanEt);
  const yuva = G.M.cylinder(1.72 * k + 0.4, 2.1 * k + pay, 2.1 * k + pay, 6).translate([0, 0, -0.01]);
  const yuk = Y.m.subtract(yuva).subtract(G.M.cylinder(0.6, 2.1 * k + pay + 0.6, 2.1 * k + pay, 6).translate([0, 0, -0.01])), eks = 0.6 * k;

  // Kaide: figürün izi sığsın, tam yükle 13° devrilmesin
  // Etek ucundaki kırıntı ve delikler atılır: iz tek çevredir
  const alan = (c) => c.reduce((t, [x, y], i) => { const [u, v] = c[(i + 1) % c.length]; return t + (x * v - u * y) / 2; }, 0);
  const iz = G.CS.ofPolygons(fig.slice(0.35).simplify(0.05).toPolygons().filter((c) => alan(c) > 30), "NonZero"), ib = iz.bounds(), cy = S.poz === "diz" ? (ib.min[1] + ib.max[1]) / 2 : eks;
  let rIz = 0;
  for (const c of iz.toPolygons()) for (const [x, y] of c) rIz = Math.max(rIz, Math.hypot(x, y - cy));
  const hK = yazi ? (yazi.iki ? 23 : 17) : 14, zF = hK - GOM, [kg, kEk] = KONAN[S.yuk], fb = fig.boundingBox();
  const wP = yazi ? Math.max(34, yazi.w + 9) : 0, gF = fig.volume() * 0.00124 * 0.42, gY = yuk.volume() * 0.00124 * 0.6;
  let R = Math.max(rIz + 5.5, 0.2 * (hK + taban + Y.H), S.poz === "diz" ? 0 : 38, S.yuk === "telefon" ? 0 : 0.4 * S.cap), aci;
  if (yazi) R = Math.max(R, 3.2 + Math.hypot(cy - ib.min[1] + 4.5, S.kaide === "yuvarlak" ? wP / 2 + 1 : 0));
  for (;; R += 0.5) {
    const gK = R * R * 3.3 * hK * 0.00124 * 0.35, T = gF + gY + gK + kg;
    const z = (gK * hK * 0.45 + gF * (zF + fb.max[2] * 0.42) + gY * (zF + taban + Y.H * 0.5) + kg * (zF + taban + Y.kot + kEk)) / T;
    const y = (gF * 0.3 * k + gY * eks + kg * (eks + (S.yuk === "telefon" ? 4 : 0))) / T - (cy * (T - gK)) / T;
    aci = Math.atan2(R - 0.5 - Math.abs(y), z) / RAD;
    if (aci >= 13) break;
  }
  const n = 240, hal = PROFIL(hK).map(([i, z]) => Array.from({ length: n }, (_, j) => { const a = (j / n) * TAU, r = (R - i) * kaideR(S.kaide, a); return [r * Math.cos(a), r * Math.sin(a) + cy, z]; }));
  let kaide = halkaKati(G, hal).subtract(iz.offset(pay + 0.05, "Round").extrude(9).translate([0, 0, zF]));
  if (yazi) {
    // Ön yüz düz kesilir; plaket sığ yuvaya yapışır
    const hP = hK - 6.4, zP = 4.2, r = R - 3.2, x = wP / 2 + 1;
    const yF = cy - (S.kaide === "yuvarlak" ? Math.sqrt(r * r - x * x) : S.kaide === "sekizgen" ? Math.min(r, (r - x * Math.SQRT1_2) * Math.SQRT2) : r / (1 + (x / r) ** 9) ** (1 / 9)), D = 1;
    kaide = kaide.subtract(kutu(G, -x, x, yF - 30, yF, zP - 0.1, hK + 1)).subtract(kutu(G, -wP / 2 - pay, wP / 2 + pay, yF - 1, yF + D, zP - 0.1, zP + hP + pay));
    const a = wP / 2, b = hP / 2, c = 1.6;
    const plaket = prizma(G, [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]], 2.6);
    const harf = birlestir(G, yazi.l.map((s) => harfKati(G, s.dong, 0.8, 2.6).translate([0, s.y, 0])));
    const yer = (m) => m.rotate([90, 0, 0]).translate([0, yF + D, zP + b]);
    l.push({ ad: "plaket", grup: "plaket", m: yer(plaket), b: plaket, ac: [0, -34, -34] }, { ad: "yazi", grup: "yazi", m: yer(harf), b: harf, ac: [0, -46, -34] });
  }
  l.push({ ad: "kaide", grup: "kaide", m: kaide, b: kaide, ac: [0, 0, -34] });
  l.push({ ad: "figur", grup: "figur", m: fig.translate([0, 0, zF]), b: fig, ac: [0, 0, 0] });
  const yk = yuk.translate([0, eks, zF + taban]);
  l.push({ ad: "yuk", grup: "yuk", m: yk, b: yuk, ac: [0, 0, 26 * k] });
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const p of l) { const b = p.m.boundingBox(); mn = mn.map((v, i) => Math.min(v, b.min[i])); mx = mx.map((v, i) => Math.max(v, b.max[i])); }
  return { parca: l, olcu: { en: mx[0] - mn[0], derin: mx[1] - mn[1], boy: mx[2], cap: S.yuk === "telefon" ? 0 : S.cap, kaide: 2 * R, figur: fb.max[2], aci: Math.min(aci, 45) } };
}
export { copSil, tablaDiz } from "../../_adjy/kati-ortak.js";
