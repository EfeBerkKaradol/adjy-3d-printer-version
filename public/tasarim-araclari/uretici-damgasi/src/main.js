/* ==========================================================================
   ÜRETİCİ DAMGASI — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te (manifold-3d, DOM'suz). Burada:
     - yazı satırları ve çevre yazısı tarayıcının yazı tipiyle tuvale
       çizilip kontura çevrilir (Türkçe harfler: ğ ş ı İ ö ü ç);
     - hazır simgeler tuvale çizilir; yüklenen logo eşiklenir; ikisi de
       aynı kontur yolundan (foto-ortak alanKonturu) geçer;
     - damga başı ve sap ayrı renkte iki ağ olarak "model" grubuna konur;
     - "Basılınca böyle görünür": damganın sabuna / kile / muma bıraktığı
       iz (model grubunun dışında, basılmaz, ölçülmez);
     - ince çizgi uyarısı, 2B yerleşim kancası, atölye tablosu, STL/CSV.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi,
  formBagla, alanlariYaz, tabloYaz, sureYaz, maske, yaziTipleriniBekle,
} from "../../_adjy/arac-ortak.js";
import { alanKonturu, alfaOku, FILAMENT_HEX, FILAMENT_AD } from "../../_adjy/foto-ortak.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { geoHazir, G } from "../../_adjy/geo.js";
import { modelKur, izKur, olcumHesap, yuzBilgi, ayarlariDuzenle, MALZEMELER, BAS } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

// Damgaya özel ek PLA renkleri (mat krem, pişmiş toprak, adaçayı; ipeksi altın, bakır).
// Ortak listedeki renklerden RGB uzaklığı ≥ 48: üretim projesinde ayrı filament kalır.
const EK_RENK = [
  ["krem", "Krem", "#e6d9bb"], ["toprak", "Pişmiş toprak", "#c45a3a"], ["adacayi", "Adaçayı", "#a3bb8e"],
  ["altin", "Altın", "#c9a03c"], ["bakir", "Bakır", "#b5845c"],
];
const RENK_HEX = { ...FILAMENT_HEX, ...Object.fromEntries(EK_RENK.map(([k, , h]) => [k, h])) };
const RENK_AD = { ...FILAMENT_AD, ...Object.fromEntries(EK_RENK.map(([k, a]) => [k, a])), ayni: "Başla aynı" };
const hex = (ad) => RENK_HEX[ad] || "#f3f1ea";
const YAZI_TIPI = {
  klasik: { aile: '"Roboto Slab"', agirlik: 800, ad: "Klasik" },
  modern: { aile: '"Geist"', agirlik: 800, ad: "Modern" },
  yuvarlak: { aile: '"Baloo 2"', agirlik: 800, ad: "Yuvarlak" },
  el: { aile: '"Dancing Script"', agirlik: 700, ad: "El yazısı" },
};
const SIMGE_ADLARI = { lotus: "Lotus", filiz: "Filiz", vazo: "Vazo", zeytin: "Zeytin dalı", yaprak: "Yaprak", cicek: "Çiçek", lavanta: "Lavanta", petek: "Petek", alev: "Alev", dosya: "Kendi logosu" };
const IZ_RENK = {
  sabun: { renk: 0xeadfc8, roughness: 0.78 },
  seramik: { renk: 0xb7714f, roughness: 0.95 },
  mum: { renk: 0xf1e4bf, roughness: 0.45 },
};
const MALZEME_NOT = {
  sabun: "Kalıptan çıkmış, biraz sertleşmiş sabuna basın. Kabartmanın derinliği ve kenar açısı sabun için ayarlanır.",
  seramik: "Deri sertliğindeki kile basın. Kabartma ve kenar açısı kil için ayarlanır; ince ayrıntı da çıkar.",
  mum: "Yüzeyi donmuş, içi hâlâ yumuşak muma basın. Kabartma ve kenar açısı mum için ayarlanır.",
};

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const sec = (id, liste, yedek) => (liste.includes(el(id).value) ? el(id).value : yedek);
  return {
    malzeme: sec("ud-malzeme", Object.keys(MALZEMELER), "sabun"),
    bicim: sec("ud-bicim", ["daire", "kare", "dikdortgen", "oval", "altigen", "sekizgen"], "daire"),
    olcu: clamp(sayi("ud-olcu", 40), 25, 60),
    kenar: sec("ud-kenar", ["yok", "tek", "cift", "kalin"], "tek"),
    duzen: sec("ud-duzen", ["yazi", "logo", "logo-alt", "logo-cevre"], "logo-alt"),
    satir1: el("ud-satir1").value.trim().slice(0, 24),
    satir2: el("ud-satir2").value.trim().slice(0, 28),
    tip: YAZI_TIPI[el("ud-yazi-tipi").value] ? el("ud-yazi-tipi").value : "modern",
    buyuk: el("ud-buyuk").checked,
    logo: sec("ud-logo", Object.keys(SIMGE_ADLARI), "zeytin"),
    esik: clamp(sayi("ud-logo-esik", 50), 15, 85),
    ters: el("ud-logo-ters").checked,
    kalin: el("ud-kalin").checked,
    logoX: clamp(sayi("ud-logo-x", 0), -25, 25),
    logoY: clamp(sayi("ud-logo-y", 0), -25, 25),
    logoS: clamp(sayi("ud-logo-s", 100), 50, 160) / 100,
    yaziX: clamp(sayi("ud-yazi-x", 0), -25, 25),
    yaziY: clamp(sayi("ud-yazi-y", 0), -25, 25),
    yaziS: clamp(sayi("ud-yazi-s", 100), 50, 160) / 100,
    renkBas: RENK_HEX[el("ud-renk-bas").value] ? el("ud-renk-bas").value : "yesil",
    renkSap: RENK_HEX[el("ud-renk-sap").value] ? el("ud-renk-sap").value : "beyaz",
    renkKab: RENK_HEX[el("ud-renk-kabartma").value] ? el("ud-renk-kabartma").value : "ayni",
    tol: clamp(sayi("ud-tol", 0.25), 0.1, 0.45),
    pxMm: clamp(sayi("ud-cozunurluk", 10), 6, 16),
  };
}
const metinHali = (s, P) => (P.buyuk ? s.toLocaleUpperCase("tr") : s);

// ---------------------------------------------------------------- KONTUR
const dizi = (dong) => dong.map((d) => d.map((p) => [p.x, p.y]));
function kutuBul(dong) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const d of dong) for (const p of d) {
    x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
  }
  return { x0, y0, x1, y1 };
}
/** Maskenin dış hatları (mm, orijin ortada, +Y yukarı) */
const maskeKontur = (m, tol, enAz) => alanKonturu(alfaOku(m), m.w, m.h, m.pxMm, tol, enAz);

