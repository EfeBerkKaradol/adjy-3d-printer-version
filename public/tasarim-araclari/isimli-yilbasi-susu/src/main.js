/* ==========================================================================
   İSİMLİ YILBAŞI SÜSÜ

   İki parça, iki renk:
     gövde  → şekil (top, yıldız, çam, çan, kalp) + askı halkası, T kalınlık
     yazı   → isim, yıl, motif (yıldız, geyik, çam, kar tanesi, hediye ya da
              müşterinin logosu) ve kenar çerçevesi; gövdenin üstünde H
              yüksekliğinde. Logo: eşik → kontur → kabartma.

   Şekil ve yazı 2B olarak tuvale çizilir, dış hatları çıkarılıp ekstrüde
   edilir (bkz. ../_adjy/yilbasi-ortak.js). Yazı gövdenin içinde kalacak
   şekilde kırpılır; çerçeve açıksa yazı çerçeveye değmez.

   Baskı: gövde tablaya yatar, Z=T'de renk değişir (tek memede duraklatıp
   filament değiştirme ya da çok renkli yazıcı). Desteksiz.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, maske, maskeBirlestir, maskeDoluMu, asindir,
  hacim, olcum, stl, indir, dosyaAdi, csv, formBagla, alanlariYaz, tabloYaz, sureYaz,
  konturlar, maskeCiz, yaziSigdir,
} from "../../_adjy/arac-ortak.js";
import { alfaOku, alanKonturu } from "../../_adjy/foto-ortak.js";
import { geoHazir, G } from "../../_adjy/geo.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  kirmizi: 0xc4202b, yesil: 0x1f6b3a, beyaz: 0xf3f1ea, altin: 0xd2a347, gumus: 0xb9bcc2,
  lacivert: 0x1d2a52, siyah: 0x25262a, pembe: 0xe58fb0, mavi: 0x5d9bd8,
  murdum: 0x6b2445, krem: 0xefe1c4, kahve: 0x9a6542,
};
const YAZI_TIPI = {
  yuvarlak: { aile: '"Baloo 2"', agirlik: 800, ad: "Yuvarlak" },
  elyazisi: { aile: '"Pacifico"', agirlik: 400, ad: "El yazısı" },
  modern: { aile: '"Geist"', agirlik: 800, ad: "Modern" },
};

// ---------------------------------------------------------------- ŞEKİLLER
// Birim genişlikte (1) çizilir, orijin ortada, +Y yukarı. yuvarla: köşe
// yuvarlama yarıçapı (birim). ust: askının oturacağı tepe noktası.
// isim / yil: yazı kutuları [merkezX, merkezY, genişlik, yükseklik].
const SEKIL = {
  top: {
    ad: "Top",
    yol(c) {
      c.moveTo(0.5, 0);
      c.arc(0, 0, 0.5, 0, Math.PI * 2);
      c.rect(-0.13, 0.44, 0.26, 0.11);
    },
    yuvarla: 0.012,
    ust: 0.555,
    alt: -0.5,
    isim: [0, 0.04, 0.78, 0.3],
    yil: [0, -0.22, 0.44, 0.13],
    // Motifle: motif üstte, yazı altta; yazısız motif tek başına büyük
    motifli: { motif: [0, 0.21, 0.34, 0.2], isim: [0, -0.03, 0.76, 0.2], yil: [0, -0.24, 0.42, 0.11] },
    motifTek: [0, -0.01, 0.6, 0.6],
  },
  yildiz: {
    ad: "Yıldız",
    yol(c) {
      const R = 0.5257 - 0.03, r = R * 0.48;
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 5;
        const q = i % 2 ? r : R;
        i ? c.lineTo(q * Math.cos(a), q * Math.sin(a)) : c.moveTo(q * Math.cos(a), q * Math.sin(a));
      }
      c.closePath();
    },
    yuvarla: 0.03,
    ust: 0.5257,
    alt: -0.425,
    isim: [0, 0.02, 0.44, 0.16],
    yil: [0, -0.12, 0.26, 0.08],
    // Motifle: motif üstte, yazı altta; yazısız motif tek başına büyük
    motifli: { motif: [0, 0.12, 0.16, 0.13], isim: [0, -0.03, 0.42, 0.12], yil: [0, -0.14, 0.24, 0.065] },
    motifTek: [0, 0.01, 0.34, 0.34],
  },
  agac: {
    ad: "Çam ağacı",
    yol(c) {
      const kat = [[1.0, -0.36, 0.02], [0.8, -0.12, 0.26], [0.58, 0.1, 0.48]];
      for (const [g, y0, y1] of kat) {
        c.moveTo(-g / 2 + 0.03, y0);
        c.lineTo(g / 2 - 0.03, y0);
        c.lineTo(0, y1);
        c.closePath();
      }
      c.rect(-0.08, -0.5, 0.16, 0.16);
    },
    yuvarla: 0.025,
    ust: 0.505,
    alt: -0.5,
    isim: [0, -0.255, 0.56, 0.13],
    yil: [0, 0.02, 0.24, 0.07],
    // Motifle: motif üstte, yazı altta; yazısız motif tek başına büyük
    motifli: { motif: [0, 0.235, 0.18, 0.15], isim: [0, -0.255, 0.56, 0.13], yil: [0, 0.03, 0.26, 0.075] },
    motifTek: [0, 0.03, 0.36, 0.36],
  },
  can: {
    ad: "Çan",
    yol(c) {
      c.moveTo(0, 0.4);
      c.bezierCurveTo(0.2, 0.4, 0.27, 0.24, 0.28, 0.05);
      c.bezierCurveTo(0.29, -0.13, 0.36, -0.2, 0.47, -0.27);
      c.lineTo(0.47, -0.33);
      c.lineTo(-0.47, -0.33);
      c.lineTo(-0.47, -0.27);
      c.bezierCurveTo(-0.36, -0.2, -0.29, -0.13, -0.28, 0.05);
      c.bezierCurveTo(-0.27, 0.24, -0.2, 0.4, 0, 0.4);
      c.closePath();
      c.moveTo(0.075, -0.4);
      c.arc(0, -0.4, 0.075, 0, Math.PI * 2);
      c.moveTo(0.06, 0.45);
      c.arc(0, 0.45, 0.06, 0, Math.PI * 2);
    },
    yuvarla: 0.02,
    ust: 0.51,
    alt: -0.475,
    isim: [0, 0.0, 0.44, 0.17],
    yil: [0, -0.2, 0.42, 0.075],
    // Motifle: motif üstte, yazı altta; yazısız motif tek başına büyük
    motifli: { motif: [0, 0.19, 0.2, 0.15], isim: [0, -0.04, 0.44, 0.15], yil: [0, -0.215, 0.42, 0.065] },
    motifTek: [0, 0.02, 0.38, 0.38],
  },
  kalp: {
    ad: "Kalp",
    yol(c) {
      c.moveTo(0, -0.44);
      c.bezierCurveTo(-0.16, -0.31, -0.48, -0.1, -0.48, 0.15);
      c.bezierCurveTo(-0.48, 0.36, -0.31, 0.45, -0.2, 0.45);
      c.bezierCurveTo(-0.08, 0.45, -0.01, 0.38, 0, 0.3);
      c.bezierCurveTo(0.01, 0.38, 0.08, 0.45, 0.2, 0.45);
      c.bezierCurveTo(0.31, 0.45, 0.48, 0.36, 0.48, 0.15);
      c.bezierCurveTo(0.48, -0.1, 0.16, -0.31, 0, -0.44);
      c.closePath();
    },
    yuvarla: 0.015,
    ust: 0.33,
    alt: -0.44,
    isim: [0, 0.07, 0.62, 0.22],
    yil: [0, -0.15, 0.32, 0.09],
    // Motifle: motif üstte, yazı altta; yazısız motif tek başına büyük
    motifli: { motif: [0, 0.235, 0.2, 0.14], isim: [0, 0.03, 0.6, 0.17], yil: [0, -0.16, 0.3, 0.08] },
    motifTek: [0, 0.04, 0.44, 0.44],
  },
  // Madalyon: çerçeve kenardan içeride (cerceveIc), bant genişliği bant,
  // bandın içinde nokta dizisi; isimle yıl arasında ince ayraç çizgisi.
  // cerceveIc, bant, noktalar birim (genişliğe oranla); ayrac [x, y, en].
  madalyon: {
    ad: "Madalyon",
    yol(c) {
      c.moveTo(0.49, 0);
      c.arc(0, 0, 0.49, 0, Math.PI * 2);
    },
    yuvarla: 0.01,
    ust: 0.5,
    alt: -0.5,
    cerceveIc: 0.025,
    bant: 0.032,
    noktalar: { r: 0.405, n: 28, d: 0.022 },
    isim: [0, 0.07, 0.62, 0.12],
    ayrac: [0, -0.055, 0.42],
    yil: [0, -0.16, 0.3, 0.085],
    motifli: { motif: [0, 0.2, 0.27, 0.27], isim: [0, 0.0, 0.52, 0.08], ayrac: [0, -0.08, 0.4], yil: [0, -0.17, 0.24, 0.068] },
    motifTek: [0, 0, 0.56, 0.56],
  },
  // Aile çelengi: kemerli çerçeve, kemer boyunca boncuk dizisi (a0 → a1
  // açıları arasında); uzun aile isimleri için geniş alan
  kemer: {
    ad: "Aile çelengi",
    yol(c) {
      const R = 0.48;
      c.moveTo(-R, -0.4);
      c.lineTo(R, -0.4);
      for (let i = 0; i <= 64; i++) {
        const t = (i / 64) * Math.PI;
        c.lineTo(R * Math.cos(t), R * Math.sin(t));
      }
      c.closePath();
    },
    yuvarla: 0.02,
    ust: 0.5,
    alt: -0.42,
    cerceveIc: 0.025,
    bant: 0.03,
    noktalar: { r: 0.4, n: 15, d: 0.022, a0: 0, a1: Math.PI },
    isim: [0, 0.0, 0.74, 0.15],
    ayrac: [0, -0.13, 0.46],
    yil: [0, -0.24, 0.3, 0.08],
    motifli: { motif: [0, 0.2, 0.3, 0.24], isim: [0, -0.05, 0.7, 0.12], ayrac: [0, -0.16, 0.44], yil: [0, -0.255, 0.28, 0.07] },
    motifTek: [0, 0.02, 0.5, 0.5],
  },
  yildiz8: {
    ad: "Kutup yıldızı",
    yol(c) {
      const R = 0.475, r = R * 0.6;
      for (let i = 0; i < 16; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 8;
        const q = i % 2 ? r : R;
        i ? c.lineTo(q * Math.cos(a), q * Math.sin(a)) : c.moveTo(q * Math.cos(a), q * Math.sin(a));
      }
      c.closePath();
    },
    yuvarla: 0.025,
    ust: 0.5,
    alt: -0.5,
    cerceveIc: 0.028,
    bant: 0.03,
    isim: [0, 0.03, 0.36, 0.1],
    yil: [0, -0.085, 0.2, 0.07],
    motifli: { motif: [0, 0.12, 0.13, 0.12], isim: [0, -0.01, 0.34, 0.08], yil: [0, -0.1, 0.18, 0.06] },
    motifTek: [0, 0, 0.32, 0.32],
  },
  rozet: {
    ad: "Rozet",
    // Dalgalı kenar (18 dilim); çerçeve içeride düz daire
    yol(c) {
      const n = 360;
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * Math.PI * 2;
        const q = 0.47 + 0.022 * Math.cos(18 * (t - Math.PI / 2));
        i ? c.lineTo(q * Math.cos(t), q * Math.sin(t)) : c.moveTo(q * Math.cos(t), q * Math.sin(t));
      }
      c.closePath();
    },
    cerceveYol(c) {
      c.moveTo(0.405, 0);
      c.arc(0, 0, 0.405, 0, Math.PI * 2);
    },
    yuvarla: 0.006,
    ust: 0.498,
    alt: -0.498,
    bant: 0.034,
    isim: [0, 0.05, 0.56, 0.14],
    yil: [0, -0.15, 0.32, 0.09],
    motifli: { motif: [0, 0.075, 0.42, 0.38], isim: [0, -0.215, 0.44, 0.075], yil: [0, -0.295, 0.2, 0.05] },
    motifTek: [0, 0, 0.5, 0.5],
  },
};

const MOTIFLER = ["yok", "yildiz", "geyik", "cam", "kar", "hediye", "pati", "logo"];
const MOTIF_AD = { yok: "Yok", yildiz: "Yıldız", geyik: "Geyik", cam: "Çam", kar: "Kar tanesi", hediye: "Hediye", pati: "Pati", logo: "Logo" };

// ---------------------------------------------------------------- PARAMETRE
// Süs başına değişen alanlar. Set kipinde her süs kendi değerlerini taşır;
// form alanları o an seçili süsü gösterir (bkz. SET).
const OGE_ALAN = {
  sekil: "yb-sekil", isim: "yb-isim", yil: "yb-yil", motif: "yb-motif",
  renkGovde: "yb-renk-govde", renkYazi: "yb-renk-yazi",
  mx: "yb-motif-x", my: "yb-motif-y", ms: "yb-motif-s",
  ix: "yb-isim-x", iy: "yb-isim-y", is: "yb-isim-s",
  yx: "yb-yil-x", yy: "yb-yil-y", ys: "yb-yil-s",
};
// Yerleşim: kaydırma (mm) ve ölçek (%); sıfır = şeklin kendi düzeni
const YER_SIFIR = {
  "yb-motif-x": 0, "yb-motif-y": 0, "yb-motif-s": 100,
  "yb-isim-x": 0, "yb-isim-y": 0, "yb-isim-s": 100,
  "yb-yil-x": 0, "yb-yil-y": 0, "yb-yil-s": 100,
};
const OGE_VARSAYILAN = { mx: 0, my: 0, ms: 100, ix: 0, iy: 0, is: 100, yx: 0, yy: 0, ys: 100 };
const sayiS = (v, yedek, a, b) => {
  const n = parseFloat(v);
  return clamp(Number.isFinite(n) ? n : yedek, a, b);
};

/** Formdaki süs alanları (ham değerler) */
function ogeFormdan() {
  const o = {};
  for (const [k, id] of Object.entries(OGE_ALAN)) o[k] = el(id).value;
  return o;
}
/** Ham süs değerleri → doğrulanmış (ölçekler orana çevrilir) */
function ogeDuzelt(o) {
  return {
    sekil: SEKIL[o.sekil] ? o.sekil : "top",
    isim: String(o.isim ?? "").trim().slice(0, 16),
    yil: String(o.yil ?? "").trim().slice(0, 12),
    motif: MOTIFLER.includes(o.motif) ? o.motif : "yok",
    renkGovde: RENK[o.renkGovde] !== undefined ? o.renkGovde : "kirmizi",
    renkYazi: RENK[o.renkYazi] !== undefined ? o.renkYazi : "beyaz",
    mx: sayiS(o.mx, 0, -50, 50), my: sayiS(o.my, 0, -50, 50), ms: sayiS(o.ms, 100, 40, 200) / 100,
    ix: sayiS(o.ix, 0, -50, 50), iy: sayiS(o.iy, 0, -50, 50), is: sayiS(o.is, 100, 40, 200) / 100,
    yx: sayiS(o.yx, 0, -50, 50), yy: sayiS(o.yy, 0, -50, 50), ys: sayiS(o.ys, 100, 40, 200) / 100,
  };
}
/** Süsün bütün ölçüleri: süs alanları (oge ya da form) + ortak ayarlar */
function oku(oge) {
  return {
    ...ogeDuzelt(oge || ogeFormdan()),
    W: clamp(sayi("yb-boyut", 80), 50, 120),
    T: clamp(sayi("yb-kalinlik", 3.6), 2.4, 6),
    tip: YAZI_TIPI[el("yb-yazi-tipi").value] ? el("yb-yazi-tipi").value : "yuvarlak",
    kenar: el("yb-kenar").checked,
    // Masa ayağı yalnız tek süste; sette süsler halkalı
    aski: setAcik() && el("yb-aski").value === "ayak" ? "halka" : el("yb-aski").value,
    H: clamp(sayi("yb-yazi-yuksek", 1.2), 0.6, 2.4),
    kenarG: clamp(sayi("yb-kenar-genislik", 2), 1.2, 4),
    delik: clamp(sayi("yb-delik", 4), 2.5, 6),
    px: clamp(sayi("yb-cozunurluk", 10), 6, 16),
  };
}

