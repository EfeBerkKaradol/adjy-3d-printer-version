/* ==========================================================================
   YILBAŞI HEDİYE KUTUSU

   Parçalar (hepsi ayrı basılır, desteksiz, her biri ≤ 236 mm):
     kutu     → bölmeli gövde: 2, 4 ya da 6 bölme; iç derinlik 30 mm.
                Bölme duvarları kapağın dudağının altında biter.
     yastık   → her bölmeye bir iç yastık (krem): üstünde süsün biçiminde
                1,8 mm cep, iki yanında parmak oyuğu. Süs cebe yatar.
     kapak    → düz levha + kutunun ağzına giren dudak. Menteşeli: arkada
                beşli menteşe (kutu-kapak-kutu-kapak-kutu), 1,75 mm
                filament pim. Geçme: dudak sıkı oturur, menteşe yok.
                Kapak yüzü tablaya yatarak basılır (dudak ve menteşe yukarı).
     süsler   → isimli süsler (gövde + kabartma yazı, iki renk); biçim,
                yazı, motif, renk ve yerleşim her süste ayrı.
     plaka    → kutunun önüne konan kabartma isim plakası (iki satır).

   Süs kodu isimli-yilbasi-susu aracından taşındı (bağımlılık yok).
   Süsler bölmeye sığmazsa küçülür (kutu ≤ 236 mm).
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
// Süs başına değişen alanlar: her süs kendi değerlerini #hk-veri'de (JSON)
// taşır; form alanları o an seçili süsü gösterir ve değişince ona yazar.
const OGE_ALAN = {
  sekil: "hk-sekil", isim: "hk-isim", yil: "hk-yil", motif: "hk-motif",
  renkGovde: "hk-renk-govde", renkYazi: "hk-renk-yazi",
  mx: "hk-motif-x", my: "hk-motif-y", ms: "hk-motif-s",
  ix: "hk-isim-x", iy: "hk-isim-y", is: "hk-isim-s",
  yx: "hk-yil-x", yy: "hk-yil-y", ys: "hk-yil-s",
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
    sekil: SEKIL[o.sekil] ? o.sekil : "madalyon",
    isim: String(o.isim ?? "").trim().slice(0, 16),
    yil: String(o.yil ?? "").trim().slice(0, 12),
    motif: MOTIFLER.includes(o.motif) ? o.motif : "yok",
    renkGovde: RENK[o.renkGovde] !== undefined ? o.renkGovde : "kirmizi",
    renkYazi: RENK[o.renkYazi] !== undefined ? o.renkYazi : "altin",
    mx: sayiS(o.mx, 0, -50, 50), my: sayiS(o.my, 0, -50, 50), ms: sayiS(o.ms, 100, 40, 200) / 100,
    ix: sayiS(o.ix, 0, -50, 50), iy: sayiS(o.iy, 0, -50, 50), is: sayiS(o.is, 100, 40, 200) / 100,
    yx: sayiS(o.yx, 0, -50, 50), yy: sayiS(o.yy, 0, -50, 50), ys: sayiS(o.ys, 100, 40, 200) / 100,
  };
}
// Süsün baskı ölçüleri sabit: gövde 3,6 mm, yazı 1,2 mm, çerçeve 2 mm, askı halkası
const SUS = { T: 3.6, H: 1.2, kenarG: 2, delik: 4, px: 10 };
/** Süsün bütün ölçüleri: süs alanları (oge ya da form) + ortak ayarlar */
function oku(oge) {
  return {
    ...ogeDuzelt(oge || ogeFormdan()),
    W: clamp(sayi("hk-boyut", 80), 50, 100),
    T: SUS.T, H: SUS.H, kenarG: SUS.kenarG, delik: SUS.delik, px: SUS.px,
    tip: YAZI_TIPI[el("hk-yazi-tipi").value] ? el("hk-yazi-tipi").value : "modern",
    kenar: true,
    aski: "halka",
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
  const esik = clamp(otsu + (sayi("hk-logo-esik", 50) - 50) * 2.4, 8, 247);
  const ters = el("hk-logo-ters").checked;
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
  const not = el("hk-logo-not");
  if (!not) return;
  not.textContent = !LOGO.resim
    ? "Sade, tek renkli logo en iyi sonucu verir."
    : LOGO.tuval ? `${LOGO.ad}: hazır.` : "Bu görselde şekil seçilemedi: ayrıntıyı değiştirin.";
}
el("hk-logo").addEventListener("change", () => {
  const f = el("hk-logo").files && el("hk-logo").files[0];
  if (!f) return;
  const url = URL.createObjectURL(f);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    LOGO.resim = img;
    LOGO.ad = f.name || "logo";
    logoEsikle();
    logoNot();
    if (el("hk-motif").value !== "logo") alanlariYaz({ "hk-motif": "logo" });
    logoSatiri();
    S_.yenile?.();
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    LOGO.resim = null;
    LOGO.tuval = null;
    el("hk-logo-not").textContent = "Görsel okunamadı: PNG, JPG ya da SVG yükleyin.";
    S_.yenile?.();
  };
  img.src = url;
});
function logoSatiri() {
  const logo = el("hk-motif").value === "logo";
  el("hk-logo-satir").hidden = !logo;
  el("hk-esik-satir").hidden = !logo || !LOGO.resim;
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
  // Yastık cebi: gövdenin dış hattı (delikler dolu) + 0,5 mm boşluk
  let cep;
  {
    const l = alanKonturu(alfaOku(govde), govde.w, govde.h, govde.pxMm, 0.03, 0.2);
    const cs = k(new G.CS(l.map((d) => d.map((v) => [v.x, v.y])), "EvenOdd"));
    cep = k(k(cs.offset(KUTU.cepB + 2.5, "Round", 2, 16)).offset(-2.5, "Round", 2, 16)).toPolygons();
  }
  const mGovde = maskeKatisi(k, govde, P.T, 0, P.kenar && !iceride ? 0 : 0.6, 3);
  const mYazi = maskeDoluMu(yazi) ? maskeKatisi(k, yazi, P.H, P.T, Math.min(0.4, P.H * 0.4), 2) : null;
  const gGovde = duzGeometri(mGovde);
  const gYazi = mYazi ? duzGeometri(mYazi) : null;
  // Denetim: gövde tek kabuk; gövde + yazı birlikte de tek kabuk (yazı gövdeye oturur)
  const denetim = { govde: G.denetle(mGovde), birlesik: G.denetle(mYazi ? k(mGovde.add(mYazi)) : mGovde) };
  k.temizle([]);
  gGovde.computeBoundingBox();
  return {
    P, S, gGovde, gYazi, cep, vGovde: hacim(gGovde), vYazi: hacim(gYazi), denetim,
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
  if (!ONBELLEK.has(a)) ONBELLEK.set(a, Object.assign(susKur(P), { anahtar: a }));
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

// ---------------------------------------------------------------- SÜS LİSTESİ
const IZGARA = { 2: [2, 1], 4: [2, 2], 6: [3, 2] };
const adet = () => (IZGARA[el("hk-adet")?.value] ? +el("hk-adet").value : 4);
const aktif = () => clamp(parseInt(el("hk-aktif")?.value, 10) || 0, 0, adet() - 1);

function liste() {
  try {
    const v = JSON.parse(el("hk-veri").value || "[]");
    return Array.isArray(v) ? v.filter((o) => o && typeof o === "object") : [];
  } catch {
    return [];
  }
}
function listeYaz(l) {
  el("hk-veri").value = JSON.stringify(l);
}
/** Liste süs sayısına tamamlanır (eksik süs, sondakinin kopyası); fazlası saklı kalır */
function tamamla(l) {
  const kaynak = l.length ? l[l.length - 1] : ogeFormdan();
  while (l.length < adet()) l.push({ ...kaynak });
  return l;
}
let yukleniyor = false;
/** Seçili süsün değerlerini form alanlarına yaz */
function aktifYukle() {
  const l = tamamla(liste());
  listeYaz(l);
  const o = l[aktif()];
  const d = {};
  for (const [k, id] of Object.entries(OGE_ALAN)) d[id] = o[k] ?? OGE_VARSAYILAN[k] ?? "";
  yukleniyor = true;
  try {
    alanlariYaz(d);
  } finally {
    yukleniyor = false;
  }
  logoSatiri();
  sayac();
}
function gorunum() {
  const n = adet();
  document.querySelectorAll('[data-secim="hk-aktif"] [data-v]').forEach((b) => { b.hidden = +b.dataset.v >= n; });
}

// ---------------------------------------------------------------- KUTU ÖLÇÜLERİ
/*
 * Kutu Z = 0'da, önü −Y. Bölmeler eşit: en büyük süsün kutusu + PAY.
 * Bölme duvarları Z_BOLME'de biter; üstte kapağın dudağı kutunun ağzına
 * girer. Menteşe ekseni arka duvarın dışında, kapak üst yüzüyle aynı
 * hizada biten kulaklar (kapak ters basılınca kulaklar tablaya oturur).
 */
const KUTU = {
  duvar: 2.4, taban: 1.6, ara: 1.6, kose: 4, hucreR: 2,
  ic: 30, // iç derinlik
  kapak: 2.4, dudak: 3, dudakK: 1.6, dudakB: 0.4, dudakBGecme: 0.25, bolmePay: 1.2,
  yastik: 10, yastikB: 0.4, cep: 1.8, cepB: 0.5, kenar: 3.5, oyukR: 4.5,
  enCok: 236,
  mR: 3.5, mBos: 0.6, mAra: 0.6, pim: 2.0, aci: 100,
};
const HB = KUTU.taban + KUTU.ic;
const Z_BOLME = HB - KUTU.dudak - KUTU.bolmePay;
const PAY = KUTU.cepB + KUTU.kenar + KUTU.yastikB; // süsün kutusundan bölme duvarına
const PLAKA = { h: 38, kal: 2.4, yazi: 1.0 };

function kutuOlcu(bx, by, sut, sat, mentese) {
  const cw = +(bx + 2 * PAY).toFixed(1), ch = +(by + 2 * PAY).toFixed(1);
  const Lx = +(sut * cw + (sut - 1) * KUTU.ara + 2 * KUTU.duvar).toFixed(2);
  const Ly = +(sat * ch + (sat - 1) * KUTU.ara + 2 * KUTU.duvar).toFixed(2);
  return { cw, ch, Lx, Ly, arka: mentese ? KUTU.mBos + 2 * KUTU.mR : 0 };
}

/** Süs boyunun tahmini (askı dahil): bölmeye sığacak genişliği seçmek için */
function susBoyTahmini(P, S, W) {
  return W * (S.ust - S.alt) + P.delik + 3;
}

// ---------------------------------------------------------------- GEOMETRİ YARDIMCILARI
function yuvarlakCS(k, w, h, r) {
  r = Math.max(0.2, Math.min(r, w / 2 - 0.05, h / 2 - 0.05));
  return k(k(G.CS.square([w - 2 * r, h - 2 * r], true)).offset(r, "Round", 2, 24));
}
/** Dışbükey zarf (saat yönü tersine) */
function zarf2(p) {
  p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cap = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const alt = [], ust = [];
  for (const q of p) {
    while (alt.length >= 2 && cap(alt[alt.length - 2], alt[alt.length - 1], q) <= 0) alt.pop();
    alt.push(q);
  }
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (ust.length >= 2 && cap(ust[ust.length - 2], ust[ust.length - 1], q) <= 0) ust.pop();
    ust.push(q);
  }
  return alt.slice(0, -1).concat(ust.slice(0, -1));
}
const daire = (cx, cy, r, n = 40) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i * 2 * Math.PI) / n), cy + r * Math.sin((i * 2 * Math.PI) / n)]);
/** (y, z) profili X boyunca [x0, x1] arasında katı */
function xProfil(k, poly, x0, x1) {
  const cs = k(new G.CS([poly], "Positive"));
  return k(k(k(cs.extrude(x1 - x0)).rotate([90, 0, 90])).translate([x0, 0, 0]));
}
/** Kapalı ağın yüzey alanı (mm²) */
function alan(geo) {
  if (!geo) return 0;
  const p = geo.attributes.position, idx = geo.index, n = idx ? idx.count : p.count;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let s = 0;
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, idx ? idx.getX(i) : i);
    b.fromBufferAttribute(p, idx ? idx.getX(i + 1) : i + 1);
    c.fromBufferAttribute(p, idx ? idx.getX(i + 2) : i + 2);
    s += b.sub(a).cross(c.sub(a)).length() / 2;
  }
  return s;
}
/** Dilimleyicide basılan hacim: 0,9 mm kabuk dolu, içi %15 dolgu */
function etkinHacim(V, A) {
  const kabuk = 0.9 * A;
  return V <= kabuk ? V : kabuk + (V - kabuk) * 0.15;
}