const onbellek = new Map();
function bellekte(anahtar, uret) {
  if (onbellek.has(anahtar)) return onbellek.get(anahtar);
  const v = uret();
  if (onbellek.size > 60) onbellek.clear();
  onbellek.set(anahtar, v);
  return v;
}
const olcer = document.createElement("canvas").getContext("2d");
// Damga yazısı biraz kalın çizilir (her yana 0,03 em): ince yazı tipi
// çizgileri sabunda, mumda iz bırakmıyor. "Çizgileri kalınlaştır" bunun üstüne.
const DAMGA_KALINLIGI = 0.06;
const refMetin = (buyuk) => (buyuk ? "ÇĞÜŞİÖ" : "İĞÜÖŞÇgyşçğ");

/** Bir satır: anma boyunda kontur; kutu = yazı tipinin üst-alt payı (aksanlı harfler aynı boyda) */
function satirKontur(metin, tipAd, buyuk, pxMm) {
  if (!metin) return null;
  return bellekte(`s|${tipAd}|${buyuk}|${pxMm}|${metin}`, () => {
    const tip = YAZI_TIPI[tipAd];
    const F = 24;
    olcer.font = `${tip.agirlik} ${F}px ${tip.aile}`;
    const gen = olcer.measureText(metin).width + F * 0.8;
    const ref = olcer.measureText(refMetin(buyuk));
    const ust = ref.actualBoundingBoxAscent || F * 0.95;
    const alt = ref.actualBoundingBoxDescent || F * 0.2;
    const taban = (alt - ust) / 2;
    const m = maske(gen, ust + alt + F * 0.5, pxMm, (c) => {
      c.scale(1, -1);
      c.font = `${tip.agirlik} ${F}px ${tip.aile}`;
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
      c.fillText(metin, 0, -taban);
      c.lineJoin = "round";
      c.lineWidth = DAMGA_KALINLIGI * F;
      c.strokeText(metin, 0, -taban);
    });
    const dong = maskeKontur(m, 0.02, 0.02);
    if (!dong.length) return null;
    const k = kutuBul(dong);
    return { donguler: dizi(dong), kutu: { x0: k.x0, x1: k.x1, y0: taban - alt, y1: taban + ust } };
  });
}

/**
 * Çevre yazısı: birinci satır üst yayda (harfler dışa bakar), ikinci satır
 * alt yayda (soldan sağa, dik okunur). Yüzün kendi mm koordinatında çizilir:
 * harflerin dış ucu Rdis'te, bant kalınlığında.
 */
