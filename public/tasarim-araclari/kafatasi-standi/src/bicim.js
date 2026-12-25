/* ==========================================================================
   KURU KAFA — BİÇİM (özgün SDF yontusu; DOM'suz)

   Ön yüz −Y, tabla z = 0. Kafa ayakta basılır: çene ve boyun tablada.
   Göz, burun ve ağız çukurlarının tavanı içeri doğru 45° iner
   (yontu.js doldur()); elmacık ve kaş, altından 45° ile yüze bağlanır.
   ========================================================================== */
import { smin, smax, yumusak, elip, superElip, koni, egri, ayna } from "../../_adjy/yontu.js";

export const ACIK = 15; // ağız açıkken üst kafanın yükselmesi

/** Diş kavsi: s = 0 orta, ±1 azı → [x, y, teğet açısı] */
function kavis(s, R, D, y0) {
  const a = s * 1.25;
  return [(R * Math.sin(a)) / Math.sin(1.25), y0 + ((D * (1 - Math.cos(a))) / (1 - Math.cos(1.25))) * 0.82, a];
}
/** Yarım çenenin dişleri: [{ x, y, z, a, w, b }] */
export function disYer(ust, z, boy, y0) {
  // Yarım kavis: iki kesici, köpek, iki küçük azı, azı
  const g = ust ? [9.8, 8, 8.4, 7.4, 7.4, 8.6] : [7, 7.2, 8, 7.6, 7.8, 8.8], p = [];
  let yol = 0.35;
  g.forEach((w, i) => {
    const s = (yol + w / 2) / 47; yol += w + 0.3;
    const [x, y, a] = kavis(s, ust ? 27.5 : 26, 34, y0), b = boy * (i === 2 ? 1.14 : i === 1 ? 0.93 : 1);
    p.push({ x, y, z: z + ((ust ? -1 : 1) * (b - boy)) / 2, a: a * 0.95, w, b, ust });
  });
  return p;
}
export const DIS = [[true, 41.5, 14, -68.5], [false, 30.2, 12, -65]];
function disler(ust, z, boy, y0) {
  const p = [];
  for (const { x, y, z: zc, a, w, b } of disYer(ust, z, boy, y0)) {
    const dis = superElip([0, 0, 0], [w / 2, 4.8, b / 2], 3.6), ca = Math.cos(a), sa = Math.sin(a);
    p.push((px, py, pz) => {
      px -= x; py -= y; pz -= zc;
      const u = ca * px + sa * py, v = -sa * px + ca * py, t = (ust ? pz : -pz) / b; // köke doğru hafif daralır
      return dis(u * (1 + 0.16 * Math.max(0, t)), v, pz);
    });
  }
  const c = [14, y0 + 16, z], R = 32;
  return ayna((x, y, zz) => {
    const D = Math.sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (zz - c[2]) ** 2) - R;
    if (D > 6) return D;
    let d = 1e3;
    for (const q of p) d = Math.min(d, q(x, y, zz));
    return d;
  });
}

