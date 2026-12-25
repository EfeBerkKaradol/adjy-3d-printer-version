/* Taşıyıcı heykelin figürlerini üretir: node scripts/tasiyici-figur.mjs [adım] [fasetli üçgen sayısı]
   figur.js'teki uzaklık alanı → public/tasarim-araclari/tasiyici-heykel/figur/<poz>-<kol>-<yüzey>.bin
   (alan tarayıcıda 7 sn sürdüğü için ağ hazır gelir). Biçim: uint32 nokta, uint32 üçgen,
   float32[6] kutu, uint16 xyz (kutuya göre), uint32 üçgen köşeleri. Birim: baş boyu = 10. */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const T = path.resolve(import.meta.dirname, "../public/tasarim-araclari"), al = (p) => import(pathToFileURL(path.join(T, p)).href);
const { geoHazir, G } = await al("_adjy/geo.js"), K = await al("_adjy/kati-ortak.js"), { figur } = await al("tasiyici-heykel/src/figur.js"), { YUK_ALT, YUK_Z } = await al("tasiyici-heykel/src/yuk-alt.js");
await geoHazir();

/** Kenar daraltmayla sadeleştirme (dördül hata): az üçgenli, düz yüzlü taş işi görünüm */
function yontu(m, hedef) {
  const M = m.getMesh(), np = M.numProp, n = M.vertProperties.length / np, ana = Uint32Array.from({ length: n }, (_, i) => i);
  if (M.mergeFromVert) for (let i = 0; i < M.mergeFromVert.length; i++) ana[M.mergeFromVert[i]] = M.mergeToVert[i];
  const P = Array.from({ length: n }, (_, i) => [0, 1, 2].map((k) => M.vertProperties[i * np + k])), F = [], VF = Array.from({ length: n }, () => new Set()), Q = Array.from({ length: n }, () => new Float64Array(10)), sur = new Uint32Array(n);
  const nor = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
  for (let i = 0; i < M.triVerts.length; i += 3) {
    const f = [0, 1, 2].map((k) => ana[M.triVerts[i + k]]), v = nor(...f.map((k) => P[k])), L = Math.hypot(...v) || 1e-12, [a, b, c] = v.map((q) => q / L), d = -(a * P[f[0]][0] + b * P[f[0]][1] + c * P[f[0]][2]);
    const q = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d];
    for (const k of f) { VF[k].add(F.length); for (let j = 0; j < 10; j++) Q[k][j] += (q[j] * L) / 2; }
    F.push(f);
  }
  const hata = (q, [x, y, z]) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  const yigin = [];
  const it = (e) => { let i = yigin.push(e) - 1; while (i) { const u = (i - 1) >> 1; if (yigin[u][0] <= e[0]) break; yigin[i] = yigin[u]; i = u; } yigin[i] = e; };
  const cek = () => { const b = yigin[0], e = yigin.pop(); if (yigin.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= yigin.length) break; if (c + 1 < yigin.length && yigin[c + 1][0] < yigin[c][0]) c++; if (yigin[c][0] >= e[0]) break; yigin[i] = yigin[c]; i = c; } yigin[i] = e; } return b; };
  const kenar = (a, b) => {
    const q = Q[a].map((v, i) => v + Q[b][i]), [A, B, C, D, E, H, I, J, K] = q, det = A * (E * J - H * H) - B * (B * J - H * C) + C * (B * H - E * C), orta = [0, 1, 2].map((i) => (P[a][i] + P[b][i]) / 2);
    let p = [P[a], P[b], orta].sort((x, y) => hata(q, x) - hata(q, y))[0];
    if (Math.abs(det) > 1e-7) {
      const x = -(D * (E * J - H * H) - B * (I * J - H * K) + C * (I * H - E * K)) / det, y = -(A * (I * J - K * H) - D * (B * J - H * C) + C * (B * K - I * C)) / det, z = -(A * (E * K - H * I) - B * (B * K - I * C) + D * (B * H - E * C)) / det;
      if (Math.hypot(x - orta[0], y - orta[1], z - orta[2]) < 1.5 * Math.hypot(...[0, 1, 2].map((i) => P[a][i] - P[b][i]))) p = [x, y, z];
    }
    p[2] = P[a][2] < 1e-4 || P[b][2] < 1e-4 ? 0 : p[2]; // taban düz kalsın
    it([hata(q, p) + 1e-4 * Math.hypot(...[0, 1, 2].map((i) => P[a][i] - P[b][i])) ** 2, a, b, sur[a], sur[b], p]);
  };
  for (const f of F) for (let k = 0; k < 3; k++) if (f[k] < f[(k + 1) % 3]) kenar(f[k], f[(k + 1) % 3]);
  const komsu = (v) => { const s = new Set(); for (const f of VF[v]) for (const k of F[f]) if (k !== v) s.add(k); return s; };
  let say = F.length;
  while (say > hedef && yigin.length) {
    const [, a, b, sa, sb, p] = cek();
    if (sa !== sur[a] || sb !== sur[b]) continue;
    const na = komsu(a), nb = komsu(b);
    if ([...na].filter((k) => nb.has(k)).length !== 2) continue;
    let iyi = true;
    for (const [v, o] of [[a, b], [b, a]]) for (const fi of VF[v]) {
      const f = F[fi];
      if (f.includes(o)) continue;
      const e = nor(...f.map((k) => P[k])), y = nor(...f.map((k) => (k === v ? p : P[k]))), L = Math.hypot(...e) * Math.hypot(...y);
      if (e[0] * y[0] + e[1] * y[1] + e[2] * y[2] < 0.25 * L || L < 1e-14) { iyi = false; break; }
    }
    if (!iyi) continue;
    for (const fi of VF[b]) { const f = F[fi]; if (f.includes(a)) { for (const k of f) if (k !== b) VF[k].delete(fi); F[fi] = null; say--; } else { f[f.indexOf(b)] = a; VF[a].add(fi); } }
    VF[b].clear(); P[a] = p; for (let j = 0; j < 10; j++) Q[a][j] += Q[b][j];
    sur[a]++; sur[b]++;
    for (const k of komsu(a)) kenar(a, k);
  }
  return K.agdanKati(G, P.flat(), F.filter(Boolean).flat());
}
K.copKur(G);
const adim = +(process.argv[2] || 0.42), uclu = +(process.argv[3] || 1700), hedef = path.join(T, "tasiyici-heykel/figur");
fs.mkdirSync(hedef, { recursive: true });
for (const poz of ["ayakta", "diz"]) for (const kol of ["iki", "tek"]) {
  const F = figur(poz, kol), z0 = YUK_Z - F.D;
  const yuk = K.donel(G, [[0, -0.01], ...YUK_ALT.map(([r, z]) => [r + 0.13, z]), [0, YUK_ALT.at(-1)[1]]], 96).translate([0, 0.6, z0]);
  const ham = K.enBuyuk(K.sdfKati(G, F.f, F.sinir, adim).trimByPlane([0, 0, 1], 0.15).translate([0, 0, -0.15]));
  for (const [yuzey, q0] of [["yumusak", ham], ["fasetli", yontu(ham, uclu)]]) {
    if (q0.status() !== "NoError") throw new Error(`${poz}-${kol}-${yuzey}: ${q0.status()}`);
    // Yükün oturduğu düzlem, ellerin yüke değdiği yer ve ortadaki diş
    let q = q0.subtract(yuk).subtract(G.M.cylinder(20, 7.5, 7.5, 48).translate([0, 0.6, z0]));
    q = q.add(G.M.cylinder(1.7, 2.1, 2.1, 6).translate([0, 0.6, z0 - 0.5])).add(G.M.cylinder(0.5, 2.1, 1.7, 6).translate([0, 0.6, z0 + 1.19]));
    q = K.enBuyuk(q).simplify(yuzey === "yumusak" ? 0.03 : 0.002);
    const M = q.getMesh(), np = M.numProp, n = M.vertProperties.length / np, b = q.boundingBox();
    const say = new Uint32Array(n);
    for (let i = 0; i < n; i++) say[i] = i;
    if (M.mergeFromVert) for (let i = 0; i < M.mergeFromVert.length; i++) say[M.mergeFromVert[i]] = M.mergeToVert[i];
    const buf = Buffer.alloc(32 + n * 6 + (n & 1 ? 2 : 0) + M.triVerts.length * 4);
    buf.writeUInt32LE(n, 0); buf.writeUInt32LE(M.triVerts.length / 3, 4);
    [...b.min, ...b.max].forEach((v, i) => buf.writeFloatLE(v, 8 + i * 4));
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) buf.writeUInt16LE(Math.round(((M.vertProperties[i * np + k] - b.min[k]) / (b.max[k] - b.min[k])) * 65535), 32 + (i * 3 + k) * 2);
    const o = 32 + n * 6 + (n & 1 ? 2 : 0);
    M.triVerts.forEach((v, i) => buf.writeUInt32LE(say[v], o + i * 4));
    fs.writeFileSync(path.join(hedef, `${poz}-${kol}-${yuzey}.bin`), buf);
    console.log(poz, kol, yuzey, "üçgen", M.triVerts.length / 3, "KB", (buf.length / 1024) | 0, q.status());
  }
  K.copSil();
}
