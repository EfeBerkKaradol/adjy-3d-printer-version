/* ==========================================================================
   KATMANLI YUVARLAK DUVAR PANOSU — geometri (saf hesap; katılar manifold-3d ile)

   Pano 3–6 katmandan kurulur; her katman ayrı renk, sırtı düz basılır:
     katman : altı tablada düz, üstü kabarık yüzey. Bir sonraki katmanın
              altında kalan kısmı düzdür (T mm) ve ortası boşaltılmıştır;
              geriye 14 mm'lik oturma payı kalır.
     dilim  : 23,6 cm'yi geçen katman düz çizgiyle bölünür; çizgi, alttaki
              katmanın çizgilerinden en az 25° dönüktür (şaşırtmalı ek).
     pim    : alttaki katmanın üstünde Ø4,6, üsttekinin sırtında Ø5 yuva.
              Her dilim çiftine en az bir, yer varsa üç pim.
     çember : panonun arkasında, taban katmanın eklerini köprüleyen halka;
              panoyu duvardan 8 mm önde tutar, içinde iki vida yuvası var.

   Yöntem: katmanın bölgesi bir alan f(x, y) > 0 olarak ızgarada tutulur,
   gerçek uzaklığa çevrilir ve yürüyen karelerle tek kapalı ağ olur.
   Birim mm; panonun önü +Z, üstü +Y. Baskı duruşu da budur.
   ========================================================================== */
