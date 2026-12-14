/* ==========================================================================
   ÜRETİCİ DAMGASI — GEOMETRİ (saf, DOM'suz)

   Yalnız manifold-3d (../../_adjy/geo.js) kullanır; Node'da da çalışır.
   Yazı ve logo konturları dışarıdan gelir (main.js tarayıcıda tuvale
   çizip kontura çevirir; Node testi yer tutucu çokgen verir).

   Damga iki parça, aynı tablada iki ayrı gövde, ikisi de desteksiz:

     bas : damga başı. Arka yüz tablada (Z = 0); arkada kırlangıç kuyruğu
           kanalı (ağız 12 mm, 3,6 mm derinde 14,4 mm: duvarlar 18,4°,
           tavan köprü). Kanal bir uçtan açık, öbür uçta kapalı: sap
           kaydırılınca ortada durur, kapalı uç yazının üstünü gösterir.
           Yüz yukarı; kabartma yüzden malzemenin derinliği kadar kalkar,
           AYNALI (damga basınca iz doğru okunur). Kalıp açısı: kabartma
           0,2 mm'lik katmanlarda tabana doğru genişler (her kat bir
           üsttekini taşır, sarkma yok), uç çizgisi tasarımın kendisidir.
     sap : topuz tablada, yaka üstte; yakanın üstünde erkek ray. Ray
           kanalla aynı eğimde, her yanda "tol" kadar dar.

   Malzemeye göre kabartma derinliği / kalıp açısı / en ince çizgi
   sabittir (müşteriye gösterilmez). Bütün uzunluklar mm, Z yukarı.
   ========================================================================== */
import { G } from "../../_adjy/geo.js";

export const KAT = 0.2;
const BASAMAK = 0.45; // kalıp açısının basamak yüksekliği (≈ 2 katman)
export const MALZEMELER = {
  sabun: { ad: "Sabun", derin: 2.2, aci: 12, enInce: 0.8 },
  seramik: { ad: "Seramik / kil", derin: 1.8, aci: 10, enInce: 0.6 },
  mum: { ad: "Mum", derin: 1.5, aci: 15, enInce: 0.8 },
};
export const BICIMLER = ["daire", "kare", "dikdortgen", "oval", "altigen", "sekizgen"];
export const DUZENLER = ["yazi", "logo", "logo-alt", "logo-cevre"];
export const KENARLAR = ["yok", "tek", "cift", "kalin"];
export const SINIR = { olcu: [25, 60], ofs: [-25, 25], olcek: [0.5, 1.6], tol: [0.1, 0.45] };

/** Damga başı: kalınlık, kanal derinliği ve ağzı, kenar pahı */
export const BAS = { T: 7.2, kanal: 3.6, agiz: 12.0, pah: 0.6, pahN: 3, gom: 0.2 };
const EGIM = 1 / 3; // kanal ve ray duvarı: yükseklik başına yarı-en artışı (≈18,4°)
const KAPALI_UC = 2.2; // kanalın kapalı ucundaki duvar
const RAY_PAY = 0.15; // ray kanal tavanına değmesin
/** Sap: bel ve yaka yüksekliği (topuz tablada) */
export const SAP = { zBel: 22, zYaka: 34, taban: 3 };
const ARALIK = 12; // tablada baş ile sap arası
const KENAR0 = 1.6; // kabartmanın dış kenardan en yakın uzaklığı (tasarım çizgisi)
const INCE_BOY = 1.5; // ince çizgi sayılan en kısa parça (mm)

const kis = (v, a, b) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));

