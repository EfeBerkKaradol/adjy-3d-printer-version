/* ==========================================================================
   IŞIKLI YILBAŞI FENERİ — İskandinav fener

   Altı parça, tek renk, tek tabla (250 × 250), desteksiz:
     gövde  → kare taban (altında Ø39 × 16 mm çay mumu LED yuvası, 45°'lik
              boğazla içeri açılır) + 4 köşe dikmesi. Dikmelerde panoların
              kaydığı oluklar, tabanda 1 mm'lik oturma kanalı, dikme
              tepelerinde çatıyı tutan pimler. Dik basılır.
     çatı   → 48°'lik piramit çatı, baca ve ip halkası; içi aşağı açık
              piramit oyuk (≥ 47°). Halkanın deliği sivri tepeli (damla),
              dış hattı sivri tabanlı: hiçbir yer 45°'den yatık değil.
     4 pano → dış yüzünde kabarık pencere çerçevesi, pencerede motif
              kesikleri (ışık geçer). Ön panoda isim plakası (kabarık
              yazı). Yatık basılır: kesikler dik duvar, destek yok.
              "Buzlu iç perde": kesiklerin dibinde ince katman kalır.
   Bütün katılar manifold-3d ile kurulur (../../_adjy/geo.js): her parça
   kapalı, tek kabuk. Motif ve yazı tuvale çizilir, kontur olur.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, maske, stl, indir, csv,
  formBagla, alanlariYaz, tabloYaz, sureYaz, rastgele, yaziSigdir, PLA,
} from "../../_adjy/arac-ortak.js";
import { alfaOku, alanKonturu } from "../../_adjy/foto-ortak.js";
import { geoHazir, G } from "../../_adjy/geo.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  beyaz: 0xf3f1ea, krem: 0xefe3c8, kirmizi: 0xb3202a, yesil: 0x1f6b3a, lacivert: 0x1d2a52,
  siyah: 0x25262a, altin: 0xe6cf9a, mavi: 0x2a6fd6, pembe: 0xf2c9d6, kahve: 0x6b4733, buzlu: 0xf6f3ec,
  gri: 0x9b9d9e, mor: 0x6d4aa8,
};
const YAZI_TIPI = {
  yuvarlak: { aile: '"Baloo 2"', agirlik: 800, ad: "Yuvarlak" },
  elyazisi: { aile: '"Pacifico"', agirlik: 400, ad: "El yazısı" },
  modern: { aile: '"Geist"', agirlik: 800, ad: "Modern" },
};
const DESENLER = ["kar", "yildiz", "geyik", "orman", "gece"];
const DESEN_AD = { kar: "Kar tanesi", yildiz: "Yıldız", geyik: "Geyik", orman: "Çam ormanı", gece: "Yıldızlı gece" };
// Eski kayıtlar: biçim alanı silindir/fıçı/konik idi
const PENCERE_ESKI = { silindir: "kare", fici: "kemer", konik: "sivri" };

// ---------------------------------------------------------------- SABİTLER (mm)
const TABAN = 20; // taban yüksekliği
const YUVA = { r: 19.5, h: 16, bogaz: 16.5, egim: 3.2 }; // Ø39 × 16 çay mumu; boğaz eğimi 46,8°
const KANAL = 1; // panoların tabanda oturduğu kanal derinliği
const OLUK = 2.5; // dikme oluk derinliği
const MARJ = 2.5; // dikme dış yüzü taban kenarından içeride
const PIM = { r: 1.5, h: 3, bos: 0.25 };
const CERCEVE = { en: 3.2, yuk: 1.2 }; // pano dış yüzündeki kabarık çerçeve
const YAZI_YUK = 1.0; // kabarık yazı
const KESIK_PAY = 1.6; // kesikler çerçeveden bu kadar içeride
const CATI = { sacak: 2, egim: 1.12, ic: 1.08, alin: 3, baca: 5 }; // 48,2° dış, 47,2° iç
const HALKA = { R: 6.5, r: 3.2, kal: 3.6, aci: 40 }; // ip halkası; teğetler dikeyle 40°
// Gövde biçimi. Nordik: kaide ve saçak dikmelerden 5 mm taşar, kaidenin
// üst pahı geniş, saçak kalın; plaka alçak, pencere büyük (sahne görseli)
const GOVDE = {
  klasik: { marj: MARJ, sacak: CATI.sacak, alin: CATI.alin, pah: 1.2, plaka: 0.24 },
  nordik: { marj: 5, sacak: 0, alin: 4, pah: 2, plaka: 0.18 },
};
const TABLA = 250, ARA = 6;
const PX = 8; // motif tuvali px/mm
const PX_YAZI = 10;

// ---------------------------------------------------------------- PARAMETRE
function oku() {
  const desen = DESENLER.includes(el("yf-desen").value) ? el("yf-desen").value : "kar";
  const b = el("yf-bicim").value;
  const W = clamp(sayi("yf-cap", 84), 70, 96);
  const govde = GOVDE[el("yf-govde")?.value] ? el("yf-govde").value : "klasik";
  const bo = clamp(sayi("yf-adim", 0.5), 0.3, 1);
  const ol = olculer(W, clamp(sayi("yf-yuk", 132), 100, 160), govde, bo);
  // Plaka yazısının yeri ve boyu (2B düzenleyici yazar): mm ve %
  const yer = (id, yedek, a, b2) => clamp(sayi(id, yedek), a, b2);
  return {
    govde,
    yaziYer: {
      isim: { x: yer("yf-isim-x", 0, -40, 40), y: yer("yf-isim-y", 0, -12, 12), s: yer("yf-isim-s", 100, 40, 160) / 100 },
      alt: { x: yer("yf-alt-x", 0, -40, 40), y: yer("yf-alt-y", 0, -12, 12), s: yer("yf-alt-s", 100, 40, 160) / 100 },
    },
    desen,
    pencere: ["kare", "kemer", "sivri"].includes(b) ? b : PENCERE_ESKI[b] || "kemer",
    tohum: Math.round(clamp(sayi("yf-tohum", 8), 1, 99)),
    yogun: clamp(sayi("yf-yogun", 60), 0, 100) / 100,
    siluet: !!el("yf-siluet")?.checked,
    perde: el("yf-ters").checked && !el("yf-siluet")?.checked,
    isim: el("yf-isim").value.trim().slice(0, 18),
    alt: (el("yf-alt")?.value || "").trim().slice(0, 14),
    tip: YAZI_TIPI[el("yf-yazi-tipi").value] ? el("yf-yazi-tipi").value : "yuvarlak",
    renk: RENK[el("yf-renk").value] !== undefined ? el("yf-renk").value : "beyaz",
    // Pano zemini ve plaka yazısı ayrı renk olabilir ("ayni": gövdeyle aynı)
    renkPano: RENK[el("yf-renk-pano")?.value] !== undefined ? el("yf-renk-pano").value : null,
    renkYazi: RENK[el("yf-renk-yazi")?.value] !== undefined ? el("yf-renk-yazi").value : null,
    perdeT: clamp(sayi("yf-ince", 0.6), 0.4, 1.4),
    T: clamp(sayi("yf-kalin", 2.2), 1.8, 3.4),
    bo,
    ...ol,
  };
}

/**
 * Genişlikten bütün ölçüler; yükseklik tek tablaya sığacak aralıkta tutulur.
 * Tabla iki türlü dizilir (bkz. tablaDizimi): üç sıra (gövde + çatı, 2 + 2
 * pano) ya da solda gövde ile çatı alt alta, sağda 2 × 2 pano. İkincisi
 * sığıyorsa panolar daha uzun olabilir.
 */
