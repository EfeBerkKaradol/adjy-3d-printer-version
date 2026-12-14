/* ==========================================================================
   İSİMLİ ANAHTARLIK — GEOMETRİ (DOM'suz; Node'da da çalışır)

   Bütün katılar manifold-3d işlemlerinden çıkar (bkz. ../../_adjy/geo.js):
     gövde → biçimin dış hattı (CrossSection) T kalınlığında, halka deliği
             delinmiş; isteğe bağlı arkada NFC etiketi yuvası (0,8 mm),
             oymada yazı gövdeye H derinliğinde oyulur.
     yazı  → kabartmada gövdenin üstünde (z = T … T + H) ayrı renkli gövde.

   Yazı dışarıdan gelir: her satır { poligonlar: [[[x,y]…]…], taban } (mm,
   herhangi bir ölçekte; tarayıcıda yazı tipi tuvale çizilip kontura
   çevrilir). Burada ölçeklenir, biçimin içine yerleştirilir, ince
   çizgiler CrossSection.offset ile kalınlaştırılır.

   Baskı: düz yüz tablada (Z = 0), yazı yukarı bakar. Birim mm.
   ========================================================================== */
import { G } from "../../_adjy/geo.js";

export const BICIM = {
  dikdortgen: { ad: "Dikdörtgen" },
  oval: { ad: "Oval" },
  kalp: { ad: "Kalp" },
  etiket: { ad: "Etiket" },
  yazi: { ad: "Yalnız yazı" },
};
export const SINIR = { L: [40, 90], T: [3, 5], r: [0, 10], d: [4, 6], H: [0.6, 0.8, 1.0], nfc: [0, 25, 30], adet: [1, 40] };
export const NFC_DERIN = 0.8;
export const NFC_MIN_T = 3.6;
const ET = 2.5; // halka deliği çevresindeki en az et
const KENAR = 1.4; // yazının dış hatta en yakın uzaklığı
const NFC_KENAR = 1.4; // NFC yuvası ile dış hat / delik arası
const ARA = 2; // yalnız yazı: harflerin çevresindeki gövde payı
const KAT = 0.2; // katman

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const kat = (v) => Math.round(v / KAT) * KAT;

/** Ayarları sınırlara çeker; NFC yuvası için kalınlığı yükseltir */
export function ayarDuzelt(a) {
  const A = { ...a };
  A.bicim = BICIM[A.bicim] ? A.bicim : "dikdortgen";
  A.L = clamp(+A.L || 60, ...SINIR.L);
  A.T = kat(clamp(+A.T || 3.2, ...SINIR.T));
  A.r = clamp(+A.r || 0, ...SINIR.r);
  A.d = clamp(+A.d || 5, ...SINIR.d);
  A.H = SINIR.H.reduce((e, h) => (Math.abs(h - A.H) < Math.abs(e - A.H) ? h : e), 0.8);
  A.oyma = !!A.oyma;
  A.nfc = SINIR.nfc.includes(+A.nfc) ? +A.nfc : 0;
  if (A.bicim === "yazi") A.nfc = 0; // harf hattında Ø25 yuva yer bulamaz
  A.Tistenen = A.T;
  if (A.nfc) A.T = Math.max(A.T, NFC_MIN_T);
  const yer = (y = {}) => ({ x: clamp(+y.x || 0, -100, 100), y: clamp(+y.y || 0, -100, 100), s: clamp(+y.s || 1, 0.3, 2.5) });
  A.yer = { isim: yer(a.yer && a.yer.isim), alt: yer(a.yer && a.yer.alt) };
  return A;
}

/**
 * 2B düzenleyici: otomatik yerleşmiş satırı (p) müşterinin kaydırma (mm) ve
 * ölçeğiyle taşır; güvenli alandan çıkmaz. Önce ölçek, sonra kaydırma en
 * büyük sığan değere indirilir (ikili arama; otomatik yer hep sığar).
 */
