/* ==========================================================================
   KAĞIT KABARTMA MÜHRÜ — GEOMETRİ (saf, DOM'suz)

   Kullanıcının GOFRE uygulamasındaki kalıp kurucusunun (embosserBuilder +
   contourUtils) düz JS'e çevrilmiş hâli. Yalnız manifold-3d kullanır
   (../../_adjy/geo.js); Node'da da çalışır. Yazı ve logo konturları
   dışarıdan gelir (main.js tarayıcıda tuvale çizip kontura çevirir).

   Mühür iki plaka, tek parça basılır (print-in-place):

     alt : erkek kalıp. Plaka Z ∈ [0, T], Y < 0. Tasarım plakanın üstünden
           "kabartma" kadar kalkar, düz (kâğıtta okunduğu yönde).
     üst : dişi kalıp. Plaka Y > 0. Tasarım boşluğu "bosluk" (kâğıt payı)
           kadar büyütülüp Y'de aynalanır; üst plaka menteşe ekseni
           (X ekseni, y = 0, z = T) çevresinde 180° dönünce erkek kalıbın
           tam üstüne oturur. Kapak yazısı üst plakanın tabla yüzüne gömülü,
           kapanınca düz okunur.
     menteşe: 5 boğum (alt 0-2-4, üst 1-3), boğumlar arası "c" boşluk;
           45° konik pimler alt boğumlarda, konik yuvalar üst boğumlarda,
           yüzeye dik "c" boşlukla. Tablaya 45° ayak oturur, destek yok.

   Kâğıt giriş kenarı tasarımı plakada döndürür (alt 0°, üst 180°, sağ 90°,
   sol −90°); tasarım alanı ±90°'de plakanın enine-boyuna çevrilmiş hâli.
   Bütün uzunluklar mm, Z yukarı.
   ========================================================================== */
import { G } from "../../_adjy/geo.js";

export const SINIR = {
  en: [30, 110], boy: [30, 110], T: [2.4, 4], c: [0.15, 0.65],
  kabartma: [0.5, 2.0], bosluk: [0.15, 0.8], kose: [0, 15], kapakBoy: [3, 12],
};
/** Kâğıt kalınlığına göre kâğıt payı ve kabartma yüksekliği (müşteri yalnız kâğıdı seçer) */
export const KAGITLAR = {
  ince: { ad: "İnce kâğıt", not: "80–160 g", bosluk: 0.25, kabartma: 1.0 },
  davetiye: { ad: "Davetiye kartonu", not: "200–300 g", bosluk: 0.35, kabartma: 1.2 },
  kalin: { ad: "Kalın karton", not: "300–400 g", bosluk: 0.5, kabartma: 1.4 },
};
export const KENAR_ACI = { alt: 0, ust: 180, sag: 90, sol: -90 };
export const CERCEVELER = ["yok", "tek", "cift", "daire", "cift-daire"];
const GUVENLI_PAY = 3.6; // tasarım plakanın kenarından en az 1,8 mm içeride
const CERCEVE_PAY = 4.2;

const kis = (v, a, b) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));
const sayi = (v, yedek) => (v !== "" && v !== null && v !== undefined && Number.isFinite(+v) ? +v : yedek);

/** Ayarları sınırlar içine alır; kâğıt payı ve kabartma boşsa kâğıt seçiminden */
export function ayarlariDuzenle(A = {}) {
  const kagit = KAGITLAR[A.kagit] ? A.kagit : "davetiye";
  const K = KAGITLAR[kagit];
  const P = {
    W: kis(sayi(A.W, 46), ...SINIR.en),
    L: kis(sayi(A.L, 62), ...SINIR.boy),
    T: kis(sayi(A.T, 3), ...SINIR.T),
    c: kis(sayi(A.c, 0.3), ...SINIR.c),
    kagit,
    bosluk: kis(sayi(A.bosluk, K.bosluk), ...SINIR.bosluk),
    kabartma: kis(sayi(A.kabartma, K.kabartma), ...SINIR.kabartma),
    kose: kis(sayi(A.kose, 6), ...SINIR.kose),
    cerceve: CERCEVELER.includes(A.cerceve) ? A.cerceve : "cift",
    kenar: KENAR_ACI[A.kenar] !== undefined ? A.kenar : "alt",
    cember: !!A.cember,
  };
  // Dişi boşluk kabartmadan en az 0,15 mm derin, altında en az 0,8 mm plaka kalsın
  P.kabartma = Math.min(P.kabartma, P.T - 0.95);
  return P;
}

