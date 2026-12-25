/* ==========================================================================
   DESENLİ KEDİ — kabuktaki pencere desenleri

   Gövde yüzeyi (açı u, yükseklik v) düzlemine açılır; v = ∫ ds / R olduğu için
   desen her yerde aynı oranda, yalnız boyu çevreyle büyür: belde sık, karında iri.
   Desen işlevi pencerenin içinde negatif, birimsiz uzaklık verir (× R = mm).
   ========================================================================== */
import { clamp, ara, yumusak, smax, katUzaklik } from "../../_adjy/yontu.js";

const T = 2 * Math.PI;
const Z = [0, 25, 45, 60, 75, 90, 105, 118], RR = [41, 43, 42, 39, 34.5, 28.5, 23.5, 20], CY = [19, 19, 17, 13, 7, 0, -6, -10];
const tablo = (x, X, Y) => {
  let i = 0;
  while (i < X.length - 2 && x > X[i + 1]) i++;
  const t = clamp((x - X[i]) / (X[i + 1] - X[i]), 0, 1);
  return ara(Y[i], Y[i + 1], 0.3 * yumusak(0, 1, t) + 0.7 * t);
};
const ADIM = 0.5, V = [0];
for (let z = 0; z < 130; z += ADIM) { const a = tablo(z, Z, RR), b = tablo(z + ADIM, Z, RR); V.push(V[V.length - 1] + Math.hypot(ADIM, b - a) / ((a + b) / 2)); }
export const yaricap = (z) => tablo(clamp(z, 0, 118), Z, RR);
export function ac(x, y, z) {
  const q = clamp(z, 0, 129) / ADIM, i = q | 0;
  return [Math.atan2(x, -(y - tablo(clamp(z, 0, 118), Z, CY))), ara(V[i], V[i + 1], q - i), yaricap(z)];
}
/** (u, v) → kabuk üzerindeki yaklaşık nokta */
export function yerBul(u, v) {
  let i = 0;
  while (i < V.length - 2 && V[i + 1] < v) i++;
  const z = clamp(i + (v - V[i]) / (V[i + 1] - V[i]), 0, 236) * ADIM, R = yaricap(z);
  return [R * Math.sin(u), tablo(clamp(z, 0, 118), Z, CY) - R * Math.cos(u), z];
}
const V1 = V[Math.round(118 / ADIM)];

export const DESEN = ["sarmal", "yaprak", "petek", "organik"];
/** Çevredeki sütun sayısı: [seyrek, orta, sık] */
export const SUTUN = { sarmal: [11, 14, 17], yaprak: [7, 9, 11], petek: [13, 16, 20], organik: [11, 14, 18] };

/**
 * @param kis  (u, v) → bu hücre kaç mm küçülsün (büyük değer: pencere açılmaz)
 * @returns (u, v, R) → uzaklık × R (mm); kaburga: pencereler arası bant (mm)
 */
