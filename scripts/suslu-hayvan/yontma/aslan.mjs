/* ASLAN — kat kat yeleli baş büstü; ağız kapalı, arkası düz. Boy ~150 mm */
import { elip, zincir, egri, loft, yigin, art, eks, goz, kulak, tutam, isinla, yerlestir, yerNokta, V } from "../alan.mjs";
export const kutu = { x: 66, y: [-66, 30], z: 156 };
const BAS = { t: [0, -14, 86], egim: 4, s: 0.96 }, ARKA = 26;
export const yuz = { c: yerNokta([0, -14, 4], BAS), en: 88 };
const B = (f) => yerlestir(f, BAS), P = (p) => yerNokta(p, BAS);
function bas() {
  const taban = yigin(
    art(0, elip([0, 6, 8], [25, 25, 21])),
    art(8, elip([14, -3, -6], [13, 15, 15])),
    art(6, loft([[0, -8, -3, 16, 13, 14], [0, -20, -5, 13.4, 11, 12.5], [0, -28, -6.4, 11.6, 9.6, 11], [0, -32, -7, 10, 8, 9.6]], { n: 8 })),
  );
  const f = yigin(
    ["+", 0, taban],
    art(5, loft([[0, 4, 26, 13, 3, 6], [0, -10, 21.4, 12, 3.4, 6], [0, -19.5, 14.4, 9.6, 3.4, 6], [0, -28.5, 8.4, 9.2, 3, 6], [0, -36.6, 3.8, 9.4, 2.8, 5]], { n: 8 })), // geniş burun sırtı
    art(7, zincir([[8.6, -20.4, 14.6, 3], [14, -17.6, 16, 4], [20.6, -9, 14.6, 3.6]])), // kaş kemeri
    art(7, zincir([[12.4, -21, 0, 2.6], [18.4, -14, -1, 4], [23, -5, 1, 4]])), // elmacık
    art(1.6, elip([5.9, -31.6, -8.4], [7.4, 8.2, 6.4], [0, 14, 14])), // bıyık yastığı
    art(2.6, elip([0, -28.4, -19], [9.6, 8.6, 6.8])), // çene
    art(4, loft([[0, -4, -19, 14, 6, 7], [0, -16, -18.6, 10, 5, 6], [0, -24, -18.4, 8, 4, 5]])),
    eks(0.8, zincir([[0, -39, -11.4, 0.7], [2, -38.6, -13.6, 0.9], [5.4, -36, -15.2, 1.1], [9.6, -30, -15, 1.2], [12.8, -23, -12.8, 1.1], [15, -17, -9.4, 0.5]])),
    goz({ c: [11.4, -18.4, 7.6], on: [0.46, -0.88, 0.08], ust: [-0.42, 0.1, 1], r: 4.6, en: 6.4, hU: 2.3, hA: 2.5, kapak: 1.1, k: 2.4 }),
    // gözyaşı çizgisi burun yanına iner
    eks(1, zincir([[6.6, -24.4, 4.4, 0.5], [7.4, -28.6, 0.4, 0.8], [8, -32.4, -2.4, 0.5]])),
    art(1.2, yigin(["+", 0, loft([[0, -36.2, 4.2, 9.2, 2.4, 2.4], [0, -39, 1.4, 9, 2.6, 2.6], [0, -40, -2.6, 5, 2.4, 2.4], [0, -39.4, -5.4, 2, 1.8, 2]])])), // burun: ters üçgen
    eks(0.45, egri([[2.8, -42.2, -0.8, 1.3], [5.8, -41, 0.6, 1.7], [8.8, -38, 0.8, 1.1]])),
    eks(0.4, zincir([[0, -42.4, -2.4, 0.55], [0, -41, -7, 0.75], [0, -38.8, -12, 0.8]])),
    // bıyık çukurları
    eks(0.3, ...[[8.6, -38.4, -6.4], [10.8, -35.8, -6], [12.6, -32.2, -5.8], [8.8, -38.2, -9.6], [11.2, -35, -9.4], [13, -31, -9]].map((c) => elip(c, [0.65, 1, 0.65]))),
  );
  return { taban, f };
}
const MZ = 88;
const akis = (p) => { const a = Math.atan2(p[0], p[2] - MZ), g = Math.sin(a / 2) ** 2; return a < 0.5 ? [0.35 + a, 0.7, 0.75] : [Math.sin(a) * (1.15 - 0.55 * g), 0.35, Math.cos(a) - 0.55 * g - 0.12]; };
export function kur() {
  const b = bas(), bT = B(b.taban), arka = (f) => (x, y, z) => Math.max(f(x, y, z), y - ARKA);
  const govde = yigin(
    art(0, loft([[0, 12, 0, 25, 18, 17], [0, 11, 24, 36, 22, 24], [0, 12, 56, 46, 24, 26], [0, 13, 90, 48, 24, 24], [0, 14, 116, 44, 22, 24], [0, 15, 134, 30, 17, 19], [0, 16, 143, 12, 8, 9]], { n: 9 })),
    art(9, elip([0, -6, 34], [24, 18, 30], [-8, 0, 0])), // göğüs yelesi
  );
  const ham = yigin(["+", 0, govde], ["+", 7, bT]), taban = arka(ham); // lüleler kesilmemiş gövdede yürür
  // Yele: yüz çevresinde halkalar; akış dışa, sonra aşağı
  const on = (r, a) => isinla(ham, [Math.max(0.01, r * Math.sin(a)), -90, MZ + r * Math.cos(a)], [0, 1, 0]);
  const tut = [];
  for (const [r, a0, a1, n, q] of [
    [56, 4, 30, 2, { boy: 24, en: 6.2, kal: 2.6, kalk: 4, bur: 16 }], [51, 30, 168, 10, { boy: 29, en: 6.6, kal: 2.6, kalk: 5, bur: 16 }],
    [43, 20, 172, 9, { boy: 30, en: 6.4, kal: 2.7, kalk: 5, bur: -18 }],
    [34, 6, 174, 10, { boy: 30, en: 5.8, kal: 2.6, kalk: 5, bur: 18 }],
    [27, 14, 140, 8, { boy: 26, en: 4.8, kal: 2.3, kalk: 4.4, bur: -14 }],
  ]) for (let i = 0; i < n; i++) { const p = on(r, ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180); if (p) tut.push(tutam(ham, p, akis, { ...q, boy: q.boy * (1 + 0.14 * Math.sin(i * 5.1 + r)), m: 8 })); }
  // göğse inen lüleler
  for (const [x, z, L, bur] of [[6, 52, 30, 14], [15, 50, 32, -14], [25, 48, 30, 12], [9, 34, 28, -12], [20, 32, 27, 14], [31, 34, 26, -10]]) { const p = isinla(ham, [x, -90, z], [0, 1, 0]); if (p) tut.push(tutam(ham, p, [0.12 - x * 0.006, 0, -1], { boy: L, en: 5.6, kal: 2.4, kalk: 3, bur })); }
  // çene altı sakal yaprakları ve tabanı kapatan son sıra
  for (const [x, L] of [[2.4, 21], [7.4, 19], [11.6, 16]]) tut.push(tutam(bT, P([x, -26 + x * 0.5, -24]), [0.1, 0.12, -1], { boy: L, en: 3.6, kal: 2, kalk: 1.5, bur: x > 5 ? -10 : 8 }));
  for (const [x, z, L, bur] of [[4, 27, 28, 8], [13, 27, 28, -10], [22, 28, 29, 10], [30, 30, 31, -8], [36, 34, 34, 8]]) { const p = isinla(ham, [x, -90, z], [0, 1, 0]); if (p) tut.push(tutam(ham, p, [0.05, 0.05, -1], { boy: L, en: 5.8, kal: 2.6, kalk: x > 26 ? 2.2 : 5, bur, m: 8 })); }
  // kulak önünü örten lüleler
  for (const [x, z, y] of [[17, 25, -4], [27, 16, -3]]) tut.push(tutam(bT, P([x, y, z]), P([1, 0.4, 0.9]).map((v, i) => v - P([0, 0, 0])[i]), { boy: 19, en: 4, kal: 2, kalk: 4, bur: 14 }));
  const kul = kulak({ dip: [20, 3, 18], uc: [28, 3.4, 30], on: [0.35, -1, 0.1], gen: 7.4, kal: 4, cup: 0.6, us: 0.42, sis: 0.12 });
  const ince = arka(yigin(["+", 0, taban], art(0.6, ...tut), ["+", 1.6, B(b.f)], ["+", 2, B(kul)]));
  return { taban, tam: ince };
}
const basKap = B(elip([0, -14, 2], [25, 36, 30]));
const yuzKap = B(elip([0, -34, -4], [18, 23, 19.4]));
export const motif = {
  tohum: 5, kalinlik: 3.6, gg: 0.00004, dalga: 0.34, ust: 9, boyOran: 9,
  kapali: ([x, y, z]) => Math.max(-basKap(x, y, z), 5 - z, y - (ARKA - 6)),
  kor: (p) => Math.max(6 - p[2], p[1] - (ARKA - 6), -yuzKap(...p)),
  oyuk: (x, y, z) => Math.max(3.4 - z, y - (ARKA - 3.4), z - (140 - 1.1 * Math.hypot(x, y - 14))),
  vadi: 2.6, boyut: () => 2.8, kaburga: () => 2.7, kanal: 1.9,
  genel: (p) => (p[2] < 58 && p[0] < 38 ? [0.12 - p[0] * 0.006, 0, -1] : akis(p)).map((v) => v * 12),
  akis: [],
  volut: [
    { gor: "on", c: [8, 107], R: 5, tur: 1.2, yon: -1, aci: 180, en: 0.75, gobek: 1.1, kuyruk: 12, kor: true },
    { gor: "yan", c: [-14, 82], R: 5.4, tur: 1.3, yon: 1, aci: 0, en: 0.75, gobek: 1.1, kuyruk: 12, kor: true },
    { gor: "yan", c: [10, 62], R: 9, tur: 1.4, yon: 1, aci: 0, kuyruk: 14 },
    { gor: "yan", c: [10, 100], R: 9, tur: 1.4, yon: -1, aci: 180, kuyruk: 14 },
    { gor: "yan", c: [6, 28], R: 8.4, tur: 1.3, yon: 1, aci: 90, kuyruk: 12 },
  ],
};