// ---------------------------------------------------------------- 2B ÇİZİM
function sekilCiz(c, P, S) {
  // Birim çizimi W ölçeğine taşı; dolgu + yuvarlak birleşimli çizgi:
  // dış köşeler yuvarlanır. İçe daraltma için asindir() (ortak modül).
  const W = P.W;
  c.save();
  c.scale(W, W);
  c.beginPath();
  S.yol(c);
  c.restore();
  c.save();
  c.fill("nonzero");
  if (S.yuvarla > 0) {
    c.lineJoin = "round";
    c.lineCap = "round";
    c.lineWidth = S.yuvarla * 2 * W;
    c.stroke();
  }
  c.restore();
}

/** Askı halkası (gövdeye eklenir) ve deliği */
function askiYeri(P, S) {
  const ustY = S.ust * P.W;
  if (P.aski === "halka") return { x: 0, y: ustY + P.delik / 2 + 0.6, dis: P.delik / 2 + 2.4, ic: P.delik / 2 };
  if (P.aski === "delik") return { x: 0, y: ustY - P.delik / 2 - 2.6, dis: 0, ic: P.delik / 2 };
  return null;
}

function cerceve(P, S) {
  const a = askiYeri(P, S);
  const ust = Math.max(S.ust * P.W, a && a.dis ? a.y + a.dis : 0);
  const alt = S.alt * P.W;
  const gen = P.W + 4;
  const yuk = Math.max(Math.abs(ust), Math.abs(alt)) * 2 + 4;
  return { gen, yuk, a };
}

/** Motif kutusu (birim) ya da null. Logo yüklenmemişse yerinde baş harf mührü durur. */
function motifKutusu(P, S) {
  if (P.motif === "yok") return null;
  return P.isim || P.yil ? S.motifli.motif : S.motifTek;
}

/**
 * Yazı, motif ve ayraç kutuları (mm, süsün merkezine göre): şeklin düzeni
 * + müşterinin kaydırması (x, y) ve ölçeği (s). Ayraç alt satırla gider.
 */
function yerlesim(P, S) {
  const W = P.W;
  const mk = motifKutusu(P, S);
  const L = mk ? S.motifli : S;
  const kutu = (b, x, y, s) => [b[0] * W + x, b[1] * W + y, b[2] * W * s, b[3] * W * s];
  return {
    motif: mk ? kutu(mk, P.mx, P.my, P.ms) : null,
    isim: P.isim ? kutu(L.isim, P.ix, P.iy, P.is) : null,
    yil: P.yil ? kutu(L.yil, P.yx, P.yy, P.ys) : null,
    ayrac: L.ayrac && P.isim && P.yil ? [L.ayrac[0] * W + P.yx, L.ayrac[1] * W + P.yy, L.ayrac[2] * W * P.ys] : null,
  };
}

