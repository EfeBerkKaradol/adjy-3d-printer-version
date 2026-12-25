/* KURT — oturan, başı dik kurt; yanak ve boyun yelesi tek akış. Boy ~150 mm */
import { elip, koni, zincir, egri, loft, yigin, art, eks, goz, kulak, tutam, yele, pati, burgulu, yerlestir, yerNokta, clamp, V } from "../alan.mjs";
export const kutu = { x: 52, y: [-56, 68], z: 156 };
const BAS = { t: [0, -13, 119], egim: 8, s: 1.12 };
export const yuz = { c: yerNokta([0, -12, 3], BAS), en: 74 };
const B = (f) => yerlestir(f, BAS), P = (p) => yerNokta(p, BAS);
/** Baş (kendi ekseninde: kafatası ortası sıfır, burun −Y) */
function bas() {
  const taban = yigin(
    art(0, elip([0, 3, 1], [14.5, 15, 11.5])),
    art(4, loft([[0, -3, -1, 11.5, 8, 9.5], [0, -11, -2.6, 9, 6.8, 8.6], [0, -18, -4, 7.4, 5.9, 7], [0, -25, -4.8, 6.3, 5, 5.8], [0, -30, -5, 5, 4.2, 4.8]], { n: 8 })),
    art(6, elip([10, 0, -4], [7.5, 10, 9])),
  );
  const f = yigin(
    ["+", 0, taban],
    art(5, loft([[0, 6, 10, 9, 2.4, 3], [0, -4, 9.6, 9, 2.6, 3], [0, -10.5, 7.2, 7, 2.4, 3]])), // alın; önü dik biter (basamak)
    art(4, zincir([[5, -11.5, 5.4, 2], [9, -9, 7, 2.4], [12.5, -4, 7.2, 2]])), // kaş kemeri
    art(4, zincir([[7.5, -14.5, -3.4, 1.8], [11, -10, -3.4, 2.6], [14, -3, -2, 2.6]])), // elmacık
    art(1.6, elip([3.5, -26, -7.4], [3.3, 5.6, 3.2], [0, 0, 8])), // üst dudak
    art(1.2, loft([[0, -5, -12, 8, 4, 3.4], [0, -15, -12, 6, 3, 3], [0, -23.5, -11.6, 4.3, 2.4, 2.5], [0, -27.5, -11, 2.8, 1.8, 2]])), // alt çene
    eks(0.6, zincir([[0, -34, -9, 0.55], [1.8, -32.8, -10, 0.65], [4.2, -27, -10.4, 0.7], [6.3, -20.5, -10.2, 0.75], [7.8, -15, -9.2, 0.7], [9.8, -11, -7.2, 0.35]])), // ağız
    goz({ c: [6.7, -12.6, 2.6], on: [0.56, -0.82, 0.12], ust: [-0.5, 0.1, 1], r: 3.3, en: 4.8, hU: 1.6, hA: 1.9, kapak: 0.85, k: 1.6 }),
    art(0.5, yigin(["+", 0, elip([0, -32.6, -2.6], [4.2, 3, 2.9])], ["+", 1, elip([0, -33.8, -5], [2, 1.7, 2.4])])), // burun
    eks(0.35, egri([[1.7, -35.8, -3.2, 0.85], [3.1, -34.7, -2.8, 0.95], [4.2, -32.6, -3.6, 0.5]])),
    eks(0.3, zincir([[0, -35.9, -4, 0.35], [0, -35.2, -6.4, 0.5], [0, -34, -9.4, 0.6]])),
  );
  return { taban, f };
}
const kul = kulak({ dip: [9.4, 4, 6.4], uc: [14.8, 1.4, 27], on: [0.42, -1, 0], gen: 7.6, kal: 3.6, cup: 0.5, us: 0.62, sis: 0.06 });
// Tüy akışı: önde aşağı ve ortaya, yanda aşağı-geri
const akis = (p) => { const a = Math.atan2(p[0], -(p[1] - 2)); return a < 1.2 ? [-0.2 * Math.sin(a), 0, -1] : [0.15, 0.4, -1]; };
export function kur() {
  const b = bas(), bT = B(b.taban);
  const govde = yigin(
    art(0, loft([[0, 34, 10, 20, 15, 20], [0, 31, 30, 21, 17, 22], [0, 21, 54, 18, 16, 21], [0, 10, 78, 19, 15, 20], [0, 3, 98, 19, 14, 17], [0, -4, 114, 16, 14, 13]], { n: 9 })),
    art(8, elip([0, -11, 82], [17, 15, 25], [-10, 0, 0])), // göğüs
    art(4, elip([19, 22, 27], [13, 21, 27], [-20, 0, -4])), // uyluk
    art(8, elip([21.5, 6, 33], [9, 12, 13], [-30, 0, 0])), // diz
    art(5, elip([15, 0, 72], [10, 13, 21], [14, 0, 0])), // omuz
    art(3.4, loft([[14.5, -1, 60, 8.6, 10, 9.6], [13.2, -6, 44, 6.9, 7.4, 7], [12.6, -11, 27, 5.8, 6, 5.8], [12.6, -13, 14, 6, 6.2, 5.8], [12.6, -14, 5, 6, 6.4, 6.4]], { n: 8 })), // ön bacak
    art(3, loft([[24, 28, 9, 7, 7, 8], [26, 14, 6.4, 6.4, 6, 6], [26, 0, 4.6, 6.4, 5.4, 5]])), // topuk → ayak
    art(6, elip([0, 40, 14], [11, 10, 12])), // kuyruk dibi
  );
  const taban = yigin(["+", 0, govde], ["+", 8, bT]);
  const tut = [
    ...yele(taban, (z) => 1 + (100 - z) * 0.05, akis, [
      { z: 78, ac: [10, 80, 4], boy: 21, en: 4.6, kal: 2, kalk: 2.4, bur: 14 },
      { z: 88, ac: [24, 125, 6], egik: 4, boy: 21, en: 4.6, kal: 2, kalk: 3, bur: -10 },
      { z: 98, ac: [8, 176, 8], egik: 6, boy: 21, en: 4.6, kal: 2, kalk: 3.4, bur: 10 },
      { z: 107, ac: [34, 172, 7], egik: 8, boy: 20, en: 4.4, kal: 1.9, kalk: 3.4, bur: -8 },
      { z: 117, ac: [100, 175, 4], egik: 6, boy: 18, en: 4.4, kal: 1.9, kalk: 3, bur: 6 },
    ]),
    // yanak yelesi: göz arkasından dışa, geriye ve aşağı üç kat
    ...[[13, -6, 1, 0.5, 17], [13.5, -5, -3.4, 0.1, 18], [12.5, -7, -7.4, -0.2, 17], [10, -9, -11, -0.5, 14], [15.4, 0, 3.6, 0.6, 18], [16, 1, -2, 0.2, 19], [15, 0, -8, -0.3, 18], [11, -3, -13, -0.8, 15]].map(([x, y, z, k, L], i) => tutam(bT, P([x, y, z]), [0.75, 0.75, -0.7 + k], { boy: L, en: 3.4, kal: 1.7, kalk: 5.5, bur: -16, oluk: 0.22 })),
    // tepe ve ense
    ...[[2.6, -3, 12, 13], [6, 2, 12, 15], [2.4, 7, 13, 16], [7, 10, 10, 16], [2.6, 14, 8, 15]].map(([x, y, z, L]) => tutam(taban, P([x, y, z]), [0.12, 1, -0.15], { boy: L, en: 3, kal: 1.5, kalk: 1.8 })),
  ];
  const ince = yigin(["+", 0, taban], art(0.45, ...tut), ["+", 1.4, B(b.f)], ["+", 2.4, B(kul)], pati([12.6, -17], { en: 7, boy: 12, yuk: 7 }), pati([26, -5], { en: 7, boy: 12, yuk: 6.4 }));
  return { taban, tam: ince };
}
/** Aynasız parça: yandan öne dolanan gür kuyruk */
export const ekKutu = [-8, -40, 0, 52, 66, 26];
export const ekParca = () => yigin(art(0.5, ...burgulu([[0, 38, 14, 7], [10, 50, 10, 9], [27, 52, 9.4, 9.6], [40, 38, 9, 9.4], [43.5, 18, 8.6, 8.8], [42, -2, 7.6, 7.4], [38, -17, 5, 4.4], [35, -27, 3, 1]], { tur: 0.9, kal: 2.1, dolu: 0.78 })));
const basKap = B(elip([0, -6, 0], [17.5, 33, 17]));
const yuzKap = (x, y, z) => Math.min(B(elip([0, -25, -4], [10.4, 18, 11]))(x, y, z), B(elip([7.2, -12.6, 2.6], [6.6, 6, 4.8]))(x, y, z)); // oygusuz: göz, burun, ağız
export const motif = {
  tohum: 7, kalinlik: 3.4, gg: 0.00004, dalga: 0.42, serp: { n: 9, R: [5, 7], dis: (p) => p[2] > 84 || (p[1] < 0 && p[2] < 62) }, boyOran: 9,
  // > 0: kapalı bölge (yüz, pençeler, taban)
  kapali: (p) => { const [x, y, z] = p; return Math.max(-basKap(x, y, z), 5 - z, Math.min(-12 - y, 11 - z), Math.min(1 - y, 9 - z, x - 18), 12 - Math.hypot(x, y - 48, z - 14)); },
  kor: (p) => Math.max(6 - p[2], -yuzKap(...p)),
  oyuk: (x, y, z) => Math.max(3 - z, z - (116 - 1.1 * Math.hypot(x, y + 4))),
  vadi: 2.2, boyut: ([x, y, z]) => (z > 95 ? 1.9 : y < 0 && z < 60 ? 1.8 : 2.6), kaburga: () => 2.5, kanal: 1.75,
  genel: (p) => (basKap(...p) < 1.5 ? [6.6, 9.6, -5.4] : p[2] > 66 ? akis(p).map((v) => v * 12) : p[1] < 0 && p[2] < 62 ? [0, 0, -1] : [0.1, 0.5, -1]),
  akis: [
    { gor: "yan", p: [[2, 60], [-4, 48], [-10, 30], [-14, 14]] },
    { gor: "yan", p: [[8, 100], [16, 84], [26, 66], [38, 46], [48, 28]] },
    { gor: "arka", p: [[3, 110], [6, 90], [5, 70], [9, 50], [8, 30], [4, 16]] },
  ],
  volut: [
    { gor: "on", c: [6.4, 130.5], R: 3.6, tur: 1.1, yon: -1, aci: 180, en: 0.6, gobek: 0.9, kuyruk: 8, kor: true },
    { gor: "yan", c: [20, 30], R: 14.5, tur: 1.35, yon: 1, aci: 160, en: 1.9, gobek: 2.8, kuyruk: 18 },
    { gor: "yan", c: [2, 66], R: 9, tur: 1.2, yon: -1, aci: 30, en: 1.6, kuyruk: 14 },
    { gor: "yan", c: [32, 58], R: 7.6, tur: 1.1, yon: 1, aci: 90, kuyruk: 12 },
    { gor: "yan", c: [0, 40], R: 6.6, tur: 1.1, yon: -1, aci: 0, kuyruk: 9 },
    { gor: "arka", c: [11, 40], R: 7.4, tur: 1.2, yon: -1, aci: 0, kuyruk: 12 },
  ],
};