function cevreKontur(ust, alt, tipAd, buyuk, Rdis, bant, enInce, pxMm) {
  if (!ust && !alt) return null;
  return bellekte(`c|${tipAd}|${buyuk}|${pxMm}|${Rdis.toFixed(2)}|${bant.toFixed(2)}|${ust}|${alt}`, () => {
    const tip = YAZI_TIPI[tipAd];
    const F0 = 20;
    olcer.font = `${tip.agirlik} ${F0}px ${tip.aile}`;
    const ref = olcer.measureText(refMetin(buyuk));
    const a0 = ref.actualBoundingBoxAscent || F0 * 0.75, d0 = ref.actualBoundingBoxDescent || F0 * 0.1;
    let F = (F0 * bant) / (a0 + d0);
    const iz = 0.1; // harf arası (em)
    const ikisi = !!(ust && alt);
    const enAci = { ust: ((ikisi ? 140 : 290) * Math.PI) / 180, alt: (110 * Math.PI) / 180 };
    const genislik = (metin, f) => {
      olcer.font = `${tip.agirlik} ${f}px ${tip.aile}`;
      return Array.from(metin).map((ch) => olcer.measureText(ch).width + iz * f);
    };
    const yerlesim = (metin, altta) => {
      // uzun yazı yaya sığsın: harf boyu küçülür (yalnız bu satırda)
      let f = F;
      for (let tekrar = 0; tekrar < 3; tekrar++) {
        const a = (a0 * f) / F0, d = (d0 * f) / F0;
        const Rm = altta ? Rdis - d - a / 2 : Rdis - a / 2;
        const toplam = genislik(metin, f).reduce((t, w) => t + w, 0) - iz * f;
        const aci = toplam / Rm;
        const sinir = altta ? enAci.alt : enAci.ust;
        if (aci <= sinir) break;
        f *= sinir / aci;
      }
      const a = (a0 * f) / F0, d = (d0 * f) / F0;
      const Rb = altta ? Rdis - d : Rdis - a;
      const Rm = altta ? Rdis - d - a / 2 : Rdis - a / 2;
      return { f, Rb, Rm, w: genislik(metin, f) };
    };
    const m = maske(2 * Rdis + 2, 2 * Rdis + 2, pxMm, (c) => {
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
      c.lineJoin = "round";
      const yaz = (metin, altta) => {
        const y = yerlesim(metin, altta);
        c.font = `${tip.agirlik} ${y.f}px ${tip.aile}`;
        const harfler = Array.from(metin);
        const toplam = y.w.reduce((t, w) => t + w, 0) - iz * y.f;
        const A = toplam / y.Rm;
        let s = 0;
        harfler.forEach((ch, i) => {
          const orta = (s + (y.w[i] - iz * y.f) / 2) / y.Rm;
          const th = altta ? -Math.PI / 2 - A / 2 + orta : Math.PI / 2 + A / 2 - orta;
          c.save();
          c.translate(y.Rb * Math.cos(th), y.Rb * Math.sin(th));
          c.rotate(altta ? th + Math.PI / 2 : th - Math.PI / 2);
          c.scale(1, -1);
          c.fillText(ch, 0, 0);
          c.lineWidth = DAMGA_KALINLIGI * y.f;
          c.strokeText(ch, 0, 0);
          c.restore();
          s += y.w[i];
        });
      };
      if (ust) yaz(ust, false);
      if (alt) yaz(alt, true);
      if (ikisi) {
        // iki satırın arasında iki yanda birer nokta
        const r = Math.max(enInce * 0.75, bant * 0.15);
        for (const x of [-1, 1]) {
          c.beginPath();
          c.arc(x * (Rdis - bant / 2), 0, r, 0, Math.PI * 2);
          c.fill();
        }
      }
    });
    const dong = maskeKontur(m, 0.015, 0.01);
    return dong.length ? { donguler: dizi(dong) } : null;
  });
}

