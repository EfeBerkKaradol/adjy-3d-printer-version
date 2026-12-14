/* ==========================================================================
   KAPI NUMARASI VE İSİMLİK TABELASI — GEOMETRİ (saf, DOM'suz)

   Yalnız manifold-3d (../../_adjy/geo.js) kullanır; Node'da da çalışır.
   Yazı konturları dışarıdan gelir (main.js tarayıcı fontuyla tuvale
   çizip kontura çevirir; Node testi yer tutucu çokgen verir).

   Baskı yönü = sahne yönü: plakanın arka yüzü tablada (Z = 0), yazı
   yukarı bakar. Kapıdaki "yukarı" +Y.

     plaka  : 2B dış hat → T kalınlığında katı; üst kenarda 45° pah
              (0,2 mm'lik basamaklar: her kat bir alttakinin içinde,
              sarkma yok). Arkadan vida/askı/bant yuvaları oyulur.
     yazi   : numara + 1–2 satır + simge (+ çerçeve, yazı renginde ise)
              z = T'den kabartma kadar yükselir. Ayrı gövde, ayrı renk:
              renk değişimi tek katmanda (z = T).

   Bütün uzunluklar mm.
   ========================================================================== */
import { G } from "../../_adjy/geo.js";

export const KAT = 0.2;
export const SINIR = {
  W: [120, 230],
  H: [60, 200],
  T: [4, 8],
  cEn: [4, 8],
  kab: [1.2, 2.0],
  delikCap: [3.5, 5],
};
export const BICIMLER = ["dikdortgen", "oval", "kemer", "ev", "rakam"];
export const SIMGELER = ["yok", "yaprak", "ev", "kalp", "pati"];
export const MONTAJ = ["vida", "bant", "anahtar"];

const PAH = 1.0; // plaka üst kenar pahı (5 × 0,2 mm basamak)
const PAH_N = 5;
const CPAH = 0.6; // çerçeve üst pahı (3 basamak)
const CPAH_N = 3;
const HAVSA_EK = 4; // havşa çapı = delik + 4 (90° havşa, 2 mm derin)
export const ANAHTAR = { giris: 9, boyun: 4.6, oda: 8.6, boyunZ: 1.6, odaZ: 2.6, kayma: 9, tavan: 1.8 };
export const ANAHTAR_MIN_T = ANAHTAR.boyunZ + ANAHTAR.odaZ + ANAHTAR.tavan; // 6,0 mm
export const BANT = { en: 19, derin: 0.6 };
const RAKAM_PAY = 4.5; // yalnız rakam: harf dış hattının taşma payı
const KULAK = 17; // yalnız rakam + vida: bağ plakasının iki ucundaki delikli kulak

const kis = (v, a, b) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));
const katla = (v) => Math.round(v / KAT + 1e-9) * KAT;

/** Ayarları sınırlar içine alır (UI dışından gelen değerler de güvenli olsun) */
export function ayarlariDuzenle(A = {}) {
  const P = {
    bicim: BICIMLER.includes(A.bicim) ? A.bicim : "dikdortgen",
    W: kis(+A.W, ...SINIR.W),
    H: kis(+A.H, ...SINIR.H),
    T: katla(kis(+A.T, ...SINIR.T)),
    cerceve: !!A.cerceve,
    cEn: kis(+A.cEn, ...SINIR.cEn),
    kab: katla(kis(+A.kab, ...SINIR.kab)),
    hiza: ["orta", "sol", "yan"].includes(A.hiza) ? A.hiza : "orta",
    simge: SIMGELER.includes(A.simge) ? A.simge : "yok",
    montaj: MONTAJ.includes(A.montaj) ? A.montaj : "vida",
    delik: +A.delik === 4 ? 4 : 2,
    delikCap: kis(+A.delikCap || 4, ...SINIR.delikCap),
    cerceveRenk: A.cerceveRenk === "plaka" ? "plaka" : "yazi",
    renkPlaka: A.renkPlaka ?? 0x1d2a52,
    renkYazi: A.renkYazi ?? 0xf3f1ea,
    yer: { numara: yerDuzenle(A.yer && A.yer.numara), yazi: yerDuzenle(A.yer && A.yer.yazi) },
  };
  P.uyarilar = [];
  if (P.montaj === "anahtar" && P.T < ANAHTAR_MIN_T) {
    P.T = ANAHTAR_MIN_T;
    P.uyarilar.push(`Gizli askı yuvası için plaka ${ANAHTAR_MIN_T.toFixed(0)} mm kalınlığa çıkarıldı`);
  }
  if (P.bicim === "rakam") P.cerceve = false;
  return P;
}

/** Öğe yerleşimi: otomatik yerden kaydırma (mm, y yukarı) ve ölçek (oran) */
function yerDuzenle(y = {}) {
  return { x: kis(+y.x || 0, -150, 150), y: kis(+y.y || 0, -150, 150), s: kis(+y.s || 1, 0.3, 2.5) };
}

/**
 * Öğe grubunu kendi merkezinde ölçekler, kaydırır; güvenli alandan (sinir:
 * [x0, y0, x1, y1]) taşmaz. Etkin değerleri ve son kutuyu döner.
 */
