/* ==========================================================================
   EKLEMLİ EJDERHA — YONTU ARAÇLARI (DOM'suz; Node'da ve Web Worker'da çalışır)

   Kafa ve boğumlar işaretli uzaklık fonksiyonlarının (SDF) yumuşak bileşimi
   olarak tanımlanır; alan ızgarada hesaplanır, desteksiz baskı süzgecinden
   geçer ve manifold-3d levelSet ile kapalı tek kabuğa dönüşür.

   Süzgeç (taşınma): her katman, altındaki süzülmüş katmanın en çok 0,92 × h
   genişletilmişi içinde kalabilir (≈ 43°). Bütün taşkınlar (kaş, burun ucu,
   boynuz, yanak dikeni, karın) kendiliğinden 45°'den dik bir alta döner.
   Tabanda 0,25 mm pah (fil ayağı).

   Alan işareti: içeride negatif (olağan SDF).
   ========================================================================== */
import { G } from "../../_adjy/geo.js";

// ---------------------------------------------------------------- İLKELLER
export const smin = (a, b, k) => {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const smax = (a, b, k) => -smin(-a, -b, k);
const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Eksenleri verilmiş elipsoid (yaklaşık uzaklık): u ana eksen, yard ikinci eksene yardımcı */
export function elipsoid(c, r, u = [1, 0, 0], yard = [0, 0, 1]) {
  const e1 = norm(u);
  const e2 = norm(capraz(yard, e1));
  const e3 = capraz(e1, e2);
  const R = Math.max(r[0], r[1], r[2]);
  return {
    kutu: [c[0] - R, c[1] - R, c[2] - R, c[0] + R, c[1] + R, c[2] + R],
    f: (x, y, z) => {
      const dx = x - c[0], dy = y - c[1], dz = z - c[2];
      const a = (dx * e1[0] + dy * e1[1] + dz * e1[2]) / r[0];
      const b = (dx * e2[0] + dy * e2[1] + dz * e2[2]) / r[1];
      const g = (dx * e3[0] + dy * e3[1] + dz * e3[2]) / r[2];
      const k0 = Math.hypot(a, b, g);
      const k1 = Math.hypot(a / r[0], b / r[1], g / r[2]) || 1e-9;
      return (k0 * (k0 - 1)) / k1;
    },
  };
}

/**
 * Süper elipsoit, eksen hizalı: yarıçaplar r, üsler n (yan-yan / üst).
 * Değer yaklaşık uzaklık: (k − 1) × en küçük yarıçap.
 */
export function superElipsoid(c, r, n = 2.6) {
  const m = Math.min(r[0], r[1], r[2]);
  return {
    kutu: [c[0] - r[0], c[1] - r[1], c[2] - r[2], c[0] + r[0], c[1] + r[1], c[2] + r[2]],
    f: (x, y, z) => {
      const a = Math.abs(x - c[0]) / r[0], b = Math.abs(y - c[1]) / r[1], g = Math.abs(z - c[2]) / r[2];
      const k = (a ** n + b ** n + g ** n) ** (1 / n);
      return (k - 1) * m;
    },
  };
}

/** Yuvarlak koni (iq): a'da r1, b'de r2. sz: Z'de basıklık (yükseklik / genişlik) */
export function koni(a, b, r1, r2, sz = 1) {
  const az = a[2];
  const A = [a[0], a[1], az], B = [b[0], b[1], az + (b[2] - az) / sz];
  const ba = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
  const l2 = ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2] || 1e-9;
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  const R = Math.max(r1, r2);
  return {
    kutu: [Math.min(a[0], b[0]) - R, Math.min(a[1], b[1]) - R, Math.min(a[2], b[2]) - R * sz, Math.max(a[0], b[0]) + R, Math.max(a[1], b[1]) + R, Math.max(a[2], b[2]) + R * sz],
    f: (x, y, z0) => {
      const z = az + (z0 - az) / sz;
      const pa = [x - A[0], y - A[1], z - A[2]];
      const yy = pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2];
      const zz = yy - l2;
      const xv = [pa[0] * l2 - ba[0] * yy, pa[1] * l2 - ba[1] * yy, pa[2] * l2 - ba[2] * yy];
      const x2 = xv[0] * xv[0] + xv[1] * xv[1] + xv[2] * xv[2];
      const y2 = yy * yy * l2, z2 = zz * zz * l2;
      const k = Math.sign(rr) * rr * rr * x2;
      let d;
      if (Math.sign(zz) * a2 * z2 > k) d = Math.sqrt(x2 + z2) * il2 - r2;
      else if (Math.sign(yy) * a2 * y2 < k) d = Math.sqrt(x2 + y2) * il2 - r1;
      else d = (Math.sqrt((x2 * a2) * il2) + yy * rr) * il2 - r1;
      return d * Math.min(1, sz);
    },
  };
}
export const kure = (c, r) => ({ kutu: [c[0] - r, c[1] - r, c[2] - r, c[0] + r, c[1] + r, c[2] + r], f: (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r });

/** Dik silindir (z0..z1), yarıçap r, merkez (cx, cy) */
export const silindir = (cx, cy, r, z0, z1) => ({
  kutu: [cx - r, cy - r, z0, cx + r, cy + r, z1],
  f: (x, y, z) => {
    const d = Math.hypot(x - cx, y - cy) - r;
    const h = Math.max(z0 - z, z - z1);
    return Math.max(d, h) > 0 ? Math.hypot(Math.max(d, 0), Math.max(h, 0)) : Math.max(d, h);
  },
});

/** Zincir: koni dizisi (iskelet), eklem yerleri hafif yumuşatılır */
export function zincir(noktalar, sz = 1, yum = 0.6) {
  const parca = [];
  for (let i = 0; i + 1 < noktalar.length; i++) {
    const [ax, ay, az, ar] = noktalar[i], [bx, by, bz, br] = noktalar[i + 1];
    parca.push(koni([ax, ay, az], [bx, by, bz], ar, br, sz));
  }
  return birlik(parca, yum);
}

/** Ayna: ilkel +Y yarısında tanımlıdır, |y| ile iki yana kopyalanır */
export const ayna = (p) => ({ kutu: [p.kutu[0], -Math.max(Math.abs(p.kutu[1]), Math.abs(p.kutu[4])), p.kutu[2], p.kutu[3], Math.max(Math.abs(p.kutu[1]), Math.abs(p.kutu[4])), p.kutu[5]], f: (x, y, z) => p.f(x, Math.abs(y), z) });

/** Kutuya uzaklık (dışarıda pozitif) — uzak ilkeller atlanır */
const kutuUzak = (b, x, y, z) => Math.max(b[0] - x, x - b[3], b[1] - y, y - b[4], b[2] - z, z - b[5], 0);

/** İlkellerin yumuşak birleşimi (tek ilkel gibi kullanılır) */
export function birlik(ps, k = 0.6) {
  return {
    kutu: [0, 1, 2].map((i) => Math.min(...ps.map((p) => p.kutu[i]))).concat([3, 4, 5].map((i) => Math.max(...ps.map((p) => p.kutu[i])))),
    f: (x, y, z) => {
      let d = 1e3;
      for (const p of ps) {
        const u = kutuUzak(p.kutu, x, y, z);
        if (u > 0 && u * 0.5 > d + k) continue;
        d = smin(d, p.f(x, y, z), k);
      }
      return d;
    },
  };
}

/**
 * Bileşim: { p, k, tur: "ek" | "cik" | "kes" | "duzelt" } sırayla uygulanır.
 *   ek     yumuşak birleşim (k yumuşatma)
 *   cik    yumuşak çıkarma
 *   kes    yumuşak kesişim
 *   duzelt { fn(d, x, y, z) } → yeni değer (doku gibi yüzey işlemleri)
 */
export function bilesim(liste) {
  return (x, y, z) => {
    let d = 1e3;
    for (const o of liste) {
      if (o.tur === "duzelt") { d = o.fn(d, x, y, z); continue; }
      const u = kutuUzak(o.p.kutu, x, y, z);
      if (o.tur === "ek") {
        // elipsoid yaklaşımı tam uzaklık değil: pay bol tutulur
        if (u > 2.5 * Math.max(0, d + o.k) + 0.5) continue;
        d = smin(d, o.p.f(x, y, z), o.k);
      } else if (o.tur === "cik") {
        if (u > 2.5 * o.k + 0.5) continue;
        d = smax(d, -o.p.f(x, y, z), o.k);
      } else {
        d = smax(d, o.p.f(x, y, z), o.k);
      }
    }
    return d;
  };
}

// ---------------------------------------------------------------- IZGARA + TAŞINMA SÜZGECİ
/** Felzenszwalb tek boyutlu kare uzaklık dönüşümü */
function dt1(f, n, d, v, z) {
  let k = 0;
  v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  const kesis = (q, p) => ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p);
  for (let q = 1; q < n; q++) {
    let s = kesis(q, v[k]);
    while (s <= z[k]) { k--; s = kesis(q, v[k]); }
    k++;
    v[k] = q; z[k] = s; z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
  }
}
/** Dolu hücrelere 2B uzaklık (hücre biriminde; dolu hücrede 0) */
function uzaklik2B(dolu, nx, ny, D) {
  const BUYUK = 1e10;
  const n = Math.max(nx, ny);
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) f[i] = dolu[j * nx + i] ? 0 : BUYUK;
    dt1(f, nx, d, v, z);
    for (let i = 0; i < nx; i++) D[j * nx + i] = d[i];
  }
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) f[j] = D[j * nx + i];
    dt1(f, ny, d, v, z);
    for (let j = 0; j < ny; j++) D[j * nx + i] = Math.sqrt(Math.min(d[j], 1e8));
  }
}

