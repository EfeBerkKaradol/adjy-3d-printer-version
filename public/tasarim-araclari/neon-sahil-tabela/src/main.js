/* ==========================================================================
   NEON SAHİL İSİMLİK

   Gün batımı tabelası; dört parça, dört renk, hepsi tablaya yatık:
     zemin    → köşeleri yuvarlak levha, T kalınlık
     güneş    → yazının arkasında doğan şeritli güneş (+0,8 mm)
     palmiye  → kenarlarda palmiye silüetleri (+1,2 mm)
     yazı     → isim, alt satır ve neon çerçeve (+kabartma)
   Ayrıca masa ayağı: eğik yarıklı takoz, tabela içine oturur.

   Her şey 2B tuvale çizilir, dış hatları çıkarılıp ekstrüde edilir
   (bkz. ../_adjy/arac-ortak.js). Renkler üst üste binmez: yazı güneşten
   ve palmiyeden, palmiye güneşten kesilir; aralarında zemin rengi ince
   bir kontur kalır. Desteksiz; üst kenarlar basamaklı pahlı.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, maske, maskeBirlestir, maskeDoluMu, asindir,
  maskedenKati, hacim, olcum, stl, indir, dosyaAdi, csv, formBagla, alanlariYaz, tabloYaz, sureYaz,
  pahliKati, maskeCiz, maskeKopya, genislet, yuvarlakKutu, yaziTipleriniBekle,
} from "../../_adjy/arac-ortak.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  gece: 0x161a2e, siyah: 0x1b1b1f, mor: 0x4a2a7a, beyaz: 0xf3f1ea, turuncu: 0xff7a2f,
  sari: 0xffd23f, mercan: 0xff5e62, pembe: 0xff4fa3, turkuaz: 0x21c8c2,
  mavi: 0x2a6fd6, kirmizi: 0xc8242b,
};
const YAZI_TIPI = {
  elyazisi: { aile: '"Pacifico"', agirlik: 400 },
  blok: { aile: '"Bungee"', agirlik: 400 },
  retro: { aile: '"Righteous"', agirlik: 400 },
};
const KOSE = 6; // zemin köşe yarıçapı
const AYAK = { derin: 24, yuk: 11, egim: 12 }; // masa ayağı kesiti (mm, derece)

function oku() {
  return {
    isim: el("ns-isim").value.trim(),
    alt: el("ns-alt").value.trim(),
    tip: el("ns-tip").value,
    gunes: el("ns-gunes").checked,
    serit: Math.round(clamp(sayi("ns-serit", 5), 2, 7)),
    palmiye: el("ns-palmiye").value,
    cerceve: el("ns-cerceve").checked,
    W: clamp(sayi("ns-gen", 160), 100, 220),
    H: clamp(sayi("ns-yuk", 80), 50, 120),
    durus: el("ns-durus").value,
    renkZemin: el("ns-renk-zemin").value,
    renkGunes: el("ns-renk-gunes").value,
    renkPalmiye: el("ns-renk-palmiye").value,
    renkYazi: el("ns-renk-yazi").value,
    renkLogo: el("ns-renk-logo").value,
    logo: LOGO.tuval,
    T: clamp(sayi("ns-kalin", 2.4), 1.6, 4),
    kab: clamp(sayi("ns-kabartma", 1.6), 0.8, 3),
    px: clamp(sayi("ns-px", 7), 5, 10),
    yer: {
      isim: yerOku("ns-isim"),
      alt: yerOku("ns-alt"),
      gunes: yerOku("ns-gunes"),
      logo: yerOku("ns-logo"),
    },
  };
}

// ---------------------------------------------------------------- 2B YERLEŞİM
// Her öğe otomatik yerinden kaydırılır (mm, y yukarı) ve kendi merkezinde
// ölçeklenir (%). Alanları 2B düzenleyici yazar; müşteriye gizli.
const yerOku = (on) => ({
  x: clamp(sayi(`${on}-x`, 0), -150, 150),
  y: clamp(sayi(`${on}-y`, 0), -150, 150),
  s: clamp(sayi(`${on}-s`, 100), 30, 250) / 100,
});
/** Güvenli alan yarı ölçüleri: kenardan (ve çerçeveden) içeride */
const guvenliYari = (P) => {
  const pay = P.cerceve ? 4.4 : 2.6;
  return [P.W / 2 - pay, P.H / 2 - pay];
};
/** Alanlar etkin (sığdırılmış) değerle eşitlenir; olay tetiklenmez */
function yerEsitle(ogeler) {
  for (const [ad, on] of [["isim", "ns-isim"], ["alt", "ns-alt"], ["gunes", "ns-gunes"], ["logo", "ns-logo"]]) {
    const v = ogeler[ad];
    if (!v) continue;
    for (const [id, d] of [[`${on}-x`, +v.etkin.x.toFixed(1)], [`${on}-y`, +v.etkin.y.toFixed(1)], [`${on}-s`, Math.round(v.etkin.s * 100)]]) {
      if (Math.abs(sayi(id, 0) - d) > 0.051) el(id).value = String(d);
    }
  }
}

