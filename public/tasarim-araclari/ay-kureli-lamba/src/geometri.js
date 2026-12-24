/* ==========================================================================
   AY KÜRELİ LAMBA — geometri (katılar manifold-3d ile)

   Üç baskı parçası, hepsi desteksiz:
     ay    : altı açık küre, ağzı tablada. Kraterler ve düzlükler bu dosyadaki
             gürültü ve krater üretiminden gelir; dış yüz kabartma, duvarın
             kalınlığı ise ışıktaki koyu-açık lekelerdir.
     ayak  : kaidesiyle tek parça. Bantlar yatay kesitleriyle tanımlı alanlardan
             (yumuşak birleşim) ağa çevrilir; yuva, kanal ve oluk sonra oyulur.
             Kablo kaideden bir bandın içindeki kanaldan yuvaya çıkar.
     duy   : duyu taşıyan boru (_adjy/lamba-ortak.js), ayağa çevrilip kilitlenir.

   Ay ayağın çanağına oturur; ampul ay kaldırılınca değişir.
   ========================================================================== */
import {
  TAU, clamp, yumusak, karistir, egri, copKur, levha, donel, duyAyagi, duyKilidi, kabloOluk, kaideKenar, kanal, agdan, enBuyuk,
  ampulUzak, dengeHesap, HALKA, DUY, DUY_ALT, AYAK,
} from "../../_adjy/lamba-ortak.js";

export const VARSAYILAN = { t: 1.2, pay: 0.25, ampulPay: 15, aci: 16, ince: 2 };
export const SINIR = { D: [110, 180], boy: [240, 330] };
export const AYAKLAR = ["sarmal", "halka", "yaprak"];

const KH = 18; // kaidenin üst yüzü
const AC = 0.755; // kürenin açıldığı yer: merkezin 0,755 R altı (49° sarkma)

