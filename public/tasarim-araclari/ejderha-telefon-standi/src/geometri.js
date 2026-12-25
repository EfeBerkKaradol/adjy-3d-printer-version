/* ==========================================================================
   EJDERHA TELEFON STANDI — parçalar (DOM'suz; Web Worker ve Node)

     kaya     taban ve telefon yuvası; içinden dikey kablo boşluğu geçer,
              altındaki oluktan arkaya çıkar
     ejder    yuvanın çevresine dolanır; karnı tablada basılır, kayaya yapışır
     kanat    yatık basılan iki levha; ejderhanın sırtındaki yuvalara girer,
              telefon bileklerine yaslanır
     boynuz, goz, levha, yazi
   Çerçeve: x sağ, y arka, z yukarı. Telefonun arka alt kenarı (0, 0, RAF).
   ========================================================================== */
import { ornekle, kirp, yuzey, katiYap, enBuyuk, agHacmi, bilesik, capraz, clamp, RAD } from "../../_adjy/yontu-sdf.js";
import { copKur, copSil } from "../../_adjy/lamba-ortak.js";
import { BOYNUZ, boynuzAlani } from "../../ejderha-lamba/src/yontu.js";
import { ejderAlani, basParcasi, kanatYuzeyi, KANAT_KOK, BOYNUZ_YERI, GOZ, GOZ_YON } from "./yontu.js";
export { copSil };

export const TABAN = 14, RAF = 40, EGIM = 22; // düzlem, raf yüksekliği, telefonun yatıklığı (°)
export const VARSAYILAN = { pay: 0.2, tam: true };
export const ORNEK = { yon: "dik", kalin: 11, poz: "uyuyan", kanat: "yarasa", boynuz: "uzun", pul: "pul", sirt: "diken", harf: null };
const SE = Math.sin(EGIM * RAD), CE = Math.cos(EGIM * RAD);
/** Telefon çerçevesi → (y, z): f öne kalınlık, e ekran boyunca yukarı */
const tel = (f, e) => [-CE * f + SE * e, RAF + SE * f + CE * e];

const rasgele = (tohum) => { let a = tohum; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };

/** Yontulmuş kaya kütlesi: yuvarlak köşeli dikdörtgen plan, eğik düzlemlerle kesilir */
function kutle(G, a, b, H, tohum, n, cx, cy, egik = 0.2) {
  const rs = rasgele(tohum);
  let m = G.M.cube([2.6 * a, 2.6 * b, H], false).translate([-1.3 * a, -1.3 * b, 0]);
  for (let i = 0; i < n; i++) {
    const f = ((i + 0.5 * rs()) / n) * Math.PI * 2, e = egik * (0.6 + 1.3 * rs()), d = (Math.abs(a * Math.cos(f)) ** 1.5 + Math.abs(b * Math.sin(f)) ** 1.5) ** (2 / 3) * (0.97 + 0.07 * rs());
    // düzlem üst kenarda d uzaklığından geçer, aşağı doğru açılır
    m = m.trimByPlane([-Math.cos(f) * Math.cos(e), -Math.sin(f) * Math.cos(e), -Math.sin(e)], -d * Math.cos(e) - H * Math.sin(e));
    if (i % 2) { const g = f + 0.3 * (rs() - 0.5), q = 0.8 + 0.2 * rs(), dd = (Math.abs(a * Math.cos(g)) ** 1.5 + Math.abs(b * Math.sin(g)) ** 1.5) ** (2 / 3); m = m.trimByPlane([-Math.cos(g) * Math.cos(q), -Math.sin(g) * Math.cos(q), -Math.sin(q)], -(dd + 1.5 + H * 0.25 * rs()) * Math.cos(q) - H * Math.sin(q) + 1.2); }
  }
  return m.translate([cx, cy, 0]);
}

/**
 * S: { yon: "dik"|"yatay", kalin (mm, kılıf dahil), poz: "uyuyan"|"bekci", kanat, boynuz, pul, sirt, harf, harfKutu }
 * A.tam: false → önizleme (iri ızgara), true → baskı ağı
 */