/**
 * Yazıyı yaziSigdir gibi [kx, ky, kw, kh] kutusuna sığdırır, sonra müşterinin
 * kaydırma/ölçeğini uygular; güvenli alandan (yarı ölçüler gx, gy) taşmaz.
 * Kutu ölçülen mürekkep sınırından (measureText) gelir.
 */
function yaziYerles(c, metin, kutu, tip, kalin, yer, [gx, gy]) {
  if (!metin) return null;
  const [kx, ky, kw, kh] = kutu;
  const olc = (boy) => {
    c.font = `${tip.agirlik} ${boy}px ${tip.aile}`;
    const m = c.measureText(metin);
    const asc = m.actualBoundingBoxAscent || boy * 0.72;
    const desc = m.actualBoundingBoxDescent || 0;
    const L = Number.isFinite(m.actualBoundingBoxLeft) ? m.actualBoundingBoxLeft : m.width / 2;
    const R = Number.isFinite(m.actualBoundingBoxRight) ? m.actualBoundingBoxRight : m.width / 2;
    return { boy, asc, desc, w: L + R + kalin, h: asc + desc + kalin, ox: (R - L) / 2, adv: m.width };
  };
  c.save();
  c.textAlign = "center"; // ölçüm de çizimle aynı hizada (mürekkep sınırı merkeze göre)
  c.textBaseline = "alphabetic";
  let boy = kh * 1.25;
  let m = olc(boy);
  boy *= Math.min(1, kw / Math.max(1e-6, m.adv), kh / Math.max(1e-6, m.asc + m.desc));
  const m1 = olc(boy); // otomatik yerleşim (ölçek 1)
  const s = Math.max(0.05, Math.min(yer.s, (2 * gx) / m1.w, (2 * gy) / m1.h));
  m = olc(boy * s);
  const tabanX = kx + m1.ox; // mürekkep merkezi (ölçek 1)
  const cx = clamp(tabanX + yer.x, -gx + m.w / 2, gx - m.w / 2);
  const cy = clamp(ky + yer.y, -gy + m.h / 2, gy - m.h / 2);
  c.translate(cx - m.ox, cy);
  c.scale(1, -1); // tuval mm'de ters; yazı düz okunsun
  c.fillText(metin, 0, (m.asc - m.desc) / 2);
  if (kalin > 0) {
    c.lineJoin = "round";
    c.lineWidth = kalin;
    c.strokeText(metin, 0, (m.asc - m.desc) / 2);
  }
  c.restore();
  return { boy: m.asc + m.desc, kutu: { cx, cy, w: m.w, h: m.h }, etkin: { x: cx - tabanX, y: cy - ky, s } };
}

/** Duvar delikleri: üst köşelerde iki vida deliği */
function delikler(P) {
  if (P.durus !== "delik") return [];
  const x = P.W / 2 - 9, y = P.H / 2 - 9;
  return [[-x, y], [x, y]];
}

/** Güneşin yeri: otomatik merkez (0, −0,14 H), R = 0,45 H; merkez güvenli alanda kalır */
function gunesYeri(P) {
  const [gx, gy] = guvenliYari(P);
  const y = P.yer.gunes;
  const s = clamp(y.s, 0.3, 2.5);
  const R = P.H * 0.45 * s;
  const tabanY = -P.H * 0.14;
  const cx = clamp(y.x, -gx, gx);
  const cy = clamp(tabanY + y.y, -gy, gy);
  // Düzenleyici kutusu: dairenin levhada görünen kısmı
  const x0 = Math.max(-gx, cx - R), x1 = Math.min(gx, cx + R);
  const y0 = Math.max(-gy, cy - R), y1 = Math.min(gy, cy + R);
  return {
    cx, cy, R,
    kutu: { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) },
    etkin: { x: cx, y: cy - tabanY, s },
  };
}

