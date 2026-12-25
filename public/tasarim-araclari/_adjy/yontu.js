/* ==========================================================================
   YONTU — organik biçimler için SDF araçları (DOM'suz; Node ve Web Worker)

   Biçim, işaretli uzaklık alanlarının (içeride negatif) yumuşak bileşimidir.
     izgara()   alanı ızgaraya döker; yüzeyden uzak bloklar kaba geçilir
     doldur()   desteksiz baskı: havadaki tavanın altını 45° ile doldurur
     tasma()    desteksiz baskı: havada kalan taşkını 45° ile keser
     yuzey()    ızgaradan kapalı üçgen ağ (surface nets)
     otur()     köşeleri gerçek alana oturtur (ızgara izi kalmaz)
   Birim mm, Z yukarı.
   ========================================================================== */
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ara = (a, b, t) => a + (b - a) * t;
export const yumusak = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const smin = (a, b, k) => {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const smax = (a, b, k) => -smin(-a, -b, k);

// ---------------------------------------------------------------- İLKELLER: (x, y, z) → uzaklık
export const kure = (cx, cy, cz, r) => (x, y, z) => Math.sqrt((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) - r;

/** Elipsoit; don: [x, y, z] derece (sırayla döner) */
export function elip(c, r, don = [0, 0, 0]) {
  const M = donme(don), [cx, cy, cz] = c, [rx, ry, rz] = r;
  return (x, y, z) => {
    x -= cx; y -= cy; z -= cz;
    const a = (M[0] * x + M[3] * y + M[6] * z) / rx, b = (M[1] * x + M[4] * y + M[7] * z) / ry, g = (M[2] * x + M[5] * y + M[8] * z) / rz;
    const k0 = Math.sqrt(a * a + b * b + g * g);
    const k1 = Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (g / rz) ** 2) || 1e-9;
    return k0 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  };
}
/** Süper elipsoit (n: köşelilik) */
export function superElip(c, r, n = 3, don = [0, 0, 0]) {
  const M = donme(don), [cx, cy, cz] = c, [rx, ry, rz] = r, m = Math.min(rx, ry, rz), R = Math.hypot(rx, ry, rz);
  return (x, y, z) => {
    x -= cx; y -= cy; z -= cz;
    const D = Math.sqrt(x * x + y * y + z * z) - R;
    if (D > 14) return D;
    const a = Math.abs(M[0] * x + M[3] * y + M[6] * z) / rx, b = Math.abs(M[1] * x + M[4] * y + M[7] * z) / ry, g = Math.abs(M[2] * x + M[5] * y + M[8] * z) / rz;
    return ((a ** n + b ** n + g ** n) ** (1 / n) - 1) * m;
  };
}
/** Yuvarlak uçlu koni: a'da ra, b'de rb */
export function koni(a, b, ra, rb) {
  const [ax, ay, az] = a, bx = b[0] - ax, by = b[1] - ay, bz = b[2] - az;
  const l2 = bx * bx + by * by + bz * bz, rr = ra - rb, a2 = l2 - rr * rr, il2 = 1 / l2;
  return (x, y, z) => {
    x -= ax; y -= ay; z -= az;
    const yy = x * bx + y * by + z * bz, zz = yy - l2;
    const X = x * l2 - bx * yy, Y = y * l2 - by * yy, Z = z * l2 - bz * yy;
    const x2 = X * X + Y * Y + Z * Z, y2 = yy * yy * l2, z2 = zz * zz * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - rb;
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - ra;
    return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - ra;
  };
}
/** Koni zinciri: [[x, y, z, r], …]. Uzaktayken (> 14 mm) kapsayan küreye uzaklık döner */
export function zincir(n, k = 0.8) {
  const p = [], K = [];
  const c = [0, 1, 2].map((e) => (Math.min(...n.map((q) => q[e])) + Math.max(...n.map((q) => q[e]))) / 2);
  const R = Math.max(...n.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) + q[3]));
  for (let i = 0; i + 1 < n.length; i++) {
    const [ax, ay, az, ar] = n[i], [bx, by, bz, br] = n[i + 1];
    p.push(koni([ax, ay, az], [bx, by, bz], ar, br));
    K.push((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, Math.hypot(bx - ax, by - ay, bz - az) / 2 + Math.max(ar, br));
  }
  return (x, y, z) => {
    const D = Math.sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) - R;
    if (D > 14) return D;
    let d = 1e3;
    for (let i = 0, j = 0; i < p.length; i++, j += 4) {
      const u = d + k + K[j + 3], X = x - K[j], Y = y - K[j + 1], Z = z - K[j + 2];
      if (u > 0 && X * X + Y * Y + Z * Z > u * u) continue;
      d = smin(d, p[i](x, y, z), k);
    }
    return d;
  };
}
/**
 * Yumuşak eğri boyunca süpürülen yuvarlak kesit: [[x, y, z, r], …] (Catmull-Rom).
 * sz: dikey uzama (kemik gibi yüksek ince kesit için > 1)
 */
