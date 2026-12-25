/* ==========================================================================
   YONTU — HIZLI SDF ÇEKİRDEĞİ (DOM'suz; tarayıcı, Web Worker ve Node)

   Organik biçimler işaretli uzaklık alanı (içeride negatif) olarak kurulur.
   Alan bir işlem listesidir; blok blok (8³ hücre) örneklenir ve her blokta
   yalnız o bloğa değen işlemler hesaplanır. Yüzey, tabloları burada üretilen
   yürüyen küplerle çıkar: köşeler kenar sırasıyla paylaşıldığı için ağ her
   zaman kapalı ve tek yönlüdür.

   İki baskı süzgeci (yükselme ekseni ızgaranın Z'si):
     kirp   sarkan yeri 45°'ye kadar kısaltır   (dış yüzeyler)
     doldur sarkan yerin altını 45° ile doldurur (bacak arası, çene altı)
   ========================================================================== */
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const yum = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const kar = (a, b, t) => a + (b - a) * t;
export const RAD = Math.PI / 180;
export const smin = (a, b, k) => {
  if (k <= 0) return a < b ? a : b;
  const h = k - Math.abs(a - b);
  return h > 0 ? (a < b ? a : b) - (h * h) / (4 * k) : a < b ? a : b;
};
export const smax = (a, b, k) => -smin(-a, -b, k);
export const birim = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// ---------------------------------------------------------------- EĞRİ
/** [x, y] düğümlerinden taşmasız (monoton) kübik eğri; sık tabloya çevrilir */
export function egri(dugum, n = 256) {
  const N = dugum.length, x = dugum.map((d) => d[0]), y = dugum.map((d) => d[1]);
  const m = new Array(N).fill(0), s = [];
  for (let i = 0; i + 1 < N; i++) s.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  for (let i = 1; i + 1 < N; i++) m[i] = s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]);
  m[0] = s[0] || 0; m[N - 1] = s[N - 2] || 0;
  const T = new Float64Array(n + 2), x0 = x[0], ol = n / (x[N - 1] - x0);
  let i = 0;
  for (let q = 0; q <= n; q++) {
    const u = x0 + q / ol;
    while (i < N - 2 && u > x[i + 1]) i++;
    const h = x[i + 1] - x[i], t = clamp((u - x[i]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
    T[q] = (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * y[i + 1] + (t3 - t2) * h * m[i + 1];
  }
  T[n + 1] = T[n];
  return (u) => {
    const q = clamp((u - x0) * ol, 0, n), k = q | 0;
    return T[k] + (T[k + 1] - T[k]) * (q - k);
  };
}

// ---------------------------------------------------------------- İLKELLER
export const kure = (c, r) => (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;

/** Döndürülebilir elipsoit; u ana eksen, yard yaklaşık üst yön */
export function elipsoit(c, r, u = [1, 0, 0], yard = [0, 0, 1]) {
  const a = birim(u), b = birim(capraz(yard, a)), e = capraz(a, b);
  return (x, y, z) => {
    const dx = x - c[0], dy = y - c[1], dz = z - c[2];
    const p = (dx * a[0] + dy * a[1] + dz * a[2]) / r[0], q = (dx * b[0] + dy * b[1] + dz * b[2]) / r[1], s = (dx * e[0] + dy * e[1] + dz * e[2]) / r[2];
    const k0 = Math.hypot(p, q, s), k1 = Math.hypot(p / r[0], q / r[1], s / r[2]) || 1e-9;
    return (k0 * (k0 - 1)) / k1;
  };
}

/** Yuvarlak uçlu koni: a'da r1, b'de r2 */
export function koni(a, b, r1, r2) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const l2 = bx * bx + by * by + bz * bz || 1e-9, rr = r1 - r2, a2 = Math.max(1e-9, l2 - rr * rr), il2 = 1 / l2;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const yy = px * bx + py * by + pz * bz, zz = yy - l2;
    const qx = px * l2 - bx * yy, qy = py * l2 - by * yy, qz = pz * l2 - bz * yy;
    const x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
  };
}

/** Koni zinciri: [x, y, z, r] noktaları; iç eklemler yumuşak */
export function zincir(P, k = 0.8) {
  const f = [];
  for (let i = 0; i + 1 < P.length; i++) f.push(koni(P[i], P[i + 1], P[i][3], P[i + 1][3]));
  return (x, y, z) => { let d = 1e3; for (const g of f) d = smin(d, g(x, y, z), k); return d; };
}

/** Yarıçapı değişen boru: [x, y, z, r] noktaları, düz birleşim (hızlı; pürüzsüz eğri için yolNokta ile sık örnekle) */
export function boru(P) {
  const n = P.length - 1, T = new Float64Array(n * 9);
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[i + 1], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2];
    T.set([a[0], a[1], a[2], x, y, z, 1 / (x * x + y * y + z * z || 1e-9), a[3], b[3] - a[3]], i * 9);
  }
  return (x, y, z) => {
    let d = 1e9;
    for (let o = 0; o < T.length; o += 9) {
      const px = x - T[o], py = y - T[o + 1], pz = z - T[o + 2];
      let t = (px * T[o + 3] + py * T[o + 4] + pz * T[o + 5]) * T[o + 6];
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = px - T[o + 3] * t, qy = py - T[o + 4] * t, qz = pz - T[o + 5] * t, e = Math.sqrt(qx * qx + qy * qy + qz * qz) - T[o + 7] - T[o + 8] * t;
      if (e < d) d = e;
    }
    return d;
  };
}

