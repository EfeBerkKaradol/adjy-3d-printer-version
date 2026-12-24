/* ==========================================================================
   FINDIKKIRAN ASKER — GEOMETRİ (saf, DOM'suz; Node'da da çalışır)

   Özgün tasarım: klasik ahşap oyuncak asker geleneğinde, düz ön yüzlü
   (göğüs ve yüz birer düzlem) dönel parçalardan kurulan asker. Yüzün ve
   göğsün düz oluşu bilinçli: göz, bıyık, sakal, diş, plastron, toka ve
   isim plakası sırtı tablada, yatık basılır; sığ yuvasına oturur.

   Bütün ölçüler "masa boyu" biriminde (1 birim = Masa boyunda 1 mm) kurulur,
   en sonda boy katsayısı k ile büyütülür. Mutlak kalması gereken ölçüler
   (pim payı, duvar kalınlığı) kurarken k'ya bölünür.

   Eksenler: X sağ (bakana göre), −Y ön, Z yukarı. Kaidenin altı z = 0.

   Parça: { ad, dosya, kabuklar: [{ bolge, man }], don, patla }
     kabuklar: aynı baskıda üst üste gelen renkler (plaka + yazı)
     don     : montaj duruşundan baskı duruşuna döndürme listesi
     patla   : "Parçalar" görünümündeki kayma
   ========================================================================== */
import { G } from "../../_adjy/geo.js";

export const BOYLAR = {
  masa: { ad: "Masa", k: 1, ici: false },
  buyuk: { ad: "Büyük", k: 2.35, ici: true, duvar: 2.0 },
  dev: { ad: "Dev", k: 4, ici: true, duvar: 2.4 },
};
export const SAPKALAR = ["kalpak", "tac", "migfer"];
export const SAKALLAR = ["uzun", "kivircik", "sivri", "yok"];
export const NESNELER = ["asa", "kilic", "fener", "yok"];
export const KAIDELER = ["kare", "yuvarlak", "sekizgen"];
/** Tabla sınırı (mm): hiçbir baskı parçası bunu geçmez */
export const EN_COK = 240;
/** İsim plakasının yüzü (masa boyu birimi) */
export const PLAKA = { w: 49, h: 12.6, r: 2.2 };

const D = Math.PI / 180;
const EPS = 0.02;

// ---------------------------------------------------------------- KISA YOLLAR
let coplar = [];
const iz = (m) => (coplar.push(m), m);
function temizle(tut) {
  for (const m of coplar) if (!tut.has(m)) { try { m.delete(); } catch { /* silinmiş */ } }
  coplar = [];
}
const bir = (...p) => iz(G.M.union(p.flat().filter(Boolean)));
const cik = (a, ...p) => { const l = p.flat().filter(Boolean); return l.length ? iz(a.subtract(l.length > 1 ? bir(l) : l[0])) : a; };
const kes = (a, b) => iz(a.intersect(b));
const tasi = (m, x, y, z) => iz(m.translate([x, y, z]));
const dondur = (m, x, y, z) => iz(m.rotate([x, y, z]));
const olcekle = (m, v) => iz(m.scale(v));
const kirp = (m, n, d) => iz(m.trimByPlane(n, d)); // n·p ≥ d tarafı kalır
const zarf = (...p) => iz(G.M.hull(p.flat()));
const kutu = (x0, x1, y0, y1, z0, z1) => tasi(iz(G.M.cube([x1 - x0, y1 - y0, z1 - z0], false)), x0, y0, z0);
const kure = (r, x, y, z, n = 32) => tasi(iz(G.M.sphere(r, n)), x, y, z);
const kesit = (pol) => iz(new G.CS(pol, "NonZero"));
const daire = (r, x = 0, y = 0, n = 48) => iz(iz(G.CS.circle(r, n)).translate([x, y]));
const buyut = (cs, d) => iz(cs.offset(d, "Round", 2, 24));
const csBir = (...p) => iz(G.CS.union(p.flat()));
const csKes = (a, b) => iz(a.intersect(b));
const dik = (cs, z0, z1) => tasi(iz(cs.extrude(z1 - z0)), 0, 0, z0);

/** Köşeleri yuvarlak dikdörtgen kesit, merkez orijinde */
function yuvarlakDik(w, h, r) {
  const a = w / 2 - r, b = h / 2 - r;
  return buyut(kesit([[[-a, -b], [a, -b], [a, b], [-a, b]]]), r);
}
/** Noktalar boyunca kalınlığı değişen kol: [x, y, r], … (bıyık, kaş, kordon) */
function zincir(pts, n = 20) {
  const l = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0, r0] = pts[i], [x1, y1, r1] = pts[i + 1];
    l.push(iz(csBir(daire(r0, x0, y0, n), daire(r1, x1, y1, n)).hull()));
  }
  return csBir(l);
}
const yansit = (cs) => iz(cs.mirror([1, 0]));

