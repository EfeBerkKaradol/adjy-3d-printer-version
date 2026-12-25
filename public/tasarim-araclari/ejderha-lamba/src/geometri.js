/* ==========================================================================
   EJDERHA BAŞLI LAMBA — parçalar (DOM'suz; Web Worker ve Node)

   Baş ve boyun ortadan ikiye bölünür; iki yarım kesik yüzü tablada basılır,
   bu yüzden ağız, çene ve yele desteksiz çıkar. Yarımlar pimle hizalanıp
   yapıştırılır, dişlikler dikişin üstünden geçip iki yarımı tutar.
     yarim    sol/sağ baş ve boyun (birbirinin aynası)
     boynuz   yan yatık; kökü D kesitli yuvaya oturur
     dis      üst ve alt dişlik        goz  içeriden takılan iki bilye
     kaide    çevir-kilitle; altında kablo oluğu
     ayak     duyu taşıyan boru ve pimler (içeride kalır)
     levha, yazi  isim levhası (iki renk, tek nesne)
   Duy: tam dişli E14 (Ø28), ampul: C35 LED mum. Montaj çerçevesi: ön yüz −y.
   ========================================================================== */
import { ornekle, kirp, yuzey, katiYap, enBuyuk, agHacmi, bilesik, capraz, clamp } from "../../_adjy/yontu-sdf.js";
import { copKur, copSil, donel, kilitDisi, kilitErkek, duyAyagi, duyKilidi, kabloOluk, kaideKenar, DUY, DUY_ALT } from "../../_adjy/lamba-ortak.js";
import {
  TABAN, KILIT_R, ejderAlani, boslukAlani, boynuzAlani, boynuzCercevesi, dislikAlani, gozAlani, gozCercevesi, BOYNUZLAR,
} from "./yontu.js";
export { copSil, BOYNUZLAR };

export const SINIR = { boy: [205, 235], agiz: [24, 46], boynuzBoy: [70, 115] };
export const VARSAYILAN = { pay: 0.25, aci: 15, h: 0.75, tam: true };
const AYAK_Z = 15; // duy ayağının oturduğu düzlem
export const PLAKA_UST = AYAK_Z + DUY_ALT - 1;
const PIM = { r: 2, delik: 2.2, boy: 12 };

/** Montaj matrisi (dünya u, w, z eksenleri ve başlangıç): yan = +1 sağ (x > 0), −1 sol */
function koy(X, Y, Z, o, yan) {
  const c = (v) => [yan * v[1], -v[0], v[2]];
  let x = c(X), y = c(Y), z = c(Z);
  const det = x[0] * (y[1] * z[2] - y[2] * z[1]) - x[1] * (y[0] * z[2] - y[2] * z[0]) + x[2] * (y[0] * z[1] - y[1] * z[0]);
  const ters = det < 0;
  if (ters) y = y.map((v) => -v);
  return { ters, mat: [...x, 0, ...y, 0, ...z, 0, ...c(o), 1] };
}

const ag = (L, kutu, h, don) => yuzey(kirp(ornekle(L, kutu, h, don)));
const kati = (G, a, tol = 0.025) => enBuyuk(katiYap(G.M, a, tol));

/** Kesik taş: rastgele eğik düzlemlerle yontulmuş kütle; önü yazı için düz */
function tas(G, R, H, onDuz) {
  const parca = (r, h, tohum, n, cx, cy) => {
    let a = tohum;
    const rs = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    let m = G.M.cylinder(h, r * 1.25, r * 1.25, 24);
    for (let i = 0; i < n; i++) {
      const f = ((i + 0.55 * rs()) / n) * Math.PI * 2, e = 0.16 + 0.28 * rs(), d = r * (0.93 + 0.12 * rs());
      const nr = [Math.cos(f) * Math.cos(e), Math.sin(f) * Math.cos(e), Math.sin(e)];
      m = m.trimByPlane([-nr[0], -nr[1], -nr[2]], -d * Math.cos(e) - 0.35 * h * Math.sin(e));
      if (i % 2 === 0) { // üst kenarda kırık
        const g = f + 0.3 * (rs() - 0.5), q = 0.75 + 0.2 * rs(), w = [Math.cos(g) * Math.cos(q), Math.sin(g) * Math.cos(q), Math.sin(q)];
        m = m.trimByPlane([-w[0], -w[1], -w[2]], -(d - h * (0.2 + 0.25 * rs())) * Math.cos(q) - h * Math.sin(q));
      }
    }
    return m.translate([cx, cy, 0]);
  };
  let m = parca(R, H, 7919, 13, 0, 0);
  // Çevresinde yarı gömülü küçük taşlar
  for (const [a, r, h, t] of [[0.42, 20, 0.72, 101], [0.98, 15, 0.5, 443], [2.25, 19, 0.62, 733], [2.78, 14, 0.85, 911], [-0.18, 13, 0.55, 1277], [3.45, 16, 0.5, 1583]]) {
    m = m.add(parca(r, H * h, t, 7, Math.cos(a) * (R - r * 0.55), Math.sin(a) * (R - r * 0.55)));
  }
  return onDuz(m);
}