export function egri(p, n = 6, sz = 1) {
  const q = [], P = (i) => p[clamp(i, 0, p.length - 1)];
  for (let i = 0; i + 1 < p.length; i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    q.push([0, 1, 2, 3].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3)));
  }
  q.push(p[p.length - 1]);
  if (sz === 1) return zincir(q, 0);
  const f = zincir(q.map(([x, y, z, r]) => [x, y, z / sz, r]), 0);
  return (x, y, z) => f(x, y, z / sz);
}
export const ayna = (f) => (x, y, z) => f(Math.abs(x), y, z);
function donme([a, b, c]) {
  const r = Math.PI / 180, [sa, ca, sb, cb, sc, cc] = [Math.sin(a * r), Math.cos(a * r), Math.sin(b * r), Math.cos(b * r), Math.sin(c * r), Math.cos(c * r)];
  // Rz·Ry·Rx; sütunlar yerel eksenler
  return [cc * cb, cc * sb * sa - sc * ca, cc * sb * ca + sc * sa, sc * cb, sc * sb * sa + cc * ca, sc * sb * ca - cc * sa, -sb, cb * sa, cb * ca];
}

// ---------------------------------------------------------------- IZGARA
/**
 * @param f     (x, y, z) → uzaklık
 * @param kutu  [x0, y0, z0, x1, y1, z1]
 * @param h     aralık (mm)
 * @param g     alanın en büyük eğimi (tam uzaklıkta 1); kaba geçiş payı
 */
export function izgara(f, kutu, h, g = 1.5) {
  const B = 4, n = [0, 1, 2].map((i) => Math.ceil((kutu[i + 3] - kutu[i]) / h / B) * B + 1);
  const [nx, ny, nz] = n, kat = nx * ny, A = new Float32Array(kat * nz), [x0, y0, z0] = kutu;
  const esik = ((B * h * Math.sqrt(3)) / 2) * g + 1.8 * h;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = f(x0 + (i + B / 2 - 0.5) * h, y0 + (j + B / 2 - 0.5) * h, z0 + (k + B / 2 - 0.5) * h);
    const uzak = Math.abs(c) > esik, i1 = Math.min(nx, i + B), j1 = Math.min(ny, j + B), k1 = Math.min(nz, k + B);
    for (let kk = k; kk < k1; kk++) for (let jj = j; jj < j1; jj++) {
      const o = kk * kat + jj * nx;
      for (let ii = i; ii < i1; ii++) A[o + ii] = uzak ? c : f(x0 + ii * h, y0 + jj * h, z0 + kk * h);
    }
  }
  return { A, nx, ny, nz, x0, y0, z0, h };
}