// ---------------------------------------------------------------- HAZIR SİMGELER
// 100 × 100 birimlik kutuda, orijin ortada, +Y yukarı; dolgu beyaz
const SIMGE_CIZ = {
  // Çizgiler en az 9 birim: 10 mm'lik logoda bile ~0,9 mm (sabun ve mum sınırı 0,8)
  // Sivri uçlu yaprak: tabanı (0, 0), ucu (0, L), en geniş yeri yarı en w
  // (döndürme ve taşıma çağıranın)
  lotus(c) {
    const yaprak = (aci, r0, L, w) => {
      c.save(); c.translate(0, -2); c.rotate(-aci); c.translate(0, r0);
      c.beginPath(); c.moveTo(0, 0);
      c.bezierCurveTo(w * 1.3, L * 0.3, w * 0.9, L * 0.72, 0, L);
      c.bezierCurveTo(-w * 0.9, L * 0.72, -w * 1.3, L * 0.3, 0, 0);
      c.fill(); c.restore();
    };
    // kâse: alt yarım hilal, uçlara doğru incelir
    c.beginPath(); c.ellipse(0, -4, 48, 40, 0, Math.PI, 2 * Math.PI); c.closePath(); c.fill();
    c.globalCompositeOperation = "destination-out";
    c.beginPath(); c.ellipse(0, -3, 47, 29, 0, Math.PI, 2 * Math.PI); c.closePath(); c.fill();
    c.globalCompositeOperation = "source-over";
    // beş taç yaprak: ortada uzun, yanlara doğru kısalır
    yaprak(0, 6, 46, 10);
    for (const s of [-1, 1]) {
      yaprak(s * 0.74, 8, 38, 8.5);
      yaprak(s * 1.32, 12, 26, 7);
    }
    // kâsenin içinde üç tane
    for (const [x, y, r] of [[0, -16, 5.5], [-14, -12, 4.5], [14, -12, 4.5]]) {
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
  },
  filiz(c) {
    // ortada damla biçimli tomurcuk (ucu yukarı)
    c.beginPath(); c.moveTo(0, 46);
    c.bezierCurveTo(14, 30, 24, 6, 18, -6);
    c.bezierCurveTo(12, -20, -12, -20, -18, -6);
    c.bezierCurveTo(-24, 6, -14, 30, 0, 46);
    c.fill();
    // iki yanda yukarı-dışa bakan yaprak
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 22, -20); c.rotate(s * -0.85);
      c.beginPath(); c.moveTo(0, 0);
      c.bezierCurveTo(13, 9, 11, 24, 0, 34);
      c.bezierCurveTo(-11, 24, -13, 9, 0, 0);
      c.fill(); c.restore();
    }
    // süs noktaları: üstte iki, altta bir
    for (const [x, y] of [[-30, 36], [30, 36], [0, -38]]) {
      c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill();
    }
  },
  vazo(c) {
    // altı açık yay (çark) ve içinde çömlek
    c.lineWidth = 9; c.lineCap = "butt";
    c.beginPath(); c.arc(0, 4, 44, (-38 * Math.PI) / 180, (218 * Math.PI) / 180); c.stroke();
    const s = 50;
    const P = [[-0.26, -0.42], [0.26, -0.42], [0.42, -0.05], [0.22, 0.3], [0.3, 0.44], [-0.3, 0.44], [-0.22, 0.3], [-0.42, -0.05]];
    c.beginPath();
    P.forEach(([x, y], i) => (i ? c.lineTo(x * s, y * s - 2) : c.moveTo(x * s, y * s - 2)));
    c.closePath(); c.fill();
  },
  zeytin(c) {
    const B = (t) => [(1 - t) ** 2 * -34 + 2 * (1 - t) * t * -8 + t * t * 22, (1 - t) ** 2 * -46 + 2 * (1 - t) * t * -2 + t * t * 44];
    c.lineWidth = 9; c.lineCap = "round";
    c.beginPath(); c.moveTo(-34, -46); c.quadraticCurveTo(-8, -2, 22, 44); c.stroke();
    const yaprak = (t, yan, boy) => {
      const [x, y] = B(t), [x2, y2] = B(Math.min(1, t + 0.01));
      const a = Math.atan2(y2 - y, x2 - x) + yan * 0.8;
      c.save(); c.translate(x, y); c.rotate(a);
      c.beginPath(); c.ellipse(boy / 2, 0, boy / 2, boy * 0.24, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    };
    [[0.18, 1, 32], [0.36, -1, 33], [0.56, 1, 32], [0.74, -1, 29]].forEach(([t, s, b]) => yaprak(t, s, b));
    yaprak(0.97, 0, 20);
    c.beginPath(); c.arc(16, -16, 9, 0, Math.PI * 2); c.fill();
  },
  yaprak(c) {
    c.rotate(-0.45);
    c.beginPath();
    c.moveTo(0, -42); c.bezierCurveTo(38, -18, 36, 24, 0, 48); c.bezierCurveTo(-36, 24, -38, -18, 0, -42);
    c.fill();
    c.lineWidth = 9; c.lineCap = "round";
    c.beginPath(); c.moveTo(0, -40); c.lineTo(0, -54); c.stroke();
    c.globalCompositeOperation = "destination-out";
    c.lineWidth = 6;
    c.beginPath(); c.moveTo(0, -34); c.lineTo(0, 36); c.stroke();
    for (const y of [-14, 10]) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(18, y + 15); c.moveTo(0, y); c.lineTo(-18, y + 15); c.stroke();
    }
  },
  cicek(c) {
    for (let i = 0; i < 6; i++) {
      c.save(); c.rotate((i * Math.PI) / 3);
      c.beginPath(); c.ellipse(0, 28, 13.5, 20, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    c.globalCompositeOperation = "destination-out";
    c.beginPath(); c.arc(0, 0, 15, 0, Math.PI * 2); c.fill();
    c.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(52 * Math.cos(a), 52 * Math.sin(a)); c.stroke();
    }
    c.globalCompositeOperation = "source-over";
    c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2); c.fill();
  },
  lavanta(c) {
    c.lineWidth = 8; c.lineCap = "round";
    for (const [x, ust] of [[-26, 36], [0, 46], [26, 36]]) {
      c.beginPath(); c.moveTo(0, -48); c.quadraticCurveTo(x * 0.35, -10, x, ust - 34); c.stroke();
      const a = Math.atan2(x * 0.65, 38); // sapın üst ucundaki eğim
      c.save(); c.translate(x, ust - 34); c.rotate(-a);
      for (let i = 0; i < 4; i++) {
        const y = 4 + i * 9.5;
        for (const s of [-1, 1]) {
          c.save(); c.translate(s * 5, y); c.rotate(s * -0.4);
          c.beginPath(); c.ellipse(0, 0, 5, 7.5, 0, 0, Math.PI * 2); c.fill();
          c.restore();
        }
      }
      c.beginPath(); c.ellipse(0, 42, 5, 7.5, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    // bağ
    c.beginPath(); c.ellipse(0, -30, 13, 6, 0, 0, Math.PI * 2); c.fill();
  },
  petek(c) {
    c.lineWidth = 9; c.lineJoin = "round";
    const r = 16;
    const altigen = (cx, cy) => {
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + Math.PI / 6;
        const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.closePath(); c.stroke();
    };
    const d = r * Math.sqrt(3);
    altigen(0, 0);
    for (let i = 0; i < 6; i++) altigen(d * Math.cos((i * Math.PI) / 3), d * Math.sin((i * Math.PI) / 3));
  },
  alev(c) {
    const alev = (s, dy) => {
      c.beginPath();
      c.moveTo(0, 50 * s + dy);
      c.bezierCurveTo(30 * s, 16 * s + dy, 34 * s, -14 * s + dy, 22 * s, -32 * s + dy);
      c.bezierCurveTo(12 * s, -46 * s + dy, -12 * s, -48 * s + dy, -22 * s, -34 * s + dy);
      c.bezierCurveTo(-36 * s, -14 * s + dy, -18 * s, 14 * s + dy, 0, 50 * s + dy);
      c.closePath();
    };
    alev(1, 0); c.fill();
    c.globalCompositeOperation = "destination-out";
    alev(0.58, -6); c.fill();
    c.globalCompositeOperation = "source-over";
    alev(0.3, -16); c.fill();
  },
};
function simgeKontur(ad) {
  if (!SIMGE_CIZ[ad]) return null;
  return bellekte(`simge|${ad}`, () => {
    const m = maske(120, 120, 5, (c) => SIMGE_CIZ[ad](c));
    const dong = maskeKontur(m, 0.06, 1);
    return dong.length ? { donguler: dizi(dong), kutu: kutuBul(dong) } : null;
  });
}

// ---------------------------------------------------------------- YÜKLENEN LOGO
/**
 * Görsel tuvale çizilir, eşiklenir (şeffaf PNG'de saydam olmayan yerler,
 * ötekilerde eşikten koyu yerler; "ters" ile açık yerler), dış hatları
 * çıkarılır. Dosya köprüyle siparişe eklenir; atölyede aynı girişe geri
 * yüklenir. Yumuşak eşik (0–255 rampası) kontura düzgün kenar verir.
 */
const LOGO = { kaynak: null, ad: "", no: 0, et: null, anahtar: "" };
function logoOku(dosya) {
  if (!dosya) {
    LOGO.kaynak = null; LOGO.ad = ""; LOGO.no++; LOGO.anahtar = "";
    return Promise.resolve();
  }
  return new Promise((coz) => {
    const img = new Image();
    const url = URL.createObjectURL(dosya);
    img.onload = () => {
      const enBoy = 600;
      const w0 = img.naturalWidth || enBoy, h0 = img.naturalHeight || enBoy;
      const s = Math.min(1, enBoy / Math.max(w0, h0));
      const w = Math.max(8, Math.round(w0 * s)), h = Math.max(8, Math.round(h0 * s));
      const t = document.createElement("canvas");
      t.width = w; t.height = h;
      const kc = t.getContext("2d", { willReadFrequently: true });
      kc.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      LOGO.kaynak = { veri: kc.getImageData(0, 0, w, h).data, w, h };
      LOGO.ad = dosya.name || "logo";
      LOGO.no++;
      coz();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      LOGO.kaynak = null; LOGO.no++;
      el("ud-logo-not").textContent = "Görsel okunamadı: PNG, JPG ya da SVG yükleyin.";
      coz();
    };
    img.src = url;
  });
}
function logoKontur(esik, ters) {
  const K = LOGO.kaynak;
  if (!K) return null;
  const anahtar = `${LOGO.no}|${esik}|${ters}`;
  if (LOGO.anahtar === anahtar) return LOGO.et;
  const { veri: d, w, h } = K;
  let saydam = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 128) saydam++;
  const seffaf = saydam > w * h * 0.08;
  const E = (esik / 100) * 255;
  const pay = 4, W = w + 2 * pay, H = h + 2 * pay;
  const F = new Uint8Array(W * H);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = d[i + 3];
      const L = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      let v;
      if (seffaf && !ters) v = a;
      else v = clamp(128 + (ters ? L - E : E - L) * 4, 0, 255) * (a / 255);
      F[(y + pay) * W + x + pay] = v;
    }
  }
  const dong = alanKonturu(F, W, H, 10, 0.04, 0.4);
  LOGO.et = dong.length ? { donguler: dizi(dong), kutu: kutuBul(dong) } : null;
  LOGO.anahtar = anahtar;
  el("ud-logo-not").textContent = LOGO.et
    ? `${LOGO.ad}: logo ${ters ? "açık renkli yerlerinden" : seffaf ? "saydam arka plandan" : "koyu yerlerinden"} çıkarıldı.`
    : "Bu görselde logo seçilemedi: koyu bir logo ya da şeffaf arka planlı PNG deneyin.";
  return LOGO.et;
}
el("ud-logo-dosya").addEventListener("change", () => {
  const f = el("ud-logo-dosya").files && el("ud-logo-dosya").files[0];
  logoOku(f || null).then(() => {
    // Müşteri dosya seçince logo kendiliğinden "kendi logom" olur
    if (f && el("ud-logo").value !== "dosya" && !el("ud-logo-dosya").__adjyYukleniyor) alanlariYaz({ "ud-logo": "dosya" });
    imza = "";
    S_.yenile?.();
  });
});