// ---------------------------------------------------------------- MOTİF
// Kabarık motif, yazıyla aynı katmanda ve renkte. Çizgiler en az 0,9 mm.
function yildiz5(c, x, y, r, ic = 0.45) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * ic : r;
    i ? c.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)) : c.moveTo(x + q * Math.cos(a), y + q * Math.sin(a));
  }
  c.closePath();
  c.fill();
}
function motifCiz(c, P, kutuB) {
  const [cx, cy, bw, bh] = kutuB; // mm
  const s = Math.min(bw, bh);
  c.save();
  c.translate(cx, cy);
  c.lineCap = "round";
  c.lineJoin = "round";
  if (P.motif === "yildiz") {
    yildiz5(c, 0, -0.05 * s, 0.53 * s);
  } else if (P.motif === "kar") {
    const r = s / 2, lw = Math.max(0.9, s * 0.075);
    c.lineWidth = lw;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 3, ux = Math.cos(a), uy = Math.sin(a);
      c.moveTo(0, 0);
      c.lineTo(ux * (r - lw / 2), uy * (r - lw / 2));
      for (const [d, l] of [[0.45, 0.3], [0.72, 0.2]]) {
        for (const sg of [-1, 1]) {
          const b = a + sg * 0.7;
          c.moveTo(ux * d * r, uy * d * r);
          c.lineTo(ux * d * r + Math.cos(b) * l * r, uy * d * r + Math.sin(b) * l * r);
        }
      }
    }
    c.stroke();
    c.beginPath();
    c.arc(0, 0, Math.max(lw, r * 0.16), 0, Math.PI * 2);
    c.fill();
  } else if (P.motif === "cam") {
    const h = s, w = h * 0.64, y0 = -h / 2;
    c.beginPath();
    for (const [b, t, f] of [[0.17, 0.56, 1], [0.38, 0.8, 0.78], [0.58, 1, 0.56]]) {
      c.moveTo(-(w * f) / 2, y0 + h * b);
      c.lineTo((w * f) / 2, y0 + h * b);
      c.lineTo(0, y0 + h * t);
      c.closePath();
    }
    c.rect(-Math.max(0.9, h * 0.06), y0, Math.max(1.8, h * 0.12), h * 0.2);
    c.fill();
  } else if (P.motif === "geyik") {
    const h = s / 1.36;
    c.translate(-0.1 * h, -s / 2);
    c.scale(h, h);
    c.beginPath();
    c.ellipse(0, 0.55, 0.38, 0.17, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(0.2, 0.6); c.lineTo(0.36, 0.94); c.lineTo(0.5, 0.94); c.lineTo(0.38, 0.52);
    c.closePath();
    c.fill();
    c.beginPath();
    c.ellipse(0.5, 0.96, 0.13, 0.075, -0.3, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = Math.max(0.075, 1.0 / h);
    c.beginPath();
    for (const [x0, x1] of [[-0.28, -0.33], [-0.15, -0.1], [0.17, 0.14], [0.29, 0.36]]) { c.moveTo(x0, 0.5); c.lineTo(x1, 0.03); }
    c.stroke();
    c.lineWidth = Math.max(0.05, 0.9 / h);
    c.beginPath();
    c.moveTo(0.44, 1.0); c.lineTo(0.36, 1.22); c.lineTo(0.26, 1.32);
    c.moveTo(0.39, 1.14); c.lineTo(0.28, 1.15);
    c.moveTo(0.49, 1.0); c.lineTo(0.53, 1.24); c.lineTo(0.62, 1.33);
    c.moveTo(0.52, 1.15); c.lineTo(0.62, 1.16);
    c.stroke();
  } else if (P.motif === "hediye") {
    const g = s * 0.84;
    c.fillRect(-g * 0.45, -s / 2, g * 0.9, s * 0.5);
    c.fillRect(-g / 2, 0.03 * s, g, s * 0.15);
    // Kurdele: kutuda oyuk çizgi, tepede fiyonk
    const kw = Math.max(0.9, s * 0.07);
    c.save();
    c.globalCompositeOperation = "destination-out";
    c.fillRect(-kw / 2, -s / 2 - 1, kw, s * 0.7 + 1);
    c.fillRect(-g / 2 - 1, 0.0 * s - kw * 0.3, g + 2, kw * 0.6);
    c.restore();
    c.lineWidth = Math.max(0.9, s * 0.07);
    c.beginPath();
    c.ellipse(-s * 0.15, s * 0.31, s * 0.15, s * 0.09, -0.5, 0, Math.PI * 2);
    c.moveTo(s * 0.3, s * 0.31);
    c.ellipse(s * 0.15, s * 0.31, s * 0.15, s * 0.09, 0.5, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(0, s * 0.25, Math.max(0.9, s * 0.06), 0, Math.PI * 2);
    c.fill();
  } else if (P.motif === "pati") {
    // Pati izi: geniş taban yastığı + dört parmak
    c.beginPath();
    c.ellipse(0, -0.2 * s, 0.27 * s, 0.2 * s, 0, 0, Math.PI * 2);
    c.fill();
    for (const [x, y, rx, ry, a] of [[-0.37, 0.1, 0.1, 0.13, 0.5], [-0.135, 0.3, 0.105, 0.14, 0.14], [0.135, 0.3, 0.105, 0.14, -0.14], [0.37, 0.1, 0.1, 0.13, -0.5]]) {
      c.beginPath();
      c.ellipse(x * s, y * s, rx * s, ry * s, a, 0, Math.PI * 2);
      c.fill();
    }
  } else if (P.motif === "logo" && LOGO.tuval) {
    // Kutuya en-boy oranını koruyarak; 0,2 mm kalınlaştırılır (ince çizgiler basılsın)
    const t = LOGO.tuval;
    const k = Math.min(bw / t.width, bh / t.height);
    const dw = t.width * k, dh = t.height * k;
    c.scale(1, -1);
    for (const [dx, dy] of [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2], [0.14, 0.14], [-0.14, 0.14], [0.14, -0.14], [-0.14, -0.14]]) {
      c.drawImage(t, -dw / 2 + dx, -dh / 2 + dy, dw, dh);
    }
  } else if (P.motif === "logo") {
    // Logo henüz yok: halka içinde ismin baş harfi (logo gelince yerini alır)
    const r = s / 2, lw = Math.max(0.9, s * 0.06);
    c.lineWidth = lw;
    c.beginPath();
    c.arc(0, 0, r - lw / 2, 0, Math.PI * 2);
    c.stroke();
    const harf = P.isim.match(/\p{L}|\d/u);
    if (harf) yaziCiz(c, P, harf[0].toLocaleUpperCase("tr"), [0, 0, r * 1.05, r * 0.95]);
    else yildiz5(c, 0, -0.05 * s, 0.3 * s);
  }
  c.restore();
}

// ---------------------------------------------------------------- LOGO → KONTUR
/**
 * Yüklenen görsel küçültülür, eşiklenir: şeffaf PNG'de saydam olmayan
 * yerler, ötekilerde Otsu eşiğinden koyu yerler ("Açık yerler kabarsın"
 * ile açık yerler). "Ayrıntı" eşiği kaydırır. Sonuç: beyaz + alfa tuval,
 * mürekkebin kutusuna kırpılmış. Kontur ve kabartma kur()'da (maske).
 * Dosya köprüyle siparişe eklenir; atölyede aynı girişe geri yüklenir.
 */
const LOGO = { resim: null, tuval: null, ad: "", surum: 0 };
function logoEsikle() {
  const img = LOGO.resim;
  LOGO.tuval = null;
  LOGO.surum++;
  if (!img) return;
  const enBoy = 480;
  const w0 = img.naturalWidth || img.width || enBoy, h0 = img.naturalHeight || img.height || enBoy;
  const k = Math.min(1, enBoy / Math.max(w0, h0));
  const w = Math.max(8, Math.round(w0 * k)), h = Math.max(8, Math.round(h0 * k));
  const kaynak = document.createElement("canvas");
  kaynak.width = w;
  kaynak.height = h;
  const kc = kaynak.getContext("2d", { willReadFrequently: true });
  kc.drawImage(img, 0, 0, w, h);
  const d = kc.getImageData(0, 0, w, h).data;
  const hist = new Array(256).fill(0);
  let saydam = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) { saydam++; continue; }
    hist[Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])]++;
    n++;
  }
  // Otsu eşiği
  let top = 0;
  for (let t = 0; t < 256; t++) top += t * hist[t];
  let sB = 0, wB = 0, en = 0, otsu = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = n - wB;
    if (!wF) break;
    sB += t * hist[t];
    const fark = sB / wB - (top - sB) / wF;
    const v = wB * wF * fark * fark;
    if (v > en) { en = v; otsu = t; }
  }
  const esik = clamp(otsu + (sayi("yb-logo-esik", 50) - 50) * 2.4, 8, 247);
  const ters = el("yb-logo-ters").checked;
  const seffaf = saydam > w * h * 0.08;
  const cikti = kc.createImageData(w, h);
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const L = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const dolu = d[i + 3] >= 128;
      // Otsu sınıfı: L ≤ eşik koyu (mürekkep)
      const murekkep = ters ? dolu && L > esik + 0.5 : seffaf ? dolu : dolu && L <= esik + 0.5;
      cikti.data[i] = cikti.data[i + 1] = cikti.data[i + 2] = 255;
      cikti.data[i + 3] = murekkep ? 255 : 0;
      if (murekkep) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
  }
  if (x1 < 0) return;
  kc.putImageData(cikti, 0, 0);
  const t = document.createElement("canvas");
  t.width = x1 - x0 + 1;
  t.height = y1 - y0 + 1;
  t.getContext("2d").drawImage(kaynak, x0, y0, t.width, t.height, 0, 0, t.width, t.height);
  LOGO.tuval = t;
}
function logoNot() {
  const not = el("yb-logo-not");
  if (!not) return;
  not.textContent = !LOGO.resim
    ? "Sade, tek renkli logo en iyi sonucu verir."
    : LOGO.tuval ? `${LOGO.ad}: hazır.` : "Bu görselde şekil seçilemedi: ayrıntıyı değiştirin.";
}
el("yb-logo").addEventListener("change", () => {
  const f = el("yb-logo").files && el("yb-logo").files[0];
  if (!f) return;
  const url = URL.createObjectURL(f);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    LOGO.resim = img;
    LOGO.ad = f.name || "logo";
    logoEsikle();
    logoNot();
    if (el("yb-motif").value !== "logo") alanlariYaz({ "yb-motif": "logo" });
    logoSatiri();
    S_.yenile?.();
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    LOGO.resim = null;
    LOGO.tuval = null;
    el("yb-logo-not").textContent = "Görsel okunamadı: PNG, JPG ya da SVG yükleyin.";
    S_.yenile?.();
  };
  img.src = url;
});
function logoSatiri() {
  const logo = el("yb-motif").value === "logo";
  el("yb-logo-satir").hidden = !logo;
  el("yb-esik-satir").hidden = !logo || !LOGO.resim;
}

/** Yazıyı kutuya (mm) sığdırır; sığmıyorsa küçültür. [genişlik, harf boyu] (mm) döner. */
function yaziCiz(c, P, metin, kutu) {
  const tip = YAZI_TIPI[P.tip];
  const [kx, ky, kw, kh] = kutu;
  let boy = kh * 1.25;
  c.save();
  c.font = `${tip.agirlik} ${boy}px ${tip.aile}`;
  let m = c.measureText(metin);
  const yuk = (m.actualBoundingBoxAscent || boy * 0.72) + (m.actualBoundingBoxDescent || 0);
  const olcek = Math.min(1, kw / Math.max(1e-6, m.width), kh / Math.max(1e-6, yuk));
  boy *= olcek;
  c.font = `${tip.agirlik} ${boy}px ${tip.aile}`;
  m = c.measureText(metin);
  const asc = m.actualBoundingBoxAscent || boy * 0.72;
  const desc = m.actualBoundingBoxDescent || 0;
  c.translate(kx, ky);
  c.scale(1, -1); // tuval mm'de ters; yazı düz okunsun
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillText(metin, 0, (asc - desc) / 2);
  // Kalınlaştırma: ince el yazısı çizgileri 0,8 mm altına inmesin
  // (0,4 mm meme iki perimetre); harfler her yönde 0,22 mm kalınlaşır.
  c.lineJoin = "round";
  c.lineWidth = 0.45;
  c.strokeText(metin, 0, (asc - desc) / 2);
  c.restore();
  return [m.width + 0.45, asc + desc];
}

