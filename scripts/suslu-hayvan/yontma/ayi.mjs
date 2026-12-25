/* AYI — ağır oturuşlu boz ayı; omuz kamburu, geniş kısa burun, küçük yuvarlak kulak. Boy ~150 mm */
import { elip, zincir, egri, loft, yigin, art, eks, goz, yuvarKulak, tutam, yele, pati, yerlestir, yerNokta, V } from "../alan.mjs";
export const kutu = { x: 52, y: [-62, 66], z: 156 };
const BAS = { t: [0, -20, 121], egim: 7, s: 1.1 };
export const yuz = { c: yerNokta([0, -10, 1], BAS), en: 74 };
const B = (f) => yerlestir(f, BAS), P = (p) => yerNokta(p, BAS);
function bas() {
  const taban = yigin(
    art(0, elip([0, 3, 2], [18, 17, 14.5])),
    art(6, elip([11, 1, -5], [9, 12, 11])),
    art(5, loft([[0, -6, -4, 12.4, 8.6, 9.6], [0, -14, -5.4, 10.6, 7, 8.2], [0, -20.6, -6.2, 9.4, 6.2, 7.4], [0, -24.6, -6.6, 8, 5.4, 6.2]], { n: 8 })),
  );
  const f = yigin(
    ["+", 0, taban],
    art(6, loft([[0, 2, 14, 9, 2.4, 4], [0, -7, 11, 8.6, 2.6, 4], [0, -12.4, 6, 6, 2.2, 4]])), // alın: burun köküne çukurla iner
    art(4.4, zincir([[4.8, -13.4, 6, 2.2], [9, -11, 7.4, 2.8], [13, -5.6, 6.8, 2.5]])), // kaş
    art(5, elip([12, -6, -4], [4.4, 6, 4])), // elmacık
    art(1.8, elip([4.8, -21.4, -8.8], [4.8, 5.6, 4], [0, 0, 10])), // üst dudak
    art(1.4, loft([[0, -4, -13, 8.4, 4, 4], [0, -13, -13.4, 6.6, 3, 3.4], [0, -20, -13, 5, 2.6, 2.8], [0, -23.6, -12.4, 3.4, 2, 2.2]])), // alt çene
    eks(0.6, zincir([[0, -30.4, -10.8, 0.6], [2.4, -29, -12, 0.75], [5.2, -24.6, -12.6, 0.85], [7.4, -17, -11.6, 0.75], [9, -11.6, -10, 0.4]])),
    goz({ c: [6.9, -13.5, 2.2], on: [0.5, -0.86, 0.1], ust: [-0.2, 0.1, 1], r: 3.1, en: 4.1, hU: 1.75, hA: 1.75, kapak: 0.9, k: 1.8, bebek: 1.2 }),
    art(0.5, yigin(["+", 0, elip([0, -28.4, -3.4], [5.8, 3.4, 3.5])], ["+", 1.2, elip([0, -30, -6.4], [3, 2, 3])])), // burun
    eks(0.35, egri([[2.2, -32, -4, 1.05], [4.2, -30.8, -3.6, 1.2], [5.8, -28.2, -4.6, 0.6]])),
    eks(0.3, zincir([[0, -32.1, -5, 0.35], [0, -31.8, -7.8, 0.5], [0, -30, -11, 0.65]])),
  );
  return { taban, f };
}
const akis = (p) => { const a = Math.atan2(p[0], -(p[1] - 2)); return a < 1.1 ? [-0.15 * Math.sin(a), 0, -1] : [0.12, 0.35, -1]; };
export function kur() {
  const b = bas(), bT = B(b.taban);
  const govde = yigin(
    art(0, loft([[0, 32, 8, 27, 18, 24], [0, 30, 30, 29, 21, 27], [0, 22, 58, 27, 21, 27], [0, 12, 84, 26, 21, 24], [0, 2, 102, 23, 19, 20], [0, -10, 118, 18, 17, 15]], { n: 9 })),
    art(9, elip([0, 14, 98], [17, 17, 15], [30, 0, 0])), // omuz kamburu
    art(8, elip([0, -14, 72], [21, 14, 24], [-6, 0, 0])), // göğüs
    art(5, elip([26, 14, 27], [15, 25, 27], [-14, 0, -6])), // uyluk
    art(6, elip([20, -2, 76], [13, 16, 22], [10, 0, 0])), // omuz
    art(4, loft([[20, -4, 62, 12, 13, 12], [18.6, -9, 42, 10.6, 11, 10.5], [18, -13, 24, 9.6, 9.8, 9.4], [18, -15, 8, 9.6, 9.6, 9.6]], { n: 8 })), // ön bacak
    art(4, loft([[32, 24, 9, 9, 9, 9], [34, 8, 8, 9, 8, 8], [34, -4, 6.4, 9, 7, 6.6]])),
    art(5, elip([0, 50, 18], [7, 7, 7])), // güdük kuyruk
  );
  const taban = yigin(["+", 0, govde], ["+", 9, bT]);
  const tut = [
    ...yele(taban, () => 0, akis, [
      { z: 74, ac: [8, 62, 4], boy: 19, en: 4.8, kal: 1.8, kalk: 1.8, bur: 12 },
      { z: 86, ac: [20, 150, 7], egik: 4, boy: 20, en: 5, kal: 1.8, kalk: 2, bur: -10 },
      { z: 97, ac: [10, 172, 8], egik: 8, boy: 20, en: 5, kal: 1.8, kalk: 2.4, bur: 10 },
      { z: 108, ac: [50, 170, 6], egik: 8, boy: 18, en: 4.6, kal: 1.7, kalk: 2.4, bur: -8 },
    ]),
    ...[[17, -3, 0, 0.2, 14], [17, -3, -6, -0.1, 15], [15, -4, -11, -0.4, 14], [11, -6, -15, -0.7, 12], [18, 3, -3, 0.1, 15], [16.5, 3, -10, -0.3, 15]].map(([x, y, z, k, L]) => tutam(bT, P([x, y, z]), [0.6, 0.6, -0.8 + k], { boy: L, en: 3.8, kal: 1.7, kalk: 3.4, bur: -14, oluk: 0.25 })),
    // tepe ve ense akışı
    ...[[3, -4, 15.4, 14], [8, -1, 15, 14], [2.8, 5, 16, 16], [8, 7, 14, 16], [13, 10, 9, 15], [3, 13, 13, 16], [9, 15, 8, 16]].map(([x, y, z, L]) => tutam(taban, P([x, y, z]), [0.15, 1, -0.2], { boy: L, en: 3.8, kal: 1.6, kalk: 1.8, bur: 8 })),
  ];
  const kul = yuvarKulak({ c: [14.6, 3, 14.6], r: 6.6, on: [0.4, -1, 0.1], kal: 0.52 });
  const ince = yigin(["+", 0, taban], art(0.5, ...tut), ["+", 1.6, B(b.f)], ["+", 2.4, B(kul)], pati([18, -17], { en: 10.4, boy: 14, yuk: 9.4, tirnak: 5 }), pati([34, -7], { en: 10, boy: 13, yuk: 9, tirnak: 5 }));
  return { taban, tam: ince };
}
const basKap = B(elip([0, -5, -1], [21, 32, 19]));
const yuzKap = (x, y, z) => Math.min(B(elip([0, -24, -5], [12, 18, 13]))(x, y, z), B(elip([7.4, -13, 2.2], [6.4, 6, 5]))(x, y, z));
export const motif = {
  tohum: 11, kalinlik: 3.5, gg: 0.00004, dalga: 0.45, serp: { n: 12, R: [5.4, 8], dis: (p) => p[2] > 84 || p[1] < -9 }, boyOran: 8,
  kapali: ([x, y, z]) => Math.max(-basKap(x, y, z), 5 - z, Math.min(-14 - y, 13 - z), Math.min(-1 - y, 12 - z, x - 24)),
  kor: (p) => Math.max(6 - p[2], -yuzKap(...p)),
  oyuk: (x, y, z) => Math.max(3 - z, z - (117 - 1.1 * Math.hypot(x, y + 4))),
  vadi: 2.2, boyut: ([x, y, z]) => (z > 96 ? 2.1 : y < 0 && z < 56 ? 2.2 : 2.9), kaburga: () => 2.6, kanal: 1.8,
  genel: (p) => (basKap(...p) < 1.5 && p[2] > 112 ? [6, 9.6, -6] : p[2] > 60 ? akis(p).map((v) => v * 12) : p[1] < 0 && p[2] < 62 ? [0, 0, -1] : [0.1, 0.4, -1]),
  akis: [
    { gor: "on", p: [[4, 104], [7, 90], [6, 76], [7, 60]] },
    { gor: "yan", p: [[0, 58], [-6, 48], [-11, 30], [-15, 14]] },
    { gor: "yan", p: [[12, 108], [24, 88], [34, 68], [44, 46], [48, 26]] },
    { gor: "arka", p: [[3, 110], [8, 90], [7, 70], [12, 50], [10, 30], [5, 16]] },
  ],
  volut: [
    { gor: "on", c: [7, 135], R: 4.4, tur: 1.2, yon: -1, aci: 180, en: 0.65, gobek: 1, kuyruk: 9, kor: true },
    { gor: "yan", c: [18, 31], R: 16.5, tur: 1.4, yon: 1, aci: 160, en: 2.1, gobek: 3, kuyruk: 18 },
    { gor: "yan", c: [2, 70], R: 11, tur: 1.25, yon: -1, aci: 30, en: 1.8, kuyruk: 14 },
    { gor: "yan", c: [30, 66], R: 8.4, tur: 1.2, yon: 1, aci: 90, kuyruk: 12 },
    { gor: "arka", c: [14, 40], R: 9, tur: 1.3, yon: -1, aci: 0, kuyruk: 12 },
    { gor: "arka", c: [10, 84], R: 7.4, tur: 1.2, yon: 1, aci: 180, kuyruk: 12 },
  ],
};