/** Kare uzaklık dönüşümü (Felzenszwalb), 1B */
function dt1(f, n, d, v, z) {
  let k = 0;
  v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s;
    for (;;) { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * (q - p)); if (s > z[k]) break; k--; }
    k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; }
}
/** Bir katmanda f < 0 bölgesine 2B uzaklık (mm); sınır hücre içinde doğrusal ara değerle */
export function katUzaklik(I, k, isaret, D) {
  const { A, nx, ny, h } = I, o = k * nx * ny, n = Math.max(nx, ny), BUYUK = 1e9;
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const s = (q) => isaret * A[o + q];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q = j * nx + i, a = s(q);
    let e = BUYUK;
    if (a <= 0) e = 0;
    else { // komşusu içerideyse sınıra uzaklık
      let m = 2;
      if (i > 0 && s(q - 1) <= 0) m = Math.min(m, a / (a - s(q - 1)));
      if (i < nx - 1 && s(q + 1) <= 0) m = Math.min(m, a / (a - s(q + 1)));
      if (j > 0 && s(q - nx) <= 0) m = Math.min(m, a / (a - s(q - nx)));
      if (j < ny - 1 && s(q + nx) <= 0) m = Math.min(m, a / (a - s(q + nx)));
      if (m < 2) e = m * m;
    }
    D[q] = e;
  }
  for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; i++) f[i] = D[j * nx + i]; dt1(f, nx, d, v, z); for (let i = 0; i < nx; i++) D[j * nx + i] = d[i]; }
  for (let i = 0; i < nx; i++) { for (let j = 0; j < ny; j++) f[j] = D[j * nx + i]; dt1(f, ny, d, v, z); for (let j = 0; j < ny; j++) D[j * nx + i] = Math.sqrt(d[j]) * h; }
}
/** Taşma süzgeci (alttan üste): katman, altındakinin h·e genişletilmişinde kalır; fazlası kesilir */
export function tasma(I, e = 0.95) {
  const { A, nx, ny, nz, h } = I, kat = nx * ny, D = new Float64Array(kat);
  for (let k = 1; k < nz; k++) {
    katUzaklik(I, k - 1, 1, D);
    for (let q = 0, o = k * kat; q < kat; q++) { const s = D[q] - e * h; if (s > A[o + q]) A[o + q] = Math.min(s, 6); }
  }
  return I;
}
/** Dolgu süzgeci (üstten alta): hava, üstündeki havanın h·e genişletilmişinde kalır; tavanın altı dolar */
export function doldur(I, e = 0.95, izin = null) {
  const { A, nx, ny, nz, h, x0, y0, z0 } = I, kat = nx * ny, D = new Float64Array(kat);
  for (let k = nz - 2; k >= 0 && z0 + k * h >= 0; k--) { // tablanın altına inilmez
    katUzaklik(I, k + 1, -1, D);
    for (let q = 0, o = k * kat; q < kat; q++) {
      const s = e * h - D[q];
      if (s < A[o + q] && (!izin || izin(x0 + (q % nx) * h, y0 + ((q / nx) | 0) * h, z0 + k * h))) A[o + q] = Math.max(s, -6);
    }
  }
  return I;
}

