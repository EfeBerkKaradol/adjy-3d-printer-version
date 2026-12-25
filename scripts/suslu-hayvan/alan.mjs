/* Süslü hayvanlar — yontu ilkelleri (SDF, içeride negatif). Birim mm, Z yukarı, ön −Y.
   Gövdeler x ≥ 0 yarısında kurulur, öteki yarı aynadır. Temel ilkeller: _adjy/yontu.js */
export { elip, koni, zincir, egri, kure, smin, smax, clamp, yumusak } from "../../public/tasarim-araclari/_adjy/yontu.js";
import { smin, smax, clamp, elip } from "../../public/tasarim-araclari/_adjy/yontu.js";

export const V = {
  t: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], c: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], k: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  n: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], x: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  b: (a) => Math.hypot(a[0], a[1], a[2]), birim: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  dik: (a, n) => { const s = V.n(a, n); return V.birim([a[0] - s * n[0], a[1] - s * n[1], a[2] - s * n[2]]); },
};
/** Catmull-Rom ara değer: her düğüm sayı dizisi */
export function yumusakYol(p, n) {
  const q = [], P = (i) => p[clamp(i, 0, p.length - 1)], m = p[0].length;
  for (let i = 0; i + 1 < p.length; i++) for (let k = 0; k < n; k++) {
    const t = k / n, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), o = new Array(m);
    for (let e = 0; e < m; e++) o[e] = 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3);
    q.push(o);
  }
  q.push(p[p.length - 1].slice()); return q;
}
/**
 * Elips kesitli süpürme: düğüm [x, y, z, yanYarıçap, üstYarıçap, altYarıçap].
 * Üst yön = eksen × yan. yan: tek vektör ya da düğüm başına vektör (tutamlar yüzeye yatar).
 */
export function loft(dugum, { n = 5, yan = [1, 0, 0], us = 1, oluk = 0 } = {}) {
  const cok = Array.isArray(yan[0]), q = yumusakYol(dugum.map((d, i) => [d[0], d[1], d[2], d[3], d[4], d[5] ?? d[4], ...(cok ? yan[i] : yan)]), n), m = q.length;
  const S = q.map((s, i) => {
    const a = q[Math.max(0, i - 1)], b = q[Math.min(m - 1, i + 1)], T = V.birim(V.c(b, a)), X = V.dik(s.slice(6, 9), T);
    return [s[0], s[1], s[2], Math.max(s[3], 0.12), Math.max(s[4], 0.12), Math.max(s[5], 0.12), ...X, ...V.x(T, X), ...T];
  });
  const W = 15, D = new Float64Array(m * W); S.forEach((s, i) => D.set(s, i * W));
  const B = new Float64Array((m - 1) * 4); let c = [0, 0, 0], R = 0;
  for (let e = 0; e < 3; e++) c[e] = (Math.min(...S.map((s) => s[e])) + Math.max(...S.map((s) => s[e]))) / 2;
  for (const s of S) R = Math.max(R, Math.hypot(s[0] - c[0], s[1] - c[1], s[2] - c[2]) + Math.max(s[3], s[4], s[5]));
  for (let i = 0; i + 1 < m; i++) { const a = S[i], b = S[i + 1]; B.set([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2 + Math.max(a[3], a[4], a[5], b[3], b[4], b[5])], i * 4); }
  const f = (x, y, z) => {
    const kaba = Math.sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) - R; if (kaba > 12) return kaba;
    let en = 1e3;
    for (let i = 0; i + 1 < m; i++) {
      const j = i * 4, u = en + B[j + 3]; if (en < 1e3 && u > 0 && (x - B[j]) ** 2 + (y - B[j + 1]) ** 2 + (z - B[j + 2]) ** 2 > u * u) continue;
      const a = i * W, b = a + W, dx = D[b] - D[a], dy = D[b + 1] - D[a + 1], dz = D[b + 2] - D[a + 2];
      let t = ((x - D[a]) * dx + (y - D[a + 1]) * dy + (z - D[a + 2]) * dz) / (dx * dx + dy * dy + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const s = 1 - t, px = x - D[a] * s - D[b] * t, py = y - D[a + 1] * s - D[b + 1] * t, pz = z - D[a + 2] * s - D[b + 2] * t;
      const X = px * (D[a + 6] * s + D[b + 6] * t) + py * (D[a + 7] * s + D[b + 7] * t) + pz * (D[a + 8] * s + D[b + 8] * t);
      const U = px * (D[a + 9] * s + D[b + 9] * t) + py * (D[a + 10] * s + D[b + 10] * t) + pz * (D[a + 11] * s + D[b + 11] * t);
      const T = px * (D[a + 12] * s + D[b + 12] * t) + py * (D[a + 13] * s + D[b + 13] * t) + pz * (D[a + 14] * s + D[b + 14] * t);
      const rx = D[a + 3] * s + D[b + 3] * t, e = U > 0 ? 4 : 5, ru = D[a + e] * s + D[b + e] * t, rt = Math.min(rx, ru) * us;
      const A = X / rx, G = U / ru, H = T / rt, k0 = Math.sqrt(A * A + G * G + H * H), k1 = Math.sqrt((A / rx) ** 2 + (G / ru) ** 2 + (H / rt) ** 2) || 1e-9;
      let d = k0 < 1e-6 ? -rt : (k0 * (k0 - 1)) / k1; if (oluk && U > 0 && A * A < 1) d += oluk * Math.min(1, rx * 0.4) * (0.5 + 0.5 * Math.cos(A * 6.6)); if (d < en) en = d;
    }
    return en;
  };
  f.kure = [...c, R]; return f;
}
/** Yerel eksende kurulan biçimi taşır: önce ölçek, sonra X ekseninde eğim (derece; + burun aşağı), sonra taşıma */
export function yerlestir(f, { t = [0, 0, 0], egim = 0, s = 1 }) {
  const a = (egim * Math.PI) / 180, c = Math.cos(a), g = Math.sin(a);
  return (x, y, z) => { x -= t[0]; y -= t[1]; z -= t[2]; return f(x / s, (c * y + g * z) / s, (-g * y + c * z) / s) * s; };
}
export const yerNokta = (p, { t = [0, 0, 0], egim = 0, s = 1 }) => { const a = (egim * Math.PI) / 180, c = Math.cos(a), g = Math.sin(a), y = p[1] * s, z = p[2] * s; return [p[0] * s + t[0], c * y - g * z + t[1], g * y + c * z + t[2]]; };
/** İşlem dizisi: ["+"|"-", yumuşaklık, alan] sırayla uygulanır */
export function yigin(...l) {
  l = l.flatMap((q) => (typeof q[0] === "string" ? [q] : q)).filter(Boolean); const n = l.length, F = l.map((q) => q[2]), K = l.map((q) => q[1]), O = l.map((q) => (q[0] === "+" ? 1 : 0));
  return (x, y, z) => { let d = 1e3; for (let i = 0; i < n; i++) { const v = F[i](x, y, z); d = O[i] ? smin(d, v, K[i]) : smax(d, -v, K[i]); } return d; };
}
export const art = (k, ...f) => f.map((q) => ["+", k, q]), eks = (k, ...f) => f.map((q) => ["-", k, q]);