function yerUygula(k, liste, yer, sinir) {
  if (!liste.length) return null;
  const cs = k(G.CS.union(liste));
  if (bos(cs)) return null;
  const b = cs.bounds();
  const w = b.max[0] - b.min[0], h = b.max[1] - b.min[1];
  const cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2;
  const [x0, y0, x1, y1] = sinir;
  const s = Math.max(0.05, Math.min(yer.s, (x1 - x0) / w, (y1 - y0) / h));
  const nx = kis(cx + yer.x, x0 + (w * s) / 2, x1 - (w * s) / 2);
  const ny = kis(cy + yer.y, y0 + (h * s) / 2, y1 - (h * s) / 2);
  const son = k(k(k(cs.translate([-cx, -cy])).scale(s)).translate([nx, ny]));
  return { cs: son, etkin: { x: nx - cx, y: ny - cy, s }, kutu: { cx: nx, cy: ny, w: w * s, h: h * s } };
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

const cokgenCS = (k, noktalar, kural = "EvenOdd") =>
  k(new G.CS([noktalar.map((q) => (Array.isArray(q) ? q : [q.x, q.y]))], kural));

/** Kontur listesi (iç içe döngüler: dış hat + delik) → kesit. Yön fark etmez (EvenOdd). */
export function konturdanKesit(k, donguler) {
  const temiz = donguler
    .map((d) => d.map((q) => (Array.isArray(q) ? q : [q.x, q.y])))
    .filter((d) => d.length >= 3);
  if (!temiz.length) return null;
  return k(new G.CS(temiz, "EvenOdd"));
}

const elips = (k, rx, ry, n = 48) => k(k(G.CS.circle(1, n)).scale([rx, ry]));
const tasi = (k, c, x, y) => k(c.translate([x, y]));

function yuvarlakDikdortgen(k, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2 - 0.01, h / 2 - 0.01));
  const ic = k(G.CS.square([w - 2 * r, h - 2 * r], true));
  return r > 0.01 ? ofs(k, ic, r, 96) : ic;
}

/** Hap (stadyum): (x, y0)'dan (x, y1)'e, en w */
function hap(k, x, y0, y1, w) {
  const r = w / 2;
  const govde = tasi(k, k(G.CS.square([w, Math.max(0.01, y1 - y0)], true)), x, (y0 + y1) / 2);
  return k(G.CS.union([govde, tasi(k, k(G.CS.circle(r, 40)), x, y0), tasi(k, k(G.CS.circle(r, 40)), x, y1)]));
}

/**
 * Round birleşimli öteleme + sadeleştirme. Sadeleştirmeden kalan yüzlerce
 * neredeyse aynı nokta, katı birleşimlerini saniyelerden dakikalara çıkarıyordu.
 */
function ofs(k, c, d, seg = 48) {
  return k(k(c.offset(d, "Round", 2, seg)).simplify(0.015));
}

/** Açma (önce içe, sonra dışa): r'den keskin dışbükey köşeleri yuvarlar */
const acma = (k, c, r) => ofs(k, ofs(k, c, -r, 64), r, 64);
/** Kapama (önce dışa, sonra içe): içbükey köşeleri ve dar boşlukları doldurur */
const kapama = (k, c, r) => ofs(k, ofs(k, c, r, 64), -r, 64);

const bos = (c) => !c || c.isEmpty() || c.area() < 1e-3;

// ---------------------------------------------------------------- PLAKA DIŞ HATLARI
function disHat(k, P) {
  const { W, H } = P;
  if (P.bicim === "oval") return { hat: elips(k, W / 2, H / 2, 160), ustSinir: Infinity };
  if (P.bicim === "kemer") {
    const s = Math.min(H * 0.42, W * 0.3); // yay yüksekliği
    const R = (W * W) / 4 / (2 * s) + s / 2;
    const cy = H / 2 - R;
    const a0 = Math.asin(Math.min(1, W / 2 / R));
    const n = 72;
    const pts = [[-W / 2, -H / 2], [W / 2, -H / 2]];
    // yay: sağ uçtan (θ = a0) sol uca (θ = −a0)
    for (let i = 0; i <= n; i++) {
      const t = a0 - (2 * a0 * i) / n;
      pts.push([R * Math.sin(t), cy + R * Math.cos(t)]);
    }
    const hat = acma(k, cokgenCS(k, pts), 8);
    return { hat, ustSinir: Infinity };
  }
  if (P.bicim === "ev") {
    const e = W * 0.07;
    const cH = Math.min(H * 0.42, W * 0.36);
    const yE = H / 2 - cH;
    const govde = cokgenCS(k, [
      [-W / 2 + e, -H / 2], [W / 2 - e, -H / 2], [W / 2 - e, yE], [W / 2, yE], [0, H / 2], [-W / 2, yE], [-W / 2 + e, yE],
    ]);
    const x0 = W * 0.17, x1 = x0 + Math.max(9, W * 0.075);
    const baca = tasi(k, k(G.CS.square([x1 - x0, cH * 0.86], false)), x0, yE);
    const hat = acma(k, k(govde.add(baca)), 2.5);
    return { hat, ustSinir: yE + cH * 0.48 };
  }
  const r = Math.min(12, H * 0.14, W * 0.14);
  return { hat: yuvarlakDikdortgen(k, W, H, r), ustSinir: Infinity };
}