function olculer(W, Histenen, govde = "klasik", bo = 0.5) {
  const g = GOVDE[govde];
  const p = clamp(Math.round(W * 0.19) / 2, 7.5, 9.5); // dikme kesiti
  const a = W / 2 - g.marj; // dikme dış yüzü
  const ic = a - p; // dikme iç yüzü
  const c = a - p / 2; // pano düzlemi
  const R0 = W / 2 + g.sacak;
  const Rn = Math.max(10, W * 0.2);
  const Rc = Rn * 0.72;
  const hF = (R0 - Rn) * CATI.egim;
  const catiUst = g.alin + hF + CATI.baca;
  const halkaM = catiUst + 4.5;
  const catiBoy = halkaM + HALKA.R;
  const hpanMin = Math.max(40, W * 0.55);
  const kol = Math.max(W, 2 * R0); // gövde ve çatının tabladaki eni
  const wp = 2 * (ic + OLUK) - bo; // pano eni
  const sinir = TABLA - 2 * ARA;
  const hpanUc = (sinir - kol - 2 * ARA) / 2; // üç sıra
  const hpanYan = kol + 2 * wp + 2 * ARA <= sinir ? (sinir - ARA) / 2 : 0; // yan yana
  const hpanMax = Math.max(hpanUc, hpanYan);
  const Hmin = TABAN + hpanMin - KANAL + 0.4 + catiBoy;
  const Hmax = TABAN + hpanMax - KANAL + 0.4 + catiBoy;
  const H = clamp(Histenen, Hmin, Hmax);
  const Hp = H - TABAN - catiBoy; // dikme boyu
  const hpan = Hp + KANAL - 0.4;
  return { W, p, a, ic, c, R0, Rn, Rc, hF, catiUst, halkaM, catiBoy, H, Hp, hpan, Hmin, Hmax, Histenen, alin: g.alin, pah: g.pah, plakaOran: g.plaka };
}

// ---------------------------------------------------------------- MANIFOLD YARDIMCI
function izleyici() {
  const liste = [];
  const k = (o) => {
    if (o && typeof o.delete === "function") liste.push(o);
    return o;
  };
  k.temizle = () => {
    for (const o of liste) try { o.delete(); } catch { /* zaten silinmiş */ }
    liste.length = 0;
  };
  return k;
}
const kutuM = (k, x0, y0, z0, x1, y1, z1) => k(k(G.M.cube([x1 - x0, y1 - y0, z1 - z0], false)).translate([x0, y0, z0]));
const kareCS = (k, w, h, cx = 0, cy = 0) => k(k(G.CS.square([w, h], true)).translate([cx, cy]));
const cokgenCS = (k, pts) => k(new G.CS([pts], "Positive"));
const birlesM = (k, l) => k(G.M.union(l.filter(Boolean)));

/** Tuval maskesi → kesit (mm). dy: maske merkezinin pano koordinatındaki yeri */
function maskeKesit(k, m, dy, tol = 0.035) {
  const loops = alanKonturu(alfaOku(m), m.w, m.h, m.pxMm, tol, 0.5);
  if (!loops.length) return null;
  const cs = k(new G.CS(loops.map((d) => d.map((q) => [q.x, q.y + dy])), "EvenOdd"));
  return cs.isEmpty() ? null : cs;
}
const alanCS = (cs) => {
  if (typeof cs.area === "function") return cs.area();
  const b = cs.bounds();
  return (b.max[0] - b.min[0]) * (b.max[1] - b.min[1]);
};

/** Manifold → sonuç kaydı (three geometri, hacim, alan, denetim) */
function kayit(ad, man) {
  const geo = G.geometri(THREE, man);
  const den = G.denetle(man);
  let alan = 0;
  const p = geo.attributes.position, ix = geo.index.array;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < ix.length; i += 3) {
    A.fromBufferAttribute(p, ix[i]); B.fromBufferAttribute(p, ix[i + 1]); C.fromBufferAttribute(p, ix[i + 2]);
    alan += B.sub(A).cross(C.sub(A)).length() / 2;
  }
  return { ad, geo, hacim: man.volume(), alan, den, kutu: geo.boundingBox.clone() };
}

// ---------------------------------------------------------------- GÖVDE
function govdeKur(P) {
  const k = izleyici();
  try {
    const { W, p, a, ic, c, Hp, T, bo, pah } = P;
    const kos = k(k(G.CS.square([W - 6, W - 6], true)).offset(3, "Round", 2, 32));
    const s = (W - 2 * pah) / W; // üst kenarda 45°'lik pah
    const taban = birlesM(k, [
      k(kos.extrude(TABAN - pah)),
      k(k(kos.extrude(pah, 0, 0, [s, s])).translate([0, 0, TABAN - pah])),
    ]);
    const parca = [taban];
    const pc = a - 1.3 - PIM.r;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      parca.push(kutuM(k, sx > 0 ? a - p : -a, sy > 0 ? a - p : -a, TABAN - 0.01, sx > 0 ? a : -a + p, sy > 0 ? a : -a + p, TABAN + Hp));
      parca.push(k(k(G.M.cylinder(PIM.h + 0.01, PIM.r, PIM.r, 24)).translate([sx * pc, sy * pc, TABAN + Hp - 0.01])));
    }
    let g = birlesM(k, parca);
    // Çay mumu yuvası: Ø39 × 16, 46,8°'lik boğaz, Ø33 ışık ağzı
    const yuva = k(k(new G.CS([[[0, -1], [YUVA.r, -1], [YUVA.r, YUVA.h], [YUVA.bogaz, YUVA.h + YUVA.egim], [YUVA.bogaz, TABAN + 1], [0, TABAN + 1]]], "Positive")).revolve(96));
    // Oluklar (dikme boyunca) ve taban kanalı: aynı izde
    const yar = (T + bo) / 2;
    const L = ic + OLUK;
    const oyuk = [];
    for (const s2 of [-1, 1]) {
      oyuk.push(kutuM(k, -L, s2 * c - yar, TABAN - KANAL, L, s2 * c + yar, TABAN + Hp + 1)); // X boyunca (ön/arka)
      oyuk.push(kutuM(k, s2 * c - yar, -L, TABAN - KANAL, s2 * c + yar, L, TABAN + Hp + 1)); // Y boyunca (yanlar)
    }
    // Kanal yalnız dikmelerin arasında ve dikme oluklarında: oyuk kutuları
    // panoların düzleminde, dikmelerin dışına taşmaz (L = iç yüz + oluk)
    g = k(g.subtract(yuva));
    g = k(g.subtract(birlesM(k, oyuk)));
    return kayit("govde", g);
  } finally {
    k.temizle();
  }
}

// ---------------------------------------------------------------- ÇATI
function catiKur(P) {
  const k = izleyici();
  try {
    const { R0, Rn, Rc, hF, catiUst, halkaM, ic, a, alin } = P;
    const parca = [
      k(kareCS(k, 2 * R0, 2 * R0).extrude(alin)),
      k(k(kareCS(k, 2 * R0, 2 * R0).extrude(hF, 0, 0, [Rn / R0, Rn / R0])).translate([0, 0, alin - 0.01])),
      k(k(kareCS(k, 2 * Rc, 2 * Rc).extrude(CATI.baca + 0.01)).translate([0, 0, alin + hF - 0.01])),
    ];
    // İp halkası (XZ düzleminde): dış hat sivri tabanlı, delik sivri tepeli
    const sin = Math.sin((HALKA.aci * Math.PI) / 180);
    const dis = k(G.CS.hull([
      k(k(G.CS.circle(HALKA.R, 64)).translate([0, halkaM])),
      k(k(G.CS.circle(0.2, 8)).translate([0, halkaM - HALKA.R / sin])),
    ]));
    const delik = k(G.CS.hull([
      k(k(G.CS.circle(HALKA.r, 48)).translate([0, halkaM])),
      cokgenCS(k, [[-0.02, halkaM + HALKA.r / sin - 0.03], [0.02, halkaM + HALKA.r / sin - 0.03], [0, halkaM + HALKA.r / sin]]),
    ]));
    const halka = k(k(k(dis.subtract(delik)).extrude(HALKA.kal, 0, 0, [1, 1], true)).rotate([90, 0, 0]));
    parca.push(halka);
    let g = birlesM(k, parca);
    // İç oyuk: aşağı açık piramit (47,2°), bacanın 2,5 mm altında kapanır
    const ciR = Math.min(ic - 0.2, (catiUst - 2.5) / CATI.ic);
    const ciT = ciR + 1 / CATI.ic;
    const oyuk = k(k(kareCS(k, 2 * ciT, 2 * ciT).extrude(ciT * CATI.ic, 0, 0, [0, 0])).translate([0, 0, -1]));
    const pc = a - 1.3 - PIM.r;
    const rr = PIM.r + PIM.bos;
    const delikler = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      // Pim deliği: silindir + 50°'lik sivri tavan (tek döndürme profili, dikişsiz)
      delikler.push(k(k(k(new G.CS([[[0, -1], [rr, -1], [rr, PIM.h + 0.4], [0, PIM.h + 0.4 + rr * 1.2]]], "Positive")).revolve(24)).translate([sx * pc, sy * pc, 0])));
    }
    g = k(g.subtract(oyuk));
    g = k(g.subtract(birlesM(k, delikler)));
    return kayit("cati", g);
  } finally {
    k.temizle();
  }
}

