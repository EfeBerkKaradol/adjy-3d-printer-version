/* ==========================================================================
   TAŞIYICI HEYKEL — figürün uzaklık alanı

   Birim: baş boyu = 10. Z yukarı, ön −Y. Ayakta tepe ≈ 75 (7,5 baş).
   Figür örtülü ve yüzü yalın: omuz pelerini, geniş kollu entari, belde kuşak.
   Kollar yukarıda; dirsekten bele inen kol kumaşı kolu taşır, destek gerekmez.
   ========================================================================== */
import { clamp, yumusak, karis, yBir, yKes, elips, kapsul } from "../../_adjy/kati-ortak.js";

const ax = Math.abs;
/** Ucu yuvarlak koni değil, kesiti elips olan gövde dilimi: z'ye göre (rx, ry, cy) eğrisi */
const egri = (T, z) => {
  if (z <= T[0][0]) return T[0].slice(1);
  for (let i = 1; i < T.length; i++) if (z <= T[i][0]) {
    const a = T[i - 1], b = T[i], p = T[i - 2] || a, q = T[i + 1] || b, h = b[0] - a[0], t = (z - a[0]) / h, r = [];
    for (let k = 1; k < a.length; k++) {
      const m0 = (((b[k] - a[k]) / h + (i > 1 ? (a[k] - p[k]) / (a[0] - p[0]) : (b[k] - a[k]) / h)) / 2) * h, m1 = (((b[k] - a[k]) / h + (i < T.length - 1 ? (q[k] - b[k]) / (q[0] - b[0]) : (b[k] - a[k]) / h)) / 2) * h;
      const t2 = t * t, t3 = t2 * t;
      r.push((2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * m1);
    }
    return r;
  }
  return T[T.length - 1].slice(1);
};
/** Düzlemde (u, v) üçgen uzaklığı */
function ucgen(px, py, a, b, c) {
  const kn = (p, q) => { const ex = q[0] - p[0], ey = q[1] - p[1], wx = px - p[0], wy = py - p[1], t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1); return [Math.hypot(wx - ex * t, wy - ey * t), ex * wy - ey * wx]; };
  const A = kn(a, b), B = kn(b, c), C = kn(c, a), d = Math.min(A[0], B[0], C[0]);
  return (A[1] >= 0 && B[1] >= 0 && C[1] >= 0) || (A[1] <= 0 && B[1] <= 0 && C[1] <= 0) ? -d : d;
}
/** Kumaş kıvrımı: açıya göre sıkışık ve seyrek, tepe yuvarlak, dip keskin (0…1) */
const kivrim = (a, n, faz) => { const w = a + 0.14 * Math.sin(2 * a + faz) + 0.05 * Math.sin(5 * a + 1.7 * faz); const c = Math.cos((n * w) / 2 + faz); return 1.12 - Math.sqrt(c * c + 0.06) * 1.09; };

/**
 * poz: "ayakta" | "diz"; kol: "iki" | "tek" (sağ kol yukarıda, sol yanda)
 * Döner { f(x, y, z) içeride pozitif, sinir, D: gövdenin ayaktakine göre inişi }
 */