/** Şeritli güneş: alt yarıda aşağı doğru kalınlaşan boşluklar */
function gunesCiz(c, P, g) {
  const { R, cy, cx } = g;
  c.beginPath();
  c.arc(cx, cy, R, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.globalCompositeOperation = "destination-out";
  for (let i = 0; i < P.serit; i++) {
    const t = (i + 0.5) / P.serit;
    const y = cy + R * 0.12 - R * 1.1 * t;
    const kalin = Math.max(1.0, R * (0.035 + 0.075 * t));
    c.fillRect(cx - R - 1, y - kalin / 2, 2 * R + 2, kalin);
  }
  c.restore();
}

/** Palmiye silüeti: eğri gövde + yedi yaprak. yon: gövdenin eğildiği taraf (±1) */
function palmiyeCiz(c, x0, y0, h, yon) {
  const egim = 0.2 * h * yon;
  const ux = x0 + egim, uy = y0 + h * 0.7;
  const wA = Math.max(1.3, h * 0.04), wU = Math.max(0.8, h * 0.02);
  c.beginPath();
  c.moveTo(x0 - wA, y0);
  c.quadraticCurveTo(x0 - wA + egim * 0.15, y0 + h * 0.42, ux - wU, uy);
  c.lineTo(ux + wU, uy);
  c.quadraticCurveTo(x0 + wA + egim * 0.15, y0 + h * 0.42, x0 + wA, y0);
  c.closePath();
  c.fill();
  const n = 7;
  c.lineJoin = "round";
  c.lineWidth = 0.6;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.04 + (0.92 * i) / (n - 1));
    const L = h * (0.36 + 0.05 * Math.sin(i * 2.3 + 1));
    const kx = Math.cos(a), ky = Math.sin(a) * 0.62;
    const sark = L * 0.5 * Math.abs(kx);
    const tx = ux + kx * L, ty = uy + ky * L - sark;
    const cx1 = ux + kx * L * 0.55, cy1 = uy + ky * L * 0.55 + L * 0.3;
    c.beginPath();
    c.moveTo(ux, uy);
    c.quadraticCurveTo(cx1, cy1, tx, ty);
    c.quadraticCurveTo(cx1, cy1 - L * 0.26, ux, uy);
    c.closePath();
    c.fill();
    c.stroke(); // ince uçlar basılabilir kalsın
  }
  // Hindistan cevizleri
  c.beginPath();
  c.arc(ux - yon * h * 0.03, uy - h * 0.035, Math.max(1, h * 0.03), 0, Math.PI * 2);
  c.arc(ux + yon * h * 0.035, uy - h * 0.05, Math.max(1, h * 0.028), 0, Math.PI * 2);
  c.fill();
}

// ---------------------------------------------------------------- LOGO
/**
 * Müşterinin logosu: küçültülür, eşiklenir (şeffaf PNG'de saydam olmayan
 * yerler, ötekilerde Otsu eşiğinden koyu yerler; "Açık yerler kabarsın"
 * ile açık yerler). Sonuç beyaz + alfa tuval, mürekkebin kutusuna kırpılmış.
 * Logo yazı kabartmasıyla aynı yükseklikte, kendi renginde basılır.
 * Dosya köprüyle siparişe eklenir; atölyede aynı girişe geri yüklenir.
 */
