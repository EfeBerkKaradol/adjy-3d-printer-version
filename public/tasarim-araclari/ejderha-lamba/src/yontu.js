/* ==========================================================================
   EJDERHA BAŞLI LAMBA — yontu (DOM'suz)

   Biçim çerçevesi: u öne (burun), w yana (yarım: w ≥ 0), z yukarı; mm.
   Duy ve ampulün ekseni u = 0. Baş menteşeden (O) açılır: üst çene A.ust,
   alt çene A.alt kadar döner; iki çenenin de dişe bakan yüzü düzdür.
   ========================================================================== */
import { clamp, yum, RAD, smax, birim, capraz, egri, elipsoit, kure, boru, yolNokta, boylam, kesitUzak } from "../../_adjy/yontu-sdf.js";

export const TABAN = 22; // boynun oturduğu düzlem (kaidenin üstü)

/** Çene çerçevesine geçiş: O çevresinde a derece (yukarı +) */
const cene = (O, a) => {
  const c = Math.cos(a * RAD), s = Math.sin(a * RAD);
  return {
    ic: (f) => (u, w, z) => { const x = u - O[0], y = z - O[1]; return f(c * x + s * y, w, c * y - s * x); },
    dis: (p) => [O[0] + c * p[0] - s * p[2], p[1], O[1] + s * p[0] + c * p[2], ...p.slice(3)],
  };
};

/** Boyut ve duruş: H boynun oturduğu yerden tepeye yaklaşık boy, agiz iki çene arası açı */
export function durus(S) {
  const s = S.boy / 225, zO = TABAN + (S.boy - TABAN) * 0.63;
  const O = [8 * s, zO];
  return { s, O, ust: cene(O, 9 + S.agiz * 0.22), alt: cene(O, 9 - S.agiz * 0.78), zO };
}

// ---------------------------------------------------------------- PUL
/** Üst üste binen pullar: (a yay, z) düzleminde ucu aşağı; 0–1 yükseklik */
export function pulYukseklik(pa, pz) {
  return (a, z) => {
    let en = 0;
    const r0 = Math.floor(z / pz);
    for (let r = r0; r <= r0 + 2; r++) {
      const kay = (((r % 2) + 2) % 2) * 0.5, c = Math.round(a / pa - kay) + kay;
      const dx = Math.abs(a / pa - c) * 2, t = ((r + 1) * pz - z) / (1.9 * pz);
      if (t < 0 || t > 1) continue;
      // ucu yuvarlak V: dip yana açık, uçta kapanır
      const sinir = Math.pow(1 - t, 0.62) * 1.32;
      if (dx > Math.min(1.02, sinir)) continue;
      const kenar = Math.min((Math.min(1.02, sinir) - dx) * 3.2, 1);
      en = Math.max(en, (0.25 + 0.75 * t) * (0.55 + 0.45 * kenar) * (1 - 0.25 * dx * dx));
    }
    return en;
  };
}
/** Zırh: iri, ortası sırtlı kalkanlar; ucu sivri, dibi komşusunun altında */
export function zirhYukseklik(pa, pz) {
  return (a, z) => {
    let en = 0;
    const r0 = Math.floor(z / pz);
    for (let r = r0; r <= r0 + 1; r++) {
      const kay = (((r % 2) + 2) % 2) * 0.5, c = Math.round(a / pa - kay) + kay;
      const dx = Math.abs(a / pa - c) * 2, t = ((r + 1) * pz - z) / (1.62 * pz);
      if (t < 0 || t > 1) continue;
      const sinir = Math.min(0.96, 2.5 * (1 - t));
      if (dx > sinir) continue;
      const kenar = Math.min((sinir - dx) * 2.6, 1);
      en = Math.max(en, (0.35 + 0.4 * t) * (0.4 + 0.6 * kenar) + 0.42 * Math.max(0, 1 - dx * 2.6) * Math.min(1, (1 - t) * 5));
    }
    return en;
  };
}
/** Taşlı deri: düzensiz çokgen hücreler */
export function tasYukseklik(p) {
  const h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  return (a, z) => {
    const x = a / p, y = z / p, i0 = Math.floor(x), j0 = Math.floor(y);
    let f1 = 9, f2 = 9;
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
      const d = Math.hypot(x - i - 0.15 - 0.7 * h(i, j, 1), y - j - 0.15 - 0.7 * h(i, j, 2));
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    return clamp((f2 - f1) * 3.2, 0, 1) * (1.05 - 0.55 * f1);
  };
}