// ---------------------------------------------------------------- MENTEŞE
/** Eksen (ya, za) X boyunca; beş kulak: kutu, kapak, kutu, kapak, kutu */
function menteseYeri(Lx, Ly) {
  const ya = Ly / 2 + KUTU.mBos + KUTU.mR, za = HB + KUTU.kapak - KUTU.mR;
  const Lh = clamp(Math.round(Lx * 0.55), 60, 140);
  const n = 5, seg = (Lh - (n - 1) * KUTU.mAra) / n;
  const kulak = [];
  for (let i = 0; i < n; i++) {
    const x0 = -Lh / 2 + i * (seg + KUTU.mAra);
    kulak.push({ x0, x1: x0 + seg, kutu: i % 2 === 0 });
  }
  return { ya, za, Lh, kulak };
}

/** Bölmeli kutu: o = { Lx, Ly, cw, ch, hucreler: [[x, y]], mentese } */
function kutuKur(o) {
  const k = izleyici();
  const { Lx, Ly, cw, ch, hucreler } = o;
  const D = KUTU.duvar;
  let g = k(yuvarlakCS(k, Lx, Ly, KUTU.kose).extrude(HB));
  const oyuk = hucreler.map(([x, y]) => k(k(yuvarlakCS(k, cw, ch, KUTU.hucreR).extrude(HB)).translate([x, y, KUTU.taban])));
  // Bölme duvarlarının üstü: kapağın dudağı girsin
  oyuk.push(k(k(yuvarlakCS(k, Lx - 2 * D, Ly - 2 * D, KUTU.kose - D).extrude(HB)).translate([0, 0, Z_BOLME])));
  g = k(g.subtract(k(G.M.union(oyuk))));
  if (o.mentese) {
    const { ya, za, Lh, kulak } = menteseYeri(Lx, Ly);
    const R = KUTU.mR, s2 = Math.SQRT2;
    // Kulak: daire + altında 45° destek (duvara iner); kapağın yanından 0,6 mm uzak
    const prof = zarf2([...daire(ya, za, R), [ya, za - R * s2], [Ly / 2 - 1, za - R * s2 - (ya - Ly / 2 + 1)], [Ly / 2 - 1, HB - 1.5]]);
    const kesik = k(k(G.M.cube([Lx + 20, 20, 20])).translate([-(Lx + 20) / 2, Ly / 2 + KUTU.mBos - 20, HB]));
    const kulaklar = kulak.filter((q) => q.kutu).map((q) => xProfil(k, prof, q.x0, q.x1));
    const kk = k(k(G.M.union(kulaklar)).subtract(kesik));
    // Pim deliği: damla kesit, ucu yukarı (kutu dik basılır)
    const delik = zarf2([...daire(ya, za, KUTU.pim / 2, 24), [ya, za + (KUTU.pim / 2) * s2]]);
    g = k(k(g.add(kk)).subtract(xProfil(k, delik, -Lh / 2 - 2, Lh / 2 + 2)));
  }
  const geo = duzGeometri(g);
  const sonuc = { geo, hacim: g.volume(), alan: alan(geo), den: G.denetle(g) };
  k.temizle([]);
  return sonuc;
}

