/* CEYLAN — bacakları altında toplu yatan, uzun boyunlu ceylan; halkalı lir boynuz. Boy ~150 mm */
import { elip, zincir, egri, loft, yigin, art, eks, goz, kulak, tutam, yele, yerlestir, yerNokta, V } from "../alan.mjs";
export const kutu = { x: 40, y: [-66, 86], z: 156 };
const BAS = { t: [0, -26, 100], egim: 26, s: 0.95 };
export const yuz = { c: yerNokta([0, -14, 3], BAS), en: 56 };
const B = (f) => yerlestir(f, BAS), P = (p) => yerNokta(p, BAS);
/** Baş: küçük kafatası, iri göz, ince burun */
function bas() {
  const taban = yigin(
    art(0, loft([[0, 8, 0, 7.6, 7, 7.6], [0, 0, 1, 9.6, 8.2, 9.4], [0, -9, 0.4, 9.2, 7.4, 9], [0, -17, -1.4, 6.6, 5.8, 6.8], [0, -25, -2.8, 4.8, 4.6, 5.2], [0, -32, -3.6, 4.4, 4.1, 4.5], [0, -36, -4, 3.7, 3.4, 3.8]], { n: 8 })),
    art(3, elip([5, -2, -5.4], [4, 7.6, 6.4])),
  );
  const f = yigin(
    ["+", 0, taban],
    art(3, loft([[0, 3, 8.6, 5.4, 1.8, 3], [0, -8, 7.4, 5, 1.8, 3], [0, -17, 3.4, 2.8, 1.2, 2.4], [0, -29, 0, 2.6, 1.1, 2.2]])),
    art(4.4, zincir([[5.2, -14.4, 4, 1.1], [8, -10.4, 6, 1.7], [8.4, -4.6, 5, 0.8]])),
    art(1.4, elip([2.4, -32, -5.2], [2.8, 4.2, 2.8])),
    art(1.2, loft([[0, -13, -7.8, 4, 2.6, 2.2], [0, -23, -8, 3.4, 2.2, 2], [0, -31, -8.6, 2.9, 1.9, 2], [0, -33.8, -8.2, 2.2, 1.5, 1.6]])),
    eks(0.45, zincir([[0, -37.6, -6.6, 0.5], [2.2, -35.8, -7.2, 0.75], [4.2, -31, -7, 0.85], [5, -26, -6, 0.8], [5.6, -22.4, -4.8, 0.3]])),
    goz({ c: [7.2, -10, 1.8], on: [0.88, -0.44, 0.14], ust: [-0.3, 0.3, 1], r: 4.1, en: 5.9, hU: 2.6, hA: 2.2, kapak: 0.8, k: 1.8, bebek: 1.35 }),
    eks(0.4, zincir([[7.6, -16, -0.8, 0.8], [5.8, -21, -1.6, 0.5]])),
    art(0.5, yigin(["+", 0, elip([0, -36.4, -2.2], [3.7, 2.5, 2.7])], ["+", 0.8, elip([0, -36.8, -4.2], [1.8, 1.7, 2])])),
    eks(0.35, egri([[1.5, -38.8, -2.5, 0.8], [2.9, -38, -1.9, 0.95], [4, -36, -2.2, 0.55]])),
  );
  return { taban, f };
}
/** Halkalı lir boynuz: yukarı-geri açılır, uçta içe-öne döner */
function boynuz() {
  const Y = [[4.6, -24, 104, 3.1], [6.2, -20, 112, 2.9], [10.8, -13, 122, 2.6], [14.6, -7, 132, 2.4], [14, -4, 142, 2], [10.6, -5.4, 151.5, 1.35]], d = [], m = 46;
  for (let i = 0; i < m; i++) { const u = (i / (m - 1)) * (Y.length - 1), a = Math.min(Y.length - 2, u | 0), g = u - a, q = [0, 1, 2, 3].map((e) => { const p = (k) => Y[Math.min(Y.length - 1, Math.max(0, k))][e], A = p(a - 1), B = p(a), C = p(a + 1), D = p(a + 2); return 0.5 * (2 * B + (C - A) * g + (2 * A - 5 * B + 4 * C - D) * g * g + (3 * B - A - 3 * C + D) * g ** 3); }), r = q[3] + (i > 5 && i < 36 ? (i % 3 === 0 ? 0.42 : 0) : 0); d.push([q[0], q[1], q[2], r, r]); }
  return loft(d, { n: 1 });
}
const akis = (p) => { const a = Math.atan2(p[0], -(p[1] + 8)); return a < 1.2 ? [-0.1 * Math.sin(a), 0, -1] : [0.15, 0.5, -1]; };
export function kur() {
  const b = bas(), bT = B(b.taban), tut = [];
  const govde = yigin(
    art(0, loft([[0, 66, 22, 11, 11, 18], [0, 54, 25, 17, 15.6, 24], [0, 36, 25, 18.4, 15.4, 25], [0, 16, 24.6, 17.6, 15, 24.6], [0, 0, 27, 16, 16.4, 27], [0, -12, 30, 11.6, 13, 22]], { n: 8 })),
    art(8, loft([[0, 2, 30, 13, 17, 17], [0, -5, 44, 10, 14, 13], [0, -13, 58, 7.8, 10.6, 9.6], [0, -17.4, 72, 6.8, 8.6, 8], [0, -18.6, 86, 6.6, 7.8, 7.6], [0, -23, 98, 6.8, 7.4, 7]], { n: 8 })), // boyun
    art(7, elip([0, -16, 34], [9, 8, 14], [-14, 0, 0])), // göğüs
    art(4, elip([11.4, -2, 27], [7.6, 13, 18], [16, 0, 0])), // omuz
    art(5, elip([13.4, 46, 24], [11, 20, 20], [-14, 0, 0])), // but
    art(2.6, loft([[13, 4, 17, 7, 7, 7], [14, -10, 14, 6, 6, 6], [13.4, -24, 10.4, 4.8, 4.8, 5], [13, -33, 8, 4.3, 4.3, 4.6]])), // ön kol → diz
    art(1.6, loft([[13.6, -34, 6.2, 4, 4, 4.8], [16.4, -22, 5, 4, 4, 4.6], [19, -8, 4.6, 4, 4, 4.6], [19.8, 0, 4.4, 4.4, 4.6, 4.6], [20.2, 8, 3, 3, 2.4, 3]])), // incik → toynak
    art(3, loft([[15, 42, 20, 9, 10, 10], [21, 28, 14, 7.4, 7.4, 8], [22.4, 24, 10, 6, 6, 7]])), // arka diz
    art(2, loft([[20, 64, 10, 5.4, 6, 7], [23, 54, 6.6, 4.8, 5, 6], [25.4, 38, 5, 4.2, 4.2, 5], [26.4, 24, 4.8, 4.2, 4.2, 5], [26.4, 17, 4, 3.6, 3.4, 4]])), // topuk → arka toynak
  );
  const taban = yigin(["+", 0, govde], ["+", 4, bT]);
  // çatal toynaklar
  const toynak = (x, y, r) => [...art(0.5, loft([[x, y - 1, 5, r, r, 5], [x + 0.3, y + 4, 4.2, r * 1.12, r, 4.4], [x + 0.6, y + 9.6, 2.2, r * 0.85, r * 0.5, 2.4]], { n: 4 })), ...eks(0.4, zincir([[x + 0.5, y + 2, 8.6, 0.7], [x + 0.7, y + 6, 6.6, 0.8], [x + 0.9, y + 12, 2, 0.8]]))];
  // boyun dibinde yaprak yaka
  tut.push(...yele(taban, (z) => -8 - (z - 40) * 0.2, akis, [
    { z: 40, ac: [0, 62, 3], egik: 4, boy: 20, en: 4.2, kal: 1.7, kalk: 3, bur: 0 },
    { z: 50, ac: [18, 120, 4], egik: 6, boy: 20, en: 4, kal: 1.7, kalk: 3, bur: -10 },
    { z: 60, ac: [0, 150, 5], egik: 6, boy: 18, en: 3.6, kal: 1.6, kalk: 2.6, bur: 10 },
  ]));
  // sırt boyunca yatık yapraklar ve kuyruk
  for (const [y, x, L] of [[8, 2.6, 18], [20, 3.4, 18], [32, 2.6, 18], [44, 3.4, 17]]) tut.push(tutam(taban, [x, y, 42], [0.25, 1, 0], { boy: L, en: 3.6, kal: 1.6, kalk: 1.4, bur: 14 }));
  for (const [x, L, e] of [[0.6, 24, 3.6], [3.4, 19, 3]]) tut.push(tutam(taban, [x, 72, 33], [x * 0.03, 0.4, -1], { boy: L, en: e, kal: 1.8, kalk: 3, bur: 6 }));
  for (const [x, y, L] of [[1.8, -4, 10], [2, 4, 13], [5, 5, 13]]) tut.push(tutam(taban, P([x, y, 9]), [0.12, y < 0 ? -1 : 1, -0.4], { boy: L, en: 2.4, kal: 1.4, kalk: 1.4, bur: 8 }));
  const kp = P([7, 5, 4]), kul = kulak({ dip: kp, uc: V.t(kp, [19, 8, 17]), on: [0.35, -1, 0.1], gen: 5.2, kal: 3.2, cup: 0.6, us: 0.5, sis: 0.3 });
  const ince = yigin(["+", 0, taban], toynak(19.8, 0, 4.7), toynak(26.4, 14, 4.7), ["+", 0.7, B(b.f)], art(0.5, ...tut), ["+", 1.4, kul], ["+", 1.2, boynuz()]);
  return { taban, tam: ince };
}
const basKap = B(elip([0, -13, -1], [14, 29, 15]));
const yuzKap = (x, y, z) => Math.min(B(elip([0, -32, -4], [12, 14, 12]))(x, y, z), B(elip([8.2, -10.6, 2], [6, 8.4, 6.6]))(x, y, z), B(elip([0, -3, 9], [9, 15, 6]))(x, y, z), B(elip([9, 4, 4.6], [6.4, 7, 6.6]))(x, y, z), B(elip([7.6, -7, 6], [5.6, 7, 4]))(x, y, z));
export const motif = {
  tohum: 9, kalinlik: 3.2, gg: 0.00004, dalga: 0.4, serp: { n: 7, R: [5, 6.6], dis: (p) => p[2] > 60 || p[2] < 14 || p[1] < -4 || p[1] > 54 }, boyOran: 9,
  kapali: ([x, y, z]) => Math.max(-basKap(x, y, z), 5 - z, Math.min(11 - z, x - 9), Math.min(5 - x, z - 70, -20 - y)),
  kor: (p) => Math.max(6 - p[2], -yuzKap(...p)),
  oyuk: (x, y, z) => Math.max(3 - z, z - (92 - 1.1 * Math.hypot(x, y + 19))),
  vadi: 1.8, boyut: ([x, y, z]) => (z > 52 ? 1.65 : 2.5), kaburga: ([, , z]) => (z > 52 ? 2.1 : 2.4), kanal: 1.6,
  genel: (p) => (p[2] > 44 ? [0, 0.1, -1] : p[1] > 58 ? [0.25, 0.1, -1] : [0, 1, -0.3]),
  akis: [
    { gor: "yan", p: [[-18, 90], [-18, 72], [-14, 54], [-2, 40], [16, 34], [36, 32]] },
    { gor: "yan", p: [[-6, 22], [10, 16], [24, 20]] },
    { gor: "yan", p: [[34, 36], [52, 34], [64, 22], [66, 10]] },
    { gor: "arka", p: [[2, 42], [6, 32], [5, 20], [9, 6]] },
    { gor: "arka", p: [[8, 42], [13, 32], [12, 20], [16, 8]] },
    { gor: "on", p: [[3, 80], [4, 62], [6, 44], [5, 26]] },
  ],
  volut: [
    { gor: "yan", c: [-22, 98], R: 3.6, tur: 1.2, yon: 1, aci: 0, en: 0.6, gobek: 0.9, kuyruk: 8, kor: true },
    { gor: "yan", c: [47, 27], R: 12, tur: 1.35, yon: 1, aci: 160, en: 1.8, gobek: 2.6, kuyruk: 18 },
    { gor: "yan", c: [-1, 30], R: 8.4, tur: 1.2, yon: -1, aci: 30, en: 1.5, gobek: 2.2, kuyruk: 14 },
    { gor: "yan", c: [21, 30], R: 6.4, tur: 1.1, yon: 1, aci: 90, kuyruk: 12 },
  ],
};
