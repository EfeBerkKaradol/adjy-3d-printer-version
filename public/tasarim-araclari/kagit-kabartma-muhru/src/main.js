/* ==========================================================================
   KAĞIT KABARTMA MÜHRÜ — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te (GOFRE kalıp kurucusunun düz JS hâli). Burada:
     - yazı satırları, çember yazısı ve kapak yazısı mühür yazı tipleriyle
       (fonts/, Türkçe harflerin hepsi var) tuvale çizilip kontura çevrilir;
     - hazır simgeler tuvale çizilir; yüklenen logo eşiklenir; hepsi aynı
       kontur yolundan (foto-ortak alanKonturu) geçer;
     - alt ve üst plaka iki ağ olarak "model" grubuna konur (baskı duruşu:
       menteşe açık, tablada);
     - "Kapalı" ve "Kâğıtta" görünümleri model grubunun dışında: basılmaz,
       ölçülmez;
     - 2B yerleşim kancası, atölye tablosu, STL/CSV, Blender dışa aktarımı.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi,
  formBagla, alanlariYaz, tabloYaz, sureYaz, maske,
} from "../../_adjy/arac-ortak.js";
import { alanKonturu, alfaOku, FILAMENT_HEX, FILAMENT_AD } from "../../_adjy/foto-ortak.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { geoHazir, G } from "../../_adjy/geo.js";
import { modelKur, olcumHesap, ayarlariDuzenle, tasarimAlani, cemberBilgisi, yerlesim, KAGITLAR, KENAR_ACI } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

// Ortak listede olmayan PLA renkleri (ortak renklerden RGB uzaklığı ≥ 48)
const EK_RENK = [
  ["krem", "Krem", "#e6d9bb"], ["toprak", "Pişmiş toprak", "#c45a3a"], ["adacayi", "Adaçayı", "#a3bb8e"],
  ["altin", "Altın", "#c9a03c"], ["bakir", "Bakır", "#b5845c"],
];
const RENK_HEX = { ...FILAMENT_HEX, ...Object.fromEntries(EK_RENK.map(([k, , h]) => [k, h])) };
const RENK_AD = { ...FILAMENT_AD, ...Object.fromEntries(EK_RENK.map(([k, a]) => [k, a])) };
const hex = (ad) => RENK_HEX[ad] || "#f3f1ea";
const KAGIT_RENK = 0xf1ebdd;

const YEDEK_AILE = '"Geist", sans-serif';
const YAZI_TIPI = {
  klasik: { aile: '"KM Cormorant"', agirlik: 700, ad: "Klasik" },
  susli: { aile: '"KM Cinzel"', agirlik: 700, ad: "Süslü" },
  daktilo: { aile: '"KM Zilla"', agirlik: 700, ad: "Daktilo" },
  modern: { aile: '"KM Poppins"', agirlik: 700, ad: "Modern" },
  dar: { aile: '"KM Bebas"', agirlik: 400, ad: "Dar" },
  mono: { aile: '"KM SpaceMono"', agirlik: 700, ad: "Mono" },
};
const yaziTipi = (tip, boy) => `${tip.agirlik} ${boy}px ${tip.aile}, ${YEDEK_AILE}`;
const SIMGE_AD = { yok: "Yok", kitap: "Kitap", arma: "Arma", yildiz: "Yıldız", halka: "Yüzükler", defne: "Defne", tac: "Taç", yaprak: "Yaprak", kalem: "Tüy kalem", dosya: "Kendi logosu" };
const CERCEVE_AD = { yok: "çerçevesiz", tek: "tek kutu", cift: "çift kutu", daire: "daire", "cift-daire": "çift daire" };
const KENAR_AD = { alt: "alttan", sol: "soldan", sag: "sağdan", ust: "üstten" };

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const sec = (id, liste, yedek) => (liste.includes(el(id).value) ? el(id).value : yedek);
  const oge = (on, boyYedek, yYedek, enAz, enCok) => ({
    x: clamp(sayi(`km-${on}-x`, 0), -55, 55),
    y: clamp(sayi(`km-${on}-y`, yYedek), -55, 55),
    boy: clamp(sayi(`km-${on}-boy`, boyYedek), enAz, enCok),
  });
  return {
    satir1: el("km-satir1").value.trim().slice(0, 28),
    satir2: el("km-satir2").value.trim().slice(0, 32),
    tip: YAZI_TIPI[el("km-yazi-tipi").value] ? el("km-yazi-tipi").value : "klasik",
    simge: sec("km-simge", Object.keys(SIMGE_AD), "kitap"),
    esik: clamp(sayi("km-logo-esik", 50), 15, 85),
    ters: el("km-logo-ters").checked,
    cerceve: el("km-cerceve").value,
    cember: el("km-cember").checked,
    W: sayi("km-en", 46),
    L: sayi("km-boy", 62),
    kenar: sec("km-kenar", Object.keys(KENAR_ACI), "alt"),
    kagit: sec("km-kagit", Object.keys(KAGITLAR), "davetiye"),
    kapak: el("km-kapak").checked,
    kapakYazi: el("km-kapak-yazi").value.trim().slice(0, 20),
    kapakBoy: clamp(sayi("km-kapak-boy", 5), 3, 12),
    renkAlt: RENK_HEX[el("km-renk-alt").value] ? el("km-renk-alt").value : "lacivert",
    renkUst: RENK_HEX[el("km-renk-ust").value] ? el("km-renk-ust").value : "krem",
    s1: oge("s1", 4.8, -7, 2.5, 30),
    s2: oge("s2", 3.6, -14, 2.5, 30),
    sm: oge("simge", 18, 9, 5, 100),
    T: sayi("km-kalinlik", 3),
    c: sayi("km-mentese", 0.3),
    bosluk: el("km-bosluk").value,
    kabartma: el("km-kabartma").value,
    kose: sayi("km-kose", 6),
  };
}

// ---------------------------------------------------------------- KONTUR
const dizi = (dong) => dong.map((d) => d.map((p) => [p.x, p.y]));
function kutuBul(dong) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const d of dong) for (const p of d) {
    const x = Array.isArray(p) ? p[0] : p.x, y = Array.isArray(p) ? p[1] : p.y;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return { x0, y0, x1, y1 };
}
/** Döngüleri ölçekleyip taşır (mm) */
const yerlestir = (dong, s, dx, dy) => dong.map((d) => d.map(([x, y]) => [x * s + dx, y * s + dy]));
const maskeKontur = (m, tol, enAz) => alanKonturu(alfaOku(m), m.w, m.h, m.pxMm, tol, enAz);

