/* GEYİK — kemer boyunlu, yaprak yeleli kızıl geyik büstü; boynuzlar dolu ve dik çatallı. Boy ~150 mm */
import { elip, zincir, egri, loft, yigin, art, eks, goz, kulak, tutam, yele, yerlestir, yerNokta, V } from "../alan.mjs";
export const kutu = { x: 58, y: [-62, 52], z: 156 };
const BAS = { t: [0, -10, 83.5], egim: 32, s: 1.02 };
export const yuz = { c: yerNokta([0, -16, 2], BAS), en: 66 };
const B = (f) => yerlestir(f, BAS), P = (p) => yerNokta(p, BAS);
/** Baş: ense +Y, burun −Y; ince uzun burun, geniş alın */
function bas() {
  const taban = yigin(
    art(0, loft([[0, 10, -0.6, 8.6, 7.4, 9], [0, 0, 0.4, 10.4, 8.2, 11], [0, -10, 0, 10, 7.6, 10.6], [0, -20, -1.6, 7, 6, 7.8], [0, -30, -3, 5.2, 4.9, 5.8], [0, -38, -3.8, 4.9, 4.5, 5], [0, -42.5, -4.2, 4.2, 3.8, 4.2]], { n: 8 })),
    art(3, elip([5.6, -2.4, -6.4], [4.4, 9, 8])), // yanak
  );
  const f = yigin(
    ["+", 0, taban],
    art(3, loft([[0, 3, 8.6, 6, 1.8, 3], [0, -8, 7.6, 5.4, 1.8, 3], [0, -20, 3.6, 3, 1.3, 2.6], [0, -34, 0.4, 2.8, 1.2, 2.4]])), // alın ve burun sırtı
    art(4.4, zincir([[5.6, -16, 3.8, 1.2], [8.2, -12, 5.7, 1.8], [8.8, -5.6, 5, 0.9]])), // kaş
    art(2, zincir([[8.6, -14.5, -2.6, 1.3], [7, -21, -3.4, 1.3], [5.6, -27, -3.8, 0.9]])), // elmacık
    art(1.4, elip([2.6, -38, -5.4], [3, 4.8, 3])), // üst dudak
    art(1.2, loft([[0, -16, -9, 4.4, 2.8, 2.4], [0, -28, -9, 3.8, 2.4, 2.2], [0, -37, -9.6, 3.3, 2, 2.2], [0, -40, -9.2, 2.4, 1.6, 1.8]])), // alt çene
    eks(0.45, zincir([[0, -44.4, -7.2, 0.45], [2.4, -42.4, -7.8, 0.7], [4.6, -37, -7.6, 0.85], [5.5, -31, -6.6, 0.8], [6.2, -27, -5.4, 0.3]])), // ağız
    goz({ c: [7.9, -11.8, 2.2], on: [0.88, -0.44, 0.14], ust: [-0.3, 0.32, 1], r: 3.6, en: 5.2, hU: 2.1, hA: 1.9, kapak: 0.8, k: 1.8, bebek: 1.35 }),
    eks(0.4, zincir([[8.2, -17.2, 0, 0.75], [6.6, -21.4, -0.8, 0.5]])), // gözyaşı çukuru
    art(0.5, yigin(["+", 0, elip([0, -42.8, -2.2], [4.5, 2.9, 3.2])], ["+", 1, elip([0, -43.4, -4.6], [2.2, 2, 2.4])])), // burun
    eks(0.35, egri([[1.8, -45.6, -2.6, 0.8], [3.4, -44.6, -1.9, 1], [4.7, -42.4, -2.2, 0.6]])),
    eks(0.3, zincir([[0, -46, -3.8, 0.35], [0, -45.2, -6.6, 0.5]])),
  );
  return { taban, f };
}
/** Boynuz: ana dal + beş çatal; hepsi 45°'den dik, dolu. Sıra: [yol [x, y, z, r]] */
const DAL = [
  [[4.6, -6, 86, 3.4], [7, -4, 94, 3.1], [14, 2, 104, 2.8], [24, 8, 115, 2.6], [32, 10, 128, 2.5], [34, 6, 140, 2.1], [30.5, 0, 151, 1.45]],
  [[7, -5, 93, 2.4], [9, -12, 99, 2.4], [11.6, -19.4, 107, 2], [12, -23, 116, 1.45]], // kaş çatalı
  [[12, 0, 101.4, 2.4], [18, -5.4, 109, 2.3], [23, -11, 118, 2.1], [23.6, -14, 127, 1.45]],
  [[25, 8.6, 116.6, 2.4], [33.6, 4.6, 125, 2.2], [40.6, 0, 134, 2.1], [43, -3, 143, 1.45]],
  [[32.4, 9.6, 130, 2.3], [40, 11, 138, 2.1], [46, 10.6, 146.6, 1.95], [47.4, 9, 152.6, 1.45]],
  [[33.6, 8, 134, 2.2], [33, 14.6, 142, 2], [30, 19, 150, 1.45]],
];
const boynuz = () => art(1.4, ...DAL.map((d) => loft(d.map(([x, y, z, r]) => [x, y, z, r, r]), { n: 6, oluk: 0.5 })));
// Tüy akışı: önde aşağı-ortaya, yanda aşağı-geri
const akis = (p) => { const a = Math.atan2(p[0], -(p[1] - 10)); return a < 1.2 ? [-0.15 * Math.sin(a), 0, -1] : [0.1, 0.35, -1]; };
export function kur() {
  const b = bas(), bT = B(b.taban), tut = [];
  const govde = yigin(
    art(0, loft([[0, 13, -4, 20, 21, 23], [0, 13, 10, 22, 23.4, 26], [0, 14, 26, 19.6, 22, 26], [0, 15, 42, 15, 18.6, 20.4], [0, 12, 58, 12.4, 15.6, 16.6], [0, 5, 72, 10.8, 12.6, 13], [0, -3, 82, 9.4, 9.4, 10]], { n: 9 })),
    art(9, elip([0, -10, 30], [12, 8, 14], [-14, 0, 0])), // göğüs
    art(6, elip([13.6, 13, 22], [9, 15, 17], [10, 0, 0])), // omuz
  );
  const taban = yigin(["+", 0, govde], ["+", 5, bT]);
  // taban çanağı: akantus yaprakları
  for (const [L, n, f, e, k] of [[26, 6, 0, 6, 2.6], [17, 6, 0.5, 5, 1.8]]) for (let i = 0; i < n; i++) { const a = ((i + f) / (n - 0.5)) * Math.PI, y0 = 13, z = 2; if (a > 3.2) continue; let r = 2; while (govde(r * Math.sin(a), y0 - r * Math.cos(a), z) < 0) r += 0.5; tut.push(tutam(govde, [Math.max(0.01, r * Math.sin(a)), y0 - r * Math.cos(a), z], [0, 0, 1], { boy: L, en: e, kal: 1.8, kalk: k, bur: 0, m: 8 })); }
  // boyun yelesi: üst üste yaprak halkaları, önde uzun
  tut.push(...yele(taban, (z) => (z > 60 ? 5 : 13), akis, [
    { z: 36, ac: [0, 60, 3], egik: 4, boy: 17, en: 4.2, kal: 1.8, kalk: 3, bur: 8 },
    { z: 45, ac: [14, 100, 4], egik: 10, boy: 21, en: 4.4, kal: 1.8, kalk: 3.4, bur: -12 },
    { z: 55, ac: [0, 112, 5], egik: 12, boy: 21, en: 4.4, kal: 1.8, kalk: 3.4, bur: 10 },
    { z: 63, ac: [16, 128, 5], egik: 16, boy: 20, en: 4, kal: 1.7, kalk: 3, bur: -12 },
    { z: 70, ac: [48, 172, 6], egik: 14, boy: 20, en: 4, kal: 1.7, kalk: 2.4, bur: 10 },
  ]));
  // tepe tutamları ve boynuz dibindeki yaprak çelenk
  for (const [x, y, L] of [[1.8, -4, 13], [4.4, -7, 11]]) tut.push(tutam(bT, P([x, y, 9]), [0.12, -1, -0.5], { boy: L, en: 2.6, kal: 1.4, kalk: 1.4, bur: 8 }));
  for (const [x, y, L] of [[2, 5, 16], [5.6, 6, 16]]) tut.push(tutam(taban, P([x, y, 9]), [0.12, 1, -0.4], { boy: L, en: 3.2, kal: 1.5, kalk: 1.8, bur: 8 }));
  const kp = P([8, 5, 4.6]), kul = kulak({ dip: kp, uc: V.t(kp, [21, 6, 14]), on: [0.25, -1, 0.15], gen: 6, kal: 3.4, cup: 0.6, us: 0.5, sis: 0.3 });
  const ince = yigin(["+", 0, taban], ["+", 0.8, B(b.f)], art(0.5, ...tut), ["+", 1.6, kul], boynuz(), art(0.8, elip([5.6, -5, 91.4], [4.6, 4.6, 1.7], [-20, 0, 0])));
  return { taban, tam: ince };
}
const basKap = B(elip([0, -14, -1], [15, 33, 16]));
const yuzKap = (x, y, z) => Math.min(B(elip([0, -38, -4], [12, 14, 12]))(x, y, z), B(elip([8.6, -12.4, 2.2], [6, 7.6, 6]))(x, y, z), B(elip([0, -4, 9], [10, 16, 6]))(x, y, z), B(elip([10, 4, 5], [7, 8, 7]))(x, y, z), B(elip([8, -8, 6], [6, 7, 4]))(x, y, z));
export const motif = {
  tohum: 5, kalinlik: 3.3, gg: 0.00004, dalga: 0.4, serp: { n: 5, R: [5, 6.4], dis: (p) => p[2] > 36 || p[1] < -4 || p[1] > 24 }, boyOran: 9,
  kapali: ([x, y, z]) => Math.max(-basKap(x, y, z), 5 - z),
  kor: (p) => Math.max(6 - p[2], -yuzKap(...p)),
  oyuk: (x, y, z) => Math.max(3 - z, z - (78 - 1.1 * Math.hypot(x, y - 4))),
  vadi: 2, boyut: ([x, y, z]) => (z > 34 ? 1.75 : 2.4), kaburga: ([, , z]) => (z > 34 ? 2.4 : 2.5), kanal: 1.7,
  genel: () => [0, 0.4, -1],
  akis: [
    { gor: "yan", p: [[-8, 70], [-6, 54], [-8, 38], [-12, 16]] },
    { gor: "yan", p: [[4, 74], [10, 60], [14, 46]] },
    { gor: "yan", p: [[14, 72], [22, 56], [27, 38], [30, 16]] },
    { gor: "on", p: [[4, 62], [7, 46], [8, 30], [5, 12]] },
    { gor: "arka", p: [[2, 72], [7, 54], [4, 38], [10, 24], [7, 8]] },
    { gor: "arka", p: [[9, 62], [13, 46], [11, 32], [17, 18], [15, 6]] },
  ],
  volut: [
    { gor: "yan", c: [-8, 78], R: 4.4, tur: 1.2, yon: 1, aci: 0, en: 0.65, gobek: 1, kuyruk: 10, kor: true },
    { gor: "yan", c: [12, 28], R: 12, tur: 1.35, yon: 1, aci: 0, en: 1.8, gobek: 2.5, kuyruk: 18 },
  ],
};