function yerUygula(k, p, yer, guvenli) {
  const cx = (p.x0 + p.x1) / 2, cy = (p.y0 + p.y1) / 2;
  const kur = (s, x, y) => k(k(k(p.cs.translate([-cx, -cy])).scale(s)).translate([cx + x, cy + y]));
  const sigar = (s, x, y) => icinde(k, kur(s, x, y), guvenli);
  const ara = (f) => {
    if (f(1)) return 1;
    let a = 0, b = 1;
    for (let i = 0; i < 10; i++) { const m = (a + b) / 2; if (f(m)) a = m; else b = m; }
    return a;
  };
  let s = yer.s;
  if (!sigar(s, 0, 0)) s = s > 1 ? 1 + (s - 1) * ara((t) => sigar(1 + (s - 1) * t, 0, 0)) : Math.min(1, s);
  const t = ara((u) => sigar(s, yer.x * u, yer.y * u));
  const x = yer.x * t, y = yer.y * t;
  const w = (p.x1 - p.x0) * s, h = (p.y1 - p.y0) * s;
  return { cs: kur(s, x, y), etkin: { x, y, s }, kutu: { cx: cx + x, cy: cy + y, w, h } };
}

// ---------------------------------------------------------------- 2B YARDIMCILAR
function izci() {
  const liste = [];
  const k = (x) => (liste.push(x), x);
  k.temizle = (sakla) => {
    for (const x of liste) if (!sakla.has(x)) try { x.delete(); } catch { /* zaten silinmiş */ }
    liste.length = 0;
  };
  return k;
}

const daireCS = (k, r, x = 0, y = 0, n = 64) => k(k(G.CS.circle(r, n)).translate([x, y]));
const yuvarla = (k, cs, r, n = 48) => (r > 0.05 ? k(k(cs.offset(-r, "Round", 2, n)).offset(r, "Round", 2, n)) : cs);
/** İç köşeleri doldurur (birleşim yerlerinde keskin girinti kalmasın) */
const kapat = (k, cs, r, n = 48) => k(k(cs.offset(r, "Round", 2, n)).offset(-r, "Round", 2, n));
/** a, b'nin içinde mi (alan farkı ≈ 0) */
function icinde(k, a, b) {
  return k(a.subtract(b)).area() < 0.02;
}
function cokgenCS(k, noktalar) {
  return k(new G.CS([noktalar], "Positive"));
}
function elips(a, b, n = 120) {
  const p = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    p.push([a * Math.cos(t), b * Math.sin(t)]);
  }
  return p;
}
/** Kalp: birim genişlik 0,96, yükseklik 0,89 (y: −0,44 … 0,45), çentik (0, 0,30) */
function kalpNoktalari(s, n = 24) {
  const egriler = [
    [[0, -0.44], [-0.16, -0.31], [-0.48, -0.1], [-0.48, 0.15]],
    [[-0.48, 0.15], [-0.48, 0.36], [-0.31, 0.45], [-0.2, 0.45]],
    [[-0.2, 0.45], [-0.08, 0.45], [-0.01, 0.38], [0, 0.3]],
    [[0, 0.3], [0.01, 0.38], [0.08, 0.45], [0.2, 0.45]],
    [[0.2, 0.45], [0.31, 0.45], [0.48, 0.36], [0.48, 0.15]],
    [[0.48, 0.15], [0.48, -0.1], [0.16, -0.31], [0, -0.44]],
  ];
  const p = [];
  for (const [a, b, c, d] of egriler) {
    for (let i = 0; i < n; i++) {
      const t = i / n, u = 1 - t;
      const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      p.push([s * (w[0] * a[0] + w[1] * b[0] + w[2] * c[0] + w[3] * d[0]), s * (w[0] * a[1] + w[1] * b[1] + w[2] * c[1] + w[3] * d[1])]);
    }
  }
  return p.reverse(); // saat yönünün tersi (pozitif alan)
}

/** Yazı kutusunu satırlara böler (iki satırda üst satır büyük) */
function satirKutulari(kutu, iki) {
  if (!iki) return [kutu, null];
  const h1 = kutu.h * 0.6, h2 = kutu.h * 0.31, ara = kutu.h - h1 - h2;
  const ust = kutu.y + kutu.h / 2;
  return [
    { x: kutu.x, y: ust - h1 / 2, w: kutu.w, h: h1 },
    { x: kutu.x, y: ust - h1 - ara - h2 / 2, w: kutu.w * 0.92, h: h2 },
  ];
}