const onbellek = new Map();
function bellekte(anahtar, uret) {
  if (onbellek.has(anahtar)) return onbellek.get(anahtar);
  const v = uret();
  if (onbellek.size > 80) onbellek.clear();
  onbellek.set(anahtar, v);
  return v;
}
const olcer = document.createElement("canvas").getContext("2d");
// Yazı biraz kalın çizilir (her yana 0,02 em): ince serif uçları kalıpta kopmasın
const KALINLIK = 0.04;

/**
 * Bir satır, gerçek boyunda (boy: yazı tipi boyu, mm). Satır büyük harf
 * yüksekliğinin ortasına göre ortalanır: aksanlı harfler satırı kaydırmaz.
 */
function satirKontur(metin, tipAd, boy) {
  if (!metin) return null;
  // Küçük büyük harfli yazı tipinde i noktasız basılıyor: nokta ayrıca eklenir
  if (tipAd === "klasik") metin = metin.replace(/i/g, "i\u0307");
  return bellekte(`s|${tipAd}|${boy.toFixed(2)}|${metin}`, () => {
    const tip = YAZI_TIPI[tipAd];
    const font = yaziTipi(tip, boy);
    olcer.font = font;
    const capH = olcer.measureText("H").actualBoundingBoxAscent || boy * 0.7;
    const m0 = olcer.measureText(metin);
    const ust = Math.max(m0.actualBoundingBoxAscent || boy, capH);
    const alt = m0.actualBoundingBoxDescent || 0;
    const gen = m0.width + boy * 0.8;
    const yuk = 2 * Math.max(ust - capH / 2, alt + capH / 2) + boy * 0.5;
    const pxMm = clamp(150 / boy, 6, 40);
    const m = maske(gen, yuk, pxMm, (c) => {
      c.scale(1, -1);
      c.font = font;
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
      c.fillText(metin, 0, capH / 2);
      c.lineJoin = "round";
      c.lineWidth = KALINLIK * boy;
      c.strokeText(metin, 0, capH / 2);
    });
    const dong = maskeKontur(m, clamp(boy * 0.004, 0.008, 0.04), 0.01);
    if (!dong.length) return null;
    return { donguler: dizi(dong), kutu: kutuBul(dong) };
  });
}

/**
 * Çember yazısı: birinci satır üst yayda (harfler dışa bakar), ikinci satır
 * alt yayda (soldan sağa, dik okunur). Harflerin dış ucu Rdis'te, bant
 * kalınlığında; iki satır varsa iki yanda birer nokta.
 */
function cevreKontur(ust, alt, tipAd, Rdis, bant) {
  if (!ust && !alt) return null;
  return bellekte(`c|${tipAd}|${Rdis.toFixed(2)}|${bant.toFixed(2)}|${ust}|${alt}`, () => {
    const tip = YAZI_TIPI[tipAd];
    const F0 = 20;
    olcer.font = yaziTipi(tip, F0);
    const ref = olcer.measureText("ÇĞÜŞİÖ");
    const a0 = ref.actualBoundingBoxAscent || F0 * 0.75, d0 = ref.actualBoundingBoxDescent || F0 * 0.1;
    const F = (F0 * bant) / (a0 + d0);
    const iz = 0.12; // harf arası (em)
    const harfleri = (metin) => Array.from(metin, (ch) => (tipAd === "klasik" && ch === "i" ? "i\u0307" : ch));
    const ikisi = !!(ust && alt);
    const enAci = { ust: ((ikisi ? 160 : 300) * Math.PI) / 180, alt: (120 * Math.PI) / 180 };
    const genislik = (metin, f) => {
      olcer.font = yaziTipi(tip, f);
      return harfleri(metin).map((ch) => olcer.measureText(ch).width + iz * f);
    };
    const yerlesim = (metin, altta) => {
      let f = F;
      for (let tekrar = 0; tekrar < 3; tekrar++) {
        const a = (a0 * f) / F0, d = (d0 * f) / F0;
        const Rm = altta ? Rdis - d - a / 2 : Rdis - a / 2;
        const toplam = genislik(metin, f).reduce((t, w) => t + w, 0) - iz * f;
        const sinir = altta ? enAci.alt : enAci.ust;
        if (toplam / Rm <= sinir) break;
        f *= sinir / (toplam / Rm);
      }
      const a = (a0 * f) / F0, d = (d0 * f) / F0;
      return { f, Rb: altta ? Rdis - d : Rdis - a, Rm: altta ? Rdis - d - a / 2 : Rdis - a / 2, w: genislik(metin, f) };
    };
    const pxMm = clamp(260 / Rdis, 8, 24);
    const m = maske(2 * Rdis + 2, 2 * Rdis + 2, pxMm, (c) => {
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
      c.lineJoin = "round";
      const yaz = (metin, altta) => {
        const y = yerlesim(metin, altta);
        c.font = yaziTipi(tip, y.f);
        const harfler = harfleri(metin);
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
          c.lineWidth = KALINLIK * y.f;
          c.strokeText(ch, 0, 0);
          c.restore();
          s += y.w[i];
        });
      };
      if (ust) yaz(ust, false);
      if (alt) yaz(alt, true);
      if (ikisi) {
        const r = Math.max(0.5, bant * 0.14);
        for (const x of [-1, 1]) {
          c.beginPath();
          c.arc(x * (Rdis - bant / 2), 0, r, 0, Math.PI * 2);
          c.fill();
        }
      }
    });
    const dong = maskeKontur(m, 0.012, 0.01);
    return dong.length ? { donguler: dizi(dong), kutu: kutuBul(dong) } : null;
  });
}