/** Göz: kapak kabartısı, badem açıklık, göz küresi, iris çizgisi ve göz bebeği. Sıralı işlem dizisi döner */
export function goz({ c, on, ust, r, en, hU, hA, kapak = 0.9, k = 1.6, bebek = 0.95, dolu = 0 }) {
  const N = V.birim(on), U = V.dik(ust, N), X = V.x(U, N), kure = (o, q) => { const m = V.t(c, V.k(N, o)); return (x, y, z) => Math.sqrt((x - m[0]) ** 2 + (y - m[1]) ** 2 + (z - m[2]) ** 2) - q; };
  const yer = (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; return [x * X[0] + y * X[1] + z * X[2], x * U[0] + y * U[1] + z * U[2], x * N[0] + y * N[1] + z * N[2]]; };
  const badem = (x, y, z) => { const [u, v, w] = yer(x, y, z), g = 1 - (u / en) ** 2; return Math.max(v > 0 ? v - hU * g : -v - hA * g, Math.abs(u) - en, r * 0.35 - w, w - r * 3) * 0.75; };
  const halka = (x, y, z) => { const [u, v, w] = yer(x, y, z); if (w < 0) return 9; const a = Math.sqrt(u * u + v * v); return Math.hypot(a - r * 0.56, w - Math.sqrt(Math.max(0, r * r - a * a))) - 0.22; };
  const nokta = (x, y, z) => { const [u, v, w] = yer(x, y, z); if (w < 0) return 9; return Math.max(Math.sqrt(u * u + v * v) - bebek * r * 0.3, r * 0.8 - w); };
  return [["+", k, kure(0, r + kapak)], ["-", 0.35, badem], ["+", 0.15, kure(dolu, r)], ["-", 0.15, halka], ["-", 0.2, nokta]];
}
/** Kulak: çukurlu yaprak levha. dip → uc ekseni, on: kepçenin baktığı yön, gen: yarı en, kal: kalınlık, cup: kepçe derinliği, sis: orta genişliği (1 = üçgen) */
export function kulak({ dip, uc, on, gen, kal = 3, cup = 0.5, us = 0.8, sis = 0.12, yaprak = 0.9 }) {
  const A = V.c(uc, dip), H = V.b(A), S = V.birim(A), N = V.dik(on, S), X = V.x(S, N), c = V.k(V.t(dip, uc), 0.5), R = Math.hypot(H / 2, gen) + kal;
  return (x, y, z) => {
    const kaba = Math.hypot(x - c[0], y - c[1], z - c[2]) - R; if (kaba > 10) return kaba;
    x -= dip[0]; y -= dip[1]; z -= dip[2]; const s = (x * S[0] + y * S[1] + z * S[2]) / H, u = x * X[0] + y * X[1] + z * X[2], v = x * N[0] + y * N[1] + z * N[2];
    const q = clamp(1 - s, 0, 1.4), W = gen * (Math.pow(q, us) + sis * Math.sin(Math.PI * Math.min(q, 1))), t = kal * (0.45 + 0.55 * Math.min(q, 1)) * 0.5, e = Math.min(1.3, Math.abs(u) / Math.max(W, 0.5));
    const a = (Math.abs(u) - W) * 0.72 + t * 0.7; let b = Math.abs(v - cup * gen * e * e * Math.min(1, q + 0.2) * 0.8) * 0.82 - t * 0.3;
    // iç yüzde ortası damarlı iki oyma yaprak
    const cv = cup * gen * e * e * Math.min(1, q + 0.2) * 0.8, ya = Math.min(Math.abs(u) - 0.5, W * 0.62 * Math.sin(Math.PI * clamp((s - 0.1) / 0.74, 0, 1)) ** 0.8 - Math.abs(u)); if (v > cv && ya > 0) b += yaprak * Math.min(1, ya / 0.8);
    const p = Math.max(a, 0), g = Math.max(b, 0), h = Math.max((s - 1) * H + t * 0.7, 0);
    return Math.min(Math.max(a, b), 0) + Math.sqrt(p * p + g * g + h * h) - t * 0.7;
  };
}
/** Yüzeyin eğimi (birim) ve yüzeye indirme */
export const egim = (f, p, e = 0.25) => V.birim([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]);
export function indir(f, p, kot = 0, tur = 8) { for (let i = 0; i < tur; i++) { const d = f(...p) - kot; if (Math.abs(d) < 0.02) break; p = V.c(p, V.k(egim(f, p), d * 0.9)); } return p; }
/**
 * Tüy tutamı: yüzeyde p'den yön boyunca akan yassı, sivri uçlu lüle.
 * boy, en (yarı), kal (yarı), kalk: ucun yüzeyden yükselişi, bur: yol boyunca dönüş (derece), yon: konuma göre yön işlevi olabilir
 */