// ---------------------------------------------------------------- SAHNE
await geoHazir();
const S_ = sahneKur({ tuval: el("ud-tuval"), kutu: document.querySelector(".yb-sahne") });
const BAKIS = new THREE.Vector3(-0.1, -0.8, 0.85);
const BAKIS_IZ = new THREE.Vector3(-0.05, -0.42, 1); // iz yukarıdan okunur
S_.bakis.copy(BAKIS);
const matBas = malzeme(0x2f8f46, { roughness: 0.5 });
const matSap = malzeme(0xf3f1ea, { roughness: 0.5 });
const matKab = malzeme(0xc45a3a, { roughness: 0.5 });
const matIz = new THREE.MeshStandardMaterial({ color: 0xeadfc8, roughness: 0.8 });

// "Basılınca" önizlemesi: model grubunun dışında, basılmaz, ölçülmez
const izGrup = new THREE.Group();
izGrup.name = "iz-onizleme";
izGrup.visible = false;
S_.sahne.add(izGrup);
let gorunum = "damga";

function agYap(man, mat, ad) {
  const gi = G.geometri(THREE, man);
  const g = toCreasedNormals(gi, Math.PI / 7); // düz yüzler keskin, sap yuvarlak
  gi.dispose();
  const m = ag(g, mat, ad);
  m.userData.rol = ad;
  return m;
}