/**
 * Bütün lamba.
 * S: { boy, agiz, boynuz, boynuzBoy, pul, yele, yarik, kaide: "tas"|"yuvarlak", harf: poligonlar|null, harfKutu }
 * A.tam: false → önizleme (iri ızgara, ham ağ; pim deliği, kilit tırnağı, yuva yok),
 *        true  → baskı dosyası (ince ızgara, bütün geçmeler, Manifold denetimli).
 * Döner: { baski: {ad: Manifold | { pos, idx }}, montaj: [{ rol, kat (baski adı), ters, mat }], hacim, olcu }
 */
export function lambaKur(G, S, A = VARSAYILAN) {
  copKur(G);
  const tam = !!A.tam, h = tam ? A.h : 1.1, T = ejderAlani(S), { D } = T, s = D.s, O = D.O;
  const B = boslukAlani(S, T), C = boynuzCercevesi(D, S.boynuz), oran = S.boynuzBoy / 100;
  const boy = boynuzAlani(S.boynuz, s, oran);

  // ---------------------------------------------------------- yarım baş ve boyun
  // Boynuzun oturduğu kabartı (deri kıvrımı)
  const rk = boy.kok, kokf = (() => {
    const { m, t } = C;
    return (u, w, z) => {
      const x = u - m[0], y = Math.abs(w) - m[1], v = z - m[2], a = x * t[0] + y * t[1] + v * t[2], q = Math.sqrt(Math.max(0, x * x + y * y + v * v - a * a));
      return Math.max((q - rk - 3 + 0.32 * (a + 1)) * 0.95, a - 1.4 - 0.12 * q, -14 - a);
    };
  })();
  T.L.push(["ek", kokf, 4 * s]);
  const YUVA = 2.5, dn = C.n[1] > 0 ? 1 : -1, disa = C.n.map((v) => v * dn); // boynuzun düz yüzü içeride: baskı z'si dışa
  const da = dislikAlani(false, s);
  if (tam) { // boynuzun değdiği yele ve pullar, dişliğin altındaki dil kökü açılır
    const bo = [0, 1, 2].map((i) => C.m[i] - C.t[i] * (YUVA - 0.1) - disa[i] * boy.eksenZ), bf = bilesik(boy.L), df = bilesik(da.L);
    const yerel = (u, w, z, k) => { const x = u - bo[0] - k * C.t[0], y = Math.abs(w) - bo[1] - k * C.t[1], v = z - bo[2] - k * C.t[2], nk = (e) => x * e[0] + y * e[1] + v * e[2]; return bf(nk(C.t), nk(C.b), nk(disa)); };
    T.L.push(["cik", (u, w, z) => Math.min(yerel(u, w, z, 0), yerel(u, w, z, 2.4)) - 0.35, 0.8]);
    T.L.push(["cik", D.alt.ic((u, w, z) => Math.max(df(u, w, z - 0.1 * s) - 0.3, 0.1 * s - z)), 0]);
  }
  // Izgara: X = u, Y = z, Z = w (baskı yönü)
  const u1 = O[0] + 142 * s, zU = S.boy + 34 * s, kutu = [-92 * s, TABAN - (tam ? 2 * h : 0), 0, u1, zU, 66 * s];
  const don = (X, Y, Z) => [X, Z, Y];
  const I = kirp(ornekle(T.L, kutu, h, don));
  const J = ornekle(B.L, kutu, h, don);
  for (let i = 0; i < I.A.length; i++) if (-J.A[i] > I.A[i]) I.A[i] = -J.A[i];
  const hamY = yuzey(I);
  let y = !tam ? null : kati(G, hamY, 0.03).trimByPlane([0, 1, 0], TABAN);
  const F = [0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1]; // montaj → yarım çerçevesi (sol)
  if (tam) y = y.add(kilitDisi(G, KILIT_R, TABAN).transform(F).trimByPlane([0, 0, 1], 0));
  // Pim delikleri
  const on = 27 + (T.on((17.5) / (O[1] - TABAN)) * s - 27) * 0.5, ar = -(27 + (T.arka(0.25) * s - 27) * 0.5);
  const p1 = D.ust.dis([97 * s, 0, 11 * s]), p2 = D.alt.dis([78 * s, 0, -9.5 * s]), p3 = D.ust.dis([-34 * s, 0, 8 * s]);
  const pimler = [[p1[0], p1[2]], [p2[0], p2[2]], [p3[0], p3[2]], [ar, TABAN + 0.25 * (O[1] - TABAN)], [on, TABAN + 17.5]];
  if (tam) {
  let kes = null;
  const kesEk = (m) => { kes = kes ? kes.add(m) : m; };
  for (const [u, z] of pimler) kesEk(G.M.cylinder(PIM.boy / 2 + 0.6, PIM.delik, PIM.delik, 20).translate([u, z, -0.01]));
  // Boynuz yuvası: D kesit, düz yüzü içe bakar
  const by = capraz(disa, C.t), eksen = (v) => [v[0], v[2], v[1]]; // (u, w, z) → (X, Y, Z)
  const cerceve = (o) => [...eksen(C.t), 0, ...eksen(by), 0, ...eksen(disa), 0, ...eksen(o), 1];
  const daire = (r, ez, alt) => Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return [r * Math.cos(a), Math.max(alt, ez + r * Math.sin(a))]; });
  const oyuk = G.CS.ofPolygons([daire(rk + 0.3, 0, -boy.eksenZ - 0.3)], "NonZero").extrude(YUVA + 12).transform([0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, -YUVA, 0, 0, 1]);
  kesEk(oyuk.add(G.M.cylinder(9, PIM.delik, PIM.delik, 20).transform([0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, -YUVA - 7, 0, 0, 1])).transform(cerceve(C.m)));
  y = enBuyuk(y.subtract(kes)).trimByPlane([0, 0, 1], 0);
  }

  // ---------------------------------------------------------- boynuz, diş, göz
  let bz = ag(boy.L, boy.kutu, tam ? 0.65 : 0.9);
  if (tam) bz = kati(G, bz).subtract(G.M.cylinder(PIM.boy - 6.4 + 0.6, PIM.delik, PIM.delik, 20).transform([0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, -0.01, 0, boy.eksenZ, 1]));
  const du = dislikAlani(true, s), gz = gozAlani(s);
  const son = (o, a) => { const m = ag(o.L, o.kutu, a); return tam ? kati(G, m) : m; }, hd = tam ? 0.5 : 0.8;
  const disU = son(du, hd), disA = son(da, hd), goz = son(gz, tam ? 0.5 : 0.7);

  // ---------------------------------------------------------- duy ayağı ve pimler
  const ayak = duyAyagi(G, AYAK_Z, PLAKA_UST).translate([0, 0, -PLAKA_UST]).rotate([180, 0, 0]);
  const pim = G.M.cylinder(0.5, PIM.r - 0.4, PIM.r, 20).add(G.M.cylinder(PIM.boy - 1.5, PIM.r, PIM.r, 20).translate([0, 0, 0.5])).add(G.M.cylinder(0.5, PIM.r, PIM.r - 0.4, 20).translate([0, 0, PIM.boy - 1]));

  // ---------------------------------------------------------- kaide
  const hacim = (m) => (m.volume ? m.volume() : agHacmi(m)), kutle = (m, o) => (hacim(m) / 1000) * 1.24 * o;
  const orta = agirlikMerkezi(hamY), mY = 2 * kutle(hamY, 0.23);
  const c = (Rk) => {
    const p = [[mY, orta[0], orta[1]], [2 * kutle(bz, 0.3), C.m[0] - 25 * s, C.m[2] + 15], [70, 0, 95], [0.00124 * 0.3 * Math.PI * Rk * Rk * TABAN, 0, 9]];
    const m = p.reduce((t, a) => t + a[0], 0), u = p.reduce((t, a) => t + a[0] * a[1], 0) / m, z = p.reduce((t, a) => t + a[0] * a[2], 0) / m;
    return { u, z, aci: (Math.atan((Rk * 0.93 - Math.abs(u)) / z) * 180) / Math.PI };
  };
  let Rk = Math.max(58, 53 * s + 6);
  while (Rk < 80 && c(Rk).aci < A.aci) Rk += 1;
  const denge = c(Rk), EG = 24 * (Math.PI / 180), nq = [0, -Math.cos(EG), Math.sin(EG)], yq = -(Rk - 5);
  // Ön yüz: eğik düzlem; levha buraya gömülür. Düzlem z = 0'da y = yq
  const onDuz = (m) => m.trimByPlane([-nq[0], -nq[1], -nq[2]], nq[1] * -yq);
  let kaide = S.kaide === "yuvarlak" ? onDuz(donel(G, [...kaideKenar(Rk, TABAN, 5), [0, TABAN]], 160)) : tas(G, Rk, TABAN, onDuz);
  kaide = kaide.subtract(G.M.cylinder(TABAN, 23.4, 23.4, 96).translate([0, 0, AYAK_Z]));
  for (const k of [kilitErkek(G, A, KILIT_R, 23.4, TABAN), duyKilidi(G, A, AYAK_Z)]) kaide = kaide.add(k.halka).subtract(k.oyuk).add(k.tumsek);
  kaide = kaide.subtract(G.M.cylinder(AYAK_Z + 2, 8, 8, 48).translate([0, 0, -1])).subtract(kabloOluk(G, Rk + 8));

  // İsim levhası: eğik ön yüze 1 mm gömülür
  const LV = { h: 14.5, t: 1.8, gom: 1.0 };
  let levha = null, yazi = null, lm = null;
  if (S.harf) {
    const yari = Math.sqrt(Math.max(1, (Rk * 0.96) ** 2 - (Rk - 5) ** 2)) * 1.0;
    const W = clamp(S.harfKutu[0] + 9, 34, 2 * Math.min(44, yari + 16)), k = Math.min(1, (W - 8) / S.harfKutu[0], 10.4 / S.harfKutu[1]);
    const cs = G.CS.ofPolygons([[[-W / 2 + 2, -LV.h / 2], [W / 2 - 2, -LV.h / 2], [W / 2, -LV.h / 2 + 2], [W / 2, LV.h / 2 - 2], [W / 2 - 2, LV.h / 2], [-W / 2 + 2, LV.h / 2], [-W / 2, LV.h / 2 - 2], [-W / 2, -LV.h / 2 + 2]]], "NonZero");
    levha = cs.extrude(LV.t);
    const harf = G.CS.ofPolygons(S.harf.map((p) => p.map(([a, b]) => [a * k, b * k])), "EvenOdd");
    levha = levha.subtract(harf.extrude(1).translate([0, 0, LV.t - 0.2]));
    yazi = harf.offset(-0.02, "Miter").extrude(1).translate([0, 0, LV.t - 0.2]); // ayrı kabuk: iki renk ayrılabilsin
    // levha çerçevesi: X = +x, Y = yokuş yukarı, Z = dışa
    const oy = [0, yq + Math.tan(EG) * (TABAN / 2 - 0.4), TABAN / 2 - 0.4], X = [1, 0, 0], Y = [0, Math.sin(EG), Math.cos(EG)];
    lm = (g) => [...X, 0, ...Y, 0, ...nq, 0, oy[0] + nq[0] * g, oy[1] + nq[1] * g, oy[2] + nq[2] * g, 1];
    kaide = kaide.subtract(cs.offset(0.2, "Miter").extrude(6).transform(lm(-LV.gom)));
  }
  kaide = enBuyuk(kaide);

  const baski = { yarim: tam ? y : hamY, boynuz: bz, disU, disA, goz, ayak, pim, kaide };
  if (levha) { baski.levha = levha; baski.yazi = yazi; }

  // ---------------------------------------------------------- montaj
  const montaj = [];
  const ekle = (rol, kat, k) => montaj.push({ rol, kat, ters: k.ters, mat: k.mat });
  const birim4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const yan of [-1, 1]) {
    ekle("govde", "yarim", koy([1, 0, 0], [0, 0, 1], [0, 1, 0], [0, 0, 0], yan));
    const bo = [0, 1, 2].map((i) => C.m[i] - C.t[i] * (YUVA - 0.1) - disa[i] * boy.eksenZ);
    ekle("boynuz", "boynuz", koy(C.t, C.b, disa, bo, yan));
    ekle("ayak", "pim", koy(C.b, disa, C.t, [0, 1, 2].map((i) => C.m[i] - C.t[i] * (YUVA + 6.4)), yan));
    const gc = gozCercevesi(D);
    ekle("goz", "goz", koy(gc.a, gc.b, gc.e, [0, 1, 2].map((i) => gc.m[i] - gc.e[i] * gz.kuyruk), yan));
  }
  const m0 = D.ust.dis([0, 0, 0]), a0 = D.alt.dis([0, 0, 0]), yon = (F_, v, o) => { const q = F_.dis(v); return [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; };
  ekle("boynuz", "disU", koy(yon(D.ust, [1, 0, 0], m0), [0, 1, 0], yon(D.ust, [0, 0, -1], m0), D.ust.dis([0, 0, -0.1 * s]), 1));
  ekle("boynuz", "disA", koy(yon(D.alt, [1, 0, 0], a0), [0, 1, 0], yon(D.alt, [0, 0, 1], a0), D.alt.dis([0, 0, 0.1 * s]), 1));
  montaj.push({ rol: "kaide", kat: "kaide", ters: false, mat: birim4 });
  montaj.push({ rol: "ayak", kat: "ayak", ters: false, mat: [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, -1, 0, 0, 0, PLAKA_UST, 1] });
  for (const [u, z] of pimler) montaj.push({ rol: "ayak", kat: "pim", ters: false, mat: [0, -1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, (PIM.boy - 0.5) / 2, -u, z, 1] });
  if (levha) { montaj.push({ rol: "levha", kat: "levha", ters: false, mat: lm(-LV.gom + 0.05) }); montaj.push({ rol: "yazi", kat: "yazi", ters: false, mat: lm(-LV.gom + 0.05) }); }

  const agizNok = D.ust.dis([44 * s, 0, -20 * s]);
  return {
    baski, montaj, hacim: Object.fromEntries(Object.entries(baski).map(([k, m]) => [k, hacim(m)])), adet: { yarim: 2, boynuz: 2, disU: 1, disA: 1, goz: 2, ayak: 1, pim: pimler.length + 2, kaide: 1, levha: 1, yazi: 1 },
    olcu: { boy: S.boy, s, kaideR: Rk, taban: TABAN, plakaUst: PLAKA_UST, ampulZ: PLAKA_UST + DUY.agiz, ampulBosluk: B.KR - 18.5, O, agiz: agizNok, yarik: B.yarik, denge, pimler },
  };
}

/** Yarımın ağırlık merkezi (u, z), tek yoğunluk */
function agirlikMerkezi(m) {
  const V = m.pos, T = m.idx, np = 3;
  let v = 0, X = 0, Y = 0;
  for (let i = 0; i < T.length; i += 3) {
    const a = T[i] * np, b = T[i + 1] * np, c = T[i + 2] * np;
    const q = V[a] * (V[b + 1] * V[c + 2] - V[b + 2] * V[c + 1]) - V[a + 1] * (V[b] * V[c + 2] - V[b + 2] * V[c]) + V[a + 2] * (V[b] * V[c + 1] - V[b + 1] * V[c]);
    v += q; X += (q * (V[a] + V[b] + V[c])) / 4; Y += (q * (V[a + 1] + V[b + 1] + V[c + 1])) / 4;
  }
  return [X / v, Y / v];
}
