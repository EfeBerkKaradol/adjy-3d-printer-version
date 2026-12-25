// Etiketli ağ → renk parçaları (katı). Alan: örneklerden uzaklık ızgarası
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import Module from "../../public/tasarim-araclari/_adjy/vendor/manifold-3.5.5/manifold.js";
const w = await Module(); w.setup(); const { Manifold: M, Mesh } = w; const ad = process.argv[2];
const b = readFileSync(`${ad}-etiket.bin`), A = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), [n, nt] = new Uint32Array(A, 0, 2), P = new Float32Array(A, 8, n * 3), T = new Uint32Array(A, 8 + n * 12, nt), E = new Int8Array(A, 8 + n * 12 + nt * 4, n), ET = JSON.parse(readFileSync(`${ad}-etiket.json`));
const mesh = new Mesh({ numProp: 3, vertProperties: Float32Array.from(P), triVerts: Uint32Array.from(T) }); mesh.merge(); const TUM = new M(mesh);
const zAyak = +process.argv[3], bb = TUM.boundingBox(), zUst = ad === "diva" ? 101 : 95, q = 0.35, mn = [bb.min[0] - 2, bb.min[1] - 2, zAyak - 2], [X, Y, Z] = [bb.max[0] + 2, bb.max[1] + 2, zUst].map((v, k) => Math.ceil((v - mn[k]) / q)), XY = X * Y, NN = XY * Z;
/** seç(i) örneklerine uzaklık */
const NR = new Float32Array(n * 3); for (let i = 0; i < nt; i += 3) { const [a, c, d] = [T[i] * 3, T[i + 1] * 3, T[i + 2] * 3], u = [0, 1, 2].map((k) => P[c + k] - P[a + k]), v = [0, 1, 2].map((k) => P[d + k] - P[a + k]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const s of [a, c, d]) for (let k = 0; k < 3; k++) NR[s + k] += x[k]; }
function uzak(sec, isaret) {
  const e = new Int32Array(NN).fill(-1), D = new Float32Array(NN).fill(1e6);
  const dene = (g, x, y, z, i) => { if (i < 0) return; const d = (mn[0] + x * q - P[i * 3]) ** 2 + (mn[1] + y * q - P[i * 3 + 1]) ** 2 + (mn[2] + z * q - P[i * 3 + 2]) ** 2; if (d < D[g]) { D[g] = d; e[g] = i; } };
  for (let i = 0; i < n; i++) { if (!sec(i)) continue; const c = [0, 1, 2].map((k) => Math.round((P[i * 3 + k] - mn[k]) / q)); for (let a = -1; a < 2; a++) for (let d = -1; d < 2; d++) for (let f = -1; f < 2; f++) { const x = c[0] + a, y = c[1] + d, z = c[2] + f; if (x >= 0 && y >= 0 && z >= 0 && x < X && y < Y && z < Z) dene(x + y * X + z * XY, x, y, z, i); } }
  for (let r = 0; r < 2; r++) for (const s of [1, -1]) {
    for (let z = s > 0 ? 0 : Z - 1; z >= 0 && z < Z; z += s) for (let y = s > 0 ? 0 : Y - 1; y >= 0 && y < Y; y += s) {
      const g0 = y * X + z * XY;
      for (let x = 0; x < X; x++) { const g = g0 + x; if (z - s >= 0 && z - s < Z) dene(g, x, y, z, e[g - s * XY]); if (y - s >= 0 && y - s < Y) dene(g, x, y, z, e[g - s * X]); }
      for (let x = 1; x < X; x++) dene(g0 + x, x, y, z, e[g0 + x - 1]);
      for (let x = X - 2; x >= 0; x--) dene(g0 + x, x, y, z, e[g0 + x + 1]);
    }
  }
  for (let g = 0; g < NN; g++) { D[g] = Math.sqrt(D[g]); if (isaret) { const i = e[g] * 3, x = g % X, y = ((g / X) | 0) % Y, z = (g / XY) | 0; if ((mn[0] + x * q - P[i]) * NR[i] + (mn[1] + y * q - P[i + 1]) * NR[i + 1] + (mn[2] + z * q - P[i + 2]) * NR[i + 2] < 0) D[g] = -D[g]; } } return D;
}
const yumusat = (f, r = 2) => { let a = f; for (let t = 0; t < r; t++) for (const s of [1, X, XY]) { const c = Float32Array.from(a); for (let g = s; g < NN - s; g++) c[g] = (a[g - s] + 2 * a[g] + a[g + s]) / 4; a = c; } return a; };
const fark = (a, d) => yumusat(a.map((v, g) => Math.max(-3, Math.min(3, d[g] - v))));
function kati(f, adim = 0.45) { // f > 0
  const S = (p) => { const u = (p[0] - mn[0]) / q, v = (p[1] - mn[1]) / q, k = (p[2] - mn[2]) / q; if (u < 0 || v < 0 || k < 0 || u >= X - 1 || v >= Y - 1 || k >= Z - 1) return -1; const x = u | 0, y = v | 0, z = k | 0, a = u - x, d = v - y, c = k - z, g = x + y * X + z * XY; const L = (h) => (f[h] * (1 - a) + f[h + 1] * a) * (1 - d) + (f[h + X] * (1 - a) + f[h + X + 1] * a) * d; return L(g) * (1 - c) + L(g + XY) * c; };
  return M.levelSet(S, { min: mn, max: [mn[0] + (X - 1) * q, mn[1] + (Y - 1) * q, mn[2] + (Z - 1) * q] }, adim, 0);
}
const ince = (own, diger, T, pay = 0) => { const F = fark(own, diger); return F.map((v, g) => Math.min(v + pay, T + pay - own[g])); };
const DELIK = 1.12, yone = (m, p, d) => { const L = Math.hypot(...d); return m.rotate([0, (Math.acos(d[2] / L) * 180) / Math.PI, (Math.atan2(d[1], d[0]) * 180) / Math.PI]).translate(p); };
const temiz = (m, en = 16) => { const l = m.decompose(); const k = l.filter((x) => x.volume() > en); return k.length ? M.union(k) : l[0]; };
// Takılabilirlik: parça d yönünde çekilirken engele takılan yer parçadan alınır
const takilir = (m, engel, d, son = 14, h = 0.4, sade = 0.03, enAz = 6) => { const L = Math.hypot(...d), v0 = m.volume(), e = engel.simplify(sade); for (let s = h; s <= son; s += h) { const t = e.translate(d.map((x) => (-x / L) * s)), y = m.subtract(t); t.delete(); m.delete(); m = y; } e.delete(); m = temiz(m.simplify(0.01), enAz); console.log("  takilir", d.join(), "alinan", (v0 - m.volume()).toFixed(1)); return m; };
const kes = (m, n, k, p = 0.06) => [m.trimByPlane(n, k + p), m.trimByPlane(n.map((v) => -v), p - k)];
const k = (e) => ET.indexOf(e), PAY = 0.12, R = {};
const F = TUM.trimByPlane([0, 0, 1], zAyak);
const kut = (a, b2, c, d, e, f) => M.cube([b2 - a, d - c, f - e]).translate([a, c, e]);
/** Duktur'un kıyafetleri: gövde + kanat yüzeyinden dışa kaydırılmış kabuklar */
function giysi(R) {
  const sd = uzak((i) => !(E[i] === 1 && P[i * 3 + 2] > 64), true), bl = yumusat(sd.map((v) => Math.max(-4, Math.min(4, v))), 14), ic = kati(sd.map((v) => 0.1 - v));
  // Yazı yatakları: sırtta ve göğüste düz alan
  const YS = { p: [0, 17, 50.5], egim: 6.2, w: 16.5, h: 15 }, YO = { p: [0.1, -12.9, 53], egim: 0, w: 13.5, h: 4.6 };
  const yastik = (y, yon, d) => M.union([-1, 1].flatMap((a) => [-1, 1].map((b) => M.cylinder(d, 1.4 + d * 0.8, 1.4, 24).translate([a * (y.w / 2 - 1), b * (y.h / 2 - 1), -d])))).hull().rotate([90, 0, yon > 0 ? 180 : 0]).rotate([yon * y.egim, 0, 0]).translate(y.p);
  const dis = kati(bl.map((v, g) => Math.max(1.35 - v, 0.9 - sd[g]))), L0 = dis.subtract(ic), arkaY = yastik(YS, 1, 6).subtract(ic), onY = yastik(YO, -1, 5).subtract(ic);
  const kolsuz = (z) => M.union([kut(15.2, 60, -40, 2.5, 0, z), kut(-60, -15.2, -40, 2.5, 0, z)]);
  const onB = kut(-60, 60, -40, 2.44, 0, 90).subtract(kut(13, 60, -4.56, 40, 49, 90)).subtract(kut(-60, -13, -4.56, 40, 49, 90)), arkaB = kut(-60, 60, 2.56, 60, 0, 90).add(kut(13.06, 60, -4.44, 40, 49.06, 90)).add(kut(-60, -13.06, -4.44, 40, 49.06, 90));
  const eng = R.govde.add(R.kanat), L = L0.add(arkaY);
  const forma = L.add(onY).subtract(kolsuz(51.5)).intersect(kut(-60, 60, -40, 60, 40.5, 63.6));
  R.formaOn = takilir(temiz(forma.intersect(onB), 6), eng, [0, -1, 0], 14, 0.8, 0.06); R.formaArka = takilir(temiz(forma.intersect(arkaB), 30), eng, [0, 1, 0], 18, 0.8, 0.06, 30);
  // Önlük: önü V açık, yakası kalın, arkası uzun
  const v = (o) => M.extrude([[[-1.2 - o, 30], [1.2 + o, 30], [1.6 + o, 46], [7.4 + o, 64.5], [-7.4 - o, 64.5], [-1.6 - o, 46]]], 40).rotate([90, 0, 0]).translate([0, 0, 0]);
  const yaka = kati(bl.map((u, g) => Math.max(2.1 - u, 1.6 - sd[g]))).subtract(ic).intersect(v(2.6)).intersect(kut(-60, 60, -40, -2, 45, 63.6));
  const onluk = L.add(yaka).subtract(v(0)).subtract(kolsuz(51.5));
  const oo = onluk.intersect(onB).intersect(kut(-60, 60, -40, 60, 37.5, 63.6));
  R.onlukSag = takilir(temiz(oo.intersect(kut(-60, 0, -60, 60, 0, 99)), 6), eng, [0, -1, 0], 14, 0.8, 0.06); R.onlukSol = takilir(temiz(oo.intersect(kut(0, 60, -60, 60, 0, 99)), 6), eng, [0, -1, 0], 14, 0.8, 0.06);
  R.onlukArka = takilir(temiz(onluk.intersect(arkaB).intersect(kut(-60, 60, -40, 60, 24, 63.6)), 30), eng, [0, 1, 0], 18, 0.8, 0.06, 30);
  // Stetoskop: önlüğün üstünden geçen boru + diyafram
  console.time('steto'); const giyik = eng.add(R.onlukSag).add(R.onlukSol).trimByPlane([0, -1, 0], 0).simplify(0.06), yz = (x, z) => { const s = giyik.intersect(M.cylinder(30, 0.25, 0.25, 8).rotate([90, 0, 0]).translate([x, 0, z])); return s.boundingBox().min[1]; };
  const boru = (l, r) => { const k = []; for (let i = 1; i < l.length; i++) for (let j = 0; j < 4; j++) { const t0 = j / 4; k.push([0, 1].map((a) => l[i - 1][a] + (l[i][a] - l[i - 1][a]) * t0)); } k.push(l[l.length - 1]); let y = k.map(([x, z]) => yz(x, z)); for (let t0 = 0; t0 < 3; t0++) y = y.map((u, i) => Math.min(u, ((y[i - 1] ?? u) + u + (y[i + 1] ?? u)) / 3)); const s = k.map(([x, z], i) => M.sphere(r, 20).translate([x, y[i] - 0.45, z])); return M.union(s.slice(1).map((m, i) => M.hull([s[i], m]))); };
  const dy = yz(4.6, 41.5) - 0.2, st = boru([[-9.2, 62.5], [-8, 57.5], [-5.5, 53], [-2.5, 50], [0, 49], [2.5, 50], [5.5, 53], [8, 57.5], [9.2, 62.5]], 1.05).add(boru([[0, 49], [0.4, 46], [2, 43.4], [4.6, 41.5]], 1.05)).add(M.cylinder(2.6, 3.1, 2.8, 40).add(M.cylinder(3.2, 2, 2, 32)).rotate([90, 0, 0]).translate([4.6, dy + 0.9, 41.5]));
  R.stetoskop = takilir(temiz(st.subtract(giyik), 4), giyik, [0, -1, 0], 10, 0.8, 0.06); console.timeEnd('steto');
  // Alın aynası: başı saran bant + ortası delik ayna
  const sT = uzak(() => true, true), bT = yumusat(sT.map((u) => Math.max(-4, Math.min(4, u))), 6), bant = kati(bT.map((u, g) => Math.min(Math.max(1.3 - u, 0.9 - sT[g]), sT[g] - 0.08))).intersect(kut(-60, 60, -40, 1.5, -1.2, 1.2).rotate([-14, 0, 0]).translate([0, -8, 87.6]));
  const by = R.govde.add(R.kapuson).intersect(M.cylinder(30, 0.4, 0.4, 8).rotate([90, 0, 0]).translate([0.3, 0, 88.6])).boundingBox().min[1], ayna = M.cylinder(1.6, 4.1, 4.3, 48).subtract(M.sphere(9, 64).translate([0, 0, 9.8])).subtract(M.cylinder(4, 0.8, 0.8, 24).translate([0, 0, -1])).add(M.cylinder(2.5, 2.2, 2.2, 32).translate([0, 0, -2.3]).subtract(M.cylinder(6, 0.8, 0.8, 24).translate([0, 0, -4]))).rotate([78, 0, 0]).translate([0.3, by - 1.5, 88.8]);
  const kafa = R.govde.add(R.kapuson); R.ayna = takilir(temiz(bant.add(ayna).subtract(kafa), 4), kafa.simplify(0.05), [0, -1, 0.2], 14, 0.8, 0.06);
  writeFileSync("parca/duktur-yatak.json", JSON.stringify({ sirt: YS, on: YO }));
}
const oku = (a) => { const b = readFileSync(`parca/${a}.bin`), A = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), [n, t] = new Uint32Array(A, 0, 2), m = new Mesh({ numProp: 3, vertProperties: new Float32Array(A, 8, n * 3), triVerts: new Uint32Array(A, 8 + n * 12, t) }); m.merge(); return new M(m); };
if (process.env.KIYAFET) { const Q = { govde: oku("duktur-govde"), kanat: oku("duktur-kanat"), kapuson: oku("duktur-kapuson") }, eski = Object.keys(Q); giysi(Q); for (const [a, m] of Object.entries(Q)) if (!eski.includes(a)) R[a] = m; }
else if (ad === "duktur") {
  const dK = uzak((i) => E[i] === 1), dG = uzak((i) => E[i] !== 1);
  R.kabuk = temiz(F.intersect(kati(ince(dK, dG, 2.4))));
  let govde = F.subtract(kati(ince(dK, dG, 2.4, PAY)));
  const dE = uzak((i) => E[i] === 2), dH = uzak((i) => E[i] !== 2), gz = F.intersect(kati(ince(dE, dH, 2.4), 0.35)).decompose().filter((m) => m.volume() > 20);
  govde = govde.subtract(kati(ince(dE, dH, 2.4, 0.08), 0.35));
  // Gözbebeği: göz yüzeyine gömülü, 0,3 mm kabarık disk
  const BEB = [], GOZ = [];
  for (const s of [-1, 1]) {
    const p = []; for (let i = 0; i < n; i++) if (E[i] === 2 && Math.sign(P[i * 3]) === s) p.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]);
    let c = p.reduce((t, x) => t.map((v, j) => v + x[j] / p.length), [0, 0, 0]); c[1] += 3; let r = 4;
    for (let t = 0; t < 300; t++) { r = p.reduce((a, x) => a + Math.hypot(x[0] - c[0], x[1] - c[1], x[2] - c[2]), 0) / p.length; const g = [0, 0, 0]; for (const x of p) { const L = Math.hypot(x[0] - c[0], x[1] - c[1], x[2] - c[2]); for (let j = 0; j < 3; j++) g[j] += ((x[j] - c[j]) * (1 - r / L)) / p.length; } c = c.map((v, j) => v + g[j] * 2); }
    const [px, pz] = s < 0 ? [-6, 81] : [5, 79.7], u = [px - c[0], 0, pz - c[2]], y = -Math.sqrt(r * r - u[0] ** 2 - u[2] ** 2), d = [u[0] / r, y / r, u[2] / r];
    const sil = (R0, a, b) => M.cylinder(b - a, R0, R0, 40).translate([0, 0, a]).rotate([0, (Math.atan2(Math.hypot(d[0], d[1]), d[2]) * 180) / Math.PI, (Math.atan2(d[1], d[0]) * 180) / Math.PI]).translate(c);
    const g = gz.find((m) => { const q = m.boundingBox(); return Math.sign((q.min[0] + q.max[0]) / 2) === s; });
    GOZ.push(g.add(M.sphere(r, 64).translate(c).intersect(sil(2.3, r - 1.8, r + 1))).subtract(sil(1.75, r - 1.0, r + 2))); BEB.push(M.sphere(r + 0.35, 64).translate(c).intersect(sil(1.67, r - 0.95, r + 2)));
  }
  R.goz = M.union(GOZ); R.bebek = M.union(BEB);
  // Anten yuvaları: Diva'daki halkanın eşi
  const KOK = [-1, 1].map((s) => { const x = s * 4.6 + 0.3, y = -3.2, k = R.kabuk.intersect(M.cube([0.6, 0.6, 40]).translate([x - 0.3, y - 0.3, 70])).boundingBox().max[2]; return { p: [x, y, k - 0.5], d: [s * 0.36, -0.14, 0.92] }; });
  for (const { p, d } of KOK) R.kabuk = R.kabuk.add(yone(M.cylinder(3.0, 2.75, 2.3, 40).add(M.sphere(2.75, 40).trimByPlane([0, 0, -1], 0)), p, d));
  for (const { p, d } of KOK) { R.kabuk = R.kabuk.subtract(yone(M.cylinder(6.5, DELIK, DELIK, 28).translate([0, 0, -3]), p, d)); govde = govde.subtract(yone(M.cylinder(6.5, DELIK, DELIK, 28).translate([0, 0, -3]), p, d)); }
  R.anten = KOK.map(({ p, d }) => ({ p: p.map((v, j) => v + d[j] * 3), d }));
  R.govde = temiz(govde);
  const [ust, alt] = kes(R.kabuk, [0, 0, 1], 64); delete R.kabuk; R.kapuson = takilir(temiz(ust), R.govde, [0, 2, 1]); R.kanat = takilir(temiz(alt), R.govde, [0, 1, -1]);
  giysi(R);
} else {
  const ust = (i) => P[i * 3 + 2] > 77, d = { hood: uzak((i) => E[i] === 1 && ust(i)), wing: uzak((i) => E[i] === 1 && !ust(i)), boa: uzak((i) => E[i] === 2), yuz: uzak((i) => E[i] === 3), dudak: uzak((i) => E[i] === 4), anten: uzak((i) => E[i] === 5), govde: uzak((i) => E[i] === 0) };
  const enAz = (...l) => d[l[0]].map((_, g) => Math.min(...l.map((x) => d[x][g])));
  const basD = enAz("yuz", "hood", "dudak", "anten"), altD = enAz("govde", "boa", "wing"), fB = fark(basD, altD);
  const dolu = F.trimByPlane([0, 0, -1], -zUst);
  // Anten kökleri: iki kotta etiketli köşelerin ortası
  const orta = (s, z0) => { const l = [0, 0, 0]; let c = 0; for (let i = 0; i < n; i++) if (E[i] === 5 && Math.abs(P[i * 3 + 2] - z0) < 0.6 && Math.sign(P[i * 3] - 3.4) === s) { for (let j = 0; j < 3; j++) l[j] += P[i * 3 + j]; c++; } return l.map((v) => v / c); };
  const KOK = [-1, 1].map((s) => { const a = orta(s, 98.4), e = orta(s, 101.4), v = e.map((x, j) => x - a[j]), L = Math.hypot(...v), dd = v.map((x) => x / L); return { p: a, d: dd }; });
  const antenB = M.union(KOK.map(({ p, d }) => yone(M.cylinder(12, 2.6, 4, 40).translate([0, 0, -0.6]), p, d))), delik = M.union(KOK.map(({ p, d }) => yone(M.cylinder(8, DELIK, DELIK, 28).translate([0, 0, -5]), p, d)));
  R.anten = KOK.map(({ p, d }) => ({ p: p.map((v, j) => v - d[j] * 0.6), d }));
  const bas0 = temiz(dolu.subtract(antenB).subtract(delik).intersect(kati(fB))), alt = dolu.subtract(kati(fB.map((v) => v + PAY)));
  R.kapuson = temiz(bas0.intersect(kati(ince(d.hood, enAz("yuz", "dudak", "anten"), 2.2))));
  R.dudak = temiz(bas0.intersect(kati(ince(d.dudak, enAz("yuz", "hood"), 1.8))), 0.5);
  R.bas = temiz(bas0.subtract(kati(ince(d.hood, enAz("yuz", "dudak", "anten"), 2.2, PAY))).subtract(kati(ince(d.dudak, enAz("yuz", "hood"), 1.8, 0.08))));
  R.kanat = temiz(alt.intersect(kati(ince(d.wing, enAz("govde", "boa"), 2.2))));
  const wK = kati(ince(d.wing, enAz("govde", "boa"), 2.2, PAY));
  R.boa = temiz(alt.intersect(kati(ince(d.boa, enAz("govde", "wing"), 1.6))));
  R.govde = temiz(alt.subtract(wK).subtract(kati(ince(d.boa, enAz("govde", "wing"), 1.6, PAY))));
  const boa = R.boa; delete R.boa; const [arka, on] = kes(boa, [0, 1, 0], 2), gk = R.govde.add(R.kanat);
  R.kapuson = takilir(R.kapuson, R.bas, [0.6, 1, 2]);
  { const N = 8, p = []; for (let i = 0; i < N * 2; i++) { const a = (i / (N * 2)) * Math.PI * 2; p.push([a, i % 2 ? 2.6 : 5.6]); } const dis = M.cylinder(9, 4.6, 5.8, 96), kes3 = M.union(p.filter((_, i) => i % 2).map(([a]) => M.extrude([[[-1.75, 6.6], [0, 3], [1.75, 6.6]]], 12).rotate([90, 0, 90]).rotate([0, 0, (a * 180) / Math.PI])));
    const top = M.union(p.filter((_, i) => !(i % 2)).map(([a]) => M.sphere(0.95, 20).translate([5.05 * Math.cos(a), 5.05 * Math.sin(a), 6.6]))); const tac = dis.trimByPlane([0, 0, -1], -6.6).subtract(M.cylinder(12, 3.4, 4.6, 96).translate([0, 0, -0.5])).subtract(kes3).add(top);
    const kz = R.kapuson.intersect(M.cylinder(60, 0.4, 0.4).translate([2.9, 3.4, 60])).boundingBox().max[2]; R.tac = temiz(tac.rotate([-20, 0, 0]).translate([2.9, 3.4, kz - 2]).subtract(R.kapuson.add(R.bas)), 4); } R.kanat = takilir(R.kanat, R.govde, [0, 1, 0]); R.boaOn = takilir(temiz(on, 6), gk, [0, -2, 1]); R.boaArka = takilir(temiz(arka, 6), gk, [0, 1, 0]);
}
mkdirSync("parca", { recursive: true }); const RN = { formaOn: [240, 200, 20], formaArka: [240, 200, 20], onlukSag: [235, 238, 240], onlukSol: [235, 238, 240], onlukArka: [235, 238, 240], stetoskop: [40, 60, 90], ayna: [170, 175, 180], tac: [220, 170, 50], goz: [240, 240, 235], bebek: [15, 15, 15], govde: [139, 90, 60], kabuk: [60, 35, 25], boaOn: [235, 80, 150], boaArka: [235, 80, 150], bas: [225, 170, 130], dudak: [200, 30, 40], kapuson: [60, 35, 25], kanat: [60, 35, 25] };
for (const [a, m0] of Object.entries(R)) { if (a === "anten") { console.log(JSON.stringify(m0)); writeFileSync(`parca/${ad}-anten.json`, JSON.stringify(m0)); continue; }
  const m = m0.simplify(0.012), g = m.getMesh(), nv = g.vertProperties.length / g.numProp, bx = m.boundingBox(); console.log(ad, a, String(m.status()), "ucgen", m.numTri(), "kabuk", m.decompose().map((x) => x.volume().toFixed(1)).join("/"), "V", m.volume().toFixed(0), bx.min.map((x) => x.toFixed(1)).join(), bx.max.map((x) => x.toFixed(1)).join());
  const V3 = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) for (let j = 0; j < 3; j++) V3[i * 3 + j] = g.vertProperties[i * g.numProp + j];
  writeFileSync(`parca/${ad}-${a}.bin`, Buffer.concat([Buffer.from(Uint32Array.of(nv, g.triVerts.length).buffer), Buffer.from(V3.buffer), Buffer.from(Uint32Array.from(g.triVerts).buffer)]));
  const bas = `ply\nformat binary_little_endian 1.0\nelement vertex ${nv}\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nelement face ${g.triVerts.length / 3}\nproperty list uchar int vertex_indices\nend_header\n`, vb = Buffer.alloc(nv * 15), fb = Buffer.alloc((g.triVerts.length / 3) * 13);
  for (let i = 0; i < nv; i++) for (let j = 0; j < 3; j++) { vb.writeFloatLE(V3[i * 3 + j], i * 15 + j * 4); vb[i * 15 + 12 + j] = RN[a][j]; }
  for (let i = 0; i < g.triVerts.length / 3; i++) { fb[i * 13] = 3; for (let j = 0; j < 3; j++) fb.writeInt32LE(g.triVerts[i * 3 + j], i * 13 + 1 + j * 4); }
  writeFileSync(`parca/${ad}-${a}.ply`, Buffer.concat([Buffer.from(bas), vb, fb]));
}