/** Kapak (kapalı konumda, kutunun üstünde): levha + dudak (+ menteşe kulakları) */
function kapakKur(o) {
  const k = izleyici();
  const { Lx, Ly } = o;
  const D = KUTU.duvar, b = o.mentese ? KUTU.dudakB : KUTU.dudakBGecme;
  const parca = [k(k(yuvarlakCS(k, Lx, Ly, KUTU.kose).extrude(KUTU.kapak)).translate([0, 0, HB]))];
  const dw = Lx - 2 * D - 2 * b, dh = Ly - 2 * D - 2 * b;
  const rIc = Math.max(0.6, KUTU.kose - D - b);
  const halka = k(yuvarlakCS(k, dw, dh, rIc).subtract(yuvarlakCS(k, dw - 2 * KUTU.dudakK, dh - 2 * KUTU.dudakK, Math.max(0.3, rIc - KUTU.dudakK))));
  parca.push(k(k(halka.extrude(KUTU.dudak + 0.02)).translate([0, 0, HB - KUTU.dudak])));
  let pim = null;
  if (o.mentese) {
    const { ya, za, Lh, kulak } = menteseYeri(Lx, Ly);
    const R = KUTU.mR, s2 = Math.SQRT2, ust = HB + KUTU.kapak;
    // Kulak üstü kapak yüzüyle bir: ters basılınca tablaya oturur, altı dik
    // Levhaya bağlantı ayrı dikdörtgen: kutunun arka duvarına (Z < HB) inmez
    const prof = zarf2([...daire(ya, za, R), [ya - R, ust], [ya + R, ust]]);
    const bag = [[Ly / 2 - 0.5, HB], [ya, HB], [ya, ust], [Ly / 2 - 0.5, ust]];
    for (const q of kulak) if (!q.kutu) parca.push(xProfil(k, prof, q.x0, q.x1), xProfil(k, bag, q.x0, q.x1));
    // Damla deliğin ucu aşağı (kapak ters basılınca yukarı bakar)
    pim = xProfil(k, zarf2([...daire(ya, za, KUTU.pim / 2, 24), [ya, za - (KUTU.pim / 2) * s2]]), -Lh / 2 - 2, Lh / 2 + 2);
  }
  let g = k(G.M.union(parca));
  if (pim) g = k(g.subtract(pim));
  const geo = duzGeometri(g);
  const sonuc = { geo, hacim: g.volume(), alan: alan(geo), den: G.denetle(g) };
  k.temizle([]);
  return sonuc;
}

/** İç yastık: bölmeyi doldurur; üstte süsün cebi ve iki parmak oyuğu. Yerel orijin ortada, Z = 0 tabanı */
function yastikKur(o, r) {
  const k = izleyici();
  const w = o.cw - 2 * KUTU.yastikB, h = o.ch - 2 * KUTU.yastikB;
  let g = k(yuvarlakCS(k, w, h, KUTU.hucreR - KUTU.yastikB).extrude(KUTU.yastik));
  const cx = (r.kutu.min.x + r.kutu.max.x) / 2, cy = (r.kutu.min.y + r.kutu.max.y) / 2;
  const bx = r.kutu.max.x - r.kutu.min.x;
  const z0 = KUTU.yastik - KUTU.cep;
  const oy = [k(k(k(k(new G.CS(r.cep, "Positive")).translate([-cx, -cy])).extrude(KUTU.cep + 1)).translate([0, 0, z0]))];
  for (const s of [-1, 1]) {
    oy.push(k(k(G.M.cylinder(KUTU.cep + 3, KUTU.oyukR, KUTU.oyukR, 40)).translate([s * (bx / 2 - 1.5), 0, z0 - 1.5])));
  }
  g = k(g.subtract(k(G.M.union(oy))));
  const geo = duzGeometri(g);
  const sonuc = { geo, hacim: g.volume(), alan: alan(geo), den: G.denetle(g), w, h };
  k.temizle([]);
  return sonuc;
}