export const BICIMLER = ["dalga", "tutulma", "halka", "catlak"];
export const DOKULAR = ["duz", "ahsap", "firca"];
export const SINIR = { D: [200, 460], kat: [3, 6], desen: [1, 40], don: [0, 345] };
/** Atölye ayarları (müşteriye kapalı) */
export const VARSAYILAN = { T: 2.2, kabarik: 3.4, pay: 0.2, parca: 236, bindirme: 14 };
export const PIM = { r: 2.3, h: 1.2, delik: 1.5 };
export const CEMBER = { h: 8, g: 14 };
/** Vida yuvası: baş Ø≤8,5, boyun Ø≤4,2 (4 × 40 yıldız başlı vida) */
export const YUVA = { bas: 9.4, boyun: 4.6, dudak: 2, derin: 5.8, yol: 9 };

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const yum = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- GÜRÜLTÜ
export function rastgele(tohum) {
  let a = (tohum * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Pürüzsüz değer gürültüsü, −1…1 */
function gurultu(tohum) {
  const R = rastgele(tohum), P = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) P[i] = R() * 2 - 1;
  const h = (x, y) => P[(((x * 73856093) ^ (y * 19349663)) >>> 0) % 1024];
  return (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = yum(x - x0), fy = yum(y - y0);
    const a = h(x0, y0), b = h(x0 + 1, y0), c = h(x0, y0 + 1), d = h(x0 + 1, y0 + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

// ---------------------------------------------------------------- BİÇİMLER
/**
 * Katman listesi, alttan üste: { f(x, y) mm (> 0 içeride), ust: oturduğu katman, tur }
 * Koordinatlar panonun merkezinden, R yarıçap. Bölgeler iç içedir.
 */
function katmanlar(S) {
  const R = S.D / 2, n = S.kat, N = gurultu(S.desen * 31 + 7), rnd = rastgele(S.desen * 97 + 13);
  const L = [];
  const faz = Array.from({ length: 8 }, () => rnd() * TAU);
  if (S.bicim === "dalga") {
    // Güneş tabanda; dalgalar çevresinden dolanıp kenara açılır
    const s = [-0.27 + 0.05 * (rnd() - 0.5), 0.27 + 0.05 * (rnd() - 0.5)], rs = 0.5;
    L.push({ f: () => 1e3, ust: -1, tur: "taban" });
    L.push({ f: (x, y) => (rs - Math.hypot(x / R - s[0], y / R - s[1])) * R, ust: 0, tur: "gunes" });
    const w = n - 2, adim = Math.min(0.2, 0.62 / w), a0 = -0.95;
    for (let j = 0; j < w; j++) {
      L.push({
        ust: j ? L.length - 1 : 0, tur: "dalga",
        f: (x, y) => {
          const dx = x / R - s[0], dy = y / R - s[1], ro = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
          const W = 0.30 + 0.70 * Math.pow(0.5 + 0.5 * Math.cos(a - a0), 0.9);
          const dal = 0.075 * Math.sin(2 * a + faz[0] * 0.25 + j * 0.9) + 0.052 * Math.sin(3 * a + faz[1] + j * 0.6) + 0.030 * Math.sin(5 * a + faz[2] - j * 0.7);
          const e = rs + 0.035 + adim * j * W + (j ? dal * Math.min(1.7, 0.9 + 0.35 * j) * W : 0);
          return (ro - e) * R;
        },
      });
    }
  } else if (S.bicim === "tutulma") {
    // Kayan daireler: üst katmanlar ince hilallere döner
    const b0 = 0.62;
    for (let j = 0; j < n; j++) {
      const k = (j * 4) / (n - 1), c = 0.15 + 0.045 * k, r = 0.46 + 0.092 * k, b = b0 + 0.17 * k;
      L.push({
        ust: j - 1, tur: "hilal",
        f: (x, y) => {
          const dx = x / R - c * Math.cos(b), dy = y / R - c * Math.sin(b), a = Math.atan2(dy, dx);
          const d = 0.012 * Math.sin(3 * a + faz[j]) + 0.007 * Math.sin(7 * a + faz[(j + 3) % 8]);
          return (Math.hypot(dx, dy) - r - (j ? d : 0)) * R;
        },
      });
    }
  } else if (S.bicim === "halka") {
    const adim = Math.min(0.095, 0.4 / (n - 1));
    for (let j = 0; j < n; j++) {
      L.push({
        ust: j - 1, tur: "halka",
        f: (x, y) => {
          const a = Math.atan2(y, x), cx = Math.cos(a), cy = Math.sin(a);
          const kaba = N(cx * 1.7 + 5, cy * 1.7 + 9) * 0.055 + N(cx * 4.2 + 31, cy * 4.2 + 17) * 0.030;
          const ince = N(cx * 5 + 50 + j * 0.45, cy * 5 + 71) * 0.022 + N(cx * 11 + 90 + j * 0.7, cy * 11 + 3) * 0.008;
          return (Math.hypot(x, y) / R - (0.42 + adim * j + kaba + ince)) * R;
        },
      });
    }
  } else {
    // Çatlak: ana yarık ve kenara giden kollar; katlar yarığa doğru iner
    const seg = [], ana = [];
    const m = 9, x0 = 0.02 + 0.16 * (rnd() - 0.5);
    for (let i = 0; i <= m; i++) ana.push([x0 + (i ? 0.17 * (rnd() - 0.5) : 0) + 0.10 * Math.sin(i * 0.9 + faz[0]), 1.08 - (2.16 * i) / m]);
    for (let i = 0; i < m; i++) seg.push([ana[i], ana[i + 1], 0.024]);
    for (const [i, yon] of [[2, -1], [3, 1], [5, -1], [6, 1], [7, -1]]) {
      let p = ana[i], a = (yon > 0 ? 0 : Math.PI) + yon * (0.55 - 0.2 * i + 0.35 * (rnd() - 0.5));
      for (let q = 0; q < 6; q++) {
        const u = [p[0] + 0.23 * Math.cos(a), p[1] + 0.23 * Math.sin(a)];
        seg.push([p, u, 0.004]);
        p = u; a += 0.8 * (rnd() - 0.5);
        if (Math.hypot(...p) > 1.1) break;
      }
    }
    const C = (x, y) => {
      let q = 9;
      const px = x / R + 0.020 * N(x / R * 7 + 3, y / R * 7) + 0.008 * N(x / R * 19, y / R * 19 + 8), py = y / R + 0.020 * N(x / R * 7 + 40, y / R * 7 + 22) + 0.008 * N(x / R * 19 + 60, y / R * 19);
      for (const [a, b, w] of seg) {
        const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy), 0, 1);
        q = Math.min(q, Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy) - w);
      }
      return q;
    };
    L.push({ f: () => 1e3, ust: -1, tur: "damar" });
    const adim = Math.min(0.062, 0.19 / (n - 1));
    for (let j = 1; j < n; j++) L.push({ ust: j - 1, tur: "levha", f: (x, y) => (C(x, y) - 0.014 - adim * (j - 1) * (1 + 0.45 * N(x / R * 4 + j * 9, y / R * 4))) * R });
  }
  return L;
}

// ---------------------------------------------------------------- IZGARA
class Izgara {
  constructor(R, h) {
    this.n = 2 * Math.ceil(R / h + 3) + 1;
    this.h = h;
    this.o = -((this.n - 1) / 2) * h;
  }
  alan(f) {
    const { n, h, o } = this, A = new Float32Array(n * n);
    for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i++) A[i] = f(o + k * h, o + j * h);
    return A;
  }
  /** Bölgenin (D > 0) bağlı parçaları: [[x, y, sıra], …] */
  adalar(D) {
    const { n, h, o } = this, G2 = new Uint8Array(n * n), S = [];
    for (let i = 0; i < D.length; i++) {
      if (D[i] <= 0 || G2[i]) continue;
      const P = [i];
      G2[i] = 1;
      for (let q = 0; q < P.length; q++) for (const e of [P[q] - 1, P[q] + 1, P[q] - n, P[q] + n]) if (D[e] > 0 && !G2[e]) { G2[e] = 1; P.push(e); }
      S.push(P.map((e) => [o + (e % n) * h, o + Math.floor(e / n) * h, e]));
    }
    return S;
  }
  /** Alanı işaretli uzaklığa çevirir (hızlı süpürme; sınır alt hücre duyarlığında) */
  uzaklik(F) {
    const { n, h } = this, D = new Float32Array(n * n).fill(1e6), U = 1e6;
    for (let j = 1; j < n - 1; j++) for (let k = 1; k < n - 1; k++) {
      const i = j * n + k, v = F[i];
      let s = false;
      for (const q of [i - 1, i + 1, i - n, i + n]) if ((F[q] > 0) !== (v > 0)) s = true;
      if (!s) continue;
      // Her eksende sınıra uzaklık; ikisi varsa dik üçgenin yüksekliği
      let dx = U, dy = U;
      for (const q of [i - 1, i + 1]) if ((F[q] > 0) !== (v > 0)) dx = Math.min(dx, (h * Math.abs(v)) / (Math.abs(v) + Math.abs(F[q]) + 1e-9));
      for (const q of [i - n, i + n]) if ((F[q] > 0) !== (v > 0)) dy = Math.min(dy, (h * Math.abs(v)) / (Math.abs(v) + Math.abs(F[q]) + 1e-9));
      D[i] = dx > 1e5 ? dy : dy > 1e5 ? dx : (dx * dy) / Math.hypot(dx, dy) || 0;
    }
    const sabit = D.map((v) => (v < 1e5 ? 1 : 0));
    const guncel = (j, k) => {
      const i = j * n + k;
      if (sabit[i]) return;
      const a = Math.min(k ? D[i - 1] : U, k < n - 1 ? D[i + 1] : U), b = Math.min(j ? D[i - n] : U, j < n - 1 ? D[i + n] : U);
      const t = Math.abs(a - b) >= h ? Math.min(a, b) + h : (a + b + Math.sqrt(2 * h * h - (a - b) ** 2)) / 2;
      if (t < D[i]) D[i] = t;
    };
    for (let tur = 0; tur < 2; tur++) {
      for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) guncel(j, k);
      for (let j = 0; j < n; j++) for (let k = n - 1; k >= 0; k--) guncel(j, k);
      for (let j = n - 1; j >= 0; j--) for (let k = 0; k < n; k++) guncel(j, k);
      for (let j = n - 1; j >= 0; j--) for (let k = n - 1; k >= 0; k--) guncel(j, k);
    }
    for (let i = 0; i < D.length; i++) if (F[i] <= 0) D[i] = -D[i];
    return D;
  }
}
const birlesim = (A, B) => A.map((v, i) => Math.max(v, B[i]));
const kesisim = (A, B) => A.map((v, i) => Math.min(v, B[i]));