// ---------------------------------------------------------------- PANO
/** Pencere çokgeni (saat yönü tersine): kare, kemer ya da sivri kemer */
function pencere(bicim, x0, x1, y0, y1) {
  const w = x1 - x0, h = y1 - y0, xm = (x0 + x1) / 2;
  const pts = [];
  if (bicim === "kare") {
    const r = Math.min(3, w * 0.1, h * 0.1);
    const kose = (cx, cy, a0) => {
      for (let i = 0; i <= 6; i++) {
        const a = a0 + (i / 6) * (Math.PI / 2);
        pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
      }
    };
    kose(x1 - r, y0 + r, -Math.PI / 2);
    kose(x1 - r, y1 - r, 0);
    kose(x0 + r, y1 - r, Math.PI / 2);
    kose(x0 + r, y0 + r, Math.PI);
    return pts;
  }
  const kh = bicim === "kemer" ? Math.min(w / 2, h * 0.42) : Math.min(w * 0.7, h * 0.46);
  const ys = y1 - kh;
  pts.push([x0, y0], [x1, y0], [x1, ys]);
  const N = 32;
  for (let i = 1; i < N; i++) {
    const t = i / N;
    let x, y;
    if (bicim === "kemer") {
      const an = t * Math.PI;
      x = xm + (w / 2) * Math.cos(an);
      y = ys + kh * Math.sin(an);
    } else {
      // Sivri kemer: karşı köşeden w yarıçaplı yaylar, dikeyde kh'ye ölçekli
      const u = t <= 0.5 ? t / 0.5 : (1 - t) / 0.5;
      const an = u * (Math.PI / 3);
      x = t <= 0.5 ? x0 + w * Math.cos(an) : x1 - w * Math.cos(an);
      y = ys + (kh * Math.sin(an)) / Math.sin(Math.PI / 3);
    }
    pts.push([x, y]);
  }
  pts.push([x0, ys]);
  return pts;
}

/** Pano yerleşimi: kullanılabilir alan, plaka ve pencere (pano koordinatı: u yatay, v yukarı) */
function panoDuzen(P, on) {
  const uF = P.ic - 0.3;
  const yazili = on && (P.isim || P.alt);
  const v0 = KANAL;
  const plakaH = yazili ? clamp(P.hpan * P.plakaOran, 13, 19) : 0;
  const plaka = yazili ? { x0: -uF + CERCEVE.en, x1: uF - CERCEVE.en, y0: v0 + CERCEVE.en, y1: v0 + CERCEVE.en + plakaH } : null;
  const pY0 = yazili ? plaka.y1 + CERCEVE.en : v0 + CERCEVE.en;
  const pen = { x0: -uF + CERCEVE.en, x1: uF - CERCEVE.en, y0: pY0, y1: P.hpan - CERCEVE.en - 0.6 };
  return { uF, v0, plaka, pen };
}

// ---- motif çizimleri (tuval mm, y yukarı; beyaz = kesik)
function yildiz5(c, x, y, r, ic = 0.44) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * ic : r;
    i ? c.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)) : c.moveTo(x + q * Math.cos(a), y + q * Math.sin(a));
  }
  c.closePath();
  c.fill();
}
function nokta(c, x, y, r) {
  c.beginPath();
  c.arc(x, y, Math.max(0.95, r), 0, Math.PI * 2);
  c.fill();
}
/**
 * Kar tanesi. Dallar arasında kalan malzeme her ölçüde en az ~2 mm: büyük
 * tanede iki dal çifti, ortada tek çift, küçükte dalsız. (Eski oranlarda
 * dal uçları arasında 1 mm'lik köprüler kalıyor, baskıda kopuyordu.)
 */
function karTanesi(c, x, y, r) {
  const lw = Math.max(1.5, r * 0.12);
  const dallar = r >= 16 ? [[0.34, 0.22], [0.74, 0.2]] : r > 7 ? [[0.6, 0.28]] : [];
  c.save();
  c.translate(x, y);
  c.lineCap = "round";
  c.lineJoin = "round";
  c.lineWidth = lw;
  for (let i = 0; i < 6; i++) {
    c.save();
    c.rotate((i * Math.PI) / 3);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, r - lw / 2);
    for (const [d, l] of dallar) {
      const bx = Math.sin(0.7) * l * r, by = Math.cos(0.7) * l * r;
      c.moveTo(0, d * r); c.lineTo(bx, d * r + by);
      c.moveTo(0, d * r); c.lineTo(-bx, d * r + by);
    }
    c.stroke();
    c.restore();
  }
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3, q = Math.max(lw * 1.1, r * 0.18);
    i ? c.lineTo(q * Math.cos(a), q * Math.sin(a)) : c.moveTo(q * Math.cos(a), q * Math.sin(a));
  }
  c.closePath();
  c.fill();
  c.restore();
}
function cam(c, x, y0, h, yildizli, oran = 0.64) {
  const w = h * oran;
  c.beginPath();
  for (const [b, t, f] of [[0.17, 0.56, 1], [0.38, 0.8, 0.78], [0.58, 1, 0.56]]) {
    c.moveTo(x - (w * f) / 2, y0 + h * b);
    c.lineTo(x + (w * f) / 2, y0 + h * b);
    c.lineTo(x, y0 + h * t);
    c.closePath();
  }
  const g = Math.max(2, h * 0.12);
  c.rect(x - g / 2, y0 - 1, g, h * 0.2 + 1);
  c.fill();
  if (yildizli) {
    const r = Math.max(2.6, h * 0.08);
    yildiz5(c, x, y0 + h + 1.7 + r * 0.81, r);
  }
}
/**
 * Zıplayan geyik (sağa bakar; sx = −1 sola): köşeli, düz çizgili siluet.
 * x: gövdenin ortası, y: en alt toynak, s: ölçek (siluetin eni ≈ 1,07 s,
 * boyu ≈ 1 s). Bacak ve boynuzlar en az 1,6 / 1,3 mm.
 */