// ---------------------------------------------------------------- BAŞ VE BOYUN
/** Dolu dış biçim (boynuzsuz): işlem listesi. S: { boy, agiz, pul, yele, yarik } */
export function ejderAlani(S) {
  const D = durus(S), { s, O } = D, L = [];
  const ek = (f, k) => L.push(["ek", f, k * s]), cik = (f, k) => L.push(["cik", f, k * s]);
  const U = (f) => D.ust.ic((u, w, z) => f(u / s, w / s, z / s) * s), A = (f) => D.alt.ic((u, w, z) => f(u / s, w / s, z / s) * s);
  let dilL = null;
  const Zt = TABAN, Hb = O[1] - Zt; // boyun boyu

  // Boyun: göğüste kabarık, boğazda ince, ensede kavisli
  const t = (z) => clamp((z - Zt) / Hb, -0.05, 1.3);
  const on = egri([[-0.05, 50], [0.12, 52], [0.32, 50], [0.6, 41], [0.85, 35], [1.05, 30], [1.3, 22]]);
  const arka = egri([[-0.05, 47], [0.14, 42], [0.4, 36], [0.68, 36.5], [0.92, 44], [1.12, 47], [1.3, 40]]);
  const en = egri([[-0.05, 50], [0.12, 48], [0.4, 41], [0.75, 37.5], [1, 39], [1.15, 38], [1.3, 30]]);
  const kesit = (u, w, z) => {
    const q = t(z);
    return kesitUzak(u, w, (u > 0 ? on(q) : arka(q)) * s, en(q) * s, 0.15);
  };
  ek((u, w, z) => smax(kesit(u, w, z), z - (O[1] + 20 * s), 14 * s), 0);

  // Karın plakaları: önde yatay, üst üste binen bantlar
  const ADIM = 13.5 * s, yari = 0.66;
  const dokuFn = S.pul === "zirh" ? zirhYukseklik(19 * s, 15 * s) : S.pul === "tas" ? tasYukseklik(9.5 * s) : S.pul === "pul" ? pulYukseklik(12.5 * s, 8.4 * s) : null;
  const genlik = { pul: 2.5, zirh: 3.0, tas: 2.0 }[S.pul] * s;
  L.push(["sekil", (d, u, w, z) => {
    if (d > 4 || d < -4) return d;
    const f = Math.atan2(Math.abs(w), u + 4 * s), q = t(z);
    const bas = yum((z - O[1] - 2 * s) / (16 * s)); // başa doğru söner
    if (f < yari) {
      const k = z / ADIM - Math.floor(z / ADIM); // 0 altta
      const kenar = yum((yari - f) / 0.1);
      return d - kenar * (1 - bas) * s * (1.2 + 2.0 * (1 - k) * yum(k * 9) - 1.6 * (1 - yum(k * 9)));
    }
    if (!dokuFn || z < Zt + 1) return d;
    const v = yum((f - yari - 0.03) / 0.12) * (1 - yum((q - 1.02) / 0.22));
    return v > 0 ? d - v * genlik * (dokuFn(f * 42 * s, z) - 0.12) : d;
  }, 3.2 * s, (u, w, z, R) => z - R < O[1] + 24 * s]);

  // ---- Üst baş: kafatasından gagamsı burna. Damağı düz (dişlik oturur), burun ucu aşağı kıvrık
  const damak = egri([[-50, -60], [18, -40], [34, -14], [46, -2.6], [118, -2.6], [123, -6], [133, -11]]);
  const ustF = boylam({
    u0: -50, u1: 133, uc: 9,
    c: egri([[-50, 4], [-25, 8], [5, 18], [38, 18], [66, 14], [100, 11], [133, 5]]),
    ust: egri([[-50, 10], [-28, 24], [-5, 27], [20, 27], [40, 23], [56, 19], [78, 16.5], [100, 15.5], [116, 16.5], [127, 13], [133, 7]]),
    alt: egri([[-50, 14], [-25, 28], [5, 40], [30, 34], [44, 26], [66, 24], [100, 22], [118, 20], [127, 17], [133, 10]]),
    en: egri([[-50, 16], [-28, 33], [-5, 43], [16, 44], [36, 38], [54, 31], [76, 26], [96, 22.5], [110, 20.5], [122, 14.5], [133, 5]]),
    kare: egri([[-50, 0], [0, 0.18], [50, 0.45], [95, 0.38], [115, 0.18], [133, 0]]),
  });
  ek(U((u, w, z) => smax(ustF(u, w, z), damak(u) - z, 2.4)), 12);
  // Burun sırtı: iki yanda burundan kaşa çıkan kemik, ortada boğum boğum plakalar
  ek(U(yol([[108, 9, 25, 3.6], [90, 11, 26, 4], [68, 14, 30.5, 4.4], [54, 19, 35, 4.6]])), 5);
  for (let i = 0; i < 6; i++) { const x = 108 - i * 11.5; ek(U(elipsoit([x, 0, 25.4 + i * 1.3 + (i > 3 ? (i - 3) * 2.4 : 0)], [7.4, 5.6 + i * 0.7, 4.2], [1, 0, 0.34])), 1.2); }
  // Burun delikleri
  ek(U(elipsoit([112, 11.5, 20], [12, 8.5, 9], [1, -0.35, 0.3])), 4);
  // Kaş: burun kökünde çatık, arkada dikene çıkar
  ek(U(yol([[74, 15, 27, 2.6], [62, 24, 31, 5], [48, 34, 38, 7], [31, 41, 45, 7.4], [14, 45, 51, 6.2], [-1, 52, 56, 3.8], [-15, 61, 61, 1.2]])), 4);
  // Göz kapağı kabartısı
  ek(U(kure(GOZ.c, GOZ.r + 2.6)), 3);
  // Elmacık: üst dudağın üstünden göz altına, oradan geriye dikene
  ek(U(yol([[92, 25, 6, 2.4], [70, 28.5, 7, 4], [50, 37, 8.5, 6], [28, 45, 8, 7.5], [6, 49, 4, 7], [-16, 54, 1, 4.6], [-38, 60, 0, 1.2]])), 6);
  // ---- Alt çene: dili ve dişliği taşıyan düz ağız tabanı
  const agizTaban = egri([[-16, 40], [22, 26], [36, 9], [48, 2.6], [104, 2.6], [110, 4], [117, 5]]);
  const altF = boylam({
    u0: -16, u1: 117, uc: 7,
    c: egri([[-16, -8], [20, -7], [60, -4], [117, -2]]),
    ust: egri([[-16, 18], [20, 18], [60, 14], [117, 8]]),
    alt: egri([[-16, 28], [12, 28], [36, 22], [62, 17.5], [88, 17], [104, 19], [112, 15], [117, 8]]),
    en: egri([[-16, 40], [14, 41], [34, 36], [56, 29], [84, 23.5], [100, 20], [111, 14], [117, 7]]),
    kare: () => 0.45,
  });
  ek(A((u, w, z) => smax(altF(u, w, z), z - agizTaban(u), 2.4)), 8);
  // Dil: dipte geniş, ucu kalkık; ortası hafif oluk
  const dilF = yol([[30, 0, -3, 11], [52, 0, -3.5, 9.5], [72, 0, -3, 7.6], [86, 0, -0.5, 5], [94, 0, 3.5, 2.4]]);
  dilL = A((u, w, z) => dilF(u, w * 0.8, z) + 1.3 * Math.exp(-w * w / 5));
  // Çene köşesinden geriye dikenler, çene altında sakal dikenleri
  ek(A(yol([[52, 30, -10, 3], [32, 37, -14, 5.5], [10, 43, -18, 7], [-12, 48, -22, 5], [-34, 55, -26, 1.2]])), 5);
  ek(A(yol([[66, 26, -14, 3], [48, 33, -22, 4.6], [24, 40, -32, 1.2]])), 4);
  ek(A(yol([[100, 0, -16, 7.5], [88, 0, -28, 4.6], [73, 0, -39, 1.2]])), 4);
  ek(A(yol([[76, 0, -17, 6], [65, 0, -27, 3.8], [51, 0, -34, 1.2]])), 4);

  // Ense ve çene kasında geriye bakan pullar
  if (dokuFn) {
    const ensePul = D.ust.ic((u, w, z) => {
      const v = yum((22 * s - u) / (14 * s)) * yum((Math.abs(w) - 9 * s) / (7 * s));
      return v > 0 ? v * dokuFn(Math.atan2(Math.abs(w), z - 8 * s) * 40 * s, u + 400 * s) : 0;
    });
    L.push(["sekil", (d, u, w, z) => (d > 4 || d < -4 || z < O[1] - 4 * s ? d : d - genlik * 0.85 * ensePul(u, w, z) * yum((z - O[1] + 4 * s) / (14 * s))), 2.4 * s, (u, w, z, R) => z + R > O[1] - 4 * s && u - R < 40 * s]);
  }

  // ---- Yele: tepeden boynun dibine sırt dikenleri
  if (S.yele !== "yok") {
    const uzun = S.yele === "yelken", cizgi = [];
    for (const [x, z] of [[10, 45], [-10, 42], [-30, 33]]) { const p = D.ust.dis([x * s, 0, z * s]); cizgi.push([p[0], p[2]]); }
    for (let q = 0.93; q > 0.05; q -= 0.155) cizgi.push([-arka(q) * s, Zt + q * Hb]);
    const n = cizgi.length, tepe = [];
    for (let i = 0; i < n; i++) {
      const a = cizgi[Math.max(0, i - 1)], b = cizgi[Math.min(n - 1, i + 1)], p = cizgi[i];
      let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz); tx /= l; tz /= l; // enseden sırta iniş yönü
      const nx = tz, nz = -tx; // dışa (geri-yukarı)
      const boyu = (uzun ? 34 : 25) * s * Math.sin(((i + 1.6) / (n + 1.4)) * Math.PI) ** 0.8, r = (uzun ? 10 : 8.4) * s, y1 = uzun ? 0.35 : 0.8;
      const nk = (h, k, q) => [p[0] + nx * h + tx * k, 0, p[1] + nz * h + tz * k, q];
      const f = yol([nk(-6 * s, -2 * s, r), nk(boyu * 0.35, 0, r * 0.74), nk(boyu * 0.72, boyu * y1 * 0.38, r * 0.4), nk(boyu, boyu * y1, 1.1 * s)]), W = uzun ? 2.8 : 1.8;
      ek((u, w, z) => f(u, w * W, z) * 0.8, 2.5);
      tepe.push(nk(boyu * 0.8, boyu * y1 * 0.5, 0));
    }
    // Yelken: dikenler arasına gerilen zar; dış kenarı içbükey, 2 × 1,3 mm
    if (uzun) {
      for (let i = 0; i + 1 < n; i++) {
        const A0 = cizgi[i], B0 = cizgi[i + 1], a = tepe[i], b = tepe[i + 1];
        const ia = [A0[0] * 0.86 + (O[0] - 6 * s) * 0.14, A0[1]], ib = [B0[0] * 0.86 + (O[0] - 6 * s) * 0.14, B0[1]];
        const c = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2], d0 = [(A0[0] + B0[0]) / 2, (A0[1] + B0[1]) / 2], R0 = Math.hypot(b[0] - a[0], b[2] - a[2]) * 0.62;
        const l0 = Math.hypot(c[0] - d0[0], c[1] - d0[1]) || 1, oc = [c[0] + ((c[0] - d0[0]) / l0) * R0 * 0.72, c[1] + ((c[1] - d0[1]) / l0) * R0 * 0.72];
        const kose = [ia, [a[0], a[2]], [b[0], b[2]], ib];
        let alan = 0;
        for (let q = 0; q < 4; q++) { const e = kose[q], g = kose[(q + 1) % 4]; alan += e[0] * g[1] - e[1] * g[0]; }
        const kn = kose.map((e, q) => { const g = kose[(q + 1) % 4], l = Math.hypot(g[0] - e[0], g[1] - e[1]) || 1, y = alan > 0 ? 1 : -1; return [(y * (g[1] - e[1])) / l, (-y * (g[0] - e[0])) / l, e]; });
        L.push(["ek", (u, w, z) => {
          let m = Math.max(Math.abs(w) - 1.3, R0 - Math.hypot(u - oc[0], z - oc[1]));
          for (const [x, y, e] of kn) m = Math.max(m, (u - e[0]) * x + (z - e[1]) * y);
          return m;
        }, 1.2]);
      }
    }
  }

  // ---- Oymalar
  cik(U(gozAcikligi), 0.8);
  cik(U(elipsoit([117, 18, 22], [6.5, 6.5, 3.6], [1, 0.1, 0.55])), 1.4);
  // Dişliklerin oturduğu yuvalar (damakta ve ağız tabanında 2 mm)
  cik(U((u, w, z) => Math.max(z, -8 - z, 42 - u, w - Math.min(dislik.ust(u), 40), u - 121)), 0.4);
  cik(A((u, w, z) => Math.max(-z, z - 6, 42 - u, w - Math.min(dislik.alt(u), 40), u - 107)), 0.4);
  ek(dilL, 1.6);
  return { L, D, en, on, arka, ADIM };
}