// ---------------------------------------------------------------- BİÇİMLER
/**
 * Dış hat, delik merkezi, yazı kutuları, NFC yuvasının ilk yeri.
 * Halka deliğinin çevresindeki daire (delik/2 + 2,5 mm) dış hatta
 * katılır: delik ile kenar arasında her yönde en az 2,5 mm et kalır.
 */
function bicimKur(k, A, L, iki) {
  const R = A.d / 2 + ET;
  const D = A.nfc;
  let dis, delik, kutular, nfc;

  // Deliği soldan içeri, daire dış hatta tümüyle sığana dek kaydırır
  const delikYerlestir = (sekil, x0, y0, xMax) => {
    let x = x0;
    while (x < xMax && !icinde(k, daireCS(k, R, x, y0, 48), sekil)) x += 0.25;
    return { x, y: y0 };
  };

  if (A.bicim === "dikdortgen" || A.bicim === "etiket") {
    let Hh = clamp(L * (iki ? 0.46 : 0.38), 16, 44);
    if (D) Hh = Math.max(Hh, D + 2 * NFC_KENAR + 2);
    const r = clamp(A.r, 0, Hh / 2 - 0.05);
    let ham;
    if (A.bicim === "dikdortgen") {
      ham = k(G.CS.square([L, Hh], true));
    } else {
      const p = Hh * 0.5; // sivri ucun boyu (omuzlar 45°)
      ham = cokgenCS(k, [[-L / 2, 0], [-L / 2 + p, -Hh / 2], [L / 2, -Hh / 2], [L / 2, Hh / 2], [-L / 2 + p, Hh / 2]]);
    }
    const sekil = yuvarla(k, ham, A.bicim === "etiket" ? Math.max(r, 1) : r);
    delik = delikYerlestir(sekil, -L / 2 + R, 0, L / 4);
    dis = kapat(k, k(sekil.add(daireCS(k, R, delik.x, delik.y))), 0.8);
    const marj = KENAR + 0.6 + r * 0.25;
    const x0 = delik.x + R + 0.8, x1 = L / 2 - marj;
    const kutu = { x: (x0 + x1) / 2, y: 0, w: x1 - x0, h: Hh - 2 * marj };
    kutular = satirKutulari(kutu, iki);
    nfc = { x: kutu.x, y: 0 };
    return { dis, delik, kutular, nfc, olcu: [L, Hh] };
  }

  if (A.bicim === "oval") {
    let Hh = clamp(L * (iki ? 0.58 : 0.52), 18, 50);
    if (D) Hh = Math.max(Hh, D + 2 * NFC_KENAR + 6);
    const a = L / 2, b = Hh / 2;
    const sekil = cokgenCS(k, elips(a, b));
    delik = delikYerlestir(sekil, -a + R, 0, a / 2);
    dis = kapat(k, k(sekil.add(daireCS(k, R, delik.x, delik.y))), 0.8);
    const hb = b * 0.6, hw = a * Math.sqrt(1 - 0.6 * 0.6);
    const x0 = Math.max(delik.x + R + 0.8, -hw), x1 = hw - 0.6;
    const kutu = { x: (x0 + x1) / 2, y: 0, w: x1 - x0, h: 2 * hb };
    kutular = satirKutulari(kutu, iki);
    nfc = { x: kutu.x, y: 0 };
    return { dis, delik, kutular, nfc, olcu: [L, Hh] };
  }

  if (A.bicim === "kalp") {
    const s = L / 0.96;
    const sekil = yuvarla(k, cokgenCS(k, kalpNoktalari(s)), 1.5);
    // Halka iki lobun arasındaki çentikte, tepe ortada
    delik = { x: 0, y: 0.3 * s + Math.max(1.5, R * 0.45) };
    dis = kapat(k, k(sekil.add(daireCS(k, R, delik.x, delik.y))), 1.2);
    kutular = iki
      ? [{ x: 0, y: 0.12 * s, w: 0.66 * s, h: 0.17 * s }, { x: 0, y: -0.07 * s, w: 0.44 * s, h: 0.09 * s }]
      : [{ x: 0, y: 0.07 * s, w: 0.66 * s, h: 0.22 * s }, null];
    nfc = { x: 0, y: 0.04 * s };
    return { dis, delik, kutular, nfc, olcu: [L, 0.89 * s] };
  }
  throw new Error("bilinmeyen biçim " + A.bicim);
}