export function standKur(G, S, A = VARSAYILAN) {
  copKur(G);
  const tam = !!A.tam, h = tam ? 0.65 : 0.85, pay = A.pay ?? 0.2, T = ejderAlani(S), { D, L } = T, { K, yF } = D, yatay = S.yon === "yatay";
  const kati = (a, tol = 0.02) => enBuyuk(katiYap(G.M, a, tol));

  // ---------------------------------------------------------- kanat ve yaslanma açısı
  const ust = yatay ? 50 : 82, gen = yatay ? 1.14 : 1;
  const zt = TABAN + 26.4, y0 = 20.5;
  const yz = kanatYuzeyi(S.kanat, ust), hk = tam ? 0.55 : 0.8;
  // Kanat yükseklik alanı: x-y tablosu bir kez hesaplanır
  const kx0 = -2, ky0 = -KANAT_KOK.dip - 1, knx = Math.ceil((100 * gen + 4) / hk) + 12, kny = Math.ceil((ust * 1.15 + 34) / hk) + 12, KD = new Float32Array(knx * kny), KT = new Float32Array(knx * kny);
  for (let j = 0; j < kny; j++) for (let i = 0; i < knx; i++) { const X = kx0 + i * hk, x = X > KANAT_KOK.x1 ? KANAT_KOK.x1 + (X - KANAT_KOK.x1) / gen : X, [d, t] = yz(x, ky0 + j * hk); KD[j * knx + i] = d; KT[j * knx + i] = t; }
  const ara = (A, x, y) => { const p = clamp((x - kx0) / hk, 0, knx - 1.01), q = clamp((y - ky0) / hk, 0, kny - 1.01), i = p | 0, j = q | 0, u = p - i, v = q - j, o = j * knx + i; return (A[o] * (1 - u) + A[o + 1] * u) * (1 - v) + (A[o + knx] * (1 - u) + A[o + knx + 1] * u) * v; };
  // Yaslanma açısı: levhanın telefona rastlayan en ileri noktası telefonun arka yüzüne 0,1 mm kala dursun
  const NK = [], yariTel = yatay ? 82 : 39.5;
  for (let j = 0; j < kny; j += 2) for (let i = 0; i < knx; i += 2) { const y = ky0 + j * hk; if (y > 4 && kx0 + i * hk < yariTel && KD[j * knx + i] < 0) NK.push(y, KT[j * knx + i]); }
  const aralik = (a) => { const s = Math.sin(a), c = Math.cos(a); let en = 1e9, yer = 0; for (let i = 0; i < NK.length; i += 2) { const y = y0 + s * NK[i] - c * NK[i + 1], z = zt + c * NK[i] + s * NK[i + 1], g = y * CE - (z - RAF) * SE; if (g < en) { en = g; yer = NK[i]; } } return [en, yer]; };
  let a0 = -0.1, a1 = 0.5;
  for (let i = 0; i < 24; i++) { const m = (a0 + a1) / 2; if (aralik(m)[0] > 0.1) a1 = m; else a0 = m; }
  const a = a1, temasY = aralik(a)[1], sa = Math.sin(a), ca = Math.cos(a), Yk = [0, sa, ca], Zk = [0, -ca, sa];
  const kanatIz = ornekle([["ek", (x, y, z) => Math.max(ara(KD, x, y), z - ara(KT, x, y)), 0]], [kx0, ky0, 0, kx0 + 100 * gen + 2, ky0 + ust * 1.15 + 32, 7], hk);
  let kanat = yuzey(kanatIz);
  if (tam) kanat = kati(kanat);

  // ---------------------------------------------------------- boynuz ve göz yerleri
  const B = D.bas, don = BOYNUZ[S.boynuz].don, boy = boynuzAlani(S.boynuz, S.boynuz === "dal" ? (yatay ? 0.26 : 0.31) : 0.36, 0.95);
  const bk = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
  const bt = bk(don.t), bn = bk(capraz(bt, bk(don.b))), isaret = bn[1] > 0 ? 1 : -1, bd = bn.map((v) => v * isaret), bb = capraz(bn, bt); // bd: dışa bakan yüz
  const bo = [0, 1, 2].map((i) => BOYNUZ_YERI.p[i] - bt[i] * 2.4 - bd[i] * boy.eksenZ);
  const bf = bilesik(boy.L), nk = (e, x, y, z) => x * e[0] + y * e[1] + z * e[2];
  const basA = D.bekci ? basParcasi(S) : null;
  if (tam) (basA ? basA.L : L).push(["cik", (basA ? (f) => f : B.ic)((u, w, v) => { const x = u - bo[0], y = Math.abs(w) - bo[1], z = v - bo[2]; return bf(nk(bt, x, y, z), nk(bb, x, y, z), nk(bd, x, y, z)) - pay; }), 0.6]);

  // Telefonun yeri açık kalır (yan yatınca kalçanın üstünden geçer)
  const tw = yatay ? 84 : 41.5;
  L.push(["cik", (x, y, z) => { const v = z + TABAN - RAF; return Math.max(Math.abs(x) - tw, CE * y - SE * v - 0.8, -(SE * y + CE * v) - 1); }, 0]);
  if (tam) { // kanat yukarıdan iner: altına ve önüne gelen sırt dikenleri açılır
    const dipY = new Float32Array(knx).fill(1e3);
    for (let i = 0; i < knx; i++) for (let j = 0; j < kny; j++) if (KD[j * knx + i] < 0.3) { dipY[i] = ky0 + j * hk; break; }
    L.push(["cik", (x, y, z) => {
      const p = y - y0, q = z + TABAN - zt, Y = sa * p + ca * q, Z = -ca * p + sa * q, i = Math.round((Math.abs(x) - kx0) / hk);
      let m = 1e3; for (let k = Math.max(0, i - 1); k <= Math.min(knx - 1, i + 1); k++) m = Math.min(m, dipY[k]);
      return m > 900 ? 4 : Math.max(m - 0.4 - Y, -Z - 0.3, Z - 5);
    }, 0]);
  }

  // ---------------------------------------------------------- ejderha
  const I = ornekle(L, T.kutu, h);
  kirp(I);
  let ejder = yuzey(I);
  if (tam) {
    ejder = kati(ejder);
    // Kanat yuvaları: levhanın eğiminde, iki yanda
    for (const s of [-1, 1]) {
      const w = KANAT_KOK.x1 - KANAT_KOK.x0 + 2 * pay + 0.2, kutu = G.M.cube([w, KANAT_KOK.dip + 30, 4 + 2 * pay]).translate([KANAT_KOK.x0 - pay - 0.1, -KANAT_KOK.dip - 0.4, -pay]);
      ejder = ejder.subtract(kutu.transform([s, 0, 0, 0, ...Yk, 0, ...Zk, 0, 0, y0, zt - TABAN, 1]));
    }
    ejder = enBuyuk(ejder);
  }
  let bz = yuzey(kirp(ornekle(boy.L, boy.kutu, tam ? 0.4 : 0.5)));
  if (tam) bz = kati(bz, 0.01);

  let bas = null;
  if (basA) { bas = yuzey(kirp(ornekle(basA.L, basA.kutu, tam ? 0.45 : 0.7))); if (tam) bas = kati(bas, 0.015); }

  // Göz: yuvaya giren kubbe, dikey bebek
  let goz = null;
  if (S.poz !== "uyuyan") {
    const r = GOZ.r, gz = yuzey(ornekle([["ek", (x, y, z) => { const q = Math.hypot(x, y); return z < 1.2 ? q - r : Math.hypot(q, (z - 1.2) * 1.25) - r; }, 0], ["cik", (x, y, z) => Math.max(Math.hypot(x + 4.1, y) - 4.6, Math.hypot(x - 4.1, y) - 4.6, 3.1 - z), 0.15]], [-r - 0.7, -r - 0.7, 0, r + 0.7, r + 0.7, 5], 0.28));
    goz = tam ? kati(gz, 0.01) : gz;
  }

  // ---------------------------------------------------------- kaya
  const kalin = S.kalin, onZ = yF - 32, arkaZ = 41, cy = (onZ + arkaZ) / 2, by = (arkaZ - onZ) / 2, ax = K + 41;
  let kaya = kutle(G, ax, by, TABAN, 4409, 17, 0, cy, 0.24);
  for (const [x, y, ra, rb, H, t] of [[-ax * 0.88, cy + by * 0.42, 13, 13, 11, 31], [ax * 0.9, cy - by * 0.16, 11, 15, 10, 77], [ax * 0.6, cy + by * 0.8, 17, 11, 12, 303], [-ax * 0.5, cy + by * 0.84, 15, 9, 9.5, 911], [-ax * 0.84, cy - by * 0.5, 12, 11, 9, 1201], [ax * 0.74, cy - by * 0.68, 12, 10, 11, 607]]) kaya = kaya.add(kutle(G, ra, rb, H, t, 7, x, y, 0.35));
  // Yazının oturduğu eğik ön yüz
  const EG = 22 * RAD, nq = [0, -Math.cos(EG), Math.sin(EG)], yq = onZ - 1.5 - Math.tan(EG) * TABAN;
  kaya = kaya.trimByPlane([-nq[0], -nq[1], -nq[2]], nq[1] * -yq);
  // Raf kütlesi: arkası dik, önü eğik; üstte telefonun oturduğu yüz ve 6 mm dudak
  const T1 = kalin + 1.2, onY = -kalin - 8.5, yanlama = (p, w) => G.CS.ofPolygons([p], "NonZero").extrude(2 * w).transform([0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, -w, 0, 0, 1]);
  let raf;
  { // Bazalt sütunları: arkadakiler rafı ve dudağı oluşturur, öndekiler basamak basamak alçalır
    const rs = rasgele(5501), R = 7.4, dy = R * 1.5, dx = R * Math.sqrt(3), arka = [], on = [];
    for (let j = 0; j < 6; j++) for (let i = -5; i <= 5; i++) {
      const cx = (i + (j % 2) * 0.5) * dx, cy_ = 1.5 - j * dy, r1 = rs(), r2 = rs() - 0.5, r3 = rs() - 0.35;
      if (Math.abs(cx) > K - R * 0.7) continue;
      const alt = (y0_) => { const p = Array.from({ length: 6 }, (_, q) => { const f = (q + 0.5) * (Math.PI / 3); return [cx + (R - 0.25) * Math.cos(f), Math.max(y0_, Math.min(0.9, cy_ + (R - 0.25) * Math.sin(f)))]; }); return [p]; };
      const sutun = (y0_, z) => { // tepesi hafif eğik
        const n = [0.22 * r2, 0.26 * r3, 1];
        return G.CS.ofPolygons(alt(y0_), "NonZero").extrude(z + 4).trimByPlane([-n[0], -n[1], -1], -(n[0] * cx + n[1] * cy_ + z));
      };
      if (cy_ + R * 0.5 > onY) arka.push(sutun(onY, RAF + 8.2 + 3.2 * r1));
      if (cy_ - R * 0.5 < onY + 1 && cy_ + R * 0.2 > yF) on.push(sutun(yF + 0.4, TABAN + 5 + 6 * r1 + Math.max(0, cy_ - yF - 5) * 0.7));
    }
    const ic = yanlama([[0.9, 1], [0.9, RAF + 8], [onY + 1.4, RAF + 8], [onY + 1.4, 1]], K - 3.6);
    raf = G.M.union([...arka, ic]).subtract(yanlama([[3, RAF - 1.2], tel(0, 0), tel(T1, 0), tel(T1, 6.6), tel(T1 + 12, 8.2), tel(T1 + 12, 30), [3, 80]], K + 5));
    if (on.length) raf = raf.add(G.M.union(on));
  }
  kaya = kaya.add(raf);
  // Kablo: fişin geçtiği eğik boşluk, altta arkaya giden oluk
  const kes = [[-0.2, RAF + 14], [-0.2, RAF - 27], [-kalin + 1, 10], [-kalin + 1, -1], [yF + 3.4, -1], [yF + 3.4, 10], [-kalin - 10.2, RAF - 24], tel(T1 - 0.2, -1.2), tel(T1 + 14, -4), [-60, RAF + 14]];
  kaya = kaya.subtract(G.CS.ofPolygons([kes], "NonZero").extrude(14.4).transform([0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, -7.2, 0, 0, 1]));
  const oluk = G.CS.ofPolygons([[[-3.4, -1], [3.4, -1], [3.4, 4], [1.6, 6.4], [-1.6, 6.4], [-3.4, 4]]], "NonZero").extrude(arkaZ + 40).transform([1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, yF + 6, 0, 1]);
  kaya = kaya.subtract(oluk);

  // ---------------------------------------------------------- isim levhası
  const LV = { h: 11.5, t: 1.8, gom: 1 };
  let levha = null, yazi = null, lm = null;
  if (S.harf) {
    const W = clamp(S.harfKutu[0] * (8 / S.harfKutu[1]) + 9, 30, 96), k = Math.min((W - 8) / S.harfKutu[0], 8 / S.harfKutu[1]), c = LV.h / 2;
    const cs = G.CS.ofPolygons([[[-W / 2 + 1.8, -c], [W / 2 - 1.8, -c], [W / 2, -c + 1.8], [W / 2, c - 1.8], [W / 2 - 1.8, c], [-W / 2 + 1.8, c], [-W / 2, c - 1.8], [-W / 2, -c + 1.8]]], "NonZero");
    const harf = G.CS.ofPolygons(S.harf.map((p) => p.map(([x, y]) => [x * k, y * k])), "EvenOdd");
    levha = cs.extrude(LV.t).subtract(harf.extrude(1).translate([0, 0, LV.t - 0.2]));
    yazi = harf.offset(-0.02, "Miter").extrude(1).translate([0, 0, LV.t - 0.2]);
    const o = [0, yq + Math.tan(EG) * (TABAN / 2), TABAN / 2], Y = [0, Math.sin(EG), Math.cos(EG)];
    lm = (g) => [1, 0, 0, 0, ...Y, 0, ...nq, 0, o[0] + nq[0] * g, o[1] + nq[1] * g, o[2] + nq[2] * g, 1];
    kaya = kaya.subtract(cs.offset(0.2, "Miter").extrude(6).transform(lm(-LV.gom)));
  }
  kaya = enBuyuk(kaya);

  const baski = { kaya, ejder, kanat, boynuz: bz };
  if (bas) baski.bas = bas;
  if (goz) baski.goz = goz;
  if (levha) { baski.levha = levha; baski.yazi = yazi; }

  // ---------------------------------------------------------- montaj
  const montaj = [], koy = (rol, kat, X, Y, Z, o) => {
    const det = X[0] * (Y[1] * Z[2] - Y[2] * Z[1]) - X[1] * (Y[0] * Z[2] - Y[2] * Z[0]) + X[2] * (Y[0] * Z[1] - Y[1] * Z[0]), ters = det < 0;
    montaj.push({ rol, kat, ters, mat: [...X, 0, ...(ters ? Y.map((v) => -v) : Y), 0, ...Z, 0, ...o, 1] });
  };
  koy("kaya", "kaya", [1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]);
  koy("ejder", "ejder", [1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, TABAN + 0.05]);
  if (bas) koy("ejder", "bas", B.U, B.W, B.V, [B.J[0] + 0.05 * B.V[0], B.J[1] + 0.05 * B.V[1], B.J[2] + 0.05 * B.V[2] + TABAN]);
  for (const s of [-1, 1]) {
    koy("kanat", "kanat", [s, 0, 0], Yk, Zk, [0, y0, zt]);
    const f = (v) => B.yon([v[0], s * v[1], v[2]]), g = (v) => { const q = B.dis([v[0], s * v[1], v[2]]); return [q[0], q[1], q[2] + TABAN]; };
    koy("boynuz", "boynuz", f(bt), f(bb), f(bd), g(bo));
    if (goz) { const e = GOZ_YON, dik = bk([-e[2] * e[0], -e[2] * e[1], 1 - e[2] * e[2]]), yn = capraz(dik, e); koy("goz", "goz", f(yn), f(dik), f(e), g([GOZ.u - 1.35 * e[0], GOZ.w - 1.35 * e[1], GOZ.v - 1.35 * e[2]])); }
  }
  if (levha) for (const [r, k] of [["levha", levha], ["yazi", yazi]]) if (k) montaj.push({ rol: r, kat: r, ters: false, mat: lm(-LV.gom + 0.05) });

  // ---------------------------------------------------------- denge (telefon 230 g, 160 × 77 mm)
  const hacim = Object.fromEntries(Object.entries(baski).map(([k, m]) => [k, m.volume ? m.volume() : agHacmi(m)]));
  const cm = (k, o) => (hacim[k] / 1000) * 1.24 * o, eyar = yatay ? 38.5 : 81, [ty, tz] = tel(kalin / 2, eyar);
  const p = [[230, ty, tz], [cm("kaya", 0.35), cy, 11], [cm("ejder", 0.4), 0, TABAN + 13], [2 * cm("kanat", 0.95), y0 + sa * 40, zt + 40]];
  const m = p.reduce((t, q) => t + q[0], 0), my = p.reduce((t, q) => t + q[0] * q[1], 0) / m, mz = p.reduce((t, q) => t + q[0] * q[2], 0) / m;
  const kb = kaya.boundingBox(), aci = (Math.atan(Math.min(kb.max[1] * 0.94 - my, my - kb.min[1] * 0.94, kb.max[0] * 0.8) / mz) * 180) / Math.PI;
  return {
    baski, montaj, hacim, adet: { kaya: 1, ejder: 1, bas: 1, kanat: 2, boynuz: 2, goz: 2, levha: 1, yazi: 1 },
    olcu: { K, raf: RAF, egim: EGIM, kalin, yatay, ust, kanatAci: (a * 180) / Math.PI, temas: (zt + ca * temasY + sa * 4 - RAF) / CE, denge: { y: my, z: mz, aci }, taban: TABAN, en: kb.max[0] - kb.min[0], derin: kb.max[1] - kb.min[1] },
  };
}
