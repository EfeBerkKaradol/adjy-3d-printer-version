/* Oyma motif: gövde yüzeyinde akış alanı → kıvrımlar (volüt) → aralarına yaprak biçimli açıklıklar.
   Kabuk = ayrıntılı dış yüzey − içeri kaydırılmış taban; açıklıklar tabanın dikmesince deler.
   Açıklıklar birbirinden en az kaburga kalınlığı kadar uzak durduğundan geriye kalan ağ tek parçadır. */
import { writeFileSync } from "node:fs"; import * as Y from "../../public/tasarim-araclari/_adjy/yontu.js"; import { V } from "./alan.mjs"; import { seyrelt } from "./seyrelt.mjs"; import { goruntu, bakis, dizi, stlAc } from "./ciz.mjs";

/** Izgaradan ara değer (yarım, aynalı) */
export function oku(A, { n: [nx, ny, nz], h, o: [x0, y0, z0] }) {
  const kat = nx * ny;
  return (x, y, z) => {
    x = (Math.abs(x) - x0) / h; y = (y - y0) / h; z = (z - z0) / h; const i = Math.max(0, Math.min(nx - 2, x | 0)), j = Math.max(0, Math.min(ny - 2, y | 0)), k = Math.max(0, Math.min(nz - 2, z | 0)); x = Math.max(0, Math.min(1, x - i)); y = Math.max(0, Math.min(1, y - j)); z = Math.max(0, Math.min(1, z - k));
    const q = (k * ny + j) * nx + i, a = A[q] + (A[q + 1] - A[q]) * x, b = A[q + nx] + (A[q + nx + 1] - A[q + nx]) * x, c = A[q + kat] + (A[q + kat + 1] - A[q + kat]) * x, d = A[q + kat + nx] + (A[q + kat + nx + 1] - A[q + kat + nx]) * x, e = a + (b - a) * y, f = c + (d - c) * y; return e + (f - e) * z;
  };
}
const eg = (f, x, y, z, e) => { let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
/** Yarıçaplı nokta torbası: en yakın (uzaklık − yarıçap) */
export class Torba {
  constructor(s = 5) { this.s = s; this.m = new Map(); this.n = 0; }
  ekle(x, y, z, r) { const s = this.s, k = ((x / s + 64) | 0) * 65536 + ((y / s + 64) | 0) * 256 + ((z / s + 64) | 0); let a = this.m.get(k); if (!a) this.m.set(k, (a = [])); a.push(x, y, z, r); this.n++; }
  /** en: üst sınır (≤ hücre − en büyük yarıçap) */
  uzak(x, y, z, en = 4) { const s = this.s, i = (x / s + 64) | 0, j = (y / s + 64) | 0, k = (z / s + 64) | 0; let d = en; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (let c = k - 1; c <= k + 1; c++) { const q = this.m.get(a * 65536 + b * 256 + c); if (q) for (let t = 0; t < q.length; t += 4) { const u = d + q[t + 3], e = (x - q[t]) ** 2 + (y - q[t + 1]) ** 2 + (z - q[t + 2]) ** 2; if (u > 0 && e < u * u) d = Math.sqrt(e) - q[t + 3]; } } return d; }
}
const rast = (t) => () => { t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };

/** Açıklıkları yüzeye dizer → { delik, kor, kanal: Float32Array [x, y, z, r …] } */
export function dizilim(D0, D, I, M, tohum = 7) {
  const f = oku(D0, I), ft = oku(D, I), R = rast(tohum), N = (p) => eg(f, ...p, 0.9), in_ = (p) => { for (let i = 0; i < 4; i++) { const d = f(...p); if (Math.abs(d) < 0.03) break; const g = N(p); p = [p[0] - g[0] * d, p[1] - g[1] * d, p[2] - g[2] * d]; } return p; };
  const YON = { yan: (a, b, s) => [[s ?? 70, a, b], [-1, 0, 0]], on: (a, b, s) => [[a, s ?? -90, b], [0, 1, 0]], arka: (a, b, s) => [[a, s ?? 110, b], [0, -1, 0]], ust: (a, b, s) => [[a, b, s ?? 190], [0, 0, -1]] };
  const isin = (gor, a, b, s) => { let [p, d] = YON[gor](a, b, s); for (let i = 0; i < 900; i++) { const v = f(...p); if (v < 0.02) return in_(p); p = V.t(p, V.k(d, Math.max(0.1, Math.min(v * 0.6, 4)))); } return null; };
  // akış kılavuzları
  const G = []; const kilavuz = (yol, g = 1) => { for (let i = 0; i + 1 < yol.length; i++) { const t = V.birim(V.c(yol[i + 1], yol[i])); G.push(...V.k(V.t(yol[i], yol[i + 1]), 0.5), ...t, g); } };
  for (const { gor, p, g = 1, s } of M.akis ?? []) { const q = []; for (let i = 0; i + 1 < p.length; i++) for (let k = 0; k < 4; k++) { const t = k / 4, a = isin(gor, p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t, s); if (a) q.push(a); } kilavuz(q, g); }
  const T = new Torba(), delik = [], kor = [], kanal = [];
  const yonu = (p, n) => {
    let x = 0, y = 0, z = 0; const v = M.genel(p); x = v[0] * M.gg; y = v[1] * M.gg; z = v[2] * M.gg;
    for (let i = 0; i < G.length; i += 7) { const e = (p[0] - G[i]) ** 2 + (p[1] - G[i + 1]) ** 2 + (p[2] - G[i + 2]) ** 2 + 3, w = G[i + 6] / (e * Math.sqrt(e)); x += G[i + 3] * w; y += G[i + 4] * w; z += G[i + 5] * w; }
    let t = V.dik([x, y, z], n); const a = M.dalga * Math.sin(p[1] * 0.13 + p[2] * 0.17 + 1.3 * Math.sin(p[0] * 0.11 + p[2] * 0.09)), Yy = V.x(n, t); return V.t(V.k(t, Math.cos(a)), V.k(Yy, Math.sin(a)));
  };
  const koy = (yol, r, l = delik) => { for (let i = 0; i < yol.length; i++) { T.ekle(...yol[i], r[i]); l.push(...yol[i], r[i]); } };
  // kıvrımlar: göbekten açılan sarmal yarık, ucu akışa karışır
  const kivrim = (m, { gor, R: RR, tur = 1.4, yon = 1, aci = 0, en = 1.35, gobek = 2.1, kuyruk = 8, kor: oygu = false, ara = oygu ? 1.1 : 2.3 }) => {
    if (!m) return; const n = N(m), e1 = V.dik(gor === "ust" ? [0, -1, 0] : [0, 0, 1], n), e2 = V.x(n, e1), a0 = (aci * Math.PI) / 180, yol = [], r = [], r0 = gobek + en * 0.75, top = tur * 2 * Math.PI, say = Math.ceil((top * (r0 + RR)) / 2 / 0.4);
    for (let i = 0; i <= say; i++) { const t = i / say, a = a0 + yon * top * Math.sqrt(t * (1 - 0.35 * (1 - t))), ro = r0 + (RR - r0) * Math.abs(a - a0) / top; yol.push(in_(V.t(m, V.t(V.k(e1, ro * Math.cos(a)), V.k(e2, ro * Math.sin(a)))))); r.push(en * Math.min(1, 0.62 + t * 0.8)); }
    let p = yol[yol.length - 1], t = V.birim(V.c(p, yol[yol.length - 3])); const kn = Math.round(kuyruk / 0.4); for (let i = 1; i <= kn; i++) { const nn = N(p), ak = yonu(p, nn), b = V.n(ak, t) < 0 ? V.k(ak, -1) : ak; t = V.dik(V.t(V.k(t, 0.93), V.k(b, 0.07)), nn); p = in_(V.t(p, V.k(t, 0.4))); if ((!oygu && M.kapali(p) > -1) || (oygu && M.kor(p) > -0.8) || p[0] < 0.6 * ara + en || T.uzak(...p, 4) < en + ara) break; let de = 9; for (let j = 0; j < yol.length - 14; j++) de = Math.min(de, V.b(V.c(p, yol[j])) - r[j]); if (de < en + ara) break; yol.push(p); r.push(Math.max(oygu ? 0.3 : 0.5, en * (1 - (i / kn) * 0.7))); }
    kilavuz(yol.filter((_, i) => i % 3 === 0), 1.6); koy(yol, r, oygu ? kor : delik);
  };
  for (const q of M.volut ?? []) kivrim(isin(q.gor, q.c[0], q.c[1], q.s), q);
  // yaprak açıklıklar
  const sira = []; let sayi = 0;
  const dene = (p0, l, kap, { olcek = 1, Lmin, rmin = 0.5, tepe }) => {
    p0 = in_(p0); if (p0[0] < 0) p0[0] = -p0[0]; const W0 = M.boyut(p0) * olcek * (0.8 + 0.4 * R()), gap = M.kaburga(p0) * (l === kor ? 0.62 : 1) * (R() < 0.3 ? 1.35 : 1), acik = (p) => Math.min(T.uzak(...p, 4) - gap, p[0] - gap * 0.5, -kap(p), M.vadi && l === delik ? (M.vadi + ft(...p)) * 1.4 + 0.5 : 9);
    if (acik(p0) < tepe) return false; const adim = 0.45, Lmax = W0 * (M.boyOran ?? 9) * (0.75 + 0.6 * R());
    const kol = (s) => { const y = [], c = []; let p = p0, t = null; for (let i = 0; i < 90; i++) { const n = N(p); let u = V.k(yonu(p, n), s); if (t && V.n(u, t) < 0.55) break; t = u; p = in_(V.t(p, V.k(u, adim))); const a = acik(p); if (a < rmin || p[0] < 0) break; y.push(p); c.push(a); } return [y, c]; };
    const [a, ca] = kol(1), [b, cb] = kol(-1); let yol = [...b.reverse(), p0, ...a], c = [...cb.reverse(), acik(p0), ...ca], k0 = b.length; const nM = Math.round(Lmax / adim);
    if (yol.length > nM) { const i0 = Math.max(0, Math.min(yol.length - nM, Math.round(k0 - nM * (0.3 + 0.4 * R())))); yol = yol.slice(i0, i0 + nM); c = c.slice(i0, i0 + nM); }
    const n = yol.length, L = n * adim; if (L < Lmin) return false; for (let i = 1; i < n; i++) c[i] = Math.min(c[i], c[i - 1] + 0.3 * adim); for (let i = n - 2; i >= 0; i--) c[i] = Math.min(c[i], c[i + 1] + 0.3 * adim);
    const ters = R() < (M.ters ?? 0.25), W1 = Math.min(W0, L * 0.2), r = c.map((q, i) => { let s = (i + 0.5) / n; if (ters) s = 1 - s; const pr = s < 0.3 ? Math.sqrt(1 - ((0.3 - s) / 0.3) ** 2) : Math.cos(((s - 0.3) / 0.7) * Math.PI * 0.5) ** 0.8; return Math.min(q, W1 * pr); });
    let i0 = 0, i1 = n; while (i0 < n && r[i0] < rmin) i0++; while (i1 > i0 && r[i1 - 1] < rmin) i1--; if ((i1 - i0) * adim < Lmin * 0.8 || Math.max(...r) < tepe) return false;
    koy(yol.slice(i0, i1), r.slice(i0, i1), l); sayi++;
    for (const s of [0.25, 0.5, 0.75]) { const i = i0 + Math.floor((i1 - i0) * s), q = yol[i], nn = N(q), y = V.x(nn, V.birim(V.c(yol[Math.min(n - 1, i + 1)], yol[Math.max(0, i - 1)]))); for (const e of [1, -1]) sira.push(V.t(q, V.k(y, e * (r[i] + M.kaburga(q) + W0 * 0.95)))); } return true;
  };
  const nokta = []; { const { n: [nx, ny, nz], h, o } = I; for (let k = 4; k < nz - 1; k += 2) for (let j = 1; j < ny - 1; j += 2) for (let i = 3; i < nx - 1; i += 2) { const q = (k * ny + j) * nx + i; if (Math.abs(D0[q]) < h) nokta.push([o[0] + i * h, o[1] + j * h, o[2] + k * h]); } for (let i = nokta.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [nokta[i], nokta[j]] = [nokta[j], nokta[i]]; } }
  // serpme kıvrımlar: boş ve düzce kalan yerlere, dönüşü sırayla değişir
  if (M.serp) { let say = 0; for (const q of nokta) { if (say >= M.serp.n) break; const RR = M.serp.R[0] + (M.serp.R[1] - M.serp.R[0]) * R(); if (q[0] < RR + 2.4 || M.kapali(q) > -RR - 1 || T.uzak(...q, 4) < 4 || M.serp.dis?.(q)) continue; const n = N(q), e1 = V.dik([0, 0.3, 1], n), e2 = V.x(n, e1); let uy = true; for (let i = 0; i < 8 && uy; i++) { const a = (i * Math.PI) / 4, u = in_(V.t(q, V.t(V.k(e1, Math.cos(a) * RR), V.k(e2, Math.sin(a) * RR)))); if (V.n(N(u), n) < 0.6 || T.uzak(...u, 4) < 2.6 || V.b(V.c(u, q)) < RR * 0.8) uy = false; } if (!uy) continue; kivrim(in_(q), { gor: "yan", R: RR, tur: 1.05 + 0.2 * R(), yon: say % 2 ? 1 : -1, aci: R() * 360, en: 1.4, gobek: 1.9, kuyruk: 13 }); say++; } console.log("serpme kıvrım", say); }
  const tara = (l, kap, ayar, adet = nokta.length) => { for (let i = 0; i < adet; i++) { if (dene(nokta[i], l, kap, ayar)) while (sira.length) dene(sira.shift(), l, kap, ayar); } };
  const kD = (p) => M.kapali(p), kK = (p) => Math.max(M.kor(p), -M.kapali(p) + 0.4);
  if (M.volut?.length) for (let i = 0; i < delik.length; i += 4 * 12) sira.push(...[1, -1].map((e) => { const q = delik.slice(i, i + 3), nn = N(q), y = V.x(nn, yonu(q, nn)); return V.t(q, V.k(y, e * (M.kaburga(q) + 3))); })); { const a = { Lmin: 9, tepe: 1.2 }; while (sira.length) dene(sira.shift(), delik, kD, a); }
  tara(delik, kD, { Lmin: 9, tepe: 1.2 }); const s1 = sayi; tara(delik, kD, { Lmin: 5, tepe: 0.95, olcek: 0.8 }); const s2 = sayi; const s3 = sayi;
  tara(kor, kK, { Lmin: 6, tepe: 0.7, olcek: 0.62, rmin: 0.32 });
  console.log("açıklık", s1, "+", s2 - s1, "+", s3 - s2, "kör", sayi - s3);
  // kaburga üstü ince kanallar: açıklıklardan uzak kalan geniş yerlere
  if (M.kanal) { const K = new Torba(); for (const q of nokta) { let p = in_(q); const ac = (p) => Math.min(T.uzak(...p, 4), K.uzak(...p, 4) - 0.2, M.kapali(p) > 0 ? -1 : 4); if (ac(p) < M.kanal) continue; const yol = [p]; for (const s of [1, -1]) { let u = p; for (let i = 0; i < 34; i++) { const n = N(u); u = in_(V.t(u, V.k(yonu(u, n), s * 0.4))); if (ac(u) < M.kanal * 0.8 || u[0] < 0.2) break; s > 0 ? yol.push(u) : yol.unshift(u); } } if (yol.length < 8) continue; yol.forEach((u, i) => { const r = 0.55 * Math.sin((Math.PI * (i + 1)) / (yol.length + 1)) ** 0.6; const n = N(u); let w = u; for (let j = 0; j < 8; j++) w = V.c(w, V.k(n, ft(...w) * 0.8)); if (Math.abs(ft(...w)) > 0.25 || V.b(V.c(w, u)) > 0.5) return; K.ekle(...w, r); kanal.push(...w, r); }); } }
  return { delik: Float32Array.from(delik), kor: Float32Array.from(kor), kanal: Float32Array.from(kanal) };
}
/** Köşesi yuvarlatılmış kesişim */
const rmax = (a, b, r) => { const u = Math.max(a + r, 0), v = Math.max(b + r, 0); return Math.min(Math.max(a, b), -r) + Math.sqrt(u * u + v * v); };
/** İşçideki alan: oyulmuş kabuk */
export function oyaAlani(W, ek, H) {
  const D0 = new Float32Array(ek.D0), D = new Float32Array(ek.D), f = oku(D0, W), ft = oku(D, W), M = H.motif, T = [ek.delik, ek.kor, ek.kanal].map((l) => { const t = new Torba(); for (let i = 0; i < l.length; i += 4) t.ekle(l[i], l[i + 1], l[i + 2], l[i + 3]); return t; }), KAL = M.kalinlik ?? 3.4, KD = M.korDerin ?? 1.1;
  return [{ g: 1.6, bant: 7, f: (x, y, z) => { if (z < 0) return -z;
    const d = ft(x, y, z); if (d > 1.5) return d; const d0 = f(x, y, z), oy = M.oyuk(x, y, z), ic = Math.max(d0 + KAL, oy); // ic < 0: boşluk
    let s = rmax(d, -ic, 0.6);
    if (ic < -1.5) return -ic;
    let qx = x, qy = y, qz = z, u = d0; for (let i = 0; i < 2 && Math.abs(u) > 0.05; i++) { const g = eg(f, qx, qy, qz, 0.9); qx -= g[0] * u; qy -= g[1] * u; qz -= g[2] * u; u = f(qx, qy, qz); }
    const o = Math.max(T[0].uzak(Math.abs(qx), qy, qz, 4), d0 - (M.ust ?? 6), -(d0 + KAL + 2.4)); // delik yalnız kabuk boyunca
    if (o < 3) { s = rmax(d, -ic, 0.9); s = Math.max(rmax(d, -o, 1.35), rmax(-ic, -o, 0.8), s); }
    const k = Math.max(T[1].uzak(Math.abs(qx), qy, qz, 4), d0 - 2.4); if (k < 2) s = rmax(s, -Math.max(k, -(d + KD)), 0.25);
    if (d > -2) { const c = T[2].uzak(Math.abs(x), y, z, 3); if (c < 2) s = Math.max(s, -c); }
    return s;
  } }];
}
/** Bağlı olmayan katı adaları ve kapalı boşlukları temizler (6 komşu) */
export function temizle(I) {
  const { A, nx, ny, nz } = I, kat = nx * ny, N = A.length, E = new Int32Array(N), adim = [1, -1, nx, -nx, kat, -kat], kuyruk = new Int32Array(N); let no = 0; const boy = [0];
  for (let b = 0; b < N; b++) { if (E[b]) continue; const s = A[b] < 0; no++; let u = 0, w = 0; kuyruk[w++] = b; E[b] = no; while (u < w) { const q = kuyruk[u++], x = q % nx; for (let e = 0; e < 6; e++) { if ((e === 0 && x === nx - 1) || (e === 1 && x === 0)) continue; const r = q + adim[e]; if (r < 0 || r >= N || E[r] || A[r] < 0 !== s) continue; E[r] = no; kuyruk[w++] = r; } } boy.push(s ? w : -w); }
  const kati = boy.reduce((m, v, i) => (v > boy[m] ? i : m), 0), hava = E[0]; let ada = 0, oda = 0, hacim = 0; boy.forEach((v, i) => { if (v > 0 && i !== kati) { ada++; hacim += v; } if (v < 0 && i !== hava) oda++; });
  for (let i = 0; i < N; i++) if (E[i] !== kati && E[i] !== hava) A[i] = A[i] < 0 ? 0.05 : -0.05;
  return { ada, oda, hacim: hacim * I.h ** 3 };
}
/** Çapraz dokunan hücreleri doldurur: yüzey her yerde çokkatlı (manifold) çıkar */
export function capraz({ A, nx, ny, nz, h }) {
  const esik = 6 * h;
  const kat = nx * ny, C = [[1, nx], [1, kat], [nx, kat]], D8 = [0, 1, nx, nx + 1, kat, kat + 1, kat + nx, kat + nx + 1]; let say = 0;
  for (let tur = 0; tur < 30; tur++) { let n = 0;
    for (let k = 1; k < nz - 2; k++) for (let j = 1; j < ny - 2; j++) for (let i = 1, q = k * kat + j * nx + 1; i < nx - 2; i++, q++) {
      if (A[q] > esik || A[q] < -esik) continue; for (const [a, b] of C) { const s = A[q] < 0; if (s !== A[q + a + b] < 0 || s === A[q + a] < 0 || s === A[q + b] < 0) continue; const [u, w] = s ? [q + a, q + b] : [q, q + a + b]; A[A[u] < A[w] ? u : w] = -0.03; n++; }
      if (A[q] > esik || A[q] < -esik) continue; let ic = 0; for (let e = 0; e < 8; e++) if (A[q + D8[e]] < 0) ic |= 1 << e;
      for (let e = 0; e < 4; e++) { const m = (1 << e) | (1 << (7 - e)); if (ic === m || ic === 255 - m) { let en = -1; for (let f = 0; f < 8; f++) if (!(ic & (1 << f)) && (en < 0 || A[q + D8[f]] < A[q + D8[en]])) en = f; A[q + D8[en]] = -0.03; n++; } }
    } say += n; if (!n) break; }
  return say;
}
export function stlYaz(yol, { v, t }) { const n = t.length / 3, b = Buffer.alloc(84 + n * 50); b.writeUInt32LE(n, 80); for (let i = 0; i < n; i++) { const p = [0, 1, 2].map((k) => [0, 1, 2].map((e) => v[t[i * 3 + k] * 3 + e])), m = V.birim(V.x(V.c(p[1], p[0]), V.c(p[2], p[0]))); [m, ...p].flat().forEach((s, k) => b.writeFloatLE(s, 84 + i * 50 + k * 4)); } writeFileSync(yol, b); }

/** Ham sıkışık biçim (scripts/orgu-kodla.mjs "kedi" girdisi) */
export function hamYaz(yol, { v, t }) { const n = v.length / 3, mn = [1e9, 1e9, 1e9], d = [-1e9, -1e9, -1e9]; v.forEach((x, i) => { mn[i % 3] = Math.min(mn[i % 3], x); d[i % 3] = Math.max(d[i % 3], x); }); for (let k = 0; k < 3; k++) d[k] -= mn[k]; writeFileSync(yol, Buffer.concat([Buffer.from(Uint32Array.of(n, t.length / 3).buffer), Buffer.from(Float32Array.from([...mn, ...d]).buffer), Buffer.from(Uint16Array.from(v, (x, i) => Math.round(((x - mn[i % 3]) / d[i % 3]) * 65535)).buffer), Buffer.alloc(n & 1 ? 2 : 0), Buffer.from(t.slice().buffer)])); }
/** En büyük kabuğu alır (iç boş cepler dolar), seyreltir, boyu tam 150 mm yapar */
export function sadelestir(W, m, hedef, boy = 150) {
  const k = Y.kati(W, m).decompose().sort((a, b) => b.volume() - a.volume())[0], a = Y.agdan(k), bb = k.boundingBox(), z = boy / (bb.max[2] - bb.min[2]), orta = (bb.min[1] + bb.max[1]) / 2;
  const g = seyrelt(a.v, a.t, hedef), d = Y.kati(W, g); for (let i = 0; i < g.v.length; i += 3) { g.v[i] *= z; g.v[i + 1] = (g.v[i + 1] - orta) * z; g.v[i + 2] = Math.max(0, (g.v[i + 2] - bb.min[2]) * z); if (g.v[i + 2] < 0.06) g.v[i + 2] = 0; }
  return { g, z, orta, not: `ölçek ${z.toFixed(3)} hacim farkı ${(100 * (1 - d.volume() / k.volume())).toFixed(2)}%` };
}
export async function oy({ H, ad, cikti, h, n, o, doldur, ekle, aynala, sure, w }) {
  const I = { n, h, o }; const [D0, D] = await doldur("./asama.mjs", 2, { asama: "govde" }, 6); console.log("gövde", sure());
  const S = dizilim(D0, D, I, H.motif, H.motif.tohum); console.log("dizilim", sure());
  const [F] = await doldur("./asama.mjs", 1, { asama: "oya", D0: D0.buffer, D: D.buffer, ...S }); console.log("oyma", sure());
  const B = await ekle(aynala(F)); console.log("temizlik", JSON.stringify(temizle(B)), "çapraz", capraz(B), sure()); const m = Y.yuzey(B); console.log("ham üçgen", m.t.length / 3, sure());
  const { default: Module } = await import("../../public/tasarim-araclari/_adjy/vendor/manifold-3.5.5/manifold.js"), W = await Module(); W.setup();
  Y.yumusat(m, () => 9, 1, 2, 0, -0.53); for (let i = 2; i < m.v.length; i += 3) if (m.v[i] < 0.45 * h) m.v[i] = 0;
  const { g, not, z: olcek, orta } = sadelestir(W, m, H.motif.ucgen ?? 180000), M1 = Y.kati(W, g), p = M1.decompose().sort((a, b) => b.volume() - a.volume()), bb = p[0].boundingBox();
  console.log(String(M1.status()), not, "kabuk", p.length, "üçgen", g.t.length / 3, "hacim", p[0].volume().toFixed(0), "kutu", bb.min.map((x, i) => (bb.max[i] - x).toFixed(1)).join("×"), sure());
  const yuz = { c: H.yuz.c.map((q, i) => +((i === 1 ? q - orta : q) * olcek).toFixed(2)), en: +(H.yuz.en * olcek).toFixed(1) }; stlYaz(`${cikti}/${ad}.stl`, g); hamYaz(`${cikti}/${ad}.ham`, g); writeFileSync(`${cikti}/${ad}.json`, JSON.stringify({ yuz }));
  const G = ["on", "capraz", "yan", "arka", "yuz", "yuzcap", "yuzyan", "ust"]; await dizi(`${cikti}/${ad}.png`, w, G.map((s) => goruntu(g, bakis(s, yuz), w)), 4); console.log("çizim", sure());
}