/** Anahtar noktalardan (z, r) yumuşak yarıçap eğrisi (taşmayan kübik) */
export function egri(nok) {
  const n = nok.length;
  const m = new Array(n);
  const e = (i) => (nok[i + 1][1] - nok[i][1]) / (nok[i + 1][0] - nok[i][0]);
  for (let i = 0; i < n; i++) {
    if (i === 0) m[i] = e(0);
    else if (i === n - 1) m[i] = e(n - 2);
    else {
      const a = e(i - 1), b = e(i);
      m[i] = a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    }
  }
  return (z) => {
    if (z <= nok[0][0]) return nok[0][1];
    if (z >= nok[n - 1][0]) return nok[n - 1][1];
    let i = 0;
    while (z > nok[i + 1][0]) i++;
    const h = nok[i + 1][0] - nok[i][0], t = (z - nok[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * nok[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * nok[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
/** Dönel katı: [r, z] çokgeni; q: Y yönünde basıklık */
function donel(pts, q, seg) {
  const m = iz(G.M.revolve([pts], seg));
  return q === 1 ? m : olcekle(m, [1, q, 1]);
}
function donelR(R, z0, z1, q, seg, n = 28) {
  const p = [[0, z0]];
  for (let i = 0; i <= n; i++) { const z = z0 + ((z1 - z0) * i) / n; p.push([Math.max(0.05, R(z)), z]); }
  p.push([0, z1]);
  return donel(p, q, seg);
}
let Ag = null;
/** Yüzeyi açıya göre değişen dönel katı: kürk, pili, bukle. r(φ, z) */
function dokulu(r, z0, z1, q, M, n) {
  const kose = new Float32Array(((n + 1) * M + 2) * 3), uc = new Uint32Array((2 * n * M + 2 * M) * 3);
  let q3 = 0, u3 = 0;
  for (let i = 0; i <= n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    for (let j = 0; j < M; j++) {
      const f = (j / M) * 2 * Math.PI, a = r(f, z);
      kose[q3++] = a * Math.cos(f); kose[q3++] = a * Math.sin(f) * q; kose[q3++] = z;
    }
  }
  kose[q3 + 2] = z0; kose[q3 + 5] = z1;
  const alt = (n + 1) * M, ust = alt + 1;
  const tri = (a, b, c) => { uc[u3++] = a; uc[u3++] = b; uc[u3++] = c; };
  for (let j = 0; j < M; j++) {
    const k = (j + 1) % M;
    for (let i = 0; i < n; i++) {
      const a = i * M;
      tri(a + j, a + k, a + M + k);
      tri(a + j, a + M + k, a + M + j);
    }
    tri(alt, k, j);
    tri(ust, n * M + j, n * M + k);
  }
  // Ağ sınıfı geo.js'te dışarı açılmıyor; var olan bir ağdan alınır
  Ag = Ag || iz(G.M.cube([1, 1, 1], true)).getMesh().constructor;
  return iz(new G.M(new Ag({ numProp: 3, vertProperties: kose, triVerts: uc })));
}

// ---------------------------------------------------------------- BİRLEŞİM
/** Kare pim, yukarı doğru; ucu pahlı */
function pim(w, z0, z1, x = 0, y = 0) {
  const a = w / 2, p = Math.min(1, w * 0.18);
  return tasi(bir(kutu(-a, a, -a, a, z0, z1 - p), zarf(kutu(-a, a, -a, a, z1 - p - 0.05, z1 - p), kutu(-a + p, a - p, -a + p, a - p, z1 - 0.02, z1))), x, y, 0);
}
/** Kare yuva: z0'dan yukarı; tavanı 45° piramit (köprüsüz basılır) */
function yuva(w, z0, z1, e, x = 0, y = 0, tavan = true) {
  const a = w / 2 + e;
  const g = kutu(-a, a, -a, a, z0 - EPS, z1);
  if (!tavan) return tasi(g, x, y, 0);
  return tasi(bir(g, zarf(kutu(-a, a, -a, a, z1 - EPS, z1), kutu(-0.05, 0.05, -0.05, 0.05, z1 + a - 0.05, z1 + a))), x, y, 0);
}
/** Baklava kesitli yatay pim ya da yuva: X boyunca; duvarda desteksiz basılır */
function yatayPim(s, x0, x1) {
  const a = s / Math.SQRT2;
  return dondur(dik(kesit([[[a, 0], [0, a], [-a, 0], [0, -a]]]), x0, x1), 0, 90, 0);
}
/** Ön yüze (düzlem y = −yer) oturan yassı parça: kesit (x, z), kalınlık öne doğru */
const onde = (cs, yer, kalin) => tasi(dondur(iz(cs.extrude(kalin)), 90, 0, 0), 0, -yer, 0);
/** Yassı parçanın yuvası: taban düzlemi y = −yer, öne açık */
const onCep = (cs, yer, e) => onde(buyut(cs, e), yer, 12);

/** Ön yüze bakan kesit düzlemi: katının y = −yer düzlemindeki kesiti (x, z) */
const onKesit = (m, yer) => iz(iz(dondur(m, -90, 0, 0)).slice(yer));

/**
 * İçi boş gövde: dönel katının içi. Baskıda alta gelen yüz açık, tavanı 45°
 * koni; ortada pim borusu ve dört kaburga.
 */
function oyuk({ R, z0, z1, q, t, ters = false, boru = 0, boruH = 0, seg, duzlem = [], tavan = true }) {
  const h = z1 - z0, tq = t / Math.min(1, q);
  const Rp = (z) => R(ters ? z1 - z : z0 + z);
  const ust = h - t * 1.3;
  const p = [[0, -EPS]];
  const n = 30;
  for (let i = 0; i <= n; i++) {
    const z = (ust * i) / n;
    const r = Math.min(Rp(z) - tq, tavan ? ust - z : 1e9);
    p.push([Math.max(0.02, r), i ? z : -EPS]);
  }
  p.push([0, ust]);
  let c = donel(p, q, seg);
  if (boru) {
    const a = boru / 2 + t, L = 60;
    c = cik(c, kutu(-a, a, -a, a, -1, boruH), kutu(-L, L, -t / 2, t / 2, -1, boruH), kutu(-t / 2, t / 2, -L, L, -1, boruH));
  }
  c = ters ? tasi(olcekle(c, [1, 1, -1]), 0, 0, z1) : tasi(c, 0, 0, z0);
  for (const [n3, d] of duzlem) c = kirp(c, n3, d + t);
  return c;
}
/** Yassı bloğun altındaki petek: piramit tavanlı gözler. yasak: [x, y, w] dolu kalacak yerler */
function petek(cs, z0, h, t, yasak = []) {
  const c = Math.max(6, Math.min(18, 1.85 * (h - 2 * t)));
  const b = cs.bounds();
  const ic = buyut(cs, -t * 1.2);
  const nx = Math.max(1, Math.round((b.max[0] - b.min[0]) / (c + t))), ny = Math.max(1, Math.round((b.max[1] - b.min[1]) / (c + t)));
  const ax = (b.max[0] - b.min[0]) / nx, ay = (b.max[1] - b.min[1]) / ny;
  const goz = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = b.min[0] + ax * (i + 0.5), y = b.min[1] + ay * (j + 0.5);
    const u = ax / 2 - t / 2, v = ay / 2 - t / 2, m = Math.min(u, v);
    const tz = z0 + h - t * 1.2;
    const dz = Math.max(z0 + 0.2, tz - m);
    goz.push(zarf(kutu(x - u, x + u, y - v, y + v, z0 - EPS, dz), kutu(x - (u - m) - 0.03, x + (u - m) + 0.03, y - (v - m) - 0.03, y + (v - m) + 0.03, dz + m - 0.02, dz + m)));
  }
  let g = kes(bir(goz), dik(ic, z0 - 1, z0 + h));
  if (yasak.length) g = cik(g, yasak.map(([x, y, w]) => kutu(x - w / 2 - t, x + w / 2 + t, y - w / 2 - t, y + w / 2 + t, z0 - 1, z0 + h)));
  return g;
}

// ---------------------------------------------------------------- YERLEŞİM (masa boyu birimi)
const Z = {
  kaideAlt: [0, 7], kaideUst: [7, 23],
  cizme: [23, 57], bant: [57, 62], bacak: [62, 83], kalca: [83, 88.5],
  serit: [82.5, 85], etek: [85, 104], kemer: [104, 110], govde: [110, 147],
  yaka: [147, 152], bas: [152, 186], sapka: 186,
};
const Q = 0.84; // gövdenin yandan basıklığı
const BX = 10.6; // çizme ve bacak ekseni
const KX = 25; // kol ekseni
const YUZ = 11.5, GOGUS = 13.6; // düz yüzlerin öne uzaklığı
const KOL_ACI = 20; // öne uzanan kolun dışa açısı
const BILEK = { x: KX + 20.5 * Math.sin(KOL_ACI * D), y: -20.5 * Math.cos(KOL_ACI * D), z: 121 };
const PLAKA_ON = 27; // kaide alınlığının öne uzaklığı
/** Yuva derinliği: düz tavanı desteksiz basılsın diye büyük boylarda 1,6 mm'yi geçmez */
const cepD = (d, k) => Math.min(d, 1.6 / k);
const NESNE_R = 2.55; // yumruktaki deliğin yarıçapı

const R_ETEK = egri([[85, 22], [92, 20.4], [99, 18.2], [104, 16.9]]);
const R_GOVDE = egri([[110, 16.6], [115, 17.4], [126, 19.8], [136, 20.6], [142, 20], [145.4, 18], [147, 16]]);
const R_BAS = egri([[152, 13.2], [154.6, 15.6], [157.5, 16.5], [186, 16.5]]);
const Q_BAS = 15.5 / 16.5;

const cache = new Map();
/** Aynı ayarla kurulan parça yeniden kurulmaz; döner: parça dizisi (birim ölçekte) */
function bellekte(anahtar, uret) {
  if (cache.has(anahtar)) return cache.get(anahtar);
  const p = uret();
  const tut = new Set(p.flatMap((x) => x.kabuklar.map((s) => s.man)));
  temizle(tut);
  cache.set(anahtar, p);
  return p;
}

const YUZUSTU = [[-90, 0, 0]]; // ön yüz yukarı: sırtı tablada
const BASASAGI = [[180, 0, 0]];
const parca = (ad, dosya, kabuklar, patla, don = []) => ({ ad, dosya, kabuklar: kabuklar.map(([bolge, man]) => ({ bolge, man })), patla, don });

// ---------------------------------------------------------------- KAİDE
function kaideKesit(tur, alt) {
  if (tur === "yuvarlak") return daire(alt ? 42 : 28.4, 0, 0, 128);
  if (tur === "sekizgen") {
    const a = (alt ? 41 : 28.6) / Math.cos(22.5 * D);
    return buyut(kesit([Array.from({ length: 8 }, (_, i) => [a * Math.cos((22.5 + 45 * i) * D), a * Math.sin((22.5 + 45 * i) * D)])]), 0.01);
  }
  return alt ? yuvarlakDik(82, 70, 4) : yuvarlakDik(57, 50, 2.5);
}
const KAIDE_PIM = [[-15, -11], [15, -11], [-15, 13], [15, 13]];
function kaideKur(A) {
  const { k, e, t, ici, kaide, plakaVar } = A;
  return bellekte(`kaide|${k}|${e}|${kaide}|${plakaVar}`, () => {
    const l = [];
    // Alt basamak: iki silmeli
    const [a0, a1] = Z.kaideAlt;
    const ca = kaideKesit(kaide, true);
    let alt = bir(
      zarf(dik(ca, a0, a0 + 3.4), dik(buyut(ca, -1.2), a0 + 4.55, a0 + 4.6)),
      zarf(dik(buyut(ca, -1.7), a0 + 4, a1 - 1), dik(buyut(ca, -2.6), a1 - 0.05, a1)),
      KAIDE_PIM.map(([x, y]) => pim(5, a1 - 0.5, a1 + 5, x, y)),
    );
    if (ici) alt = cik(alt, petek(buyut(ca, -1.7), a0, a1 - a0, t));
    const cap = Math.max(...[0, 1].map((i) => ca.bounds().max[i] - ca.bounds().min[i])) * k;
    if (cap <= EN_COK - 4) l.push(parca("Kaide basamağı", "kaide", [["kaide", alt]], [0, 0, 0]));
    else {
      // Dört çeyrek; üst kaidenin pimleri dördünü birbirine kilitler
      for (const [sx, sy, ad] of [[-1, -1, "ön sol"], [1, -1, "ön sağ"], [-1, 1, "arka sol"], [1, 1, "arka sağ"]]) {
        const c = kirp(kirp(alt, [sx, 0, 0], e / 2), [0, sy, 0], e / 2);
        l.push(parca(`Kaide basamağı, ${ad}`, "kaide", [["kaide", c]], [sx * 9, sy * 9, 0]));
      }
    }
    // Üst kaide: altta ve üstte silme, önde plaka alınlığı
    const [u0, u1] = Z.kaideUst;
    const cu = kaideKesit(kaide, false);
    let ust = bir(
      zarf(dik(buyut(cu, 1), u0, u0 + 1.2), dik(cu, u0 + 2.2, u0 + 2.25)),
      dik(cu, u0, u1 - 0.05),
      zarf(dik(cu, u1 - 2.6, u1 - 2.5), dik(buyut(cu, 1), u1 - 1.5, u1 - 0.7), dik(buyut(cu, 0.4), u1 - 0.05, u1)),
      dik(iz(yuvarlakDik(54, 27, 1.6).translate([0, -13.5])), u0, u1),
      pim(5, u1 - 0.5, u1 + 6, -BX, 0), pim(5, u1 - 0.5, u1 + 6, BX, 0),
    );
    ust = cik(ust, KAIDE_PIM.map(([x, y]) => yuva(5, u0, u0 + 5.4, e, x, y)));
    if (ici) ust = cik(ust, petek(csBir(cu, iz(yuvarlakDik(54, 25, 1.6).translate([0, -12.5]))), u0, u1 - u0, t, KAIDE_PIM.map(([x, y]) => [x, y, 5 + 2 * e])));
    if (plakaVar) ust = cik(ust, onCep(iz(yuvarlakDik(PLAKA.w, PLAKA.h, PLAKA.r).translate([0, 15])), PLAKA_ON - cepD(1, k), e * 0.7));
    l.push(parca("Kaide", "kaide", [["kaide", ust]], [0, 0, 12]));
    return l;
  });
}
/** İsim plakası: yatık basılır, yazı ayrı renkte kabarır */
function plakaKur(A) {
  const { k, plaka } = A;
  if (!plaka) return [];
  return bellekte(`plaka|${k}|${plaka.anahtar}`, () => {
    const cs = iz(yuvarlakDik(PLAKA.w, PLAKA.h, PLAKA.r).translate([0, 15]));
    const kab = Math.min(0.8, 1.8 / k);
    const yer = PLAKA_ON - cepD(1, k);
    const yazi = csKes(iz(iz(new G.CS(plaka.donguler, "EvenOdd")).translate([0, 15])), buyut(cs, -0.8));
    const ks = [["sus", onde(cs, yer, 1.4)]];
    if (!yazi.isEmpty()) ks.push(["yazi", onde(yazi, yer + 1.4, kab)]);
    return [parca("İsim plakası", "plaka", ks, [0, -26, 12], YUZUSTU)];
  });
}

// ---------------------------------------------------------------- BACAKLAR
function bacakKur(A) {
  const { k, e, seg, ici, t } = A;
  return bellekte(`bacak|${k}|${e}`, () => {
    const l = [];
    const [c0, c1] = Z.cizme;
    const R = egri([[c0, 8], [c0 + 10, 7.3], [c0 + 20, 7.7], [c1 - 3, 8.7], [c1, 8.7]]);
    const taban = csBir(daire(8.2, 0, -8.6), daire(7.8, 0, 1)).hull();
    iz(taban);
    const ust = kes(tasi(olcekle(iz(G.M.sphere(1, 64)), [7.7, 9.3, 9.6]), 0, -8.2, c0 + 1.4), kutu(-20, 20, -30, 20, c0 + 1.4, c0 + 40));
    let cizme = bir(dik(taban, c0, c0 + 1.8), ust, donelR(R, c0, c1, 1, seg), donel([[0, c0], [8.6, c0], [8.6, c0 + 3.4], [7.8, c0 + 4.2], [0, c0 + 4.2]], 1, seg), pim(5, c1 - 0.5, c1 + 11.5));
    cizme = cik(cizme, yuva(5, c0, c0 + 6.4, e));
    for (const s of [-1, 1]) {
      const c = tasi(cizme, s * BX, 0, 0);
      l.push(parca(s < 0 ? "Çizme, sol" : "Çizme, sağ", "bacak", [["cizme", c]], [s * 6, 0, 24]));
      const [b0, b1] = Z.bant;
      const p = [[0, b0], [9.1, b0], [9.8, b0 + 0.7], [9.8, b0 + 1.6], [9.2, b0 + 2.2], [9.2, b0 + 2.8], [9.8, b0 + 3.4], [9.8, b0 + 4.3], [9.1, b1], [0, b1]];
      l.push(parca("Çizme bandı", "bacak", [["sus", tasi(cik(donel(p, 1, seg), yuva(5, b0, b1 + 1, e, 0, 0, false)), s * BX, 0, 0)]], [s * 6, 0, 36]));
    }
    // Pantolon: iki bacak ve etek altına oturan kalça tablası tek parça, baş aşağı basılır
    const [p0, p1] = Z.bacak, [h0, h1] = Z.kalca;
    const kalca = olcekle(iz(G.M.cylinder(h1 - h0, 18.4, 18.4, seg)), [1, Q, 1]);
    const bacaklar = [-1, 1].map((s) => {
      const g = bir(donelR(egri([[p0, 7.3], [p0 + 5, 7.5], [h0 + 1, 7.3]]), p0, h0 + 1, 1, seg, 8), kutu(s > 0 ? 6 : -7.65, s > 0 ? 7.65 : -6, -0.9, 0.9, p0, h0 + 1));
      return tasi(g, s * BX, 0, 0);
    });
    let pan = bir(tasi(kalca, 0, 0, h0), bacaklar);
    pan = cik(pan, [-1, 1].map((s) => yuva(5, p0, p0 + 7, e, s * BX, 0, false)));
    if (ici) {
      // Bacakların içi: tablaya (kalça) açık, diz tarafında 45° kapanır
      const ic = 7.2 - t, tz = p0 + 7 + t;
      pan = cik(pan, [-1, 1].map((s) => tasi(donel([[0, tz], [ic, tz + ic], [ic, h1 + EPS], [0, h1 + EPS]], 1, 64), s * BX, 0, 0)));
    }
    l.push(parca("Pantolon", "bacak", [["pantolon", pan]], [0, 0, 50], BASASAGI));
    return l;
  });
}

// ---------------------------------------------------------------- GÖVDE
function govdeKur(A) {
  const { k, e, seg, ici, t } = A;
  return bellekte(`govde|${k}|${e}`, () => {
    const l = [];
    // Etek şeridi
    const [s0, s1] = Z.serit;
    const serit = donel([[18.4 + e, s0], [22.4, s0], [23.1, s0 + 0.6], [23.1, s1 - 0.6], [22.6, s1], [18.4 + e, s1]], Q, seg);
    l.push(parca("Etek şeridi", "govde", [["sus", serit]], [0, 0, 60]));
    // Etek: 14 pili, önde yırtmaç; baş aşağı basılır (bel tablada)
    const [e0, e1] = Z.etek;
    const pili = (f, z) => R_ETEK(z) * (1 + 0.018 * Math.cos(14 * f) * Math.min(1, (e1 - z) / 14));
    let etek = dokulu(pili, e0, e1, Q, 196, 20);
    etek = cik(etek, olcekle(iz(G.M.cylinder(Z.kalca[1] + 0.3 - e0 + 1, 18.4 + e, 18.4 + e, seg)), [1, Q, 1]).translate([0, 0, e0 - 1]), kutu(-0.35, 0.35, -30, -R_ETEK(e0) * Q + 2.2, e0 - 1, e1 - 3));
    const bel = 8;
    if (ici) {
      const c = oyuk({ R: (z) => R_ETEK(z) - 0.4, z0: e0, z1: e1 - 2.2 * t, q: Q, t, seg: 96, tavan: false });
      const a = bel / 2 + e + t;
      etek = cik(etek, cik(kes(c, kutu(-40, 40, -40, 40, e0, e1 - 2.2 * t)), kutu(-a, a, -a, a, Z.kalca[1] + 0.3, e1), kutu(-40, 40, -t / 2, t / 2, Z.kalca[1] + 0.3, e1), kutu(-t / 2, t / 2, -40, 40, Z.kalca[1] + 0.3, e1)));
    }
    etek = cik(etek, yuva(bel, e0, e1 + 1, e, 0, 0, false));
    l.push(parca("Etek", "govde", [["ceket", etek]], [0, 0, 72], BASASAGI));
    // Kemer: dolu disk, ortası bel piminin deliği; önünde toka yuvası
    const [k0, k1] = Z.kemer;
    const kr = 17.8;
    let kemer = donel([[0, k0], [kr - 0.8, k0], [kr, k0 + 0.8], [kr, k1 - 0.8], [kr - 0.8, k1], [0, k1]], Q, seg);
    if (ici) kemer = cik(kemer, petek(iz(daire(kr - 0.8, 0, 0, 96).scale([1, Q])), k0, k1 - k0, t, [[0, 0, bel + 2 * e]]));
    const tokaYer = kr * Q - 0.75 - cepD(0.6, k);
    const tokaCs = iz(yuvarlakDik(9.4, 5.8, 0.9).translate([0, (k0 + k1) / 2]));
    kemer = cik(kemer, yuva(bel, k0, k1 + 1, e, 0, 0, false), onCep(tokaCs, tokaYer, e * 0.7));
    l.push(parca("Kemer", "govde", [["kemer", kemer]], [0, 0, 82]));
    const ortaZ = (k0 + k1) / 2;
    const cerceve = iz(tokaCs.subtract(iz(yuvarlakDik(6.6, 3.2, 0.5).translate([0, ortaZ]))));
    const toka = bir(onde(tokaCs, tokaYer, 1.6), onde(cerceve, tokaYer + 1.5, 0.9), onde(iz(kesit([[[0, -1.1], [1.1, 0], [0, 1.1], [-1.1, 0]]]).translate([0, ortaZ])), tokaYer + 1.5, 0.8));
    l.push(parca("Toka", "yuz", [["sus", toka]], [0, -24, 82], YUZUSTU));
    // Bel pimi: kalça tablasına dayanır, etek + kemer + gövdeyi hizalar
    const belPim = pim(bel, Z.kalca[1] + 0.15, 119.6);
    l.push(parca("Bel pimi", "pim", [["ceket", belPim]], [46, 0, 8]));
    // Gövde
    const [g0, g1] = Z.govde;
    // Sırtta üç dikiş izi
    const dikis = (f, z) => R_GOVDE(z) - Math.min(1, Math.max(0, (g1 - 1.5 - z) / 2)) * 0.5 * [90, 52, 128].reduce((a, d) => a + Math.exp(-(((f / D - d - (d - 90) * 0.012 * (z - 128)) / 1.6) ** 2)), 0);
    let gov = dokulu(dikis, g0, g1, Q, 240, 36);
    gov = kirp(kirp(kirp(gov, [0, 1, 0], -GOGUS), [1, 0, 0], -19), [-1, 0, 0], -19);
    // Plastron: düz göğsün üstünde, kenarı düzlemin kendi sınırından içeride
    const yuzCs = onKesit(donelR(R_GOVDE, g0, g1, Q, seg, 36), GOGUS + 0.02);
    const plCs = csKes(kesit([[[-5.4, 112.2], [5.4, 112.2], [12.4, 143.2], [-12.4, 143.2]]]), buyut(yuzCs, -0.7));
    const plYer = GOGUS - cepD(0.9, k);
    gov = bir(gov, pim(7, g1 - 1, g1 + 11));
    if (ici) {
      let c = oyuk({ R: R_GOVDE, z0: g0, z1: g1, q: Q, t, boru: bel + 2 * e, boruH: 14.5, seg: 96, duzlem: [[[0, 1, 0], -plYer], [[1, 0, 0], -19], [[-1, 0, 0], -19]] });
      // Kol pimi yuvalarının altı 45° eğik etli kısım
      for (const s of [-1, 1]) {
        const w = 3.1 + t + e;
        c = cik(c, zarf(kutu(s > 0 ? 12.5 - t : -20, s > 0 ? 20 : -12.5 + t, -w, w, 137 - w, 137 + w), kutu(s > 0 ? 19 : -20, s > 0 ? 20 : -19, -w, w, 137 - w - 8, 137)));
      }
      gov = cik(gov, c);
    }
    gov = cik(gov, yuva(bel, g0, 119.8, e), [-1, 1].map((s) => tasi(yatayPim(4 + 2 * e, s > 0 ? 12.7 : -20, s > 0 ? 20 : -12.7), 0, 0, 137)), onCep(plCs, plYer, e * 0.7));
    l.push(parca("Gövde", "govde", [["ceket", gov]], [0, 0, 98]));
    // Plastron: kenar şeridi, dört sıra kordon, sekiz düğme
    const kenar = iz(buyut(plCs, -0.55).subtract(buyut(plCs, -1.45)));
    const sira = [], dugme = [];
    for (let i = 0; i < 4; i++) {
      const z = 117.2 + i * 7.3, x = 2.6 + (i * 6) / 3.4;
      if (i > 0) sira.push(zincir([[-x, z, 0.62], [-x * 0.5, z - 0.9, 0.62], [0, z - 1.2, 0.62], [x * 0.5, z - 0.9, 0.62], [x, z, 0.62]]));
      for (const s of [-1, 1]) dugme.push(daire(1.45, s * x, z, 28));
    }
    const pYer = plYer + 1.7;
    const alt = onde(plCs, plYer, 1.7);
    const kab = bir(onde(kenar, pYer, 0.6), onde(csBir(sira), pYer, 0.75), dugme.map((d) => zarf(onde(d, pYer, 0.9), onde(buyut(d, -0.5), pYer + 1.35, 0.05))));
    l.push(parca("Göğüs plastronu", "yuz", [["yelek", alt], ["sus", kab]], [0, -30, 98], YUZUSTU));
    // Yaka
    const [y0, y1] = Z.yaka;
    const yaka = cik(donel([[0, y0], [11.4, y0], [12, y0 + 0.6], [11.4, y0 + 1.8], [11.8, y1 - 1], [11.8, y1], [0, y1]], Q, seg), yuva(7, y0, y1 + 1, e, 0, 0, false));
    l.push(parca("Yaka", "govde", [["sus", yaka]], [0, 0, 110]));
    return l;
  });
}

// ---------------------------------------------------------------- KOLLAR
function kolKur(A) {
  const { k, e, seg, nesne } = A;
  return bellekte(`kol|${k}|${e}|${nesne === "yok"}`, () => {
    const l = [];
    const ust = 147;
    const delik = (s) => tasi(yatayPim(4 + 2 * e, s > 0 ? 18 : -25.3, s > 0 ? 25.3 : -18), 0, 0, 137);
    const oturt = (m, s) => cik(kirp(m, [s, 0, 0], 19 + e * 0.4), delik(s));
    const sarkan = (s) => {
      const elYuva = tasi(olcekle(yuva(4, 0, 4, e), [1, 1, -1]), s * KX, 0, 112);
      // Aşağı uzanan kol ve el ayrı basılır (kolun rengi katman içinde değişmesin):
      // kolda omuz, elde manşet tablada; bilekte pimle birleşir
      const kol = oturt(tasi(donelR(egri([[112, 5.9], [124, 6.3], [138, 7], [ust, 6.8]]), 112, ust, 1, seg), s * KX, 0, 0), s);
      const man = tasi(donel([[0, 107], [6.5, 107], [6.95, 107.5], [6.95, 110.9], [6.05, 112], [0, 112]], 1, seg - 7), s * KX, 0, 0);
      let el = bir(zarf(kure(4.7, 0, 0, 102, 40), tasi(iz(G.M.cylinder(0.6, 4.4, 4.4, 40)), 0, 0, 106.4)), zarf(kure(1.6, s * -1, -4.2, 103.4, 20), kure(1.3, s * -1, -4.6, 100.6, 20)));
      el = kirp(el, [0, 0, -1], -107);
      for (const y of [-2.3, 0, 2.3]) el = cik(el, kutu(-7, 7, y - 0.25, y + 0.25, 96, 100.4));
      const ad = s < 0 ? "sol" : "sağ";
      return [
        parca(`Kol, ${ad}`, "kol", [["ceket", cik(kol, yuva(4, 112, 120, e, s * KX, 0, false))]], [s * 20, 0, 98], BASASAGI),
        parca(`El, ${ad}`, "kol", [["manset", cik(man, elYuva)], ["eldiven", cik(tasi(el, s * KX, 0, 0), elYuva)]], [s * 20, 0, 84], BASASAGI),
        parca(`Bilek pimi, ${ad}`, "pim", [["ceket", pim(4, 108.2, 119.6, s * KX, 0)]], [s * 38, 0, 91], [[0, 90, 0]]),
      ];
    };
    l.push(...sarkan(-1));
    if (nesne === "yok") l.push(...sarkan(1));
    else {
      const bz = BILEK.z;
      let kol = tasi(donelR(egri([[113.6, 3.4], [115.4, 5.4], [118, 6.4], [128, 6.6], [138, 7], [ust, 6.8]]), 113.6, ust, 1, seg), KX, 0, 0);
      kol = oturt(kol, 1);
      const yon = [Math.sin(KOL_ACI * D), -Math.cos(KOL_ACI * D), 0];
      const d0 = yon[0] * KX + 5; // dirsek düzlemi: eksenden 5 birim önde
      kol = kirp(kol, [-yon[0], -yon[1], 0], -d0);
      // Ön kol, +X boyunca kurulur, sonra kolun yönüne döner
      const yerine = (m) => tasi(dondur(m, 0, 0, KOL_ACI - 90), KX, 0, bz);
      kol = cik(kol, yerine(yatayPim(4 + 2 * e, -1.4, 6)));
      l.push(parca("Üst kol, sağ", "kol", [["ceket", kol]], [20, 0, 98], BASASAGI));
      const eksende = (pts, sg) => dondur(donel(pts, 1, sg), 0, 90, 0);
      const s0 = 5 + e * 0.4;
      const on = cik(eksende([[0, s0], [5.7, s0], [5.7, 11], [0, 11]], seg), yatayPim(4 + 2 * e, 4, 11.5));
      const man = eksende([[0, 11], [5.95, 11], [7.2, 12.3], [7.2, 15], [6.8, 15.5], [0, 15.5]], seg - 7);
      // Yumruk: dört parmak, ortası nesnenin geçtiği düşey delik (uca doğru gözyaşı)
      let yum = zarf(dondur(tasi(iz(G.M.cylinder(0.5, 4.6, 4.6, 40)), 0, 0, 15.5), 0, 90, 0), tasi(olcekle(iz(G.M.sphere(1, 48)), [5.1, 4.9, 5.5]), 20.6, 0, 0));
      for (const z of [-2.6, 0, 2.6]) yum = cik(yum, cik(kutu(17.5, 27, -8, 8, z - 0.25, z + 0.25), olcekle(iz(G.M.cylinder(20, 1, 1, 40, true)), [4.4, 4.2, 1]).translate([20.6, 0, 0])));
      const dr = NESNE_R;
      const gozyasi = iz(csBir(daire(dr, 0, 0, 40), kesit([[[dr * Math.SQRT1_2, dr * Math.SQRT1_2], [-0, 0], [dr * Math.SQRT1_2, -dr * Math.SQRT1_2], [dr * Math.SQRT2, 0]]])));
      yum = cik(yum, tasi(dik(gozyasi, -10, 10), 20.5, 0, 0));
      const elYuva = bir(yatayPim(4 + 2 * e, 10.9, 14), zarf(yatayPim(4 + 2 * e, 13.98, 14), kutu(14 + 2 + e, 14.05 + 2 + e, -0.05, 0.05, -0.05, 0.05)));
      const dik_ = [[0, 0, 90 - KOL_ACI], [0, -90, 0]];
      l.push(parca("Ön kol", "kol", [["ceket", yerine(on)]], [23, -7, 98], dik_));
      l.push(parca("Yumruk", "kol", [["manset", yerine(cik(man, elYuva))], ["eldiven", yerine(cik(yum, elYuva))]], [30, -22, 98], dik_));
      l.push(parca("Dirsek pimi", "pim", [["ceket", yerine(yatayPim(4, -1.1, 13.7))]], [46, 0, 8], [[0, 0, 90 - KOL_ACI], [45, 0, 0]]));
    }
    for (const s of [-1, 1]) {
      l.push(parca("Omuz pimi", "pim", [["ceket", tasi(yatayPim(4, s > 0 ? 13 : -25, s > 0 ? 25 : -13), 0, 0, 137)]], [s > 0 ? 46 : -46, 0, 8], [[45, 0, 0]]));
      // Apolet: omuz tablası, kenarda püsküller; ters basılır
      const ax = s * KX;
      const tabla = iz(csBir(daire(9.4, ax, 0, 64), iz(yuvarlakDik(6, 9.5, 1.5).translate([s * 16.8, 0]))).hull());
      const n = 34;
      const dis = kesit([Array.from({ length: n * 6 }, (_, i) => { const f = (i / (n * 6)) * 2 * Math.PI, r = 8.75 + 0.55 * Math.cos(n * f); return [ax + r * Math.cos(f), r * Math.sin(f)]; })]);
      const puskul = kirp(dik(iz(dis.subtract(daire(7.35, ax, 0, 64))), 141.6, 147.3), [s, 0, 0], 19.35);
      const ap = bir(zarf(dik(tabla, 147.1, 148.6), dik(buyut(tabla, -1.1), 149.6, 149.7)), puskul);
      l.push(parca("Apolet", "kol", [["sus", ap]], [s * 20, 0, 116], BASASAGI));
    }
    return l;
  });
}

// ---------------------------------------------------------------- BAŞ
const KAS = () => zincir([[2.2, 180.9, 0.95], [3.8, 181.7, 1.1], [5.6, 182, 1.05], [7.4, 181.4, 0.85], [8.7, 180.2, 0.5]]);
function basKur(A) {
  const { k, e, seg, ici, t, sakal, yanak } = A;
  return bellekte(`bas|${k}|${e}|${sakal}|${yanak}`, () => {
    const l = [];
    const [b0, b1] = Z.bas;
    let bas = kirp(donelR(R_BAS, b0, b1, Q_BAS, seg, 30), [0, 1, 0], -YUZ);
    // Burun: altı 45° toplanır, desteksiz
    const burun = zarf(kure(2.1, 0, -(YUZ + 2.3), 169.4, 28), kutu(-0.9, 0.9, -YUZ, -YUZ + 0.5, 174.6, 175), kutu(-2.5, 2.5, -YUZ, -YUZ + 0.5, 168.4, 170), kutu(-1.2, 1.2, -YUZ, -YUZ + 0.5, 165.6, 166));
    bas = bir(bas, burun, pim(7, b1 - 1, b1 + 9.8));
    const cep = cepD(0.9, k), yer = YUZ - cep, ee = e * 0.7;
    if (ici) bas = cik(bas, oyuk({ R: R_BAS, z0: b0, z1: b1, q: Q_BAS, t, boru: 7 + 2 * e, boruH: 11, seg: 96, duzlem: [[[0, 1, 0], -yer]] }));
    const cepler = [];
    const tak = (ad, bolgeler, cs, patla) => { cepler.push(onCep(cs, yer, ee)); l.push(parca(ad, "yuz", bolgeler, patla, YUZUSTU)); };
    const kal = cep + 0.7;
    // Göz: beyaz + bebek
    for (const s of [-1, 1]) {
      const g = iz(iz(daire(1, 0, 0, 40).scale([2.75, 3.05])).translate([s * 4.9, 176.4]));
      const b = daire(1.6, s * 4.6, 176.2, 28);
      tak("Göz", [["goz", onde(g, yer, kal)], ["bebek", onde(b, yer + kal, 0.7)]], g, [s * 5, -34, 126]);
      const kas = s > 0 ? KAS() : yansit(KAS());
      tak("Kaş", [["sac", onde(kas, yer, kal + 0.6)]], kas, [s * 7, -34, 132]);
      if (yanak) {
        const y = daire(1.9, s * 8.05, 170.6, 32);
        tak("Yanak", [["yanak", onde(y, yer, kal - 0.1)]], y, [s * 10, -34, 120]);
      }
    }
    // Bıyık: iki yana kıvrılan uç
    const yarim = zincir([[0.6, 163.6, 1.5], [3, 163.7, 1.95], [5.8, 163.2, 1.5], [8, 164.3, 0.95], [8.7, 166.2, 0.6]]);
    const biyik = csBir(yarim, yansit(yarim));
    const tel = [];
    for (const s of [-1, 1]) for (const [dz, x1] of [[0.55, 6.4], [-0.6, 5.6]]) tel.push(zincir([[s * 1.2, 163.7 + dz, 0.22], [s * 3.4, 163.8 + dz, 0.22], [s * x1, 163.3 + dz * 0.6, 0.2]], 10));
    tak("Bıyık", [["sac", cik(onde(biyik, yer, cep + 2.1), onde(csBir(tel), yer + cep + 1.6, 2))]], biyik, [0, -44, 116]);
    // Dişler: tek levhada altı diş
    const dis = iz(yuvarlakDik(10.4, 3.5, 0.5).translate([0, 159.6]));
    const ara = [-3.4, -1.7, 0, 1.7, 3.4].map((x) => iz(yuvarlakDik(0.42, 5, 0.1).translate([x, 159.6])));
    tak("Dişler", [["goz", cik(onde(dis, yer, cep + 0.9), onde(csBir(ara), yer + cep + 0.35, 2))]], dis, [0, -36, 110]);
    // Sakal: yanaklardan çeneye; dişlerin çevresi açık
    if (sakal !== "yok") {
      const boy = { uzun: 147.9, kivircik: 151.6, sivri: 148.2 }[sakal];
      let dis2;
      if (sakal === "kivircik") {
        const top = [];
        for (let i = 0; i <= 12; i++) { const f = (180 + 15 * i) * D; top.push(daire(1.75, 8.3 * Math.cos(f), 160.4 + 7.2 * Math.sin(f), 20)); }
        dis2 = csBir(iz(csBir(top, daire(7.6, 0, 160.6, 40)).subtract(iz(yuvarlakDik(30, 20, 0.1).translate([0, 170.4])))), zincir([[-9.2, 160.5, 1.2], [-9.5, 167, 0.9]]), zincir([[9.2, 160.5, 1.2], [9.5, 167, 0.9]]));
      } else if (sakal === "sivri") {
        dis2 = csBir(iz(kesit([[[-5.6, 157.4], [5.6, 157.4], [4.4, 153], [1.2, boy], [-1.2, boy], [-4.4, 153]]])));
        dis2 = buyut(buyut(dis2, -0.8), 0.8);
      } else {
        const s = kesit([[[-9.9, 166.8], [-8.6, 166.8], [-7.2, 160], [7.2, 160], [8.6, 166.8], [9.9, 166.8], [9.8, 159], [8.6, 154], [5.2, 150], [2, boy], [-2, boy], [-5.2, 150], [-8.6, 154], [-9.8, 159]]]);
        dis2 = buyut(buyut(s, -0.35), 0.35);
      }
      dis2 = iz(dis2.subtract(iz(yuvarlakDik(10.4 + 0.9, 3.5 + 0.9, 0.7).translate([0, 159.8]))));
      dis2 = iz(dis2.subtract(buyut(biyik, 0.45)));
      const lul = [];
      const n = sakal === "sivri" ? 2 : 4;
      for (let i = -n; i <= n; i++) {
        const x = i * (sakal === "sivri" ? 1.7 : 2);
        const yol = [];
        for (let j = 0; j <= 8; j++) { const u = j / 8, z = 158.4 - u * (158.4 - boy + 0.3); yol.push([x * (1 - 0.55 * u) + 0.42 * Math.sin(u * 9 + i), z, 0.24]); }
        if (sakal !== "kivircik") lul.push(zincir(yol, 8));
      }
      if (sakal === "kivircik") for (let i = 1; i < 12; i += 1) { const f = (180 + 15 * i) * D; lul.push(iz(daire(0.95, 7.6 * Math.cos(f), 160.4 + 6.4 * Math.sin(f), 18).subtract(daire(0.5, 7.6 * Math.cos(f), 160.4 + 6.4 * Math.sin(f), 14)))); }
      const kalin = cep + 2.4;
      tak("Sakal", [["sac", cik(onde(dis2, yer, kalin), onde(csBir(lul), yer + kalin - 0.55, 2))]], dis2, [0, -40, 102]);
    }
    bas = cik(bas, yuva(7, b0, b0 + 6.4, e), cepler);
    l.push(parca("Baş", "bas", [["ten", bas]], [0, 0, 122]));
    // Saç: arkadan saran bukleli kabuk, tepeden geçer
    const ic = 16.5 + Math.max(0.12, e * 0.7);
    const disR = (f, z) => 18.7 + 0.55 * Math.abs(Math.cos(11 * f)) + 0.25 * Math.sin(z * 0.9 + 3 * Math.cos(11 * f)) - (z < 161.5 ? (161.5 - z) * 0.9 : 0);
    let sac = cik(dokulu(disR, 159.6, b1 - 0.2, Q_BAS, 264, 34), olcekle(iz(G.M.cylinder(60, ic, ic, seg)), [1, Q_BAS, 1]).translate([0, 0, 140]));
    sac = kirp(sac, [0, 1, 0], -9.2);
    l.push(parca("Saç", "bas", [["sac", sac]], [0, 34, 122]));
    return l;
  });
}

// ---------------------------------------------------------------- ŞAPKA
function topuzKati(z, r, e) {
  const p = [[0, z], [r * 0.62, z]];
  for (let i = 0; i <= 14; i++) { const a = (-45 + (135 * i) / 14) * D; p.push([Math.max(0.01, r * Math.cos(a)), z + r * 0.55 + r * Math.SQRT1_2 + r * Math.sin(a) - r * 0.45]); }
  p.push([0, z + r * 0.55 + r * Math.SQRT1_2 + r - r * 0.45]);
  return donel(p, 1, 48);
}
function sapkaKur(A) {
  const { k, e, seg, ici, t, sapka } = A;
  return bellekte(`sapka|${k}|${e}|${sapka}`, () => {
    const l = [];
    const s0 = Z.sapka;
    const bant = (r) => {
      let b = donel([[0, s0], [r - 0.8, s0], [r, s0 + 0.8], [r, s0 + 1.5], [r - 0.5, s0 + 2], [r, s0 + 2.5], [r, s0 + 3.2], [r - 0.8, s0 + 4], [0, s0 + 4]], 0.95, seg);
      if (ici) b = cik(b, petek(iz(daire(r - 0.8, 0, 0, 96).scale([1, 0.95])), s0, 4, t, [[0, 0, 7 + 2 * e]]));
      return cik(b, yuva(7, s0, s0 + 6, e, 0, 0, false));
    };
    const arma = (yer, z) => {
      const n = 16;
      const isin = kesit([Array.from({ length: n * 2 }, (_, i) => { const f = (i / (n * 2)) * 2 * Math.PI, r = i % 2 ? 4.5 : 5.7; return [r * Math.sin(f), z + r * Math.cos(f)]; })]);
      const yil = kesit([Array.from({ length: 10 }, (_, i) => { const f = (i / 10) * 2 * Math.PI, r = i % 2 ? 1.35 : 3.3; return [r * Math.sin(f), z + r * Math.cos(f)]; })]);
      return { cs: isin, man: bir(onde(isin, yer, 1.7), onde(iz(daire(4, 0, z, 40).subtract(daire(3.5, 0, z, 40))), yer + 1.6, 0.6), onde(yil, yer + 1.6, 1)) };
    };
    if (sapka === "kalpak") {
      l.push(parca("Şapka bandı", "sapka", [["sus", bant(19.4)]], [0, 0, 134]));
      const z0 = s0 + 4, z1 = 238;
      const R = egri([[z0, 17.6], [198, 18.9], [212, 20], [223, 19.6], [230, 16.6], [235, 11], [238, 3.5]]);
      const kurk = (f, z) => R(z) * (1 + 0.022 * Math.sin(26 * f + 2.4 * Math.sin(z * 0.33)) + 0.012 * Math.sin(43 * f - z * 0.55) + 0.006 * Math.sin(z * 1.9 + 9 * f));
      let kal = dokulu(kurk, z0, z1, 0.95, 260, 72);
      const yer = 17.3 - cepD(0.9, k), a = arma(yer, 207);
      if (ici) kal = cik(kal, oyuk({ R: (z) => R(z) * 0.965, z0, z1, q: 0.95, t, boru: 7 + 2 * e, boruH: 10.5, seg: 96, duzlem: [[[0, 1, 0], -yer]] }));
      kal = cik(kal, yuva(7, z0, 196.2, e), onCep(a.cs, yer, e * 0.7));
      l.push(parca("Kalpak", "sapka", [["sapka", kal]], [0, 0, 148]));
      l.push(parca("Şapka arması", "yuz", [["sus", a.man]], [0, -30, 148], YUZUSTU));
    } else if (sapka === "tac") {
      const n = 8, ust = 207;
      const Rd = egri([[s0, 18.6], [s0 + 5, 18.6], [ust + 8, 21]]);
      let tac = cik(donelR(Rd, s0, ust + 5, 1, seg, 12), donelR((z) => Rd(z) - 2, s0 + 3, ust + 6, 1, seg, 12));
      const oy = [];
      for (let i = 0; i < n; i++) {
        const v = dondur(tasi(dik(kesit([[[-6.5, 17.6], [6.5, 17.6], [0.9, 0.4], [-0.9, 0.4]]]), 10, 30), 0, 0, 0), 90, 0, 0); // üçgen oyuk, −Y'ye
        oy.push(dondur(tasi(v, 0, 0, ust - 11.4), 0, 0, (360 / n) * i));
      }
      tac = cik(tac, oy);
      const ek = [];
      for (let i = 0; i < n; i++) {
        const f = ((360 / n) * (i + 0.5) - 90) * D, r = Rd(ust + 5) - 1.05;
        ek.push(tasi(donel([[0, -2.6], [0.6, -2.6], [2.1, -0.6], [2.1, 0.4], [1.3, 1.6], [0, 2.1]], 1, 24), r * Math.cos(f), r * Math.sin(f), ust + 5.6));
        // Bantta baklava taşlar
        ek.push(tasi(dondur(zarf(kutu(-0.9, 0.9, -0.05, 0.05, -0.9, 0.9), kutu(-1.9, 1.9, 1, 1.05, -0.02, 0.02), kutu(-0.02, 0.02, 1, 1.05, -1.9, 1.9)), 0, 0, 0), 0, 0, 0));
      }
      const tas = zarf(kutu(-0.7, 0.7, -19.5, -19.45, 188.9, 190.3), dondur(dik(kesit([[[-2, 0], [0, -2], [2, 0], [0, 2]]]), 17.6, 18.2), 90, 0, 0).translate([0, 0, 189.6]));
      const taslar = Array.from({ length: n }, (_, i) => dondur(tas, 0, 0, (360 / n) * (i + 0.5)));
      const halka = donel([[17, s0], [18.9, s0], [19.5, s0 + 0.6], [18.9, s0 + 1.2], [18.6, s0 + 1.4], [17, s0 + 1.4]], 1, seg);
      const halka2 = donel([[17, s0 + 5.4], [18.6, s0 + 5.4], [19.5, s0 + 6.3], [19.5, s0 + 6.8], [18.9, s0 + 7.4], [17, s0 + 7.4]], 1, seg);
      tac = bir(tac, ek.filter((_, i) => i % 2 === 0), taslar, halka, halka2);
      tac = cik(tac, yuva(7, s0, s0 + 6, e, 0, 0, false));
      l.push(parca("Taç", "sapka", [["sus", tac]], [0, 0, 136]));
      const z0 = s0 + 3.1, z1 = 214;
      const R = egri([[z0, 15.6], [198, 16], [206, 15.4], [211, 11.4], [z1, 3.4]]);
      const kad = (f, z) => R(z) * (1 - 0.05 * (1 - Math.abs(Math.cos(4 * f))) * Math.min(1, Math.max(0, (z - 194) / 8)));
      let kadife = bir(dokulu(kad, z0, z1, 1, 192, 30), pim(2.4, z1 - 1, z1 + 2.2));
      if (ici) kadife = cik(kadife, oyuk({ R: (z) => R(z) * 0.94, z0, z1, q: 1, t, boru: 7 + 2 * e, boruH: 10.5, seg: 96 }));
      kadife = cik(kadife, yuva(7, z0, 196.2, e));
      l.push(parca("Taç kadifesi", "sapka", [["sapka", kadife]], [0, 0, 158]));
      l.push(parca("Taç topuzu", "sapka", [["sus", cik(topuzKati(z1, 4.2, e), yuva(2.4, z1, z1 + 2.4, e))]], [0, 0, 170]));
    } else {
      l.push(parca("Miğfer bandı", "sapka", [["sus", bant(19.4)]], [0, 0, 134]));
      const z0 = s0 + 4, z1 = 217;
      const R = egri([[z0, 18.2], [199, 18.4], [206, 16.8], [212, 12.6], [215.6, 7], [z1, 2.6]]);
      let mig = donelR(R, z0, z1, 0.95, seg, 34);
      // Tüy sorguç: alından enseye yay; yan yatık basılır
      const cy = 1.5, cz = 197, n = 40, disN = [], icN = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n, f = (168 - 186 * u) * D; // önden (−Y) arkaya
        const yuk = 20.5 + 12.5 * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.1)) * (0.75 + 0.25 * u) + 0.7 * Math.abs(Math.sin(u * Math.PI * 13));
        disN.push([cy + yuk * Math.cos(f), cz + yuk * Math.sin(f)]);
        icN.push([cy + 15.2 * Math.cos(f), cz + 15.2 * Math.sin(f)]);
      }
      const yayCs = buyut(buyut(kesit([[...disN, ...icN.reverse()]]), -0.4), 0.4);
      // (y, z) kesiti x boyunca kalınlaştır
      const yana = (cs, kal) => dondur(dondur(tasi(iz(cs.extrude(kal)), 0, 0, -kal / 2), 90, 0, 0), 0, 0, 90);
      const altSinir = kutu(-20, 20, -60, 60, z0 + 1.2, 260);
      let sor = kes(yana(yayCs, 5.4), altSinir);
      const tuy = [];
      for (let i = 1; i < 26; i++) {
        const f = (168 - 186 * (i / 26)) * D, f2 = f - 0.13;
        tuy.push(zincir([[cy + 20.4 * Math.cos(f), cz + 20.4 * Math.sin(f), 0.24], [cy + 40 * Math.cos(f2), cz + 40 * Math.sin(f2), 0.3]], 8));
      }
      const izler = csBir(tuy);
      sor = cik(sor, tasi(yana(izler, 1), 2.7, 0, 0), tasi(yana(izler, 1), -2.7, 0, 0));
      const yarik = kes(yana(buyut(yayCs, e), 5.4 + 2 * e), kutu(-20, 20, -60, 60, z0 + 1.2 - e, 260));
      const yer = 16.5 - cepD(0.9, k), a = arma(yer, 197.4);
      // Miğfer armasının üstünde sorguç başlar
      sor = cik(sor, onCep(a.cs, 14, e));
      if (ici) {
        const c = oyuk({ R, z0, z1, q: 0.95, t, boru: 7 + 2 * e, boruH: 10.5, seg: 96, duzlem: [[[0, 1, 0], -yer]] });
        const blok = kes(yana(buyut(yayCs, e + t), 5.4 + 2 * e + 2 * t), kutu(-20, 20, -60, 60, z0 - 1, 260));
        mig = cik(mig, cik(c, blok));
      }
      mig = cik(mig, yuva(7, z0, 196.2, e), yarik, onCep(a.cs, yer, e * 0.7));
      l.push(parca("Miğfer", "sapka", [["sapka", mig]], [0, 0, 148]));
      l.push(parca("Tüy sorguç", "sapka", [["tuy", sor]], [0, 0, 166], [[0, 90, 0]]));
      l.push(parca("Şapka arması", "yuz", [["sus", a.man]], [0, -30, 148], YUZUSTU));
    }
    return l;
  });
}

// ---------------------------------------------------------------- ELİNDEKİ NESNE
function nesneKur(A) {
  const { k, e, nesne } = A;
  if (nesne === "yok") return [];
  return bellekte(`nesne|${k}|${e}|${nesne}`, () => {
    const l = [];
    const { x, y, z: bz } = BILEK;
    const yerine = (m) => tasi(m, x, y, 0);
    const sekiz = (a) => kesit([Array.from({ length: 8 }, (_, i) => { const f = (22.5 + 45 * i) * D, r = a / Math.cos(22.5 * D); return [r * Math.cos(f), r * Math.sin(f)]; })]);
    if (nesne === "asa") {
      const z0 = Z.kaideAlt[1] + 0.1, z1 = 164, a = 2.05;
      const boyMm = (z1 - z0) * k;
      const n = Math.ceil(boyMm / (EN_COK - 8));
      const h = (z1 - z0) / n;
      const pimBoy = 5.5;
      for (let i = 0; i < n; i++) {
        let c = dik(sekiz(a), z0 + h * i, z0 + h * (i + 1));
        if (i > 0) c = cik(c, tasi(yatayDik(2 + 2 * e, z0 + h * i - 0.1, z0 + h * i + pimBoy + 0.3), 0, 0, 0));
        c = cik(c, tasi(yatayDik(2 + 2 * e, z0 + h * (i + 1) - pimBoy - 0.3, z0 + h * (i + 1) + 0.1), 0, 0, 0));
        l.push(parca(n > 1 ? `Asa, ${i + 1}. parça` : "Asa", "nesne", [["sus", yerine(c)]], [34, -12, 20 + 26 * i], [[0, 90, 0]]));
        l.push(parca("Asa pimi", "pim", [["sus", yerine(yatayDik(2, z0 + h * (i + 1) - pimBoy, z0 + h * (i + 1) + (i === n - 1 ? 4.6 : pimBoy)))]], [56, -12, 20 + 26 * i], [[0, 90, 0], [45, 0, 0]]));
      }
      const top = cik(bir(donel([[0, z1], [3.2, z1], [3.8, z1 + 0.6], [3.8, z1 + 1.6], [2.6, z1 + 2.8], [0, z1 + 2.8]], 1, 48), topuzKati(z1 + 2.6, 5, e)), yuvaDik(2 + 2 * e, z1, z1 + 4.9));
      l.push(parca("Asa başı", "nesne", [["sus", yerine(top)]], [34, -12, 20 + 26 * n]));
    } else if (nesne === "kilic") {
      const kab = 3.1, z0 = 112.4, zk = 129.2, z1 = 170.6;
      // Kabza ve namlu tek parça, yatık basılır; siper alttan geçer, topuz dipte
      const kabza = kutu(-kab / 2, kab / 2, -1.1, 1.1, z0, zk + 1);
      const namlu = zarf(kesitten([[-2.7, 0], [-1.7, -1.1], [1.7, -1.1], [2.7, 0], [1.7, 1.1], [-1.7, 1.1]], zk, z1 - 6), kutu(-0.35, 0.35, -0.5, 0.5, z1 - 0.1, z1));
      l.push(parca("Kılıç", "nesne", [["celik", yerine(bir(kabza, namlu))]], [34, -14, 118], [[90, 0, 0]]));
      const sip = zincir([[-7, 0, 1.7], [-4, 0, 1.3], [0, 0, 2.6], [4, 0, 1.3], [7, 0, 1.7]]);
      const siper = cik(zarf0(sip, zk - 2.2, zk - 0.1), kutu(-kab / 2 - e, kab / 2 + e, -1.1 - e, 1.1 + e, zk - 4, zk + 1));
      l.push(parca("Kılıç siperi", "nesne", [["sus", yerine(siper)]], [34, -14, 104]));
      const topuz = cik(topuzKati(z0 - 3.2, 3, e), kutu(-kab / 2 - e, kab / 2 + e, -1.1 - e, 1.1 + e, z0 - 0.1, z0 + 9));
      l.push(parca("Kılıç topuzu", "nesne", [["sus", yerine(topuz)]], [34, -14, 90]));
    } else {
      // Fener: tabanda dört direk, içinde sarı cam, konik çatı; çatının sapı yumruktan geçer
      const z0 = 84, zc = 87.2, zt = 100;
      const direk = [45, 135, 225, 315].map((d) => tasi(iz(G.M.cylinder(zt - zc + 0.5, 1.15, 1.15, 16)), 6.5 * Math.cos(d * D), 6.5 * Math.sin(d * D), zc - 0.5));
      const taban = bir(donel([[0, z0], [7.4, z0], [8.4, z0 + 1], [8.4, z0 + 2], [7.8, zc], [0, zc]], 1, 64), direk);
      l.push(parca("Fener tabanı", "nesne", [["sus", yerine(taban)]], [34, -14, 60]));
      l.push(parca("Fener camı", "nesne", [["isik", yerine(donel([[0, zc + 0.05], [3.6, zc + 0.05], [4.7, zc + 1.6], [4.7, zt - 1.6], [4.2, zt - 0.05], [0, zt - 0.05]], 1, 48))]], [34, -14, 82]));
      const cati = bir(donel([[0, zt], [8.9, zt], [8.9, zt + 0.9], [6.2, zt + 3.4], [6.2, zt + 4.2], [2.5, zt + 8], [2.05, zt + 8.6], [2.05, 128], [1.5, 128.6], [0, 128.6]], 1, 48));
      l.push(parca("Fener çatısı", "nesne", [["sus", yerine(cati)]], [34, -14, 104]));
      l.push(parca("Fener tokası", "nesne", [["sus", yerine(cik(donel([[0, 126.8], [3.6, 126.8], [4, 127.2], [4, 128.6], [3, 129.6], [0, 129.6]], 1, 40), tasi(iz(G.M.cylinder(2.1, 2.05 + e, 2.05 + e, 40)), 0, 0, 126.75)))]], [34, -14, 124]));
    }
    return l;
  });
}
/** Baklava kesitli düşey pim/yuva (asa parçaları yatık basılınca köşesi yukarı gelir) */
function yatayDik(s, z0, z1) {
  const a = s / Math.SQRT2;
  return dik(kesit([[[a, 0], [0, a], [-a, 0], [0, -a]]]), z0, z1);
}
function yuvaDik(s, z0, z1) {
  const a = s / Math.SQRT2;
  return bir(yatayDik(s, z0 - EPS, z1), zarf(yatayDik(s, z1 - EPS, z1), kutu(-0.03, 0.03, -0.03, 0.03, z1 + a - 0.03, z1 + a)));
}
const kesitten = (pts, z0, z1) => dik(kesit([pts]), z0, z1);
/** Kenarları hafif pahlı düşey ekstrüzyon */
const zarf0 = (cs, z0, z1) => bir(dik(buyut(cs, -0.4), z0, z1), dik(cs, z0 + 0.4, z1 - 0.4));

// ---------------------------------------------------------------- MODEL
export function ayarlariDuzenle(o) {
  const sec = (v, l) => (l.includes(v) ? v : l[0]);
  const boy = BOYLAR[o.boy] ? o.boy : "masa";
  const B = BOYLAR[boy];
  const pay = Math.min(0.5, Math.max(0.1, Number(o.pay) || 0.3));
  return {
    boy, k: B.k, ici: B.ici, t: (Number(o.duvar) || B.duvar || 2) / B.k, e: pay / B.k, pay,
    seg: B.k > 3 ? 160 : B.k > 2 ? 128 : 96,
    sapka: sec(o.sapka, SAPKALAR), sakal: sec(o.sakal, SAKALLAR), nesne: sec(o.nesne, NESNELER), kaide: sec(o.kaide, KAIDELER),
    yanak: o.yanak !== false,
    plaka: o.plaka || null, plakaVar: !!o.plaka,
  };
}
/** Bütün parçalar, montaj duruşunda, birim ölçekte (×k uygulanmamış) */
export function modelKur(o) {
  const A = ayarlariDuzenle(o);
  // Bellek dolunca hepsi atılır; yalnız burada (yarım modelin parçası silinmesin)
  if (cache.size > 80) {
    for (const v of cache.values()) for (const x of v) for (const s of x.kabuklar) s.man.delete();
    cache.clear();
  }
  const parcalar = [
    ...kaideKur(A), ...plakaKur(A), ...bacakKur(A), ...govdeKur(A), ...kolKur(A), ...basKur(A), ...sapkaKur(A), ...nesneKur(A),
  ];
  let ust = 0;
  for (const p of parcalar) for (const s of p.kabuklar) ust = Math.max(ust, s.man.boundingBox().max[2]);
  return { A, parcalar, yukseklikMm: ust * A.k };
}

/** Parçayı baskı duruşuna çevirir: [{ bolge, man }] (gerçek ölçü, z = 0 tablada, x-y ortalı) */
export function baskiDurusu(p, k) {
  const ms = p.kabuklar.map((s) => {
    let m = iz(s.man.scale([k, k, k]));
    for (const d of p.don) m = iz(m.rotate(d));
    return m;
  });
  const bb = ms.map((m) => m.boundingBox());
  const mn = [0, 1, 2].map((i) => Math.min(...bb.map((b) => b.min[i]))), mx = [0, 1, 2].map((i) => Math.max(...bb.map((b) => b.max[i])));
  const cik_ = ms.map((m, i) => ({ bolge: p.kabuklar[i].bolge, man: iz(m.translate([-(mn[0] + mx[0]) / 2, -(mn[1] + mx[1]) / 2, -mn[2]])) }));
  temizle(new Set(cik_.map((x) => x.man)));
  return { kabuklar: cik_, olcu: [0, 1, 2].map((i) => mx[i] - mn[i]) };
}

/**
 * Filament ve süre: 2 çevre + üst/alt kabuk ≈ 0,9 mm et, içi %10 dolgu.
 * Kütle, parça kabuğu + dolgudan; süre boya göre ölçülmüş akışla + renk başına hazırlık.
 */
export const DOLGU = 0.1, ET = 0.9, YOGUNLUK = 1.24;
export function olcumHesap(parcalar, k) {
  let g = 0;
  for (const p of parcalar) for (const s of p.kabuklar) {
    const V = s.man.volume() * k ** 3, S = s.man.surfaceArea() * k * k;
    const kab = Math.min(V, S * ET);
    const gr = ((kab + (V - kab) * DOLGU) / 1000) * YOGUNLUK;
    s.gram = gr;
    g += gr;
  }
  const renk = new Set(parcalar.flatMap((p) => p.kabuklar.map((s) => s.bolge))).size;
  const cok = parcalar.filter((p) => p.kabuklar.length > 1).length;
  // Anycubic Slicer Next, Kobra S1, 0,2 mm (renk başına ayrı tabla): Masa klasik 120 g / 5,3 sa,
  // Büyük lacivert 877 g / 26,5 sa, Dev pembe 3085 g / 79,2 sa
  const kutleG = g + cok * 0.3;
  const sureSaat = 0.11 * Math.min(13, renk) + kutleG / (k > 3 ? 40 : k > 2 ? 35 : 32);
  return { kutleG, sureSaat };
}