/** Ayarları sınırlar içine alır (arayüz dışından gelen değerler de güvenli olsun) */
export function ayarlariDuzenle(A = {}) {
  const sayi = (v, yedek) => (Number.isFinite(+v) && v !== "" && v !== null ? +v : yedek);
  const P = {
    malzeme: MALZEMELER[A.malzeme] ? A.malzeme : "sabun",
    bicim: BICIMLER.includes(A.bicim) ? A.bicim : "daire",
    olcu: kis(sayi(A.olcu, 40), ...SINIR.olcu),
    kenar: KENARLAR.includes(A.kenar) ? A.kenar : "tek",
    duzen: DUZENLER.includes(A.duzen) ? A.duzen : "logo-alt",
    kalin: !!A.kalin,
    logoX: kis(sayi(A.logoX, 0), ...SINIR.ofs),
    logoY: kis(sayi(A.logoY, 0), ...SINIR.ofs),
    logoS: kis(sayi(A.logoS, 1), ...SINIR.olcek),
    yaziX: kis(sayi(A.yaziX, 0), ...SINIR.ofs),
    yaziY: kis(sayi(A.yaziY, 0), ...SINIR.ofs),
    yaziS: kis(sayi(A.yaziS, 1), ...SINIR.olcek),
    tol: kis(sayi(A.tol, 0.25), ...SINIR.tol),
  };
  const M = MALZEMELER[P.malzeme];
  P.derin = M.derin;
  P.aci = M.aci;
  P.enInce = M.enInce;
  return P;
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

/** Round birleşimli öteleme + sadeleştirme (yüzlerce yakın nokta birleşimleri yavaşlatıyor) */
const ofs = (k, c, d, seg = 48) => k(k(c.offset(d, "Round", 2, seg)).simplify(0.01));
const acma = (k, c, r) => ofs(k, ofs(k, c, -r, 48), r, 48);
const bos = (c) => !c || c.isEmpty() || c.area() < 1e-3;
const tasi = (k, c, x, y) => k(c.translate([x, y]));

/** Kontur listesi (iç içe döngüler: dış hat + delik) → kesit. Yön fark etmez (EvenOdd). */
export function konturdanKesit(k, donguler) {
  const temiz = (donguler || [])
    .map((d) => d.map((q) => (Array.isArray(q) ? q : [q.x, q.y])))
    .filter((d) => d.length >= 3);
  if (!temiz.length) return null;
  return k(new G.CS(temiz, "EvenOdd"));
}

function yuvarlakDikdortgen(k, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2 - 0.01, h / 2 - 0.01));
  const ic = k(G.CS.square([w - 2 * r, h - 2 * r], true));
  return r > 0.01 ? ofs(k, ic, r, 96) : ic;
}

// ---------------------------------------------------------------- YÜZ
/** Yüzün dış ölçüsü (en × boy) */
export function yuzOlcu(P) {
  const S = P.olcu;
  if (P.bicim === "oval") return { W: S, H: Math.round(S * 0.72 * 10) / 10 };
  if (P.bicim === "dikdortgen") return { W: S, H: Math.round(S * 0.66 * 10) / 10 };
  if (P.bicim === "altigen") return { W: S, H: (S * Math.sqrt(3)) / 2 };
  return { W: S, H: S }; // daire, kare, sekizgen (karşılıklı düz kenarlar arası S)
}

function yuzHat(k, P) {
  const S = P.olcu;
  const { W, H } = yuzOlcu(P);
  if (P.bicim === "daire") return k(G.CS.circle(S / 2, 160));
  if (P.bicim === "oval") return k(k(G.CS.circle(1, 160)).scale([W / 2, H / 2]));
  if (P.bicim === "kare") return yuvarlakDikdortgen(k, W, H, S * 0.16);
  if (P.bicim === "dikdortgen") return yuvarlakDikdortgen(k, W, H, H * 0.16);
  if (P.bicim === "sekizgen") {
    // düz kenarlar üstte, altta ve yanlarda; köşeler hafif yuvarlak
    const R = S / 2 / Math.cos(Math.PI / 8);
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + (i * Math.PI) / 4;
      pts.push([R * Math.cos(a), R * Math.sin(a)]);
    }
    return acma(k, k(new G.CS([pts], "Positive")), Math.max(0.8, S * 0.025));
  }
  // altıgen: sivri uçlar sağ-solda, köşeler hafif yuvarlak
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    pts.push([(S / 2) * Math.cos(a), (S / 2) * Math.sin(a)]);
  }
  return acma(k, k(new G.CS([pts], "Positive")), Math.max(0.8, S * 0.03));
}