/** Eğri boyunca yumuşak örneklenmiş zincir noktaları (Catmull-Rom; dördüncü bileşen yarıçap) */
export function yolNokta(P, n) {
  const c = [];
  for (let i = 0; i <= n; i++) {
    const q = (i / n) * (P.length - 1), j = Math.min(P.length - 2, Math.floor(q)), t = q - j;
    const a = P[Math.max(0, j - 1)], b = P[j], d = P[j + 1], e = P[Math.min(P.length - 1, j + 2)];
    c.push(b.map((_, s) => 0.5 * (2 * b[s] + (d[s] - a[s]) * t + (2 * a[s] - 5 * b[s] + 4 * d[s] - e[s]) * t * t + (3 * b[s] - a[s] - 3 * d[s] + e[s]) * t * t * t)));
  }
  return c;
}

/**
 * İki yarıçaplı süper elipse uzaklık. kare: 0 elips … 1 köşesi dolgun (üs 4).
 * Üs almadan, 2 ve 4 normlarının karışımıyla.
 */
export function kesitUzak(p, q, ra, rb, kare) {
  const a = Math.abs(p) / ra, b = Math.abs(q) / rb, a2 = a * a, b2 = b * b, k2 = Math.sqrt(a2 + b2);
  if (k2 < 1e-4) return -Math.min(ra, rb);
  let k = k2, gx = a / k2, gy = b / k2;
  if (kare > 0) {
    const k4 = Math.sqrt(Math.sqrt(a2 * a2 + b2 * b2)), c = 1 / (k4 * k4 * k4);
    k += (k4 - k2) * kare; gx += (a2 * a * c - gx) * kare; gy += (b2 * b * c - gy) * kare;
  }
  gx /= ra; gy /= rb;
  return (k - 1) / Math.sqrt(gx * gx + gy * gy);
}

/**
 * Boylam gövdesi: u ekseni boyunca kesiti değişen süper elips. Kesitin
 * orta çizgisi c(u), üstü ust(u), altı alt(u), yarı genişliği en(u),
 * dolgunluğu kare(u) 0–1. Uçlar [u0, u1] arasında yuvarlak kapanır (uc).
 */
export function boylam({ u0, u1, c, ust, alt, en, kare = () => 0, uc = 4 }) {
  return (u, y, v) => {
    const q = clamp(u, u0, u1), h = v - c(q);
    return smax(kesitUzak(y, h, en(q), h > 0 ? ust(q) : alt(q), kare(q)), Math.max(u0 - u, u - u1), uc);
  };
}

/** İşlem listesini tek alana çevirir: ["ek"|"cik"|"kes", f, k] ya da ["sekil", (d,x,y,z)=>d'] */
export function bilesik(L) {
  return (x, y, z) => {
    let d = 1e3;
    for (const o of L) {
      if (o[0] === "ek") d = smin(d, o[1](x, y, z), o[2]);
      else if (o[0] === "cik") d = smax(d, -o[1](x, y, z), o[2]);
      else if (o[0] === "kes") d = smax(d, o[1](x, y, z), o[2]);
      else d = o[1](d, x, y, z);
    }
    return d;
  };
}