// ---------------------------------------------------------------- YÜZEY
/** Surface nets: kapalı ağ { v: Float32Array, t: Uint32Array }. Izgaranın kenarı dışarıda (pozitif) olmalı */
export function yuzey(I) {
  const { A, nx, ny, nz, x0, y0, z0, h } = I, kat = nx * ny;
  const yer = new Int32Array(kat * nz).fill(-1), v = [], t = [];
  const K = [0, 1, nx, nx + 1, kat, kat + 1, kat + nx, kat + nx + 1];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0, q = k * kat + j * nx; i < nx - 1; i++, q++) {
    const s = A[q] < 0;
    if (s === A[q + 1] < 0 && s === A[q + nx] < 0 && s === A[q + nx + 1] < 0 && s === A[q + kat] < 0 && s === A[q + kat + 1] < 0 && s === A[q + kat + nx] < 0 && s === A[q + kat + nx + 1] < 0) continue;
    let X = 0, Y = 0, Z = 0, n = 0;
    for (const [a, b] of E) {
      const p = A[q + K[a]], r = A[q + K[b]];
      if (p < 0 === r < 0) continue;
      const u = p / (p - r);
      X += (a & 1) + ((b & 1) - (a & 1)) * u; Y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * u; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * u; n++;
    }
    yer[q] = v.length / 3;
    v.push(x0 + (i + X / n) * h, y0 + (j + Y / n) * h, z0 + (k + Z / n) * h);
  }
  const dort = (a, b, c, d, ters) => {
    const [p, q, r, s] = [yer[a], yer[b], yer[c], yer[d]];
    // Kısa köşegen
    const L = (m, n) => (v[m * 3] - v[n * 3]) ** 2 + (v[m * 3 + 1] - v[n * 3 + 1]) ** 2 + (v[m * 3 + 2] - v[n * 3 + 2]) ** 2;
    const l = L(p, r) <= L(q, s) ? [p, q, r, p, r, s] : [q, r, s, q, s, p];
    if (!ters) t.push(l[0], l[2], l[1], l[3], l[5], l[4]); else t.push(...l);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1, q = k * kat + j * nx + 1; i < nx - 1; i++, q++) {
    const s = A[q] < 0;
    if (s !== A[q + 1] < 0) dort(q, q - nx, q - nx - kat, q - kat, s);
    if (s !== A[q + nx] < 0) dort(q, q - kat, q - kat - 1, q - 1, s);
    if (s !== A[q + kat] < 0) dort(q, q - 1, q - 1 - nx, q - nx, s);
  }
  return { v: new Float32Array(v), t: new Uint32Array(t) };
}

/** Köşeleri alanın sıfır yüzeyine taşır (en çok s mm); izin(x, y, z) yanlışsa dokunmaz */
export function otur(ag, f, s = 0.6, izin = null, tur = 2) {
  const { v } = ag, e = 0.05;
  for (let i = 0; i < v.length; i += 3) {
    let [x, y, z] = [v[i], v[i + 1], v[i + 2]];
    if (izin && !izin(x, y, z)) continue;
    const X = x, Y = y, Z = z;
    for (let n = 0; n < tur; n++) {
      const d = f(x, y, z), gx = (f(x + e, y, z) - d) / e, gy = (f(x, y + e, z) - d) / e, gz = (f(x, y, z + e) - d) / e;
      const g2 = gx * gx + gy * gy + gz * gz || 1;
      x -= (d * gx) / g2; y -= (d * gy) / g2; z -= (d * gz) / g2;
    }
    if (Math.hypot(x - X, y - Y, z - Z) > s) continue;
    v[i] = x; v[i + 1] = y; v[i + 2] = z;
  }
  return ag;
}