/** İsim plakası: levha + kabarık çerçeve ve iki satır yazı */
function plakaKur(o, P) {
  const k = izleyici();
  const { w, h } = o;
  const levha = k(yuvarlakCS(k, w, h, 4).extrude(PLAKA.kal));
  const tip = YAZI_TIPI[P.tip];
  let harf = Infinity;
  const m = maske(w, h, 10, (c) => {
    const p = 2.6, bw = 1.6;
    c.lineWidth = bw;
    c.beginPath();
    c.roundRect(-w / 2 + p + bw / 2, -h / 2 + p + bw / 2, w - 2 * p - bw, h - 2 * p - bw, 3);
    c.stroke();
    const s1 = o.s1, s2 = o.s2;
    const yw = w - 2 * (p + bw + 4);
    if (s1 && s2) {
      harf = Math.min(yaziSigdir(c, s1, [0, h * 0.13, yw, h * 0.24], tip, 0.45), yaziSigdir(c, s2, [0, -h * 0.17, yw * 0.7, h * 0.2], tip, 0.45));
    } else if (s1 || s2) {
      harf = yaziSigdir(c, s1 || s2, [0, 0, yw, h * 0.3], tip, 0.45);
    }
  });
  const mYazi = maskeDoluMu(m) ? maskeKatisi(k, m, PLAKA.yazi, PLAKA.kal, 0.3, 2) : null;
  const gLevha = duzGeometri(levha);
  const gYazi = mYazi ? duzGeometri(mYazi) : null;
  const sonuc = {
    geo: gLevha, gYazi, w, h, harf: Number.isFinite(harf) ? harf : 0,
    hacim: levha.volume(), hacimYazi: mYazi ? mYazi.volume() : 0, alan: alan(gLevha) + alan(gYazi),
    den: G.denetle(mYazi ? k(levha.add(mYazi)) : levha),
  };
  k.temizle([]);
  return sonuc;
}

/** Anahtarlı önbellek: anahtar değişince eski geometri atılır */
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
const kutuAl = tekKayit(), kapakAl = tekKayit(), plakaAl = tekKayit();
const YASTIK = new Map();
function yastikAl(o, r, i, kullanilan) {
  const a = JSON.stringify([o.cw, o.ch, r.anahtar]);
  kullanilan.add(a);
  if (!YASTIK.has(a)) YASTIK.set(a, yastikKur(o, r));
  return YASTIK.get(a);
}
function yastikBuda(kullanilan) {
  for (const [a, r] of [...YASTIK]) {
    if (kullanilan.has(a)) continue;
    r.geo.dispose?.();
    YASTIK.delete(a);
  }
}