/** Kenar çizgileri: [iç, dış] uzaklıklar (kenardan, tasarım çizgisi) ve içeriğin başladığı uzaklık */
function kenarPlani(P) {
  if (P.kenar === "tek") {
    const w = Math.max(1.2, P.enInce + 0.4);
    return { halkalar: [[KENAR0, KENAR0 + w]], icerik: KENAR0 + w + 1.5 };
  }
  if (P.kenar === "cift") {
    const w1 = 1.3, ara = 1.4, w2 = P.enInce + 0.25;
    const a = KENAR0 + w1 + ara;
    return { halkalar: [[KENAR0, KENAR0 + w1], [a, a + w2]], icerik: a + w2 + 1.4 };
  }
  if (P.kenar === "kalin") {
    // kalın dış halka + ince iç halka (seramik mührü gibi)
    const w1 = Math.max(2.2, P.olcu * 0.05), ara = 1.2, w2 = P.enInce + 0.25;
    const a = KENAR0 + w1 + ara;
    return { halkalar: [[KENAR0, KENAR0 + w1], [a, a + w2]], icerik: a + w2 + 1.6 };
  }
  return { halkalar: [], icerik: KENAR0 + 0.4 };
}

/**
 * Yüz bilgisi (main.js ve 2B yerleşim için): dış ölçü, dış hat çokgeni,
 * çevre yazısının bandı. Kendi kesitlerini temizler.
 */