/** NFC yuvası sığıyor mu; sığıyorsa merkezi (gerekirse sağa kaydırarak) */
function nfcYeri(k, A, b) {
  const rho = A.nfc / 2 + NFC_KENAR;
  const delikKoru = daireCS(k, A.d / 2 + NFC_KENAR, b.delik.x, b.delik.y, 48);
  const xMax = b.olcu[0] / 2;
  for (let dx = 0; b.nfc.x + dx < xMax; dx += 0.5) {
    for (const dy of [0, -1, 1, -2, 2, -3, 3]) {
      const x = b.nfc.x + dx, y = b.nfc.y + dy;
      const c = daireCS(k, rho, x, y, 96);
      if (icinde(k, c, b.dis) && k(c.intersect(delikKoru)).area() < 0.01) return { x, y };
    }
  }
  return null;
}

// ---------------------------------------------------------------- YAZI
function satirCS(k, satir) {
  if (!satir || !satir.poligonlar || !satir.poligonlar.length) return null;
  const cs = k(new G.CS(satir.poligonlar, "EvenOdd"));
  if (cs.isEmpty() || cs.area() < 0.01) return null;
  const b = cs.bounds();
  return { cs, x0: b.min[0], x1: b.max[0], y0: b.min[1], y1: b.max[1], taban: Number.isFinite(satir.taban) ? satir.taban : b.min[1] };
}

/** Satırı kutunun ortasına ölçekler; harf yüksekliği (mürekkep kutusu) ve taban çizgisi döner */
function yerlestir(k, s, kutu, carpan = 1) {
  const gw = s.x1 - s.x0, gh = s.y1 - s.y0;
  const o = Math.min(kutu.w / gw, kutu.h / gh) * carpan;
  const cx = (s.x0 + s.x1) / 2, cy = (s.y0 + s.y1) / 2;
  const cs = k(k(k(s.cs.translate([-cx, -cy])).scale(o)).translate([kutu.x, kutu.y]));
  return { cs, olcek: o, yuk: gh * o, gen: gw * o, taban: (s.taban - cy) * o + kutu.y, x0: kutu.x - (gw * o) / 2, x1: kutu.x + (gw * o) / 2, y0: kutu.y - (gh * o) / 2, y1: kutu.y + (gh * o) / 2 };
}

/**
 * İnce çizgi denetimi: 0,8 mm'den ince yerler açma işleminde (−0,4 / +0,4)
 * kaybolur. Kayıp büyükse harfler adım adım kalınlaştırılır.
 */
function incelikDuzelt(k, cs) {
  let ek = 0, c = cs;
  for (let i = 0; i < 5; i++) {
    const acik = k(k(c.offset(-0.4, "Round", 2, 24)).offset(0.4, "Round", 2, 24));
    const kayip = 1 - acik.area() / Math.max(1e-6, c.area());
    if (kayip < 0.035) return { cs: c, ek, ince: false, kayip };
    if (i === 4) return { cs: c, ek, ince: true, kayip };
    ek += 0.1;
    c = k(cs.offset(ek, "Round", 2, 24));
  }
  return { cs: c, ek, ince: true, kayip: 1 };
}

// ---------------------------------------------------------------- MODEL
/**
 * @param a  { bicim, L, T, r, d, H, oyma, nfc, renkGovde, renkYazi }
 * @param yazi [satır1, satır2]  — { poligonlar, taban } ya da null
 * @returns { parcalar: [{ ad, renk, man, baskiYonu }], tekParca, olcu, bilgi, uyarilar, sil() }
 */