function geyikSicrayan(c, x, y, s, sx) {
  c.save();
  c.translate(x, y);
  c.scale(sx * s, s);
  c.translate(-0.485, 0);
  c.lineCap = "round";
  c.lineJoin = "round";
  const cokgen = (l) => {
    c.beginPath();
    l.forEach(([u, v], i) => (i ? c.lineTo(u, v) : c.moveTo(u, v)));
    c.closePath();
    c.fill();
  };
  cokgen([[0.072, 0.419], [0.701, 0.551], [0.76, 0.401], [0.132, 0.251]]); // gövde
  cokgen([[0.629, 0.509], [0.82, 0.76], [0.922, 0.713], [0.76, 0.413]]); // boyun
  cokgen([[0.802, 0.772], [0.946, 0.784], [1.018, 0.677], [0.97, 0.641], [0.862, 0.689]]); // baş
  cokgen([[0.814, 0.749], [0.754, 0.808], [0.85, 0.772]]); // kulak
  cokgen([[0.1, 0.41], [0.0, 0.47], [0.06, 0.37]]); // kuyruk
  const cizgi = (kal, yollar) => {
    c.lineWidth = Math.max(kal, 0);
    c.beginPath();
    for (const l of yollar) l.forEach(([u, v], i) => (i ? c.lineTo(u, v) : c.moveTo(u, v)));
    c.stroke();
  };
  // Bacaklar: öndekiler kıvrık, arkadakiler geriye uzanır
  cizgi(Math.max(0.05, 1.6 / s), [
    [[0.74, 0.44], [0.95, 0.35], [0.92, 0.2]],
    [[0.64, 0.42], [0.76, 0.26], [0.62, 0.19]],
    [[0.16, 0.33], [0.04, 0.22], [-0.05, 0.12]],
    [[0.26, 0.3], [0.16, 0.15], [0.12, 0.02]],
  ]);
  // Boynuzlar
  cizgi(Math.max(0.032, 1.3 / s), [
    [[0.84, 0.78], [0.76, 0.93], [0.7, 1.0]],
    [[0.79, 0.87], [0.69, 0.88]],
    [[0.9, 0.79], [0.95, 0.93], [0.93, 1.01]],
    [[0.94, 0.9], [1.01, 0.94]],
  ]);
  c.restore();
}
/**
 * Ev: gövde, çatı ve baca ayrı ayrı doldurulur (birleşim). Tek yolda
 * doldurulunca ters yönde çizilen çatıyla baca üst üste geldiği yerde
 * birbirini götürür, bacanın dibinde kopuk bir yama kalırdı. Baca tabanı
 * çatının içine iner (her iki kenarı da eğimin altında başlar); en az
 * 2,8 mm geniş: daha ince baca 2,2 mm'lik panoda yandan bakınca ışığı
 * kesip çatıdan ayrı bir yama gibi görünüyordu.
 */
function ev(c, x, y0, w, h, baca) {
  c.beginPath();
  c.rect(x - w / 2, y0 - 1, w, h + 1.2);
  c.fill();
  c.beginPath();
  c.moveTo(x - w * 0.6, y0 + h);
  c.lineTo(x + w * 0.6, y0 + h);
  c.lineTo(x, y0 + h + w * 0.5);
  c.closePath();
  c.fill();
  if (baca) {
    const bw = Math.min(Math.max(2.8, w * 0.22), w * 0.4);
    const bx = x + w * 0.15;
    // sağ kenarın altındaki çatı yüksekliği: taban bunun altında kalmalı
    const sag = w * 0.5 * (1 - (bx + bw - x) / (w * 0.6));
    c.beginPath();
    c.rect(bx, y0 + h + Math.min(w * 0.05, sag * 0.5), bw, w * 0.48 - Math.min(w * 0.05, sag * 0.5));
    c.fill();
  }
}
function ay(c, x, y, r) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.globalCompositeOperation = "destination-out";
  c.beginPath();
  c.arc(x + r * 0.42, y + r * 0.22, r * 0.82, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
/** (x, y) çokgenin içinde ve kenarlarına en az r uzakta mı */
function polIcinde(pts, x, y, r) {
  let ic = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ic = !ic;
    const dx = xj - xi, dy = yj - yi, L = dx * dx + dy * dy;
    const t = L ? clamp(((x - xi) * dx + (y - yi) * dy) / L, 0, 1) : 0;
    if (Math.hypot(x - xi - t * dx, y - yi - t * dy) < r) return false;
  }
  return ic;
}

/** Bir panonun motif sahnesi. k: 0 ön, 1 sağ, 2 arka, 3 sol */
function sahneCiz(c, P, k, B) {
  const R = rastgele(P.tohum * 31 + k * 7 + DESENLER.indexOf(P.desen) * 101);
  const m = Math.min(B.w, B.h);
  const yer = [];
  const bos = (x, y, r) => yer.every((q) => Math.hypot(q.x - x, q.y - y) > q.r + r + 1.6);
  const koy = (x, y, r) => yer.push({ x, y, r });
  const serp = (n, r0, r1, yAlt, ciz) => {
    for (let i = 0, d = 0; i < n && d < n * 30; d++) {
      const r = r0 + R() * (r1 - r0);
      const x = B.x0 + r + R() * (B.w - 2 * r), y = yAlt + r + R() * (B.y1 - yAlt - 2 * r);
      // Kemer / sivri pencerenin köşelerinde yarım kesilmiş parça kalmasın
      if (!bos(x, y, r) || (B.poly && !polIcinde(B.poly, x, y, r + 1))) continue;
      koy(x, y, r);
      ciz(x, y, r);
      i++;
    }
  };
  const alan = B.w * B.h;
  const cift = k % 2 === 0;
  const yildizKucuk = (x, y, r) => yildiz5(c, x, y, Math.max(2.4, r));
  const karKucuk = (x, y, r) => karTanesi(c, x, y, Math.max(2.6, r));
  const nk = (x, y, r) => nokta(c, x, y, r);

  if (P.desen === "kar") {
    if (cift) {
      const r = 0.38 * m;
      karTanesi(c, B.xm, B.ym, r);
      koy(B.xm, B.ym, r);
    } else {
      for (const [fx, fy, fr] of [[-0.2, 0.24, 0.2], [0.22, 0.02, 0.22], [-0.12, -0.27, 0.17]]) {
        const r = fr * m;
        const x = B.xm + fx * B.w, y = B.ym + fy * B.h;
        karTanesi(c, x, y, r);
        koy(x, y, r);
      }
    }
    serp(Math.round((alan / 650) * P.yogun), 2.6, 4.2, B.y0, karKucuk);
    serp(Math.round((alan / 260) * P.yogun), 0.95, 1.3, B.y0, nk);
  } else if (P.desen === "yildiz") {
    if (cift) {
      const r = 0.34 * m;
      yildiz5(c, B.xm, B.ym - 0.03 * B.h, r);
      koy(B.xm, B.ym - 0.03 * B.h, r);
    } else {
      for (const [fx, fy, fr] of [[-0.16, 0.22, 0.2], [0.2, -0.02, 0.15], [-0.1, -0.28, 0.12]]) {
        const r = fr * m, x = B.xm + fx * B.w, y = B.ym + fy * B.h;
        yildiz5(c, x, y, r);
        koy(x, y, r);
      }
    }
    serp(Math.round((alan / 520) * P.yogun), 2.4, 4, B.y0, yildizKucuk);
    serp(Math.round((alan / 260) * P.yogun), 0.95, 1.3, B.y0, nk);
  } else {
    // Pencere pervazında duran nesneler (ağaç, geyik, ev): alt uçları
    // kesimin altına taşar, birbirine değmez. Değseler aralarında dolu
    // ada kalırdı (basılınca düşer).
    const taban = B.y0 - 1;
    const agacEn = (h) => h * 0.64;
    const nesneler = [];
    const agac = (h, yz) => ({ w: agacEn(h), h: h + (yz ? 8 : 0), ciz: (x) => cam(c, x, taban, h, yz),
      yer: (x) => { koy(x, taban + h * 0.3, agacEn(h) * 0.5); koy(x, taban + h * 0.75, agacEn(h) * 0.3); if (yz) koy(x, taban + h + 4, 4); } });
    const yon = k === 0 || k === 1 ? 1 : -1;
    if (P.desen === "geyik") {
      if (cift) {
        // Çam – zıplayan geyik – çam: oranlar pencere enine göre (sahne görseli)
        const sx = k === 0 ? 1 : -1;
        const X = (f) => (sx > 0 ? B.x0 + f * B.w : B.x1 - f * B.w);
        // Uzun pencerede (Nordik) sahne yukarı doğru büyür, üstü boş kalmasın
        const m2 = Math.min(B.w * 1.12, B.h);
        const hL = 0.53 * m2, hR = 0.43 * m2;
        cam(c, X(0.23), taban, hL, false, 0.46);
        koy(X(0.23), taban + hL * 0.35, hL * 0.26);
        koy(X(0.23), taban + hL * 0.75, hL * 0.18);
        cam(c, X(0.82), taban, hR, false, 0.46);
        koy(X(0.82), taban + hR * 0.35, hR * 0.26);
        koy(X(0.82), taban + hR * 0.75, hR * 0.18);
        const gs = (0.37 * B.w) / 1.07, gy = B.y0 + 0.233 * m2;
        geyikSicrayan(c, X(0.54), gy, gs, sx);
        koy(X(0.54), gy + 0.5 * gs, 0.62 * gs);
      } else {
        nesneler.push(agac(0.66 * B.h, true), agac(0.46 * B.h, false));
      }
    } else if (P.desen === "orman") {
      nesneler.push(...(cift
        ? [agac(0.5 * B.h, false), agac(0.74 * B.h, true), agac(0.46 * B.h, false)]
        : [agac(0.64 * B.h, true), agac(0.44 * B.h, false)]));
    } else {
      // Yıldızlı gece: hilal (ön, arka) ya da büyük yıldız, pervazda ev ve çam
      const w = Math.min(0.2 * B.w, 0.26 * B.h);
      // Yer kaydı çatıyı ve bacayı da kapsar: yıldız ve nokta bacanın
      // dibine düşmesin (yakın plan bacadan kopmuş yama gibi görünüyordu)
      const evN = (we, hb, baca) => ({ w: we * 1.2, h: hb + we * 0.5, ciz: (x) => ev(c, x, taban, we, hb, baca),
        yer: (x) => { koy(x, taban + hb * 0.6, we * 0.7); koy(x + we * 0.1, taban + hb + we * 0.3, we * 0.5); } });
      if (cift) {
        const r = 0.15 * m, x = B.x0 + B.w * 0.27, y = B.y1 - B.h * 0.24;
        ay(c, x, y, r);
        koy(x, y, r);
        nesneler.push(evN(w, w * 0.75, true), agac(0.38 * B.h, false), evN(w * 0.8, w * 0.6, false));
      } else {
        const r = 0.12 * m, x = B.xm + yon * 0.14 * B.w, y = B.y1 - 0.22 * B.h;
        yildiz5(c, x, y, r);
        koy(x, y, r);
        nesneler.push(agac(0.5 * B.h, false), evN(w, w * 0.75, true), agac(0.34 * B.h, false));
      }
    }
    // Sıraya diz: eşit aralık, sığmazsa küçült
    const top = nesneler.reduce((t, n) => t + n.w, 0);
    const bosluk = (B.w - top) / (nesneler.length + 1);
    let x = B.x0 + Math.max(1.8, bosluk);
    const olcek = bosluk >= 1.8 ? 1 : (B.w - 1.8 * (nesneler.length + 1)) / top;
    const dizi = yon > 0 ? nesneler : nesneler.slice().reverse();
    for (const n of dizi) {
      const w = n.w * olcek;
      const xm = x + w / 2;
      c.save();
      c.translate(xm, taban);
      c.scale(olcek, olcek);
      c.translate(-xm, -taban);
      n.ciz(xm);
      c.restore();
      n.yer(xm);
      x += w + Math.max(1.8, bosluk);
    }
    const ust = P.desen === "orman" ? B.y0 + 4 : B.y0 + B.h * 0.42;
    serp(Math.round((alan / 800) * P.yogun) + (P.yogun > 0 ? 1 : 0), 2.3, 3.8, ust, yildizKucuk);
    serp(Math.round((alan / 260) * P.yogun), 0.95, 1.3, P.desen === "orman" ? B.y0 + 4 : B.y0 + 6, nk);
  }
}