// ---------------------------------------------------------------- KUR
const S_ = sahneKur({ tuval: el("hk-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.12, -0.78, 0.95);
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
    m.userData.oge = i;
  }
  return l;
}
const renkAl = (id, yedek) => (RENK[el(id)?.value] !== undefined ? el(id).value : yedek);

/** Kapağın açık konumu: menteşe ekseni çevresinde (ön yukarı kalkar) */
function kapakMatrisi(K, aci) {
  const { ya, za } = menteseYeri(K.Lx, K.Ly);
  return new THREE.Matrix4().makeTranslation(0, ya, za)
    .multiply(new THREE.Matrix4().makeRotationX(-(aci * Math.PI) / 180))
    .multiply(new THREE.Matrix4().makeTranslation(0, -ya, -za));
}

function kur() {
  const kullanilan = new Set();
  const ortak = oku();
  const n = adet();
  const [sut, sat] = IZGARA[n];
  const mentese = el("hk-kapak").value !== "gecme";
  const Pler0 = tamamla(liste()).slice(0, n).map((o) => oku(o));

  // Süs genişliği: müşterinin seçtiği; kutu 236 mm'yi aşarsa küçülür
  const arka = mentese ? KUTU.mBos + 2 * KUTU.mR : 0;
  const enX = (KUTU.enCok - 2 * KUTU.duvar - (sut - 1) * KUTU.ara) / sut - 2 * PAY;
  const enY = (KUTU.enCok - arka - 2 * KUTU.duvar - (sat - 1) * KUTU.ara) / sat - 2 * PAY;
  let W = ortak.W;
  for (const P of Pler0) {
    const S = SEKIL[P.sekil];
    while (W > 45 && (W + 1 > enX || susBoyTahmini(P, S, W) > enY)) W -= 1;
  }
  let susler, K, bx, by;
  for (;;) {
    susler = Pler0.map((P) => susAl({ ...P, W }, kullanilan));
    bx = 0;
    by = 0;
    for (const r of susler) {
      bx = Math.max(bx, r.kutu.max.x - r.kutu.min.x);
      by = Math.max(by, r.kutu.max.y - r.kutu.min.y);
    }
    K = kutuOlcu(bx, by, sut, sat, mentese);
    if ((K.Lx <= KUTU.enCok && K.Ly + K.arka <= KUTU.enCok) || W <= 45) break;
    W = Math.max(45, W - 2);
  }
  budama(kullanilan);
  const hucreler = [];
  for (let j = 0; j < sat; j++) {
    for (let i = 0; i < sut; i++) {
      hucreler.push([
        +(-K.Lx / 2 + KUTU.duvar + K.cw / 2 + i * (K.cw + KUTU.ara)).toFixed(2),
        +(K.Ly / 2 - KUTU.duvar - K.ch / 2 - j * (K.ch + KUTU.ara)).toFixed(2),
      ]);
    }
  }
  const ko = { Lx: K.Lx, Ly: K.Ly, cw: K.cw, ch: K.ch, hucreler, mentese };
  const kutu = kutuAl(JSON.stringify(["kutu", ko]), () => kutuKur(ko));
  const kapak = kapakAl(JSON.stringify(["kapak", K.Lx, K.Ly, mentese]), () => kapakKur(ko));
  const yk = new Set();
  const yastiklar = susler.map((r, i) => yastikAl(K, r, i, yk));
  yastikBuda(yk);
  const po = {
    w: +clamp(Math.round(K.Lx * 0.55), 96, 140).toFixed(0), h: PLAKA.h,
    s1: el("hk-plaka-1").value.trim().slice(0, 22), s2: el("hk-plaka-2").value.trim().slice(0, 16),
  };
  const plaka = plakaAl(JSON.stringify(["plaka", po, ortak.tip, YAZI_SURUM]), () => plakaKur(po, ortak));

  const renk = {
    kutu: renkAl("hk-kutu-renk", "yesil"), yastik: renkAl("hk-yastik-renk", "krem"),
    plaka: renkAl("hk-plaka-renk", "yesil"), plakaYazi: renkAl("hk-plaka-yazi-renk", "altin"),
  };

  // Sahne: kutu, yastıklar, süsler cebinde, kapak açık, plaka önde
  const aglar = [ag(kutu.geo, malz(renk.kutu), "kutu")];
  const zSus = KUTU.taban + KUTU.yastik - KUTU.cep;
  const yerler = [];
  susler.forEach((r, i) => {
    const [x, y] = hucreler[i];
    const cx = (r.kutu.min.x + r.kutu.max.x) / 2, cy = (r.kutu.min.y + r.kutu.max.y) / 2;
    const my = ag(yastiklar[i].geo, malz(renk.yastik), "yastik");
    my.position.set(x, y, KUTU.taban);
    my.userData.oge = i;
    aglar.push(my, ...susAglari(r, i, x - cx, y - cy, zSus));
    yerler.push({ x: x - cx, y: y - cy, z: zSus });
  });
  const Mk = kapakMatrisi(K, KUTU.aci);
  const mKap = ag(kapak.geo.clone().applyMatrix4(Mk), malz(renk.kutu), "kapak");
  aglar.push(mKap);
  const plY = -K.Ly / 2 - 16 - po.h / 2;
  const mPl = ag(plaka.geo, malz(renk.plaka), "plaka");
  mPl.position.set(0, plY, 0);
  aglar.push(mPl);
  if (plaka.gYazi) {
    const mPy = ag(plaka.gYazi, malz(renk.plakaYazi), "plaka-yazi");
    mPy.position.set(0, plY, 0);
    aglar.push(mPy);
  }
  S_.modeliYaz(aglar);

  // Ölçüm: parça başına dilimleyicide basılan hacim
  const susV = susler.reduce((t, r) => t + etkinHacim(r.vGovde + r.vYazi, alan(r.gGovde) + alan(r.gYazi)), 0);
  const tlSus = tablalar(susler.map((r) => r.kutu.getSize(new THREE.Vector3())));
  const tlYastik = tablalar(yastiklar.map((y) => ({ x: y.w, y: y.h })));
  const oSus = olcum(susV, tlSus.length);
  oSus.sureSaat += (tlSus.length - 1) * 0.15;
  const oKutu = olcum(etkinHacim(kutu.hacim, kutu.alan));
  const oKapak = olcum(etkinHacim(kapak.hacim, kapak.alan));
  const oYastik = olcum(yastiklar.reduce((t, y) => t + etkinHacim(y.hacim, y.alan), 0));
  oYastik.sureSaat += (tlYastik.length - 1) * 0.15;
  const oPlaka = olcum(etkinHacim(plaka.hacim + plaka.hacimYazi, plaka.alan), plaka.gYazi ? 1 : 0);
  const parcalarO = { susler: oSus, kutu: oKutu, kapak: oKapak, yastiklar: oYastik, plaka: oPlaka };
  const o = Object.values(parcalarO).reduce((t, x) => ({ kutleG: t.kutleG + x.kutleG, sureSaat: t.sureSaat + x.sureSaat }), { kutleG: 0, sureSaat: 0 });

  const mh = mentese ? menteseYeri(K.Lx, K.Ly) : null;
  SON = {
    P: ortak, sus: susler, aktif: susler[Math.min(aktif(), susler.length - 1)], olcum: o, parcalarO,
    K, W, Wistenen: ortak.W, sut, sat, hucreler, mentese, mh, kutu, kapak, yastiklar, plaka, po, renk, yerler, tlSus, tlYastik,
  };
  bilgiYaz();
  if (!S_.elleOynandi) S_.ortala();

  // Seçim iğneleri: modelin dünya kutusunda kesirler
  const B = S_.kutu, bs = B.getSize(new THREE.Vector3());
  const kesir = (x, y, z) => [(x - B.min.x) / bs.x, (y - B.min.y) / bs.y, (z - B.min.z) / bs.z].map((v) => +clamp(v, 0, 1).toFixed(3));
  const susUst = zSus + SUS.T + SUS.H;
  const ak = aktif();
  const kapakOrta = new THREE.Vector3(0, 0, HB + KUTU.kapak).applyMatrix4(Mk);
  const odak = {
    susler: hucreler.map(([x, y]) => kesir(x, y, susUst)),
    yazilar: [kesir(hucreler[ak][0], hucreler[ak][1] - K.ch * 0.08, susUst), kesir(0, plY, PLAKA.kal + PLAKA.yazi)],
    kutu: [kesir(0, -K.Ly / 2, HB * 0.6), kesir(kapakOrta.x, kapakOrta.y, kapakOrta.z)],
    renk: [kesir(K.Lx / 2, 0, HB * 0.5), kesir(hucreler[0][0] - K.cw / 2 + 3, hucreler[0][1], KUTU.taban + KUTU.yastik)],
  };

  const parcalar = [
    { ad: "kutu", ...ozDen(kutu.den) },
    { ad: "kapak", ...ozDen(kapak.den) },
    ...yastiklar.map((y, i) => ({ ad: `yastık ${i + 1}`, ...ozDen(y.den) })),
    ...susler.map((r, i) => ({ ad: `süs ${i + 1}`, ...ozDen(r.denetim.birlesik) })),
    { ad: "plaka", ...ozDen(plaka.den) },
  ];
  const olculer = [
    ["kutu", K.Lx, K.Ly + K.arka, HB + (mentese ? KUTU.kapak : 0)],
    ["kapak", K.Lx, K.Ly + K.arka, KUTU.kapak + KUTU.dudak],
    ...yastiklar.map((y, i) => [`yastık ${i + 1}`, y.w, y.h, KUTU.yastik]),
    ...susler.map((r, i) => { const b = r.kutu.getSize(new THREE.Vector3()); return [`süs ${i + 1}`, b.x, b.y, SUS.T + (r.gYazi ? SUS.H : 0)]; }),
    ["plaka", po.w, po.h, PLAKA.kal + (plaka.gYazi ? PLAKA.yazi : 0)],
  ].map(([ad, x, y, z]) => ({ ad, x: +x.toFixed(1), y: +y.toFixed(1), z: +z.toFixed(1) }));

  window.__ADJY_HK = {
    hazir: true,
    olcum: SON.olcum,
    parcaOlcum: parcalarO,
    olcu: olcuYazi(),
    odak,
    susW: W,
    kutu: { Lx: K.Lx, Ly: K.Ly, H: HB, cw: K.cw, ch: K.ch, ic: KUTU.ic, mentese },
    denetim: { kapali: parcalar.every((p) => p.kapali && p.kabuk === 1), parcalar },
    olculer,
    enBuyuk: Math.max(...olculer.map((q) => Math.max(q.x, q.y))),
    tablalar: { susler: tlSus.length, yastiklar: tlYastik.length },
    ozet: susler.map((r, i) => ({
      ad: `Süs ${i + 1}`,
      deger: [SEKIL[r.P.sekil].ad, r.P.isim, r.P.yil, MOTIF_AD[r.P.motif], `${RENK_AD[r.P.renkGovde] || r.P.renkGovde}/${RENK_AD[r.P.renkYazi] || r.P.renkYazi}`].filter((x) => x && x !== "Yok").join(" · "),
    })),
    cakisma,
    son: () => SON, // denetim betikleri için
    G,
    yerlesim: () => {
      const r = SON && SON.aktif;
      return r ? { w: r.yuzW, h: r.yuzH, kontur: r.kontur, kutular: r.kutular } : null;
    },
  };
}
const ozDen = (d) => ({ kapali: !!d.kapali, kabuk: d.kabuk });

/**
 * Denetim (test): kapak kapalıyken ve açılırken parçalar çakışıyor mu,
 * süsler bölmesinde mi. Hacimler mm³.
 */
function cakisma(acilar = [0, 5, 10, 20, 30, 45, 60, 75, 90, 100]) {
  if (!SON) return null;
  const sil = [];
  const M = (geo, x = 0, y = 0, z = 0) => {
    const m = G.manifold(geo);
    const t = m.translate([x, y, z]);
    sil.push(m, t);
    return t;
  };
  const kes = (a, b) => {
    const i = a.intersect(b);
    sil.push(i);
    return +i.volume().toFixed(3);
  };
  const { K, hucreler, yerler } = SON;
  const kutu = M(SON.kutu.geo), kapak = M(SON.kapak.geo);
  const yast = SON.yastiklar.map((y, i) => M(y.geo, hucreler[i][0], hucreler[i][1], KUTU.taban));
  const sus = SON.sus.map((r, i) => {
    const g = M(r.gGovde, yerler[i].x, yerler[i].y, yerler[i].z);
    if (!r.gYazi) return g;
    const u = g.add(M(r.gYazi, yerler[i].x, yerler[i].y, yerler[i].z));
    sil.push(u);
    return u;
  });
  const s = { kutuKapak: kes(kutu, kapak), kutuYastik: 0, kutuSus: 0, kapakYastik: 0, kapakSus: 0, yastikSus: 0, yastikYastik: 0, susSus: 0, bolmeDisi: [], acilirken: [] };
  yast.forEach((y, i) => {
    s.kutuYastik = Math.max(s.kutuYastik, kes(kutu, y));
    s.kapakYastik = Math.max(s.kapakYastik, kes(kapak, y));
    s.kutuSus = Math.max(s.kutuSus, kes(kutu, sus[i]));
    s.kapakSus = Math.max(s.kapakSus, kes(kapak, sus[i]));
    s.yastikSus = Math.max(s.yastikSus, ...yast.map((y2) => kes(y2, sus[i])));
    for (let j = i + 1; j < yast.length; j++) {
      s.yastikYastik = Math.max(s.yastikYastik, kes(y, yast[j]));
      s.susSus = Math.max(s.susSus, kes(sus[i], sus[j]));
    }
    // Süs bölmesinin içinde ve bölme duvarının altında mı
    const b = sus[i].boundingBox();
    const [x, y0] = hucreler[i];
    const ic = b.min[0] >= x - K.cw / 2 && b.max[0] <= x + K.cw / 2 && b.min[1] >= y0 - K.ch / 2 && b.max[1] <= y0 + K.ch / 2 && b.max[2] <= Z_BOLME;
    if (!ic) s.bolmeDisi.push(i + 1);
  });
  if (SON.mentese) {
    const { ya, za } = SON.mh;
    for (const a of acilar) {
      const d = kapak.translate([0, -ya, -za]);
      const r = d.rotate([-a, 0, 0]);
      const t = r.translate([0, ya, za]);
      sil.push(d, r, t);
      s.acilirken.push([a, kes(kutu, t)]);
    }
  }
  for (const m of sil) try { m.delete(); } catch { /* silinmiş */ }
  s.enBuyuk = Math.max(s.kutuKapak, s.kutuYastik, s.kutuSus, s.kapakYastik, s.kapakSus, s.yastikSus, s.yastikYastik, s.susSus, ...s.acilirken.map((q) => q[1]));
  return s;
}

const RENK_AD = {
  kirmizi: "kırmızı", yesil: "yeşil", beyaz: "beyaz", altin: "altın", gumus: "gümüş", lacivert: "lacivert",
  siyah: "siyah", pembe: "pembe", mavi: "buz mavisi", murdum: "mürdüm", krem: "krem", kahve: "ceviz",
};

function olcuYazi() {
  const { K } = SON;
  return `Kutu ${K.Lx.toFixed(0)} × ${(K.Ly + K.arka).toFixed(0)} × ${(HB + (SON.mentese ? 0 : KUTU.kapak)).toFixed(0)} mm · ${SON.sus.length} süs`;
}

function bilgiYaz() {
  const { K, olcum: o, parcalarO: po } = SON;
  const r = SON.aktif;
  const sb = r.kutu.getSize(new THREE.Vector3());
  el("hk-olcu").textContent = `${olcuYazi()} · süs ${sb.x.toFixed(0)} × ${sb.y.toFixed(0)} mm`;
  const uyarilar = [];
  const kucuk = SON.sus.findIndex((x) => x.gYazi && x.harfBoyu && x.harfBoyu < 4.5);
  if (kucuk >= 0) uyarilar.push(`Süs ${kucuk + 1}: yazı küçük kaldı`);
  if (SON.plaka.harf && SON.plaka.harf < 4) uyarilar.push("Plaka yazısı küçük kaldı");
  if (SON.sus.some((x) => x.P.motif === "logo") && !LOGO.tuval) uyarilar.push(LOGO.resim ? "Logoda şekil seçilemedi" : "Logonuzu yükleyin; şimdilik baş harf");
  if (SON.W < SON.Wistenen - 2) uyarilar.push(`Kutuya sığsın diye süsler ${SON.W} mm`);
  const u = el("hk-uyari");
  u.hidden = !uyarilar.length;
  u.textContent = uyarilar.join(" · ");
  const not = el("hk-yazi-not");
  if (not) {
    not.textContent = r.gYazi && r.harfBoyu && r.harfBoyu < 4.5 ? "Harfler küçük: daha kısa bir yazı daha net basılır." : "";
    not.classList.toggle("uyari", !!not.textContent);
  }
  const den = (d) => `${d.kapali ? "kapalı" : "AÇIK"}, ${d.kabuk} kabuk`;
  const g = (x) => `${x.kutleG.toFixed(1)} g · ${sureYaz(x.sureSaat)}`;
  const y0 = SON.yastiklar[0];
  const satir = [
    ["Kutu", `${K.Lx.toFixed(1)} × ${K.Ly.toFixed(1)} × ${HB.toFixed(1)} mm (iç ${KUTU.ic} mm), ${SON.sut}×${SON.sat} bölme ${K.cw} × ${K.ch} mm · ${den(SON.kutu.den)}`],
    ["Kapak", `${SON.mentese ? "menteşeli" : "geçme"} · levha ${KUTU.kapak} mm + dudak ${KUTU.dudak} mm · ters basılır · ${den(SON.kapak.den)}`],
    ["İç yastık", `${SON.yastiklar.length} adet ${y0.w.toFixed(1)} × ${y0.h.toFixed(1)} × ${KUTU.yastik} mm, cep ${KUTU.cep} mm · ${SON.yastiklar.every((y) => y.den.kapali && y.den.kabuk === 1) ? "kapalı" : "AÇIK"}`],
    ["Süsler", `${SON.sus.length} adet, genişlik ${SON.W} mm, gövde ${SUS.T} + yazı ${SUS.H} mm · renk değişimi Z = ${SUS.T.toFixed(2)} mm · ${SON.tlSus.length} tabla`],
    ["Seçili süs", `${SEKIL[r.P.sekil].ad} (süs ${aktif() + 1}/${SON.sus.length}) · ${sb.x.toFixed(1)} × ${sb.y.toFixed(1)} mm · ${den(r.denetim.birlesik)} · en küçük harf ${r.harfBoyu ? r.harfBoyu.toFixed(1) : "—"} mm`],
    ["Plaka", `${SON.po.w} × ${SON.po.h} × ${PLAKA.kal} + ${PLAKA.yazi} mm · renk değişimi Z = ${PLAKA.kal.toFixed(2)} mm · ${den(SON.plaka.den)}`],
  ];
  if (SON.mentese) satir.push(["Menteşe pimi", `1,75 mm filament, ${SON.mh.Lh + 4} mm (delik ${KUTU.pim} mm); uçlarını hafifçe eritin`]);
  satir.push(
    ["Süsler (tabla)", g(po.susler)], ["Kutu", g(po.kutu)], ["Kapak", g(po.kapak)], ["Yastıklar", g(po.yastiklar)], ["Plaka", g(po.plaka)],
    ["Filament (PLA)", `${o.kutleG.toFixed(1)} g`], ["Baskı süresi ≈", sureYaz(o.sureSaat)],
  );
  tabloYaz(el("hk-tablo"), satir);
}

// ---------------------------------------------------------------- ÇIKTILAR
function onEk() {
  return `HEDIYE_KUTUSU_${SON.sus.length}lu_${dosyaAdi(SON.po.s1 || SON.sus[0].P.isim || "kutu")}`;
}
/**
 * Baskı tablaları: eşit ızgara, 6 mm aralık, tabla ortalı. Hepsi 240 mm'ye
 * sığmazsa birden çok tabla. boyutlar: [{ x, y }] → [[{ i, x, y }]] (orta noktalar).
 */
const TABLA = 240;
function tablalar(boyutlar) {
  let bx = 0, by = 0;
  for (const b of boyutlar) { bx = Math.max(bx, b.x); by = Math.max(by, b.y); }
  const enX = Math.max(1, Math.floor((TABLA + 6) / (bx + 6)));
  const enY = Math.max(1, Math.floor((TABLA + 6) / (by + 6)));
  const sigar = enX * enY;
  const sonuc = [];
  for (let b = 0; b < boyutlar.length; b += sigar) {
    const grup = boyutlar.slice(b, b + sigar);
    let sut = Math.min(enX, Math.ceil(Math.sqrt(grup.length)));
    if (Math.ceil(grup.length / sut) > enY) sut = enX;
    const sat = Math.ceil(grup.length / sut);
    sonuc.push(grup.map((_, j) => {
      const c = j % sut, s = Math.floor(j / sut);
      return { i: b + j, x: (c - (sut - 1) / 2) * (bx + 6), y: ((sat - 1) / 2 - s) * (by + 6) };
    }));
  }
  return sonuc;
}
/** Tablalara dizilmiş geometriler: geos[i] kendi kutusunun ortasına göre taşınır */
function dizili(tl, geos, merkez) {
  return tl.map((t) => t.map(({ i, x, y }) => {
    if (!geos[i]) return null;
    const g = geos[i].clone();
    const [cx, cy] = merkez(i);
    g.translate(x - cx, y - cy, 0);
    return g;
  }).filter(Boolean));
}
function tablaIndir(tl, baslik, ad) {
  tl.forEach((g, t) => {
    if (!g.length) return;
    const ek = tl.length > 1 ? `_tabla${t + 1}` : "";
    indir(stl(g, baslik), ad.replace(/\.stl$/, `${ek}.stl`), "model/stl");
  });
}
const susMerkez = (i) => {
  const b = SON.sus[i].kutu;
  return [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2];
};
el("hk-stl-kutu").addEventListener("click", () => {
  if (!SON) return;
  indir(stl([SON.kutu.geo], onEk() + " kutu"), `${onEk()}_1_kutu_${SON.renk.kutu}.stl`, "model/stl");
});
el("hk-stl-kapak").addEventListener("click", () => {
  if (!SON) return;
  // Baskı yönü: kapak yüzü tablada (X çevresinde 180°)
  const g = SON.kapak.geo.clone();
  g.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI));
  g.translate(0, 0, HB + KUTU.kapak);
  indir(stl([g], onEk() + " kapak"), `${onEk()}_2_kapak_${SON.renk.kutu}.stl`, "model/stl");
});
el("hk-stl-yastik").addEventListener("click", () => {
  if (!SON) return;
  tablaIndir(dizili(SON.tlYastik, SON.yastiklar.map((y) => y.geo), () => [0, 0]), onEk() + " yastik", `${onEk()}_3_yastiklar_${SON.renk.yastik}.stl`);
});
el("hk-stl-sus-govde").addEventListener("click", () => {
  if (!SON) return;
  tablaIndir(dizili(SON.tlSus, SON.sus.map((r) => r.gGovde), susMerkez), onEk() + " sus govde", `${onEk()}_4_sus_govdeler.stl`);
});
el("hk-stl-sus-yazi").addEventListener("click", () => {
  if (!SON || !SON.sus.some((r) => r.gYazi)) return;
  tablaIndir(dizili(SON.tlSus, SON.sus.map((r) => r.gYazi), susMerkez), onEk() + " sus yazi", `${onEk()}_5_sus_yazilar.stl`);
});
el("hk-stl-plaka").addEventListener("click", () => {
  if (!SON) return;
  indir(stl([SON.plaka.geo], onEk() + " plaka"), `${onEk()}_6_plaka_${SON.renk.plaka}.stl`, "model/stl");
});
el("hk-stl-plaka-yazi").addEventListener("click", () => {
  if (!SON || !SON.plaka.gYazi) return;
  indir(stl([SON.plaka.gYazi], onEk() + " plaka yazi"), `${onEk()}_7_plaka_yazi_${SON.renk.plakaYazi}.stl`, "model/stl");
});
el("hk-csv").addEventListener("click", () => {
  if (!SON) return;
  const { K, olcum: o } = SON;
  const satir = [["Alan", "Deger"]];
  SON.sus.forEach((r, i) => {
    const P = r.P, b = r.kutu.getSize(new THREE.Vector3());
    const on = `Sus${i + 1}_`;
    satir.push(
      [on + "Sekil", SEKIL[P.sekil].ad], [on + "Isim", P.isim], [on + "Yil", P.yil],
      [on + "Motif", P.motif === "logo" ? `logo: ${LOGO.ad || "-"}` : MOTIF_AD[P.motif]],
      [on + "Olcu_mm", `${b.x.toFixed(1)} x ${b.y.toFixed(1)} x ${(SUS.T + (r.gYazi ? SUS.H : 0)).toFixed(1)}`],
      [on + "Govde_renk", P.renkGovde], [on + "Yazi_renk", P.renkYazi],
    );
  });
  satir.push(
    ["Yazi_tipi", YAZI_TIPI[SON.P.tip].ad], ["Sus_renk_degisim_Z_mm", SUS.T],
    ["Kutu_mm", `${K.Lx.toFixed(1)} x ${K.Ly.toFixed(1)} x ${HB.toFixed(1)}`], ["Kutu_renk", SON.renk.kutu],
    ["Kapak", SON.mentese ? "menteseli" : "gecme"], ["Yastik_renk", SON.renk.yastik],
    ["Plaka_yazi", `${SON.po.s1} / ${SON.po.s2}`], ["Plaka_renk", `${SON.renk.plaka} / ${SON.renk.plakaYazi}`], ["Plaka_renk_degisim_Z_mm", PLAKA.kal],
  );
  if (SON.mentese) satir.push(["Pim", `1.75 mm filament, ${SON.mh.Lh + 4} mm`]);
  satir.push(["Kutle_g_PLA", o.kutleG.toFixed(1)], ["Sure_sa", o.sureSaat.toFixed(2)]);
  indir(csv(satir), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

// ---------------------------------------------------------------- HAZIR KUTULAR
const OGE = (sekil, isim, yil, motif, renkGovde, renkYazi) => ({ sekil, isim, yil, motif, renkGovde, renkYazi, ...OGE_VARSAYILAN });
const PAKET = (ogeler, ek) => ({
  "hk-adet": ogeler.length, "hk-aktif": 0, "hk-veri": JSON.stringify(ogeler),
  "hk-yazi-tipi": "modern", "hk-boyut": 80, "hk-kapak": "mentese",
  "hk-kutu-renk": "yesil", "hk-yastik-renk": "krem", "hk-plaka-renk": "yesil", "hk-plaka-yazi-renk": "altin",
  "hk-plaka-1": "YENİ YIL HEDİYESİ", "hk-plaka-2": "• 2027 •", ...ek,
});
const HAZIR = {
  aile4: PAKET([
    OGE("madalyon", "ELİF & MERT", "2027", "kar", "yesil", "altin"),
    OGE("yildiz8", "AİLEMİZ", "2027", "yok", "lacivert", "krem"),
    OGE("can", "DEFNE", "2027", "yok", "kirmizi", "altin"),
    OGE("rozet", "PATİ • 2027", "", "pati", "kahve", "beyaz"),
  ]),
  cift2: PAKET([
    OGE("madalyon", "ELİF", "2027", "kar", "murdum", "altin"),
    OGE("madalyon", "MERT", "2027", "kar", "murdum", "altin"),
  ], { "hk-boyut": 90, "hk-kutu-renk": "murdum", "hk-plaka-renk": "murdum", "hk-plaka-1": "ELİF & MERT", "hk-plaka-2": "İLK YILBAŞIMIZ" }),
  kurumsal4: PAKET([0, 1, 2, 3].map(() => OGE("madalyon", "FİRMA ADI", "2027", "logo", "lacivert", "krem")), {
    "hk-kutu-renk": "lacivert", "hk-yastik-renk": "beyaz", "hk-plaka-renk": "lacivert", "hk-plaka-yazi-renk": "gumus",
    "hk-plaka-1": "FİRMA ADI", "hk-plaka-2": "İYİ YILLAR 2027",
  }),
  aile6: PAKET([
    OGE("madalyon", "ANNE", "2027", "yok", "yesil", "altin"),
    OGE("top", "BABA", "2027", "geyik", "lacivert", "gumus"),
    OGE("top", "ELİF", "2027", "yildiz", "beyaz", "kirmizi"),
    OGE("can", "MERT", "2027", "yok", "kirmizi", "altin"),
    OGE("kalp", "DEFNE", "2027", "yok", "pembe", "beyaz"),
    OGE("rozet", "PAMUK", "", "pati", "kahve", "beyaz"),
  ], { "hk-boyut": 65, "hk-kutu-renk": "kirmizi", "hk-plaka-renk": "kirmizi", "hk-plaka-1": "YILMAZ AİLESİ", "hk-plaka-2": "• 2027 •" }),
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    alanlariYaz(HAZIR[b.dataset.hazir] || {});
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
  });
});

