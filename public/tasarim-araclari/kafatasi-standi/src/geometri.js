/* ==========================================================================
   KURU KAFA OYUNCU STANDI — katılar (DOM'suz)

   Kafa hazır ağdan ölçeklenir (kaynak/*.bin). Kaide kafanın taban izinden
   kurulur; önündeki dikey kırlangıç raya oyun kolu yuvası yukarıdan geçer.
   Dünya: Z yukarı, ön −Y, kaide tabanı z = 0.
   ========================================================================== */
import { plaketKati } from "../../_adjy/plaket-kati.js";

export const PIM = { yer: [[17, 24], [-17, 24], [0, -58]], r: 4.5, h: 8 }; // kafanın nominal ölçüsünde
export const HK = 44; // kaide yüksekliği
export const BOY = { 0: 169.8, 1: 184.8 }; // kafanın nominal boyu: çene kapalı / açık
export const KOL = { w: 48, egim: 15 };
const RAY = { a: 11, b: 15, d: 5, h: 30 };

const daire = (r, n = 96) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI)]);

/** Kaidenin plan çokgeni; iz: kafa tabanının dışbükey izi, w: ön düzlüğün eni */
function plan(CS, tur, iz, pay, w) {
  const b = iz.bounds(), y0 = b.min[1] - 9;
  const on = CS.ofPolygons([[[-w / 2, y0], [w / 2, y0], [w / 2, y0 + 6], [-w / 2, y0 + 6]]]);
  let p;
  if (tur === "kose") {
    const x = Math.max(b.max[0] + 9, w / 2 + 6), y1 = b.max[1] + 9, k = 24, kx = Math.max(6, x - w / 2);
    p = CS.ofPolygons([[[-x + kx, y0], [x - kx, y0], [x, y0 + k], [x, y1 - k], [x - k, y1], [-x + k, y1], [-x, y1 - k], [-x, y0 + k]]]);
  } else p = CS.hull([iz.offset(9, "Round", 2, 96), on]);
  return { p: pay ? p.offset(pay, tur === "kose" ? "Miter" : "Round", 2, 96) : p, y0 };
}

/**
 * @param w  manifold wasm; kafaTaban: kafanın taban kesiti (nominal, CrossSection)
 * @param S  { s: kafa ölçeği, kose: "oval" | "kose", kol: bool, yazi: { w, h } | null, H: kafa boyu }
 * Döner { kaide, kol, plaket } manifold'ları (montaj duruşunda) ve ölçüler
 */
export function standKur(w, kafaTaban, S) {
  const M = w.Manifold, CS = w.CrossSection, { s } = S;
  const iz = CS.hull([kafaTaban.scale([s, s])]);
  const duz = Math.max(S.kol ? KOL.w + 6 : 0, S.yazi && !S.kol ? S.yazi.w + 8 : 0, 44);
  const { y0 } = plan(CS, S.tur, iz, 0, duz);
  // Alt kenar 2 mm açılır, üstte 2 mm pah
  const n = [];
  for (const [pay, z] of [[-0.6, 0], [0, 0.6], [0, HK - 2.2], [-0.7, HK - 0.7], [-2.2, HK]]) for (const [x, y] of plan(CS, S.tur, iz, pay, duz).p.toPolygons()[0]) n.push([x, y, z]);
  let kaide = M.hull(n);
  kaide = kaide.add(M.union(PIM.yer.map(([x, y]) => M.cylinder(PIM.h * s - 0.8, PIM.r * s, PIM.r * s, 40).add(M.cylinder(0.8, PIM.r * s, PIM.r * s - 0.8, 40).translate([0, 0, PIM.h * s - 0.8])).translate([x * s, y * s, HK]))));
  let kol = null, plaket = null, kolYer = null;
  if (S.kol) {
    const ray = CS.ofPolygons([[[-RAY.a, 1], [-RAY.a, 0], [-RAY.b, -RAY.d], [RAY.b, -RAY.d], [RAY.a, 0], [RAY.a, 1]]], "NonZero").extrude(RAY.h);
    kaide = kaide.add(ray.translate([0, y0, 0]));
    const r = kolBandi(M, CS, S.yazi);
    kol = r.m.translate([0, y0 - 0.3, 0]);
    kolYer = { y: y0 - 0.3 - r.dip[0], z: r.dip[1], egim: KOL.egim };
    if (S.yazi) plaket = plaketKati(M, S.yazi.w, S.yazi.h).translate([0, y0 - 0.3 - r.on, 0]);
  } else if (S.yazi) {
    kaide = kaide.subtract(plaketKati(M, S.yazi.w, S.yazi.h, 0.2).translate([0, y0, 0]));
    plaket = plaketKati(M, S.yazi.w, S.yazi.h).translate([0, y0, 0]);
  }
  return { kaide, kol, plaket, y0, yaziY: S.kol ? y0 - 0.3 - KOL_ON : y0, kolYer, tepe: HK + S.H * s };
}
export const KOL_ON = 88;
/** Oyun kolu yuvası: yan görünüşü tek şeritten bir köprü; u öne, 0 kaide yüzü */
function kolBandi(M, CS, yazi) {
  const eg = Math.tan((KOL.egim * Math.PI) / 180), u1 = 76, z1 = 40, zb = z1 + (u1 - 6) * eg;
  const dis = CS.ofPolygons([[[0, 0], [KOL_ON, 0], [KOL_ON, z1 + 9], [KOL_ON - 6, z1 + 12], [u1 - 0.5, z1], [4, zb + 0.6], [0, zb - 2]]])
    .offset(-3, "Round", 2, 64).offset(3, "Round", 2, 64).offset(3, "Round", 2, 64).offset(-3, "Round", 2, 64);
  const et = 2.6, on = yazi ? 5.6 : et;
  let ic = dis.offset(-et, "Round", 2, 48).intersect(CS.ofPolygons([[[8.6, -5], [KOL_ON - on, -5], [KOL_ON - on, 90], [8.6, 90]]])).offset(-3.5, "Round", 2, 48).offset(3.5, "Round", 2, 48);
  let m = dis.subtract(ic).extrude(KOL.w).translate([0, 0, -KOL.w / 2]); // (u, z, x)
  m = m.transform([0, -1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1]); // u → −y, 2. eksen → z, 3. → x
  const c = 0.25, ray = CS.ofPolygons([[[-RAY.a - c * 1.5, 0.6], [-RAY.a - c * 1.5, 0], [-RAY.b - 0.9, -RAY.d - c - 0.3], [RAY.b + 0.9, -RAY.d - c - 0.3], [RAY.a + c * 1.5, 0], [RAY.a + c * 1.5, 0.6]]], "NonZero").extrude(RAY.h + 1.4).translate([0, 0.3, -1]);
  m = m.subtract(ray);
  if (yazi) m = m.subtract(plaketKati(M, yazi.w, yazi.h, 0.2).translate([0, -KOL_ON, 0]));
  return { m, on: KOL_ON, dip: [u1, z1] };
}