/** İnce uçları ve dar dilleri siler: r kadar aşındır, geri genişlet */
function ac(I, D, r) {
  const E = I.uzaklik(D.map((v) => v - r));
  return I.uzaklik(kesisim(E.map((v) => v + r), D));
}

let MeshSinifi = null;
/** Bölge (D > 0) ve üst yüzey yüksekliği Z → kapalı katı; altı z = 0. Zk: aynı yüzeyin kenar çizgisindeki yüksekliği */
function agKur(G, I, D, Z, Zk) {
  const { n, h, o } = I;
  const kose = [], uc = [], dugum = new Int32Array(n * n).fill(-1), yat = new Int32Array(n * n).fill(-1), dik = new Int32Array(n * n).fill(-1);
  const V = D.map((v) => (Math.abs(v) < 0.04 * h ? (v > 0 ? 0.04 * h : -0.04 * h) : v));
  let say = 0;
  const ekle = (x, y, z) => { kose.push(x, y, z, x, y, 0); return say++; }; // üst: 2i, alt: 2i + 1
  const nokta = (j, k) => { const i = j * n + k; return dugum[i] >= 0 ? dugum[i] : (dugum[i] = ekle(o + k * h, o + j * h, Z[i])); };
  const kenar = (tab, a, b, xa, ya, dx, dy) => {
    if (tab[a] >= 0) return tab[a];
    const t = V[a] / (V[a] - V[b]);
    return (tab[a] = ekle(xa + dx * h * t, ya + dy * h * t, Zk[a] + (Zk[b] - Zk[a]) * t));
  };
  const cokgen = (P, duvar) => {
    for (let q = 1; q < P.length - 1; q++) {
      uc.push(2 * P[0], 2 * P[q], 2 * P[q + 1]);
      uc.push(2 * P[0] + 1, 2 * P[q + 1] + 1, 2 * P[q] + 1);
    }
    for (const [a, b] of duvar) uc.push(2 * a + 1, 2 * b + 1, 2 * b, 2 * a + 1, 2 * b, 2 * a);
  };
  for (let j = 0; j < n - 1; j++) for (let k = 0; k < n - 1; k++) {
    const a = j * n + k, b = a + 1, c = a + n + 1, d = a + n;
    const m = (V[a] > 0 ? 1 : 0) | (V[b] > 0 ? 2 : 0) | (V[c] > 0 ? 4 : 0) | (V[d] > 0 ? 8 : 0);
    if (!m) continue;
    const x = o + k * h, y = o + j * h;
    const A = () => nokta(j, k), B = () => nokta(j, k + 1), C = () => nokta(j + 1, k + 1), E = () => nokta(j + 1, k);
    if (m === 15) {
      const p = [A(), B(), C(), E()];
      if (Math.abs(Z[a] - Z[c]) < Math.abs(Z[b] - Z[d])) cokgen(p, []); else cokgen([p[1], p[2], p[3], p[0]], []);
      continue;
    }
    const AB = () => kenar(yat, a, b, x, y, 1, 0), DC = () => kenar(yat, d, c, x, y + h, 1, 0);
    const AD = () => kenar(dik, a, d, x, y, 0, 1), BC = () => kenar(dik, b, c, x + h, y, 0, 1);
    // Köşeler saat yönünün tersine: a b c d; aradaki kesikler duvar olur
    const K = [[a, A, AB], [b, B, BC], [c, C, DC], [d, E, AD]];
    const icte = K.map((q) => V[q[0]] > 0);
    if (m === 5 || m === 10) {
      const orta = V[a] + V[b] + V[c] + V[d] > 0;
      if (!orta) {
        for (let q = 0; q < 4; q++) if (icte[q]) { const e0 = K[(q + 3) % 4][2](), e1 = K[q][2](); cokgen([K[q][1](), e1, e0], [[e1, e0]]); }
        continue;
      }
      const P = [], W = [];
      for (let q = 0; q < 4; q++) { if (icte[q]) P.push(K[q][1]()); P.push(K[q][2]()); }
      for (let q = 0; q < 4; q++) if (!icte[q]) W.push([K[(q + 3) % 4][2](), K[q][2]()]);
      cokgen(P, W);
      continue;
    }
    const P = [], W = [];
    let cikis = -1, giris = -1;
    for (let q = 0; q < 4; q++) {
      if (icte[q]) P.push(K[q][1]());
      if (icte[q] !== icte[(q + 1) % 4]) { const e = K[q][2](); P.push(e); if (icte[q]) cikis = e; else giris = e; }
    }
    W.push([cikis, giris]);
    cokgen(P, W);
  }
  if (!uc.length) return null;
  const mesh = new (MeshSinifi ||= Object.getPrototypeOf(G.M.cube(1).getMesh()).constructor)({ numProp: 3, vertProperties: new Float32Array(kose), triVerts: new Uint32Array(uc) });
  const r = new G.M(mesh);
  cop.push(r);
  return r;
}