/** Köşe komşulukları (CSR) */
function komsu(ag) {
  const n = ag.v.length / 3, { t } = ag, say = new Uint32Array(n + 1);
  for (const q of t) say[q + 1]++;
  for (let i = 1; i <= n; i++) say[i] += say[i - 1];
  const dolu = say.slice(), k = new Uint32Array(t.length); // kapalı ağda her üçgen köşesi bir sonraki köşeyi verir
  for (let i = 0; i < t.length; i += 3) for (let e = 0; e < 3; e++) k[dolu[t[i + e]]++] = t[i + ((e + 1) % 3)];
  return { say, k };
}
/** Süzgecin değiştirdiği yerleri düzler (Taubin; mu = 0: yalın Laplace); f: gerçek alan, esik: bundan çok sapan köşe süzülmüş sayılır */
export function yumusat(ag, f, esik, tur = 10, halka = 1, mu = -0.52) {
  const { v } = ag, n = v.length / 3, { say, k } = komsu(ag);
  let m = new Uint8Array(n);
  for (let i = 0; i < n; i++) m[i] = v[i * 3 + 2] > 0.3 && Math.abs(f(v[i * 3], v[i * 3 + 1], v[i * 3 + 2])) > esik ? 1 : 0;
  for (let h = 0; h < halka; h++) { const y = m.slice(); for (let i = 0; i < n; i++) if (m[i]) for (let q = say[i]; q < say[i + 1]; q++) if (v[k[q] * 3 + 2] > 0.3) y[k[q]] = 1; m = y; }
  const w = new Float32Array(v.length);
  for (let s = 0; s < tur * 2; s++) {
    const l = s % 2 ? mu : 0.5;
    w.set(v);
    for (let i = 0; i < n; i++) {
      if (!m[i]) continue;
      const a = say[i], b = say[i + 1];
      for (let e = 0; e < 3; e++) { let o = 0; for (let q = a; q < b; q++) o += w[k[q] * 3 + e]; v[i * 3 + e] = w[i * 3 + e] + l * (o / (b - a) - w[i * 3 + e]); }
    }
  }
  return ag;
}

/** Ağ → Manifold; w: geoHazir()'ın döndürdüğü wasm */
export function kati(w, ag) {
  const m = new w.Mesh({ numProp: 3, vertProperties: ag.v, triVerts: ag.t });
  m.merge();
  return new w.Manifold(m);
}

// ---------------------------------------------------------------- DENETİM
/** Desteksiz baskı ölçümü: tabla dışında, açısı sinir'den yatık alt yüzler (alan mm², en kötü açı) */
export function sarkma(ag, sinir = 50) {
  const { v, t } = ag; let zMin = Infinity, alan = 0, kotu = 0, top = 0;
  for (let i = 2; i < v.length; i += 3) zMin = Math.min(zMin, v[i]);
  const yer = [];
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, c] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3];
    const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, L = Math.hypot(nx, ny, nz);
    if (!L) continue;
    top += L / 2;
    if (Math.max(v[a + 2], v[b + 2], v[c + 2]) < zMin + 0.05 || nz >= 0) continue;
    const aci = (Math.asin(Math.min(1, -nz / L)) * 180) / Math.PI; // 0 dik, 90 yatay tavan
    if (aci > sinir) { alan += L / 2; kotu = Math.max(kotu, aci); yer.push([v[a], v[a + 1], v[a + 2], aci, L / 2]); }
  }
  return { alan, kotu, top, yer };
}

// ---------------------------------------------------------------- GÖRÜNÜM VE DOSYA
/**
 * { v, t } → üçgen çorbası { pos, nor }: açısı kosinüsü esik'ten büyük komşu yüzler
 * birlikte yumuşatılır, sert kenarlar kırık kalır (esik 1: tam fasetli)
 */