export function yuzBilgi(A) {
  const P = A && A.derin ? A : ayarlariDuzenle(A);
  const k = izleyici();
  const { W, H } = yuzOlcu(P);
  const hat = yuzHat(k, P);
  const kp = kenarPlani(P);
  const kontur = hat.toPolygons().map((p) => p.map((q) => [q[0], q[1]]));
  const ic = ofs(k, hat, -kp.icerik, 64);
  const ib = ic.bounds();
  k.temizle(new Set());
  // Çevre yazısı: içerik bölgesinin en küçük yarıçaplı çemberi boyunca
  const Rdis = Math.min(ib.max[0] - ib.min[0], ib.max[1] - ib.min[1]) / 2;
  const bant = Math.min(8, Math.max(3.2, Rdis * 0.25));
  return {
    W, H, kontur,
    guvenli: { w: ib.max[0] - ib.min[0], h: ib.max[1] - ib.min[1] },
    cevre: { Rdis, bant, Rlogo: Math.max(3, Rdis - bant - 1.3) },
  };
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
const araliktaki = (ds, v) => {
  for (let i = 0; i + 1 < ds.length; i += 2) if (ds[i] <= v && v <= ds[i + 1]) return [ds[i], ds[i + 1]];
  return null;
};
/** y0..y1 bandı boyunca, x = 0'ı içeren ve her satırda bölgede kalan en geniş [L, R] */
function bantAraligi(polys, y0, y1) {
  let L = -Infinity, R = Infinity;
  const n = 10;
  // uçlar biraz içeriden: yatay kenara tam değen tarama satırı sadeleştirme
  // kırıntısından tek yanlı bir kesişim bulabiliyor
  const e = Math.min(0.08, (y1 - y0) / 4);
  for (let i = 0; i <= n; i++) {
    const y = y0 + e + ((y1 - y0 - 2 * e) * i) / n;
    const a = araliktaki(yatayKesisim(polys, y), 0);
    if (!a) return null;
    L = Math.max(L, a[0]);
    R = Math.min(R, a[1]);
  }
  return R > L ? [L, R] : null;
}

/**
 * Öğeleri (oran = en / boy, agirlik = göreli boy) bölgede alt alta,
 * ortalı dizer; sığan en büyük boyu ikiye bölerek arar.
 * Dönüş: her öğe için { x0, yb, h } (sol alt köşe, boy).
 */
function yiginYerles(bolge, ogeler, araOran = 0.16) {
  if (!ogeler.length) return [];
  const polys = bolge.toPolygons();
  const b = bolge.bounds();
  const orta = (b.min[1] + b.max[1]) / 2;
  const toplamA = ogeler.reduce((t, o) => t + o.agirlik, 0) + araOran * (ogeler.length - 1);
  const dene = (u) => {
    const ara = araOran * u;
    const top = toplamA * u;
    let y = orta + top / 2;
    const yer = [];
    for (const o of ogeler) {
      const h = o.agirlik * u;
      const y0 = y - h;
      const bant = bantAraligi(polys, y0, y);
      if (!bant) return null;
      const g = o.oran * h;
      if (g > (bant[1] - bant[0]) * 0.97) return null;
      yer.push({ x0: (bant[0] + bant[1]) / 2 - g / 2, yb: y0, h });
      y = y0 - ara;
    }
    return yer;
  };
  let lo = 0, hi = (b.max[1] - b.min[1]) / toplamA;
  if (dene(hi)) lo = hi;
  else for (let i = 0; i < 28; i++) {
    const m = (lo + hi) / 2;
    if (dene(m)) lo = m; else hi = m;
  }
  return dene(lo) || ogeler.map(() => ({ x0: 0, yb: 0, h: 0 }));
}

function ogeYerles(k, oge, x0, yb, h) {
  const { kutu } = oge;
  const s = h / (kutu.y1 - kutu.y0);
  return k(k(k(oge.cs.translate([-kutu.x0, -kutu.y0])).scale(s)).translate([x0, yb]));
}
const ogeOran = (oge) => (oge.kutu.x1 - oge.kutu.x0) / (oge.kutu.y1 - oge.kutu.y0);

function kutuBul(cs) {
  const b = cs.bounds();
  return { x0: b.min[0], y0: b.min[1], x1: b.max[0], y1: b.max[1] };
}
const merkezKutu = (cs) => {
  const b = cs.bounds();
  return { cx: (b.min[0] + b.max[0]) / 2, cy: (b.min[1] + b.max[1]) / 2, w: b.max[0] - b.min[0], h: b.max[1] - b.min[1] };
};

/** Grubu kendi merkezi çevresinde s kadar büyütüp (dx, dy) kaydırır */
function grupDonustur(k, cs, s, dx, dy) {
  const m = merkezKutu(cs);
  return k(k(k(cs.translate([-m.cx, -m.cy])).scale(s)).translate([m.cx + dx, m.cy + dy]));
}

// ---------------------------------------------------------------- 3B YARDIMCILAR
/** Kesiti z0'dan h kadar çeker; üstteki pah kadarlık kısım n basamakta içe çekilir */
function basamakli(k, c, z0, h, pah, n) {
  pah = Math.min(pah, h * 0.5);
  const parcalar = [k(k(c.extrude(h - pah)).translate([0, 0, z0]))];
  for (let i = 1; i <= n; i++) {
    const ic = ofs(k, c, (-pah * i) / n, 64);
    if (bos(ic)) break;
    parcalar.push(k(k(ic.extrude(h - pah + (pah * i) / n)).translate([0, 0, z0])));
  }
  return k(G.M.union(parcalar));
}

/**
 * Kırlangıç kuyruğu kesiti (XZ düzleminde) Y boyunca y0..y1 çekilir.
 * yariEn: z = 0'daki yarı en; z ile EGIM oranında genişler; zAlt..zUst.
 */
function kirlangic(k, yariEn, zAlt, zUst, y0, y1) {
  const a0 = yariEn + zAlt * EGIM, a1 = yariEn + zUst * EGIM;
  const cs = k(new G.CS([[[-a0, zAlt], [a0, zAlt], [a1, zUst], [-a1, zUst]]], "Positive"));
  // döndürme: profilin y'si Z olur, çekme yönü (Z) −Y olur
  return k(k(k(cs.extrude(y1 - y0)).rotate([90, 0, 0])).translate([0, y1, 0]));
}

/** Yüzün kanal ekseni boyunca (x = −a, 0, +a) en düşük üst sınırı: kapalı ucun yeri */
function kanalUstSinir(hat, a) {
  const polys = hat.toPolygons();
  let en = Infinity;
  for (const x of [-a, 0, a]) {
    const ys = [];
    for (const p of polys) {
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [x1, y1] = p[i], [x2, y2] = p[j];
        if ((x1 > x) !== (x2 > x)) ys.push(y1 + ((x - x1) * (y2 - y1)) / (x2 - x1));
      }
    }
    if (ys.length) en = Math.min(en, Math.max(...ys));
  }
  return en;
}