function panoKur(P, k) {
  const t = izleyici();
  try {
    const on = k === 0;
    const D = panoDuzen(P, on);
    const { hpan, T } = P;
    const wp = 2 * (P.ic + OLUK) - P.bo;
    const pen = D.pen;
    const penPoly = pencere(P.pencere, pen.x0, pen.x1, pen.y0, pen.y1);
    const penIc = pencere(P.pencere, pen.x0 + KESIK_PAY, pen.x1 - KESIK_PAY, pen.y0 + KESIK_PAY, pen.y1 - KESIK_PAY);

    // Kesikler: motif sahnesi, pencerenin içine kırpılır
    const B = { x0: pen.x0 + KESIK_PAY, x1: pen.x1 - KESIK_PAY, y0: pen.y0 + KESIK_PAY, y1: pen.y1 - KESIK_PAY };
    B.w = B.x1 - B.x0; B.h = B.y1 - B.y0; B.xm = (B.x0 + B.x1) / 2; B.ym = (B.y0 + B.y1) / 2;
    B.poly = penIc;
    const mk = maske(wp, hpan, PX, (c) => {
      c.translate(0, -hpan / 2);
      sahneCiz(c, P, k, B);
      c.globalCompositeOperation = "destination-in";
      c.beginPath();
      penIc.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.fill();
    });
    const kesik = maskeKesit(t, mk, hpan / 2);
    // Köprü denetimi: kesikler arasında kalan malzeme 1,2 mm'den ince mi?
    // 0,6 mm içe + dışa kaydırınca kopan parça sayısı ve kaybolan alan
    const kopru = { kopuk: 0, kayip: 0 };
    if (kesik && !P.siluet) {
      const dolu = t(cokgenCS(t, penIc).subtract(kesik));
      const ac = t(t(dolu.offset(-0.6, "Round", 2, 12)).offset(0.6, "Round", 2, 12));
      const say = (cs) => { const l = cs.decompose(); l.forEach((x) => t(x)); return l.length; };
      kopru.kopuk = Math.max(0, say(ac) - say(dolu));
      kopru.kayip = +Math.max(0, alanCS(dolu) - alanCS(ac)).toFixed(2);
    }

    const levha = t(t(G.CS.square([wp, hpan], false)).translate([-wp / 2, 0]));
    const ad = ["pano-on", "pano-sag", "pano-arka", "pano-sol"][k];
    // Kabarık çerçeve: kullanılabilir alan − pencere (− plaka; siluette plaka dolu)
    let cer = t(t(G.CS.square([2 * D.uF, hpan - D.v0], false)).translate([-D.uF, D.v0]));
    cer = t(cer.subtract(cokgenCS(t, penPoly)));
    if (D.plaka && !P.siluet) cer = t(cer.subtract(t(t(G.CS.square([D.plaka.x1 - D.plaka.x0, D.plaka.y1 - D.plaka.y0], false)).translate([D.plaka.x0, D.plaka.y0]))));
    // Yazı: düz panoda plakanın dibinden, siluette dolu plakanın üstünden kabarır
    const zYazi = P.siluet ? T + CERCEVE.yuk : T;

    let ada = 0;
    const parca = [];
    const ust = []; // siluet: koyu katman (gövde rengi)
    if (P.siluet) {
      // Siluet: pano rengi ince zemin (ışık geçer); motif, kenar ve çerçeve
      // üstünde gövde renginde kabarık. Z = perde kalınlığında renk değişimi.
      parca.push(t(levha.extrude(P.perdeT)));
      const penIcCS = cokgenCS(t, penIc);
      const acik = kesik ? t(penIcCS.subtract(kesik)) : penIcCS;
      ust.push(t(t(t(levha.subtract(acik)).extrude(T - P.perdeT + 0.01)).translate([0, 0, P.perdeT - 0.01])));
      ust.push(t(t(cer.extrude(CERCEVE.yuk + 0.01)).translate([0, 0, T - 0.01])));
    } else {
      let delikli = kesik ? t(levha.subtract(kesik)) : levha;
      if (kesik && !P.perde) {
        // Kesiğin içinde kalan dolu adacıklar (basılınca düşer) atılır
        const p = delikli.decompose();
        if (p.length > 1) {
          p.forEach((x) => t(x));
          let en = p[0];
          for (const x of p) if (alanCS(x) > alanCS(en)) en = x;
          ada = p.length - 1;
          delikli = en;
        }
      }
      if (P.perde && kesik) {
        parca.push(t(levha.extrude(P.perdeT)));
        parca.push(t(t(delikli.extrude(T - P.perdeT + 0.01)).translate([0, 0, P.perdeT - 0.01])));
      } else {
        parca.push(t(delikli.extrude(T)));
      }
      parca.push(t(t(cer.extrude(CERCEVE.yuk + 0.01)).translate([0, 0, T - 0.01])));
    }

    // İsim plakası: kabarık yazı
    let harf = 0;
    let yaziM = null;
    let yerlesim = null;
    if (D.plaka) {
      const pl = D.plaka;
      const pw = pl.x1 - pl.x0 - 3, ph = pl.y1 - pl.y0 - 2.6;
      const pm = (pl.y0 + pl.y1) / 2;
      const tip = YAZI_TIPI[P.tip];
      // Satır kutuları: varsayılan yer + 2B düzenleyicinin kaydırma ve ölçeği
      const satirlar = [];
      const ekle = (id, metin, cx, cy, w, h) => {
        const y = P.yaziYer[id];
        satirlar.push({ id, metin, kutu: [cx + y.x, cy + y.y, w * y.s, h * y.s] });
      };
      if (P.isim && P.alt) {
        const h1 = ph * 0.6, h2 = ph * 0.34;
        ekle("isim", P.isim, 0, pl.y1 - 1.3 - h1 / 2, pw, h1);
        ekle("alt", P.alt, 0, pl.y0 + 1.3 + h2 / 2, pw * 0.7, h2);
      } else if (P.isim) {
        ekle("isim", P.isim, 0, pm, pw, ph * 0.8);
      } else {
        ekle("alt", P.alt, 0, pm, pw, ph * 0.8);
      }
      const ym = maske(wp, hpan, PX_YAZI, (c) => {
        c.translate(0, -hpan / 2);
        harf = Infinity;
        for (const s of satirlar) {
          const k4 = s.kutu;
          s.boy = yaziSigdir(c, s.metin, k4, tip, 0.4);
          // Gerçek yazı eni (düzenleyicideki kutu için)
          c.save();
          c.font = `${tip.agirlik} ${k4[3] * 1.25}px ${tip.aile}`;
          const m = c.measureText(s.metin);
          const y0 = (m.actualBoundingBoxAscent || k4[3]) + (m.actualBoundingBoxDescent || 0);
          s.en = m.width * Math.min(1, k4[2] / Math.max(1e-6, m.width), k4[3] / Math.max(1e-6, y0));
          c.restore();
          harf = Math.min(harf, s.boy);
        }
        // Plakanın dışına taşmasın
        c.globalCompositeOperation = "destination-in";
        c.fillRect(pl.x0 + 0.8, pl.y0 + 0.8, pl.x1 - pl.x0 - 1.6, pl.y1 - pl.y0 - 1.6);
      });
      const yz = maskeKesit(t, ym, hpan / 2, 0.025);
      if (yz) yaziM = t(t(yz.extrude(YAZI_YUK + 0.01)).translate([0, 0, zYazi - 0.01]));
      // 2B düzenleyici: yüz = plaka (merkez 0, y yukarı), öğeler satırlar
      const ox = (pl.x0 + pl.x1) / 2, oy = (pl.y0 + pl.y1) / 2;
      const ogeler = {};
      for (const s of satirlar) ogeler[s.id] = { kutu: { cx: s.kutu[0] - ox, cy: s.kutu[1] - oy, w: s.en || 0, h: s.boy || 0 } };
      yerlesim = { w: pl.x1 - pl.x0, h: pl.y1 - pl.y0, guvenli: { w: pl.x1 - pl.x0 - 1.6, h: pl.y1 - pl.y0 - 1.6 }, ogeler };
    }
    let r;
    if (P.siluet) {
      // Üç katman ayrı ağ (renk başına), birlikte tek kabuk olmalı
      const zemin = birlesM(t, parca);
      const koyu = birlesM(t, ust);
      r = kayit(ad, zemin);
      r.rol = "pano";
      const ekler = [kayit(ad, koyu)];
      ekler[0].rol = "koyu";
      if (yaziM) {
        ekler.push(kayit(ad, yaziM));
        ekler[1].rol = "yazi";
      }
      r.ekler = ekler;
      r.den = G.denetle(birlesM(t, [zemin, koyu, yaziM]));
    } else {
      if (yaziM) parca.push(yaziM);
      r = kayit(ad, birlesM(t, parca));
      r.rol = "pano";
    }
    r.ada = ada;
    r.kopru = kopru;
    r.harf = harf === Infinity ? 0 : harf;
    r.yerlesim = yerlesim;
    r.wp = wp;
    return r;
  } finally {
    t.temizle();
  }
}