/** Tasarım alanı (kâğıtta okunduğu yönde): ±90°'de plakanın eni ile boyu yer değiştirir */
export function tasarimAlani(P) {
  const yan = Math.abs(KENAR_ACI[P.kenar]) === 90;
  const w = yan ? P.L : P.W, h = yan ? P.W : P.L;
  return { w, h, guvenli: { w: w - GUVENLI_PAY, h: h - GUVENLI_PAY } };
}

/** Menteşe ve plaka yerleşimi (GOFRE ile aynı bağıntılar) */
export function yerlesim(P) {
  const yStart = 1.1 * P.T + P.c;
  const yCenter = yStart + P.L * 0.5;
  const wHinge = Math.max(18, Math.min(P.W - 4, P.W * 0.76));
  const rOuter = Math.max(0, Math.min(P.kose, P.W * 0.5 - 0.5, P.L * 0.5 - 0.5));
  const rHinge = Math.min(rOuter, Math.max(0, (P.W - wHinge) * 0.5 - 0.4));
  const cavityDepth = Math.min(P.kabartma + 0.15, P.T - 0.8);
  const maxCoverDepth = Math.max(0, P.T - cavityDepth - 0.6);
  return {
    yStart, yCenter, hingeAxisZ: P.T, wHinge, rOuter, rHinge, cavityDepth,
    coverDepth: maxCoverDepth >= 0.25 ? Math.min(0.45, maxCoverDepth) : 0,
    acikBoy: 2 * yCenter + P.L, // menteşe açık: Y'deki toplam uzunluk
  };
}

/**
 * Daire çerçevede halkalar; "çember" açıksa yazı bandı iki halkanın arasında.
 * Ölçüler tasarım alanında, merkez 0.
 */
export function cemberBilgisi(P) {
  const { w, h } = tasarimAlani(P);
  const R0 = Math.max(10, Math.min(w, h) - CERCEVE_PAY * 2) / 2;
  const daire = P.cerceve === "daire" || P.cerceve === "cift-daire";
  const bant = kis(R0 * 0.2, 2.6, 7);
  const Rdis = R0 - 1.1 - 0.7;
  return {
    daire, R0, cember: daire && P.cember, bant, Rdis,
    // çember yazısının içindeki halka (çift daire) ve iç alan
    icHalka: [Rdis - bant - 1.4, Rdis - bant - 0.6],
    icR: daire && P.cember ? Rdis - bant - (P.cerceve === "cift-daire" ? 1.4 : 0.6) : R0 - (P.cerceve === "cift-daire" ? 2.8 : 1.1),
  };
}

// ---------------------------------------------------------------- 2B YARDIMCILAR
function izleyici() {
  const liste = [];
  const k = (o) => {
    if (o && typeof o.delete === "function") liste.push(o);
    return o;
  };
  k.temizle = (tut) => {
    for (const o of liste) if (!tut.has(o)) try { o.delete(); } catch { /* zaten silinmiş */ }
    liste.length = 0;
  };
  return k;
}

function tekillestir(halka, enAz = 1e-4) {
  const out = [];
  for (const p of halka) {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
    const q = out[out.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) >= enAz) out.push([p[0], p[1]]);
  }
  if (out.length >= 2) {
    const a = out[0], b = out[out.length - 1];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < enAz) out.pop();
  }
  return out;
}