export function figur(poz, kol) {
  const D = poz === "diz" ? 19 : 0, cx = poz === "ayakta" ? 0.5 : 0; // gövde kotu, kalça kayması
  // Gövde: z → yarı en, yarı derinlik, merkez y
  const govdeT = [[38, 6.9, 5.3, 0.8], [43, 6.2, 4.8, 0.5], [47, 5.4, 4.2, 0.2], [51, 6.1, 4.8, -0.1], [55, 7.1, 5.1, -0.2], [58.5, 7.4, 4.6, 0.1], [61, 6.4, 3.8, 0.4], [63, 3.6, 3.0, 0.5]];
  const etekT = [[0, 11.6, 10.4, 1.4], [3, 10.6, 9.4, 1.3], [10, 9.3, 8.0, 1.0], [20, 8.5, 7.1, 0.7], [30, 8.1, 6.5, 0.7], [38, 7.8, 6.1, 0.8], [43, 6.7, 5.2, 0.5], [47, 5.6, 4.4, 0.2]];
  // Omuz pelerini: açık boyundan omuza iner, göğsün üstünde biter
  const salT = [[50.5, 9.1, 6.8, -0.1], [54, 9.1, 6.5, -0.1], [57.5, 8.8, 6.0, 0.1], [60, 7.6, 5.2, 0.4], [62, 5.4, 4.3, 0.6], [64, 4.0, 3.6, 0.8]];
  const omuz = [7.6, 0.3, 60.2 - D], dirsek = [15.6, -2.4, 70.2 - D], bilek = [13.6, -3.0, 81.2 - D];
  const inD = [10.6, 0.6, 47.5 - D], inB = [8.6, -5.6, 38.5 - D]; // inen kol: eli önde, eteği tutar

  function govde(x, y, z) {
    // Bel üstü
    const zg = z + D, [rx, ry, cy] = egri(govdeT, zg), kay = cx * yumusak((50 - zg) / 14);
    const X = x - kay, Y = y - cy, q = Math.hypot(X / rx, Y / ry), d = (q - 1) * Math.min(rx, ry) * 0.92;
    return Math.max(d, zg - 63, 40 - zg);
  }
  function sal(x, y, z) {
    const zg = z + D, [rx, ry, cy] = egri(salT, zg), Y = y - cy, a = Math.atan2(x, -Y), t = yumusak((62 - zg) / 9);
    // Önde V inen etek ucu; kıvrımlar boyundan omuza açılır
    const uc = 52.6 + 0.42 * ax(x) + 0.35 * Math.sin(a * 9 + 1), k = 0.6 * t * kivrim(a, 13, 0.4);
    const d = (Math.hypot(x / rx, Y / ry) - 1) * Math.min(rx, ry) * 0.9 + k;
    const dis = Math.max(0, (Math.hypot(x / 7.2, Y / 5.3) - 1) * 5.3); // etek ucunun altı 45° geriye çekik
    return yKes(yKes(d, (uc + 1.1 * dis - 1 - zg) * 0.7, 0.5), zg - 62.2 - 0.12 * (y - 0.5), 0.7);
  }
  function etek(x, y, z) {
    const [rx, ry, cy] = egri(etekT, z), kay = cx * yumusak((z - 8) / 25), X = x - kay, Y = y - cy, a = Math.atan2(X, -Y), t = 1 - clamp(z / 46, 0, 1);
    const am = 0.3 + 1.35 * t ** 0.8, k = kivrim(a, 13, 0.7) * am + 0.22 * kivrim(a, 27, 2.1) * t * t;
    // Hafif burulma: kıvrımlar dizden dolanır
    let d = (Math.hypot(X / rx, Y / ry) - 1) * Math.min(rx, ry) * 0.9;
    // Öne çıkan sol diz kumaşı gerer
    const diz = kapsul(x, y, z, [-3.4, -0.4, 36], [-3.9, -4.6, 20.5], 4.7, 4.0), bald = kapsul(x, y, z, [-3.9, -4.4, 20.5], [-4.2, -3.4, 4], 3.9, 3.6);
    d = yBir(d + k * (1 - 0.8 * Math.exp(-((x + 3.9) ** 2) / 14 - ((z - 20) ** 2) / 130) * (Y < 0 ? 1 : 0)), yBir(diz, bald, 2.5), 4);
    return Math.max(d, z - 46.5);
  }
  function dizcok(x, y, z) {
    // Bir dizi yerde, öteki dikili; etek dikili dizden yere ve geriye dökülür
    const K = [5.0, -12.6, 19.4]; // dikili diz
    const but = kapsul(x, y, z, [2.4, 0.6, 18.6], K, 5.6, 4.3), bald = kapsul(x, y, z, K, [5.1, -11.6, 2], 4.2, 3.5);
    let d = yBir(but, bald, 2);
    // Uyluğun altında sarkan kumaş
    const sark = Math.min(ucgen(y, z, [1, 18], [K[1] + 1, 18.5], [-11, -1]), ucgen(y, z, [1, 18], [-11, -1], [2, -1]));
    d = yBir(d, Math.hypot(Math.max(sark, 0), Math.max(ax(x - 3.4) - 2.6, 0)) - 1.6 + Math.min(Math.max(sark, ax(x - 3.4) - 2.6), 0) * 0.5, 4);
    // Yerdeki diz, baldırı geride
    d = yBir(d, yBir(kapsul(x, y, z, [-2.6, 0.4, 16], [-4.7, -5.2, 4.4], 5.2, 4.3), kapsul(x, y, z, [-4.7, -4.6, 3.6], [-4.0, 11, 2.6], 4.2, 3.2), 3), 4.5);
    // Belden arkaya düşen etek
    const t = clamp(z / 27, 0, 1), rx = karis(10.4, 5.9, t ** 0.75), ry = karis(11.4, 4.8, t ** 0.85), cy = karis(4.2, 0.4, t);
    d = yBir(d, Math.max((Math.hypot(x / rx, (y - cy) / ry) - 1) * Math.min(rx, ry) * 0.85, z - 27), 3.5);
    d = yBir(d, (Math.hypot((x + 0.2) / 11.6, (y - 1.2) / 15.2) - 1) * 11 + Math.max(0, z) * 1.35, 3.5);
    // Kıvrımlar önde dikili dizden, arkada belden açılır
    const a = Math.atan2(x, -(y - 1)), g = yumusak((Math.hypot(x, y - 1) - 4.5) / 6) * yumusak((25 - z) / 9);
    const fi = Math.atan2(K[2] + 1 - z, K[0] + 0.5 - x), u = Math.hypot(K[2] - z, K[0] - x), on = yumusak((-1.5 - y) / 3.5) * yumusak((4.6 - x) / 3) * yumusak((u - 3) / 6);
    const yerDiz = Math.exp(-(((x + 4.7) / 3.6) ** 2) - ((y + 7) / 5) ** 2 - ((z - 5) / 5) ** 2), ust = Math.exp(-(((x - 5) / 4.5) ** 2) - ((y + 13) / 7) ** 2 - ((z - 17) / 9) ** 2);
    d += (1.2 * kivrim(a, 15, 0.9) * g * (1 - on) + 1.25 * kivrim(fi, 17, 0.4) * on) * (1 - 0.8 * yerDiz) * (1 - 0.9 * ust);
    // Etek ucundan görünen ayak
    return yBir(d, Math.max(elips(x, y, z, 5.4, -15.2, 0.2, 2.35, 4.7, 1.9), -z), 0.7);
  }
  const kusak = (x, y, z) => {
    const zg = z + D, [rx, ry, cy] = egri(govdeT, zg), q = Math.hypot(x / rx, (y - cy) / ry), d = (q - 1) * Math.min(rx, ry), s = Math.sin(Math.atan2(x, -y) * 20 + zg * 2.0);
    return Math.hypot(d * 1.0 - 0.25, (zg - 46.4 - 0.12 * y) * 0.8) - 1.0 + 0.14 * s;
  };
  function bas(x, y, zz) {
    const z = zz + D, X = ax(x);
    // Yüz: alın, yanak, çene; burun sırtı, göz çukuru ve dudak yalnız sezdirilir
    let d = elips(x, y, z, 0, 0.1, 70.8, 3.55, 4.3, 4.3);
    d = yBir(d, elips(x, y, z, 0, -1.5, 67.8, 2.5, 2.75, 3.0), 1.8);
    d = yBir(d, kapsul(x, y, z, [0, -3.95, 71.3], [0, -4.7, 69.4], 0.3, 0.5), 0.8);
    d = yKes(d, -elips(X, y, z, 1.6, -4.95, 70.75, 1.15, 1.2, 0.7), 0.9);
    d = yBir(d, elips(x, y, z, 0, -3.95, 67.6, 0.85, 0.45, 0.42), 0.4);
    d = yBir(d, elips(X, y, z, 3.55, 0.5, 69.9, 0.55, 1.0, 1.35), 0.4); // kulak
    // Boyun ve çene altı
    d = yBir(d, kapsul(x, y, z, [0, 1.0, 59], [0, 0.4, 68], 2.35, 2.05), 1.2);
    d = yBir(d, kapsul(x, y, z, [0, 0.2, 63.4], [0, -2.0, 66.4], 1.8, 1.5), 1.2);
    // Saç: alından geriye taranmış, ensede topuz
    const kab = elips(x, y, z, 0, 0.55, 71.1, 4.05, 4.75, 4.75), on = 70.0 + 0.78 * Math.max(0, 1.4 - y) ** 0.95 - 0.9 * yumusak((X - 2) / 1.6);
    let sac = Math.max(kab, (on - z) * 0.75);
    sac = yBir(sac, elips(x, y, z, 0, 2.6, 68.4, 2.9, 2.6, 3.0), 1.6);
    sac = yBir(sac, elips(x, y, z, 0, 5.6, 68.0, 2.35, 2.0, 2.35), 0.55);
    const a = Math.atan2(x, z - 68.2 + (y > 3 ? 0 : 0.6 * (3 - y)));
    sac += 0.16 * (1 - Math.sqrt(Math.sin(a * 7) ** 2 + 0.06));
    return yBir(yBir(d, sac, 0.3), sal(x, y, zz), 0.5);
  }
  /** Kol: s = +1 sağ (x > 0); yukarıda ya da aşağıda */
  function kolYukari(X, y, z) {
    let d = kapsul(X, y, z, omuz, dirsek, 3.0, 2.35);
    // Ön kol, bilekte incelir; el yüke yaslı
    d = yBir(d, kapsul(X, y, z, [dirsek[0], dirsek[1], dirsek[2] + 0.4], bilek, 1.95, 1.4), 0.8);
    // El: ayası içe dönük, dört parmak bitişik, başparmak ayrık
    const e = [bilek[0] - 0.25, bilek[1] + 0.1, bilek[2] + 0.4];
    d = yBir(d, elips(X, y, z, e[0], e[1] + 0.2, e[2] + 2.2, 0.95, 2.0, 2.7), 0.9);
    for (let i = 0; i < 4; i++) { const k = -1.45 + i * 0.95, b = [4.2, 4.9, 4.7, 3.9][i]; d = yBir(d, kapsul(X, y, z, [e[0], e[1] + 0.2 + k, e[2] + 3.4], [e[0] + 0.55, e[1] + 0.25 + k * 1.18, e[2] + 3.4 + b], 0.66, 0.5), 0.45); }
    d = yBir(d, kapsul(X, y, z, [e[0] - 0.1, e[1] - 1.2, e[2] + 1.0], [e[0] - 0.15, e[1] - 3.3, e[2] + 4.3], 0.72, 0.5), 0.5);
    // Kol kumaşı: dirsekten bele iner; ağzı dirseğin üstünde
    const du = ucgen(X, z, [5.4, 59 - D], [dirsek[0] - 0.2, dirsek[2] + 0.5], [7.2, 47.8 - D]);
    const yo = 0.3 + (X - 7) * -0.28, k = 0.42 * Math.sin((X * 0.9 + (z + D) * 0.35) * 1.5);
    d = yBir(d, Math.hypot(Math.max(du, 0), y - yo - k) - karis(1.15, 1.6, yumusak((X - 7) / 9)), 1.5);
    return d;
  }
  function kolAsagi(X, y, z) {
    let d = kapsul(X, y, z, [7.4, 0.3, 59.4 - D], inD, 3.0, 2.6);
    d = yBir(d, kapsul(X, y, z, inD, inB, 2.6, 2.9), 1.4);
    d = yBir(d, kapsul(X, y, z, [9.6, -2.6, 42.5 - D], [8.7, -3.6, 35.4 - D], 2.2, 1.2), 1.6); // sarkan kol ağzı
    d = yBir(d, elips(X, y, z, 7.4, -7.3, 37.3 - D, 1.5, 2.2, 1.35), 0.7);
    for (let i = 0; i < 4; i++) d = yBir(d, kapsul(X, y, z, [6.4 + i * 0.25, -8.0, 38.2 - D - i * 0.75], [4.6 + i * 0.3, -8.4, 37.6 - D - i * 0.8], 0.6, 0.5), 0.3);
    return d;
  }
  const sm = poz === "diz" ? [[-21, -21.5, -1], [21, 19, 92 - D]] : [[-21, -14, -1], [21, 15, 92]];
  const f = (x, y, z) => {
    let d = poz === "diz" ? dizcok(x, y, z) : etek(x, y, z);
    const zg = z + D;
    if (zg > 30) {
      d = yBir(d, govde(x, y, z), poz === "diz" ? 3 : 1.2);
      d = Math.min(d, kusak(x, y, z));
      if (zg > 49) d = yBir(d, bas(x, y, z), 0.4);
      const s = kol === "tek" && x < 0 ? kolAsagi(-x, y, z) : kolYukari(ax(x), y, z);
      d = yBir(d, s, kol === "tek" && x < 0 ? 1.1 : 1.4);
      // Baştaki halka yastık: yük buna oturur
      if (zg > 72) d = yBir(d, Math.hypot(Math.hypot(x, y - 0.6) - 3.0, (zg - 76.2) * 1.05) - 1.5 + 0.12 * Math.sin(Math.atan2(y - 0.6, x) * 14 + (zg - 76) * 2), 0.5);
    }
    return -Math.max(d, -z);
  };
  return { f, sinir: sm, D };
}