const LOGO = { resim: null, tuval: null, ad: "" };
function logoEsikle() {
  const img = LOGO.resim;
  LOGO.tuval = null;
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
  const esik = clamp(otsu + (sayi("ns-logo-esik", 50) - 50) * 2.4, 8, 247);
  const ters = el("ns-logo-ters").checked;
  const seffaf = saydam > w * h * 0.08;
  const cikti = kc.createImageData(w, h);
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const L = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const dolu = d[i + 3] >= 128;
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

/** Logonun otomatik boyu (ölçek 1): en çok 0,2 H yüksek, 0,4 W geniş */
function logoTaban(P) {
  const a = P.logo.width / P.logo.height;
  const h = Math.min(P.H * 0.2, (P.W * 0.4) / a);
  return { a, h };
}
/** Logonun yeri: otomatik güvenli alanın üst ortası (yazının üstü); taşmaz */
function logoYeri(P, [gx, gy]) {
  if (!P.logo) return null;
  const { a, h } = logoTaban(P);
  const y = P.yer.logo;
  const tabanY = gy - h / 2 - 0.5;
  const s = Math.max(0.05, Math.min(y.s, (2 * gx) / (h * a), (2 * gy) / h));
  const w1 = h * a * s, h1 = h * s;
  const cx = clamp(y.x, -gx + w1 / 2, gx - w1 / 2);
  const cy = clamp(tabanY + y.y, -gy + h1 / 2, gy - h1 / 2);
  return { cx, cy, w: w1, h: h1, kutu: { cx, cy, w: w1, h: h1 }, etkin: { x: cx, y: cy - tabanY, s } };
}

/** Masa ayağı: eğik yarıklı takoz. Kesit (derinlik, yükseklik), boy X boyunca. */
function ayakKur(P) {
  const { derin: D, yuk: Y, egim } = AYAK;
  const s = P.T + 0.35; // yarık: zemin kalınlığı + boşluk
  const kay = Math.tan((egim * Math.PI) / 180) * (Y - 3);
  const u0 = D * 0.42;
  const sek = new THREE.Shape();
  sek.moveTo(0, 0);
  sek.lineTo(D, 0);
  sek.lineTo(D, 3);
  sek.lineTo(D - 3, Y);
  sek.lineTo(u0 + s + kay, Y);
  sek.lineTo(u0 + s, 3);
  sek.lineTo(u0, 3);
  sek.lineTo(u0 + kay, Y);
  sek.lineTo(3, Y);
  sek.lineTo(0, 3);
  sek.closePath();
  const boy = clamp(P.W * 0.55, 50, 110);
  const g = new THREE.ExtrudeGeometry(sek, { depth: boy, bevelEnabled: false, curveSegments: 1 });
  // (kesit x, kesit y, boy) → (Y, Z, X)
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
  g.translate(-boy / 2, -P.H / 2 - 10 - D, 0);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- KUR
const S_ = sahneKur({ tuval: el("ns-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.1, -0.62, 0.95);
const mat = {
  zemin: malzeme(RENK.gece), gunes: malzeme(RENK.turuncu), palmiye: malzeme(RENK.siyah),
  yazi: malzeme(RENK.pembe), logo: malzeme(RENK.sari), ayak: malzeme(RENK.gece),
};
let SON = null;

function kur() {
  const P = oku();
  const gen = P.W + 4, yuk = P.H + 4, px = P.px;
  const govdeYolu = (c) => {
    c.beginPath();
    yuvarlakKutu(c, -P.W / 2, -P.H / 2, P.W, P.H, KOSE);
    c.fill();
  };
  const dl = delikler(P);
  const delikKes = (m, r) => {
    if (dl.length) maskeCiz(m, (c) => { c.beginPath(); for (const [x, y] of dl) { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); } c.fill(); }, "destination-out");
    return m;
  };

  const zemin = delikKes(maske(gen, yuk, px, govdeYolu), 2.2);
  // Süslerin durabileceği alan: kenardan (ve çerçeveden) içeride
  const icAlan = delikKes(asindir(maske(gen, yuk, px, govdeYolu), P.cerceve ? 3.4 : 1.6), 4.2);

  // Yazı (müşterinin 2B yerleşimiyle)
  let harfBoyu = Infinity;
  const tip = YAZI_TIPI[P.tip];
  const gy_ = guvenliYari(P);
  const yer = {};
  const yazi = maske(gen, yuk, px, (c) => {
    const tek = !P.alt;
    let yc = tek ? 0 : P.H * 0.08, yh = P.H * (tek ? 0.5 : 0.42);
    if (P.logo) {
      // Logo varsa üst ortada durur: yazının kutusu logonun altında biter
      const sinir = gy_[1] - logoTaban(P).h - 2;
      const alt = yc - yh / 2;
      if (yc + yh / 2 > sinir) { yh = sinir - alt; yc = (sinir + alt) / 2; }
    }
    const a = yaziYerles(c, P.isim, [0, yc, P.W * 0.74, yh], tip, 0.5, P.yer.isim, gy_);
    const b = yaziYerles(c, P.alt, [0, -P.H * 0.31, P.W * 0.6, P.H * 0.12], YAZI_TIPI.retro, 0.4, P.yer.alt, gy_);
    for (const [ad, r] of [["isim", a], ["alt", b]]) {
      if (!r) continue;
      harfBoyu = Math.min(harfBoyu, r.boy);
      yer[ad] = { kutu: r.kutu, etkin: r.etkin };
    }
  });
  maskeBirlestir(yazi, icAlan, "destination-in");
  const yaziCevresi = genislet(maskeKopya(yazi), 0.9);

  // Logo: yazıyla aynı katta, kendi renginde; yazıyla çakışırsa yazı kalır
  const lY = logoYeri(P, gy_);
  let logo = null, logoCevresi = null;
  if (lY) {
    yer.logo = { kutu: lY.kutu, etkin: lY.etkin };
    logo = maske(gen, yuk, px, (c) => {
      c.save();
      c.translate(lY.cx, lY.cy);
      c.scale(1, -1); // tuval mm'de ters; logo düz dursun
      c.imageSmoothingQuality = "high";
      c.drawImage(P.logo, -lY.w / 2, -lY.h / 2, lY.w, lY.h);
      c.restore();
    });
    maskeBirlestir(logo, icAlan, "destination-in");
    maskeBirlestir(logo, yaziCevresi, "destination-out");
    genislet(asindir(logo, 0.3), 0.3); // basılamayacak kıl payı uçlar gider
    if (maskeDoluMu(logo)) logoCevresi = genislet(maskeKopya(logo), 0.9);
    else logo = null;
  }

  // Palmiyeler
  const palmiye = maske(gen, yuk, px, (c) => {
    const h = P.H * 0.86;
    const x = P.W / 2 - Math.max(12, P.H * 0.2);
    if (P.palmiye === "sol" || P.palmiye === "iki") palmiyeCiz(c, -x, -P.H / 2, h, 1);
    if (P.palmiye === "sag" || P.palmiye === "iki") palmiyeCiz(c, x, -P.H / 2, h * 0.92, -1);
  });
  maskeBirlestir(palmiye, icAlan, "destination-in");
  maskeBirlestir(palmiye, yaziCevresi, "destination-out");
  if (logoCevresi) maskeBirlestir(palmiye, logoCevresi, "destination-out");
  // Yazı palmiyenin üstüne kaydırılınca kesikte kıl payı uçlar kalır; açma ile temizlenir
  genislet(asindir(palmiye, 0.35), 0.35);

  // Güneş
  const gY = gunesYeri(P);
  if (P.gunes) yer.gunes = { kutu: gY.kutu, etkin: gY.etkin };
  yerEsitle(yer);
  const gunes = maske(gen, yuk, px, (c) => { if (P.gunes) gunesCiz(c, P, gY); });
  maskeBirlestir(gunes, icAlan, "destination-in");
  maskeBirlestir(gunes, yaziCevresi, "destination-out");
  if (logoCevresi) maskeBirlestir(gunes, logoCevresi, "destination-out");
  maskeBirlestir(gunes, genislet(maskeKopya(palmiye), 0.5), "destination-out");

  // Neon çerçeve: yazı renginde, kenar boyunca
  if (P.cerceve) {
    const bant = asindir(maske(gen, yuk, px, govdeYolu), 0.8);
    maskeBirlestir(bant, asindir(maske(gen, yuk, px, govdeYolu), 2.4), "destination-out");
    maskeBirlestir(yazi, delikKes(bant, 4.2), "lighter");
  }

  const gZemin = pahliKati(zemin, P.T, 0, P.cerceve ? 0 : 0.6, 3);
  const gGunes = maskeDoluMu(gunes) ? maskedenKati(gunes, 0.8, P.T) : null;
  const gPalmiye = maskeDoluMu(palmiye) ? pahliKati(palmiye, 1.2, P.T, 0.3, 2) : null;
  const gYazi = maskeDoluMu(yazi) ? pahliKati(yazi, P.kab, P.T, Math.min(0.4, P.kab * 0.4), 2) : null;
  const gLogo = logo ? pahliKati(logo, P.kab, P.T, Math.min(0.4, P.kab * 0.4), 2) : null;
  const gAyak = P.durus === "ayak" ? ayakKur(P) : null;

  mat.zemin.color.setHex(RENK[P.renkZemin] ?? RENK.gece);
  mat.ayak.color.setHex(RENK[P.renkZemin] ?? RENK.gece);
  mat.gunes.color.setHex(RENK[P.renkGunes] ?? RENK.turuncu);
  mat.palmiye.color.setHex(RENK[P.renkPalmiye] ?? RENK.siyah);
  mat.yazi.color.setHex(RENK[P.renkYazi] ?? RENK.pembe);
  mat.logo.color.setHex(RENK[P.renkLogo] ?? RENK.sari);
  const aglar = [ag(gZemin, mat.zemin, "levha")];
  if (gGunes) aglar.push(ag(gGunes, mat.gunes, "gunes"));
  if (gPalmiye) aglar.push(ag(gPalmiye, mat.palmiye, "palmiye"));
  if (gYazi) aglar.push(ag(gYazi, mat.yazi, "yazi"));
  if (gLogo) aglar.push(ag(gLogo, mat.logo, "logo"));
  if (gAyak) aglar.push(ag(gAyak, mat.ayak, "ayak"));
  S_.modeliYaz(aglar);

  const v = { zemin: hacim(gZemin), gunes: hacim(gGunes), palmiye: hacim(gPalmiye), yazi: hacim(gYazi), logo: hacim(gLogo), ayak: hacim(gAyak) };
  const renkSayisi = new Set([P.renkZemin, gGunes && P.renkGunes, gPalmiye && P.renkPalmiye, gYazi && P.renkYazi, gLogo && P.renkLogo].filter(Boolean)).size;
  const o = olcum(v.zemin + v.gunes + v.palmiye + v.yazi + v.logo + v.ayak, renkSayisi - 1);
  SON = { P, gZemin, gGunes, gPalmiye, gYazi, gLogo, gAyak, v, olcum: o, renkSayisi, harfBoyu: Number.isFinite(harfBoyu) ? harfBoyu : 0 };

  bilgiYaz();
  if (!S_.elleOynandi) S_.ortala();
  window.__ADJY_NS = {
    hazir: true,
    olcum: o,
    olcu: `${P.W} × ${P.H} × ${(P.T + P.kab).toFixed(1)} mm`,
    // 2B düzenleyici: levha yüzü (merkez 0, y yukarı, mm), güvenli alan, öğe kutuları
    yerlesim: () => ({
      w: P.W,
      h: P.H,
      kontur: yuvarlakKontur(P.W, P.H, KOSE),
      guvenli: { w: 2 * gy_[0], h: 2 * gy_[1] },
      ogeler: yer,
    }),
  };
}

function yuvarlakKontur(W, H, r) {
  const n = 8, pts = [];
  for (const [cx, cy, a0] of [[W / 2 - r, H / 2 - r, 0], [-W / 2 + r, H / 2 - r, 90], [-W / 2 + r, -H / 2 + r, 180], [W / 2 - r, -H / 2 + r, 270]]) {
    for (let i = 0; i <= n; i++) {
      const a = ((a0 + (90 * i) / n) * Math.PI) / 180;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  }
  return pts;
}

function bilgiYaz() {
  const { P, v, olcum: o, renkSayisi, harfBoyu } = SON;
  el("ns-olcu").textContent = `${P.W} × ${P.H} mm`;
  el("ns-serit-satir").hidden = !P.gunes;
  el("ns-renk-gunes-satir").hidden = !P.gunes;
  el("ns-renk-palmiye-satir").hidden = P.palmiye === "yok";
  el("ns-renk-logo-satir").hidden = !SON.gLogo;
  el("ns-logo-ayar").hidden = !LOGO.resim;
  // Logosuz siparişin özetinde logo ayarları görünmesin (köprü: devreDisiAtla)
  for (const id of ["ns-logo-ters", "ns-logo-esik"]) el(id).disabled = !LOGO.resim;
  el("ns-renk-logo").disabled = !SON.gLogo;
  const uyarilar = [];
  if (!P.isim && !P.alt) uyarilar.push("Yazı boş: tabela yalnız sahneyle basılır");
  else if (harfBoyu && harfBoyu < 5) uyarilar.push("Yazı çok küçük kaldı: kısaltın ya da tabelayı büyütün");
  const u = el("ns-uyari");
  u.hidden = !uyarilar.length;
  u.textContent = uyarilar.join(" · ");
  for (const [id, g] of [["ns-stl-gunes", SON.gGunes], ["ns-stl-palmiye", SON.gPalmiye], ["ns-stl-yazi", SON.gYazi], ["ns-stl-logo", SON.gLogo], ["ns-stl-ayak", SON.gAyak]]) el(id).hidden = !g;
  tabloYaz(el("ns-tablo"), [
    ["Dış ölçü", `${P.W} × ${P.H} × ${(P.T + P.kab).toFixed(1)} mm`],
    ["Renk", `${renkSayisi} filament`],
    ["Zemin", `${(v.zemin / 1000).toFixed(1)} cm³`],
    ["Güneş + palmiye", `${((v.gunes + v.palmiye) / 1000).toFixed(1)} cm³`],
    ["Yazı", `${(v.yazi / 1000).toFixed(1)} cm³ · harf ${SON.harfBoyu.toFixed(0)} mm`],
    ["Logo", SON.gLogo ? `${(v.logo / 1000).toFixed(1)} cm³ · ${LOGO.ad}` : "yok"],
    ["Ayak", SON.gAyak ? `${(v.ayak / 1000).toFixed(1)} cm³, ${AYAK.egim}° yatık` : "yok"],
    ["Filament (PLA)", `${o.kutleG.toFixed(0)} g`],
    ["Baskı süresi ≈", sureYaz(o.sureSaat)],
  ]);
}

function onEk() {
  const P = SON.P;
  return `NEON_SAHIL_${dosyaAdi(P.isim || "tabela")}_${P.W}x${P.H}`;
}
for (const [id, anahtar, ad] of [["ns-stl-zemin", "gZemin", "zemin"], ["ns-stl-gunes", "gGunes", "gunes"], ["ns-stl-palmiye", "gPalmiye", "palmiye"], ["ns-stl-yazi", "gYazi", "yazi"], ["ns-stl-logo", "gLogo", "logo"], ["ns-stl-ayak", "gAyak", "ayak"]]) {
  el(id).addEventListener("click", () => {
    if (!SON || !SON[anahtar]) return;
    indir(stl([SON[anahtar]], ad), `${onEk()}_${ad}.stl`, "model/stl");
  });
}
el("ns-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, olcum: o } = SON;
  indir(csv([
    ["Alan", "Deger"], ["Yazi", P.isim], ["Alt_satir", P.alt], ["Yazi_tipi", P.tip], ["Genislik_mm", P.W], ["Yukseklik_mm", P.H],
    ["Gunes", P.gunes ? `${P.serit} serit` : "yok"], ["Palmiye", P.palmiye], ["Cerceve", P.cerceve ? "evet" : "hayir"], ["Durus", P.durus],
    ["Zemin_mm", P.T], ["Kabartma_mm", P.kab], ["Renk_zemin", P.renkZemin], ["Renk_gunes", P.renkGunes],
    ["Renk_palmiye", P.renkPalmiye], ["Renk_yazi", P.renkYazi], ["Logo", SON.gLogo ? LOGO.ad : "yok"], ["Renk_logo", SON.gLogo ? P.renkLogo : "-"], ["Kutle_g_PLA", o.kutleG.toFixed(0)], ["Sure_sa", o.sureSaat.toFixed(2)],
  ]), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

const SIFIR = { "ns-isim-x": 0, "ns-isim-y": 0, "ns-isim-s": 100, "ns-alt-x": 0, "ns-alt-y": 0, "ns-alt-s": 100, "ns-gunes-x": 0, "ns-gunes-y": 0, "ns-gunes-s": 100, "ns-logo-x": 0, "ns-logo-y": 0, "ns-logo-s": 100 };
const HAZIR = {
  gunbatimi: { "ns-isim": "Kaan", "ns-alt": "OYUN ODASI", "ns-gen": 160, "ns-yuk": 80, "ns-tip": "elyazisi", "ns-gunes": true, "ns-serit": 5, "ns-palmiye": "iki", "ns-cerceve": true, "ns-renk-zemin": "siyah", "ns-renk-gunes": "sari", "ns-renk-palmiye": "mavi", "ns-renk-yazi": "kirmizi", ...SIFIR },
  gece: { "ns-isim": "Deniz", "ns-alt": "GECE KULÜBÜ", "ns-gen": 180, "ns-yuk": 90, "ns-tip": "retro", "ns-gunes": true, "ns-serit": 6, "ns-palmiye": "sag", "ns-cerceve": true, "ns-renk-zemin": "siyah", "ns-renk-gunes": "mor", "ns-renk-palmiye": "mavi", "ns-renk-yazi": "beyaz", ...SIFIR },
  sahil: { "ns-isim": "Ece", "ns-alt": "YAZ ODASI", "ns-gen": 160, "ns-yuk": 80, "ns-tip": "elyazisi", "ns-gunes": true, "ns-serit": 4, "ns-palmiye": "sol", "ns-cerceve": false, "ns-renk-zemin": "beyaz", "ns-renk-gunes": "sari", "ns-renk-palmiye": "mavi", "ns-renk-yazi": "kirmizi", ...SIFIR },
  sade: { "ns-isim": "Mert", "ns-alt": "", "ns-gen": 180, "ns-yuk": 70, "ns-tip": "blok", "ns-gunes": false, "ns-palmiye": "iki", "ns-cerceve": true, "ns-renk-zemin": "siyah", "ns-renk-palmiye": "mavi", "ns-renk-yazi": "sari", ...SIFIR },
  pastel: { "ns-isim": "Defne", "ns-alt": "PRENSES ODASI", "ns-gen": 160, "ns-yuk": 90, "ns-tip": "elyazisi", "ns-gunes": true, "ns-serit": 3, "ns-palmiye": "yok", "ns-cerceve": true, "ns-renk-zemin": "mor", "ns-renk-gunes": "sari", "ns-renk-palmiye": "beyaz", "ns-renk-yazi": "beyaz", ...SIFIR, "ns-gunes-y": 8 },
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    alanlariYaz(HAZIR[b.dataset.hazir] || {});
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
  });
});

// Logo dosyası: seçilince ya da sayfaya bırakılınca okunur (köprü siparişe ekler)
function logoNot(metin) {
  el("ns-logo-not").textContent = metin || (LOGO.tuval ? `${LOGO.ad}: hazır. Aşağıdaki düzende sürükleyin.` : LOGO.resim ? "Bu görselde şekil seçilemedi: ayrıntıyı değiştirin." : "PNG, JPG ya da SVG. Koyu yerler kabarır.");
}
el("ns-logo").addEventListener("change", () => {
  const f = el("ns-logo").files && el("ns-logo").files[0];
  if (!f) return;
  const url = URL.createObjectURL(f);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    LOGO.resim = img;
    LOGO.ad = f.name || "logo";
    logoEsikle();
    logoNot();
    S_.yenile?.();
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    LOGO.resim = null;
    LOGO.tuval = null;
    logoNot("Görsel okunamadı: PNG, JPG ya da SVG yükleyin.");
    S_.yenile?.();
  };
  img.src = url;
});
el("ns-logo-kaldir").addEventListener("click", () => {
  LOGO.resim = null;
  LOGO.tuval = null;
  LOGO.ad = "";
  el("ns-logo").value = "";
  window.ADJY?.dosyalariBirak?.("ns-logo");
  logoNot();
  S_.yenile?.();
});
document.addEventListener("dragover", (e) => { if (e.dataTransfer?.types?.includes("Files")) e.preventDefault(); });
document.addEventListener("drop", (e) => {
  const f = [...(e.dataTransfer?.files || [])].find((x) => /^image\//.test(x.type));
  if (!f) return;
  e.preventDefault();
  const dt = new DataTransfer();
  dt.items.add(f);
  el("ns-logo").files = dt.files;
  el("ns-logo").dispatchEvent(new Event("change", { bubbles: true }));
});

function sayac() {
  // Köprü müşteri etiketini yeniden yazınca sayaç düşebilir
  const e = el("ns-isim-sayac");
  if (e) e.textContent = `${el("ns-isim").value.length}/14`;
}
formBagla((t) => {
  if (t && t.id === "ns-isim") sayac();
  if (t && t.id === "ns-logo") return; // dosya okununca yenilenir
  if (t && ["ns-logo-esik", "ns-logo-ters"].includes(t.id)) { logoEsikle(); logoNot(); }
  if (t && ["ns-gen", "ns-yuk", "ns-durus"].includes(t.id)) S_.elleOynandi = false;
  S_.yenile?.();
});
sayac();
S_.dongu(kur);
yaziTipleriniBekle(YAZI_TIPI, () => S_.yenile?.());