// ---------------------------------------------------------------- KATI (manifold)
/**
 * Maske → kapalı tek katı (manifold-3d). Üstteki pah kadarlık kısım adim
 * katta içe çekilir (her kat alttakinin içinde: sarkma yok); katlar
 * birleştirilir, ağ tek kabuktur.
 */
function maskeKatisi(k, m, kalinlik, z0, pah, adim) {
  const loops = alanKonturu(alfaOku(m), m.w, m.h, m.pxMm, 0.03, 0.2);
  if (!loops.length) return null;
  const cs = k(new G.CS(loops.map((d) => d.map((v) => [v.x, v.y])), "EvenOdd"));
  if (cs.isEmpty()) return null;
  pah = Math.min(pah, kalinlik * 0.6);
  const pahli = pah > 0.05 && adim >= 1;
  const alt = pahli ? kalinlik - pah : kalinlik;
  const katlar = [k(k(cs.extrude(alt)).translate([0, 0, z0]))];
  if (pahli) {
    for (let i = 1; i <= adim; i++) {
      const ic = k(cs.offset(-(pah * i) / adim, "Round", 2, 16));
      if (ic.isEmpty()) break;
      katlar.push(k(k(ic.extrude(pah / adim)).translate([0, 0, z0 + alt + (pah * (i - 1)) / adim])));
    }
  }
  return katlar.length > 1 ? k(G.M.union(katlar)) : katlar[0];
}
function izleyici() {
  const liste = [];
  const k = (o) => { if (o && typeof o.delete === "function") liste.push(o); return o; };
  k.temizle = (tut) => { for (const o of liste) if (!tut.includes(o)) try { o.delete(); } catch { /* silinmiş */ } liste.length = 0; };
  return k;
}
function duzGeometri(man) {
  const g = G.geometri(THREE, man);
  const duz = g.toNonIndexed(); // keskin kenarlar düz gölgelensin
  g.dispose();
  duz.computeVertexNormals();
  return duz;
}

// ---------------------------------------------------------------- SÜS (tek)
/**
 * Bir süsün katıları: gövde (şekil + askı) ve yazı katmanı (isim, yıl,
 * motif, ayraç, çerçeve, nokta dizisi). Geometriler süsün kendi
 * merkezinde (0, 0), gövde Z = 0'da. Yerleşim kutuları 2B düzenleyici için.
 */
function susKur(P) {
  const S = SEKIL[P.sekil];
  const { gen, yuk, a } = cerceve(P, S);
  const px = P.px;

  // Gövde: şekil + halka, delik açık
  const govde = maske(gen, yuk, px, (c) => {
    sekilCiz(c, P, S);
    if (a && a.dis) {
      c.beginPath();
      c.arc(a.x, a.y, a.dis, 0, Math.PI * 2);
      c.fill();
      // Halkayı gövdeye bağlayan boyun
      c.fillRect(a.x - a.dis * 0.7, S.ust * P.W - 2, a.dis * 1.4, a.y - S.ust * P.W + 2);
    }
    if (a) {
      c.save();
      c.globalCompositeOperation = "destination-out";
      c.beginPath();
      c.arc(a.x, a.y, a.ic, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  });

  // Çerçeve bandının dış hattı: şeklin kendisi, içe kaydırılmışı
  // (cerceveIc) ya da şeklin kendi çerçeve yolu (rozet: düz daire)
  const sekilM = () => maske(gen, yuk, px, (c) => sekilCiz(c, P, S));
  const bantDis = () => S.cerceveYol
    ? maske(gen, yuk, px, (c) => {
      c.save();
      c.scale(P.W, P.W);
      c.beginPath();
      S.cerceveYol(c);
      c.restore();
      c.fill();
    })
    : asindir(sekilM(), (S.cerceveIc || 0) * P.W);
  const bantG = S.bant ? S.bant * P.W : P.kenarG;
  const iceride = !!(S.cerceveIc || S.cerceveYol);

  // Yazının duracağı alan: çerçevenin içi, askı deliğinden uzak
  const icAlan = P.kenar ? asindir(bantDis(), bantG + 1.2) : asindir(sekilM(), 1.2);
  if (a) {
    maskeCiz(icAlan, (c) => {
      c.beginPath();
      c.arc(a.x, a.y, a.ic + 2, 0, Math.PI * 2);
      c.fill();
    }, "destination-out");
  }

  const Y = yerlesim(P, S);
  let harfBoyu = Infinity;
  const kutular = { motif: Y.motif ? { cx: Y.motif[0], cy: Y.motif[1], w: Y.motif[2], h: Y.motif[3] } : null, isim: null, yil: null };
  const yazi = maske(gen, yuk, px, (c) => {
    for (const ad of ["isim", "yil"]) {
      if (!Y[ad]) continue;
      const [w, h] = yaziCiz(c, P, P[ad], Y[ad]);
      harfBoyu = Math.min(harfBoyu, h);
      kutular[ad] = { cx: Y[ad][0], cy: Y[ad][1], w: Math.max(2, w), h: Math.max(2, h) };
    }
    if (Y.ayrac) {
      const [x, y, w] = Y.ayrac;
      const k = Math.max(1, 0.011 * P.W);
      c.beginPath();
      c.moveTo(x - w / 2, y);
      c.lineTo(x + w / 2, y);
      c.lineWidth = k;
      c.lineCap = "round";
      c.stroke();
    }
    if (Y.motif) motifCiz(c, P, Y.motif);
  });
  maskeBirlestir(yazi, icAlan, "destination-in");

  // Çerçeve bandı (+ nokta dizisi): yazı katmanında, kırpılmaz
  if (P.kenar) {
    const bant = bantDis();
    const ic = asindir(bantDis(), bantG);
    maskeBirlestir(bant, ic, "destination-out");
    maskeBirlestir(yazi, bant, "lighter");
    if (S.noktalar) {
      const { r, n, d, a0, a1 } = S.noktalar;
      maskeCiz(yazi, (c) => {
        for (let i = 0; i < n; i++) {
          const t = a0 !== undefined ? a0 + (i * (a1 - a0)) / (n - 1) : Math.PI / 2 + ((i + 0.5) * Math.PI * 2) / n;
          c.beginPath();
          c.arc(Math.cos(t) * r * P.W, Math.sin(t) * r * P.W, Math.max(0.85, (d * P.W) / 2), 0, Math.PI * 2);
          c.fill();
        }
      });
    }
  }
  // Askı deliği yazı katmanında da açık kalsın
  if (a) {
    maskeCiz(yazi, (c) => {
      c.beginPath();
      c.arc(a.x, a.y, a.ic + 0.8, 0, Math.PI * 2);
      c.fill();
    }, "destination-out");
  }

  // 2B düzenleyici için yüzün dış hattı (en büyük kontur, mm)
  let kontur = null, yw = P.W, yh = P.W, zarf = null;
  {
    const l = konturlar(govde, 0.1);
    let en = null, enA = -1;
    for (const d of l) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const q of d) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
      const A = (x1 - x0) * (y1 - y0);
      if (A > enA) { enA = A; en = { d, x0, x1, y0, y1 }; }
    }
    if (en) {
      const adim = Math.max(1, Math.ceil(en.d.length / 240));
      kontur = en.d.filter((_, i) => i % adim === 0).map((q) => [+q.x.toFixed(2), +q.y.toFixed(2)]);
      yw = 2 * Math.max(Math.abs(en.x0), Math.abs(en.x1)) + 2;
      yh = 2 * Math.max(Math.abs(en.y0), Math.abs(en.y1)) + 2;
      // Alt zarf: her 0,5 mm'de dış hattın en alt noktası (masa ayağının yuvası)
      const b = new Map();
      for (const q of en.d) {
        const i = Math.round(q.x * 2);
        if (!b.has(i) || q.y < b.get(i)) b.set(i, q.y);
      }
      zarf = [...b].sort((p, q) => p[0] - q[0]).map(([i, y]) => [i / 2, y]);
    }
  }

  // Pahlı kenarlar: yazı ve çerçeve 0,4 mm. Gövdenin üst kenarı, çerçeve
  // kenarda değilse pahlanır (kenardaki çerçevenin dış şeridi havada kalırdı).
  const k = izleyici();
  const mGovde = maskeKatisi(k, govde, P.T, 0, P.kenar && !iceride ? 0 : 0.6, 3);
  const mYazi = maskeDoluMu(yazi) ? maskeKatisi(k, yazi, P.H, P.T, Math.min(0.4, P.H * 0.4), 2) : null;
  const gGovde = duzGeometri(mGovde);
  const gYazi = mYazi ? duzGeometri(mYazi) : null;
  // Denetim: gövde tek kabuk; gövde + yazı birlikte de tek kabuk (yazı gövdeye oturur)
  const denetim = { govde: G.denetle(mGovde), birlesik: G.denetle(mYazi ? k(mGovde.add(mYazi)) : mGovde) };
  k.temizle([]);
  gGovde.computeBoundingBox();
  return {
    P, S, gGovde, gYazi, vGovde: hacim(gGovde), vYazi: hacim(gYazi), denetim,
    harfBoyu: Number.isFinite(harfBoyu) ? harfBoyu : 0, kutular, kontur, zarf, yuzW: yw, yuzH: yh,
    kutu: gGovde.boundingBox.clone(),
  };
}

// Kurulan süsler önbellekte: set kipinde bir süsün yazısı değişince
// yalnız o süs yeniden kurulur.
const ONBELLEK = new Map();
let YAZI_SURUM = 0;
function susAl(P, kullanilan) {
  const a = JSON.stringify([P, P.motif === "logo" ? LOGO.surum : 0, YAZI_SURUM]);
  kullanilan.add(a);
  if (!ONBELLEK.has(a)) ONBELLEK.set(a, susKur(P));
  return ONBELLEK.get(a);
}
function budama(kullanilan) {
  for (const [a, r] of [...ONBELLEK]) {
    if (kullanilan.has(a)) continue;
    r.gGovde.dispose?.();
    r.gYazi?.dispose?.();
    ONBELLEK.delete(a);
  }
}