// ---------------------------------------------------------------- ÖNBELLEK
const onbellek = new Map();
function parca(anahtar, kur) {
  if (!onbellek.has(anahtar)) onbellek.set(anahtar, kur());
  return onbellek.get(anahtar);
}
function onbellekBudama(kullanilan) {
  for (const [a, r] of onbellek) {
    if (!kullanilan.has(a)) {
      r.geo.dispose();
      onbellek.delete(a);
    }
  }
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("yf-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(0.42, -0.86, 0.34);
// Düz gölgeleme: manifold ağı indeksli, keskin kenarlar yumuşamasın
// Malzeme parçanın rolüne göre: govde (gövde, çatı, siluetin koyu katmanı
// "koyu"), pano (pano zemini), yazi (siluet plakasının yazısı).
// Gece: ışığı geçiren pano zemini (perde ya da siluet) içten parlar.
const MALZ = new Map();
function rolMalz(rol, P, gece) {
  const renk = rol === "pano" ? P.renkPano || P.renk : rol === "yazi" ? P.renkYazi || P.renk : P.renk;
  const parla = gece && rol === "pano" ? (P.siluet ? 0.45 : P.perde ? 0.35 : 0) : 0;
  const a = `${renk}|${gece}|${parla}`;
  if (!MALZ.has(a)) {
    const c = new THREE.Color(RENK[renk]);
    MALZ.set(a, !gece
      ? malzeme(c.getHex(), { roughness: 0.55, flatShading: true })
      : malzeme(c.multiplyScalar(0.22).getHex(), { roughness: 0.7, flatShading: true, ...(parla ? { emissive: new THREE.Color(0xffb35c), emissiveIntensity: parla } : {}) }));
  }
  return MALZ.get(a);
}
// Fenerin içi: gündüz loş (kesikler okunur), ışık yanınca sıcak parlar. Basılmaz.
const icRenk = new THREE.MeshBasicMaterial({ color: 0x4a443d });
const isikKutu = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), icRenk);
isikKutu.name = "isik-onizleme";
S_.sahne.add(isikKutu);
let isikAcik = false;
let SON = null;

const altBar = document.createElement("div");
altBar.className = "yb-sahne-alt";
altBar.innerHTML = '<button type="button" class="yb-ikincil" id="yf-isik">💡 Işığı yak</button>';
document.querySelector(".yb-sahne").appendChild(altBar);
function isikUygula() {
  el("yf-isik").textContent = isikAcik ? "☀ Gündüz görünümü" : "💡 Işığı yak";
  if (SON) {
    for (const m of SON.aglar) {
      m.material = rolMalz(m.userData.rol, SON.P, isikAcik);
    }
  }
  icRenk.color.setHex(isikAcik ? 0xffc070 : 0x4a443d);
  isikKutu.visible = !(SON && SON.tablada);
  // Gece görünümü: sahne ışıkları kısılır, yalnız içerisi parlar
  for (const o of S_.sahne.children) {
    if (!o.isLight) continue;
    if (o.userData.taban === undefined) o.userData.taban = o.intensity;
    o.intensity = o.userData.taban * (isikAcik ? 0.3 : 1);
  }
  S_.sahne.background = isikAcik ? new THREE.Color(0x15161a) : null;
  S_.izgara.visible = !isikAcik && !VITRIN;
  S_.kirli = true;
}
el("yf-isik").addEventListener("click", () => {
  isikAcik = !isikAcik;
  isikUygula();
});

