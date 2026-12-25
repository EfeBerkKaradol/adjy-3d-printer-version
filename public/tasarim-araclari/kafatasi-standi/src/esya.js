/* ==========================================================================
   Önizleme eşyaları: markasız oyun kolu ve kulaklık (basılmaz)
   ========================================================================== */
import { smin, smax, yumusak, superElip, elip, egri, ayna, koni } from "../../_adjy/yontu.js";

/** Oyun kolu, gerçek ölçü (≈ 158 × 102 × 58 mm). Ortası orijinde, tuşlar +Z, kullanıcı −Y; alt yüz z = −15 */
export function kolKur(Y) {
  const orta = superElip([0, 2, 0], [54, 30, 16.5], 3), kulp = ayna(egri([[43, 6, 0, 21], [56, -14, -2, 20.5], [62, -38, -7, 18], [63, -58, -13, 14.5]]));
  const tetik = ayna(superElip([45, 32, -1], [17, 10, 9], 2.6, [14, 0, -12]));
  const govde = (x, y, z) => {
    let d = smin(orta(x, y, z), kulp(x, y, z), 13); // zincir 14 mm ötede yaklaşık döner
    d = smax(d, -(z + 15 + 18 * yumusak(28, 46, Math.abs(x))), 4); // orta alt yüz düz, kulplar aşağı iner
    return smin(d, tetik(x, y, z), 2);
  };
  const cubuk = (x, y) => { const s = koni([x, y, 10], [x, y, 21], 5, 4.4), b = superElip([x, y, 24], [8.6, 8.6, 3.2], 3), c = elip([x, y, 30], [8, 8, 5.4]); return (a, e, z) => smax(smin(s(a, e, z), b(a, e, z), 1.5), -c(a, e, z), 0.8); };
  const p = [cubuk(-38, 7), cubuk(20, -14)];
  for (const [x, y] of [[0, 8.6], [8.6, 0], [0, -8.6], [-8.6, 0]]) p.push(superElip([39 + x, 7 + y, 16.6], [4.2, 4.2, 3.4], 3));
  const a = superElip([-20, -14, 16.4], [9.6, 3.2, 3], 4), b = superElip([-20, -14, 16.4], [3.2, 9.6, 3], 4);
  p.push((x, y, z) => Math.min(a(x, y, z), b(x, y, z)), superElip([-9, 14, 16.6], [3.4, 1.8, 1.6], 3), superElip([9, 14, 16.6], [3.4, 1.8, 1.6], 3), superElip([0, 7, 16.4], [4.6, 4.6, 1.8], 3));
  const tus = (x, y, z) => { let d = 1e3; for (const f of p) d = Math.min(d, f(x, y, z)); return d; };
  const kur = (f, k, h) => Y.yumusat(Y.otur(Y.yuzey(Y.izgara(f, k, h, 2.6)), f, h * 0.6), () => 9, 1, 6, 0);
  return { govde: kur(govde, [-88, -80, -34, 88, 52, 26], 1.6), tus: kur(tus, [-54, -32, 4, 58, 24, 32], 0.8) };
}

/** Kulaklık: bandı tepede (0, y0, zUst) yüksekliğine oturur; ic: yastıkların iç yüzü (x) */
export function kulaklikKur(M, { zUst, ic, y0, boy = 112 }) {
  const a = ic + 21, zc = zUst - boy, N = 56, parca = (w, t, r) => {
    const h = [];
    for (let i = 0; i <= N; i++) {
      const u = -1 + (2 * i) / N, f = (u * Math.PI) / 2, c = Math.cos(f);
      const x = (a + r) * Math.sin(f) * (1 - 0.0 * c), z = zc + 34 + (boy - 34 + r) * Math.abs(c) ** 0.82;
      h.push([x, z, f]);
    }
    const kes = ([x, z], [nx, nz]) => { const o = [], k = w / 2; for (const [e, y] of [[0, k - 1.5], [t * 0.5, k], [t, k - 2]]) for (const s of [-1, 1]) o.push([x + nx * e, y0 + s * y, z + nz * e]); return o; };
    const nor = (i) => { const p = h[Math.max(0, i - 1)], q = h[Math.min(N, i + 1)], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1; return [-dz / L, dx / L]; };
    const l = [];
    for (let i = 0; i < N; i++) l.push(M.hull([...kes(h[i], nor(i)), ...kes(h[i + 1], nor(i + 1))]));
    return { m: M.union(l), h };
  };
  const bant = parca(26, 3, 7), pad = parca(30, 7, 0);
  // Üst yastık yalnız tepede
  const yastikBant = pad.m.trimByPlane([0, 0, 1], zUst - 34);
  const disk = (x0, x1, ry, rz, pah) => { const n = []; for (const [x, k] of [[x0, pah], [x0 + pah * 0.13, pah * 0.5], [x0 + pah * 0.5, pah * 0.13], [x0 + pah, 0], [x1 - pah, 0], [x1 - pah * 0.5, pah * 0.13], [x1 - pah * 0.13, pah * 0.5], [x1, pah]]) for (let i = 0; i < 96; i++) { const f = (i / 96) * Math.PI * 2; n.push([x, (ry - k) * Math.cos(f), (rz - k) * Math.sin(f)]); } return M.hull(n); };
  const yas = [], kap = [];
  for (const s of [1, -1]) {
    const q = (m) => m.scale([s, 1, 1]).translate([0, y0, zc]);
    yas.push(q(disk(ic, ic + 17, 38, 45, 5).subtract(disk(ic - 5, ic + 9, 20, 27, 1))));
    kap.push(q(disk(ic + 17, ic + 38, 36, 43, 6)), q(M.hull([M.cylinder(3, 9, 9, 32).translate([0, 0, 0]), M.cylinder(3, 9, 9, 32).translate([0, 0, 20])]).rotate([0, 0, 0]).translate([ic + 21, 0, 30])));
  }
  return { bant: bant.m.add(M.union(kap)), yastik: yastikBant.add(M.union(yas)) };
}