// ---------------------------------------------------------------- SET (hediye kutusu)
/*
 * Set kipi: N süs + bölmeli hediye kutusu ve kapak.
 *   Süsler tek tablada, her biri kendi biçimi, yazısı, motifi, rengi ve
 *   yerleşimiyle. Süs değerleri #yb-set-veri'de (JSON) durur; form alanları
 *   seçili süsü gösterir ve değişince ona yazar.
 *   Kutu: dik basılır; her süse bir bölme, üstte kapağın oturduğu basamak,
 *   önde kapağı itmek için parmak oyuğu. Desteksiz (her şey dik duvar).
 *   Kapak: düz levha, kabarık çerçeve ve yazı yukarı bakar (desteksiz,
 *   Z = levha kalınlığında renk değişimi). Basamağa oturur, kutunun
 *   üstünden 0,8 mm taşar.
 */
const KUTU = { duvar: 2.4, taban: 1.2, ara: 1.6, bos: 2.5, kapak: 1.6, cikik: 0.6, yazi: 1.0, raf: 1.2, oyna: 0.3, enCok: 236 };
const SET_IZGARA = { 2: [2, 1], 3: [3, 1], 4: [2, 2], 6: [3, 2] };
const setAcik = () => !!el("yb-set")?.checked;
const setAdet = () => (SET_IZGARA[el("yb-set-adet")?.value] ? +el("yb-set-adet").value : 4);
const setAktif = () => clamp(parseInt(el("yb-set-aktif")?.value, 10) || 0, 0, setAdet() - 1);

function setListe() {
  try {
    const v = JSON.parse(el("yb-set-veri").value || "[]");
    return Array.isArray(v) ? v.filter((o) => o && typeof o === "object") : [];
  } catch {
    return [];
  }
}
function setYaz(l) {
  el("yb-set-veri").value = JSON.stringify(l);
}
/** Liste süs sayısına tamamlanır (eksik süs, sondakinin kopyası); fazlası saklı kalır */
function setTamamla(l) {
  const kaynak = l.length ? l[l.length - 1] : ogeFormdan();
  while (l.length < setAdet()) l.push({ ...kaynak });
  return l;
}
let setYukleniyor = false;
/** Seçili süsün değerlerini form alanlarına yaz */
function setAktifYukle() {
  const l = setTamamla(setListe());
  setYaz(l);
  const o = l[setAktif()];
  const d = {};
  for (const [k, id] of Object.entries(OGE_ALAN)) d[id] = o[k] ?? OGE_VARSAYILAN[k] ?? "";
  setYukleniyor = true;
  try {
    alanlariYaz(d);
  } finally {
    setYukleniyor = false;
  }
  logoSatiri();
  sayac();
}
function setGorunum() {
  const acik = setAcik(), n = setAdet();
  document.querySelectorAll(".yb-set-yalniz").forEach((x) => { x.hidden = !acik; });
  document.querySelectorAll('[data-secim="yb-set-aktif"] [data-v]').forEach((b) => { b.hidden = +b.dataset.v >= n; });
  // Masa ayağı yalnız tek süste
  document.querySelectorAll('[data-secim="yb-aski"] [data-v="ayak"]').forEach((b) => { b.hidden = acik; });
}

function yuvarlakCS(k, w, h, r) {
  r = Math.max(0.2, Math.min(r, w / 2 - 0.05, h / 2 - 0.05));
  return k(k(G.CS.square([w - 2 * r, h - 2 * r], true)).offset(r, "Round", 2, 24));
}

/** Bölmeli kutu: o = { Lx, Ly, Hk, zRaf, cw, ch, hucreler: [[x, y]] } */
function kutuKur(o) {
  const k = izleyici();
  const { Lx, Ly, Hk, zRaf, cw, ch, hucreler } = o;
  let g = k(yuvarlakCS(k, Lx, Ly, 5).extrude(Hk));
  const oyuk = hucreler.map(([x, y]) => k(k(yuvarlakCS(k, cw, ch, 3).extrude(Hk)).translate([x, y, KUTU.taban])));
  // Kapak basamağı: duvarın iç yarısı raf yüksekliğinden yukarı açılır
  oyuk.push(k(k(yuvarlakCS(k, Lx - 2 * KUTU.raf, Ly - 2 * KUTU.raf, 5 - KUTU.raf).extrude(Hk)).translate([0, 0, zRaf])));
  // Parmak oyuğu (ön duvar ortası): kapağı yukarı itmek için
  oyuk.push(k(k(G.M.cylinder(Hk, 8, 8, 48)).translate([0, -Ly / 2, Hk - 4])));
  g = k(g.subtract(k(G.M.union(oyuk))));
  const geo = duzGeometri(g);
  const sonuc = { geo, hacim: g.volume(), den: G.denetle(g) };
  k.temizle([]);
  return sonuc;
}

/** Kapak: levha + kabarık çerçeve ve yazı (yazı rengi, levhanın üstünde) */
function kapakKur(o, P) {
  const { w, h } = o;
  const k = izleyici();
  const levha = k(yuvarlakCS(k, w, h, 5 - KUTU.raf - KUTU.oyna).extrude(KUTU.kapak));
  const tip = YAZI_TIPI[P.tip];
  const m = maske(w, h, 6, (c) => {
    const p = 4, bw = 1.6;
    c.lineWidth = bw;
    c.beginPath();
    c.roundRect(-w / 2 + p, -h / 2 + p, w - 2 * p, h - 2 * p, 3);
    c.stroke();
    const ust = o.yazi, alt = o.alt;
    if (ust && alt) {
      yaziSigdir(c, ust, [0, h * 0.09, w * 0.72, h * 0.17], tip, 0.4);
      yaziSigdir(c, alt, [0, -h * 0.16, w * 0.32, h * 0.11], tip, 0.4);
    } else if (ust || alt) {
      yaziSigdir(c, ust || alt, [0, 0, w * 0.72, h * 0.2], tip, 0.4);
    }
    // Köşelerde küçük yıldızlar
    for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) yildiz5(c, sx * (w / 2 - p - 7), sy * (h / 2 - p - 7), 3.6);
  });
  const mYazi = maskeKatisi(k, m, KUTU.yazi, KUTU.kapak, 0.3, 2);
  const gLevha = duzGeometri(levha);
  const gYazi = mYazi ? duzGeometri(mYazi) : null;
  const sonuc = {
    geo: gLevha, gYazi, hacim: levha.volume() + (mYazi ? mYazi.volume() : 0),
    den: G.denetle(mYazi ? k(levha.add(mYazi)) : levha),
  };
  k.temizle([]);
  return sonuc;
}

/*
 * Masa ayağı: süs dik durur. Blok, üstten süsün alt hattı biçiminde oyulur
 * (alt zarf: her x'te en alt nokta, yukarı doğru açık; süs yukarıdan
 * oturur, yuvarlanmaz). Yuva genişliği gövde + yazı kalınlığı + 0,5 mm.
 * Desteksiz: oyuğun tabanı yukarı bakar, yan yüzler dik.
 */
const AYAK = { D: 28, taban: 5, bosluk: 0.3 };
function ayakKur(P, r) {
  const k = izleyici();
  const z = r.zarf;
  const yAlt = Math.min(...z.map((p) => p[1]));
  const susG = z[z.length - 1][0] - z[0][0];
  // Gömme derinliği: yuvaya giren kısmın iki ucu arası süs eninin en az
  // %35'i olsun (çan tokmağı, çam gövdesi gibi dar uçlarda süs yan yatmasın)
  let gom = 5;
  for (; gom < 16; gom += 0.5) {
    const ic = z.filter((p) => p[1] < yAlt + gom);
    if (ic[ic.length - 1][0] - ic[0][0] >= susG * 0.35) break;
  }
  gom += 1.5;
  const H = gom + AYAK.taban;
  const yUst = yAlt + H + 10; // bloğun üstünü aşan düz tavan
  const Bw = clamp(Math.round(susG * 0.72), 44, 110);
  const yol = z.map(([x, y]) => [x, Math.min(y, yUst)]);
  yol.push([z[z.length - 1][0], yUst], [z[0][0], yUst]);
  const genis = P.T + P.H + 0.5;
  const oyuk = k(k(k(k(k(new G.CS([yol], "Positive")).offset(AYAK.bosluk, "Round", 2, 16)).extrude(genis)).rotate([90, 0, 0]))
    .translate([0, genis / 2, H - gom - yAlt]));
  const blok = k(yuvarlakCS(k, Bw, AYAK.D, 6).extrude(H));
  const g = k(blok.subtract(oyuk));
  const sonuc = { geo: duzGeometri(g), hacim: g.volume(), den: G.denetle(g), Bw, H, gom };
  k.temizle([]);
  return sonuc;
}

/** Tek kayıtlık önbellek: anahtar değişince eski geometri atılır */
function tekKayit() {
  let a = null, r = null;
  return (anahtar, kur) => {
    if (anahtar !== a) {
      r?.geo.dispose?.();
      r?.gYazi?.dispose?.();
      a = anahtar;
      r = kur();
    }
    return r;
  };
}
const kutuAl = tekKayit(), kapakAl = tekKayit(), ayakAl = tekKayit();

/** Süs boyunun tahmini (askı dahil): kutuya sığacak genişliği seçmek için */
function susBoyTahmini(P, S, W) {
  return W * (S.ust - S.alt) + (P.aski === "halka" ? P.delik + 3 : 0);
}