// ---------------------------------------------------------------- ÖRNEKLEME
const B = 8;
/**
 * @param L     işlem listesi. "sekil" işlemi [ad, f, oynama, bolge?]: yüzeyi en çok oynama mm
 *              oynatır; bolge(x, y, z) yanlışsa o noktanın çevresinde etkisizdir
 * @param kutu  [x0, y0, z0, x1, y1, z1]; z0 düzlemi tabladır (altı boş sayılır)
 * @param h     hücre (mm)
 * @param don   isteğe bağlı (x,y,z) → alan koordinatı [X,Y,Z] (baskı duruşu)
 */
export function ornekle(L, kutu, h, don = null) {
  const [x0, y0, z0] = kutu;
  const say = (a, b) => Math.ceil((b - a) / h / B) * B + 1;
  const nx = say(x0, kutu[3]), ny = say(y0, kutu[4]), nz = say(z0, kutu[5]), kat = nx * ny;
  const A = new Float32Array(kat * nz), deger = new Float64Array(L.length);
  // Bloktaki (kenar n hücre) etkin işlemler; yüzey uzaktaysa blok tek değerle dolar
  function blok(liste, bi, bj, bk, n) {
    const R = (n / 2) * h * 1.7321 * 1.25;
    let X = x0 + (bi + n / 2) * h, Y = y0 + (bj + n / 2) * h, Z = z0 + (bk + n / 2) * h;
    if (don) [X, Y, Z] = don(X, Y, Z);
    let d = 1e3, oyna = 0;
    for (let q = 0; q < liste.length; q++) {
      const o = liste[q];
      if (o[0] === "sekil") { deger[q] = !o[3] || o[3](X, Y, Z, R) ? 1 : 0; if (deger[q] && o[2] > oyna) oyna = o[2]; continue; }
      const v = o[1](X, Y, Z);
      deger[q] = v;
      d = o[0] === "ek" ? smin(d, v, o[2]) : o[0] === "cik" ? smax(d, -v, o[2]) : smax(d, v, o[2]);
    }
    const pay = R + 1.8 * h + oyna;
    const iu = bi + n >= nx - 1 ? n + 1 : n, ju = bj + n >= ny - 1 ? n + 1 : n, ku = bk + n >= nz - 1 ? n + 1 : n;
    if (d > pay || d < -pay) {
      for (let k = 0; k < ku; k++) for (let j = 0; j < ju; j++) { const b = (bk + k) * kat + (bj + j) * nx + bi; A.fill(d, b, b + iu); }
      return;
    }
    const akt = [];
    for (let q = 0; q < liste.length; q++) {
      const o = liste[q];
      if (o[0] === "sekil" ? deger[q] : o[0] === "kes" ? deger[q] > -(pay + o[2]) : deger[q] < pay + o[2]) akt.push(o);
    }
    if (n === B) {
      for (let k = 0; k < B; k += 4) for (let j = 0; j < B; j += 4) for (let i = 0; i < B; i += 4) blok(akt, bi + i, bj + j, bk + k, 4);
      return;
    }
    const N = akt.length, tur = akt.map((o) => (o[0] === "ek" ? 0 : o[0] === "cik" ? 1 : o[0] === "kes" ? 2 : 3)), F = akt.map((o) => o[1]), K = akt.map((o) => o[2]);
    for (let k = 0; k < ku; k++) for (let j = 0; j < ju; j++) {
      let b = (bk + k) * kat + (bj + j) * nx + bi;
      const yy = y0 + (bj + j) * h, zz = z0 + (bk + k) * h;
      for (let i = 0; i < iu; i++, b++) {
        let x = x0 + (bi + i) * h, y = yy, z = zz;
        if (don) [x, y, z] = don(x, y, z);
        let e = 1e3;
        for (let q = 0; q < N; q++) {
          const t = tur[q];
          if (t === 0) e = smin(e, F[q](x, y, z), K[q]);
          else if (t === 1) e = smax(e, -F[q](x, y, z), K[q]);
          else if (t === 2) e = smax(e, F[q](x, y, z), K[q]);
          else if (e < 6 && e > -6) e = F[q](e, x, y, z);
        }
        A[b] = e;
      }
    }
  }
  for (let bk = 0; bk < nz - 1; bk += B) for (let bj = 0; bj < ny - 1; bj += B) for (let bi = 0; bi < nx - 1; bi += B) blok(L, bi, bj, bk, B);
  return { A, nx, ny, nz, x0, y0, z0, h };
}