export function normalli({ v, t }, esik = 0.82) {
  const n = t.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), F = new Float32Array(n), say = new Uint32Array(v.length / 3 + 1);
  for (let i = 0; i < n; i++) { const q = t[i] * 3; pos[i * 3] = v[q]; pos[i * 3 + 1] = v[q + 1]; pos[i * 3 + 2] = v[q + 2]; say[t[i] + 1]++; }
  for (let i = 1; i < say.length; i++) say[i] += say[i - 1];
  const kom = new Uint32Array(n), dolu = say.slice(), L = new Float32Array(n / 3);
  for (let i = 0; i < n; i++) kom[dolu[t[i]]++] = (i / 3) | 0;
  for (let i = 0; i < n; i += 3) {
    const a = i * 3, ux = pos[a + 3] - pos[a], uy = pos[a + 4] - pos[a + 1], uz = pos[a + 5] - pos[a + 2], wx = pos[a + 6] - pos[a], wy = pos[a + 7] - pos[a + 1], wz = pos[a + 8] - pos[a + 2];
    F[i] = uy * wz - uz * wy; F[i + 1] = uz * wx - ux * wz; F[i + 2] = ux * wy - uy * wx;
    L[i / 3] = Math.sqrt(F[i] ** 2 + F[i + 1] ** 2 + F[i + 2] ** 2) || 1;
  }
  for (let i = 0; i < n; i++) {
    const f = (i / 3) | 0, a = F[f * 3], b = F[f * 3 + 1], c = F[f * 3 + 2], l0 = esik * L[f];
    let x = 0, y = 0, z = 0;
    for (let q = say[t[i]]; q < say[t[i] + 1]; q++) {
      const g = kom[q], u = g * 3;
      if (g === f || F[u] * a + F[u + 1] * b + F[u + 2] * c >= l0 * L[g]) { x += F[u]; y += F[u + 1]; z += F[u + 2]; }
    }
    const l = Math.sqrt(x * x + y * y + z * z) || 1;
    nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = z / l;
  }
  return { pos, nor };
}
/** Manifold → { v, t } */
export function agdan(m) {
  const g = m.getMesh(), p = g.numProp;
  if (p === 3) return { v: g.vertProperties, t: g.triVerts };
  const v = new Float32Array((g.vertProperties.length / p) * 3);
  for (let i = 0; i < v.length / 3; i++) for (let e = 0; e < 3; e++) v[i * 3 + e] = g.vertProperties[i * p + e];
  return { v, t: g.triVerts };
}
/** Kapalı ağın hacmi (mm³), alanı (mm²) ve ağırlık merkezi */
export function olc({ v, t }) {
  let V = 0, A = 0, x = 0, y = 0, z = 0;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
    const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, h = (v[a] * nx + v[a + 1] * ny + v[a + 2] * nz) / 6;
    A += Math.sqrt(nx * nx + ny * ny + nz * nz) / 2; V += h;
    x += (h * (v[a] + v[b] + v[c])) / 4; y += (h * (v[a + 1] + v[b + 1] + v[c + 1])) / 4; z += (h * (v[a + 2] + v[b + 2] + v[c + 2])) / 4;
  }
  return { V, A, m: [x / V, y / V, z / V] };
}
/** Sıkıştırılmış ağ (.bin, scripts/yontu-paket.mjs) → { v, t }; ham: açılmış ArrayBuffer */
export function binCoz(ham) {
  const d = new DataView(ham), B = new Uint8Array(ham), n = d.getUint32(0, true), F = d.getUint32(4, true), adim = d.getFloat32(8, true);
  const v = new Float32Array(n * 3), t = new Uint32Array(F * 3);
  let o = 32;
  const oku = () => { let x = 0, k = 0, b; do { b = B[o++]; x |= (b & 127) << k; k += 7; } while (b > 127); return x; };
  for (let e = 0; e < 3; e++) for (let i = 0, s = 0; i < n; i++) { const z = oku(); s += (z >>> 1) ^ -(z & 1); v[i * 3 + e] = s * adim; }
  let M = 32 + d.getUint32(12, true) + d.getUint32(16, true) + d.getUint32(20, true) + d.getUint32(24, true), yeni = 0;
  const kose = () => { const k = oku(); return k ? yeni - k : yeni++; }, y = [];
  for (let i = 0; i < F * 3; i += 3) {
    const a = y.length ? y.pop() : [kose(), kose()], c = kose(), m = B[M++];
    t[i] = a[0]; t[i + 1] = a[1]; t[i + 2] = c;
    if (m & 1) y.push([a[1], a[0]]);
    if (m & 2) y.push([c, a[1]]);
    if (m & 4) y.push([a[0], c]);
  }
  return { v, t };
}
export async function binOku(yol) {
  const r = await fetch(yol);
  if (!r.ok) throw new Error(`${yol}: ${r.status}`);
  return binCoz(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
}