// ---------------------------------------------------------------- DİLİMLEME
const sirala = (P) => P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
/** Dışbükey zarf; P soldan sağa sıralı olmalı */
function zarf(P) {
  if (P.length < 3) return P;
  const yari = (i0, i1, ad) => {
    const h = [];
    for (let i = i0; i !== i1; i += ad) {
      const p = P[i];
      while (h.length > 1) {
        const a = h[h.length - 2], b = h[h.length - 1];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(p);
    }
    h.pop();
    return h;
  };
  return yari(0, P.length, 1).concat(yari(P.length - 1, -1, -1));
}
/** Kütle ve süre: gövde hacmi ve yüzeyinden; 11 düzenin gerçek diliminden uyduruldu (kütle ±%4, en çok %8; süre ±%5) */
export function olcumHesap(parcalar, doku) {
  let V = 0, Y = 0;
  for (const p of parcalar) { V += p.hacim / 1000; Y += p.yuzey / 100; }
  const g = 0.2993 * V + 0.0448 * Y;
  return { kutleG: g, sureSaat: Math.max(0.5, g * (doku === "ahsap" ? 0.0424 : 0.0389) - 0.89) };
}
/** Tablaya en rahat oturduğu duruş: { en: en büyük kenar, aci } */
function sigma(P) {
  const H = zarf(P);
  let en = { en: Infinity, aci: 0 };
  for (let a = 0; a < 90; a += 2.5) { // kesim açıları 7,5'in katı: tam hizalanır
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y] of H) { const u = x * c - y * s, v = x * s + y * c; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
    const e = Math.max(x1 - x0, y1 - y0);
    if (e < en.en - 0.5) en = { en: e, aci: a };
  }
  return en;
}
const acFark = (a, b) => { const d = Math.abs(((a - b) % 180) + 180) % 180; return Math.min(d, 180 - d); };
function koseler(m, en = 1500) {
  const M = m.getMesh(), V = M.vertProperties, np = M.numProp, P = [], adim = np * Math.max(1, Math.floor(V.length / np / en));
  for (let i = 0; i < V.length; i += adim) P.push([V[i], V[i + 1]]);
  return sirala(P);
}
/**
 * Noktaları bölen çizgiler: en az parça, sonra alttaki eklerden en uzak açı, sonra en az görünen ek.
 * enCok parçayla olmuyorsa null; arama 2, 3, 4… diye derinleşir, ilk bulunan sayı en azıdır.
 */
let oranlar = [0.5, 0.42, 0.58]; // kesimin bölgedeki yeri
function kesPlan(P, sinir, kacin, goz, icinde, enCok, onceki = []) {
  let en = null;
  for (let a = 7.5; a < 180; a += 15) {
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180); // çizginin normali
    let t0 = 1e9, t1 = -1e9, aciCeza = 0, kosut = false;
    for (const p of P) { const t = p[0] * c + p[1] * s; t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
    for (const q of kacin) { aciCeza += 110 * Math.max(0, 1 - acFark(a, q) / 25); if (acFark(a, q) < 14) kosut = true; }
    for (const u of oranlar) {
      const k = t0 + (t1 - t0) * u;
      const A = [], B = [];
      for (const p of P) (p[0] * c + p[1] * s < k ? A : B).push(p);
      // Çizgi önceki bir kesimle bölgenin içinde buluşursa orası iki dilimin de köşesidir
      for (const q of onceki) {
        const t = c * q[1] - s * q[0];
        if (Math.abs(t) < 0.05) continue;
        const x = (k * q[1] - s * q[2]) / t, y = (c * q[2] - k * q[0]) / t;
        if (icinde(x, y)) for (const L of [A, B]) { const j = L.findIndex((p) => p[0] > x); L.splice(j < 0 ? L.length : j, 0, [x, y]); }
      }
      if (A.length < 3 || B.length < 3) continue;
      let ceza = aciCeza + goz(c, s, k) * 0.12 + Math.abs(u - 0.5) * 10;
      const az = Math.min(A.length, B.length) / P.length;
      if (az < 0.2) ceza += (0.2 - az) * 300; // ince uç kopmasın
      if (en && ceza >= en.ceza) continue;
      const ra = sigma(A).en <= sinir;
      if (!ra && enCok < 3) continue;
      const rb = sigma(B).en <= sinir;
      if ((!rb && enCok < 3) || (!ra && !rb && enCok < 4)) continue;
      const alt = [...onceki, [c, s, k]], bos = { say: 1, ceza: 0, dal: null };
      const pa = ra ? bos : kesPlan(A, sinir, kacin, goz, icinde, enCok - (rb ? 1 : 2), alt);
      if (!pa) continue;
      const pb = rb ? bos : kesPlan(B, sinir, kacin, goz, icinde, enCok - pa.say, alt);
      if (!pb) continue;
      ceza += pa.ceza + pb.ceza;
      if (!en || ceza < en.ceza) en = { say: pa.say + pb.say, ceza, kosut: kosut || pa.kosut || pb.kosut, dal: { c, s, k, a, A: pa.dal, B: pb.dal } };
    }
  }
  return en;
}
function planla(P, sinir, kacin, goz, icinde) {
  if (sigma(P).en <= sinir) return { say: 1, ceza: 0, dal: null };
  let en = null;
  for (const enCok of [2, 3, 4, 5, 6, 8]) {
    const p = kesPlan(P, sinir, kacin, goz, icinde, enCok);
    if (p && (!en || p.ceza < en.ceza)) { const ilk = !en; en = p; if (ilk && p.kosut) continue; } // ek alttakine koşutsa bir parça fazlası da denenir
    if (en) return en;
  }
  return en || { say: 99, ceza: 1e6, dal: null };
}
/** Plan uygulanınca en büyük dilimin tabladaki kenarı; çizgiye pay kadar yakın nokta iki dilime de sayılır (sivri köşe) */
function enDilim(P, dal, pay) {
  if (P.length < 3) return 0;
  if (!dal) return sigma(P).en;
  const A = [], B = [];
  for (const p of P) {
    const t = p[0] * dal.c + p[1] * dal.s - dal.k;
    if (t < pay) A.push(p);
    if (t > -pay) B.push(p);
  }
  return Math.max(enDilim(A, dal.A, pay), enDilim(B, dal.B, pay));
}
const ARA = 0.05; // ek yerinde her dilimden alınan pay
function kes(m, dal, liste) {
  if (!dal) { liste.push(m); return; }
  const B = m.trimByPlane([dal.c, dal.s, 0], dal.k + ARA), A = m.trimByPlane([-dal.c, -dal.s, 0], -dal.k + ARA);
  kes(A, dal.A, liste);
  kes(B, dal.B, liste);
}

