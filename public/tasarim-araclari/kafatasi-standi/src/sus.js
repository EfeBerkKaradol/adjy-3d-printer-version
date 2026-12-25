/* ==========================================================================
   KURU KAFA — ÇİÇEK OYMA (özgün desen)

   İki açınım: kafatası için (s, t) = çevre × yükseklik yayı (mm), yüz için
   önden izdüşüm (x, z). Çizgiler 2B uzaklık rasterine dökülür; oyma derinliği
   çizgiye uzaklıktan okunur.
   ========================================================================== */
import { yumusak } from "../../_adjy/yontu.js";
const TAU = Math.PI * 2;

/** Çizgi takımı → uzaklık okuyucu. kutu: [x0, y0, x1, y1], c: mm/piksel */
function raster(cizgiler, dolu, kutu, c = 0.3) {
  const [x0, y0, x1, y1] = kutu, w = Math.ceil((x1 - x0) / c) + 1, h = Math.ceil((y1 - y0) / c) + 1, D = new Float32Array(w * h).fill(9), B = 3;
  for (const l of cizgiler) for (let i = 0; i + 1 < l.length; i++) {
    const [ax, ay] = l[i], bx = l[i + 1][0] - ax, by = l[i + 1][1] - ay, L = bx * bx + by * by || 1e-9;
    const i0 = Math.max(0, Math.floor((Math.min(ax, ax + bx) - B - x0) / c)), i1 = Math.min(w - 1, Math.ceil((Math.max(ax, ax + bx) + B - x0) / c));
    const j0 = Math.max(0, Math.floor((Math.min(ay, ay + by) - B - y0) / c)), j1 = Math.min(h - 1, Math.ceil((Math.max(ay, ay + by) + B - y0) / c));
    for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) {
      const px = x0 + k * c - ax, py = y0 + j * c - ay, t = Math.min(1, Math.max(0, (px * bx + py * by) / L));
      const d = Math.hypot(px - bx * t, py - by * t), q = j * w + k;
      if (d < D[q]) D[q] = d;
    }
  }
  for (const [ax, ay, r] of dolu) { // dolu nokta
    for (let j = Math.max(0, Math.floor((ay - r - B - y0) / c)); j <= Math.min(h - 1, (ay + r + B - y0) / c); j++) for (let k = Math.max(0, Math.floor((ax - r - B - x0) / c)); k <= Math.min(w - 1, (ax + r + B - x0) / c); k++) {
      const d = Math.max(0, Math.hypot(x0 + k * c - ax, y0 + j * c - ay) - r + 0.75), q = j * w + k;
      if (d < D[q]) D[q] = d;
    }
  }
  return (x, y) => {
    const u = (x - x0) / c, v = (y - y0) / c, i = Math.floor(u), j = Math.floor(v);
    if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) return 9;
    const a = u - i, b = v - j, q = j * w + i;
    return (D[q] * (1 - a) + D[q + 1] * a) * (1 - b) + (D[q + w] * (1 - a) + D[q + w + 1] * a) * b;
  };
}
const cember = (cx, cy, r, n = 28, a0 = 0, a1 = TAU) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(a0 + ((a1 - a0) * i) / n), cy + r * Math.sin(a0 + ((a1 - a0) * i) / n)]);
/** Yaprak dış hattı: kökten uca, en; sivri uçlu */
function yaprak(cx, cy, a, L, en, sivri = 1.15) {
  const p = [], ca = Math.cos(a), sa = Math.sin(a), N = 14;
  const e = (t) => en * Math.sin(Math.PI * t ** 0.8) ** 0.85 * (1 - 0.25 * t ** 4 * sivri);
  for (let i = 0; i <= N; i++) p.push([(i / N) * L, e(i / N)]);
  for (let i = N; i >= 0; i--) p.push([(i / N) * L, -e(i / N)]);
  return p.map(([u, v]) => [cx + u * ca - v * sa, cy + u * sa + v * ca]);
}
const damar = (cx, cy, a, u0, u1) => [[cx + u0 * Math.cos(a), cy + u0 * Math.sin(a)], [cx + u1 * Math.cos(a), cy + u1 * Math.sin(a)]];
function cicek(C, N, cx, cy, R, n, a0 = Math.PI / 2) {
  C.push(cember(cx, cy, R * 0.2));
  for (let i = 0; i < n; i++) {
    const a = a0 + (i * TAU) / n;
    C.push(yaprak(cx + R * 0.24 * Math.cos(a), cy + R * 0.24 * Math.sin(a), a, R * 0.76, R * 0.76 * Math.tan(Math.PI / n) * 0.92));
    if (R > 12) C.push(damar(cx, cy, a, R * 0.36, R * 0.66));
    const b = a + Math.PI / n;
    if (R > 9) N.push([cx + R * 0.86 * Math.cos(b), cy + R * 0.86 * Math.sin(b), 0.9]);
  }
}
/** Sarmal kıvrım: merkeze doğru daralır */
const sarmal = (cx, cy, r, a0, yon, tur = 1.35) => Array.from({ length: 41 }, (_, i) => { const t = i / 40, q = r * (1 - t) ** 0.85 + 0.6, a = a0 + yon * t * tur * TAU; return [cx + q * Math.cos(a), cy + q * Math.sin(a)]; });