function kur() {
  const P = oku();
  const kullanilan = new Set();
  const al = (a, f) => { kullanilan.add(a); return parca(a, f); };
  const kG = JSON.stringify(["g", P.govde, P.W, P.Hp, P.T, P.bo]);
  const kC = JSON.stringify(["c", P.govde, P.W]);
  const panoAnahtar = (k) => JSON.stringify(["p", k, P.govde, P.W, P.hpan, P.T, P.bo, P.perde, P.siluet, P.perdeT, P.desen, P.pencere, P.tohum, P.yogun,
    k === 0 ? [P.isim, P.alt, P.tip, P.yaziYer, document.fonts ? document.fonts.status : ""] : 0]);
  const govde = al(kG, () => govdeKur(P));
  const cati = al(kC, () => catiKur(P));
  const panolar = [0, 1, 2, 3].map((k) => al(panoAnahtar(k), () => panoKur(P, k)));
  onbellekBudama(kullanilan);

  const parcalar = [govde, cati, ...panolar];
  const tablada = !!el("yf-tabla-gor")?.checked;
  const yerlesim = tablaDizimi(parcalar);
  const aglar = [];
  const ust = [];
  const mesh = (r, rol) => {
    const m = new THREE.Mesh(r.geo, rolMalz(rol || r.rol || "govde", P, false));
    m.name = r.ad;
    m.userData.rol = rol || r.rol || "govde";
    m.castShadow = true;
    m.receiveShadow = true;
    aglar.push(m);
    return m;
  };
  if (tablada) {
    parcalar.forEach((r, i) => {
      for (const x of [r, ...(r.ekler || [])]) {
        const m = mesh(x);
        m.position.set(yerlesim.konum[i][0], yerlesim.konum[i][1], 0);
        ust.push(m);
      }
    });
  } else {
    ust.push(mesh(govde));
    const mc = mesh(cati);
    mc.position.z = TABAN + P.Hp;
    ust.push(mc);
    panolar.forEach((r, k) => {
      const grup = new THREE.Group();
      grup.name = r.ad;
      grup.rotation.z = (k * Math.PI) / 2;
      for (const x of [r, ...(r.ekler || [])]) {
        const m = mesh(x);
        m.rotation.x = Math.PI / 2;
        m.position.set(0, -(P.c - P.T / 2), TABAN - KANAL);
        grup.add(m);
      }
      ust.push(grup);
    });
  }
  S_.modeliYaz(ust);
  const ici = 2 * (P.c - P.T / 2) - 1;
  isikKutu.scale.set(ici, ici, P.Hp - 1);
  isikKutu.position.set(0, 0, TABAN + P.Hp / 2);

  // Ölçüm: kabuk (iki çevre + üst/alt) dolu, içi %15 dolgu
  let vEtkin = 0, hacimTop = 0;
  for (const r of parcalar.flatMap((x) => [x, ...(x.ekler || [])])) {
    const kabuk = Math.min(r.hacim, r.alan * 0.85);
    vEtkin += kabuk + Math.max(0, r.hacim - kabuk) * 0.15;
    hacimTop += r.hacim;
  }
  const kutleG = (vEtkin / 1000) * PLA;
  // Siluet panolarda iki renk değişimi (zemin → koyu → yazı)
  const sureSaat = vEtkin / 7.5 / 3600 + 0.35 + parcalar.length * 0.04 + (P.siluet ? 0.16 : 0);
  const boyut = new THREE.Vector3(2 * P.R0, 2 * P.R0, P.H);
  SON = { P, parcalar, aglar, yerlesim, olcum: { kutleG, sureSaat }, boyut, vEtkin, hacimTop, tablada };
  isikUygula();
  bilgiYaz();
  if (!S_.elleOynandi) S_.ortala();
  window.__ADJY_YF = {
    hazir: true,
    olcum: SON.olcum,
    olcu: olcuYazi(),
    parcalar: parcalar.map((r) => ({ ad: r.ad, kapali: r.den.kapali, kabuk: r.den.kabuk, hacimCm3: r.hacim / 1000, ada: r.ada || 0, kopru: r.kopru || null })),
    tabla: { w: yerlesim.w, h: yerlesim.h, dizim: yerlesim.dizim },
    // 2B yerleşim düzenleyicisi (adjy.js): ön panonun isim plakası
    yerlesim: () => panolar[0].yerlesim,
    baskiGeo: () => parcalar.flatMap((r) => [r.geo, ...(r.ekler || []).map((x) => x.geo)]),
  };
}

function olcuYazi() {
  const b = SON.boyut;
  return `${b.x.toFixed(0)} × ${b.y.toFixed(0)} × ${b.z.toFixed(0)} mm`;
}

/**
 * Baskı tablası, tabla ortalı. Önce üç sıra denenir (1. sıra gövde + çatı,
 * 2. ve 3. sıra ikişer pano); sığmazsa solda gövde ile çatı alt alta, sağda
 * 2 × 2 pano (uzun panolu fenerler).
 */
function tablaDizimi(parcalar) {
  const kut = parcalar.map((r) => r.kutu);
  const en = (i) => kut[i].max.x - kut[i].min.x;
  const boy = (i) => kut[i].max.y - kut[i].min.y;
  /** Bir blok: satırlar (her satır yan yana dizili parçalar), blok sol üstü (bx, by) */
  const blok = (sira) => {
    const satirlar = sira.map((s) => ({ s, gen: s.reduce((t, i) => t + en(i), 0) + ARA * (s.length - 1), yuk: Math.max(...s.map(boy)) }));
    return { satirlar, w: Math.max(...satirlar.map((r) => r.gen)), h: satirlar.reduce((t, r) => t + r.yuk, 0) + ARA * (satirlar.length - 1) };
  };
  const yerlestir = (b, bx, by, konum) => {
    let y = by;
    for (const r of b.satirlar) {
      let x = bx + (b.w - r.gen) / 2;
      for (const i of r.s) {
        konum[i] = [x - kut[i].min.x, y - (r.yuk - boy(i)) / 2 - boy(i) - kut[i].min.y];
        x += en(i) + ARA;
      }
      y -= r.yuk + ARA;
    }
  };
  const sinir = TABLA - 2 * ARA;
  const konum = new Array(parcalar.length);
  const uc = blok([[0, 1], [2, 3], [4, 5]]);
  if (uc.w <= sinir && uc.h <= sinir) {
    yerlestir(uc, -uc.w / 2, uc.h / 2, konum);
    return { konum, w: uc.w, h: uc.h, dizim: "uc-sira" };
  }
  const sol = blok([[0], [1]]), sag = blok([[2, 3], [4, 5]]);
  const w = sol.w + ARA + sag.w, h = Math.max(sol.h, sag.h);
  yerlestir(sol, -w / 2, sol.h / 2, konum);
  yerlestir(sag, -w / 2 + sol.w + ARA, sag.h / 2, konum);
  return { konum, w, h, dizim: "yan-yana" };
}

function bilgiYaz() {
  const { P, olcum: o, parcalar, yerlesim, vEtkin, hacimTop } = SON;
  el("yf-olcu").textContent = olcuYazi();
  const uyar = [];
  const on = parcalar[2];
  if (on.harf && on.harf < 3.6) uyar.push("Yazı küçük kaldı: kısaltın ya da feneri büyütün");
  const u = el("yf-uyari");
  u.hidden = !uyar.length;
  u.textContent = uyar.join(" · ");
  const den = parcalar.map((r) => `${r.ad}: ${r.den.kapali ? "kapalı" : "AÇIK"}, ${r.den.kabuk} kabuk`).join(" · ");
  const sigar = yerlesim.w <= TABLA - 2 * ARA && yerlesim.h <= TABLA - 2 * ARA;
  tabloYaz(el("yf-tablo"), [
    ["Dış ölçü", olcuYazi()],
    ["Motif", `${DESEN_AD[P.desen]} #${P.tohum} · %${Math.round(P.yogun * 100)} · ${P.pencere}${P.perde ? " · perdeli" : ""}${P.siluet ? " · siluet" : ""}`],
    ["Pano", `${parcalar[2].wp.toFixed(1)} × ${P.hpan.toFixed(1)} × ${P.T} mm (+${CERCEVE.yuk} çerçeve)`],
    ["Dikme", `${P.p} × ${P.p} × ${P.Hp.toFixed(1)} mm, oluk ${OLUK} mm, boşluk ${P.bo} mm`],
    ["Yükseklik", P.Histenen !== P.H ? `${P.H.toFixed(0)} mm (istenen ${P.Histenen}, tabla sınırı)` : `${P.H.toFixed(0)} mm`],
    ["Çay mumu yuvası", `Ø${YUVA.r * 2} × ${YUVA.h} mm, ışık ağzı Ø${YUVA.bogaz * 2} mm`],
    ["Tabla dizimi", `${yerlesim.w.toFixed(0)} × ${yerlesim.h.toFixed(0)} mm, ${yerlesim.dizim === "uc-sira" ? "üç sıra" : "gövde + çatı solda, panolar sağda"}${sigar ? "" : " — SIĞMIYOR"}`],
    ["Gövde", P.govde === "nordik" ? "Nordik: kaide ve saçak dikmelerden 5 mm taşar" : "Klasik"],
    ["Denetim", den],
    ["Katı hacim", `${(hacimTop / 1000).toFixed(1)} cm³ (dolgulu ≈ ${(vEtkin / 1000).toFixed(1)} cm³)`],
    ["Filament (PLA)", `${o.kutleG.toFixed(0)} g`],
    ["Baskı süresi ≈", sureYaz(o.sureSaat)],
  ]);
}