// ---------------------------------------------------------------- MODEL
let SON = null;
let imza = "";

function kur() {
  const P = oku();
  const A = ayarlariDuzenle({ ...P, logoS: P.logoS, yaziS: P.yaziS });
  const yb = yuzBilgi(A);
  const s1 = metinHali(P.satir1, P), s2 = metinHali(P.satir2, P);
  const cevre = P.duzen === "logo-cevre";
  const yazilar = {
    satirlar: cevre ? [] : [s1, s2].filter(Boolean).map((s) => satirKontur(s, P.tip, P.buyuk, P.pxMm)).filter(Boolean),
    cevre: cevre ? cevreKontur(s1, s2, P.tip, P.buyuk, yb.cevre.Rdis, yb.cevre.bant, A.enInce, P.pxMm) : null,
  };
  const logo = P.duzen === "yazi" ? null : P.logo === "dosya" ? logoKontur(P.esik, P.ters) : simgeKontur(P.logo);

  // Kabartma başka renkse baş iki kabuk (gövde + kabartma) olarak gösterilir ve
  // basılır: renkli paket her kabuğu kendi filamentine atar.
  const ikiRenk = ikiRenkMi(P);
  // Yalnız renk değiştiyse geometri yeniden kurulmaz
  const yeniImza = JSON.stringify([A, P.satir1, P.satir2, P.tip, P.buyuk, P.logo, P.logo === "dosya" ? `${LOGO.no}|${P.esik}|${P.ters}` : "", P.pxMm, !!yazilar.cevre, yazilar.satirlar.length, ikiRenk]);
  if (SON && yeniImza === imza) {
    renkle(P);
    SON.P = P;
    bilgiYaz();
    return;
  }
  imza = yeniImza;

  const m = modelKur({ ...A, yazilar, logo });
  const R = m.renkli;
  const ayri = ikiRenk && R.kabartma;
  const basAglari = ayri ? [agYap(R.govde, matBas, "bas"), agYap(R.kabartma, matKab, "kabartma")] : [agYap(m.parcalar[0].man, matBas, "bas")];
  const sapAgi = agYap(m.parcalar[1].man, matSap, "sap");
  const geos = { bas: basAglari.map((a) => a.geometry), sap: [sapAgi.geometry] };
  S_.modeliYaz([...basAglari, sapAgi]);
  renkle(P);

  const olcum = olcumHesap(m.parcalar, { ikiRenk: !!ayri });
  if (SON) {
    for (const p of SON.m.parcalar) p.man.delete();
    SON.m.kabartma?.delete();
    SON.m.renkli.govde?.delete();
    SON.m.renkli.kabartma?.delete();
    if (SON.iz && !izGrup.children.some((c) => c.geometry === SON.iz)) SON.iz.dispose();
  }
  SON = { P, A, m, geos, olcum, yb, iz: null };
  if (gorunum === "iz") {
    izGoster();
    S_.kutu.setFromObject(izGrup);
    S_.isik(S_.kutu);
  }
  bilgiYaz();
  if (!S_.elleOynandi) S_.ortala();
  window.__ADJY_DAMGA = {
    hazir: true,
    olcum: { kutleG: olcum.kutleG, sureSaat: olcum.sureSaat },
    olcu: olcuYazi(),
    yerlesim: yerlesimBilgisi,
    // atölye ve test için: ölçü, bilgi, parça denetimi
    durum: () => (SON ? { olcu: SON.m.olcu, bilgi: SON.m.bilgi, denetim: SON.denetim } : null),
  };
}