export function tutam(f, p, yon, { boy = 14, en = 2.6, kal = 1.3, kalk = 1.6, bur = 0, gom = 0.4, m = 7, oluk = en > 3 ? Math.min(0.7, en * 0.12) : 0 }) {
  const d = [], X = [], adim = boy / (m - 1); p = indir(f, p); let t = null, N = egim(f, p), ucar = false, son = m;
  for (let i = 0; i < son; i++) {
    const s = i / (m - 1); let T = ucar ? V.birim([t[0], t[1], t[2] - 0.12]) : t;
    if (!ucar) {
      const y = V.dik(typeof yon === "function" ? yon(p) : yon, N); T = t ? V.dik(V.t(V.k(t, 0.6), V.k(y, V.n(y, t) < 0 ? 0 : 0.4)), N) : y;
      if (bur) { const a = ((bur * Math.PI) / 180) * (s - 0.15), Y = V.x(N, T); T = V.t(V.k(T, Math.cos(a)), V.k(Y, Math.sin(a))); }
    }
    const g = Math.sin(Math.PI * Math.min(1, 0.22 + s * 0.78)) ** 0.75 * (1 - 0.15 * s);
    d.push([...V.t(p, V.k(N, -gom + kalk * s * s + 0.35 * kal)), Math.max(en * g, 0.3), Math.max(kal * (0.5 + 0.5 * g), 0.45)]); X.push(V.x(N, T)); t = T;
    const e = V.t(p, V.k(T, adim)); if (!ucar) { const q = indir(f, e, 0, 4), n = egim(f, q); if (V.n(n, N) < 0.72 || V.b(V.c(q, p)) > adim * 1.5) { ucar = true; son = Math.min(m, i + 5); } else { p = q; N = n; } } if (ucar) p = e; // yüzey dönünce lüle serbest uçar
  }
  if (son < m) d[d.length - 1][3] = d[d.length - 1][4] = 0.4;
  return loft(d, { n: 3, yan: X, oluk });
}
/** Dikey eksen çevresinde tutam halkaları. halka: { z, ac: [ilk°, son°, adet], …tutam ayarı }; açı 0 ön, 90 yan, 180 arka. eks(z) → [y], yon(p) → akış */
export function yele(f, eksen, yon, halkalar) {
  const l = [];
  for (const { z, ac: [a0, a1, n], egik = 0, rasgele = 0.12, ...q } of halkalar) for (let i = 0; i < n; i++) {
    const s = n > 1 ? i / (n - 1) : 0, a = ((a0 + (a1 - a0) * s) * Math.PI) / 180, g = 1 + rasgele * Math.sin(i * 7.3 + z * 1.7), D = [Math.sin(a), -Math.cos(a), 0], zz = z + egik * s, p = [0, eksen(zz), zz]; let r = 2; while (r < 60 && f(p[0] + D[0] * r, p[1] + D[1] * r, p[2]) < 0) r += 0.5;
    l.push(tutam(f, [Math.max(0.01, D[0] * r), p[1] + D[1] * r, zz], yon, { ...q, boy: q.boy * g }));
  }
  return l;
}
/** Parmaklı pençe (ön −Y): [x, y] bilek altı, en: yarı en, boy: öne uzama, yuk: yükseklik, tirnak: pençe boyu */
export function pati([X, Y0], { en = 6.6, boy = 12, yuk = 6.6, tirnak = 0, k = 0.6 }) {
  const l = [["+", 3, elip([X, Y0 - boy * 0.32, yuk * 0.4], [en, boy * 0.72, yuk * 0.75])]];
  for (const [u, g] of [[-0.72, 0.1], [-0.25, 0], [0.25, 0], [0.72, 0.1]]) {
    const x = X + u * en, y = Y0 + g * boy, r = en * 0.29;
    l.push(["+", k, loft([[X + u * en * 0.75, y - boy * 0.3, yuk * 0.82, r, r * 1.2, yuk * 0.7], [x, y - boy * 0.78, yuk * 0.56, r * 1.1, r * 1.25, yuk * 0.6], [x * 1.0, y - boy, yuk * 0.32, r * 0.95, r, yuk * 0.4]])]);
    if (tirnak) l.push(["+", 0.25, loft([[x, y - boy * 0.98, yuk * 0.42, r * 0.5, r * 0.6], [x, y - boy - tirnak * 0.6, yuk * 0.3, r * 0.42, r * 0.5], [x, y - boy - tirnak, 0.5, 0.35, 0.4]])]);
  }
  return l;
}
/** Burgulu kuyruk: eksen boyunca dönen lülelerin arası açık kalır. yol: [x, y, z, r]; tüm alanda (aynasız) */
export function burgulu(yol, { n = 8, tur = 0.8, kal = 1.7, dolu = 0.8, sik = 22, m = 40 } = {}) {
  const q = yumusakYol(yol, 8), M = q.length, l = [];
  for (let k = 0; k < n; k++) {
    const d = [], X = [];
    for (let i = 0; i < m; i++) {
      const s = i / (m - 1), u = s * (M - 1), a = Math.min(M - 2, u | 0), g = u - a, c = q[a].map((v, e) => v + (q[a + 1][e] - v) * g), T = V.birim(V.c(q[Math.min(M - 1, a + 2)], q[Math.max(0, a - 1)])), S = V.dik([0, 0, 1], T), Q = V.x(T, S);
      const f = ((k + s * tur * n) / n) * 2 * Math.PI + ((k % 2 ? 1 : -1) * 0.62 * Math.sin(s * sik) * Math.PI) / n, // komşu lüleler sırayla açılıp birleşir
         r = c[3], D = V.t(V.k(S, Math.cos(f)), V.k(Q, Math.sin(f))), w = r * Math.sin(Math.PI / n) * dolu, kk = Math.min(kal, r * 0.6);
      d.push([...V.t(c, V.k(D, Math.max(0, r - kk))), Math.max(w, 0.5), Math.max(kk, 0.5)]); X.push(V.x(T, D));
    }
    l.push(loft(d, { n: 2, yan: X }));
  }
  return l;
}
/** Işın yürütme: p'den d yönünde ilk yüzey noktası */
export function isinla(f, p, d) { for (let i = 0; i < 600; i++) { const v = f(...p); if (v < 0.05) return indir(f, p); p = V.t(p, V.k(d, Math.max(0.2, Math.min(v * 0.7, 4)))); } return null; }
/** Yuvarlak kulak: önü çukur disk */
export function yuvarKulak({ c, r, on = [0, -1, 0], kal = 0.55, cukur = 0.62 }) {
  const N = V.birim(on), t = loft([[...V.c(c, V.k(N, r * kal * 0.5)), r, r], [...V.t(c, V.k(N, r * kal * 0.5)), r, r]], { n: 1, yan: V.x([0, 0, 1], N), us: kal }), o = V.t(c, V.k(N, r * (kal * 0.9 + cukur)));
  return yigin(["+", 0, t], ["-", 1.2, (x, y, z) => Math.hypot(x - o[0], y - o[1], z - o[2]) - r * 0.92]);
}