// ---------------------------------------------------------------- MODEL
/**
 * @param {object} A  ayarlar (bkz. ayarlariDuzenle) +
 *   yazilar: { satirlar: [{donguler, kutu}], cevre: {donguler} | null }
 *     satırlar: anma biriminde, kutu ölçeklenecek çerçeve (yazı tipinin üst-alt payı)
 *     cevre: yüzün kendi mm koordinatında hazır çizilmiş çevre yazısı
 *   logo: {donguler, kutu} | null
 * @returns {{ P, parcalar, kabartma, olcu, bilgi }}
 */
export function modelKur(A) {
  const P = ayarlariDuzenle(A);
  const k = izleyici();
  const uyari = [];
  const { W, H } = yuzOlcu(P);
  const hat = yuzHat(k, P);
  const kp = kenarPlani(P);
  const bilgi = { kutular: { logo: null, yazi: null }, harfMm: [], logoMm: 0 };

  // ----- içerik öğeleri (damganın izindeki gibi: düz okunur)
  const yazilar = A.yazilar || {};
  const satirlar = [];
  for (const s of yazilar.satirlar || []) {
    const sk = s && s.donguler && konturdanKesit(k, s.donguler);
    if (sk && !bos(sk)) satirlar.push({ cs: sk, kutu: s.kutu || kutuBul(sk) });
  }
  let logo = null;
  const lk = A.logo && A.logo.donguler && konturdanKesit(k, A.logo.donguler);
  if (lk && !bos(lk)) logo = { cs: lk, kutu: A.logo.kutu || kutuBul(lk) };
  const cevreYazi = P.duzen === "logo-cevre" && yazilar.cevre && yazilar.cevre.donguler
    ? konturdanKesit(k, yazilar.cevre.donguler) : null;

  const logoVar = P.duzen !== "yazi" && !!logo;
  const yaziVar = P.duzen !== "logo" && (P.duzen === "logo-cevre" ? !!(cevreYazi && !bos(cevreYazi)) : satirlar.length > 0);
  if (P.duzen !== "yazi" && !logo) uyari.push("Logo yok: bir simge seçin ya da logonuzu yükleyin");
  if (P.duzen !== "logo" && !yaziVar) uyari.push("Yazı boş");

  const icBolge = ofs(k, hat, -kp.icerik, 64);
  let logoCS = null, yaziCS = null;

  if (P.duzen === "logo-cevre") {
    const yb = yuzBilgi(P);
    const daire = k(G.CS.circle(yb.cevre.Rlogo, 96));
    const bolge = k(daire.intersect(icBolge));
    if (logoVar) {
      const [y] = yiginYerles(bolge, [{ oran: ogeOran(logo), agirlik: 1 }]);
      if (y.h > 0) logoCS = ogeYerles(k, logo, y.x0, y.yb, y.h);
    }
    if (yaziVar) yaziCS = cevreYazi;
  } else {
    const sira = [];
    if (logoVar) sira.push({ tur: "logo", oge: logo, oran: ogeOran(logo), agirlik: 1 });
    if (P.duzen !== "logo") {
      const ag = logoVar ? [0.34, 0.27] : [1, 0.62];
      satirlar.forEach((s, i) => sira.push({ tur: "satir", oge: s, oran: ogeOran(s), agirlik: ag[i] || ag[1] }));
    }
    const yer = yiginYerles(icBolge, sira, logoVar ? 0.14 : 0.2);
    const satirCS = [];
    sira.forEach((r, i) => {
      const y = yer[i];
      if (!(y.h > 0)) return;
      const c = ogeYerles(k, r.oge, y.x0, y.yb, y.h);
      if (r.tur === "logo") logoCS = c;
      else { satirCS.push(c); bilgi.harfMm.push(y.h); }
    });
    if (satirCS.length) yaziCS = satirCS.length > 1 ? k(G.CS.union(satirCS)) : satirCS[0];
  }

  // ----- müşterinin sürükleyip büyüttüğü yer (2B yerleşim)
  if (logoCS && (P.logoS !== 1 || P.logoX || P.logoY)) logoCS = grupDonustur(k, logoCS, P.logoS, P.logoX, P.logoY);
  if (yaziCS && P.duzen !== "logo-cevre" && (P.yaziS !== 1 || P.yaziX || P.yaziY)) yaziCS = grupDonustur(k, yaziCS, P.yaziS, P.yaziX, P.yaziY);
  if (logoCS) { bilgi.kutular.logo = merkezKutu(logoCS); bilgi.logoMm = Math.max(bilgi.kutular.logo.w, bilgi.kutular.logo.h); }
  if (yaziCS) bilgi.kutular.yazi = merkezKutu(yaziCS);
  if (P.yaziS !== 1) bilgi.harfMm = bilgi.harfMm.map((h) => h * P.yaziS);

  // ----- kenar çizgileri
  const halkalar = kp.halkalar.map(([a, b]) => k(ofs(k, hat, -a, 96).subtract(ofs(k, hat, -b, 96))));

  // ----- birleşik iz (düz okunur), yüz kenarına taşmaz
  const parca = [logoCS, yaziCS].filter((c) => c && !bos(c));
  let iz = parca.length ? k(G.CS.union(parca)) : null;
  if (iz) {
    iz = acma(k, iz, 0.15); // basılamayacak kırıntılar
    if (P.kalin) iz = ofs(k, iz, 0.2, 32);
  }
  const hepsi = [iz, ...halkalar].filter((c) => c && !bos(c));
  let izCS = hepsi.length ? k(G.CS.union(hepsi)) : null;
  if (izCS) izCS = k(k(izCS.intersect(ofs(k, hat, -KENAR0 + 0.3, 96))).simplify(0.008));
  if (izCS && bos(izCS)) izCS = null;

  // ----- ince çizgi denetimi: uç çizgisi malzemenin en ince sınırından ince mi.
  // Açma (önce içe, sonra dışa enInce/2) ince çizgileri siler; silinen her
  // parça 0,1 mm daha aşındırılır. Sivri köşe uçları (V, A, M) kısa kalır,
  // ince çizgi uzundur: yalnız en az 2 mm boyundaki parçalar sayılır.
  let inceMm2 = 0, inceYerler = [];
  if (izCS) {
    const r = P.enInce / 2 - 0.005;
    const acik = acma(k, izCS, r);
    const fark = k(izCS.subtract(acik));
    const kalan = bos(fark) ? null : ofs(k, fark, -0.1, 16);
    if (kalan && !bos(kalan)) {
      for (const c of kalan.decompose()) {
        const m = merkezKutu(c), a = c.area();
        c.delete();
        if (Math.hypot(m.w, m.h) + 0.2 >= INCE_BOY) {
          inceMm2 += a;
          inceYerler.push({ ...m, alan: a });
        }
      }
      inceYerler = inceYerler.sort((x, y) => y.alan - x.alan).slice(0, 5);
    }
  }
  const inceVar = inceMm2 > 0.3;
  if (!izCS) uyari.push("Yüzde kabartma yok");

  // ----- damga başı
  const T = BAS.T;
  let bas = basamakli(k, hat, 0, T, BAS.pah, BAS.pahN);
  // kırlangıç kanalı: −Y kenarından açık, +Y'de kapalı uç; ray ortada durur
  const aTavan = BAS.agiz / 2 + BAS.kanal * EGIM;
  const yUst = kanalUstSinir(hat, aTavan);
  const kucuk = Math.min(W, H);
  let Lr = Math.min(26, Math.max(10, kucuk * 0.55));
  Lr = Math.max(6, Math.min(Lr, 2 * (yUst - KAPALI_UC - 0.3)));
  const kanalUc = Lr / 2 + 0.3;
  const kanal = kirlangic(k, BAS.agiz / 2, -1, BAS.kanal, -H / 2 - 5, kanalUc);
  bas = k(bas.subtract(kanal));

  // kabartma: aynalı; uç çizgisi = tasarım, tabana doğru kalıp açısıyla
  // genişler. Basamaklar üst üste dilimler (iç içe çekmekten 2–3 kat hızlı);
  // her dilim alttakine 0,01 mm gömülür, ayrı kabuk kalmaz.
  let kabartma = null;
  let govde = bas, kabUst = null; // iki renkli baskı: gövde + yüzün üstündeki kabartma (Z ≥ T)
  if (izCS) {
    const ayna = k(izCS.mirror([1, 0]));
    const n = Math.max(3, Math.ceil(P.derin / BASAMAK - 1e-9));
    const t = Math.tan((P.aci * Math.PI) / 180);
    const h = P.derin / n;
    const katlar = [];
    for (let i = 0; i < n; i++) {
      const o = (n - 1 - i) * h * t; // her alt dilim bir üsttekinden h·tanα geniş
      const c = o > 1e-3 ? ofs(k, ayna, o, 24) : ayna;
      const z0 = i === 0 ? T - BAS.gom : T + i * h - 0.01;
      const z1 = T + (i + 1) * h;
      katlar.push(k(k(c.extrude(z1 - z0)).translate([0, 0, z0])));
    }
    kabartma = k(G.M.union(katlar));
    bas = k(bas.add(kabartma));
    kabUst = k(kabartma.trimByPlane([0, 0, 1], T));
    if (kabUst.isEmpty()) kabUst = null;
  }

  // ----- sap: topuz tablada, yaka üstte, yakanın üstünde ray
  const rayYari = BAS.agiz / 2 - P.tol;
  const rayIhtiyac = Math.hypot(rayYari + 0.2, Lr / 2) + 0.6;
  const Rc = Math.min(16, Math.max(rayIhtiyac, Math.min(kucuk / 2 - 1.5, 16)));
  const Rb = Math.min(15, Math.max(12.5, 0.2 * P.olcu + 7));
  const Rw = Math.min(10, Math.max(6.5, Rc * 0.62));
  const profil = sapProfili(Rb, Rw, Rc);
  let sap = k(k(new G.CS([profil], "Positive")).revolve(96));
  const ray = kirlangic(k, rayYari, -BAS.gom, BAS.kanal - RAY_PAY, -Lr / 2, Lr / 2);
  sap = k(sap.add(k(ray.translate([0, 0, SAP.zYaka]))));

  // ----- tabla dizilimi: baş solda, sap sağda; bütün ortalanır
  const Rmax = Math.max(Rb, Rc);
  const xb = -(W / 2 + ARALIK / 2), xs = Rmax + ARALIK / 2;
  const dx = -((xb - W / 2) + (xs + Rmax)) / 2;
  bas = k(bas.translate([xb + dx, 0, 0]));
  sap = k(sap.translate([xs + dx, 0, 0]));
  govde = k(govde.translate([xb + dx, 0, 0]));
  if (kabUst) kabUst = k(kabUst.translate([xb + dx, 0, 0]));

  const parcalar = [
    { ad: "bas", man: bas, baskiYonu: "Arka yüz tablada, kabartma yukarı" },
    { ad: "sap", man: sap, baskiYonu: "Topuz tablada, ray yukarı" },
  ];
  const bb = bas.boundingBox(), sb = sap.boundingBox();
  const olcu = {
    x: Math.max(bb.max[0], sb.max[0]) - Math.min(bb.min[0], sb.min[0]),
    y: Math.max(bb.max[1], sb.max[1]) - Math.min(bb.min[1], sb.min[1]),
    z: Math.max(bb.max[2], sb.max[2]),
    basZ: bb.max[2],
    sapZ: sb.max[2],
  };

  if (inceVar) uyari.push(`İnce çizgi: bazı yerler ${P.enInce.toFixed(1).replace(".", ",")} mm'den ince, ${MALZEMELER[P.malzeme].ad.toLocaleLowerCase("tr")} üzerinde iz bırakmayabilir`);
  if (bilgi.harfMm.some((h) => h < 3)) uyari.push("Yazı çok küçük kaldı: metni kısaltın ya da damgayı büyütün");

  const tut = new Set([bas, sap, kabartma, govde, kabUst].filter(Boolean));
  k.temizle(tut);
  return {
    P,
    parcalar,
    // iki renkli baş: kabartmasız gövde ve yüzün üstündeki kabartma (tablada, ayrı kabuk)
    renkli: { govde, kabartma: kabUst },
    kabartma, // baş yerel koordinatında (tabla kaydırmasından önce), "basılınca" önizlemesi için
    olcu,
    bilgi: {
      ...bilgi,
      W, H, T,
      derin: P.derin, aci: P.aci, enInce: P.enInce,
      inceVar, inceMm2, inceYerler,
      rayBoy: Lr, kanalUc, yakaR: Rc, topuzR: Rb, belR: Rw,
      basX: xb + dx, sapX: xs + dx,
      uyarilar: uyari.filter(Boolean),
    },
  };
}