// ---------------------------------------------------------------- HAZIR SİMGELER
// 100 × 100 birimlik kutuda, orijin ortada, +Y yukarı; dolgu beyaz.
// Çizgiler en az ~3 birim: 18 mm'lik simgede 0,55 mm (kâğıtta seçilir).
const svgYol = (c, d, kural = "nonzero") => {
  c.save();
  c.scale(1, -1);
  c.translate(-50, -50);
  c.fill(new Path2D(d), kural);
  c.restore();
};
const SIMGE_CIZ = {
  kitap(c) {
    const sayfa = () => {
      c.beginPath();
      c.moveTo(-3, -26);
      c.bezierCurveTo(-16, -34, -34, -35, -48, -29);
      c.lineTo(-48, 31);
      c.bezierCurveTo(-34, 26, -16, 27, -3, 35);
      c.closePath();
      c.fill();
    };
    sayfa();
    c.save(); c.scale(-1, 1); sayfa(); c.restore();
    // cilt: sayfaların altında ince yay
    c.lineWidth = 4.5; c.lineCap = "round";
    c.beginPath(); c.moveTo(-48, -36); c.bezierCurveTo(-32, -42, -12, -42, 0, -34); c.bezierCurveTo(12, -42, 32, -42, 48, -36); c.stroke();
    // sayfa çizgileri oyulur
    c.globalCompositeOperation = "destination-out";
    c.lineWidth = 3;
    for (const s of [-1, 1]) {
      for (const y of [18, 8, -2, -12]) {
        c.beginPath();
        c.moveTo(s * 40, y + 2);
        c.quadraticCurveTo(s * 25, y + 1, s * 11, y + 5);
        c.stroke();
      }
    }
    c.globalCompositeOperation = "source-over";
  },
  arma(c) {
    svgYol(c, "M50 6L90 28V72L50 94L10 72V28ZM50 15L18 33V67L50 85L82 67V33Z", "evenodd");
    svgYol(c, "M50 26L68 68H60L55.5 57H44.5L40 68H32ZM50 38L46.8 50H53.2Z", "evenodd");
  },
  yildiz(c) {
    svgYol(c, "M50 4L59 41L96 50L59 59L50 96L41 59L4 50L41 41Z");
    c.globalCompositeOperation = "destination-out";
    c.beginPath(); c.arc(0, 0, 10, 0, Math.PI * 2); c.fill();
    c.globalCompositeOperation = "source-over";
    c.beginPath(); c.arc(0, 0, 5, 0, Math.PI * 2); c.fill();
  },
  halka(c) {
    c.lineWidth = 7;
    for (const x of [-14, 14]) {
      c.beginPath(); c.arc(x, -8, 25, 0, Math.PI * 2); c.stroke();
    }
    // sağ yüzüğün taşı
    c.beginPath(); c.moveTo(14, 21); c.lineTo(23, 31); c.lineTo(14, 44); c.lineTo(5, 31); c.closePath(); c.fill();
  },
  defne(c) {
    const R = 40;
    c.lineWidth = 3; c.lineCap = "round";
    for (const s of [-1, 1]) {
      c.save(); c.scale(s, 1);
      // sap: alttan yukarı, sol yarıda
      const a0 = (-100 * Math.PI) / 180, a1 = (-250 * Math.PI) / 180;
      c.beginPath(); c.arc(0, 0, R, a0, a1, true); c.stroke();
      // Yapraklar sapın büyüme yönünde (alttan yukarı), dışa ve içe 38° açık;
      // tabanı sapta, uca doğru küçülür. En uçta sapın devamında tek yaprak.
      const yaprak = (a, boy, yan) => {
        const tx = Math.sin(a), ty = -Math.cos(a); // büyüme yönü
        const nx = Math.cos(a), ny = Math.sin(a); // dışa
        const k = Math.cos(0.66), s = Math.sin(0.66) * yan;
        c.save();
        c.translate(R * nx, R * ny);
        c.rotate(Math.atan2(ty * k + ny * s, tx * k + nx * s));
        c.beginPath(); c.ellipse(boy * 0.5, 0, boy * 0.5, boy * 0.19, 0, 0, Math.PI * 2); c.fill();
        c.restore();
      };
      const N = 7;
      for (let i = 0; i < N; i++) {
        const t = (i + 0.35) / N;
        const boy = 16 - 6 * t;
        yaprak(a0 + (a1 - a0) * t, boy, 1);
        yaprak(a0 + (a1 - a0) * (t + 0.5 / N), boy * 0.92, -1);
      }
      yaprak(a1, 10, 0);
      c.restore();
    }
    // altta bağ
    c.beginPath(); c.ellipse(0, -R - 1, 6, 3.5, 0, 0, Math.PI * 2); c.fill();
  },
  tac(c) {
    c.beginPath();
    c.moveTo(-40, -20); c.lineTo(-40, 18); c.lineTo(-20, -2); c.lineTo(0, 26); c.lineTo(20, -2); c.lineTo(40, 18); c.lineTo(40, -20);
    c.closePath(); c.fill();
    for (const [x, y] of [[-40, 24], [0, 32], [40, 24]]) { c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2); c.fill(); }
    c.beginPath(); c.rect(-42, -36, 84, 11); c.fill();
    c.globalCompositeOperation = "destination-out";
    for (const x of [-22, 0, 22]) { c.beginPath(); c.arc(x, -9, 4.5, 0, Math.PI * 2); c.fill(); }
    c.globalCompositeOperation = "source-over";
  },
  yaprak(c) {
    c.rotate(-0.45);
    c.beginPath();
    c.moveTo(0, -42); c.bezierCurveTo(38, -18, 36, 24, 0, 48); c.bezierCurveTo(-36, 24, -38, -18, 0, -42);
    c.fill();
    c.lineWidth = 7; c.lineCap = "round";
    c.beginPath(); c.moveTo(0, -40); c.lineTo(0, -54); c.stroke();
    c.globalCompositeOperation = "destination-out";
    c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(0, -34); c.lineTo(0, 36); c.stroke();
    for (const y of [-14, 10]) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(18, y + 15); c.moveTo(0, y); c.lineTo(-18, y + 15); c.stroke();
    }
    c.globalCompositeOperation = "source-over";
  },
  kalem(c) {
    c.rotate(-0.62);
    c.beginPath();
    c.moveTo(0, 50); c.bezierCurveTo(20, 30, 18, -8, 2, -30); c.bezierCurveTo(-16, -8, -20, 30, 0, 50);
    c.fill();
    c.lineWidth = 4; c.lineCap = "round";
    c.beginPath(); c.moveTo(1, -28); c.lineTo(0, -52); c.stroke();
    c.globalCompositeOperation = "destination-out";
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, 44); c.lineTo(1, -24); c.stroke();
    for (const y of [30, 14, -2]) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(14, y + 8); c.moveTo(0, y - 6); c.lineTo(-13, y + 2); c.stroke();
    }
    c.globalCompositeOperation = "source-over";
  },
};
/** Simge konturu, ortalanmış, en uzun kenarı 1 birim */
function birimle(dong) {
  const k = kutuBul(dong);
  const s = 1 / Math.max(1e-6, k.x1 - k.x0, k.y1 - k.y0);
  const cx = (k.x0 + k.x1) / 2, cy = (k.y0 + k.y1) / 2;
  const d = dong.map((h) => h.map(([x, y]) => [(x - cx) * s, (y - cy) * s]));
  return { donguler: d, kutu: kutuBul(d) };
}
function simgeKontur(ad) {
  if (!SIMGE_CIZ[ad]) return null;
  return bellekte(`simge|${ad}`, () => {
    const m = maske(124, 124, 6, (c) => SIMGE_CIZ[ad](c));
    const dong = maskeKontur(m, 0.05, 1);
    return dong.length ? birimle(dizi(dong)) : null;
  });
}