// ---------------------------------------------------------------- SİMGELER (birim yükseklik, ortalı)
function simgeKur(k, tur) {
  let c = null;
  if (tur === "kalp") {
    const pts = [];
    for (let i = 0; i < 96; i++) {
      const t = (i / 96) * Math.PI * 2;
      pts.push([16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]);
    }
    c = cokgenCS(k, pts);
  } else if (tur === "yaprak") {
    const sag = [], sol = [];
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const w = 0.27 * Math.sin(Math.PI * t) ** 0.9 * (1 - 0.15 * t);
      sag.push([w, t - 0.5]);
      sol.push([-w, t - 0.5]);
    }
    const yaprak = cokgenCS(k, [...sag, ...sol.reverse().slice(1, -1)]);
    const sap = tasi(k, k(G.CS.square([0.075, 0.2], true)), 0, -0.56);
    const damar = tasi(k, k(G.CS.square([0.045, 0.7], true)), 0, -0.05);
    c = k(k(k(yaprak.add(sap)).subtract(damar)).rotate(-28));
  } else if (tur === "ev") {
    const govde = cokgenCS(k, [[-0.36, -0.5], [0.36, -0.5], [0.36, 0.04], [0.5, 0.0], [0, 0.5], [-0.5, 0.0], [-0.36, 0.04]]);
    const baca = tasi(k, k(G.CS.square([0.12, 0.3], false)), 0.2, 0.12);
    const kapi = tasi(k, k(G.CS.square([0.18, 0.36], false)), -0.09, -0.55);
    const pencere = tasi(k, k(G.CS.square([0.13, 0.13], false)), 0.14, -0.22);
    c = k(k(k(govde.add(baca)).subtract(kapi)).subtract(pencere));
  } else if (tur === "pati") {
    const parcalar = [tasi(k, elips(k, 0.3, 0.23), 0, -0.2)];
    for (const [x, y, rx, ry, a] of [[-0.37, 0.1, 0.1, 0.135, 25], [0.37, 0.1, 0.1, 0.135, -25], [-0.13, 0.31, 0.11, 0.145, 8], [0.13, 0.31, 0.11, 0.145, -8]]) {
      parcalar.push(tasi(k, k(elips(k, rx, ry).rotate(a)), x, y));
    }
    c = k(G.CS.union(parcalar));
  }
  if (!c || bos(c)) return null;
  const b = c.bounds();
  const h = b.max[1] - b.min[1];
  const w = b.max[0] - b.min[0];
  const birim = k(k(c.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2])).scale(1 / h));
  return { cs: birim, oran: w / h };
}

// ---------------------------------------------------------------- BÖLGE TARAMASI
function yatayKesisim(polys, y) {
  const xs = [];
  for (const p of polys) {
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [x1, y1] = p[i], [x2, y2] = p[j];
      if ((y1 > y) !== (y2 > y)) xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
    }
  }
  return xs.sort((a, b) => a - b);
}
function dikeyKesisim(polys, x) {
  const ys = [];
  for (const p of polys) {
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [x1, y1] = p[i], [x2, y2] = p[j];
      if ((x1 > x) !== (x2 > x)) ys.push(y1 + ((x - x1) * (y2 - y1)) / (x2 - x1));
    }
  }
  return ys.sort((a, b) => a - b);
}
const araliktaki = (ds, v) => {
  for (let i = 0; i + 1 < ds.length; i += 2) if (ds[i] <= v && v <= ds[i + 1]) return [ds[i], ds[i + 1]];
  return null;
};
/** y0..y1 bandı boyunca, xRef'i içeren ve her satırda bölgede kalan en geniş [L, R] */
function bantAraligi(polys, y0, y1, xRef = 0) {
  let L = -Infinity, R = Infinity;
  const n = 10;
  const e = Math.min(0.05, (y1 - y0) / 4);
  for (let i = 0; i <= n; i++) {
    const y = y0 + e + ((y1 - y0 - 2 * e) * i) / n;
    const a = araliktaki(yatayKesisim(polys, y), xRef);
    if (!a) return null;
    L = Math.max(L, a[0]);
    R = Math.min(R, a[1]);
  }
  return R > L ? [L, R] : null;
}

// ---------------------------------------------------------------- YERLEŞİM
/**
 * Öğeler: numara {cs, kutu}, satırlar [{cs, kutu}], simge {cs, oran}.
 * kutu: öğenin ölçeklenecek çerçevesi (numarada mürekkep sınırı, satırda
 * yazı tipinin üst-alt payı: "Ali" ile "Ayşe" aynı boyda çıksın).
 */