export function desenKur(ad, yog, kis = () => 0, kaburga = 3.4) {
  const N = SUTUN[ad][yog], g = T / N, k2 = kaburga / 2;
  const pay = new Map(), hucre = (a, u, v) => { let k = pay.get(a); if (k === undefined) pay.set(a, (k = kis(u, v))); return k; };
  const mod = (a, n) => a - n * Math.floor(a / n);
  // İki yayın kesişimi: ucu sivri mercek (yarı en a, yarı boy b)
  const mercek = (x, y, a, b) => { const r = (a * a + b * b) / (2 * a); return Math.hypot(Math.abs(x) + r - a, y) - r; };
  if (ad === "sarmal") {
    // Gövdeyi dolanan uzun alevler; komşu sütun yarım boy kayık
    const L = g * 4.2, egim = 0.62;
    const kay = (v) => egim * v + 0.22 * Math.sin(2.1 * v + 0.4);
    return (u, v, R) => {
      const e = 1 / Math.sqrt(1 + (egim + 0.462 * Math.cos(2.1 * v + 0.4)) ** 2);
      let d = 9;
      const s = u - kay(v), i0 = Math.floor(s / g);
      for (let i = i0 - 1; i <= i0 + 2; i++) {
        const j = mod(i, N), y = mod(v - (j % 2) * L / 2 - (N % 2 && j === N - 1 ? L / 4 : 0) + 0.1, L) - L / 2;
        d = Math.min(d, mercek((s - i * g) * e, y, (g * 0.667 - (1.33 * k2) / R) * e, L * 0.5 - (1.6 * k2) / R));
      }
      return d * R;
    };
  }
  if (ad === "yaprak") {
    // Damarlı yapraklar, pul dizilişi: ucu yukarıda, yan damarlar 45° yükselir
    const H = g * 0.86, b = g * 0.6, a = g * 0.33;
    return (u, v, R) => {
      let d = 9;
      const r0 = Math.round(v / H), da = 0.95 / R;
      for (let r = r0 - 1; r <= r0 + 1; r++) {
        const s = u - (r % 2 ? g / 2 : 0), n = Math.round(s / g), x = Math.abs(s - g * n), y = v - r * H;
        if (x > a * 1.4 || Math.abs(y) > b) continue;
        const kenar = mercek(x, y, a * (1 - (0.34 * y) / b), b) + hucre(r * 100 + mod(n, N), u - s + g * n, r * H) / R;
        if (kenar > d) continue;
        const q = y - 1.05 * x + 0.62 * b, aralik = 0.56 * b, yan = 0.69 * Math.abs(q - aralik * clamp(Math.round(q / aralik), 0, 2));
        d = Math.min(d, smax(kenar, da * 1.15 - x, 0.5 / R), 9);
        d = smax(d, da - yan, 0.5 / R);
      }
      return d * R;
    };
  }
  if (ad === "petek") {
    // Ucu yukarıda, boyu uzatılmış altıgen
    const U = 1.5, H = (g * Math.sqrt(3) * U) / 2;
    return (u, v, R) => {
      let d = 9;
      const r0 = Math.round(v / H);
      for (let r = r0 - 1; r <= r0 + 1; r++) {
        const s = u - (r % 2 ? g / 2 : 0), n = Math.round(s / g), x = Math.abs(s - g * n), y = Math.abs(v - r * H) / U, e = smax(x, x / 2 + (y * Math.sqrt(3)) / 2, 0.06 * g) - g / 2;
        if (e < 0.02 * g) d = Math.min(d, e + hucre(r * 100 + mod(n, N), u - s + g * n, r * H) / R);
      }
      return d * R + k2;
    };
  }
  // Organik: gevşetilmiş rastgele noktaların Voronoi hücreleri, köşeleri yuvarlak
  const U = 1.3, sat = Math.ceil((V1 + 0.6) / (g * U)), n = [];
  let tohum = 7;
  const rast = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; };
  for (let r = -1; r <= sat; r++) for (let i = 0; i < N; i++) n.push([(i + (r % 2 ? 0.5 : 0) + (rast() - 0.5) * 0.78) * g, (r + (rast() - 0.5) * 0.7) * g, n.length]);
  const an = (a, b) => (b + 4) * N + mod(a, N), kova = Array.from({ length: (sat + 12) * N }, () => []);
  for (const p of n) kova[an(Math.floor(p[0] / g), Math.floor(p[1] / g))].push(p);
  const Y = []; // yeniden kullanılan komşu listesi
  return (u, v, R) => {
    const y = v / U, a = Math.floor(u / g), b = Math.floor(y / g);
    let en = 9, m = null, say = 0;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const p of kova[an(a + i, b + j)]) {
      let dx = p[0] - u; dx -= T * Math.round(dx / T);
      const q = Y[say] || (Y[say] = [0, 0, null]);
      q[0] = dx; q[1] = p[1] - y; q[2] = p; say++;
      const l = q[0] * q[0] + q[1] * q[1];
      if (l < en) { en = l; m = q; }
    }
    let d = -9;
    for (let i = 0; i < say; i++) { const q = Y[i]; if (q === m) continue; const ex = q[0] - m[0], ey = q[1] - m[1], l = Math.hypot(ex, ey); if (l > 1e-6) d = smax(d, -((q[0] + m[0]) * ex + (q[1] + m[1]) * ey) / (2 * l), 0.16 * g); }
    return d * R + k2 + hucre(m[2][2], m[2][0], m[2][1] * U);
  };
}

/**
 * Pencere haritası: desen (u, v) düzleminde çizilir, ince yarıklar ve malzeme çapakları
 * elenir, köşeler yuvarlanır. G, L: (x, y, z) → gövde ve kol–bacak–kuyruk alanı.
 * @returns (x, y, z) → pencereye uzaklık (mm; içeride negatif)
 */