// ---------------------------------------------------------------- KUR
const S_ = sahneKur({ tuval: el("yb-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.08, -0.62, 0.95);
const MALZ = new Map();
function malz(renk) {
  if (!MALZ.has(renk)) MALZ.set(renk, malzeme(RENK[renk] ?? RENK.beyaz));
  return MALZ.get(renk);
}
let SON = null;

function susAglari(r, i, x = 0, y = 0, z = 0) {
  const l = [ag(r.gGovde, malz(r.P.renkGovde), "govde")];
  if (r.gYazi) l.push(ag(r.gYazi, malz(r.P.renkYazi), "yazi"));
  for (const m of l) {
    m.position.set(x, y, z);
    if (i !== undefined) m.userData.oge = i;
  }
  return l;
}

function kur() {
  const kullanilan = new Set();
  const ortak = oku();
  if (!setAcik()) {
    const r = susAl(ortak, kullanilan);
    budama(kullanilan);
    const aglar = susAglari(r);
    // Masa ayağı: süsün altında, tablada yan yana (ayrı STL, gövde renginde)
    const ayak = ortak.aski === "ayak" && r.zarf ? ayakAl(JSON.stringify(["ayak", r.zarf, ortak.T, ortak.H]), () => ayakKur(ortak, r)) : null;
    if (ayak) {
      const m = ag(ayak.geo, malz(ortak.renkGovde), "ayak");
      m.position.set(0, r.kutu.min.y - 10 - AYAK.D / 2, 0);
      aglar.push(m);
    }
    S_.modeliYaz(aglar);
    const boyut = S_.kutu.getSize(new THREE.Vector3());
    const oSus = olcum(r.vGovde + r.vYazi, r.gYazi ? 1 : 0);
    const oAyak = ayak ? olcum(ayak.hacim) : null;
    const o = oAyak ? { kutleG: oSus.kutleG + oAyak.kutleG, sureSaat: oSus.sureSaat + oAyak.sureSaat } : oSus;
    SON = { set: null, P: ortak, sus: [r], aktif: r, olcum: o, boyut, ayak, oAyak };
  } else {
    // Süsler kutuya sığacak genişlikte (en çok müşterinin seçtiği)
    const l = setTamamla(setListe()).slice(0, setAdet());
    const [sut, sat] = SET_IZGARA[setAdet()];
    const Pler0 = l.map((o) => oku(o));
    const icX = (KUTU.enCok - 2 * KUTU.duvar - (sut - 1) * KUTU.ara) / sut - 2 * KUTU.bos;
    const icY = (KUTU.enCok - 2 * KUTU.duvar - (sat - 1) * KUTU.ara) / sat - 2 * KUTU.bos;
    let W = ortak.W;
    for (const P of Pler0) {
      const S = SEKIL[P.sekil];
      while (W > 50 && (W > icX || susBoyTahmini(P, S, W) > icY)) W -= 1;
    }
    // Bölme: en büyük süs + boşluk. Tahmin tutmazsa (kutu > 236 mm) süsler küçülür.
    let susler, bx, by;
    for (;;) {
      susler = Pler0.map((P) => susAl({ ...P, W }, kullanilan));
      bx = 0;
      by = 0;
      for (const r of susler) {
        bx = Math.max(bx, r.kutu.max.x - r.kutu.min.x);
        by = Math.max(by, r.kutu.max.y - r.kutu.min.y);
      }
      const dx = sut * (bx + 2 * KUTU.bos) + (sut - 1) * KUTU.ara + 2 * KUTU.duvar;
      const dy = sat * (by + 2 * KUTU.bos) + (sat - 1) * KUTU.ara + 2 * KUTU.duvar;
      if ((dx <= KUTU.enCok && dy <= KUTU.enCok) || W <= 50) break;
      W = Math.max(50, W - 2);
    }
    budama(kullanilan);
    const cw = +(bx + 2 * KUTU.bos).toFixed(1), ch = +(by + 2 * KUTU.bos).toFixed(1);
    const Lx = sut * cw + (sut - 1) * KUTU.ara + 2 * KUTU.duvar;
    const Ly = sat * ch + (sat - 1) * KUTU.ara + 2 * KUTU.duvar;
    const susKal = ortak.T + ortak.H;
    const zRaf = KUTU.taban + susKal + 2;
    const Hk = zRaf + KUTU.kapak - KUTU.cikik;
    const hucreler = [];
    for (let j = 0; j < sat; j++) {
      for (let i = 0; i < sut; i++) {
        hucreler.push([+(-Lx / 2 + KUTU.duvar + cw / 2 + i * (cw + KUTU.ara)).toFixed(2), +(Ly / 2 - KUTU.duvar - ch / 2 - j * (ch + KUTU.ara)).toFixed(2)]);
      }
    }
    const kutuRenk = RENK[el("yb-kutu-renk").value] !== undefined ? el("yb-kutu-renk").value : "yesil";
    const kapakYazi = el("yb-kapak-yazi").value.trim().slice(0, 18);
    const kapakAlt = el("yb-kapak-alt").value.trim().slice(0, 12);
    const ko = { Lx, Ly, Hk, zRaf, cw, ch, hucreler };
    const kutu = kutuAl(JSON.stringify(["kutu", ko]), () => kutuKur(ko));
    const ka = { w: Lx - 2 * (KUTU.raf + KUTU.oyna), h: Ly - 2 * (KUTU.raf + KUTU.oyna), yazi: kapakYazi, alt: kapakAlt };
    const kapak = kapakAl(JSON.stringify(["kapak", ka, ortak.tip, YAZI_SURUM]), () => kapakKur(ka, ortak));

    const aglar = [];
    const mk = ag(kutu.geo, malz(kutuRenk), "kutu");
    aglar.push(mk);
    susler.forEach((r, i) => {
      const [x, y] = hucreler[i];
      const cx = (r.kutu.min.x + r.kutu.max.x) / 2, cy = (r.kutu.min.y + r.kutu.max.y) / 2;
      aglar.push(...susAglari(r, i, x - cx, y - cy, KUTU.taban));
    });
    // Kapak kutunun arkasında, yazısı yukarı
    const kapY = Ly / 2 + 14 + ka.h / 2;
    const mKap = ag(kapak.geo, malz(kutuRenk), "kapak");
    mKap.position.set(0, kapY, 0);
    aglar.push(mKap);
    if (kapak.gYazi) {
      const mKy = ag(kapak.gYazi, malz(kutuRenk === "altin" ? "kirmizi" : "altin"), "kapak-yazi");
      mKy.position.set(0, kapY, 0);
      aglar.push(mKy);
    }
    S_.modeliYaz(aglar);

    const vSus = susler.reduce((t, r) => t + r.vGovde + r.vYazi, 0);
    const oSus = olcum(vSus, susler.some((r) => r.gYazi) ? 1 : 0);
    const oKutu = olcum(kutu.hacim);
    const oKapak = olcum(kapak.hacim, kapak.gYazi ? 1 : 0);
    const o = { kutleG: oSus.kutleG + oKutu.kutleG + oKapak.kutleG, sureSaat: oSus.sureSaat + oKutu.sureSaat + oKapak.sureSaat };
    const boyut = S_.kutu.getSize(new THREE.Vector3());
    const aktif = susler[Math.min(setAktif(), susler.length - 1)];
    SON = {
      set: { Lx, Ly, Hk, cw, ch, sut, sat, W, Wistenen: ortak.W, kutu, kapak, ka, kutuRenk, oSus, oKutu, oKapak, hucreler },
      P: ortak, sus: susler, aktif, olcum: o, boyut,
    };
  }
  bilgiYaz();
  if (!S_.elleOynandi) S_.ortala();

  const den = SON.sus.map((r) => r.denetim);
  const kapali = den.every((d) => d.birlesik.kapali) && (!SON.set || (SON.set.kutu.den.kapali && SON.set.kapak.den.kapali)) &&
    (!SON.ayak || SON.ayak.den.kapali);
  window.__ADJY_YB = {
    hazir: true,
    olcum: SON.olcum,
    olcu: olcuYazi(),
    denetim: {
      kapali,
      kabuk: SON.set ? Math.max(...den.map((d) => d.birlesik.kabuk)) : den[0].birlesik.kabuk,
      govdeKabuk: den[0].govde.kabuk,
      susler: den.map((d) => ({ kapali: d.birlesik.kapali, kabuk: d.birlesik.kabuk })),
      kutu: SON.set ? { kapali: SON.set.kutu.den.kapali, kabuk: SON.set.kutu.den.kabuk } : null,
      kapak: SON.set ? { kapali: SON.set.kapak.den.kapali, kabuk: SON.set.kapak.den.kabuk } : null,
      ayak: SON.ayak ? { kapali: SON.ayak.den.kapali, kabuk: SON.ayak.den.kabuk } : null,
    },
    set: SON.set ? {
      adet: SON.sus.length, aktif: setAktif(),
      kutu: [SON.set.Lx, SON.set.Ly, SON.set.Hk].map((v) => +v.toFixed(1)),
      kapak: [SON.set.ka.w, SON.set.ka.h, KUTU.kapak + KUTU.yazi].map((v) => +v.toFixed(1)),
      susW: SON.set.W,
      olcum: { susler: SON.set.oSus, kutu: SON.set.oKutu, kapak: SON.set.oKapak },
      ozet: SON.sus.map((r, i) => ({ ad: `Süs ${i + 1}`, deger: [SEKIL[r.P.sekil].ad, r.P.isim, r.P.yil, MOTIF_AD[r.P.motif], `${RENK_AD[r.P.renkGovde] || r.P.renkGovde}/${RENK_AD[r.P.renkYazi] || r.P.renkYazi}`].filter((x) => x && x !== "Yok").join(" · ") })),
    } : null,
    aglar: () => SON.sus.flatMap((r) => [r.gGovde, r.gYazi]).filter(Boolean),
    // 2B yerleşim düzenleyicisi: seçili süsün yüzü ve kutuları (mm)
    yerlesim: () => {
      const r = SON && SON.aktif;
      return r ? { w: r.yuzW, h: r.yuzH, kontur: r.kontur, kutular: r.kutular } : null;
    },
  };
}

const RENK_AD = {
  kirmizi: "kırmızı", yesil: "yeşil", beyaz: "beyaz", altin: "altın", gumus: "gümüş", lacivert: "lacivert",
  siyah: "siyah", pembe: "pembe", mavi: "buz mavisi", murdum: "mürdüm", krem: "krem", kahve: "kahve",
};

function olcuYazi() {
  if (SON.set) return `Kutu ${SON.set.Lx.toFixed(0)} × ${SON.set.Ly.toFixed(0)} × ${SON.set.Hk.toFixed(0)} mm · ${SON.sus.length} süs`;
  const r = SON.aktif, b = r.kutu.getSize(new THREE.Vector3());
  const z = SON.P.T + (r.gYazi ? SON.P.H : 0);
  return `${b.x.toFixed(0)} × ${b.y.toFixed(0)} × ${z.toFixed(1)} mm` + (SON.ayak ? ` · ayak ${SON.ayak.Bw} × ${AYAK.D} mm` : "");
}

function bilgiYaz() {
  const { P, olcum: o } = SON;
  const r = SON.aktif;
  const set = SON.set;
  const sb = r.kutu.getSize(new THREE.Vector3());
  el("yb-olcu").textContent = set
    ? `${olcuYazi()} · süs ${sb.x.toFixed(0)} × ${sb.y.toFixed(0)} mm`
    : `${sb.x.toFixed(0)} × ${sb.y.toFixed(0)} mm · ${(P.T + (r.gYazi ? P.H : 0)).toFixed(1)} mm kalınlık` + (SON.ayak ? " · masa ayağıyla" : "");
  const uyarilar = [];
  const kucuk = SON.sus.findIndex((x) => x.gYazi && x.harfBoyu && x.harfBoyu < 4.5);
  if (kucuk >= 0) uyarilar.push(set ? `Süs ${kucuk + 1}: yazı küçük kaldı` : "Yazı küçük kaldı: süsü büyütün ya da yazıyı kısaltın");
  if (!set && !r.P.isim && !r.P.yil && r.P.motif === "yok") uyarilar.push("Yazı yok: süs düz basılır");
  if (SON.sus.some((x) => x.P.motif === "logo") && !LOGO.tuval) uyarilar.push(LOGO.resim ? "Logoda şekil seçilemedi" : "Logonuzu yükleyin; şimdilik baş harf");
  if (set && set.W < set.Wistenen) uyarilar.push(`Kutuya sığsın diye süsler ${set.W} mm`);
  const u = el("yb-uyari");
  u.hidden = !uyarilar.length;
  u.textContent = uyarilar.join(" · ");
  const not = el("yb-yazi-not");
  if (not) {
    not.textContent = r.gYazi && r.harfBoyu && r.harfBoyu < 4.5 ? "Harfler küçük: daha kısa bir yazı ya da daha büyük süs daha net basılır." : "";
    not.classList.toggle("uyari", !!not.textContent);
  }
  const katman = Math.round(P.T / 0.2);
  const satir = [
    ["Şekil", SEKIL[r.P.sekil].ad + (set ? ` (süs ${setAktif() + 1}/${SON.sus.length})` : "")],
    ["Motif", r.P.motif === "logo" ? `Logo: ${LOGO.ad || "yüklenmedi"}` : MOTIF_AD[r.P.motif]],
    ["Süs ölçüsü", `${sb.x.toFixed(1)} × ${sb.y.toFixed(1)} × ${(P.T + (r.gYazi ? P.H : 0)).toFixed(1)} mm`],
    ["Gövde hacmi", `${(r.vGovde / 1000).toFixed(2)} cm³`],
    ["Yazı + çerçeve", `${(r.vYazi / 1000).toFixed(2)} cm³`],
    ["Denetim", SON.sus.map((x, i) => `${set ? `S${i + 1}: ` : ""}${x.denetim.birlesik.kapali ? "kapalı" : "AÇIK"}, ${x.denetim.birlesik.kabuk} kabuk`).join(" · ")],
    ["Renk değişimi", r.gYazi ? `Z = ${P.T.toFixed(2)} mm (${katman + 1}. katman, 0,2 mm)` : "yok"],
    ["En küçük harf", r.gYazi ? `${r.harfBoyu.toFixed(1)} mm` : "—"],
  ];
  if (set) {
    satir.push(
      ["Kutu", `${set.Lx.toFixed(1)} × ${set.Ly.toFixed(1)} × ${set.Hk.toFixed(1)} mm, ${set.sut}×${set.sat} bölme ${set.cw} × ${set.ch} mm · ${set.kutu.den.kapali ? "kapalı" : "AÇIK"}, ${set.kutu.den.kabuk} kabuk`],
      ["Kapak", `${set.ka.w.toFixed(1)} × ${set.ka.h.toFixed(1)} × ${(KUTU.kapak + KUTU.yazi).toFixed(1)} mm · renk değişimi Z = ${KUTU.kapak.toFixed(2)} mm · ${set.kapak.den.kapali ? "kapalı" : "AÇIK"}, ${set.kapak.den.kabuk} kabuk`],
      ["Süsler (tabla)", `${set.oSus.kutleG.toFixed(1)} g · ${sureYaz(set.oSus.sureSaat)}`],
      ["Kutu", `${set.oKutu.kutleG.toFixed(1)} g · ${sureYaz(set.oKutu.sureSaat)}`],
      ["Kapak", `${set.oKapak.kutleG.toFixed(1)} g · ${sureYaz(set.oKapak.sureSaat)}`],
    );
  }
  if (SON.ayak) {
    satir.push(["Masa ayağı", `${SON.ayak.Bw} × ${AYAK.D} × ${SON.ayak.H.toFixed(1)} mm, yuva ${(P.T + P.H + 0.5).toFixed(1)} mm geniş, ${SON.ayak.gom.toFixed(1)} mm derin · ${SON.oAyak.kutleG.toFixed(1)} g · ${SON.ayak.den.kapali ? "kapalı" : "AÇIK"}, ${SON.ayak.den.kabuk} kabuk`]);
  }
  const tl = tablalar();
  if (tl.length > 1) satir.push(["Süs tablası", `${tl.length} tabla (her biri ≤ ${TABLA} mm)`]);
  satir.push(["Filament (PLA)", `${o.kutleG.toFixed(1)} g`], ["Baskı süresi ≈", sureYaz(o.sureSaat)]);
  tabloYaz(el("yb-tablo"), satir);
}

// ---------------------------------------------------------------- ÇIKTILAR
function onEk() {
  if (SON.set) return `SUS_SET${SON.sus.length}_${dosyaAdi(SON.set.ka.yazi || "kutu")}`;
  const P = SON.aktif.P;
  return `SUS_${P.sekil}_${dosyaAdi(P.isim || "yazisiz")}_${Math.round(P.W)}mm`;
}
/**
 * Süslerin baskı tablaları: ızgara, 6 mm aralık, tabla ortalı (tekte
 * yerinde). Hepsi 240 mm'ye sığmazsa süsler birden çok tablaya bölünür
 * (her tabla ayrı STL). [[{ i, x, y }]] döner.
 */
const TABLA = 240;
function tablalar() {
  const l = SON.sus;
  if (l.length === 1) return [[{ i: 0, x: 0, y: 0 }]];
  let bx = 0, by = 0;
  for (const r of l) { bx = Math.max(bx, r.kutu.max.x - r.kutu.min.x); by = Math.max(by, r.kutu.max.y - r.kutu.min.y); }
  const enX = Math.max(1, Math.floor((TABLA + 6) / (bx + 6))); // tablada en çok sütun
  const enY = Math.max(1, Math.floor((TABLA + 6) / (by + 6))); // en çok satır
  const sigar = enX * enY;
  const sonuc = [];
  for (let b = 0; b < l.length; b += sigar) {
    const grup = l.slice(b, b + sigar);
    let sut = Math.min(enX, Math.ceil(Math.sqrt(grup.length)));
    if (Math.ceil(grup.length / sut) > enY) sut = enX;
    const sat = Math.ceil(grup.length / sut);
    sonuc.push(grup.map((r, j) => {
      const c = j % sut, s = Math.floor(j / sut);
      const x = (c - (sut - 1) / 2) * (bx + 6), y = ((sat - 1) / 2 - s) * (by + 6);
      return { i: b + j, x: x - (r.kutu.min.x + r.kutu.max.x) / 2, y: y - (r.kutu.min.y + r.kutu.max.y) / 2 };
    }));
  }
  return sonuc;
}
/** Tabla başına taşınmış geometriler: [[geo]] (boşlar atılır) */
function tasinmis(geos) {
  return tablalar().map((t) => t.map(({ i, x, y }) => {
    if (!geos[i]) return null;
    const k = geos[i].clone();
    k.translate(x, y, 0);
    return k;
  }).filter(Boolean));
}
/** Tablalar ayrı dosya: tek tablada ad aynen, çokta _tabla1, _tabla2… */
function tablaIndir(tablalarGeo, baslik, ad) {
  tablalarGeo.forEach((g, t) => {
    if (!g.length) return;
    const ek = tablalarGeo.length > 1 ? `_tabla${t + 1}` : "";
    indir(stl(g, baslik), ad.replace(/\.stl$/, `${ek}.stl`), "model/stl");
  });
}
el("yb-stl-govde").addEventListener("click", () => {
  if (!SON) return;
  const ad = SON.set ? "govdeler" : `govde_${SON.aktif.P.renkGovde}`;
  tablaIndir(tasinmis(SON.sus.map((r) => r.gGovde)), onEk() + " govde", `${onEk()}_1_${ad}.stl`);
});
el("yb-stl-yazi").addEventListener("click", () => {
  if (!SON || !SON.sus.some((r) => r.gYazi)) return;
  const ad = SON.set ? "yazilar" : `yazi_${SON.aktif.P.renkYazi}`;
  tablaIndir(tasinmis(SON.sus.map((r) => r.gYazi)), onEk() + " yazi", `${onEk()}_2_${ad}.stl`);
});
el("yb-stl-tek").addEventListener("click", () => {
  if (!SON) return;
  const yazi = tasinmis(SON.sus.map((r) => r.gYazi));
  const g = tasinmis(SON.sus.map((r) => r.gGovde)).map((t, i) => t.concat(yazi[i]));
  tablaIndir(g, onEk() + " tek renk", `${onEk()}_tek_parca.stl`);
});
el("yb-stl-ayak").addEventListener("click", () => {
  if (!SON || !SON.ayak) return;
  indir(stl([SON.ayak.geo], onEk() + " ayak"), `${onEk()}_5_masa_ayagi_${SON.P.renkGovde}.stl`, "model/stl");
});
el("yb-stl-kutu").addEventListener("click", () => {
  if (!SON || !SON.set) return;
  indir(stl([SON.set.kutu.geo], onEk() + " kutu"), `${onEk()}_3_kutu_${SON.set.kutuRenk}.stl`, "model/stl");
});
el("yb-stl-kapak").addEventListener("click", () => {
  if (!SON || !SON.set) return;
  indir(stl([SON.set.kapak.geo, SON.set.kapak.gYazi], onEk() + " kapak"), `${onEk()}_4_kapak_${SON.set.kutuRenk}.stl`, "model/stl");
});
el("yb-csv").addEventListener("click", () => {
  if (!SON) return;
  const { olcum: o } = SON;
  const satir = [["Alan", "Deger"]];
  SON.sus.forEach((r, i) => {
    const P = r.P, b = r.kutu.getSize(new THREE.Vector3());
    const on = SON.set ? `Sus${i + 1}_` : "";
    satir.push(
      [on + "Sekil", SEKIL[P.sekil].ad], [on + "Isim", P.isim], [on + "Yil", P.yil],
      [on + "Motif", P.motif === "logo" ? `logo: ${LOGO.ad || "-"}` : MOTIF_AD[P.motif]],
      [on + "Olcu_mm", `${b.x.toFixed(1)} x ${b.y.toFixed(1)} x ${(P.T + (r.gYazi ? P.H : 0)).toFixed(1)}`],
      [on + "Govde_renk", P.renkGovde], [on + "Yazi_renk", P.renkYazi],
    );
  });
  const P = SON.P;
  satir.push(
    ["Yazi_tipi", YAZI_TIPI[P.tip].ad], ["Govde_kalinlik_mm", P.T], ["Yazi_yukseklik_mm", P.H], ["Renk_degisim_Z_mm", P.T],
  );
  if (SON.set) {
    const s = SON.set;
    satir.push(
      ["Kutu_mm", `${s.Lx.toFixed(1)} x ${s.Ly.toFixed(1)} x ${s.Hk.toFixed(1)}`], ["Kutu_renk", s.kutuRenk],
      ["Kapak_mm", `${s.ka.w.toFixed(1)} x ${s.ka.h.toFixed(1)} x ${KUTU.kapak + KUTU.yazi}`], ["Kapak_yazi", `${s.ka.yazi} ${s.ka.alt}`.trim()],
      ["Kapak_renk_degisim_Z_mm", KUTU.kapak],
    );
  }
  satir.push(["Kutle_g_PLA", o.kutleG.toFixed(1)], ["Sure_sa", o.sureSaat.toFixed(2)]);
  indir(csv(satir), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

// ---------------------------------------------------------------- HAZIR SÜSLER
const OGE = (sekil, isim, yil, motif, renkGovde, renkYazi) => ({ sekil, isim, yil, motif, renkGovde, renkYazi, ...OGE_VARSAYILAN });
const TEK = { "yb-set": false, ...YER_SIFIR };
const SETP = (ogeler, ek) => ({
  "yb-set": true, "yb-set-adet": ogeler.length, "yb-set-aktif": 0, "yb-set-veri": JSON.stringify(ogeler),
  "yb-yazi-tipi": "modern", "yb-boyut": 80, "yb-kenar": true, "yb-aski": "halka",
  "yb-kutu-renk": "yesil", "yb-kapak-yazi": "MUTLU YILLAR", "yb-kapak-alt": "2027", ...ek,
});
const MADALYON = { ...TEK, "yb-sekil": "madalyon", "yb-motif": "kar", "yb-isim": "ELİF & MERT", "yb-yil": "2027", "yb-yazi-tipi": "modern", "yb-boyut": 80, "yb-kenar": true, "yb-aski": "halka" };
const HAZIR = {
  madalyon: { ...MADALYON, "yb-renk-govde": "yesil", "yb-renk-yazi": "altin" },
  madalyonK: { ...MADALYON, "yb-renk-govde": "kirmizi", "yb-renk-yazi": "krem" },
  kutup: { ...TEK, "yb-sekil": "yildiz8", "yb-motif": "yok", "yb-isim": "AİLEMİZ", "yb-yil": "2027", "yb-yazi-tipi": "modern", "yb-boyut": 95, "yb-renk-govde": "lacivert", "yb-renk-yazi": "krem", "yb-kenar": true, "yb-aski": "halka" },
  can: { ...TEK, "yb-sekil": "can", "yb-motif": "yok", "yb-isim": "DEFNE", "yb-yil": "2027", "yb-yazi-tipi": "modern", "yb-boyut": 85, "yb-renk-govde": "kirmizi", "yb-renk-yazi": "altin", "yb-kenar": true, "yb-aski": "halka" },
  pati: { ...TEK, "yb-sekil": "rozet", "yb-motif": "pati", "yb-isim": "PATİ • 2027", "yb-yil": "", "yb-yazi-tipi": "modern", "yb-boyut": 85, "yb-renk-govde": "kahve", "yb-renk-yazi": "beyaz", "yb-kenar": true, "yb-aski": "halka" },
  aile4: SETP([
    OGE("madalyon", "ELİF & MERT", "2027", "kar", "yesil", "altin"),
    OGE("yildiz8", "AİLEMİZ", "2027", "yok", "lacivert", "krem"),
    OGE("can", "DEFNE", "2027", "yok", "kirmizi", "altin"),
    OGE("rozet", "PATİ • 2027", "", "pati", "kahve", "beyaz"),
  ]),
  cift2: SETP([
    OGE("madalyon", "ELİF", "2027", "kar", "murdum", "altin"),
    OGE("madalyon", "MERT", "2027", "kar", "murdum", "altin"),
  ], { "yb-kutu-renk": "murdum", "yb-boyut": 90 }),
  kurumsal4: SETP([0, 1, 2, 3].map(() => OGE("madalyon", "FİRMA ADI", "2027", "logo", "lacivert", "krem")), { "yb-kutu-renk": "lacivert" }),
  aile: { ...TEK, "yb-sekil": "kemer", "yb-motif": "kar", "yb-isim": "Yılmaz Ailesi", "yb-yil": "2027", "yb-yazi-tipi": "elyazisi", "yb-boyut": 95, "yb-renk-govde": "kirmizi", "yb-renk-yazi": "altin", "yb-kenar": true, "yb-aski": "halka" },
  bebek: { ...TEK, "yb-sekil": "yildiz", "yb-motif": "yok", "yb-isim": "Defne", "yb-yil": "İlk yılbaşım", "yb-yazi-tipi": "yuvarlak", "yb-boyut": 90, "yb-renk-govde": "beyaz", "yb-renk-yazi": "pembe", "yb-kenar": true, "yb-aski": "halka" },
  cam: { ...TEK, "yb-sekil": "agac", "yb-motif": "yildiz", "yb-isim": "Mutlu Yıllar", "yb-yil": "2027", "yb-yazi-tipi": "yuvarlak", "yb-boyut": 85, "yb-renk-govde": "yesil", "yb-renk-yazi": "altin", "yb-kenar": false, "yb-aski": "halka" },
  ask: { ...TEK, "yb-sekil": "kalp", "yb-motif": "yok", "yb-isim": "Ece & Can", "yb-yil": "2027", "yb-yazi-tipi": "elyazisi", "yb-boyut": 80, "yb-renk-govde": "kirmizi", "yb-renk-yazi": "beyaz", "yb-kenar": true, "yb-aski": "halka" },
  geyik: { ...TEK, "yb-sekil": "top", "yb-motif": "geyik", "yb-isim": "Kuzey", "yb-yil": "2027", "yb-yazi-tipi": "modern", "yb-boyut": 80, "yb-renk-govde": "lacivert", "yb-renk-yazi": "gumus", "yb-kenar": true, "yb-aski": "halka" },
  hediye: { ...TEK, "yb-sekil": "can", "yb-motif": "hediye", "yb-isim": "Mutlu Yıllar", "yb-yil": "2027", "yb-yazi-tipi": "yuvarlak", "yb-boyut": 90, "yb-renk-govde": "yesil", "yb-renk-yazi": "altin", "yb-kenar": true, "yb-aski": "halka" },
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    alanlariYaz(HAZIR[b.dataset.hazir] || {});
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
  });
});

// Set kipinde süse tıklayınca o süs seçilir (alanlar onu gösterir)
{
  const isin = new THREE.Raycaster();
  let bas = null;
  el("yb-tuval").addEventListener("pointerdown", (e) => { bas = [e.clientX, e.clientY]; });
  el("yb-tuval").addEventListener("pointerup", (e) => {
    if (!SON || !SON.set || !bas || Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 5) return;
    const r = e.currentTarget.getBoundingClientRect();
    isin.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), S_.kamera);
    const h = isin.intersectObjects(S_.model.children, true).find((x) => x.object.userData.oge !== undefined);
    if (h && h.object.userData.oge !== setAktif()) alanlariYaz({ "yb-set-aktif": h.object.userData.oge });
  });
}

// İsim sayacı
function sayac() {
  const s = el("yb-isim-sayac");
  if (s) s.textContent = `${el("yb-isim").value.length}/16`;
}

const ALAN_OGE = Object.fromEntries(Object.entries(OGE_ALAN).map(([k, id]) => [id, k]));
formBagla((t) => {
  if (t && t.id === "yb-isim") sayac();
  if (t && t.id === "yb-motif") logoSatiri();
  if (t && LOGO.resim && ["yb-logo-ters", "yb-logo-esik"].includes(t.id)) {
    logoEsikle();
    logoNot();
  }
  // Set: süs alanı değişince seçili süse yazılır; seçim değişince alanlar o süsü gösterir
  if (t && ALAN_OGE[t.id] && setAcik() && !setYukleniyor) {
    const l = setTamamla(setListe());
    l[setAktif()][ALAN_OGE[t.id]] = t.value;
    setYaz(l);
  }
  if (t && ["yb-set", "yb-set-adet", "yb-set-aktif", "yb-set-veri"].includes(t.id)) {
    if (setAcik() && !setYukleniyor) setAktifYukle();
    setGorunum();
    if (t.id !== "yb-set-aktif") S_.elleOynandi = false;
  }
  if (t && t.closest && !t.closest("[data-hazir]") && ["yb-sekil", "yb-isim", "yb-yil", "yb-motif"].includes(t.id)) {
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.remove("on"));
  }
  if (t && ["yb-sekil", "yb-boyut", "yb-aski"].includes(t.id) && !setAcik()) S_.elleOynandi = false;
  S_.yenile?.();
});
sayac();
logoSatiri();
setGorunum();

await geoHazir();
// Yazı tipleri inmeden kurma (yedek yazı tipiyle süs çıkmasın); inince yeniden
if (document.fonts) {
  const yukle = Object.values(YAZI_TIPI).map((t) => document.fonts.load(`${t.agirlik} 40px ${t.aile}`, "ĞğŞşİıÖöÜüÇç2027•&"));
  await Promise.race([Promise.allSettled(yukle), new Promise((r) => setTimeout(r, 3000))]);
  document.fonts.addEventListener?.("loadingdone", () => { YAZI_SURUM++; S_.yenile?.(); });
}
S_.dongu(kur);