function ikiRenkMi(P) {
  return P.renkKab !== "ayni" && P.renkKab !== P.renkBas;
}
function renkle(P) {
  matBas.color.set(hex(P.renkBas));
  matSap.color.set(hex(P.renkSap));
  matKab.color.set(hex(ikiRenkMi(P) ? P.renkKab : P.renkBas));
  S_.kirli = true;
}

const BICIM_AD = { daire: "daire", kare: "kare", dikdortgen: "dikdörtgen", oval: "oval", altigen: "altıgen", sekizgen: "sekizgen" };
function olcuYazi() {
  const b = SON.m.bilgi;
  return `${b.W.toFixed(0)}${b.H !== b.W ? " × " + b.H.toFixed(0) : ""} mm ${BICIM_AD[SON.P.bicim]}`;
}

/** 2B yerleşim düzenleyicisi için: yüz (düz okunan iz yönünde) ve öğe kutuları */
function yerlesimBilgisi() {
  if (!SON) return null;
  const { yb, m } = SON;
  const dis = yb.kontur.reduce((a, b) => (b.length > a.length ? b : a), yb.kontur[0] || []);
  return { w: yb.W, h: yb.H, kontur: dis, guvenli: yb.guvenli, kutular: m.bilgi.kutular };
}

// ---------------------------------------------------------------- "BASILINCA" GÖRÜNÜMÜ
function izGoster() {
  if (!SON) return;
  if (!SON.iz) {
    const iz = izKur(SON.m);
    const gi = G.geometri(THREE, iz.man);
    const g = toCreasedNormals(gi, Math.PI / 7);
    gi.dispose();
    iz.man.delete();
    SON.iz = g;
  }
  for (const c of [...izGrup.children]) {
    izGrup.remove(c);
    if (c.geometry !== SON.iz) c.geometry?.dispose();
  }
  const R = IZ_RENK[SON.P.malzeme];
  matIz.color.set(R.renk);
  matIz.roughness = R.roughness;
  const me = new THREE.Mesh(SON.iz, matIz);
  me.castShadow = true;
  me.receiveShadow = true;
  izGrup.add(me);
  izGrup.updateMatrixWorld(true);
}
function gorunumSec(g) {
  gorunum = g;
  el("ud-gor-damga").setAttribute("aria-pressed", g === "damga" ? "true" : "false");
  el("ud-gor-iz").setAttribute("aria-pressed", g === "iz" ? "true" : "false");
  if (g === "iz") izGoster();
  izGrup.visible = g === "iz";
  S_.model.visible = g === "damga";
  S_.kutu.setFromObject(g === "iz" ? izGrup : S_.model);
  S_.isik(S_.kutu);
  S_.bakis.copy(g === "iz" ? BAKIS_IZ : BAKIS);
  S_.elleOynandi = false;
  S_.ortala();
}
el("ud-gor-damga").addEventListener("click", () => gorunumSec("damga"));
el("ud-gor-iz").addEventListener("click", () => gorunumSec("iz"));