/** Göz: içeriden takılan bilye; kapakların arasından görünür (üst baş çerçevesi, ölçek 1) */
export const GOZ = { c: [42, 27, 24], r: 11, e: birim([0.46, 0.85, 0.2]) };
const gozEk = birim(capraz([0.34, 0, 1], GOZ.e)); // göz yarığının uzun ekseni (öne doğru alçalır)
const gozDik = capraz(GOZ.e, gozEk);
/** Badem biçimli göz yarığı, dışa doğru genişler */
function gozAcikligi(u, w, z) {
  const x = u - GOZ.c[0], y = w - GOZ.c[1], v = z - GOZ.c[2];
  const e = x * GOZ.e[0] + y * GOZ.e[1] + v * GOZ.e[2], a = x * gozEk[0] + y * gozEk[1] + v * gozEk[2], b = x * gozDik[0] + y * gozDik[1] + v * gozDik[2];
  const ac = 1 + Math.max(0, e - 9) * 0.05, A_ = a / ac, B_ = b / ac;
  return Math.max(Math.hypot(A_, B_ + 7.6) - 13.2, Math.hypot(A_, B_ - 8.6) - 13.2, 2 - e);
}

/** Dişlik yuvasının yarı genişliği (çene çerçevesi, ölçek 1) */
export const dislik = {
  ust: egri([[36, 32], [54, 25], [76, 20.5], [96, 17.5], [108, 13.5], [116, 8], [120, 2.5]]),
  alt: egri([[36, 30], [56, 23], [84, 17.5], [95, 14.5], [102, 9.5], [106, 3]]),
};
/** Eğri boyunca incelen yuvarlak kabartı */
function yol(P, n = 4) {
  return boru(yolNokta(P, (P.length - 1) * n).map((p) => [p[0], p[1], p[2], Math.max(0.6, p[3])]));
}