/** Köşeleri yuvarlak dikdörtgen; alt (−Y) ve üst (+Y) köşe yarıçapı ayrı */
export function yuvarlakDortgen(k, w, h, rAlt, rUst, seg = 16) {
  const hw = w / 2, hh = h / 2;
  const rb = Math.max(0, Math.min(rAlt, hw - 0.1, hh - 0.1));
  const rt = Math.max(0, Math.min(rUst, hw - 0.1, hh - 0.1));
  const halka = [];
  const yay = (cx, cy, r, a0, a1) => {
    if (r <= 0.02) { halka.push([cx, cy]); return; }
    for (let i = 0; i <= seg; i++) {
      const a = a0 + ((a1 - a0) * i) / seg;
      halka.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };
  yay(hw - rb, -hh + rb, rb, -Math.PI / 2, 0);
  yay(hw - rt, hh - rt, rt, 0, Math.PI / 2);
  yay(-hw + rt, hh - rt, rt, Math.PI / 2, Math.PI);
  yay(-hw + rb, -hh + rb, rb, Math.PI, Math.PI * 1.5);
  return k(new G.CS([tekillestir(halka)], "Positive"));
}

const halkaKesit = (k, r0, r1, seg = 96) => k(k(G.CS.circle(r1, seg)).subtract(k(G.CS.circle(Math.max(0.3, r0), seg))));

/** Çerçeve (tasarım alanında) */
export function cerceveKesit(k, P) {
  const { w, h } = tasarimAlani(P);
  if (P.cerceve === "yok") return null;
  const iw = Math.max(10, w - CERCEVE_PAY * 2), ih = Math.max(10, h - CERCEVE_PAY * 2);
  if (P.cerceve === "tek" || P.cerceve === "cift") {
    const r = Math.max(1, Math.min(P.kose - 2, iw * 0.25, ih * 0.25));
    const c1 = k(yuvarlakDortgen(k, iw, ih, r, r, 14).subtract(yuvarlakDortgen(k, iw - 2, ih - 2, Math.max(0.5, r - 1), Math.max(0.5, r - 1), 14)));
    if (P.cerceve === "tek") return c1;
    const c2 = k(yuvarlakDortgen(k, iw - 3.6, ih - 3.6, Math.max(0.5, r - 1.8), Math.max(0.5, r - 1.8), 14)
      .subtract(yuvarlakDortgen(k, iw - 5, ih - 5, Math.max(0.5, r - 2.5), Math.max(0.5, r - 2.5), 14)));
    return k(c1.add(c2));
  }
  const C = cemberBilgisi(P);
  const dis = halkaKesit(k, C.R0 - 1.1, C.R0);
  if (P.cerceve === "daire") return dis;
  // Çift daire: çember yazısı varsa iç halka yazının içinde, yoksa GOFRE'deki gibi dış halkanın hemen içinde
  const ic = C.cember ? halkaKesit(k, C.icHalka[0], C.icHalka[1]) : halkaKesit(k, Math.max(1.5, C.R0 - 2.8), Math.max(3, C.R0 - 2.1));
  return k(dis.add(ic));
}

/** Kontur listesi (iç içe döngüler) → kesit; yön fark etmez (EvenOdd) */
function konturdanKesit(k, donguler) {
  const temiz = (donguler || []).map((d) => tekillestir(d, 1e-3)).filter((d) => d.length >= 3);
  if (!temiz.length) return null;
  const cs = k(new G.CS(temiz, "EvenOdd"));
  return cs.isEmpty() ? null : cs;
}

// ---------------------------------------------------------------- 3B YARDIMCILAR
/** 2B profil (u = y, v = z) → X boyunca [x0, x1] katı */
function xBoyunca(k, cs, x0, x1) {
  return k(k(k(k(cs.extrude(x1 - x0)).rotate([90, 0, 0])).rotate([0, 0, 90])).translate([x0, 0, 0]));
}
/** X ekseninde koni: tabanı xTaban'da, yön ±1 */
function koniX(k, xTaban, boy, rTaban, rUc, yon, seg = 40) {
  return k(k(k(G.M.cylinder(boy, rTaban, rUc, seg, false)).rotate([0, yon === 1 ? 90 : -90, 0])).translate([xTaban, 0, 0]));
}

/**
 * Model.
 * @param {object} A  ayarlariDuzenle(...) + { ogeler: [{ donguler }], kapak: { donguler } | null }
 *   ogeler: tasarım alanında (kâğıtta okunduğu yönde) yazı, simge, çember yazısı konturları
 *   kapak : kapak yazısı, merkez 0, düz okunur yönde
 * @returns {{ alt, ust, bilgi, tasarim, carpisma }}  alt/ust: Manifold (çağıran siler)
 */
export function modelKur(A, { carpismaOlc = true } = {}) {
  const P = ayarlariDuzenle(A);
  const Y = yerlesim(P);
  const { T, c, W, L } = P;
  const k = izleyici();
  const CS = G.CS, M = G.M;

  // 1. Plakalar, Z ∈ [0, T]; menteşe tarafındaki köşeler küçük
  const altParca = [k(k(yuvarlakDortgen(k, W, L, Y.rOuter, Y.rHinge, 16).extrude(T)).translate([0, -Y.yCenter, 0]))];
  const ustParca = [k(k(yuvarlakDortgen(k, W, L, Y.rHinge, Y.rOuter, 16).extrude(T)).translate([0, Y.yCenter, 0]))];
  const ustKesici = [];

  // 2. Beş boğumlu menteşe: yuvarlak gövde + plakaya köprü + tablaya 45° ayak
  const govde = k(k(CS.circle(T, 56)).translate([0, T]));
  const kopru = k(new CS([[[-(Y.yStart + 1.5), 0], [0, 0], [0, T], [-(Y.yStart + 1.5), T]]], "Positive"));
  const ayak = k(new CS([[[0, 0], [0.41421356 * T, 0], [0.70710678 * T, 0.29289322 * T], [0, T]]], "Positive"));
  const altProfil = k(CS.union([govde, kopru, ayak]));
  const ustProfil = k(altProfil.mirror([1, 0]));

  const bogum = (Y.wHinge - 4 * c) / 5;
  const x0 = -Y.wHinge / 2;
  const seg = Array.from({ length: 5 }, (_, i) => {
    const a = x0 + i * (bogum + c);
    return [a, a + bogum];
  });
  for (let i = 0; i < 5; i++) {
    if (i % 2 === 0) altParca.push(xBoyunca(k, altProfil, seg[i][0], seg[i][1]));
    else ustParca.push(xBoyunca(k, ustProfil, seg[i][0], seg[i][1]));
  }

  // Konik pimler (alt boğumlar) ve yuvaları (üst boğumlar), 45°
  const rBase = Math.min(0.6 * T, bogum * 0.34);
  const rTip = 0.45;
  const lCone = Math.max(0.3, rBase - rTip);
  const gom = 0.2;
  const agiz = Math.min(0.08, c * 0.4);
  const pimler = [
    { x: seg[0][1], yon: 1, yuva: seg[1][0] },
    { x: seg[2][0], yon: -1, yuva: seg[1][1] },
    { x: seg[2][1], yon: 1, yuva: seg[3][0] },
    { x: seg[4][0], yon: -1, yuva: seg[3][1] },
  ];
  for (const p of pimler) {
    altParca.push(k(koniX(k, p.x - p.yon * gom, lCone + gom, rBase + gom, rTip, p.yon).translate([0, 0, T])));
    const r0 = rBase - (c - agiz) + c * Math.SQRT2;
    const r1 = Math.max(0.25, rTip + c * (Math.SQRT2 - 1));
    ustKesici.push(k(koniX(k, p.yuva - p.yon * agiz, lCone + agiz, r0, r1, p.yon).translate([0, 0, T])));
  }

  // 3. Tasarım: öğeler + çerçeve, kâğıt kenarına göre döndürülür, güvenli alana kırpılır
  const parcalar = (A.ogeler || []).map((o) => konturdanKesit(k, o.donguler)).filter(Boolean);
  const cer = cerceveKesit(k, P);
  if (cer) parcalar.push(cer);
  let tasarim = parcalar.length ? k(CS.union(parcalar)) : null;
  const aci = KENAR_ACI[P.kenar];
  if (tasarim && aci) tasarim = k(tasarim.rotate(aci));
  const guvenli = k(CS.square([W - GUVENLI_PAY, L - GUVENLI_PAY], true));
  let kirpildi = false;
  let alan = 0;
  if (tasarim) {
    const once = tasarim.area();
    tasarim = k(tasarim.intersect(guvenli));
    alan = tasarim.area();
    kirpildi = once > 0.05 && alan < once * 0.985;
    if (tasarim.isEmpty()) tasarim = null;
  }

  if (tasarim) {
    // Erkek kalıp: alt plakanın üstünden kabartma kadar (0,2 mm plakaya gömülü)
    altParca.push(k(k(k(tasarim.translate([0, -Y.yCenter])).extrude(P.kabartma + 0.2)).translate([0, 0, T - 0.2])));
    // Dişi boşluk: kâğıt payı kadar büyük, Y'de aynalı
    const buyuk = k(k(tasarim.offset(P.bosluk, "Round", 2, 28)).simplify(0.005));
    ustKesici.push(k(k(k(k(buyuk.mirror([0, 1])).translate([0, Y.yCenter])).extrude(Y.cavityDepth + 0.5)).translate([0, 0, T - Y.cavityDepth])));
  }

  // 4. Kapak yazısı: üst plakanın tabla yüzüne gömülü, Y'de aynalı (kapanınca düz okunur)
  let kapakVar = false;
  if (A.kapak && Y.coverDepth > 0) {
    let kc = konturdanKesit(k, A.kapak.donguler);
    if (kc) kc = k(kc.intersect(guvenli));
    if (kc && !kc.isEmpty()) {
      kapakVar = true;
      ustKesici.push(k(k(k(k(kc.mirror([0, 1])).translate([0, Y.yCenter])).extrude(Y.coverDepth + 0.2)).translate([0, 0, -0.2])));
    }
  }

  // 5. Birleştir
  const alt = M.union(altParca);
  const ustB = k(M.union(ustParca));
  const ust = ustKesici.length ? ustB.subtract(k(M.union(ustKesici))) : M.union([ustB]);

  // 6. Çakışma: açık (baskı) hâlde ve 180° kapalı hâlde iki plakanın ortak hacmi
  let carpisma = null;
  if (carpismaOlc) {
    const acik = k(alt.intersect(ust)).volume();
    const kapaliUst = k(k(ust.rotate([180, 0, 0])).translate([0, 0, 2 * T]));
    const kapali = k(alt.intersect(kapaliUst)).volume();
    carpisma = { acik: Math.max(0, acik), kapali: Math.max(0, kapali) };
  }

  const tasarimPoligon = tasarim ? tasarim.toPolygons().map((h) => h.map((q) => [q[0], q[1]])) : [];
  k.temizle(new Set());
  return {
    alt, ust, carpisma,
    tasarim: tasarimPoligon, // plaka merkezli (alt plakanın), döndürülmüş, kırpılmış
    bilgi: {
      ...P, ...Y, bogum, rBase, lCone, kirpildi, kapakVar, tasarimAlanMm2: alan,
      alan: tasarimAlani(P),
    },
  };
}

/**
 * Ölçüm: hacim (cm³) → gram ve süre. İnce (3 mm) levha: üst 4 + alt 3 kat
 * dolu, 3 çevre, arası %40 dolgu (ADJY_ARAC.baski) → hacmin ≈ 0,75'i basılır.
 * Anycubic Slicer Next ile ayarlandı (Kobra S1, 0,2 mm Standard, Anycubic
 * PLA, üretim projesi; 2026-12-18): Ex Libris 46 × 62 16,0 g / 34 dk,
 * zanaat 60 × 40 14,2 g / 30 dk, düğün 50 × 50 14,5 g / 34 dk.
 * Süre ≈ 0,2 sa (ısınma, tabla) + 45 g/sa.
 * İki renk: iki plaka aynı katlarda yan yana basılır (menteşe tek parça),
 * 2T yüksekliğe kadar her katta bir filament değişimi. Ölçülen: Ex Libris
 * lacivert + krem 32,5 g / 2 sa 11 dk, 30 değişim → değişim başına
 * ≈ 0,55 g ve ≈ 3,2 dk.
 */
export const RENK_DEGISIM = { dk: 3.2, g: 0.55 };
export function olcumHesap(alt, ust, { yogunluk = 1.24, doluluk = 0.75, ikiRenk = false, T = 3 } = {}) {
  const hacimCm3 = (alt.volume() + ust.volume()) / 1000;
  const degisim = ikiRenk ? Math.round((2 * T) / 0.2) : 0;
  const baski = hacimCm3 * yogunluk * doluluk;
  const kutleG = baski + degisim * RENK_DEGISIM.g;
  const sureSaat = 0.2 + baski / 45 + (degisim * RENK_DEGISIM.dk) / 60;
  return { hacimCm3, kutleG, sureSaat, degisim };
}