export function pencereKur(G, L, ad, yog, { alt = 7, ust = 107 } = {}) {
  const uzun = ad === "sarmal", ayri = (u) => Math.abs(Math.atan2(Math.sin(u), Math.cos(u)));
  /** Pencere sınırı (≤ 0 serbest): ayak, kuyruk, taban bandı, boyun; göğüs kapalı */
  const sinir = (u, v) => {
    const z = yerBul(u, v)[2], cy = tablo(clamp(z, 0, 118), Z, CY), s = Math.sin(u), c = Math.cos(u);
    let r = 64;
    let g = 1, o = 1;
    while (r > 8 && (g = G(r * s, cy - r * c, z)) > 0) { o = g; r -= 0.5; } // kabuğun dış yüzü
    if (g < 0) r += 0.5 * g / (g - o);
    const goz = (0.85 - ayri(u)) * r * (uzun ? 0.7 : 1) - 1.5 * Math.max(0, 70 - z);
    return Math.max(3 - L((r - 1.5) * s, cy - (r - 1.5) * c, z), alt - z, z - ust, goz);
  };
  // Hücre kararı ortasından: sınıra gelen pencere küçülür ya da hiç açılmaz
  const f = desenKur(ad, yog, uzun ? undefined : (u, v) => { const e = sinir(u, v) + 2; return e > 0 ? 99 : 1.8 * yumusak(-14, 0, e); });
  const h = 0.0072, nu = Math.round(T / h), pay = 48, nx = nu + 2 * pay, ny = Math.ceil((V1 + 0.1) / h), hu = T / nu;
  const A = new Float32Array(nx * ny), R = Float32Array.from({ length: ny }, (_, j) => yaricap(yerBul(0, j * h)[2])), D = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nu; i++) {
    const u = -Math.PI + i * hu, v = j * h, e = sinir(u, v), kis = uzun ? 5 * yumusak(-7 - 17 * yumusak(1.6, 2.3, v), 0, e) ** 1.5 : 0;
    A[j * nx + i + pay] = e > 6 ? e : smax(f(u, v, R[j]) + kis, e, 4);
  }
  const sar = () => { for (let j = 0; j < ny; j++) for (let i = 0; i < pay; i++) { A[j * nx + i] = A[j * nx + i + nu]; A[j * nx + nx - 1 - i] = A[j * nx + nx - 1 - i - nu]; } };
  const I = { A, nx, ny, h };
  /** İşareti s olan bölgenin r'den ince yerlerini siler, köşelerini r ile yuvarlar */
  const ac_ = (r, s) => {
    sar(); katUzaklik(I, 0, -s, D);
    for (let q = 0; q < A.length; q++) A[q] = s * (r - D[q] * R[(q / nx) | 0]);
    sar(); katUzaklik(I, 0, s, D);
    for (let q = 0; q < A.length; q++) A[q] = s * (A[q] * s <= 0 ? A[q] * s - r : D[q] * R[(q / nx) | 0] - r);
  };
  const yaprak = ad === "yaprak";
  ac_(yaprak ? 0.95 : uzun ? 2.2 : 1.7, 1); // en dar pencere
  // Komşu iki pencerenin orta çizgisi kaburga olarak kalır: ince kaburga silinmez, kalınlaşır
  const E = new Int32Array(nx * ny), yig = [], sag = (q) => ((q % nx) === nx - 1 ? -1 : q + 1);
  let no = 0;
  sar();
  for (let q = 0; q < A.length; q++) if (A[q] < 0 && !E[q]) {
    E[q] = ++no; yig.push(q);
    while (yig.length) { const a = yig.pop(), i = a % nx; for (const b of [i ? a - 1 : -1, sag(a), a - nx, a + nx]) if (b >= 0 && b < A.length && A[b] < 0 && !E[b]) { E[b] = no; yig.push(b); } }
  }
  let kat = []; for (let q = 0; q < E.length; q++) if (E[q]) kat.push(q);
  while (kat.length) {
    const son = [];
    for (const a of kat) { const i = a % nx; for (const b of [i ? a - 1 : -1, sag(a), a - nx, a + nx]) if (b >= 0 && b < E.length && !E[b]) { E[b] = E[a]; son.push(b); } }
    kat = son;
  }
  const kol = yaprak ? 0.8 : 1.25, C = { A: new Float32Array(A.length).fill(1), nx, ny, h };
  for (let q = 0; q < E.length; q++) { const b = sag(q); if ((b >= 0 && E[b] !== E[q]) || (q + nx < E.length && E[q + nx] !== E[q])) C.A[q] = -1; }
  katUzaklik(C, 0, 1, D);
  for (let q = 0; q < A.length; q++) A[q] = Math.max(A[q], kol - D[q] * R[(q / nx) | 0]);
  ac_(yaprak ? 0.95 : 1.5, 1);
  ac_(yaprak ? 0.6 : 1, -1); // yalnız pencere içindeki çapaklar
  // İşaretli uzaklık
  sar(); katUzaklik(I, 0, 1, D);
  const S = Float32Array.from(D, (d, q) => d * R[(q / nx) | 0]);
  katUzaklik(I, 0, -1, D);
  for (let q = 0; q < S.length; q++) if (S[q] === 0) S[q] = -D[q] * R[(q / nx) | 0];
  return (x, y, z) => {
    const [u, v] = ac(x, y, z), a = clamp((u + Math.PI) / hu + pay, 0, nx - 1.001), b = clamp(v / h, 0, ny - 1.001), i = a | 0, j = b | 0, q = j * nx + i, s = a - i, t = b - j;
    return (S[q] * (1 - s) + S[q + 1] * s) * (1 - t) + (S[q + nx] * (1 - s) + S[q + nx + 1] * s) * t;
  };
}