// ---------------------------------------------------------------- İÇ BOŞLUK
export const AMPUL_UST = 144; // ampulün tepesi (lamba-ortak: plaka 58 + duy ağzı 8 + ampul 78)
export const KILIT_R = 30.5; // kaide halkasının girdiği delik
/** Yan basılan yarımda tavanı 45° kapanan kesit: a düzlem içi uzaklık, w yanal, r yarıçap, tavan kesme yüksekliği */
const damla = (a, w, r, tavan) => (w > r * 0.707 ? Math.max((Math.abs(a) + w) * 0.707 - r, w - tavan) : Math.hypot(a, w) - r);

/** Ampul kuyusu, boğaz, göz yuvaları ve boyun yarıkları: içi negatif işlem listesi */
export function boslukAlani(S, T) {
  const { D } = T, { s, O } = D, L = [];
  const enUst = (z) => T.en((z - TABAN) / (O[1] - TABAN)) * s; // boynun yarı genişliği
  // Kuyu: ampulün çevresinde pay; dipte kaide halkası. Tavandaki düz köprü 12 mm'yi geçmez
  const dar = 37.5 * s - 3.7, KR = Math.min(26.8, (dar + 5.9) * 0.7071);
  L.push(["ek", (u, w, z) => {
    w = Math.abs(w);
    const dip = Math.max(damla(u, w, KILIT_R, 39), z - (TABAN + 13.5));
    const kuyu = Math.max(damla(u, w, KR, Math.min(32.5, enUst(z) - 3.7)), z - (AMPUL_UST - 14));
    return Math.min(dip, kuyu);
  }, 0]);
  // Kuyunun tepesi ağza ve göz odalarına açılır
  const yolu = (P) => { const a = P[0], b = P[1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz; return (u, w, z) => { const t = clamp(((u - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1); return damla(Math.hypot(u - a[0] - dx * t, z - a[1] - dz * t), Math.abs(w), a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t); }; };
  const agiz = D.ust.dis([50 * s, 0, -16 * s]), oda = D.ust.dis([16 * s, 0, 18 * s]);
  L.push(["ek", yolu([[0, AMPUL_UST - 16, KR, 32], [6 * s, O[1] + 2 * s, 23 * s, 28 * s]]), 4]);
  L.push(["ek", yolu([[6 * s, O[1] + 2 * s, 23 * s, 28 * s], [agiz[0], agiz[2], 15 * s, 20 * s]]), 3]);
  L.push(["ek", yolu([[4 * s, O[1] + 4 * s, 18 * s, 24 * s], [oda[0], oda[2], 14 * s, 20 * s]]), 3]);
  // Göz yuvası: bilye içeriden girer, kapaklara dayanır; arkası odaya açık
  const U = (f) => D.ust.ic((u, w, z) => f(u / s, w / s, z / s) * s), gr = GOZ.r + 0.25;
  L.push(["ek", U((u, w, z) => {
    const x = u - GOZ.c[0], y = Math.abs(w) - GOZ.c[1], v = z - GOZ.c[2], e = x * GOZ.e[0] + y * GOZ.e[1] + v * GOZ.e[2], q = Math.hypot(x, y, v);
    return e > 0 ? q - gr : Math.max(Math.sqrt(Math.max(0, q * q - e * e)) - gr, -24 - e);
  }), 0]);
  // Boyun yarıkları: karın plakalarının arasında, uçları sivrilen mercekler
  const yarik = [];
  if (S.yarik) for (let k = Math.ceil((TABAN + 22) / T.ADIM); (k + 0.5) * T.ADIM < D.alt.dis([44 * s, 0, -30 * s])[2]; k++) yarik.push(k * T.ADIM);
  for (const z0 of yarik) {
    const W = 25 * s;
    L.push(["ek", (u, w, z) => Math.max(Math.abs(z - z0 - 0.0014 * w * w) - 2.3 * (1 - (w / W) ** 2), Math.abs(w) - W, 8 - u, u - 60 * s), 0]);
  }
  return { L, yarik, KR };
}

// ---------------------------------------------------------------- BOYNUZ
/** Boynuz aileleri: dallar [boy, bükülme, yarıçap]; hepsi tek düzlemde, yan yatık basılır */
export const BOYNUZ = {
  uzun: { don: { M: [2, 25, 43], t: [-0.6, 0.34, 0.72], b: [-0.78, 0.2, -0.6] }, dal: [[[-4, 0, 10.5], [18, 1, 9.8], [38, 9, 8.6], [56, 23, 7], [70, 40, 5.2], [82, 57, 3.3], [94, 72, 1]]], halka: 1 },
  koc: { don: { M: [4, 30, 40], t: [-0.3, 0.72, 0.62], b: [-0.86, 0.12, -0.5] }, dal: [Array.from({ length: 17 }, (_, i) => { const q = i / 16, a = q * 7.0, R = 30 - 19 * q; return [-4 * (1 - q) + R * Math.sin(a) + 2, 30 - R * Math.cos(a) - 2 * q, 12 - 9.6 * q ** 1.15]; })], halka: 1.4 },
  tac: { don: { M: [2, 24, 43], t: [-0.42, 0.4, 0.82], b: [-0.88, 0.1, -0.46] }, dal: [[[-4, 0, 10.5], [22, 2, 8.6], [46, 9, 6], [66, 20, 3.6], [82, 33, 1]], [[8, 2, 8], [22, 18, 5.6], [32, 31, 3.4], [38, 44, 1]], [[14, -1, 7], [36, -13, 4.6], [54, -20, 2.8], [70, -23, 1]]], halka: 0 },
  dal: { don: { M: [2, 25, 43], t: [-0.45, 0.46, 0.77], b: [-0.86, 0.06, -0.5] }, dal: [[[-4, 0, 9.5], [20, 1, 8], [42, 9, 6.8], [62, 22, 5.6], [80, 38, 4], [96, 52, 1]], [[20, 0, 6.5], [36, -13, 5], [54, -20, 3.4], [68, -22, 1]], [[52, 16, 5.5], [70, 11, 4.2], [86, 9, 2.6], [98, 10, 1]], [[70, 30, 4.6], [76, 46, 3.4], [80, 60, 1]]], halka: 0 },
};
export const BOYNUZLAR = Object.keys(BOYNUZ);

/** Boynuzun yatık baskı alanı: (a, b, z ≥ 0). oran: boynuz boyu 0,7–1,2 */
export function boynuzAlani(tur, s, oran) {
  const B = BOYNUZ[tur], sinir = [1e9, 1e9, -1e9, -1e9];
  const dallar = B.dal.map((P) => {
    const N = yolNokta(P.map(([a, b, r]) => [(a > 0 ? a * oran : a) * s, b * oran * s, 0, r * s * (0.6 + 0.4 * oran)]), (P.length - 1) * 4);
    let yolu = 0;
    N.forEach((p, i) => {
      if (i) yolu += Math.hypot(p[0] - N[i - 1][0], p[1] - N[i - 1][1]);
      p[3] = Math.max(0.8, p[3]);
      if (B.halka) p[3] *= 1 + 0.045 * B.halka * Math.cos((yolu / (6.2 * s)) * 6.283) * Math.min(1, p[3] / 5);
      p[2] = 0.72 * p[3];
      sinir[0] = Math.min(sinir[0], p[0] - p[3]); sinir[1] = Math.min(sinir[1], p[1] - p[3]); sinir[2] = Math.max(sinir[2], p[0] + p[3]); sinir[3] = Math.max(sinir[3], p[1] + p[3]);
    });
    return boru(N);
  });
  const kok = B.dal[0][0][2] * s * (0.6 + 0.4 * oran) * (B.halka ? 1 + 0.045 * B.halka : 1);
  const L = dallar.map((f, i) => ["ek", f, i ? 3 * s : 0]);
  L.push(["kes", (a) => -a, 0]); // kök yüzü a = 0'da düz
  return { L, kutu: [0, sinir[1], 0, sinir[2], sinir[3], 26 * s], kok, eksenZ: 0.72 * kok };
}
/** Boynuz çerçevesi, sol yarım (w > 0): kök noktası ve birim eksenler (dünya u, w, z) */
export function boynuzCercevesi(D, tur) {
  const { M, t, b } = BOYNUZ[tur].don, s = D.s, m = D.ust.dis(M.map((v) => v * s)), m0 = D.ust.dis([0, 0, 0]);
  const yon = (v) => { const q = D.ust.dis(v); return birim([q[0] - m0[0], q[1] - m0[1], q[2] - m0[2]]); };
  const T = yon(t), n = birim(capraz(T, yon(b)));
  return { m, t: T, b: capraz(n, T), n };
}

// ---------------------------------------------------------------- DİŞ VE GÖZ
/** Dişlik: 2,2 mm plaka ve üstünde dişler; z yukarı = dişin ucu. (u, w) çene çerçevesi */
export function dislikAlani(ust, s) {
  const sin = ust ? dislik.ust : dislik.alt, u1 = ust ? 119 : 105, PAY = 2.9, L = [];
  L.push(["ek", (u, w, z) => Math.max((Math.abs(w) - sin(u / s) * s + PAY * s) * 0.9, 44 * s - u, u - (u1 - 3) * s, z - 2.2, Math.min(sin(u / s) * s - (PAY + 8.4) * s - Math.abs(w), (u1 - 14) * s - u)), 0]);
  // [u, boy, taban yarıçapı]
  const D_ = ust ? [[113, 7, 2.6], [105, 15.5, 4.2], [94.5, 8, 3.2], [86, 9.5, 3.4], [77, 8, 3.2], [68, 9.5, 3.4], [59, 7.5, 3], [50.5, 6.5, 2.8]] : [[100, 6.5, 2.5], [92, 14, 3.9], [82, 7.5, 3.1], [73, 8.5, 3.2], [64, 7.5, 3], [55.5, 6.5, 2.8]];
  for (const [u, b, r] of D_) {
    const w = (sin(u) - PAY - r * 0.55) * s, e = Math.min(1, w / (10 * s));
    const f = boru([[u * s, w, 0, r * s], [(u - 0.4) * s, w - 0.1 * s, b * 0.45 * s, r * 0.74 * s], [(u - 1.6) * s, w - 0.5 * e * s, b * 0.8 * s, r * 0.4 * s], [(u - 3) * s, w - 1.1 * e * s, b * s, 0.55 * s]]);
    L.push(["ek", (x, y, z) => f(x, Math.abs(y), z), 0.8]);
  }
  return { L, kutu: [42 * s, -34 * s, 0, u1 * s, 34 * s, 18 * s] };
}
/** Göz bilyesi, düz arka yüzü tablada; öne bakan yüzde dikey göz bebeği oyuğu */
export function gozAlani(s) {
  const r = GOZ.r, KUY = 6, L = [];
  L.push(["ek", (x, y, z) => { const e = z / s - KUY, q = Math.hypot(x, y) / s; return (e > 0 ? Math.hypot(q, e) - r + 0.15 : q - r + 0.15) * s; }, 0]);
  L.push(["cik", (x, y, z) => (Math.max(Math.hypot(x / s + 11.6, y / s) - 13.2, Math.hypot(x / s - 11.6, y / s) - 13.2, KUY + r - 2.6 - z / s)) * s, 0.3]);
  return { L, kutu: [-r * s - 1, -r * s - 1, 0, r * s + 1, r * s + 1, (KUY + r) * s + 1], kuyruk: KUY * s };
}
/** Göz çerçevesi (dünya): merkez, dışa yön e, yarık ekseni a, dik b */
export function gozCercevesi(D) {
  const s = D.s, m0 = D.ust.dis([0, 0, 0]), yon = (v) => { const q = D.ust.dis(v); return [q[0] - m0[0], q[1] - m0[1], q[2] - m0[2]]; };
  return { m: D.ust.dis(GOZ.c.map((v) => v * s)), e: yon(GOZ.e), a: yon(gozEk), b: yon(gozDik) };
}