// Süse (ya da yastığına) tıklayınca o süs seçilir
{
  const isin = new THREE.Raycaster();
  let bas = null;
  el("hk-tuval").addEventListener("pointerdown", (e) => { bas = [e.clientX, e.clientY]; });
  el("hk-tuval").addEventListener("pointerup", (e) => {
    if (!SON || !bas || Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 5) return;
    const r = e.currentTarget.getBoundingClientRect();
    isin.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), S_.kamera);
    const h = isin.intersectObjects(S_.model.children, true)[0];
    if (h && h.object.userData.oge !== undefined && h.object.userData.oge !== aktif()) alanlariYaz({ "hk-aktif": h.object.userData.oge });
  });
}

// İsim sayacı
function sayac() {
  const s = el("hk-isim-sayac");
  if (s) s.textContent = `${el("hk-isim").value.length}/16`;
}

const ALAN_OGE = Object.fromEntries(Object.entries(OGE_ALAN).map(([k, id]) => [id, k]));
formBagla((t) => {
  if (t && t.id === "hk-isim") sayac();
  if (t && t.id === "hk-motif") logoSatiri();
  if (t && LOGO.resim && ["hk-logo-ters", "hk-logo-esik"].includes(t.id)) {
    logoEsikle();
    logoNot();
  }
  // Süs alanı değişince seçili süse yazılır; seçim değişince alanlar o süsü gösterir
  if (t && ALAN_OGE[t.id] && !yukleniyor) {
    const l = tamamla(liste());
    l[aktif()][ALAN_OGE[t.id]] = t.value;
    listeYaz(l);
  }
  if (t && ["hk-adet", "hk-aktif", "hk-veri"].includes(t.id)) {
    if (!yukleniyor) aktifYukle();
    gorunum();
    if (t.id !== "hk-aktif") S_.elleOynandi = false;
  }
  if (t && t.closest && !t.closest("[data-hazir]") && ["hk-sekil", "hk-isim", "hk-yil", "hk-motif"].includes(t.id)) {
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.remove("on"));
  }
  if (t && ["hk-boyut", "hk-kapak"].includes(t.id)) S_.elleOynandi = false;
  S_.yenile?.();
});
// İlk açılış: 4'lü aile kutusu (kayıtlı tasarım varsa o yüklenir)
if (!liste().length) {
  alanlariYaz(HAZIR.aile4);
  document.querySelector('[data-hazir="aile4"]')?.classList.add("on");
}
aktifYukle();
gorunum();

await geoHazir();
// Yazı tipleri inmeden kurma (yedek yazı tipiyle süs çıkmasın); inince yeniden
if (document.fonts) {
  const yukle = Object.values(YAZI_TIPI).map((t) => document.fonts.load(`${t.agirlik} 40px ${t.aile}`, "ĞğŞşİıÖöÜüÇç2027•&"));
  await Promise.race([Promise.allSettled(yukle), new Promise((r) => setTimeout(r, 3000))]);
  document.fonts.addEventListener?.("loadingdone", () => { YAZI_SURUM++; S_.yenile?.(); });
}
S_.dongu(kur);