/** Kapalı ağın hacmi, mm³ */
export function agHacmi({ pos: V, idx: T }) {
  let v = 0;
  for (let i = 0; i < T.length; i += 3) {
    const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3;
    v += V[a] * (V[b + 1] * V[c + 2] - V[b + 2] * V[c + 1]) - V[a + 1] * (V[b] * V[c + 2] - V[b + 2] * V[c]) + V[a + 2] * (V[b] * V[c + 1] - V[b + 1] * V[c]);
  }
  return v / 6;
}

// ---------------------------------------------------------------- BASKI SÜZGEÇLERİ
const YON = [...Array(12)].map((_, i) => [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]);
/** Yan komşuluktaki en küçük (isaret = 1) ya da en büyük (−1) değer */
function cevre(A, o, i, j, nx, ny, r, isaret) {
  let m = isaret * A[o + j * nx + i];
  for (const [a, b] of YON) {
    const fx = i + a * r, fy = j + b * r;
    if (fx < 0 || fy < 0 || fx > nx - 1.001 || fy > ny - 1.001) continue;
    const ii = fx | 0, jj = fy | 0, u = fx - ii, v = fy - jj, q = o + jj * nx + ii;
    const d = isaret * ((A[q] * (1 - u) + A[q + 1] * u) * (1 - v) + (A[q + nx] * (1 - u) + A[q + nx + 1] * u) * v);
    if (d < m) m = d;
  }
  return isaret * m;
}
/** Sarkan yeri keser: bir katman, altındakinin egim × h genişletilmişini aşamaz */
export function kirp(I, egim = 1, izinliZ = 0) {
  const { A, nx, ny, nz, h } = I, kat = nx * ny;
  for (let k = 1; k < nz; k++) {
    if (k * h <= izinliZ) continue;
    const o = k * kat, a = o - kat;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = o + j * nx + i;
      if (A[q] > h * 1.5 || A[q - kat] < 0) continue;
      const s = cevre(A, a, i, j, nx, ny, egim, 1);
      if (s > A[q]) A[q] = s;
    }
  }
  return I;
}
/** Sarkan yerin altını doldurur (yukarıdan aşağı) */
export function doldur(I, egim = 1) {
  const { A, nx, ny, nz, h } = I, kat = nx * ny;
  for (let k = nz - 2; k >= 0; k--) {
    const o = k * kat, a = o + kat;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = o + j * nx + i;
      if (A[q] < -h * 1.5 || A[q + kat] > 0) continue;
      const s = cevre(A, a, i, j, nx, ny, egim, -1);
      if (s < A[q]) A[q] = s;
    }
  }
  return I;
}

// ---------------------------------------------------------------- YÜRÜYEN KÜPLER
// Köşe bitleri: x=1, y=2, z=4. Kenar 0-3 x yönlü, 4-7 y, 8-11 z.
const KENAR = [];
for (let e = 0; e < 3; e++) for (let c = 0; c < 8; c++) if (!(c & (1 << e))) KENAR.push([c, c | (1 << e), e]);
const TABLO = (() => {
  // Yüzler: köşeler dışarıdan bakınca saatin tersine
  const yuz = [];
  for (let e = 0; e < 3; e++) for (const s of [0, 1]) {
    const a = (e + 1) % 3, b = (e + 2) % 3, t = s << e, d = [t, t | (1 << a), t | (1 << a) | (1 << b), t | (1 << b)];
    yuz.push(s ? d : d.reverse());
  }
  const kn = (p, q) => KENAR.findIndex((k) => (k[0] === p && k[1] === q) || (k[0] === q && k[1] === p));
  const T = [];
  for (let c = 0; c < 256; c++) {
    const ic = (p) => (c >> p) & 1, sonraki = {};
    for (const d of yuz) {
      // Yüzde içeriden dışarıya geçen kenardan, bir önceki dışarıdan içeriye geçene bağ:
      // iki köşesi çapraz içeride olan yüzde içtekiler ayrı kalır (iki komşu hücrede de aynı)
      for (let i = 0; i < 4; i++) {
        const p = d[i], q = d[(i + 1) % 4];
        if (ic(p) && !ic(q)) {
          let g = i;
          while (ic(d[g])) g = (g + 3) % 4;
          sonraki[kn(p, q)] = kn(d[g], d[(g + 1) % 4]);
        }
      }
    }
    const uc = [], gor = new Set();
    for (const b of Object.keys(sonraki).map(Number)) {
      if (gor.has(b)) continue;
      const l = [];
      for (let e = b; !gor.has(e); e = sonraki[e]) { gor.add(e); l.push(e); }
      for (let i = 1; i + 1 < l.length; i++) uc.push(l[0], l[i], l[i + 1]);
    }
    T.push(uc);
  }
  return T;
})();