/**
 * Alanı katıya çevirir.
 * @param f     (x, y, z) → işaretli uzaklık (içeride negatif)
 * @param kutu  [x0, y0, x1, y1] (z: 0 … zUst)
 * @param zUst  alanın üst sınırı
 * @param h     ızgara aralığı (mm)
 * @param izin  isteğe bağlı (x, y) → bool: bu sütun dışında kalan her şey boş (2B iz)
 * Döner: Manifold (z = 0 tabla); boşsa null
 */
export function alandanKati(f, kutu, zUst, h, izin = null) {
  const x0 = kutu[0] - h, y0 = kutu[1] - h, x1 = kutu[2] + h, y1 = kutu[3] + h;
  const z0 = 0, z1 = zUst + h;
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1;
  const kat = nx * ny;
  const A = new Float32Array(kat * nz);
  // kaba ızgara (3h): yüzeyden uzak noktalarda yeterli
  const H3 = 3 * h;
  const cx = Math.ceil((x1 - x0) / H3) + 1, cy = Math.ceil((y1 - y0) / H3) + 1, cz = Math.ceil((z1 - z0) / H3) + 1;
  const C = new Float32Array(cx * cy * cz);
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) C[(k * cy + j) * cx + i] = f(x0 + i * H3, y0 + j * H3, z0 + k * H3);
  const kaba = (x, y, z) => {
    const fx = Math.min(cx - 1.0001, (x - x0) / H3), fy = Math.min(cy - 1.0001, (y - y0) / H3), fz = Math.min(cz - 1.0001, (z - z0) / H3);
    const i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz);
    const u = fx - i, v = fy - j, w = fz - k;
    const b0 = (k * cy + j) * cx + i, kk = cx * cy;
    const c00 = C[b0] + (C[b0 + 1] - C[b0]) * u, c10 = C[b0 + cx] + (C[b0 + cx + 1] - C[b0 + cx]) * u;
    const c01 = C[b0 + kk] + (C[b0 + kk + 1] - C[b0 + kk]) * u, c11 = C[b0 + kk + cx] + (C[b0 + kk + cx + 1] - C[b0 + kk + cx]) * u;
    const c0 = c00 + (c10 - c00) * v, c1 = c01 + (c11 - c01) * v;
    return c0 + (c1 - c0) * w;
  };
  const sutun = izin ? new Uint8Array(kat) : null;
  if (izin) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) sutun[j * nx + i] = izin(x0 + i * h, y0 + j * h) ? 1 : 0;
  const BANT = 2.2;
  for (let k = 0; k < nz; k++) {
    const z = z0 + k * h;
    for (let j = 0; j < ny; j++) {
      const y = y0 + j * h;
      for (let i = 0; i < nx; i++) {
        const q = j * nx + i;
        if (sutun && !sutun[q]) { A[k * kat + q] = 1; continue; }
        const x = x0 + i * h;
        const c = kaba(x, y, z);
        A[k * kat + q] = Math.abs(c) > BANT ? c : f(x, y, z);
      }
    }
  }
  // taşınma süzgeci: her katman altındakinin 0,92·h genişletilmişi içinde
  const U = 2;
  const fx = (nx - 1) * U + 1, fy = (ny - 1) * U + 1;
  const dolu = new Uint8Array(fx * fy);
  const D = new Float32Array(fx * fy);
  const pay = 0.92 * h;
  for (let k = 1; k < nz; k++) {
    const o = k * kat, a = (k - 1) * kat;
    let bos = true;
    for (let jj = 0; jj < fy; jj++) {
      const j = Math.min(ny - 2, Math.floor(jj / U)), v = jj / U - j;
      for (let ii = 0; ii < fx; ii++) {
        const i = Math.min(nx - 2, Math.floor(ii / U)), u = ii / U - i;
        const b0 = a + j * nx + i;
        const c0 = A[b0] + (A[b0 + 1] - A[b0]) * u, c1 = A[b0 + nx] + (A[b0 + nx + 1] - A[b0 + nx]) * u;
        const ic = c0 + (c1 - c0) * v < 0;
        dolu[jj * fx + ii] = ic ? 1 : 0;
        if (ic) bos = false;
      }
    }
    if (bos) { for (let q = 0; q < kat; q++) A[o + q] = Math.max(A[o + q], h); continue; }
    uzaklik2B(dolu, fx, fy, D);
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const sinir = (D[j * U * fx + i * U] * h) / U - pay;
        const q = o + j * nx + i;
        if (sinir > A[q]) A[q] = sinir;
      }
    }
  }
  // taban pahı: ilk 0,25 mm'de 0,25 mm içe (fil ayağı); z = 0 tablaya oturan yüz
  const PAH = 0.25;
  const ornek = (p) => {
    const gx = Math.min(nx - 1.0001, Math.max(0, (p[0] - x0) / h));
    const gy = Math.min(ny - 1.0001, Math.max(0, (p[1] - y0) / h));
    const gz = Math.min(nz - 1.0001, Math.max(0, (p[2] - z0) / h));
    const i = Math.floor(gx), j = Math.floor(gy), k = Math.floor(gz);
    const u = gx - i, v = gy - j, w = gz - k;
    const b = k * kat + j * nx + i;
    const c00 = A[b] + (A[b + 1] - A[b]) * u, c10 = A[b + nx] + (A[b + nx + 1] - A[b + nx]) * u;
    const c01 = A[b + kat] + (A[b + kat + 1] - A[b + kat]) * u, c11 = A[b + kat + nx] + (A[b + kat + nx + 1] - A[b + kat + nx]) * u;
    const c0 = c00 + (c10 - c00) * v, c1 = c01 + (c11 - c01) * v;
    let d = c0 + (c1 - c0) * w;
    if (p[2] < PAH) d += PAH - p[2];
    // kutu kenarında kapat; tabanda z = 0 düzlemi
    const kenar = Math.min(p[0] - x0, x1 - p[0], p[1] - y0, y1 - p[1], p[2] - z0, z1 - p[2]);
    return Math.min(-d, kenar);
  };
  let man = G.M.levelSet(ornek, { min: [x0, y0, z0], max: [x1, y1, z1] }, h);
  if (man.isEmpty()) { man.delete(); return null; }
  const sade = man.simplify(0.015);
  man.delete();
  man = sade;
  const parca = man.decompose();
  if (parca.length > 1) {
    parca.sort((a, b) => b.volume() - a.volume());
    man.delete();
    man = parca.shift();
    for (const q of parca) q.delete();
  } else for (const q of parca) q.delete();
  return man;
}