export function susKur() {
  // ---------------------------------------------------------------- kafatası: s ∈ [0, 205], simetrik
  const C = [], N = [];
  cicek(C, N, 0, 27, 19, 8);
  const T = (s) => 27 + 8 * Math.sin(((s - 22) / 62) * TAU);
  const dal = []; for (let s = 21; s <= 200; s += 2) dal.push([s, T(s)]); C.push(dal);
  for (let k = 0; k < 6; k++) { // her yarım dalgada bir sarmal ve iki yaprak
    const s = 22 + 15.5 + k * 31, ust = k % 2 === 0, t = T(s), y = ust ? -1 : 1;
    if (k === 2 || k === 5) { cicek(C, N, s, 27 + y * 6, 10.5, 6); continue; }
    C.push(sarmal(s, t + y * 9.5, 7, ust ? Math.PI / 2 : -Math.PI / 2, ust ? 1 : -1));
    C.push(yaprak(s + 7, T(s + 7) - y * 1, ust ? 0.95 : -0.95, 11, 2.9), yaprak(s - 9, T(s - 9) - y * 1, ust ? 2.0 : -2.0, 9, 2.5));
    N.push([s, t - y * 6, 1.1]);
  }
  for (let s = 0; s <= 200; s += 10) { C.push(cember(s, 53, 5, 12, 0, Math.PI)); N.push([s, 54.6, 1.2]); }
  const alt = []; for (let s = 0; s <= 200; s += 4) alt.push([s, 50.5]); C.push(alt);
  const kafaR = raster(C, N, [-6, -12, 204, 66]);
  // ---------------------------------------------------------------- yüz (x ≥ 0)
  const Y = [], M = [];
  const gx = 27, gz = 84;
  for (let i = 0; i < 11; i++) { // göz çevresinde yaprak dizisi (burun tarafı açık)
    const a = -1.7 + (i / 10) * 4.0, ca = Math.cos(a), sa = Math.sin(a), rx = 19.6, rz = 17.4;
    Y.push(yaprak(gx + rx * ca, gz + rz * sa, Math.atan2(sa * rx, ca * rz), 10, 4));
    M.push([gx + (rx + 3.6) * ca, gz + (rz + 3.6) * sa, 0.8]);
  }
  Y.push(sarmal(21, 58.5, 5, 2.6, -1, 1.2));
  M.push([13.4, 52.5, 0.9]);
  const yuzR = raster(Y, M, [-4, 40, 62, 118]);
  const E = [], F = []; // çene
  cicek(E, F, 0, 11.5, 9.5, 6);
  E.push(sarmal(18, 11.5, 6, Math.PI, 1, 1.3), yaprak(24.5, 9, -0.2, 10, 2.6), yaprak(24, 14.5, 0.35, 9, 2.4));
  const ceneR = raster(E, F, [-4, -2, 40, 26]);
  const oy = (d, w = 0.62) => 1.15 * (1 - yumusak(w, w + 0.65, d));
  return (x, y, z, alt2) => {
    const X = Math.abs(x);
    if (alt2) return y < -38 && z < 24 ? oy(ceneR(X, z)) * yumusak(-36, -46, y) : 0;
    let d = 0;
    if (y < -38 && z < 116) d = oy(yuzR(X, z), 0.6) * yumusak(-40, -47, y);
    const r = Math.hypot(x, y - 12), s = 64 * Math.atan2(X, -(y - 12)), t = 62 * Math.atan2(z - 101, r);
    if (z > 99) {
      d = Math.max(d, oy(kafaR(s, t)) * yumusak(3, 7, t));
      const q = (Math.PI / 2) * 62 - t; // tepe gülü
      if (q < 31) {
        const a = Math.atan2(x, y - 12), n = 12, b = (((a / TAU) * n) % 1 + 1) % 1 - 0.5, L = q - 13;
        const en = 9.2 * Math.sin(Math.PI * Math.min(1, Math.max(0, (q - 9) / 19)) ** 0.9) * 0.42;
        const kol = Math.abs(b) * (TAU / n) * Math.max(q, 1);
        d = Math.max(d, oy(L > -4 && q < 28.4 ? Math.abs(kol - en) : 9), oy(Math.abs(q - 8)), oy(Math.abs(q - 29.5)), oy(Math.max(0, q - 3.4) + 0.2));
      }
    }
    return d;
  };
}