/** Izgaradan kapalı ağ: { pos, idx }. Tabla düzlemi (k = 0) dümdüz kapanır. */
export function yuzey(I) {
  const { A, nx, ny, nz, x0, y0, z0, h } = I, kat = nx * ny;
  for (let i = 0; i < A.length; i++) if (A[i] >= 0 && A[i] < 1e-3) A[i] = 1e-3; else if (A[i] < 0 && A[i] > -1e-3) A[i] = -1e-3;
  // kutu kenarı kapalı kalsın
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (i === 0 || j === 0 || i === nx - 1 || j === ny - 1 || k === nz - 1) { const q = k * kat + j * nx + i; if (A[q] < 0) A[q] = 1e-3; }
  const pos = [], idx = [];
  // k = −1 katmanı hep dışarı; kenar noktaları iki katmanlık tamponda
  // no[0]: x kenarı, no[1]: y kenarı (alt ve üst katman), no[2]: z kenarı (tek katman)
  const no = [[0, 1], [0, 1], [0]].map((l) => l.map(() => new Int32Array(kat).fill(-1)));
  let alt = -1;
  const al = (k, q) => (k < 0 ? 1 : A[k * kat + q]);
  const nokta = (i, j, k, e) => {
    const t = no[e][k - alt], s = j * nx + i;
    if (t[s] >= 0) return t[s];
    const a = al(k, j * nx + i), b = e === 0 ? al(k, j * nx + i + 1) : e === 1 ? al(k, (j + 1) * nx + i) : al(k + 1, j * nx + i);
    let u = a / (a - b);
    if (k < 0 && e === 2) u = 1;
    pos.push(x0 + (i + (e === 0 ? u : 0)) * h, y0 + (j + (e === 1 ? u : 0)) * h, z0 + (k + (e === 2 ? u : 0)) * h);
    return (t[s] = pos.length / 3 - 1);
  };
  for (let k = -1; k < nz - 1; k++) {
    if (k >= 0) { alt = k; for (const t of [no[0], no[1]]) { t.reverse(); t[1].fill(-1); } no[2][0].fill(-1); }
    for (let j = 0; j < ny - 1; j++) {
    let q = j * nx;
    for (let i = 0; i < nx - 1; i++, q++) {
      let c = 0;
      const a = k * kat + q, b = a + kat;
      if (k >= 0) { if (A[a] < 0) c |= 1; if (A[a + 1] < 0) c |= 2; if (A[a + nx] < 0) c |= 4; if (A[a + nx + 1] < 0) c |= 8; }
      if (A[b] < 0) c |= 16; if (A[b + 1] < 0) c |= 32; if (A[b + nx] < 0) c |= 64; if (A[b + nx + 1] < 0) c |= 128;
      if (c === 0 || c === 255) continue;
      const T = TABLO[c];
      for (let t = 0; t < T.length; t += 3) {
        const v = [0, 0, 0];
        for (let s = 0; s < 3; s++) { const [p, , e] = KENAR[T[t + s]]; v[s] = nokta(i + (p & 1), j + ((p >> 1) & 1), k + ((p >> 2) & 1), e); }
        idx.push(v[0], v[2], v[1]);
      }
    }
    }
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

/** Ağ → Manifold (G: geo.js) */
export function katiYap(M, ag, tol = 0.02) {
  const m = new M({ numProp: 3, vertProperties: ag.pos, triVerts: ag.idx });
  if (!(tol > 0)) return m;
  const s = m.simplify(tol);
  m.delete();
  return s;
}

/** En büyük kabuk (kopuk kırıntılar atılır) */
export function enBuyuk(m) {
  const p = m.decompose();
  if (p.length < 2) { for (const q of p) q.delete(); return m; }
  p.sort((a, b) => b.volume() - a.volume());
  m.delete();
  for (const q of p.slice(1)) q.delete();
  return p[0];
}