// ---------------------------------------------------------------- YÜKLENEN LOGO
/**
 * Görsel tuvale çizilir, eşiklenir (şeffaf PNG'de saydam olmayan yerler,
 * ötekilerde eşikten koyu yerler; "ters" ile açık yerler), dış hatları
 * çıkarılır. Dosya köprüyle siparişe eklenir; atölyede aynı girişe geri
 * yüklenir.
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
      const enBoy = 700;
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
      el("km-logo-not").textContent = "Görsel okunamadı: PNG, JPG ya da SVG yükleyin.";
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
      F[(y + pay) * W + x + pay] = seffaf && !ters ? a : clamp(128 + (ters ? L - E : E - L) * 4, 0, 255) * (a / 255);
    }
  }
  const dong = alanKonturu(F, W, H, 10, 0.04, 0.4);
  LOGO.et = dong.length ? birimle(dizi(dong)) : null;
  LOGO.anahtar = anahtar;
  el("km-logo-not").textContent = LOGO.et
    ? `${LOGO.ad}: logo ${ters ? "açık renkli yerlerinden" : seffaf ? "saydam arka plandan" : "koyu yerlerinden"} çıkarıldı.`
    : "Bu görselde logo seçilemedi: koyu bir logo ya da şeffaf arka planlı PNG deneyin.";
  return LOGO.et;
}
el("km-logo-dosya").addEventListener("change", () => {
  const f = el("km-logo-dosya").files && el("km-logo-dosya").files[0];
  logoOku(f || null).then(() => {
    // Müşteri dosya seçince simge kendiliğinden "kendi logom" olur
    if (f && el("km-simge").value !== "dosya" && !el("km-logo-dosya").__adjyYukleniyor) alanlariYaz({ "km-simge": "dosya" });
    imza = "";
    S_.yenile?.();
  });
});

// ---------------------------------------------------------------- KÂĞIT (önizleme ve Blender)
/**
 * Kabartılmış kâğıt: iki yüzü de aynı yükseklik alanıyla kalkan ince levha
 * (kalıp alttan iter: üstte kabarık, altta çukur). Tasarım çokgenleri
 * tuvale dolu çizilir; keskin ve yumuşak iki bulanıklık karışır: düz tepe,
 * yumuşak omuz. w × h kart, merkez 0; çokgenler aynı koordinatta.
 */