// ---------------------------------------------------------------- BİLGİ
function bilgiYaz() {
  const { P, A, m, olcum } = SON;
  const b = m.bilgi;
  el("ud-olcu-yazi").textContent = `${olcuYazi()} · ${MALZEMELER[P.malzeme].ad.toLocaleLowerCase("tr")} için`;
  const uyarilar = b.uyarilar.filter((u) => !u.startsWith("İnce çizgi"));
  if (P.logo === "dosya" && P.duzen !== "yazi" && !LOGO.kaynak) uyarilar.unshift("Logonuzu yükleyin");
  const u = el("ud-uyari");
  u.hidden = !uyarilar.length;
  u.textContent = uyarilar.join(" · ");

  el("ud-malzeme-not").textContent = MALZEME_NOT[P.malzeme];
  const dosya = P.logo === "dosya";
  el("ud-dosya-satir").hidden = !dosya;
  el("ud-esik-satir").hidden = !dosya;

  // İnce çizgi: kısa uyarı ve kalınlaştırma önerisi
  const ince = el("ud-ince");
  const kucuk = b.harfMm.some((h) => h < 3);
  ince.hidden = !b.inceVar && !kucuk;
  if (kucuk && !b.inceVar) {
    el("ud-ince-metin").textContent = "Yazı çok küçük kaldı: metni kısaltın ya da damgayı büyütün.";
    el("ud-ince-oneri").hidden = true;
  } else if (b.inceVar) {
    const sinir = A.enInce.toFixed(1).replace(".", ",");
    el("ud-ince-metin").textContent = P.kalin
      ? `Bazı çizgiler hâlâ ${sinir} mm'den ince: yazıyı kısaltın ya da damgayı büyütün.`
      : `Bazı çizgiler ${sinir} mm'den ince; ${MALZEMELER[P.malzeme].ad.toLocaleLowerCase("tr")} üzerinde iz bırakmayabilir.`;
    el("ud-ince-oneri").hidden = P.kalin;
  }

  const dB = G.denetle(m.parcalar[0].man), dS = G.denetle(m.parcalar[1].man);
  SON.denetim = { bas: dB, sap: dS };
  if (m.renkli.kabartma) {
    SON.denetim.govde = G.denetle(m.renkli.govde);
    SON.denetim.kabartma = G.denetle(m.renkli.kabartma);
  }
  tabloYaz(el("ud-tablo"), [
    ["Tabla düzeni", `${m.olcu.x.toFixed(1)} × ${m.olcu.y.toFixed(1)} mm`],
    ["Yüz", `${b.W.toFixed(1)} × ${b.H.toFixed(1)} mm, ${BICIM_AD[P.bicim]}`],
    ["Malzeme ayarı", `${MALZEMELER[P.malzeme].ad}: kabartma ${b.derin} mm, açı ${b.aci}°, en ince ${b.enInce} mm`],
    ["Baş", `${b.T} mm + ${b.derin} mm kabartma = ${m.olcu.basZ.toFixed(1)} mm`],
    ["Kırlangıç", `ağız ${BAS.agiz} / tavan ${(BAS.agiz + 2 * BAS.kanal / 3).toFixed(1)} mm, ray ${b.rayBoy.toFixed(1)} mm, boşluk ${P.tol} mm`],
    ["Sap", `topuz Ø${(2 * b.topuzR).toFixed(0)}, yaka Ø${(2 * b.yakaR).toFixed(0)}, boy ${m.olcu.sapZ.toFixed(1)} mm`],
    ["İnce çizgi", b.inceVar ? `var (${b.inceMm2.toFixed(1)} mm²)` : "yok"],
    ["Baş denetimi", `${dB.hacimCm3.toFixed(2)} cm³ · ${dB.kapali ? "kapalı" : "AÇIK"} · ${dB.kabuk} kabuk`],
    ["Sap denetimi", `${dS.hacimCm3.toFixed(2)} cm³ · ${dS.kapali ? "kapalı" : "AÇIK"} · ${dS.kabuk} kabuk`],
    ["Filament (PLA)", `${olcum.kutleG.toFixed(1)} g`],
    ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}
el("ud-ince-oneri").addEventListener("click", () => alanlariYaz({ "ud-kalin": true }));

// ---------------------------------------------------------------- ÇIKTILAR
function onEk() {
  const P = SON.P;
  return `URETICI_DAMGASI_${dosyaAdi(P.satir1 || SIMGE_ADLARI[P.logo] || "damga")}_${P.malzeme}_${P.bicim}${Math.round(P.olcu)}`;
}
function stlIndir(adlar, ek) {
  if (!SON) return;
  const geos = adlar.flatMap((a) => SON.geos[a] || []);
  if (!geos.length) return;
  // Parçalar baskı yönünde, tablaya dizili (baş solda, sap sağda).
  // İki renkli başta gövde ve kabartma aynı dosyada iki ayrı kabuk.
  indir(stl(geos, `${onEk()} ${ek}`), `${onEk()}_${ek}.stl`, "model/stl");
}
el("ud-stl-bas").addEventListener("click", () => stlIndir(["bas"], "bas"));
el("ud-stl-sap").addEventListener("click", () => stlIndir(["sap"], "sap"));
el("ud-stl-tum").addEventListener("click", () => stlIndir(["bas", "sap"], "tum"));
el("ud-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, m, olcum } = SON;
  const b = m.bilgi;
  indir(csv([
    ["Alan", "Deger"],
    ["Malzeme", MALZEMELER[P.malzeme].ad], ["Kabartma_mm", b.derin], ["Kalip_acisi_derece", b.aci], ["En_ince_cizgi_mm", b.enInce],
    ["Bicim", P.bicim], ["Yuz_mm", `${b.W.toFixed(1)} x ${b.H.toFixed(1)}`], ["Kenar", P.kenar],
    ["Duzen", P.duzen], ["Satir_1", P.satir1], ["Satir_2", P.satir2], ["Yazi_tipi", YAZI_TIPI[P.tip].ad], ["Buyuk_harf", P.buyuk ? "evet" : "hayir"],
    ["Logo", P.logo === "dosya" ? `dosya: ${LOGO.ad || "-"}` : SIMGE_ADLARI[P.logo]],
    ["Kalinlastir", P.kalin ? "evet" : "hayir"], ["Ince_cizgi_uyarisi", b.inceVar ? "var" : "yok"],
    ["Bas_rengi", RENK_AD[P.renkBas]], ["Kabartma_rengi", RENK_AD[ikiRenkMi(P) ? P.renkKab : "ayni"]], ["Sap_rengi", RENK_AD[P.renkSap]],
    ["Ray_boyu_mm", b.rayBoy.toFixed(1)], ["Gecme_boslugu_mm", P.tol],
    ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
    ["Uyarilar", b.uyarilar.join(" / ")],
  ]), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

// ---------------------------------------------------------------- BAĞLA
let gecikme = null;
formBagla((t) => {
  if (t && ["ud-olcu", "ud-bicim"].includes(t.id)) S_.elleOynandi = false;
  if (t && t.id === "ud-logo-dosya") return; // dosya okununca yenilenir
  clearTimeout(gecikme);
  gecikme = setTimeout(() => S_.yenile?.(), 120);
});
yaziTipleriniBekle(YAZI_TIPI, () => {
  onbellek.clear();
  imza = "";
  S_.yenile?.();
});
S_.dongu(kur);