function grupGen(o, h) {
  const nW = o.numara ? h * o.numara.oran : 0;
  const sH = o.numara ? h * 0.62 : h;
  const sW = o.simge ? sH * o.simge.oran : 0;
  const ara = o.numara && o.simge ? h * 0.16 : 0;
  return nW + sW + ara;
}
function grupYerles(k, o, x0, yb, h, cikti) {
  const sH = o.numara ? h * 0.62 : h;
  const sW = o.simge ? sH * o.simge.oran : 0;
  const ara = o.numara && o.simge ? h * 0.16 : 0;
  if (o.simge) cikti.push(tasi(k, k(o.simge.cs.scale(sH)), x0 + sW / 2, yb + h / 2));
  if (o.numara) cikti.push(ogeYerles(k, o.numara, x0 + sW + ara, yb, h));
}
function ogeYerles(k, oge, x0, yb, h) {
  const { kutu } = oge;
  const s = h / (kutu.y1 - kutu.y0);
  return k(k(k(oge.cs.translate([-kutu.x0, -kutu.y0])).scale(s)).translate([x0, yb]));
}
const ogeOran = (oge) => (oge.kutu.x1 - oge.kutu.x0) / (oge.kutu.y1 - oge.kutu.y0);

function yerlesim(k, P, bolge, ustSinir, o) {
  const polys = bolge.toPolygons();
  // Numara grubu (numara + simge) ve yazı satırları ayrı toplanır:
  // müşteri ikisini 2B düzenleyicide ayrı ayrı kaydırıp ölçekler.
  const cikti = [];
  const ciktiY = [];
  const bilgi = { numaraMm: 0, satirMm: [] };
  const grupVar = !!(o.numara || o.simge);
  const satirlar = o.satirlar;
  if (!grupVar && !satirlar.length) return { cikti, ciktiY, bilgi };

  const ds = dikeyKesisim(polys, 1e-4);
  let dik = araliktaki(ds, 0);
  for (let i = 0; !dik && i + 1 < ds.length; i += 2) if (!dik || ds[i + 1] - ds[i] > dik[1] - dik[0]) dik = [ds[i], ds[i + 1]];
  if (!dik) return { cikti, ciktiY, bilgi };
  const yb = dik[0], yt = Math.min(dik[1], ustSinir);
  const orta = (yb + yt) / 2;
  const span = yt - yb;

  // ---------- Yan yana: numara solda, satırlar sağında
  if (P.hiza === "yan" && grupVar && satirlar.length) {
    const hN0 = span * 0.8;
    // Genişlik numara grubu ile satır sütunu arasında paylaştırılır: ikisinin
    // de okunur kaldığı (satır ≈ numaranın üçte biri) en iyi bölüşüm aranır.
    // Numara küçüldükçe bant daralır, biçimin geniş ortasına iner (kemer, oval).
    const enOran = Math.max(...satirlar.map(ogeOran));
    const satirOran = satirlar.length > 1 ? 0.34 : 0.42;
    let hN = hN0, hT = 0, bant = null, gen = 0, gx = 0;
    for (let tekrar = 0; tekrar < 5; tekrar++) {
      bant = bantAraligi(polys, orta - hN / 2, orta + hN / 2) || [-P.W / 2, P.W / 2];
      gen = bant[1] - bant[0];
      gx = gen * 0.05;
      let enIyi = -1, yN = hN, yT = hT;
      for (let phi = 0.2; phi <= 0.8001; phi += 0.02) {
        const h1 = Math.min(hN0, (gen * 0.98 * phi) / grupGen(o, 1));
        const h2 = Math.min(h1 * satirOran, (gen * 0.98 * (1 - phi) - gx) / enOran);
        const puan = Math.min(h1, (h2 / satirOran) * 1.15);
        if (h2 > 0 && puan > enIyi) { enIyi = puan; yN = h1; yT = h2; }
      }
      const durdu = Math.abs(yN - hN) < 0.2;
      hN = yN; hT = yT;
      if (durdu) break;
    }
    // son bant bu yükseklikte: genişlik aşılmasın
    bant = bantAraligi(polys, orta - hN / 2, orta + hN / 2) || bant;
    gen = bant[1] - bant[0];
    const f = Math.min(1, (gen * 0.98) / (grupGen(o, hN) + gx + enOran * hT));
    hN *= f; hT *= f;
    const wN = grupGen(o, hN);
    const araT = hT * 0.25;
    const top = wN + gx + enOran * hT;
    const x0 = (bant[0] + bant[1]) / 2 - top / 2;
    grupYerles(k, o, x0, orta - hN / 2, hN, cikti);
    const xT = x0 + wN + gx;
    const yuk = satirlar.length * hT + (satirlar.length - 1) * araT;
    let y = orta + yuk / 2;
    for (const s of satirlar) {
      y -= hT;
      ciktiY.push(ogeYerles(k, s, xT, y, hT));
      bilgi.satirMm.push(hT);
      y -= araT;
    }
    bilgi.numaraMm = o.numara ? hN : 0;
    return { cikti, ciktiY, bilgi };
  }

  // ---------- Alt alta (ortalı ya da sola dayalı)
  const satirAgirlik = grupVar ? (satirlar.length > 1 ? 0.3 : 0.36) : (satirlar.length > 1 ? 0.5 : 0.62);
  const sira = [];
  if (grupVar) sira.push({ agirlik: 1, gen: (h) => grupGen(o, h), yerles: (x, y, h) => grupYerles(k, o, x, y, h, cikti), tur: "grup" });
  for (const s of satirlar) sira.push({ agirlik: satirAgirlik, gen: (h) => ogeOran(s) * h, yerles: (x, y, h) => ciktiY.push(ogeYerles(k, s, x, y, h)), tur: "satir" });
  const araOran = 0.13;
  const toplamAgirlik = sira.reduce((t, r) => t + r.agirlik, 0) + araOran * (sira.length - 1);
  const u = span / toplamAgirlik;
  const ara = araOran * u;
  // Ağırlığa göre dağıt; sonra yığın ortalanarak adım adım sığdırılır:
  // sığmayan satır en çok %12 küçülür, yığın daralınca satırlar biçimin
  // geniş ortasına kayar (oval, kemer, ev çatısı); yer açılan büyür.
  for (const r of sira) r.h = r.taban = r.agirlik * u;
  const konumla = () => {
    const yuk = sira.reduce((t, r) => t + r.h, 0) + ara * (sira.length - 1);
    let y = orta + yuk / 2;
    for (const r of sira) {
      r.y1 = y;
      r.y0 = y - r.h;
      r.bant = bantAraligi(polys, r.y0, r.y1) || [0, 0];
      y -= r.h + ara;
    }
    if (P.hiza === "sol") {
      // sola dayalı: bütün satırlar ortak bir sol kenardan başlar
      const L = Math.max(...sira.map((r) => r.bant[0]));
      for (const r of sira) r.bant = [L, Math.max(L, r.bant[1])];
    }
  };
  for (let gecis = 0; gecis < 40; gecis++) {
    konumla();
    let degisti = false;
    for (const r of sira) {
      const oran = ((r.bant[1] - r.bant[0]) * 0.97) / Math.max(1e-6, r.gen(r.h));
      if (oran < 0.999) { r.h *= Math.max(oran, 0.88); degisti = true; }
      else if (oran > 1.02 && r.h < r.taban - 1e-3) { r.h = Math.min(r.taban, r.h * Math.min(oran, 1.04)); degisti = true; }
    }
    if (!degisti) break;
  }
  konumla();
  for (const r of sira) {
    const oran = ((r.bant[1] - r.bant[0]) * 0.97) / Math.max(1e-6, r.gen(r.h));
    if (oran < 1) r.h *= Math.max(0.02, oran); // son güvence: satır kendi yerinde küçülür
  }
  for (const r of sira) {
    const g = r.gen(r.h);
    const yb0 = (r.y0 + r.y1) / 2 - r.h / 2;
    const x0 = P.hiza === "sol" ? r.bant[0] : (r.bant[0] + r.bant[1]) / 2 - g / 2;
    r.yerles(x0, yb0, r.h);
    if (r.tur === "grup") bilgi.numaraMm = o.numara ? r.h : 0;
    else bilgi.satirMm.push(r.h);
  }
  return { cikti, ciktiY, bilgi };
}