// ---------------------------------------------------------------- AY
const rastgele = (a) => () => {
  a = (a + 0x6d2b79f5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const P = (() => { const r = rastgele(4127), p = new Float32Array(4096); for (let i = 0; i < 4096; i++) p[i] = r(); return p; })();
const dugum = (x, y, z) => P[(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & 4095];
function gurultu(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = yumusak(x - X), v = yumusak(y - Y), w = yumusak(z - Z);
  const k = (a, b) => karistir(karistir(dugum(X, Y + a, Z + b), dugum(X + 1, Y + a, Z + b), u), 0, 0);
  return karistir(karistir(k(0, 0), k(1, 0), v), karistir(k(0, 1), k(1, 1), v), w);
}
const kat = (x, y, z, f, n) => { let t = 0, a = 0.5, s = 0; for (let i = 0; i < n; i++) { t += a * gurultu(x * f + i * 17.3, y * f - i * 9.1, z * f + i * 5.7); s += a; f *= 2.1; a *= 0.52; } return t / s; };
const yon = (boylam, enlem) => { const b = (boylam * Math.PI) / 180, e = (enlem * Math.PI) / 180; return [Math.sin(b) * Math.cos(e), -Math.cos(b) * Math.cos(e), Math.sin(e)]; };
// Koyu düzlükler: [boylam, enlem, yarıçap°, ağırlık]; boylam 0 öndedir
const DUZLUK = [[-32, 34, 27, 1], [2, 42, 15, 0.8], [30, 20, 20, 1], [47, -6, 14, 0.8], [-44, -4, 22, 0.95], [-14, -22, 13, 0.75], [66, 26, 11, 0.7], [140, 14, 24, 0.9], [-128, -20, 20, 0.8], [178, -30, 16, 0.7], [-165, 38, 14, 0.7]]
  .map(([b, e, r, a]) => ({ d: yon(b, e), c: (r * Math.PI) / 180, a }));
const KRATER = (() => {
  const r = rastgele(911), l = [];
  // Işın saçan genç kraterler
  for (const [b, e, c] of [[8, -48, 0.12], [-58, 14, 0.075], [22, 58, 0.07], [100, -12, 0.1], [-110, 30, 0.09]]) l.push({ d: yon(b, e), c, genc: 1 });
  for (let i = 0; i < 420; i++) {
    const z = 2 * r() - 1, f = TAU * r(), q = Math.sqrt(1 - z * z);
    l.push({ d: [q * Math.cos(f), q * Math.sin(f), z], c: 0.026 * Math.pow(1 - 0.985 * r(), -0.42), genc: 0 });
  }
  return l;
})();
// Yön başına bakılacak kraterler: 14 × 14 × 14 kova
const KOVA = 14, kovalar = new Map();
KRATER.forEach((k, i) => {
  const u = Math.min(1, k.c * 1.9 + 0.13);
  for (let a = 0; a < KOVA; a++) for (let b = 0; b < KOVA; b++) for (let c = 0; c < KOVA; c++) {
    const m = [a, b, c].map((v) => ((v + 0.5) / KOVA) * 2 - 1);
    if (Math.hypot(m[0] - k.d[0], m[1] - k.d[1], m[2] - k.d[2]) < u) { const n = a * 196 + b * 14 + c; (kovalar.get(n) || kovalar.set(n, []).get(n)).push(i); }
  }
});
/** Birim yönde [dış kabartma mm, duvar kalınlığı mm]; olc: R / 70 */
function ayYuzey(x, y, z, olc, t0) {
  let deniz = 0;
  const g = kat(x + 3, y, z, 3.1, 4);
  for (const m of DUZLUK) {
    const a = Math.acos(clamp(x * m.d[0] + y * m.d[1] + z * m.d[2], -1, 1)) / m.c;
    if (a < 1.6) deniz = Math.max(deniz, m.a * yumusak((1.32 - a + (g - 0.5) * 1.5) / 0.55));
  }
  let h = 0, koyu = 0, acik = 0;
  const i = (v) => Math.min(KOVA - 1, Math.floor(((v + 1) / 2) * KOVA));
  for (const n of kovalar.get(i(x) * 196 + i(y) * 14 + i(z)) || []) {
    const k = KRATER[n], a = Math.hypot(x - k.d[0], y - k.d[1], z - k.d[2]) / k.c;
    if (a > 1.9) continue;
    const sil = k.genc ? 1 : 1 - 0.65 * deniz, der = Math.min(0.95, 5.2 * Math.pow(k.c, 0.8)) * sil;
    const cuk = a < 1 ? (1 - a * a) ** 0.8 : 0, dudak = Math.exp(-(((a - 1.02) / 0.2) ** 2));
    h += -der * cuk + 0.45 * der * dudak + (k.c > 0.07 && a < 0.3 ? der * 0.55 * (1 - a / 0.3) ** 2 : 0);
    koyu = Math.max(koyu, sil * cuk * (k.genc ? 0.25 : 0.7) * Math.min(1, k.c / 0.045));
    acik = Math.max(acik, sil * dudak * (k.genc ? 1 : 0.7));
  }
  for (const k of KRATER.slice(0, 5)) {
    const c = clamp(x * k.d[0] + y * k.d[1] + z * k.d[2], -1, 1), a = Math.acos(c);
    if (a > k.c * 6 || a < k.c) continue;
    // Işınlar: krater çevresinde açıya bağlı şeritler
    const u = [k.d[1], -k.d[0], 0.001], L = Math.hypot(...u), e1 = u.map((q) => q / L), e2 = [k.d[1] * e1[2] - k.d[2] * e1[1], k.d[2] * e1[0] - k.d[0] * e1[2], k.d[0] * e1[1] - k.d[1] * e1[0]];
    const f = Math.atan2(x * e2[0] + y * e2[1] + z * e2[2], x * e1[0] + y * e1[1] + z * e1[2]);
    const s = Math.max(0, Math.sin(f * 5 + 2 * Math.sin(f * 2 + k.c * 90))) ** 4;
    acik = Math.max(acik, 0.85 * s * (1 - a / (k.c * 6)));
  }
  const ince = kat(x, y, z, 11, 3) - 0.5;
  h += 0.5 * (kat(x - 7, y, z, 5.2, 3) - 0.5) * (1 - 0.6 * deniz) + 0.16 * ince - 0.22 * deniz;
  const t = t0 + 0.12 + 1.05 * deniz + 0.5 * koyu * (1 - 0.5 * deniz) - 0.38 * acik + 0.55 * ince * (1 - 0.3 * deniz) + 0.3 * (g - 0.5);
  return [clamp(h, -1.1, 0.75) * Math.min(1.15, olc), clamp(t, 1.0, 2.7)];
}

/** İç yüz: tepede küre yerine koni; böylece düz tavan kalmaz, en dik yer 75° olur */
const TEPE = Math.cos(Math.PI / 6);
const icYuz = (r, z) => (z < TEPE ? r : (r * (1 + TEPE / (1 - TEPE))) / (Math.sqrt(1 - z * z) / 0.5 + z / (1 - TEPE)));

/** Ay yalnız çapa, ayağın gövdesi yalnız biçime bağlı: yazı ve renk değişirken yeniden hesaplanmaz */
const onbellek = {};
function sakla(G, ad, imza, yap) {
  if (onbellek[ad]?.imza !== imza) {
    const m = yap().getMesh();
    onbellek[ad] = { imza, kose: m.vertProperties.slice(), uc: m.triVerts.slice() };
  }
  return agdan(G, onbellek[ad].kose, onbellek[ad].uc);
}
function ayYap(G, R, t0) {
  const olc = R / 70, n = Math.round(clamp(R * 5.6, 320, 480) / 4) * 4;
  const yay = (ic) => G.M.sphere(1, n).warp((p) => {
    const L = Math.hypot(p[0], p[1], p[2]) || 1, x = p[0] / L, y = p[1] / L, z = p[2] / L;
    // Ağza yakın yerde kabartma silinir: çanağa pürüzsüz oturur
    const [h, t] = ayYuzey(x, y, z, olc, t0), s = yumusak((z + AC - 0.02) / 0.14);
    const d = R + h * s, r = ic ? icYuz(d - karistir(1.5, t, s), z) : d;
    p[0] = x * r; p[1] = y * r; p[2] = z * r;
  });
  return yay(false).subtract(yay(true)).trimByPlane([0, 0, 1], -AC * R);
}

// ---------------------------------------------------------------- AYAK
/** Elipsin (yarı eksen a, b) işaretli uzaklığı, yaklaşık */
const elips = (x, y, a, b) => { const k = Math.hypot(x / a, y / b), q = Math.hypot(x / (a * a), y / (b * b)); return q < 1e-9 ? -Math.min(a, b) : (k * (k - 1)) / q; };
const yumMin = (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1); return karistir(b, a, h) - k * h * (1 - h); };

/** Kolların z'ye göre merkezi, dönüşü ve kesiti: t 0 (kaide) … 1 (yuvanın dibi) */
function kollar(S, L, birles) {
  const tm = 1 - birles / L; // kolların kaynaştığı yer
  if (S.ayak === "halka") {
    const enc = Math.min(50, 0.44 * tm * L), o = 0.44 * tm;
    const w = egri([[0, 9], [0.145 * tm, 0.46 * enc], [o, enc], [karistir(o, tm, 0.36), 0.8 * enc], [karistir(o, tm, 0.8), 0.2 * enc], [tm, 0], [1, 0]]);
    const a = egri([[0, 11], [0.4, 7.8], [0.8, 7.5], [1, 9]]), b = egri([[0, 14], [0.35, 15], [0.8, 11], [1, 12]]);
    const f = (t) => (-34 + 62 * t) * (Math.PI / 180); // halka önden bakınca açık durur
    return [1, -1].map((s) => (t) => ({ x: s * w(t) * Math.cos(f(t)), y: s * w(t) * Math.sin(f(t)), f: f(t), a: a(t), b: b(t) }));
  }
  const n = S.kol;
  const ac = Math.min(n === 2 ? 27.5 : 24.5, 8 + 0.25 * tm * L); // kısa ayakta kollar daha az açılır, eğim dik kalır
  const rc = egri([[0, 16], [0.3 * tm, ac], [0.55 * tm, ac], [karistir(0.55 * tm, tm, 0.6), 0.52 * ac], [tm, 5.5], [1, 5]]);
  const a = egri([[0, 8], [0.5, 6.2], [1, 8]]), b = egri([[0, 13], [0.5, n === 2 ? 14.5 : 11], [1, 11]]);
  const don = Math.min(TAU * (n === 2 ? 0.72 : 0.62), 0.0335 * L);
  return Array.from({ length: n }, (_, k) => (t) => { const f = Math.PI / 2 + (TAU * k) / n + don * t; return { x: rc(t) * Math.cos(f), y: rc(t) * Math.sin(f), f, a: a(t), b: b(t) }; });
}

/**
 * Bütün lamba. S: { ayak, kol, D, boy, yazi: null | [[[x, y], …], …] (mm, kaidenin ön yüzünde, merkezli) }
 */
export function lambaKur(G, S, A) {
  copKur(G);
  const R = S.D / 2;
  // Yapraklar 238 mm'lik baskı boyuna sığıp ayı kavrasın: ay belli bir yükseklikten yukarı çıkmaz
  const enUzun = S.ayak === "yaprak" ? Math.floor((175 + (1 + AC) * R) / 5) * 5 : Infinity;
  const boy = Math.min(enUzun, Math.max(S.boy, Math.ceil(R + 185))), zc = boy - R;
  const za = Math.min(zc - 38, zc + R - 2.8 - A.ampulPay - 78.4), ust = za - DUY.agiz; // duyun ağzı, plakanın üstü
  const z0 = zc - AC * R, zs = Math.min(ust - AYAK.enAz, z0 - 1); // ayın ve duy borusunun oturduğu yüzler
  const zy = Math.min(zs - 8, ust - DUY_ALT - 9); // yuvanın dibi
  const L = zy - KH;

  const ay = sakla(G, "ay", `${R}|${A.t}`, () => ayYap(G, R, A.t));
  let bosluk = Infinity;
  for (let i = 0; i <= 200; i++) { const a = karistir(-Math.asin(AC), Math.PI / 2, i / 200), r = R - 2.8; bosluk = Math.min(bosluk, ampulUzak(r * Math.cos(a), 0, zc + r * Math.sin(a), za)); }

  // --- boyun ve çanak: duy yuvasını saran boyun, ayı taşıyan yapraklara açılır
  const kure = (z, p) => Math.sqrt(Math.max(0, (R + p) ** 2 - (z - zc) ** 2));
  const boyunR = (z) => 18.8 + 7.2 * yumusak((z - zy) / Math.max(8, zs - zy));
  // Yaprak kökü 47° ile iner; kollar onun da, yuvanın da altında birleşir. Boyun oradan 45° açılır, sarkan uç kalmaz
  const zKok = z0 - (kure(z0, 1) - 14) / 1.06, birles = Math.max(12, zy - zKok + 14);
  const yaprakli = S.ayak === "yaprak", K = yaprakli ? [] : kollar(S, L, birles);
  const kokR = (z) => (yaprakli ? 15.5 + 15 * Math.exp(-(z - KH) / 7) : 26 * Math.exp(-(z - KH) / 8) - 8);
  // Küçük ayda duy yuvası ayın çok altında kalır: boyun, yaprak köklerine kadar uzar
  const yTavan = Math.max(zs + 2, z0 - (kure(z0, 1) + 3.4 - 30) / 1.06);
  const n0 = 5, canak = S.ayak === "sarmal" && S.kol === 3 ? 3 : 4;
  const govdeYar = yaprakli ? egri([[0, 18], [0.35, 14.5], [0.7, 15], [1, 19]]) : null;

  const govdeYap = () => {
    // Yatay kesitlerden alan: her z için kolların yerleri bir kez hesaplanır
    let sz = NaN, KS = [], bR = 0, kR = 0, gR = 0, don = 0;
    let enR = 0;
    const alan = ([x, y, z]) => {
      if (z !== sz) {
        sz = z;
        const t = clamp((z - KH) / L, -0.05, 1.12);
        KS = t <= 1.08 ? K.map((k) => { const q = k(clamp(t, 0, 1)); return { ...q, c: Math.cos(q.f), s: Math.sin(q.f) }; }) : [];
        bR = z > zy - birles ? yumMin(boyunR(z) + 0.5, (z - zy + birles) * 1.05, 5) : -60;
        kR = kokR(z);
        gR = govdeYar ? govdeYar(clamp(t, 0, 1)) + 0.01 : 0;
        don = 2.4 * t;
        enR = Math.max(kR, bR, gR + 4, ...KS.map((k) => Math.hypot(k.x, k.y) + Math.max(k.a, k.b))) + 10;
      }
      const r = Math.hypot(x, y);
      if (r > enR) return enR - r - 6; // yüzeyden uzak: ayrıntı gerekmez
      let d = yumMin(r - kR, r - bR, 9);
      for (const k of KS) { const u = x - k.x, v = y - k.y; d = yumMin(d, elips(u * k.c + v * k.s, -u * k.s + v * k.c, k.a, k.b), 7); }
      if (gR) d = yumMin(d, r - gR - 3.4 * Math.cos(n0 * (Math.atan2(y, x) - don)), 7);
      return -Math.max(d, KH - 2 - z, z - yTavan);
    };
    const gen = 66;
    const ayak = G.M.levelSet(alan, { min: [-gen, -gen, KH - 5], max: [gen, gen, yTavan + 3] }, A.ince, 0);

    return ayak.add(yapraklar(G, yaprakli ? S.kol : canak, R, zc, { zKok, z0, kure, kisa: !yaprakli }));
  };
  let ayak = sakla(G, "ayak", JSON.stringify([S.ayak, S.kol, S.D, boy, A]), govdeYap);

  // --- kaide
  const g = (m, o = 1) => (m.volume() / 1000) * 1.24 * o;
  const duyM = duyAyagi(G, zs, ust);
  const mAy = g(ay), mD = g(duyM), mS = g(ayak, 0.55);
  const p = (Rk) => [[mAy, 0, 0, zc + 0.1 * R], [mD, 0, 0, (zs + ust) / 2], [mS, 0, 0, karistir(KH, z0, 0.55)], [0.00124 * 0.3 * Math.PI * Rk * Rk * KH, 0, 0, 8], [32, 0, 0, za + 36], [38, 0, 0, ust - 14]];
  let Rk = Math.max(52, R * 0.8);
  while (Rk < 105 && dengeHesap(p(Rk), Rk).aci < A.aci) Rk += 1;
  const denge = dengeHesap(p(Rk), Rk);
  let kaide = donel(G, [...kaideKenar(Rk, KH, 4), [0, KH]], 192);
  if (S.yazi?.length) {
    const y = G.CS.ofPolygons(S.yazi, "EvenOdd").extrude(3).refineToLength(2.5)
      .warp((q) => { const a = -Math.PI / 2 + q[0] / Rk, r = Rk - 1.2 + q[2], z = 7.7 + q[1]; q[0] = r * Math.cos(a); q[1] = r * Math.sin(a); q[2] = z; });
    kaide = kaide.subtract(y);
  }
  ayak = ayak.add(kaide);

  // --- yuva: duy borusunun kuyusu, duyun altı, kablo kanalı
  const kilit = duyKilidi(G, A, zs);
  ayak = ayak.subtract(donel(G, [[0, zy], [9, zy], [15.6, zy + 6.6], [15.6, zs - 2.5], [14.9, zs - 1.2], [14.9, zs], [23.1, zs], [23.1, z0], [kure(z0, 1), z0], ...Array.from({ length: 24 }, (_, i) => { const z = z0 + ((zc - z0) * (i + 1)) / 24; return [kure(z, 1), z]; }), [R + 1, 260], [0, 260]], 160));
  ayak = ayak.add(kilit.halka).subtract(kilit.oyuk).add(kilit.tumsek);
  const kol = K[0] || (() => ({ x: 0, y: 0 }));
  const yol = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40, q = kol(t); yol.push([q.x, q.y, KH + t * L]); }
  const [ux, uy] = yol[0];
  const son = yol[40];
  const tam = [[ux, uy, -1], [ux, uy, 6], ...yol, [son[0], son[1], zy + 4]];
  ayak = ayak.subtract(kanal(G, tam, 4)).subtract(kabloOluk(G, Rk, ux, uy)).subtract(G.M.cylinder(9, 6.5, 4, 32).translate([ux, uy, -1]));

  ayak = enBuyuk(ayak);

  const montaj = { ay: ay.translate([0, 0, zc]), ayak, duy: duyM };
  const olc = R / 70;
  return {
    montaj, baski: { ay: ay.translate([0, 0, AC * R]), ayak, duy: duyM.translate([0, 0, -ust]).rotate([180, 0, 0]) },
    kalinMontaj: (x, y, z) => { const q = z - zc, l = Math.hypot(x, y, q) || 1; return clamp((ayYuzey(x / l, y / l, q / l, olc, A.t)[1] - 1.0) / 1.5, 0, 1); },
    olcu: { D: S.D, boy, zc, kaideR: Rk, kaideH: KH, plakaUst: ust, ampulZ: za, ampulBosluk: bosluk, z0, zs, kabloYolu: [[son[0], son[1], zy + 4], ...yol.filter((_, i) => i % 5 === 0).reverse()], kabloUcu: [ux, uy], uzadi: boy > S.boy + 0.5, kisaldi: boy < S.boy - 0.5 },
    denge,
  };
}

/** Küreyi kavrayan kanatlar (öteki ayaklarda kısa çanak yaprakları): boyundan açılır, z0'daki çıkıntısı ayı taşır, küreyi 1 mm dışından izler; arkadaki en uzun */
function yapraklar(G, n, R, zc, o) {
  let hepsi = null;
  const alt = (z) => o.kure(o.z0, 1) + 3.4 - (o.z0 - z) * 1.06; // z0'ın altındaki dış yüz: 47°
  for (let k = 0; k < n; k++) {
    const f0 = Math.PI / 2 + 0.5 + (TAU * k) / n; // birinci kanat arkada
    const arka = 0.5 + 0.5 * Math.sin(f0 - 0.1);
    const za = o.zKok, zt = Math.min(238, o.kisa ? o.z0 + 0.3 * R : zc + R * karistir(-0.12, 0.7, arka));
    const NV = Math.round((zt - za) / 1.8), NU = 24, dis = [], ic = [];
    const donus = (0.62 * (zt - za)) / R; // uç hafif yana yatar
    const B = Math.min(0.31 * (TAU * R) / n, (o.kisa ? 0.4 : 0.5) * R);
    for (let i = 0; i <= NV; i++) {
      const v = i / NV, z = karistir(za, zt, v), ustte = z > o.z0;
      // Ekvatorun üstünde kanat dik çıkar ve ucu hafif dışa açılır: ay yukarı kaldırılabilir
      const ri = ustte ? (z < zc ? o.kure(z, 1) : R + 1 + 0.14 * R * ((z - zc) / R) ** 2) : 0;
      const b = B * (v < 0.4 ? karistir(0.6, 1, yumusak(v / 0.4)) : Math.pow(Math.cos((Math.PI / 2) * ((v - 0.4) / 0.6)), 0.85)) + 0.7;
      const d = [], q = [];
      for (let j = 0; j <= NU; j++) {
        const u = 1 - (2 * j) / NU;
        const damar = 1.3 * Math.exp(-((u * b / 2) ** 2)) * (1 - v * 0.7);
        const kal = 1.1 + 1.5 * (1 - u * u) * (1 - 0.5 * v) + damar;
        // Taşıyan çıkıntı: z0'ın hemen altında içeri kalınlaşır
        const cik = 6.5 * yumusak((z - o.z0 + 8) / 7);
        let r1 = ustte ? ri - 0.6 : 0, r2 = ustte ? ri + kal : alt(z) + kal - 3.4;
        if (!ustte) r1 = r2 - 4.4 - cik;
        else if (z < o.z0 + 5) r2 = Math.max(r2, karistir(alt(o.z0) + kal - 3.4, r2, (z - o.z0) / 5));
        const kiv = 0.17 * b * u * u * yumusak((z - o.z0 - 2) / 22); // kenarlar hafif dışa
        const rr = Math.max(14, r2), f = f0 - 0.3 + donus * (v - 0.4) + (u * b) / rr;
        r2 = Math.max(12, r2 + kiv);
        r1 = clamp(r1 + (z > o.z0 + 4 ? kiv + 0.6 : 0), 9, r2 - 0.9);
        d.push([r2 * Math.cos(f), r2 * Math.sin(f), z]);
        q.push([r1 * Math.cos(f), r1 * Math.sin(f), z]);
      }
      dis.push(d.reverse());
      ic.push(q.reverse());
    }
    const m = levha(G, dis, ic);
    hepsi = hepsi ? hepsi.add(m) : m;
  }
  return hepsi;
}

/**
 * Filament (g) ve süre (sa); h: parça hacimleri, mm³. Doğrular Anycubic Slicer Next
 * çıktısına oturtuldu (Kobra S1, 0,2 mm; altı hazır lamba): kütle ±%3, süre ±%5.
 */
export function olcumHesap(h) {
  const g = (x) => x * 0.00124, a = g(h.ay), b = g(h.ayak);
  const ay = 0.9055 * a + 2.1, ayak = 0.351 * b + 8, duy = g(h.duy) * 0.816;
  return { kutleG: ay + ayak + duy, sureSaat: 0.0335 * a + 0.385 + 0.01164 * b + 0.014 + 0.35, ay, ayak, duy };
}