/** Sap profili (r, z), saat yönünün tersine; yaka genişlerken eğim ≤ 45° */
export function sapProfili(Rb, Rw, Rc) {
  const { zBel, zYaka, taban } = SAP;
  const p = [[0, 0], [Rb - 0.5, 0], [Rb, 0.5], [Rb, taban]];
  const n1 = 24;
  for (let i = 1; i <= n1; i++) {
    const t = i / n1;
    p.push([Rw + ((Rb - Rw) * (1 + Math.cos(Math.PI * t))) / 2, taban + t * (zBel - taban)]);
  }
  const z2 = zYaka - 1;
  const n2 = 16;
  for (let i = 1; i <= n2; i++) {
    const t = i / n2;
    p.push([Rw + (Rc - Rw) * t ** 1.3, zBel + t * (z2 - zBel)]);
  }
  p.push([Rc, zYaka], [0, zYaka]);
  return p;
}

/**
 * "Basılınca" önizlemesi: damga malzemeye basılmış gibi. Kabartma
 * damganın ters çevrilişiyle (Y ekseninde 180°) bloğa gömülür: iz
 * düz okunur. Blok malzemeye göre: sabun kalıbı, kil tablet, mum.
 */
export function izKur(sonuc) {
  const { P, kabartma, bilgi } = sonuc;
  const k = izleyici();
  const { W, H } = bilgi;
  let blok;
  let ust;
  if (P.malzeme === "mum") {
    const R = Math.max(W, H) / 2 + 9;
    ust = 34;
    blok = k(G.M.cylinder(ust, R, R, 96));
  } else if (P.malzeme === "seramik") {
    const R = Math.max(W, H) / 2 + 12;
    ust = 9;
    blok = k(k(G.CS.circle(R, 96)).extrude(ust));
  } else {
    ust = 22;
    const kes = yuvarlakDikdortgen(k, Math.max(W + 26, 70), Math.max(H + 18, 50), 10);
    blok = basamakli(k, kes, 0, ust, 2.4, 16);
  }
  let son = blok;
  if (kabartma) {
    // kabartma z: T − gom .. T + derin → ters çevrilip yüzeyden içeri
    const cevrik = k(k(kabartma.rotate([0, 180, 0])).translate([0, 0, ust + bilgi.T]));
    son = k(blok.subtract(cevrik));
  }
  k.temizle(new Set([son]));
  return { man: son, ust };
}