// ---------------------------------------------------------------- BELLEK
let cop = null;
function copKur(G) {
  if (cop) return;
  cop = [];
  const M = Object.getPrototypeOf(G.M.cube([1, 1, 1])), C = Object.getPrototypeOf(G.CS.ofPolygons([[[0, 0], [1, 0], [0, 1]]]));
  for (const [sinif, adlar] of [[M, ["add", "subtract", "intersect", "translate", "rotate", "trimByPlane"]], [C, ["extrude", "revolve"]], [G.M, ["cube", "cylinder"]], [G.CS, ["ofPolygons"]]]) {
    for (const ad of adlar) {
      const asil = sinif[ad];
      sinif[ad] = function (...a) { const r = asil.apply(this, a); cop.push(r); return r; };
    }
  }
}
export function copSil() {
  for (const m of cop || []) if (!m.isDeleted?.()) m.delete();
  if (cop) cop.length = 0;
}
const topla = (L) => { let r = null; for (const m of L) r = r ? r.add(m) : m; return r; };

// ---------------------------------------------------------------- PANO
/**
 * @param S { D, bicim, kat, doku, desen, don }
 * A.taslak: önizleme; dilim, pim ve çember kurulmaz.
 * Döner: katmanlar [{ z, parcalar: [{ m, aci }] }], cember, aski, ölçüler. Katılar copSil()'e kadar geçerli.
 */