/** @param o { acik: 0|1 } → { f, H, u } */
export function kafa(o = {}) {
  const sus = o.sus || null; // (x, y, z) → oyma derinliği (mm), üst kafanın z'sinde
  const u = o.acik ? ACIK : 0;
  // ------------------------------------------------ üst kafa (kendi z'sinde; u sonradan eklenir)
  const kubbe = elip([0, 16, 113], [66, 66, 58]);
  const alin = elip([0, -20, 112], [51, 49, 48]);
  const art = elip([0, 36, 102], [54, 50, 42]);
  const kafaTaban = koni([0, 16, 40], [0, 12, 92], 38, 56);
  const sakak = ayna(elip([80, -38, 98], [24, 42, 34], [0, 0, 12]));
  const kas = ayna(egri([[0, -67, 95.5, 6.2], [13, -68.5, 99, 7.6], [28, -65, 102, 7.4], [41, -55, 100, 6.4], [48, -46, 93, 5.6]]));
  const kenar = ayna(egri([[48, -46, 93, 5.6], [50, -46, 84, 5.4], [48, -50, 74, 6.6], [42, -54, 67, 8]]));
  const elmacik = ayna(egri([[21, -60, 61, 8.5], [33, -58.5, 64, 9.6], [44, -52, 67.5, 9.4], [54, -38, 72, 7.4], [59.5, -18, 76, 6], [60, 2, 79, 5.4]]));
  const burunKemik = egri([[0, -64, 99, 6], [0, -69, 92.5, 5.8], [0, -72.5, 86, 5.4], [0, -73.5, 81.5, 4.6]]);
  const burunYan = ayna(egri([[8, -66, 88, 5], [12.5, -66, 77, 5.6], [16, -64, 66, 6.6], [16, -63, 56, 7.6]]));
  const ustCene = superElip([0, -42, 57], [28, 26, 18], 2.4);
  const goz = ayna((() => {
    const a = superElip([27, -72, 84], [17.2, 30, 15.8], 2.7, [-6, -13, 7]), b = elip([24, -46, 80], [10, 22, 10]);
    return (x, y, z) => smin(a(x, y, z), b(x, y, z), 6);
  })());
  const burun = ayna((() => { // ters kalp: altta geniş, üstte dar ve derin
    const a = superElip([5.4, -64, 64], [6.8, 22, 9.5], 2.4, [0, 0, 0]), b = superElip([2.4, -66, 73], [4.6, 20, 9], 2.2, [0, 12, 0]);
    return (x, y, z) => smin(a(x, y, z), b(x, y, z), 4);
  })());
  const burunBolme = koni([0, -62, 74], [0, -66.5, 48], 1.2, 1.7);
  // Göz çukurunun yan duvarı: şakağa delik açılmasın
  const yanDuvar = ayna(egri([[46, -45, 92, 4], [46, -34, 88, 5], [47, -46, 82, 4.6], [46, -32, 80, 5.6], [45, -47, 73, 5.6], [44, -30, 74, 7]], 5));
  const ustDis = disler(...DIS[0]);
  const kok = (x, y, z) => (z > 45 && z < 62 ? 0.9 * Math.cos(Math.atan2(Math.abs(x), -(y + 34)) * 11.5) * yumusak(61, 51, z) : 0);
  const ustF = (x, y, z) => {
    let d = smin(kubbe(x, y, z), alin(x, y, z), 22);
    d = smin(d, art(x, y, z), 18);
    d = smin(d, kafaTaban(x, y, z), 18);
    d = smax(d, -sakak(x, y, z), 14);
    let yuz = smin(ustCene(x, y, z) - kok(x, y, z), burunYan(x, y, z), 7);
    yuz = smin(yuz, elmacik(x, y, z), 7);
    d = smin(d, yuz, 7);
    d = smin(d, smin(kas(x, y, z), kenar(x, y, z), 3), 7);
    d = smin(d, burunKemik(x, y, z), 5);
    d = smax(d, -goz(x, y, z), 3.4);
    d = smin(d, yanDuvar(x, y, z), 3);
    d = smax(d, -Math.max(burun(x, y, z), -burunBolme(x, y, z)), 1.8);
    if (sus && Math.abs(d) < 3) d += sus(x, y, z);
    return o.dissiz ? d : smin(d, ustDis(x, y, z), 0.8);
  };
  // ------------------------------------------------ alt çene ve boyun (tablada)
  const govde = ayna(egri([[0, -61, 11, 8.6], [12, -59.5, 11, 8.6], [25, -48, 12, 8], [36, -30, 13.5, 7.4], [44, -10, 15, 7.2], [47, 2, 18, 7]], 6, 1.9));
  const cene = superElip([0, -63, 10], [17, 12, 12.5], 2.8);
  const kol = ayna((() => { // çene kolu: önden arkaya geniş, ince levha
    const a = koni([47, 0, 14], [52, 6, 74 + u], 8.2, 6.2), b = koni([45, -12, 16], [50, -8, 62 + u], 6.2, 4.6);
    return (x, y, z) => smin(a(x, y, z), b(x, y, z), 9);
  })());
  const altKok = ayna(egri([[0, -60, 23, 7.6], [13, -56, 23, 7.6], [24, -43, 23.5, 7.2], [32, -26, 25, 6.6]]));
  const altDis = disler(...DIS[1]);
  const ic = superElip([0, -24, 34 + u / 2], [22.5, 32, 28 + u / 2], 4); // ağız içi dolgusu
  const boyun = koni([0, 22, -6], [0, 18, 62 + u], 37, 41);
  const altF = (x, y, z) => {
    let d = smin(govde(x, y, z), cene(x, y, z), 8);
    d = smin(d, altKok(x, y, z), 6);
    if (sus && Math.abs(d) < 3) d += sus(x, y, z, 1);
    if (!o.dissiz) d = smin(d, altDis(x, y, z), 0.8);
    d = smin(d, kol(x, y, z), 8);
    d = smin(d, boyun(x, y, z), 7);
    return smin(d, ic(x, y, z), 4);
  };
  const f = (x, y, z) => {
    return Math.max(smin(ustF(x, y, z - u), altF(x, y, z), 1.2), -z);
  };
  return { f, H: 172 + u, u };
}