// ---------------------------------------------------------------- 3B YARDIMCILAR
/** Kesiti z0'dan h kadar çeker; üstteki pah kadarlık kısım n basamakta içe çekilir */
function basamakli(k, c, z0, h, pah, n) {
  pah = Math.min(pah, h * 0.5);
  // Her dilim z0'dan kendi üstüne kadar uzanır (iç içe): dilimler arasında
  // kayan nokta yüzünden açılan 1e-15'lik aralık ayrı kabuk bırakmaz.
  const parcalar = [k(k(c.extrude(h - pah)).translate([0, 0, z0]))];
  for (let i = 1; i <= n; i++) {
    const ic = ofs(k, c, (-pah * i) / n, 64);
    if (bos(ic)) break;
    parcalar.push(k(k(ic.extrude(h - pah + (pah * i) / n)).translate([0, 0, z0])));
  }
  return k(G.M.union(parcalar));
}

/** İç kısımda, verilen yönde en uçtaki nokta (delik yerleri) */
function uctaNokta(polys0, d, tercihY) {
  const polys = polys0.map((p) => {
    const q = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5));
      for (let j = 0; j < n; j++) q.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
    }
    return q;
  });
  let en = -Infinity;
  for (const p of polys) for (const q of p) en = Math.max(en, q[0] * d[0] + q[1] * d[1]);
  let sec = null, fark = Infinity;
  for (const p of polys) {
    for (const q of p) {
      if (q[0] * d[0] + q[1] * d[1] < en - (tercihY === undefined ? 1e-6 : 0.6)) continue;
      const f = tercihY === undefined ? 0 : Math.abs(q[1] - tercihY);
      if (f < fark) { fark = f; sec = q; }
    }
  }
  return sec ? [sec[0], sec[1]] : null;
}

const icindeMi = (k, ayak, alan) => bos(k(ayak.subtract(alan)));

// ---------------------------------------------------------------- MODEL
/**
 * @param {object} A  ayarlar (bkz. ayarlariDuzenle) +
 *   yazilar: { numara: {donguler, kutu}, satirlar: [{donguler, kutu}] }
 *     donguler: [[{x,y}|[x,y]...], ...] (mm ya da herhangi bir birim; kutu aynı birimde)
 *     kutu: {x0, y0, x1, y1}  ölçeklenecek çerçeve
 * @returns {{ parcalar, olcu, bilgi, P }}
 */
