/* AT — kavisli boyunlu asil at büstü; yelesi geriye alev gibi akar. Boy ~150 mm */
import { elip, zincir, egri, loft, yigin, art, eks, goz, kulak, tutam, indir, isinla, yerlestir, yerNokta, V } from "../alan.mjs";
export const kutu = { x: 40, y: [-60, 66], z: 156 };
const BAS = { t: [0, -17, 117], egim: 50, s: 1.1 };
export const yuz = { c: yerNokta([0, -18, 0], BAS), en: 84 };
const B = (f) => yerlestir(f, BAS), P = (p) => yerNokta(p, BAS);
/** Baş: ense y=+10, burun −Y; alın +Z */
function bas() {
  const taban = yigin(
    art(0, loft([[0, 9, -1, 9.4, 8, 10], [0, -1, 0, 11, 8.8, 12.5], [0, -11, 0, 11, 8.4, 13], [0, -22, -1.4, 8.4, 7.2, 9.4], [0, -33, -2.6, 6.9, 6, 7], [0, -42, -3.2, 6.9, 5.8, 6.8], [0, -47, -3.8, 6, 5, 6]], { n: 8 })),
    art(2.4, elip([6.2, -3.4, -8], [5, 11, 10.4])), // ganaş (yanak diski)
  );
  const f = yigin(
    ["+", 0, taban],
    art(3, loft([[0, 2, 8.4, 5, 1.6, 3], [0, -12, 7.6, 5, 1.8, 3], [0, -26, 5, 3.6, 1.6, 3], [0, -40, 2.4, 3.4, 1.4, 3]])), // burun kemiği
    art(4, zincir([[6.8, -16.4, 4.6, 1.6], [9, -12.6, 5.6, 2], [9.8, -7, 5, 1.7]])), // göz üstü
    art(2.2, zincir([[9.4, -15.5, -2.4, 1.3], [8.2, -22, -3, 1.4], [6.6, -29, -3.6, 1]])), // yüz çıkıntısı
    art(2, elip([5, -42.5, -1], [3.6, 5, 4.4])), // burun kanadı
    art(1.8, elip([0, -47.5, -5.4], [5.4, 4, 4])), // üst dudak
    art(1.6, loft([[0, -20, -9, 5, 3, 2.6], [0, -32, -9.8, 4.6, 2.8, 2.6], [0, -41, -11.2, 4.8, 3, 3.4], [0, -45, -11, 3.6, 2.4, 2.8]])), // alt dudak, çene ucu
    eks(0.6, zincir([[0, -51.4, -8.4, 0.5], [3, -49, -9, 0.6], [5.4, -44, -8.8, 0.7], [6.4, -38, -7.6, 0.6], [6.6, -34, -6.4, 0.3]])),
    eks(0.4, egri([[4.6, -48.6, -1.8, 1.2], [6.6, -46.4, 0.2, 2.1], [7.6, -43.2, 1.2, 1.8], [8, -40.4, 0.2, 0.7]])), // burun deliği
    goz({ c: [8.7, -12.6, 2.6], on: [0.93, -0.32, 0.22], ust: [-0.2, 0.1, 1], r: 3.5, en: 4.7, hU: 2.3, hA: 1.9, kapak: 0.9, k: 1.4, bebek: 1.2 }),
  );
  return { taban, f };
}
/** Boyun ve baş kütlesi (yele de bunun üstünde yürür) */
function kutle() {
  const b = bas(), bT = B(b.taban);
  const govde = yigin(
    art(0, loft([[0, 14, -4, 21, 22, 26.5], [0, 14, 14, 22.5, 24, 29], [0, 15, 36, 21, 24, 31.5], [0, 17, 58, 15, 21.5, 24], [0, 12, 82, 12.4, 18.5, 18], [0, 3, 102, 11, 15, 14], [0, -8, 116, 10, 11, 11]], { n: 9 })),
    art(12, elip([0, -14, 42], [13, 9, 18], [-16, 0, 0])), // göğüs
    art(7, elip([14.6, 14, 30], [10.4, 18, 24], [12, 0, 0])), // omuz
    art(4, loft([[6.4, 13, 108, 2.4, 3, 3], [10.6, 12, 80, 4, 5, 5], [13, 2, 54, 4.6, 6, 6], [13, -6, 38, 4, 5, 5]])), // boyun kası
  );
  const taban = yigin(["+", 0, govde], ["+", 5, bT]);
  return { b, bT, govde, taban };
}
export function kur() {
  const { b, bT, govde, taban } = kutle(), tut = [];
  // Taban çanağı: yukarı açılan akantus yaprakları
  for (const [L, n, f, e, k] of [[34, 6, 0, 6.4, 3], [22, 6, 0.5, 5.4, 2]]) for (let i = 0; i < n; i++) { const a = ((i + f) / (n - 0.5)) * Math.PI, y0 = 14, z = 2; if (a > 3.2) continue; let r = 2; while (govde(r * Math.sin(a), y0 - r * Math.cos(a), z) < 0) r += 0.5; tut.push(tutam(govde, [Math.max(0.01, r * Math.sin(a)), y0 - r * Math.cos(a), z], [0, 0, 1], { boy: L, en: e, kal: 1.8, kalk: k, bur: 0, m: 8 })); }
  // perçem
  for (const [x, y, L, k] of [[1.6, 6, 28, 0], [3.6, 5, 23, 0.22], [2.4, 8, 18, 0.1]]) tut.push(tutam(bT, P([x, y, 12]), V.c(P([k * 20 - 0, -20, 0]), P([0, 0, 0])), { boy: L, en: 2.8, kal: 1.4, kalk: 1.8, bur: 8 }));
  const kp = P([5, 6, 7]), kul = kulak({ dip: kp, uc: V.t(kp, [2.4, -3, 17]), on: [0.5, -1, 0], gen: 4.8, kal: 3.2, cup: 0.6, us: 0.55, sis: 0.24 });
  const ince = yigin(["+", 0, taban], ["+", 0.8, B(b.f)], art(0.5, ...tut), ["+", 1.6, kul]);
  return { taban, tam: ince };
}
/** Yele: ense sırtından tek yana (+x) dökülen uzun lüleler; aynasız */
export const ekKutu = [-14, -34, 20, 40, 66, 150];
export function ekParca() {
  const { taban } = kutle(), l = [], N = 13;
  for (let i = 0; i < N; i++) {
    const s = i / (N - 1), z = 131 - 72 * s, y = [-14, -4, 6, 14, 20.5, 26, 30.5, 34, 36.5, 38.5, 40, 41.5, 43][i];
    for (const [x, L, e, yk, ar, kk, kat] of [[-1.5, 40, 4.4, 1.1, 0.5, 4.4, 0], [1, 52, 5, 1, 0.12, 7, 1], [4.5, 44, 4.6, 0.7, -0.1, 4.6, 2]]) {
      const p = i < 6 ? isinla(taban, [x, y + kat * 1.5, 175], [0, 0, -1]) : isinla(taban, [x, 90, z + 3 - kat * 3], [0, -1, 0]); if (!p) continue;
      const yon = (q) => { const g = Math.min(1, Math.max(0, q[0]) / 8); return [yk * (1 - g) + 0.05, ar + 0.12 * g, -0.25 - g]; };
      l.push(tutam(taban, p, yon, { boy: L * (1 - 0.25 * s) * (1 + 0.14 * Math.sin(i * 2.7 + kat * 2)), en: e, kal: 2, kalk: kk, bur: [7, -9, 5][(i + kat) % 3], gom: 0.9, m: 10 }));
    }
  }
  return yigin(art(0.5, ...l));
}
const basKap = B(elip([0, -20, -2], [14, 36, 19]));
const yuzKap = (x, y, z) => Math.min(B(elip([0, -44, -4], [14, 14, 14]))(x, y, z), B(elip([10, -12.8, 2.6], [6, 7.6, 6.6]))(x, y, z), B(elip([0, -14, 8], [6.4, 26, 7]))(x, y, z));
export const motif = {
  tohum: 3, kalinlik: 3.3, gg: 0.00004, dalga: 0.4, serp: { n: 7, R: [5, 7], dis: (p) => p[2] > 100 }, boyOran: 9,
  kapali: ([x, y, z]) => Math.max(-basKap(x, y, z), 5 - z),
  kor: (p) => Math.max(6 - p[2], -yuzKap(...p)),
  oyuk: (x, y, z) => Math.max(3 - z, z - (113 - 1.1 * Math.hypot(x, y - 2))),
  vadi: 2, boyut: ([x, y, z]) => (z > 84 ? 2 : 2.7), kaburga: () => 2.5, kanal: 1.75,
  genel: () => [0, 0.5, -1],
  akis: [
    { gor: "yan", p: [[-4, 104], [2, 88], [4, 70], [0, 50], [-8, 34], [-14, 18]] },
    { gor: "yan", p: [[16, 100], [24, 80], [26, 60], [28, 40], [30, 20]] },
    { gor: "on", p: [[4, 60], [6, 44], [9, 30], [6, 12]] },
  ],
  volut: [
    { gor: "yan", c: [-14, 104], R: 5, tur: 1.25, yon: 1, aci: 0, en: 0.65, gobek: 1, kuyruk: 12, kor: true },
    { gor: "yan", c: [12, 42], R: 12, tur: 1.3, yon: 1, aci: 0, en: 1.9, gobek: 2.6, kuyruk: 20 },
    { gor: "yan", c: [12, 72], R: 8, tur: 1.2, yon: -1, aci: 180, en: 1.5, kuyruk: 16 },
    { gor: "yan", c: [6, 88], R: 6.6, tur: 1.1, yon: 1, aci: 0, kuyruk: 14 },
    { gor: "arka", c: [12, 40], R: 8, tur: 1.2, yon: -1, aci: 0, kuyruk: 14 },
  ],
};