export function modelKur(a, yazi = []) {
  const k = izci();
  const A = ayarDuzelt(a);
  const uyarilar = [];
  const s1 = satirCS(k, yazi[0]);
  const s2 = satirCS(k, yazi[1]);
  const iki = !!(s1 && s2);
  const tekSatir = s1 || s2;

  let dis, delik, metin = null, harf = [0, 0], nfc = null, Lgercek = A.L, kenarlar;
  const yer = {}; // 2B düzenleyici: satır kutuları ve etkin kaydırma/ölçek
  let guvenliCS = null;

  if (A.bicim === "yazi") {
    // ---- Yalnız yazı: harflerin birleşik dış hattı + taban bağı + halka
    if (!tekSatir) {
      A.bicim = "dikdortgen"; // yazısız: düz levha
      uyarilar.push("Yalnız yazı biçimi için bir isim yazın");
    }
  }

  if (A.bicim === "yazi") {
    const R = A.d / 2 + ET;
    const kullan = A.L - 2 * ARA - 2 * R + 1.2; // yazıya kalan uzunluk
    const ana = s1 || s2, alt = s1 ? s2 : null;
    const hMax = Math.min(22, A.L * 0.42) * (alt ? 0.8 : 1);
    let p1 = yerlestir(k, ana, { x: 0, y: 0, w: kullan, h: hMax });
    let p2 = null;
    if (alt) {
      const h2 = p1.yuk * 0.42;
      const w2 = p1.gen * 0.95;
      p2 = yerlestir(k, alt, { x: 0, y: 0, w: w2, h: h2 });
      p2 = yerlestir(k, alt, { x: 0, y: p1.y0 - 1.2 - p2.yuk / 2, w: w2, h: h2 });
    }
    harf = [p1.yuk, p2 ? p2.yuk : 0];
    let yaziCS = p2 ? k(p1.cs.add(p2.cs)) : p1.cs;
    const ince = incelikDuzelt(k, yaziCS);
    yaziCS = ince.cs;
    kenarlar = ince;
    const x0 = Math.min(p1.x0, p2 ? p2.x0 : Infinity);
    const delikX = x0 - ARA - R + 1.2;
    const delikY = p1.taban - ARA + R;
    delik = { x: delikX, y: delikY };
    // Taban bağı: harfleri alt çizgiden birleştiren 1 mm'lik şerit
    const bag = (p, xa) => k(k(G.CS.square([p.x1 - xa, ARA + 1], false)).translate([xa, p.taban - ARA]));
    let govde = null;
    for (let ara = ARA; ara <= ARA + 2.4; ara += 0.6) {
      let g = k(yaziCS.offset(ara, "Round", 2, 32));
      g = k(g.add(bag(p1, delikX)));
      if (p2) g = k(g.add(bag(p2, p2.x0)));
      g = k(g.add(daireCS(k, R, delikX, delikY)));
      g = kapat(k, g, 1.0);
      const parca = g.decompose();
      const n = parca.length;
      for (const x of parca) x.delete();
      govde = g;
      if (n === 1) break;
    }
    const son = govde.decompose();
    const ayrik = son.length > 1;
    for (const x of son) x.delete();
    if (ayrik) {
      govde = k(govde.hull());
      uyarilar.push("Harfler birleşmedi: gövde dış zarf olarak kuruldu");
    }
    dis = govde;
    metin = yaziCS;
    const bb = dis.bounds();
    Lgercek = bb.max[0] - bb.min[0];
  } else {
    // ---- Biçimli levha: NFC yuvası sığana dek gerekirse büyür
    let b = null;
    for (let L = A.L; ; L += 2) {
      b = bicimKur(k, A, L, iki);
      if (!A.nfc) break;
      nfc = nfcYeri(k, A, b);
      if (nfc) {
        if (L > A.L) uyarilar.push(`NFC yuvası için anahtarlık ${L.toFixed(0)} mm'ye büyütüldü`);
        break;
      }
      if (L >= SINIR.L[1]) {
        uyarilar.push("NFC yuvası bu biçime sığmadı; yuvasız kuruldu");
        A.nfc = 0;
        A.T = A.Tistenen;
        break;
      }
    }
    Lgercek = b.olcu[0];
    dis = b.dis;
    delik = b.delik;
    const R = A.d / 2 + ET;
    const guvenli = k(k(dis.offset(-KENAR, "Round", 2, 48)).subtract(daireCS(k, R + 0.6, delik.x, delik.y)));
    guvenliCS = guvenli;
    const satirlar = iki ? [s1, s2] : [tekSatir, null];
    const adlar = iki ? ["isim", "alt"] : [s1 ? "isim" : "alt", null];
    if (satirlar[0]) {
      // Yazı güvenli alana sığana dek küçülür (kırpılmaz)
      let carpan = 1, p = [];
      for (let i = 0; i < 14; i++) {
        p = satirlar.map((s, j) => (s ? yerlestir(k, s, b.kutular[j], carpan) : null));
        const birlesik = p[1] ? k(p[0].cs.add(p[1].cs)) : p[0].cs;
        if (icinde(k, birlesik, guvenli)) break;
        carpan *= 0.94;
      }
      // Müşterinin yerleşimi: her satır kendi kaydırma ve ölçeğiyle
      const ucs = [];
      p.forEach((q, j) => {
        if (!q) return;
        const r = yerUygula(k, q, A.yer[adlar[j]], guvenli);
        ucs.push(r.cs);
        yer[adlar[j]] = { etkin: r.etkin, kutu: r.kutu };
        q.yuk *= r.etkin.s;
      });
      harf = [p[0].yuk, p[1] ? p[1].yuk : 0];
      let yaziCS = ucs[1] ? k(ucs[0].add(ucs[1])) : ucs[0];
      const ince = incelikDuzelt(k, yaziCS);
      kenarlar = ince;
      metin = k(ince.cs.intersect(guvenli));
      if (metin.isEmpty()) metin = null;
    }
  }

  if (kenarlar && kenarlar.ince) uyarilar.push("Bu yazı tipinde çizgiler çok ince; daha kalın bir yazı tipi seçin");
  else if (kenarlar && kenarlar.ek > 0) uyarilar.push(`İnce çizgiler ${kenarlar.ek.toFixed(1).replace(".", ",")} mm kalınlaştırıldı`);
  if (metin && harf[0] && harf[0] < 5) uyarilar.push("Yazı küçük kaldı: kısaltın ya da anahtarlığı uzatın");
  if (metin && harf[1] && harf[1] < 3.2) uyarilar.push("Alt satır çok küçük: kısaltın");

  // ---- Katılar
  const T = A.T, H = A.H;
  let govde = k(dis.extrude(T));
  const delikM = k(k(daireCS(k, A.d / 2, delik.x, delik.y, 48).extrude(T + H + 2)).translate([0, 0, -1]));
  govde = k(govde.subtract(delikM));
  if (A.nfc && nfc) {
    const yuva = k(k(daireCS(k, A.nfc / 2, nfc.x, nfc.y, 128).extrude(NFC_DERIN + 0.01)).translate([0, 0, -0.01]));
    govde = k(govde.subtract(yuva));
  }
  let yaziM = null;
  if (metin) {
    if (A.oyma) {
      const oyuk = k(k(metin.extrude(H + 0.5)).translate([0, 0, T - H]));
      govde = k(govde.subtract(oyuk));
    } else {
      yaziM = k(k(metin.extrude(H)).translate([0, 0, T]));
    }
  }
  // Tek renk baskı için birleşik parça (yazı gövdeye 0,2 mm gömülür)
  let tekParca = govde;
  if (yaziM) {
    const gomulu = k(k(metin.extrude(H + KAT)).translate([0, 0, T - KAT]));
    tekParca = k(govde.add(gomulu));
  }

  const yon = "Z yukarı: düz yüz tablada, yazı yukarı bakar";
  const parcalar = [{ ad: "govde", renk: A.renkGovde, man: govde, baskiYonu: yon }];
  if (yaziM) parcalar.push({ ad: "yazi", renk: A.renkYazi, man: yaziM, baskiYonu: yon });

  const bb = tekParca.boundingBox();
  const olcu = { x: bb.max[0] - bb.min[0], y: bb.max[1] - bb.min[1], z: bb.max[2] - bb.min[2] };
  // 2B düzenleyici bilgisi: model kutusunun ortası 0 (sahnedeki gibi)
  const dx = -(bb.min[0] + bb.max[0]) / 2, dy = -(bb.min[1] + bb.max[1]) / 2;
  let kontur = [];
  const alan = (q) => { let t = 0; for (let i = 0, j = q.length - 1; i < q.length; j = i++) t += (q[j][0] - q[i][0]) * (q[j][1] + q[i][1]); return Math.abs(t / 2); };
  for (const q of dis.toPolygons()) if (alan(q) > alan(kontur)) kontur = q;
  let gv = null;
  if (guvenliCS) {
    const g = guvenliCS.bounds();
    gv = { w: 2 * Math.min(-(g.min[0] + dx), g.max[0] + dx), h: 2 * Math.min(-(g.min[1] + dy), g.max[1] + dy) };
  }
  const yerlesim = {
    w: olcu.x,
    h: olcu.y,
    kontur: kontur.map(([x, y]) => [x + dx, y + dy]),
    guvenli: gv,
    ogeler: Object.fromEntries(Object.entries(yer).map(([ad, v]) => [ad, { etkin: v.etkin, kutu: { ...v.kutu, cx: v.kutu.cx + dx, cy: v.kutu.cy + dy } }])),
  };
  const sakla = new Set([govde, tekParca, ...(yaziM ? [yaziM] : [])]);
  k.temizle(sakla);

  return {
    A,
    parcalar,
    tekParca,
    olcu,
    yerlesim,
    bilgi: {
      L: olcu.x,
      Lkurulan: Lgercek,
      harf,
      kalinlastirma: kenarlar ? kenarlar.ek : 0,
      ince: kenarlar ? kenarlar.ince : false,
      nfc: A.nfc && nfc ? { cap: A.nfc, x: nfc.x, y: nfc.y } : null,
      delik,
      renkDegisimZ: yaziM ? T : null,
    },
    uyarilar,
    sil() {
      for (const x of sakla) try { x.delete(); } catch { /* yok say */ }
    },
  };
}