export function modelKur(A) {
  const P = ayarlariDuzenle(A);
  const k = izleyici();
  const uyari = P.uyarilar;
  const yazilar = A.yazilar || {};

  // ----- içerik öğeleri
  const o = { numara: null, simge: null, satirlar: [] };
  const nk = yazilar.numara && yazilar.numara.donguler && konturdanKesit(k, yazilar.numara.donguler);
  if (nk && !bos(nk)) {
    o.numara = { cs: nk, kutu: yazilar.numara.kutu || kutuBul(nk) };
    o.numara.oran = ogeOran(o.numara);
  }
  for (const s of yazilar.satirlar || []) {
    const sk = s && s.donguler && konturdanKesit(k, s.donguler);
    if (sk && !bos(sk)) o.satirlar.push({ cs: sk, kutu: s.kutu || kutuBul(sk) });
  }
  if (P.simge !== "yok") o.simge = simgeKur(k, P.simge);

  let hat, ustSinir = Infinity;
  const delikler = [];
  const anahtarlar = [];
  let icerik = [];
  let bilgi = { numaraMm: 0, satirMm: [] };
  const yer = {}; // 2B düzenleyici için: öğe kutuları ve etkin kaydırma/ölçek
  let guvenli = null;
  const havsaR = (P.delikCap + HAVSA_EK) / 2;

  if (P.bicim === "rakam" && (o.numara || o.simge)) {
    // ----- Yalnız rakam: harflerin birleşik dış hattı + arkadan bağ plakası
    const kulak = P.montaj === "vida" ? KULAK : 0;
    const grup = { numara: o.numara, simge: o.simge };
    const oran = grupGen(grup, 1);
    const enW = P.W - 2 * (RAKAM_PAY + kulak) - 2;
    const enH = P.H - 2 * RAKAM_PAY - 2;
    const h = Math.min(enH, enW / oran);
    const w = grupGen(grup, h);
    grupYerles(k, grup, -w / 2, -h / 2, h, icerik);
    bilgi.numaraMm = o.numara ? h : 0;
    const birlesik = k(G.CS.union(icerik));
    const b = birlesik.bounds();
    const hb = Math.max(20, Math.min(h * 0.42, enH));
    const yc = (b.min[1] + b.max[1]) / 2;
    const bag = yuvarlakDikdortgen(k, b.max[0] - b.min[0] + 2 * (RAKAM_PAY + kulak), hb, Math.min(hb / 2, 9));
    const bagT = tasi(k, bag, (b.min[0] + b.max[0]) / 2, yc);
    hat = kapama(k, k(ofs(k, birlesik, RAKAM_PAY, 48).add(bagT)), 4);
    hat = acma(k, hat, 1.2);
    // Harflerin iç boşlukları (0, 4, 6, 8, 9, B, D) plakada delik kalmaz:
    // yalnız dış hatlar; numara bu dolu zeminin üstüne kabarır
    const dislar = hat.toPolygons().filter((p) => alanIsaretli(p) > 0);
    hat = k(new G.CS(dislar, "Positive"));
    if (o.satirlar.length) uyari.push("Yalnız rakam biçiminde satırlar basılmaz: yalnız numara ve simge");
    if (P.montaj === "vida") {
      const x0 = b.min[0] - RAKAM_PAY - kulak / 2, x1 = b.max[0] + RAKAM_PAY + kulak / 2;
      delikler.push([x0, yc], [x1, yc]);
      if (P.delik === 4) uyari.push("Yalnız rakam biçiminde iki delik açılır (bağ plakasının uçlarında)");
    }
    ustSinir = Infinity;
  } else {
    if (P.bicim === "rakam") uyari.push("Numara boş: düz plaka kullanıldı");
    const d = disHat(k, { ...P, bicim: P.bicim === "rakam" ? "dikdortgen" : P.bicim });
    hat = d.hat;
    ustSinir = d.ustSinir;
    const cerceveIc = P.cerceve ? P.cEn + PAH : PAH;
    // ----- vida delikleri: iç kısımda, köşelerde (4) ya da yanlarda (2)
    if (P.montaj === "vida") {
      const a = cerceveIc + havsaR + 2.6;
      const ic = ofs(k, hat, -a, 64);
      const polys = ic.toPolygons();
      const bb = hat.bounds();
      const ortaY = (bb.min[1] + bb.max[1]) / 2;
      const yonler = P.delik === 4 ? [[-1, 1], [1, 1], [-1, -1], [1, -1]] : [[-1, 0], [1, 0]];
      for (const yon of yonler) {
        const q = uctaNokta(polys, yon, P.delik === 4 ? undefined : ortaY);
        if (q) delikler.push(q);
      }
    }
    // ----- içerik bölgesi
    const pay = P.cerceve ? cerceveIc + 3.2 : PAH + 4.5;
    let bolge = ofs(k, hat, -pay, 64);
    for (const [x, y] of delikler) bolge = k(bolge.subtract(tasi(k, k(G.CS.circle(havsaR + 3, 40)), x, y)));
    const y_ = yerlesim(k, P, bolge, ustSinir, o);
    bilgi = y_.bilgi;
    // Müşterinin 2B yerleşimi: otomatik yerden kaydır, ölçekle; içerik bölgesinde kal
    const bb = bolge.bounds();
    const sinir = [bb.min[0], bb.min[1], bb.max[0], Math.min(bb.max[1], ustSinir)];
    guvenli = sinir;
    for (const [ad, liste] of [["numara", y_.cikti], ["yazi", y_.ciktiY]]) {
      const r = yerUygula(k, liste, P.yer[ad], sinir);
      if (!r) continue;
      icerik.push(r.cs);
      yer[ad] = { etkin: r.etkin, kutu: r.kutu };
      if (ad === "numara") bilgi.numaraMm *= r.etkin.s;
      else bilgi.satirMm = bilgi.satirMm.map((h) => h * r.etkin.s);
    }
  }

  // ----- içerik kesiti: ince çizgileri ayıkla, kenara ve deliklere taşmasın
  let yaziCS = icerik.length ? k(G.CS.union(icerik)) : null;
  if (yaziCS) {
    yaziCS = ofs(k, ofs(k, yaziCS, -0.4, 24), 0.4, 24);
    const kenar = P.bicim === "rakam" ? 1.2 : P.cerceve ? P.cEn + PAH + 1.0 : PAH + 1.5;
    yaziCS = k(yaziCS.intersect(ofs(k, hat, -kenar, 64)));
    for (const [x, y] of delikler) yaziCS = k(yaziCS.subtract(tasi(k, k(G.CS.circle(havsaR + 1.5, 40)), x, y)));
    yaziCS = k(yaziCS.simplify(0.01));
    if (bos(yaziCS)) yaziCS = null;
  }
  if (bilgi.numaraMm && bilgi.numaraMm < 15 && o.numara) uyari.push("Numara küçük kaldı: tabelayı büyütün ya da metni kısaltın");
  if (bilgi.satirMm.some((h) => h < 7)) uyari.push("Yazı satırı çok küçük kaldı (7 mm altı): metni kısaltın ya da tabelayı büyütün");

  // ----- plaka gövdesi
  const T = P.T;
  let plaka = basamakli(k, hat, 0, T, PAH, PAH_N);

  // çerçeve: plakanın üst yüzü kenarından cEn eninde halka; kabartma kadar yükselir
  let cerceve = null;
  if (P.cerceve) {
    const dis = ofs(k, hat, -PAH, 64);
    const ic = ofs(k, hat, -(PAH + P.cEn), 64);
    const halka = k(dis.subtract(ic));
    if (!bos(halka)) {
      // Plaka renginde çerçeve plakayla tek gövde olur: 0,2 mm içine gömülür
      const gom = P.cerceveRenk === "plaka" ? KAT : 0;
      cerceve = basamakli(k, halka, T - gom, P.kab + gom, CPAH, CPAH_N);
    }
  }

  // vida delikleri: Ø delik boydan boya + 90° havşa üstte
  for (const [x, y] of delikler) {
    const r = P.delikCap / 2;
    const delik = k(k(G.M.cylinder(T + 2, r, r, 40)).translate([x, y, -1]));
    // 45° koni: z = T − (havşaR − r)'de r, z = T + 1'de havşaR + 1
    const kz = havsaR - r;
    const koni = k(k(G.M.cylinder(kz + 1, r, havsaR + 1, 48)).translate([x, y, T - kz]));
    plaka = k(k(plaka.subtract(delik)).subtract(koni));
  }

  // arkadan gizli askı (anahtar deliği): giriş dairesi altta, kayma yolu yukarı (+Y)
  if (P.montaj === "anahtar") {
    const KA = ANAHTAR;
    const bb = hat.bounds();
    const gen = bb.max[0] - bb.min[0];
    const xs = gen >= 150 ? [-gen * 0.27, gen * 0.27].map((x) => x + (bb.min[0] + bb.max[0]) / 2) : [(bb.min[0] + bb.max[0]) / 2];
    const alan = ofs(k, hat, -3, 64);
    for (const x of xs) {
      let bulundu = null;
      const yUst = bb.max[1] - (bb.max[1] - bb.min[1]) * 0.32;
      for (let yk = yUst; yk >= bb.min[1] + KA.giris; yk -= 1.5) {
        const ayak = k(k(G.CS.circle(KA.giris / 2, 40)).translate([x, yk])).add(hap(k, x, yk, yk + KA.kayma, KA.oda));
        k(ayak);
        if (icindeMi(k, ayak, alan)) { bulundu = yk; break; }
      }
      if (bulundu === null) continue;
      const yk = bulundu;
      const giris = k(k(k(G.CS.circle(KA.giris / 2, 48)).translate([x, yk])).extrude(KA.boyunZ + KA.odaZ + 1)).translate([0, 0, -1]);
      const boyun = k(k(hap(k, x, yk, yk + KA.kayma, KA.boyun).extrude(KA.boyunZ + 1)).translate([0, 0, -1]));
      const oda = k(k(hap(k, x, yk, yk + KA.kayma, KA.oda).extrude(KA.odaZ)).translate([0, 0, KA.boyunZ]));
      plaka = k(k(k(plaka.subtract(k(giris))).subtract(boyun)).subtract(oda));
      anahtarlar.push([x, yk]);
    }
    if (!anahtarlar.length) uyari.push("Gizli askı yuvası sığmadı: vida deliği seçin");
  }

  // arkada çift taraflı bant yuvaları (0,6 mm, bant eni 19 mm)
  const bantlar = [];
  if (P.montaj === "bant") {
    const bb = hat.bounds();
    const hH = bb.max[1] - bb.min[1];
    const yc = (bb.min[1] + bb.max[1]) / 2;
    const ys = hH >= 100 ? [yc + hH * 0.24, yc - hH * 0.24] : [yc];
    const alan = ofs(k, hat, -5, 64);
    for (const y of ys) {
      const serit = yuvarlakDikdortgen(k, (bb.max[0] - bb.min[0]) * 0.86, BANT.en, 3);
      const yer = k(tasi(k, serit, (bb.min[0] + bb.max[0]) / 2, y).intersect(alan));
      const temiz = acma(k, yer, 2);
      if (bos(temiz)) continue;
      const cep = k(k(temiz.extrude(BANT.derin + 1)).translate([0, 0, -1]));
      plaka = k(plaka.subtract(cep));
      bantlar.push(temiz.area());
    }
  }

  // ----- yazı gövdesi (+ yazı renginde çerçeve)
  let yazi = yaziCS ? k(k(yaziCS.extrude(P.kab)).translate([0, 0, T])) : null;
  if (cerceve) {
    if (P.cerceveRenk === "plaka") plaka = k(plaka.add(cerceve));
    else yazi = yazi ? k(yazi.add(cerceve)) : cerceve;
  }

  // ----- ortala (XY: plaka sınır kutusu)
  const kb = plaka.boundingBox();
  const dx = -(kb.min[0] + kb.max[0]) / 2, dy = -(kb.min[1] + kb.max[1]) / 2;
  plaka = k(plaka.translate([dx, dy, 0]));
  if (yazi) yazi = k(yazi.translate([dx, dy, 0]));

  const tut = new Set([plaka, yazi].filter(Boolean));
  const parcalar = [
    { ad: "plaka", renk: P.renkPlaka, man: plaka, baskiYonu: "Arka yüz tablada, yazı yukarı" },
  ];
  if (yazi) parcalar.push({ ad: "yazi", renk: P.renkYazi, man: yazi, baskiYonu: `Plakanın üstünde, z = ${T.toFixed(1)} mm'den başlar` });

  const top = yazi ? yazi.boundingBox() : kb;
  const pb = plaka.boundingBox();
  const olcu = {
    x: pb.max[0] - pb.min[0],
    y: pb.max[1] - pb.min[1],
    z: Math.max(pb.max[2], top.max[2]),
  };
  // 2B düzenleyici: yüz konturu (en büyük dış hat), güvenli alan, öğe kutuları (plaka merkezli)
  let kontur = [];
  for (const p of hat.toPolygons()) if (Math.abs(alanIsaretli(p)) > Math.abs(alanIsaretli(kontur))) kontur = p;
  const kaydir = (b) => ({ ...b, cx: b.cx + dx, cy: b.cy + dy });
  const yerlesimBilgi = {
    w: olcu.x,
    h: olcu.y,
    kontur: kontur.map(([x, y]) => [x + dx, y + dy]),
    guvenli: guvenli
      ? { w: 2 * Math.min(-(guvenli[0] + dx), guvenli[2] + dx), h: 2 * Math.min(-(guvenli[1] + dy), guvenli[3] + dy) }
      : null,
    ogeler: Object.fromEntries(Object.entries(yer).map(([ad, v]) => [ad, { etkin: v.etkin, kutu: kaydir(v.kutu) }])),
  };
  k.temizle(tut);
  return {
    P,
    parcalar,
    olcu,
    yerlesim: yerlesimBilgi,
    bilgi: {
      ...bilgi,
      T,
      renkDegisimZ: T,
      delikler: delikler.map(([x, y]) => [x + dx, y + dy]),
      anahtarlar: anahtarlar.map(([x, y]) => [x + dx, y + dy]),
      bantCm2: bantlar.reduce((t, a) => t + a, 0) / 100,
      uyarilar: uyari,
    },
  };
}

function alanIsaretli(p) {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]);
  return a / 2;
}

function kutuBul(cs) {
  const b = cs.bounds();
  return { x0: b.min[0], y0: b.min[1], x1: b.max[0], y1: b.max[1] };
}

/**
 * Ölçüm: hacim (cm³) → gram ve süre. Kobra S1 dilimleyicisiyle ayarlandı
 * (3 çevre, %20 dolgu, 0,2 mm): doluluk ≈ 0,25 + 1,1 / T (ince plakada
 * üst-alt kabuklar baskın), hız ≈ 45 g/sa; iki renkte filament değişimi +0,15 sa.
 */
export function olcumHesap(parcalar, yogunluk = 1.27, T = 5.2) {
  let hacim = 0;
  for (const p of parcalar) hacim += p.man.volume() / 1000;
  const doluluk = Math.min(1, 0.25 + 1.1 / T);
  const kutleG = hacim * yogunluk * doluluk;
  const sureSaat = kutleG / 45 + 0.1 + (parcalar.length > 1 ? 0.15 : 0);
  return { hacimCm3: hacim, kutleG, sureSaat, doluluk };
}