export function panoKur(G, S, A) {
  // Ek yeri bir ucu pimsiz bıraktıysa ekler biraz kaydırılıp yeniden denenir
  let en = null;
  for (const o of [[0.5, 0.42, 0.58], [0.46, 0.54, 0.38], [0.4, 0.6, 0.5]]) {
    oranlar = o;
    const R = kur(G, S, A);
    if (!en || R.olcu.pimsiz < en.olcu.pimsiz) en = R;
    if (!en.olcu.pimsiz) break;
  }
  return en;
}
function kur(G, S, A) {
  copKur(G);
  const R = S.D / 2, h = clamp(S.D / 190, 1.1, 2.1) * (A.taslak ? 1.6 : 1), I = new Izgara(R, h), nn = I.n * I.n;
  const don = (S.don * Math.PI) / 180, dc = Math.cos(don), ds = Math.sin(don);
  const L = katmanlar(S);
  const N2 = gurultu(S.desen * 53 + 3), N3 = gurultu(S.desen * 71 + 11);
  const X = new Float32Array(nn), Y = new Float32Array(nn);
  for (let j = 0, i = 0; j < I.n; j++) for (let k = 0; k < I.n; k++, i++) { X[i] = I.o + k * h; Y[i] = I.o + j * h; }
  const daire = X.map((x, i) => R - Math.hypot(x, Y[i]));

  // --- bölgeler: hat (öndeki kenar) ve tam bölge
  for (const k of L) {
    let F = I.alan((x, y) => k.f(x * dc + y * ds, -x * ds + y * dc));
    if (k.tur === "taban" || k.tur === "damar") { k.hat = null; k.tam = daire; continue; }
    const alt = k.ust >= 0 ? L[k.ust] : null;
    if (alt && alt.hat && k.tur !== "gunes") F = F.map((v, i) => Math.min(v, alt.hat[i] - 5)); // alttaki kat hep görünür
    k.hat = I.uzaklik(F);
    k.tam = ac(I, kesisim(k.hat, daire), 2.2);
    for (const P of I.adalar(k.tam)) if (P.length * h * h < 500) for (const p of P) k.tam[p[2]] = -1; // tutunamayacak kadar küçük
  }
  const cocuk = L.map((_, j) => L.map((q, i) => [q, i]).filter(([q]) => q.ust === j).map(([, i]) => i));

  // --- arka çember
  const rr = Math.min(0.75 * R, R < 170 ? Math.max(0.68 * R, Math.min(109, 0.75 * R)) : 0.75 * R);
  const tekCember = 2 * (rr + CEMBER.g / 2) <= A.parca;
  const ac0 = Math.asin(clamp(Math.round((rr * 0.62) / 5) * 5 / rr, 0, 0.8)); // vidalar tepeden bu açıda
  const aski = [-1, 1].map((s) => [s * rr * Math.sin(ac0), rr * Math.cos(ac0)]);
  const cemberBolge = X.map((x, i) => {
    let v = 11.5 - Math.abs(Math.hypot(x, Y[i]) - rr);
    for (const p of aski) v = Math.max(v, 16 - Math.hypot(x - p[0], Y[i] - p[1]));
    return v;
  });

  // --- ek çizgileri: önce bölge üstünde planlanır, alttaki eklerden kaçar
  for (const k of L) {
    k.cizgi = [];
    k.plan = [];
    const kacin = k.ust >= 0 ? L[k.ust].cizgi : [];
    const goz = (c, s, m) => { // görünen ek boyu (mm)
      let q = 0;
      for (let t = -R; t <= R; t += 4) {
        const x = c * m - s * t, y = s * m + c * t, i = Math.round((y - I.o) / h) * I.n + Math.round((x - I.o) / h);
        if (k.tam[i] > 0 && !L.some((q2) => q2.ust === L.indexOf(k) && q2.tam[i] > 0)) q += 4;
      }
      return q;
    };
    if (!A.taslak) for (const P of I.adalar(k.tam)) {
      if (P.length < 30) continue;
      // Kenar noktaları kare gözlere göre seyreltilir: her göz bir nokta, hiçbir yan boş kalmaz
      const goz2 = new Map(), a2 = R / 32;
      for (const [x, y, i] of P) if (k.tam[i] < 1.5 * h) goz2.set(Math.floor(x / a2) * 4096 + Math.floor(y / a2), [x, y]);
      const Q = sirala([...goz2.values()]);
      const icinde = (x, y) => Math.abs(x) < R && Math.abs(y) < R && k.tam[Math.round((y - I.o) / h) * I.n + Math.round((x - I.o) / h)] > -h;
      // Seyrek noktayla planla, bütün noktalarla doğrula; taşan dilim varsa sınırı sık
      const tum = sirala(P.map(([x, y]) => [x, y])), sinir = A.parca - 2 * h;
      let plan = null, enIyi = Infinity;
      for (const sik of [0, 4, 9, 15, 22]) {
        const p = planla(Q, sinir - sik, kacin, goz, icinde), e = enDilim(tum, p.dal, 1.5 * h);
        if (e < enIyi) { enIyi = e; plan = p; }
        if (e <= sinir + 1) break;
      }
      const gez = (d2) => { if (d2) { k.cizgi.push(d2.a); gez(d2.A); gez(d2.B); } };
      gez(plan.dal);
      k.plan.push({ P, dal: plan.dal });
    }
  }
  /** Ek çizgisine uzaklık (yalnız çizginin geçtiği bölgede) */
  const ekUzak = (dal, x, y) => {
    let en = 1e3;
    while (dal) { const t = x * dal.c + y * dal.s - dal.k; en = Math.min(en, Math.abs(t)); dal = t < 0 ? dal.A : dal.B; }
    return en;
  };

  // --- katman gövdeleri: çocuğun altı boşaltılır
  const T = A.T;
  let zEn = 0;
  for (const [j, k] of L.entries()) {
    let ortu = null; // çocukların bölgesi (pozitif: örtülü, kenardan içeriye uzaklık)
    for (const c of cocuk[j]) ortu = ortu ? birlesim(ortu, L[c].tam) : L[c].tam;
    k.ortu = ortu;
    let B = k.tam;
    if (ortu) {
      let dolu = ortu.map((v) => A.bindirme - v);
      if (j === 0) dolu = birlesim(dolu, cemberBolge);
      // Ek boyunca iki yanda 12 mm: dilim tek parça kalır, üstteki kat eki köprüler
      for (const { P, dal } of k.plan) if (dal) for (const [x, y, i] of P) dolu[i] = Math.max(dolu[i], 12 - ekUzak(dal, x, y));
      B = ac(I, kesisim(k.tam, dolu), 3);
    }
    k.bolge = B;
    k.z = CEMBER.h + (k.ust >= 0 ? L[k.ust].z - CEMBER.h + T : 0);
    // Yüzey: öndeki kenarda kabarır, sonraki katın kenarında T'ye iner
    const Z = new Float32Array(nn).fill(T), Zk = new Float32Array(nn).fill(T), gen = k.tur === "halka" || k.tur === "levha" ? 0.35 * R : 0.6 * R;
    const da = 0.35 + 0.5 * j, gc = Math.cos(da), gs = Math.sin(da);
    for (let i = 0; i < nn; i++) {
      if (B[i] < -2 * h) continue;
      const kenar = k.hat ? Math.max(0, k.hat[i]) : 1e3, disa = Math.max(0, k.tam[i]);
      const acik = ortu ? Math.max(0, -ortu[i] - 1.5 * h) : 1e3;
      if (!acik) continue; // üstteki kat düz yere oturur
      const x = X[i], y = Y[i];
      let u, p;
      if (k.tur === "gunes") p = 0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, disa / (0.5 * R))) ** 2));
      else if (!k.hat) p = 0.35 * yum(acik / 12);
      else {
        u = clamp(kenar / (kenar + (ortu ? acik : gen)), 0, 1);
        p = Math.pow(1 - u, 1.35) * (ortu ? 1 : 0.62) + (ortu ? 0 : 0.38);
        // Dalgada kabarığın sırtında ikinci bir kıvrım
        if (k.tur === "dalga") {
          const q = (kenar + 13 * N2(x / R * 2.2, y / R * 2.2)) / (0.15 * R), c = q - Math.floor(q);
          p += 0.55 * yum(kenar / 14) * (ortu ? 1 - u : 1) * (Math.pow(1 - c, 1.4) * yum(c / 0.22) - 0.35);
        }
      }
      let t = A.kabarik * Math.max(0.06 * Math.min(1, acik / 4), p);
      // Doku: 0,2 mm katmanda okunan sığ kabartma
      const kis = yum((ortu ? acik : 99) / 5) * yum(disa / 2);
      if (S.doku === "ahsap") {
        const a = x * gc + y * gs, b = -x * gs + y * gc;
        const w = b / 7.4 + 1.6 * N2(a / 95 + j * 7, b / 42) + 0.22 * N3(a / 34, b / 13 + j * 5);
        const c = w - Math.floor(w);
        t += kis * (0.62 * (Math.pow(0.5 - 0.5 * Math.cos(TAU * c), 0.85) - 0.55) + 0.10 * N3(a / 40, b / 4.5));
      } else if (S.doku === "firca") {
        const s = k.hat ? kenar : R - disa, a = 0.6 * x + 0.8 * y;
        t += kis * (0.62 * N2(s / 4.4 + 20 * j, a / 75) + 0.30 * N3(s / 2.9 + 7, a / 38 + j * 9));
      }
      // Kenar yuvarlatması: eğrisi ızgaradan geniş ve kenarda sonlu eğimli, yoksa kenar diş diş görünür
      const pah = 1.1 * Math.min(1, Math.max(0, t) / 2), w = 2.4 * h;
      Z[i] = T + Math.max(0, t - pah * Math.max(0, 1 - disa / w) ** 2);
      Zk[i] = T + Math.max(0, t - pah);
      zEn = Math.max(zEn, k.z + Z[i]);
    }
    k.m = agKur(G, I, B, Z, Zk);
    k.Z = Z;
  }

  if (A.taslak) {
    return { katmanlar: L.map((k) => ({ tur: k.tur, z: k.z, ust: k.ust, parcalar: [{ m: k.m, aci: 0, en: 0, pim: 0 }], cizgi: [] })), cember: [], aski, olcu: { D: S.D, derin: zEn } };
  }

  // --- dilimler
  for (const k of L) {
    const son = [];
    const ada = new Map(k.plan.flatMap((q) => q.P.map((p) => [p[2], q.dal])));
    for (const b of k.m.decompose()) {
      cop.push(b);
      if (b.volume() < 220) continue;
      const V = b.getMesh().vertProperties;
      let dal = null;
      for (let q = 0; q < V.length; q += 3) { const g = ada.get(Math.round((V[q + 1] - I.o) / h) * I.n + Math.round((V[q] - I.o) / h)); if (g !== undefined) { dal = g; break; } }
      if (!dal) { son.push(b); continue; }
      const l = [];
      kes(b, dal, l);
      for (const m of l) for (const q of m.decompose()) { cop.push(q); if (q.volume() > 60) son.push(q); }
    }
    k.parcalar = son.map((m) => ({ m }));
    // Izgara noktası → dilim (pim seçimi için), alt yüzden
    k.etiket = new Int16Array(nn).fill(-1);
    son.forEach((m, e) => {
      const M = m.getMesh(), V = M.vertProperties, np = M.numProp, U = M.triVerts;
      for (let t = 0; t < U.length; t += 3) {
        const a = U[t] * np, b = U[t + 1] * np, c = U[t + 2] * np;
        if (V[a + 2] > 1e-3 || V[b + 2] > 1e-3 || V[c + 2] > 1e-3) continue;
        const x0 = Math.min(V[a], V[b], V[c]), x1 = Math.max(V[a], V[b], V[c]), y0 = Math.min(V[a + 1], V[b + 1], V[c + 1]), y1 = Math.max(V[a + 1], V[b + 1], V[c + 1]);
        const al = (V[b] - V[a]) * (V[c + 1] - V[a + 1]) - (V[c] - V[a]) * (V[b + 1] - V[a + 1]);
        if (Math.abs(al) < 1e-9) continue;
        for (let q = Math.ceil((y0 - I.o) / h - 1e-6); q <= (y1 - I.o) / h + 1e-6; q++) for (let p = Math.ceil((x0 - I.o) / h - 1e-6); p <= (x1 - I.o) / h + 1e-6; p++) {
          const x = I.o + p * h, y = I.o + q * h;
          const w0 = ((V[b] - x) * (V[c + 1] - y) - (V[c] - x) * (V[b + 1] - y)) / al, w1 = ((V[c] - x) * (V[a + 1] - y) - (V[a] - x) * (V[c + 1] - y)) / al;
          if (w0 >= -1e-4 && w1 >= -1e-4 && w0 + w1 <= 1.0001) k.etiket[q * I.n + p] = e;
        }
      }
    });
    // Dilim kenarına (ek dâhil) uzaklık
    k.ic = I.uzaklik(k.bolge.map((v, i) => {
      if (v <= 0) return v;
      const e = k.etiket[i];
      for (const q of [i - 1, i + 1, i - I.n, i + I.n]) if (k.etiket[q] !== e && k.bolge[q] > 0) return -0.01;
      return Math.max(v, 0.01);
    }));
  }

  // --- pimler: her (alt dilim, üst dilim) çiftinde birbirinden uzak en çok üç
  const pimler = [];
  const sec = (aday, en) => {
    const s = [];
    while (s.length < en) {
      let iyi = null, uz = -1;
      for (const p of aday) {
        const d = s.length ? Math.min(...s.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))) : p[2] * 4;
        if (d > uz) { uz = d; iyi = p; }
      }
      if (!iyi || (s.length && uz < 16)) break;
      s.push(iyi);
    }
    return s;
  };
  for (const k of L) k.sayi = new Array(k.parcalar.length).fill(0);
  L.forEach((u, j) => {
    if (u.ust < 0) return;
    const a = L[u.ust], ciftler = new Map(), sayi = u.sayi;
    for (let q = 1; q < I.n; q++) for (let p = 1; p < I.n; p++) {
      const i = q * I.n + p;
      if (u.etiket[i] < 0 || a.etiket[i] < 0 || u.ic[i] < 4.4 || a.ic[i] < 4.2 || u.tam[i] < 4.6 || a.Z[i] > T + 0.01) continue;
      const c = a.etiket[i] + "_" + u.etiket[i];
      if (!ciftler.has(c)) ciftler.set(c, []);
      ciftler.get(c).push([X[i], Y[i], Math.min(u.ic[i], a.ic[i])]);
    }
    for (const [c, aday] of ciftler) {
      const [ea, eu] = c.split("_").map(Number);
      const coklu = ciftler.size > u.parcalar.length;
      const s = sec(aday, coklu ? 3 : 4);
      sayi[eu] += s.length; a.sayi[ea] += s.length;
      for (const p of s) pimler.push({ alt: u.ust, ust: j, ea, eu, x: p[0], y: p[1] });
    }
  });

  // --- çember parçaları
  const c0 = CEMBER, ek = 0.8;
  const kesit = [[rr - c0.g / 2, 0], [rr + c0.g / 2, 0], [rr + c0.g / 2, c0.h - ek], [rr + c0.g / 2 - ek, c0.h], [rr - c0.g / 2 + ek, c0.h], [rr - c0.g / 2, c0.h - ek]];
  let cember = G.CS.ofPolygons([kesit], "NonZero").revolve(144);
  for (const [x, y] of aski) cember = cember.add(G.M.cylinder(c0.h, 13, 13, 64).translate([x, y, 0]));
  const taban = L[0];
  // Taban eklerinin çemberi kestiği açılar
  const ekAcilar = [];
  for (let a = 0; a < 720; a++) {
    const t = (a * Math.PI) / 360, e = (q) => taban.etiket[Math.round((rr * Math.sin(q) - I.o) / h) * I.n + Math.round((rr * Math.cos(q) - I.o) / h)];
    if (e(t) !== e(t + Math.PI / 360)) ekAcilar.push(a / 2);
  }
  let cemberP = [cember], cemberAci = [];
  if (!tekCember) {
    let iyi = [0, -1];
    for (let b = 0; b < 90; b += 3) {
      let en = 90;
      for (let q = 0; q < 4; q++) {
        const f = b + q * 90;
        for (const e of ekAcilar) { const d = Math.abs(((f - e + 540) % 360) - 180); en = Math.min(en, d); }
        for (const p of aski) { const d = Math.abs(((f - (Math.atan2(p[1], p[0]) * 180) / Math.PI + 540) % 360) - 180); en = Math.min(en, d - 6); }
      }
      if (en > iyi[1]) iyi = [b, en];
    }
    cemberAci = [0, 1, 2, 3].map((q) => iyi[0] + q * 90);
    cemberP = cemberAci.map((a) => {
      const n1 = ((a + 90) * Math.PI) / 180, n2 = (a * Math.PI) / 180;
      return cember.trimByPlane([Math.cos(n1), Math.sin(n1), 0], ARA).trimByPlane([Math.cos(n2), Math.sin(n2), 0], ARA);
    });
  }
  // Vida yuvası: geniş ağız altta, dar yarık yukarı; pano aşağı kayınca vida oturur
  const yuva = (x, y) => {
    const v = YUVA, q = (r, z0, z1) => [G.M.cylinder(z1 - z0, r, r, 40).translate([x, y - v.yol / 2, z0]), G.M.cylinder(z1 - z0, r, r, 40).translate([x, y + v.yol / 2, z0]), G.M.cube([2 * r, v.yol, z1 - z0]).translate([x - r, y - v.yol / 2, z0])];
    return topla([...q(v.boyun / 2, -1, v.dudak + 0.1), ...q(v.bas / 2, v.dudak, v.derin), G.M.cylinder(v.dudak + 1.1, v.bas / 2, v.bas / 2, 40).translate([x, y - v.yol / 2, -1])]);
  };
  const yuvalar = topla(aski.map((p) => yuva(...p)));
  cemberP = cemberP.map((m) => m.subtract(yuvalar));
  // Çember pimleri
  const cPim = new Map();
  for (let a = 0; a < 360; a += 3) {
    const t = (a * Math.PI) / 180, x = rr * Math.cos(t), y = rr * Math.sin(t);
    const i = Math.round((y - I.o) / h) * I.n + Math.round((x - I.o) / h);
    if (taban.etiket[i] < 0 || taban.ic[i] < 4.6) continue;
    const q = tekCember ? 0 : cemberAci.findIndex((b) => ((a - b + 360) % 360) < 90);
    if (!tekCember && Math.min(((a - cemberAci[q] + 360) % 360), 90 - ((a - cemberAci[q] + 360) % 360)) < (6 / rr) * 57.3) continue;
    if (aski.some((p) => Math.hypot(p[0] - x, p[1] - y) < 11)) continue; // vida yuvasının üstü ince
    const c = q + "_" + taban.etiket[i];
    if (!cPim.has(c)) cPim.set(c, []);
    cPim.get(c).push([x, y, 1]);
  }
  const cPimler = [];
  for (const [c, aday] of cPim) { const [q, e] = c.split("_").map(Number); for (const p of sec(aday, tekCember ? 4 : 3)) { cPimler.push({ q, e, x: p[0], y: p[1] }); taban.sayi[e]++; } }
  const pimsiz = L.reduce((t, k) => t + k.sayi.filter((v, e) => !v && k.parcalar[e].m.volume() > 1500).length, 0);

  // Tutunacak yeri olmayan kırıntı basılmaz
  const at = L.map((k) => k.parcalar.map((p, e) => k.sayi[e] || p.m.volume() > 1500));
  // --- pim ve yuvalar parçalara
  const cik = (P, z) => topla(P.map((p) => G.M.cylinder(PIM.h + 0.4, PIM.r + 0.0, PIM.r - 0.25, 24).translate([p.x, p.y, z - 0.4])));
  const del = (P) => topla(P.map((p) => G.M.cylinder(PIM.delik + 1, PIM.r + A.pay, PIM.r + A.pay, 24).translate([p.x, p.y, -1])));
  L.forEach((k, j) => k.parcalar.forEach((q, e) => {
    const D = [...pimler.filter((p) => p.ust === j && p.eu === e), ...(j === 0 ? cPimler.filter((p) => p.e === e) : [])];
    const C = pimler.filter((p) => p.alt === j && p.ea === e);
    if (D.length) q.m = q.m.subtract(del(D));
    if (C.length) q.m = q.m.add(cik(C, T));
    const s = sigma(koseler(q.m));
    q.aci = s.aci; q.en = s.en; q.pim = D.length;
  }));
  L.forEach((k, j) => { k.parcalar = k.parcalar.filter((_, e) => at[j][e]); });
  const cemberler = cemberP.map((m, q) => {
    const C = cPimler.filter((p) => p.q === q);
    const r = C.length ? m.add(cik(C, c0.h)) : m;
    const s = sigma(koseler(r));
    return { m: r, aci: s.aci, en: s.en, pim: C.length };
  });

  const son = L.map((k) => ({ tur: k.tur, z: k.z, ust: k.ust, parcalar: k.parcalar, cizgi: k.cizgi }));
  return {
    katmanlar: son, cember: cemberler, aski,
    olcu: {
      D: S.D, derin: zEn, cemberR: rr, askiAra: aski[1][0] - aski[0][0], askiUst: R - aski[0][1] - YUVA.yol / 2, pim: pimler.length + cPimler.length, pimsiz,
      parca: son.reduce((t, k) => t + k.parcalar.length, 0) + cemberler.length,
      enBuyuk: Math.max(...son.flatMap((k) => k.parcalar.map((p) => p.en)), ...cemberler.map((p) => p.en)),
    },
  };
}