/**
 * Toplu sipariş: adet kadar kopyayı 236 × 236 mm alana ızgara dizer
 * (gerekirse 90° döndürür; tek tablaya sığmayanlar sonraki tablaya).
 * Her parça (gövde, yazı) ayrı dizilir ama aynı yerlere: birlikte
 * yüklenince yine üst üste oturur.
 */
export function tablaDizilimi(parcalar, adet, { tabla = 236, aralik = 4 } = {}) {
  const n = Math.round(clamp(+adet || 1, ...SINIR.adet));
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of parcalar) {
    const b = p.man.boundingBox();
    x0 = Math.min(x0, b.min[0]); y0 = Math.min(y0, b.min[1]);
    x1 = Math.max(x1, b.max[0]); y1 = Math.max(y1, b.max[1]);
  }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const izgara = (w, h) => {
    const sutun = Math.max(1, Math.floor((tabla + aralik) / (w + aralik)));
    const satir = Math.max(1, Math.floor((tabla + aralik) / (h + aralik)));
    return { w, h, sutun, satir, sigan: sutun * satir };
  };
  const duz = izgara(x1 - x0, y1 - y0), yan = izgara(y1 - y0, x1 - x0);
  const z = yan.sigan > duz.sigan ? { ...yan, don: true } : { ...duz, don: false };
  const tablalar = [];
  for (let bas = 0; bas < n; bas += z.sigan) {
    const m = Math.min(z.sigan, n - bas);
    const sutun = Math.min(z.sutun, m), satir = Math.ceil(m / sutun);
    const topW = sutun * z.w + (sutun - 1) * aralik, topH = satir * z.h + (satir - 1) * aralik;
    const yerler = [];
    for (let i = 0; i < m; i++) {
      const c = i % sutun, r = Math.floor(i / sutun);
      yerler.push([-topW / 2 + z.w / 2 + c * (z.w + aralik), topH / 2 - z.h / 2 - r * (z.h + aralik)]);
    }
    const sonuc = parcalar.map((p) => {
      const merkez = p.man.translate([-cx, -cy, 0]);
      const yonlu = z.don ? merkez.rotate([0, 0, 90]) : merkez;
      const kopyalar = yerler.map(([dx, dy]) => yonlu.translate([dx, dy, 0]));
      const man = G.M.compose(kopyalar);
      for (const c of kopyalar) c.delete();
      if (yonlu !== merkez) yonlu.delete();
      merkez.delete();
      return { ad: p.ad, renk: p.renk, man };
    });
    tablalar.push({ parcalar: sonuc, adet: m, boyut: [topW, topH] });
  }
  return {
    tablalar, adet: n, tablaBasina: z.sigan, donuk: z.don,
    sil() { for (const t of tablalar) for (const p of t.parcalar) p.man.delete(); },
  };
}