/**
 * Ölçüm: hacim (cm³) → gram ve süre. Anycubic Slicer Next ile ayarlandı
 * (Kobra S1, 0,2 mm Standard, Anycubic PLA, tek filament; 2026-12-14):
 *   40 mm daire (varsayılan) 12,8 g / 35 dk · 60 mm kare 21,6 g / 48 dk ·
 *   25 mm oval 5,7 g / 26 dk.
 * Doluluk: baş 0,40, sap 0,37 (kabuk + %15 dolgu). Süre ≈ 0,30 sa (ısınma,
 * tabla, küçük katmanlarda bekleme) + 43 g/sa.
 * İki renkli baş (kabartma ayrı renk): kabartmanın ilk katında tek
 * filament değişimi, ≈ 3 dk ve ≈ 0,6 g temizleme.
 */
export function olcumHesap(parcalar, { ikiRenk = false, yogunluk = 1.24 } = {}) {
  let hacim = 0, kutleG = 0;
  for (const p of parcalar) {
    const v = p.man.volume() / 1000;
    hacim += v;
    kutleG += v * yogunluk * (p.ad === "sap" ? 0.37 : 0.4);
  }
  if (ikiRenk) kutleG += 0.6;
  const sureSaat = 0.3 + kutleG / 43 + (ikiRenk ? 0.05 : 0);
  return { hacimCm3: hacim, kutleG, sureSaat };
}
