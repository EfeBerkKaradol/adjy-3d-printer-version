/* Önizleme: ağı işlemcide çizer (GPU sırası beklenmez). Gölge haritası + ortam örtmesi + üç ışık.
   node ciz.mjs <çıktı.png> <boy px> <ağ.stl> <görünüm,…>   görünüm: on capraz yan arka ust yuz yuzcap yuzyan ya da yatay/dikey[/x/y/z/en] */
import { readFileSync } from "node:fs"; import { pathToFileURL } from "node:url"; import sharp from "sharp";
export function stlAc(yol) {
  const b = readFileSync(yol), nt = b.readUInt32LE(80), v = [], t = new Uint32Array(nt * 3), H = new Map();
  for (let i = 0; i < nt; i++) for (let k = 0; k < 3; k++) { const o = 84 + i * 50 + 12 + k * 12, x = b.readFloatLE(o), y = b.readFloatLE(o + 4), z = b.readFloatLE(o + 8), s = `${Math.round(x * 1e3)},${Math.round(y * 1e3)},${Math.round(z * 1e3)}`; let j = H.get(s); if (j === undefined) { j = v.length / 3; H.set(s, j); v.push(x, y, z); } t[i * 3 + k] = j; }
  return { v: Float32Array.from(v), t };
}
const AD = { on: [0, 6], capraz: [38, 12], yan: [90, 4], arka: [180, 10], ust: [0, 80], arkacap: [140, 14], alt: [30, -35] };
/** Tek görünüm → RGB (w × w). bak: [yatay°, dikey°, merkez?, en?] */
export function goruntu({ v, t }, [yat, dik, mer, en], w) {
  const SS = 2, W = w * SS, n = v.length / 3, r = Math.PI / 180, a = yat * r, e = dik * r;
  const G = [Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)], X = [Math.cos(a), Math.sin(a), 0], Y = [-Math.sin(a) * Math.sin(e), Math.cos(a) * Math.sin(e), Math.cos(e)];
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < v.length; i++) { const k = i % 3; if (v[i] < mn[k]) mn[k] = v[i]; if (v[i] > mx[k]) mx[k] = v[i]; }
  const C = mer ?? mn.map((q, i) => (q + mx[i]) / 2), E = en ?? Math.max(mx[2] - mn[2], Math.hypot(mx[0] - mn[0], mx[1] - mn[1]) * 0.92) * 1.1, U = E * 5;
  const N = new Float32Array(v.length); for (let i = 0; i < t.length; i += 3) { const [p, q, s] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3], ux = v[q] - v[p], uy = v[q + 1] - v[p + 1], uz = v[q + 2] - v[p + 2], wx = v[s] - v[p], wy = v[s + 1] - v[p + 1], wz = v[s + 2] - v[p + 2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; for (const k of [p, q, s]) { N[k] += nx; N[k + 1] += ny; N[k + 2] += nz; } }
  const tarama = (PX, PY, PZ, M, geri) => { const Z = new Float32Array(M * M).fill(1e9); for (let i = 0; i < t.length; i += 3) {
    const [p, q, s] = [t[i], t[i + 1], t[i + 2]], x0 = PX[p], y0 = PY[p], x1 = PX[q], y1 = PY[q], x2 = PX[s], y2 = PY[s], A = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (!A) continue;
    const a0 = Math.max(0, Math.ceil(Math.min(x0, x1, x2))), a1 = Math.min(M - 1, Math.floor(Math.max(x0, x1, x2))), b0 = Math.max(0, Math.ceil(Math.min(y0, y1, y2))), b1 = Math.min(M - 1, Math.floor(Math.max(y0, y1, y2)));
    for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) { const l1 = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / A, l2 = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / A, l0 = 1 - l1 - l2; if (l0 < -1e-4 || l1 < -1e-4 || l2 < -1e-4) continue; const z = l0 * PZ[p] + l1 * PZ[q] + l2 * PZ[s], o = y * M + x; if (z < Z[o]) { Z[o] = z; geri?.(o, p, q, s, l0, l1, l2); } } } return Z; };
  const px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n), sx = new Float32Array(n), sy = new Float32Array(n), sz = new Float32Array(n);
  // Gölge ışığı: sol üst ön
  const L = ((q) => { const l = Math.hypot(...q); return q.map((s) => s / l); })([0, 1, 2].map((k) => -0.55 * X[k] + 0.85 * Y[k] + 0.75 * G[k])), LX = ((q) => { const l = Math.hypot(...q); return q.map((s) => s / l); })([L[1], -L[0], 0]), LY = [L[1] * LX[2] - L[2] * LX[1], L[2] * LX[0] - L[0] * LX[2], L[0] * LX[1] - L[1] * LX[0]], M = 1400, R = Math.hypot(...mx.map((q, i) => q - mn[i])) / 2 + 1, O = mn.map((q, i) => (q + mx[i]) / 2);
  for (let i = 0; i < n; i++) {
    const x = v[i * 3] - C[0], y = v[i * 3 + 1] - C[1], z = v[i * 3 + 2] - C[2], d = U - (x * G[0] + y * G[1] + z * G[2]), k = (U / d) * (W / E);
    px[i] = W / 2 + (x * X[0] + y * X[1] + z * X[2]) * k; py[i] = W / 2 - (x * Y[0] + y * Y[1] + z * Y[2]) * k; pz[i] = d;
    const X1 = v[i * 3] - O[0], Y1 = v[i * 3 + 1] - O[1], Z1 = v[i * 3 + 2] - O[2]; sx[i] = ((X1 * LX[0] + Y1 * LX[1] + Z1 * LX[2]) / R / 2 + 0.5) * M; sy[i] = ((X1 * LY[0] + Y1 * LY[1] + Z1 * LY[2]) / R / 2 + 0.5) * M; sz[i] = -(X1 * L[0] + Y1 * L[1] + Z1 * L[2]);
  }
  const SZ = tarama(sx, sy, sz, M), nn = new Float32Array(W * W * 3), g = new Float32Array(W * W * 3);
  const Z = tarama(px, py, pz, W, (o, p, q, s, a0, a1, a2) => { for (let k = 0; k < 3; k++) nn[o * 3 + k] = a0 * N[p * 3 + k] + a1 * N[q * 3 + k] + a2 * N[s * 3 + k]; g[o * 3] = a0 * sx[p] + a1 * sx[q] + a2 * sx[s]; g[o * 3 + 1] = a0 * sy[p] + a1 * sy[q] + a2 * sy[s]; g[o * 3 + 2] = a0 * sz[p] + a1 * sz[q] + a2 * sz[s]; });
  const cik = new Float32Array(W * W * 3), ORN = Array.from({ length: 20 }, (_, i) => { const q = Math.sqrt((i + 0.5) / 20), b = i * 2.39996; return [Math.cos(b) * q, Math.sin(b) * q]; }), bir = (q) => { const l = Math.hypot(...q); return q.map((s) => s / l); }, K = bir([0, 1, 2].map((k) => 0.8 * X[k] + 0.25 * Y[k] + 0.6 * G[k]));
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, zem = 0.93 - 0.1 * (y / W); if (Z[o] > 1e8) { cik[o * 3] = cik[o * 3 + 1] = cik[o * 3 + 2] = zem; continue; }
    let nx = nn[o * 3], ny = nn[o * 3 + 1], nz = nn[o * 3 + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    let go = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const u = Math.round(g[o * 3]) + i, w2 = Math.round(g[o * 3 + 1]) + j; if (u < 0 || w2 < 0 || u >= M || w2 >= M || SZ[w2 * M + u] > g[o * 3 + 2] - 0.7) go++; } go /= 9;
    let ao = 0; for (const rr of [1.6, 6]) { const R1 = (rr * W) / E, b = (x * 7 + y * 13) % 17; const c = Math.cos(b), s = Math.sin(b); let k = 0; for (const [i, j] of ORN) { const u = Math.round(x + (i * c - j * s) * R1), q = Math.round(y + (i * s + j * c) * R1); if (u < 0 || q < 0 || u >= W || q >= W) continue; const f = Z[o] - Z[q * W + u]; if (f > rr * 0.12 && f < rr * 6) k += Math.min(1, f / rr); } ao += k / ORN.length; }
    const b = nx * L[0] + ny * L[1] + nz * L[2], k = nx * K[0] + ny * K[1] + nz * K[2], ort = Math.max(0, 1 - ao * 0.72), I = (0.2 + 0.12 * nz) * ort + 0.62 * Math.max(0, b) * go * (0.55 + 0.45 * ort) + 0.16 * Math.max(0, k) * ort;
    for (let c = 0; c < 3; c++) cik[o * 3 + c] = Math.min(1, I) * [0.97, 0.98, 1][c];
  }
  const son = Buffer.alloc(w * w * 3); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let i = 0; i < SS; i++) for (let j = 0; j < SS; j++) s += cik[((y * SS + i) * W + x * SS + j) * 3 + c]; son[(y * w + x) * 3 + c] = Math.round(255 * Math.min(1, s / SS / SS) ** (1 / 1.5)); }
  return son;
}
export const bakis = (s, yuz) => { const [ad, ...k] = s.split("/"); if (ad === "yuz") return [0, 4, yuz.c, yuz.en]; if (ad === "yuzcap") return [40, 8, yuz.c, yuz.en]; if (ad === "yuzyan") return [90, 2, yuz.c, yuz.en]; if (AD[ad]) return AD[ad]; const q = [+ad, ...k.map(Number)]; return [q[0], q[1], q.length > 2 ? q.slice(2, 5) : null, q[5]]; };
export async function dizi(yol, w, kareler, sutun) { const st = Math.ceil(kareler.length / sutun); await sharp({ create: { width: w * sutun, height: w * st, channels: 3, background: "#eee" } }).composite(kareler.map((b, i) => ({ input: b, raw: { width: w, height: w, channels: 3 }, left: (i % sutun) * w, top: ((i / sutun) | 0) * w }))).png().toFile(yol); }
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , cik, w, stl, g = "on,capraz,yan,arka", sut = "4"] = process.argv, m = stlAc(stl), yuz = { c: [0, 0, 120], en: 60 };
  await dizi(cik, +w, g.split(",").map((s) => goruntu(m, bakis(s, yuz), +w)), +sut); console.log(cik);
}