function onEk() {
  const P = SON.P;
  return `FENER_${P.desen}${P.tohum}_W${Math.round(P.W)}_H${Math.round(P.H)}_${P.renk}`;
}
el("yf-stl").addEventListener("click", () => {
  if (!SON) return;
  const geos = SON.parcalar.flatMap((r, i) => [r, ...(r.ekler || [])].map((x) => {
    const g = x.geo.clone();
    g.translate(SON.yerlesim.konum[i][0], SON.yerlesim.konum[i][1], 0);
    return g;
  }));
  indir(stl(geos, onEk()), `${onEk()}_tabla.stl`, "model/stl");
  geos.forEach((g) => g.dispose());
});
el("yf-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, olcum: o } = SON;
  indir(csv([
    ["Alan", "Deger"], ["Motif", DESEN_AD[P.desen]], ["Desen_no", P.tohum], ["Yogunluk", P.yogun], ["Pencere", P.pencere],
    ["Perde", P.siluet ? `siluet (zemin ${P.perdeT} mm)` : P.perde ? `evet (${P.perdeT} mm)` : "hayir"], ["Isim", P.isim], ["Alt_satir", P.alt], ["Yazi_tipi", YAZI_TIPI[P.tip].ad],
    ["Govde", P.govde], ["Genislik_mm", P.W], ["Yukseklik_mm", P.H.toFixed(1)], ["Renk", P.renk], ["Pano_renk", P.renkPano || P.renk], ["Olcu_mm", olcuYazi()],
    ...(P.siluet ? [["Renk_degisimi_pano", `Z=${P.perdeT} mm → ${P.renk}; Z=${(P.T + CERCEVE.yuk).toFixed(1)} mm → ${P.renkYazi || P.renk} (yazi)`]] : []),
    ["Parcalar", "govde (dik), cati (dik), 4 pano (yatik, dis yuz yukari)"],
    ["Cay_mumu_yuvasi", `D${YUVA.r * 2} x ${YUVA.h} mm`],
    ["Kutle_g_PLA", o.kutleG.toFixed(0)], ["Sure_sa", o.sureSaat.toFixed(2)],
    ["Baski", "0.2 mm katman, %15 dolgu, destek yok; panolar oluklara yukaridan kayar, cati pimlere oturur"],
  ]), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

// ---------------------------------------------------------------- HAZIR FENERLER
// Her pakette gövde biçimi ve plaka yazısının yeri de sıfırlanır
const HAZIR_TABAN = { "yf-govde": "klasik", "yf-isim-x": 0, "yf-isim-y": 0, "yf-isim-s": 100, "yf-alt-x": 0, "yf-alt-y": 0, "yf-alt-s": 100 };
const HAZIR = {
  // Nordik fener (ürün sahnesi): ceviz gövde, geniş kaide ve saçak, uzun
  // buzlu pano; çam – zıplayan geyik – çam; plakada küçük altın yazı
  ceviz: { "yf-desen": "geyik", "yf-bicim": "kare", "yf-tohum": 12, "yf-yogun": 0, "yf-ters": false, "yf-isim": "MUTLU YILLAR", "yf-alt": "2027", "yf-yazi-tipi": "modern", "yf-cap": 90, "yf-yuk": 154, "yf-siluet": true, "yf-renk-pano": "buzlu", "yf-renk-yazi": "altin", "yf-renk": "siyah",
    "yf-govde": "nordik", "yf-isim-s": 72, "yf-alt-s": 90 },
  kar: { "yf-desen": "kar", "yf-bicim": "kemer", "yf-tohum": 8, "yf-yogun": 60, "yf-ters": false, "yf-isim": "Mutlu Yıllar", "yf-alt": "2027", "yf-yazi-tipi": "yuvarlak", "yf-cap": 84, "yf-yuk": 132, "yf-siluet": false, "yf-renk-pano": "ayni", "yf-renk-yazi": "ayni", "yf-renk": "beyaz" },
  geyik: { "yf-desen": "geyik", "yf-bicim": "kare", "yf-tohum": 12, "yf-yogun": 55, "yf-ters": false, "yf-isim": "Yılmaz Ailesi", "yf-alt": "2027", "yf-yazi-tipi": "elyazisi", "yf-cap": 90, "yf-yuk": 136, "yf-siluet": false, "yf-renk-pano": "ayni", "yf-renk-yazi": "ayni", "yf-renk": "kirmizi" },
  orman: { "yf-desen": "orman", "yf-bicim": "sivri", "yf-tohum": 21, "yf-yogun": 70, "yf-ters": false, "yf-isim": "", "yf-alt": "", "yf-yazi-tipi": "yuvarlak", "yf-cap": 80, "yf-yuk": 130, "yf-siluet": false, "yf-renk-pano": "ayni", "yf-renk-yazi": "ayni", "yf-renk": "yesil" },
  gece: { "yf-desen": "gece", "yf-bicim": "kemer", "yf-tohum": 5, "yf-yogun": 75, "yf-ters": false, "yf-isim": "", "yf-alt": "", "yf-yazi-tipi": "yuvarlak", "yf-cap": 84, "yf-yuk": 134, "yf-siluet": false, "yf-renk-pano": "ayni", "yf-renk-yazi": "ayni", "yf-renk": "mavi" },
  yildiz: { "yf-desen": "yildiz", "yf-bicim": "sivri", "yf-tohum": 33, "yf-yogun": 60, "yf-ters": true, "yf-isim": "Defne", "yf-alt": "İlk yılbaşım", "yf-yazi-tipi": "elyazisi", "yf-cap": 76, "yf-yuk": 124, "yf-siluet": false, "yf-renk-pano": "ayni", "yf-renk-yazi": "ayni", "yf-renk": "altin" },
  kuzey: { "yf-desen": "geyik", "yf-bicim": "kemer", "yf-tohum": 44, "yf-yogun": 80, "yf-ters": false, "yf-isim": "Mutlu Yıllar", "yf-alt": "", "yf-yazi-tipi": "modern", "yf-cap": 88, "yf-yuk": 135, "yf-siluet": false, "yf-renk-pano": "ayni", "yf-renk-yazi": "ayni", "yf-renk": "gri" },
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    alanlariYaz({ ...HAZIR_TABAN, ...(HAZIR[b.dataset.hazir] || {}) });
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
  });
});

// ---------------------------------------------------------------- BAŞLAT
function siluetGorunum() {
  const sl = !!el("yf-siluet")?.checked;
  el("yf-ters").disabled = sl;
  const y = el("satir-renk-yazi");
  if (y) y.hidden = !sl;
}
formBagla((t) => {
  if (t && t.id === "yf-siluet") siluetGorunum();
  if (t && ["yf-cap", "yf-yuk", "yf-tabla-gor"].includes(t.id)) S_.elleOynandi = false;
  S_.yenile?.();
});
siluetGorunum();
await geoHazir();
// Yazı tipleri inmeden kurma: plaka yazısı yedek yazı tipiyle çıkmasın
if (document.fonts) {
  const yukle = Object.values(YAZI_TIPI).map((t) => document.fonts.load(`${t.agirlik} 40px ${t.aile}`, "ĞğŞşİıÖöÜüÇç2027"));
  await Promise.race([Promise.allSettled(yukle), new Promise((r) => setTimeout(r, 3000))]);
}
S_.dongu(kur);