function kagitGeo(poligon, w, h, { kalin = 0.3, kabarik = 0.45, adim = 0.3, aci = 0 } = {}) {
  const pxMm = 8;
  const W = Math.ceil(w * pxMm) + 2, H = Math.ceil(h * pxMm) + 2;
  const ciz = (bulanik) => {
    const t = document.createElement("canvas");
    t.width = W; t.height = H;
    const c = t.getContext("2d", { willReadFrequently: true });
    c.filter = bulanik > 0 ? `blur(${bulanik}px)` : "none";
    c.translate(W / 2, H / 2);
    c.scale(pxMm, -pxMm);
    c.rotate((aci * Math.PI) / 180);
    c.fillStyle = "#fff";
    const yol = new Path2D();
    for (const hlk of poligon) {
      hlk.forEach(([x, y], i) => (i ? yol.lineTo(x, y) : yol.moveTo(x, y)));
      yol.closePath();
    }
    c.fill(yol, "evenodd");
    return alfaOku({ ctx: c, w: W, h: H });
  };
  const a1 = ciz(0.16 * pxMm), a2 = ciz(0.6 * pxMm);
  const hAl = (x, y) => {
    const fx = clamp(x * pxMm + W / 2 - 0.5, 0, W - 1.001), fy = clamp(-y * pxMm + H / 2 - 0.5, 0, H - 1.001);
    const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
    const ornek = (a) => {
      const p = j * W + i;
      return ((a[p] * (1 - u) + a[p + 1] * u) * (1 - v) + (a[p + W] * (1 - u) + a[p + W + 1] * u) * v) / 255;
    };
    return kabarik * Math.min(1, 0.8 * ornek(a1) + 0.25 * ornek(a2));
  };
  const nx = Math.max(2, Math.ceil(w / adim)), ny = Math.max(2, Math.ceil(h / adim));
  const N = (nx + 1) * (ny + 1);
  const pos = new Float32Array(N * 2 * 3);
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const x = -w / 2 + (w * i) / nx, y = -h / 2 + (h * j) / ny;
      const z = hAl(x, y);
      const p = j * (nx + 1) + i;
      pos.set([x, y, z + kalin], p * 3);
      pos.set([x, y, z], (N + p) * 3);
    }
  }
  const ix = [];
  const id = (i, j) => j * (nx + 1) + i;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1);
      ix.push(a, b, c, a, c, d); // üst (+Z)
      ix.push(N + a, N + c, N + b, N + a, N + d, N + c); // alt (−Z)
    }
  }
  // Kenar: üstten bakınca saat yönünün tersine çevre, dışa bakan duvar
  const cevre = [];
  for (let i = 0; i < nx; i++) cevre.push(id(i, 0));
  for (let j = 0; j < ny; j++) cevre.push(id(nx, j));
  for (let i = nx; i > 0; i--) cevre.push(id(i, ny));
  for (let j = ny; j > 0; j--) cevre.push(id(0, j));
  for (let k = 0; k < cevre.length; k++) {
    const p = cevre[k], q = cevre[(k + 1) % cevre.length];
    ix.push(N + p, N + q, q, N + p, q, p);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- SAHNE
await geoHazir();
// Yazı tipleri inmeden kurma (yedek yazı tipiyle kalıp çıkmasın); inince yeniden
if (document.fonts) {
  const yukle = Object.values(YAZI_TIPI).map((t) => document.fonts.load(`${t.agirlik} 40px ${t.aile}`, "ĞğŞşİıÖöÜüÇç&·2027"));
  await Promise.race([Promise.allSettled(yukle), new Promise((r) => setTimeout(r, 4000))]);
}
const S_ = sahneKur({ tuval: el("km-tuval"), kutu: document.querySelector(".yb-sahne") });
const BAKIS = { acik: new THREE.Vector3(-0.25, -0.75, 0.9), kapali: new THREE.Vector3(-0.35, -0.8, 0.75), kagit: new THREE.Vector3(-0.08, -0.5, 1) };
S_.bakis.copy(BAKIS.acik);
const matAlt = malzeme(0x1f2f5c, { roughness: 0.5 });
const matUst = malzeme(0xe6d9bb, { roughness: 0.5 });
const matKagit = new THREE.MeshStandardMaterial({ color: KAGIT_RENK, roughness: 0.9 });

// Kapalı ve kâğıt görünümleri: model grubunun dışında, basılmaz, ölçülmez
const kapaliGrup = new THREE.Group();
kapaliGrup.name = "kapali-onizleme";
kapaliGrup.visible = false;
const kagitGrup = new THREE.Group();
kagitGrup.name = "kagit-onizleme";
kagitGrup.visible = false;
S_.sahne.add(kapaliGrup, kagitGrup);
let gorunum = "acik";

function agYap(man, mat, ad) {
  const gi = G.geometri(THREE, man);
  const g = toCreasedNormals(gi, Math.PI / 6);
  gi.dispose();
  const m = ag(g, mat, ad);
  m.userData.rol = ad;
  return { mesh: m, ham: null };
}

// ---------------------------------------------------------------- MODEL
let SON = null;
let imza = "";

/** Tasarım öğeleri (tasarım alanında, kâğıtta okunduğu yönde) ve 2B kutuları */
function ogeleriKur(P, A) {
  const ogeler = [];
  const kutular = {};
  const C = cemberBilgisi(A);
  const kutuYaz = (ad, k, dx, dy, s = 1) => {
    kutular[ad] = { cx: dx + ((k.x0 + k.x1) / 2) * s, cy: dy + ((k.y0 + k.y1) / 2) * s, w: (k.x1 - k.x0) * s, h: (k.y1 - k.y0) * s };
  };
  if (C.cember) {
    const ck = cevreKontur(P.satir1, P.satir2, P.tip, C.Rdis, C.bant);
    if (ck) ogeler.push({ ad: "cember", donguler: ck.donguler });
  } else {
    for (const [ad, metin, o] of [["s1", P.satir1, P.s1], ["s2", P.satir2, P.s2]]) {
      const sk = satirKontur(metin, P.tip, o.boy);
      if (!sk) continue;
      ogeler.push({ ad, donguler: yerlestir(sk.donguler, 1, o.x, o.y) });
      kutuYaz(ad, sk.kutu, o.x, o.y);
    }
  }
  const sk = P.simge === "yok" ? null : P.simge === "dosya" ? logoKontur(P.esik, P.ters) : simgeKontur(P.simge);
  if (sk) {
    ogeler.push({ ad: "simge", donguler: yerlestir(sk.donguler, P.sm.boy, P.sm.x, P.sm.y) });
    kutuYaz("simge", sk.kutu, P.sm.x, P.sm.y, P.sm.boy);
  }
  return { ogeler, kutular, C };
}

function kur() {
  const P = oku();
  const A = ayarlariDuzenle(P);
  const { ogeler, kutular, C } = ogeleriKur(P, A);
  const kapak = P.kapak && P.kapakYazi ? satirKontur(P.kapakYazi, P.tip, P.kapakBoy) : null;

  // Yalnız renk değiştiyse geometri yeniden kurulmaz
  const yeniImza = JSON.stringify([A, P.satir1, P.satir2, P.tip, P.simge, P.simge === "dosya" ? `${LOGO.no}|${P.esik}|${P.ters}` : "",
    P.s1, P.s2, P.sm, P.kapak, P.kapakYazi, P.kapakBoy]);
  if (SON && yeniImza === imza) {
    renkle(P);
    SON.P = P;
    SON.olcum = olcumHesap(SON.m.alt, SON.m.ust, { ikiRenk: P.renkAlt !== P.renkUst, T: SON.A.T });
    bilgiYaz();
    yayinla();
    return;
  }
  imza = yeniImza;

  const m = modelKur({ ...A, ogeler, kapak: kapak ? { donguler: kapak.donguler } : null });
  const altA = agYap(m.alt, matAlt, "alt"), ustA = agYap(m.ust, matUst, "ust");
  S_.modeliYaz([altA.mesh, ustA.mesh]);
  renkle(P);

  const olcum = olcumHesap(m.alt, m.ust, { ikiRenk: P.renkAlt !== P.renkUst, T: A.T });
  const denetim = { alt: G.denetle(m.alt), ust: G.denetle(m.ust) };
  const ba = m.alt.boundingBox(), bu = m.ust.boundingBox();
  const sinir = [0, 1, 2].map((i) => Math.max(ba.max[i], bu.max[i]) - Math.min(ba.min[i], bu.min[i]));
  const minZ = Math.min(ba.min[2], bu.min[2]);
  if (SON) {
    SON.m.alt.delete();
    SON.m.ust.delete();
    SON.kagitGeo?.dispose();
  }
  SON = { P, A, m, C, kutular, olcum, denetim, sinir, minZ, geos: { alt: altA.mesh.geometry, ust: ustA.mesh.geometry }, kagitGeo: null };
  if (gorunum !== "acik") gorunumKur();
  bilgiYaz();
  if (!S_.elleOynandi) S_.ortala();
  yayinla();
}

/** Köprünün ve testlerin okuduğu durum */
function yayinla() {
  const { olcum } = SON;
  window.__ADJY_KM = {
    hazir: true,
    olcum: { kutleG: olcum.kutleG, sureSaat: olcum.sureSaat },
    olcu: olcuYazi(),
    yerlesim: yerlesimBilgisi,
    // atölye ve test için: ölçü, denetim, çakışma
    durum: () => (SON ? {
      bilgi: SON.m.bilgi, carpisma: SON.m.carpisma, denetim: SON.denetim, sinir: SON.sinir, minZ: SON.minZ,
      kutleG: SON.olcum.kutleG, sureSaat: SON.olcum.sureSaat, tasarim: SON.m.tasarim,
    } : null),
    blender: blenderPaketi,
  };
}

function renkle(P) {
  matAlt.color.set(hex(P.renkAlt));
  matUst.color.set(hex(P.renkUst));
  S_.kirli = true;
}

function olcuYazi() {
  const { A } = SON;
  return `${A.W.toFixed(0)} × ${A.L.toFixed(0)} mm, ${CERCEVE_AD[A.cerceve]}`;
}

/** Tasarım alanında plaka konturu (menteşe tarafındaki köşeler küçük) */
function plakaKonturu(A) {
  const Y = yerlesim(A);
  const hw = A.W / 2, hh = A.L / 2;
  const nok = [];
  const yay = (cx, cy, r, a0, a1) => {
    if (r <= 0.02) { nok.push([cx, cy]); return; }
    for (let i = 0; i <= 8; i++) {
      const a = a0 + ((a1 - a0) * i) / 8;
      nok.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };
  // alt plaka: menteşe +Y tarafında (rHinge), açık kenar −Y (rOuter)
  const rb = Y.rOuter, rt = Y.rHinge;
  yay(hw - rb, -hh + rb, rb, -Math.PI / 2, 0);
  yay(hw - rt, hh - rt, rt, 0, Math.PI / 2);
  yay(-hw + rt, hh - rt, rt, Math.PI / 2, Math.PI);
  yay(-hw + rb, -hh + rb, rb, Math.PI, Math.PI * 1.5);
  const a = (-KENAR_ACI[A.kenar] * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a);
  return nok.map(([x, y]) => [x * co - y * si, x * si + y * co]);
}

/** 2B yerleşim düzenleyicisi için: tasarım alanı (kâğıtta okunduğu yönde) ve öğe kutuları */
function yerlesimBilgisi() {
  if (!SON) return null;
  const al = tasarimAlani(SON.A);
  return { w: al.w, h: al.h, kontur: plakaKonturu(SON.A), guvenli: al.guvenli, kutular: SON.kutular };
}

// ---------------------------------------------------------------- GÖRÜNÜMLER
function gorunumKur() {
  if (!SON) return;
  for (const g of [kapaliGrup, kagitGrup]) {
    for (const c of [...g.children]) g.remove(c);
  }
  const T = SON.A.T;
  if (gorunum === "kapali") {
    const a = new THREE.Mesh(SON.geos.alt, matAlt), u = new THREE.Mesh(SON.geos.ust, matUst);
    u.rotation.x = Math.PI; // menteşe ekseni (y = 0, z = T) çevresinde 180°
    u.position.z = 2 * T;
    for (const x of [a, u]) { x.castShadow = true; x.receiveShadow = true; kapaliGrup.add(x); }
  } else if (gorunum === "kagit") {
    if (!SON.kagitGeo) {
      const al = tasarimAlani(SON.A);
      const enBuyuk = Math.max(al.w, al.h) + 30;
      // kâğıtta okunduğu yön: plakadaki dönüş geri alınır
      SON.kagitGeo = kagitGeo(SON.m.tasarim, al.w + 30, al.h + 30, { aci: -KENAR_ACI[SON.A.kenar], adim: Math.max(0.22, enBuyuk / 320), kabarik: Math.min(0.5, SON.A.kabartma * 0.4) });
    }
    const me = new THREE.Mesh(SON.kagitGeo, matKagit);
    me.castShadow = true; me.receiveShadow = true;
    kagitGrup.add(me);
  }
  for (const g of [kapaliGrup, kagitGrup]) g.updateMatrixWorld(true);
}
function gorunumSec(g) {
  gorunum = g;
  for (const k of ["acik", "kapali", "kagit"]) el(`km-gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
  gorunumKur();
  S_.model.visible = g === "acik";
  kapaliGrup.visible = g === "kapali";
  kagitGrup.visible = g === "kagit";
  const hedef = g === "acik" ? S_.model : g === "kapali" ? kapaliGrup : kagitGrup;
  S_.kutu.setFromObject(hedef);
  S_.isik(S_.kutu);
  S_.bakis.copy(BAKIS[g]);
  S_.elleOynandi = false;
  S_.ortala();
}
for (const k of ["acik", "kapali", "kagit"]) el(`km-gor-${k}`).addEventListener("click", () => gorunumSec(k));

// ---------------------------------------------------------------- BİLGİ
function bilgiYaz() {
  const { P, A, m, olcum, denetim, sinir } = SON;
  const b = m.bilgi;
  el("km-olcu-yazi").textContent = `${olcuYazi()} · ${KAGITLAR[A.kagit].ad.toLocaleLowerCase("tr")} için`;
  const uyarilar = [];
  if (P.simge === "dosya" && !LOGO.kaynak) uyarilar.push("Logonuzu yükleyin");
  if (b.kirpildi) uyarilar.push("Tasarım plakaya sığmadı, kenarı kırpıldı: küçültün ya da mührü büyütün");
  if (!m.tasarim.length) uyarilar.push("Tasarım boş");
  const u = el("km-uyari");
  u.hidden = !uyarilar.length;
  u.textContent = uyarilar.join(" · ");

  const K = KAGITLAR[A.kagit];
  el("km-kagit-not").textContent = `${K.not} kâğıt için ayarlanır.`;
  el("km-dosya-satir").hidden = P.simge !== "dosya";
  el("km-esik-satir").hidden = P.simge !== "dosya";
  el("km-cember-satir").hidden = !(A.cerceve === "daire" || A.cerceve === "cift-daire");

  const f = (v, n = 2) => v.toFixed(n).replace(".", ",");
  tabloYaz(el("km-tablo"), [
    ["Tabla düzeni (açık)", `${f(sinir[0], 1)} × ${f(sinir[1], 1)} × ${f(sinir[2], 1)} mm`],
    ["Plaka", `${f(A.W, 0)} × ${f(A.L, 0)} × ${f(A.T, 1)} mm, köşe R${f(b.rOuter, 1)}`],
    ["Kâğıt", `${K.ad}: pay ${f(A.bosluk)} mm, kabartma ${f(A.kabartma)} mm`],
    ["Dişi boşluk", `${f(b.cavityDepth)} mm derin · kapak yazısı ${b.kapakVar ? f(b.coverDepth) + " mm" : "yok"}`],
    ["Menteşe", `5 boğum × ${f(b.bogum, 1)} mm, boşluk ${f(A.c)} mm, pim Ø${f(2 * b.rBase, 1)} 45°`],
    ["Kâğıt yönü", `${KENAR_AD[A.kenar]} (tasarım ${KENAR_ACI[A.kenar]}°)`],
    ["Alt denetimi", `${f(denetim.alt.hacimCm3)} cm³ · ${denetim.alt.kapali ? "kapalı" : "AÇIK"} · ${denetim.alt.kabuk} kabuk`],
    ["Üst denetimi", `${f(denetim.ust.hacimCm3)} cm³ · ${denetim.ust.kapali ? "kapalı" : "AÇIK"} · ${denetim.ust.kabuk} kabuk`],
    ["Çakışma açık / kapalı", m.carpisma ? `${f(m.carpisma.acik, 3)} / ${f(m.carpisma.kapali, 3)} mm³` : "—"],
    ["Filament (PLA)", `${f(olcum.kutleG, 1)} g${olcum.degisim ? ` (${olcum.degisim} renk değişimi dâhil)` : ""}`],
    ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
function onEk() {
  const P = SON.P;
  return `KABARTMA_MUHRU_${dosyaAdi(P.satir1 || SIMGE_AD[P.simge] || "muhur")}_${Math.round(SON.A.W)}x${Math.round(SON.A.L)}`;
}
function stlIndir(adlar, ek) {
  if (!SON) return;
  const geos = adlar.map((a) => SON.geos[a]).filter(Boolean);
  // Baskı duruşu: menteşe açık, iki plaka tablada; aynı orijin (tek parça)
  indir(stl(geos, `${onEk()} ${ek}`), `${onEk()}_${ek}.stl`, "model/stl");
}
el("km-stl-tek").addEventListener("click", () => stlIndir(["alt", "ust"], "tek-parca"));
el("km-stl-alt").addEventListener("click", () => stlIndir(["alt"], "alt"));
el("km-stl-ust").addEventListener("click", () => stlIndir(["ust"], "ust"));
el("km-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, A, m, olcum, sinir } = SON;
  const b = m.bilgi;
  indir(csv([
    ["Alan", "Deger"],
    ["Plaka_mm", `${A.W} x ${A.L} x ${A.T}`], ["Acik_olcu_mm", sinir.map((v) => v.toFixed(1)).join(" x ")],
    ["Kagit", KAGITLAR[A.kagit].ad], ["Kagit_payi_mm", A.bosluk], ["Kabartma_mm", A.kabartma], ["Disi_bosluk_mm", b.cavityDepth.toFixed(2)],
    ["Cerceve", CERCEVE_AD[A.cerceve]], ["Cember_yazisi", SON.C.cember ? "evet" : "hayir"], ["Kagit_girisi", KENAR_AD[A.kenar]],
    ["Satir_1", P.satir1], ["Satir_2", P.satir2], ["Yazi_tipi", YAZI_TIPI[P.tip].ad],
    ["Simge", P.simge === "dosya" ? `dosya: ${LOGO.ad || "-"}` : SIMGE_AD[P.simge]],
    ["Kapak_yazisi", P.kapak ? P.kapakYazi : "-"],
    ["Alt_rengi", RENK_AD[P.renkAlt]], ["Ust_rengi", RENK_AD[P.renkUst]],
    ["Mentese_boslugu_mm", A.c], ["Bogum_mm", b.bogum.toFixed(2)],
    ["Cakisma_acik_mm3", m.carpisma ? m.carpisma.acik.toFixed(4) : "-"], ["Cakisma_kapali_mm3", m.carpisma ? m.carpisma.kapali.toFixed(4) : "-"],
    ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
  ]), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

/**
 * Blender için: alt, üst (baskı duruşu, araç koordinatı, mm) ve kabartılmış
 * kâğıt (alt plakanın merkezinde, plaka koordinatında: kâğıdın alt yüzü
 * z = 0; kalıba konunca z = T'ye, y = −yCenter'a taşınır). STL'ler base64.
 */
function blenderPaketi({ kalin = 0.3, kabarik = 0.45, adim = 0.15 } = {}) {
  if (!SON) return null;
  const { A, m } = SON;
  const b64 = (buf) => {
    const u = new Uint8Array(buf);
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const kw = A.W - 2, kh = A.L - 2;
  const kg = kagitGeo(m.tasarim, kw, kh, { kalin, kabarik, adim });
  const paket = {
    alt: b64(stl([SON.geos.alt], "alt plaka")),
    ust: b64(stl([SON.geos.ust], "ust plaka")),
    kagit: b64(stl([kg], "kabartilmis kagit")),
    bilgi: {
      W: A.W, L: A.L, T: A.T, yCenter: m.bilgi.yCenter, hingeAxisZ: m.bilgi.hingeAxisZ, yStart: m.bilgi.yStart,
      kabartma: A.kabartma, bosluk: A.bosluk, kenar: A.kenar, kenarAci: KENAR_ACI[A.kenar],
      kagit: { en: kw, boy: kh, kalinlik: kalin, kabarik },
      renkler: { alt: hex(SON.P.renkAlt), ust: hex(SON.P.renkUst), kagit: "#" + KAGIT_RENK.toString(16) },
    },
  };
  kg.dispose();
  return paket;
}

// ---------------------------------------------------------------- HAZIR MÜHÜRLER
const TEMEL = {
  "km-s1-x": 0, "km-s2-x": 0, "km-simge-x": 0, "km-kapak": true, "km-kapak-boy": 5, "km-kenar": "alt", "km-cember": false,
  "km-logo-ters": false, "km-logo-esik": 50,
};
const HAZIR = {
  exlibris: {
    ...TEMEL, "km-en": 46, "km-boy": 62, "km-cerceve": "cift", "km-kagit": "ince", "km-yazi-tipi": "klasik",
    "km-simge": "kitap", "km-simge-boy": 20, "km-simge-y": 8,
    "km-satir1": "EX LIBRIS", "km-s1-boy": 4.8, "km-s1-y": -8, "km-satir2": "ELİF YILMAZ", "km-s2-boy": 3.4, "km-s2-y": -14.5,
    "km-kapak-yazi": "EX LIBRIS", "km-renk-alt": "lacivert", "km-renk-ust": "lacivert",
  },
  kurumsal: {
    ...TEMEL, "km-en": 50, "km-boy": 50, "km-cerceve": "tek", "km-kagit": "ince", "km-yazi-tipi": "modern",
    "km-simge": "arma", "km-simge-boy": 19, "km-simge-y": 5,
    "km-satir1": "ATÖLYE K.", "km-s1-boy": 4.6, "km-s1-y": -9.5, "km-satir2": "İSTANBUL · 2027", "km-s2-boy": 2.8, "km-s2-y": -15,
    "km-kapak-yazi": "ATÖLYE K.", "km-renk-alt": "siyah", "km-renk-ust": "siyah",
  },
  dugun: {
    ...TEMEL, "km-en": 50, "km-boy": 50, "km-cerceve": "yok", "km-kagit": "davetiye", "km-yazi-tipi": "susli",
    "km-simge": "defne", "km-simge-boy": 44, "km-simge-y": 0,
    "km-satir1": "E&M", "km-s1-boy": 8, "km-s1-y": 2, "km-satir2": "12.06.2027", "km-s2-boy": 3, "km-s2-y": -8,
    "km-kapak-yazi": "ELİF & MERT", "km-kapak-boy": 4.2, "km-renk-alt": "altin", "km-renk-ust": "altin",
  },
  zanaat: {
    ...TEMEL, "km-en": 60, "km-boy": 40, "km-cerceve": "tek", "km-kagit": "kalin", "km-yazi-tipi": "daktilo",
    "km-simge": "yaprak", "km-simge-boy": 15, "km-simge-x": -18.5, "km-simge-y": 0,
    "km-satir1": "ATÖLYE K.", "km-s1-boy": 5.6, "km-s1-x": 6, "km-s1-y": 3.2, "km-satir2": "EL YAPIMI · 2027", "km-s2-boy": 3, "km-s2-x": 6, "km-s2-y": -5,
    "km-kapak-yazi": "ATÖLYE K.", "km-renk-alt": "toprak", "km-renk-ust": "toprak",
  },
  daire: {
    ...TEMEL, "km-en": 50, "km-boy": 50, "km-cerceve": "cift-daire", "km-cember": true, "km-kagit": "ince", "km-yazi-tipi": "klasik",
    "km-simge": "yildiz", "km-simge-boy": 15, "km-simge-y": 0,
    "km-satir1": "ADJY TASARIM ATÖLYESİ", "km-s1-boy": 4, "km-s1-y": 0, "km-satir2": "İSTANBUL", "km-s2-boy": 3, "km-s2-y": 0,
    "km-kapak-yazi": "ADJY", "km-renk-alt": "antrasit", "km-renk-ust": "antrasit",
  },
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    alanlariYaz(HAZIR[b.dataset.hazir] || {});
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
    S_.elleOynandi = false;
  });
});

// ---------------------------------------------------------------- BAĞLA
let gecikme = null;
formBagla((t) => {
  if (t && ["km-en", "km-boy", "km-kenar"].includes(t.id)) S_.elleOynandi = false;
  if (t && t.id === "km-logo-dosya") return; // dosya okununca yenilenir
  clearTimeout(gecikme);
  gecikme = setTimeout(() => S_.yenile?.(), 90);
});
document.fonts?.addEventListener?.("loadingdone", () => {
  onbellek.clear();
  imza = "";
  S_.yenile?.();
});
// İlk açılış: sayfadaki değerler Ex Libris paketiyle aynı (kayıtlı tasarımı köprü yükler)
document.querySelector('[data-hazir="exlibris"]')?.classList.add("on");
S_.dongu(kur);
