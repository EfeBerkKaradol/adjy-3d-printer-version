/* ==========================================================================
   SÜREKLİ MASA TAKVİMİ — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te (manifold-3d, DOM'suz), Web Worker'da
   (src/isci.js) kurulur. Burada:
     - halka etiketleri ve ortadaki yazı tarayıcının yazı tipiyle tuvale
       çizilip kontura çevrilir (Türkçe harfler: ğ ş ı İ ö ü ç), işçiye gider;
     - takvim standa takılı hâliyle "model" grubunda: her eleman (çerçeve,
       halkalar, bant, madalyon) ayrı ağ, yazıları ikinci renkte; halkalar
       seçilen tarihi gösterecek kadar döndürülür (yalnız ekranda);
     - STL'ler baskı yönünde (halkalar basıldıkları konumda), CSV.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, stl, indir, csv, dosyaAdi,
  formBagla, alanlariYaz, tabloYaz, sureYaz, maske, konturlar, yaziTipleriniBekle,
} from "../../_adjy/arac-ortak.js";
import { toCreasedNormals } from "../../_adjy/kirisik.js";
import { SINIR, MEK, etiketMetinleri } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  krem: ["#e9e0c9", "Krem"], beyaz: ["#f3f1ea", "Beyaz"], gri: ["#9ea3a8", "Taş grisi"], antrasit: ["#3a3d42", "Antrasit"],
  siyah: ["#222326", "Siyah"], lacivert: ["#1d2a52", "Lacivert"], yesil: ["#1f4d36", "Orman yeşili"], adacayi: ["#9fbfa8", "Adaçayı yeşili"],
  bordo: ["#6e1f2a", "Bordo"], toprak: ["#b4643f", "Pişmiş toprak"], altin: ["#c9a24a", "Altın sarısı"], bakir: ["#a8602f", "Bakır"],
  kirmizi: ["#b3262c", "Kırmızı"],
  mavi: ["#2a6fd6", "Mavi"], mor: ["#6d4aa8", "Mor"],
};
const hex = (ad) => (RENK[ad] || RENK.krem)[0];
const YAZI_TIPI = {
  modern: { aile: '"Geist"', agirlik: 800, ad: "Modern" },
  klasik: { aile: '"Roboto Slab"', agirlik: 800, ad: "Klasik" },
  yuvarlak: { aile: '"Baloo 2"', agirlik: 800, ad: "Yuvarlak" },
};
const YOGUNLUK = { pla: 1.24, petg: 1.27 };
const BUGUN = new Date();
const yerelTarih = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const sec = (id, liste, yedek) => (liste.includes(el(id).value) ? el(id).value : yedek);
  return {
    bicim: sec("tk-bicim", ["daire", "dik"], "daire"),
    D: clamp(sayi("tk-cap", 160), SINIR.D[0], SINIR.D[1]),
    aci: clamp(sayi("tk-aci", 68), SINIR.aci[0], SINIR.aci[1]),
    hafta: el("tk-hafta").checked && sayi("tk-cap", 160) >= SINIR.haftaMinD,
    adStil: sec("tk-adstil", ["kisa", "tam"], "kisa"),
    dil: sec("tk-dil", ["tr", "en"], "tr"),
    madalyon: sec("tk-madalyon", ["yazi", "yil", "logo"], "yazi"),
    satir1: el("tk-satir1").value.trim().slice(0, 22),
    satir2: el("tk-satir2").value.trim().slice(0, 22),
    yil: el("tk-yil").value.trim().slice(0, 6),
    alt: el("tk-alt").value.trim().slice(0, 24),
    // 2B yerleşim: ortadaki yazının kaydırması (mm) ve boyu (sığan boya göre %)
    yer: { x: sayi("tk-ort-x", 0), y: sayi("tk-ort-y", 0), s: clamp(sayi("tk-ort-s", 100), 30, 300) / 100 },
    tip: YAZI_TIPI[el("tk-yazi-tipi").value] ? el("tk-yazi-tipi").value : "modern",
    yaziStil: sec("tk-yazistil", ["kabarik", "gomme"], "kabarik"),
    tirtik: el("tk-tirtik").checked,
    tik: el("tk-tik").checked,
    renkGovde: RENK[el("tk-renk-govde").value] ? el("tk-renk-govde").value : "krem",
    renkYazi: RENK[el("tk-renk-yazi").value] ? el("tk-renk-yazi").value : "lacivert",
    malzeme: YOGUNLUK[el("tk-malzeme").value] ? el("tk-malzeme").value : "pla",
    kab: clamp(sayi("tk-kab", 0.6), SINIR.kab[0], SINIR.kab[1]),
    pxMm: clamp(sayi("tk-cozunurluk", 4), 2, 8),
  };
}

// ---------------------------------------------------------------- YAZI → KONTUR
const onbellek = new Map();
const olcer = document.createElement("canvas").getContext("2d");

/**
 * Metni tarayıcı yazı tipiyle tuvale çizer, dış hatlarını çokgen olarak döner.
 * kutu: yazı tipinin üst-alt payı (aksanlı/kuyruklu harfler aynı boyda);
 * büyük harfli etiketlerde ölçü "İĞÜÖŞÇ" ve rakamlardan alınır.
 */
function yaziKontur(metin, tipAd, pxMm) {
  if (!metin) return null;
  const buyuk = metin === metin.toLocaleUpperCase("tr-TR");
  const anahtar = `${tipAd}|${pxMm}|${metin}`;
  if (onbellek.has(anahtar)) return onbellek.get(anahtar);
  const tip = YAZI_TIPI[tipAd];
  const F = 24; // anma boyu (birim); geometri ölçekler
  olcer.font = `${tip.agirlik} ${F}px ${tip.aile}`;
  const gen = olcer.measureText(metin).width + F * 0.6;
  const ref = olcer.measureText(buyuk ? "İĞÜÖŞÇ0123456789" : "İĞÜÖŞÇÂgyşçğ");
  const ust = ref.actualBoundingBoxAscent || F * 0.95;
  const alt = ref.actualBoundingBoxDescent || F * 0.25;
  const taban = (alt - ust) / 2; // yazı kutusu y = 0'a ortalı
  const m = maske(gen, ust + alt + F * 0.3, pxMm, (c) => {
    c.scale(1, -1); // tuval mm'de ters: yazı düz okunsun
    c.font = `${tip.agirlik} ${F}px ${tip.aile}`;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillText(metin, 0, -taban);
  });
  const dong = konturlar(m, 0.03);
  let sonuc = null;
  if (dong.length) {
    let x0 = Infinity, x1 = -Infinity;
    for (const d of dong) for (const p of d) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); }
    sonuc = { donguler: dong.map((d) => d.map((p) => [p.x, p.y])), kutu: { x0, x1, y0: taban - alt, y1: taban + ust } };
  }
  if (onbellek.size > 400) onbellek.clear();
  onbellek.set(anahtar, sonuc);
  return sonuc;
}

function yazilariHazirla(P) {
  const m = etiketMetinleri(P);
  const k = (s) => yaziKontur(s, P.tip, P.pxMm);
  let madalyon;
  if (P.madalyon === "yil") madalyon = [k(P.yil)];
  else if (P.madalyon === "logo" && LOGO.et) madalyon = [LOGO.et, k(P.satir2)].filter(Boolean);
  else madalyon = [k(P.satir1), k(P.satir2)].filter(Boolean);
  return {
    gun: m.gun.map(k),
    ay: m.ay.map(k),
    hafta: P.hafta ? m.hafta.map(k) : [],
    madalyon,
    alt: P.alt ? k(P.alt) : null,
  };
}

// ---------------------------------------------------------------- LOGO → KONTUR
/**
 * Yüklenen görsel tuvale çizilir, eşiklenir (şeffaf PNG'de saydam olmayan
 * yerler, ötekilerde ortalamadan koyu yerler; "ters" ile açık yerler),
 * dış hatları çıkarılır. Geometri logoyu kutusuna göre ölçekler.
 * Dosya köprüyle siparişe eklenir; atölyede aynı girişe geri yüklenir.
 */
const LOGO = { et: null, no: 0, ad: "" };
function logoIsle(dosya, ters) {
  if (!dosya) {
    LOGO.et = null;
    LOGO.ad = "";
    LOGO.no++;
    return Promise.resolve();
  }
  return new Promise((coz) => {
    const img = new Image();
    const url = URL.createObjectURL(dosya);
    img.onload = () => {
      const enBoy = 640;
      const w0 = img.naturalWidth || enBoy, h0 = img.naturalHeight || enBoy;
      const s = Math.min(1, enBoy / Math.max(w0, h0));
      const w = Math.max(8, Math.round(w0 * s)), h = Math.max(8, Math.round(h0 * s));
      const pay = 4;
      const kaynak = document.createElement("canvas");
      kaynak.width = w;
      kaynak.height = h;
      const kc = kaynak.getContext("2d", { willReadFrequently: true });
      kc.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      const d = kc.getImageData(0, 0, w, h).data;
      let saydam = 0, top = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 128) saydam++;
        else { top += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; n++; }
      }
      const seffaf = saydam > w * h * 0.08;
      const esik = n ? Math.min(200, Math.max(60, top / n)) : 128;
      const tuval = document.createElement("canvas");
      tuval.width = w + 2 * pay;
      tuval.height = h + 2 * pay;
      const ctx = tuval.getContext("2d", { willReadFrequently: true });
      const cikti = ctx.createImageData(tuval.width, tuval.height);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const L = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const dolu = d[i + 3] >= 128;
          const murekkep = ters ? dolu && L >= esik : seffaf ? dolu : dolu && L < esik;
          const j = ((y + pay) * tuval.width + (x + pay)) * 4;
          cikti.data[j] = cikti.data[j + 1] = cikti.data[j + 2] = 255;
          cikti.data[j + 3] = murekkep ? 255 : 0;
        }
      }
      ctx.putImageData(cikti, 0, 0);
      const dong = konturlar({ tuval, ctx, w: tuval.width, h: tuval.height, pxMm: 10 }, 0.04);
      let et = null;
      if (dong.length) {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const q of dong) for (const p of q) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
        et = { donguler: dong.map((q) => q.map((p) => [p.x, p.y])), kutu: { x0, x1, y0, y1 } };
      }
      LOGO.et = et;
      LOGO.ad = dosya.name || "logo";
      LOGO.no++;
      el("tk-logo-not").textContent = et
        ? `${LOGO.ad}: logo ${ters ? "açık renkli yerlerinden" : seffaf ? "saydam arka plandan" : "koyu yerlerinden"} çıkarıldı.`
        : "Bu görselde logo seçilemedi: koyu bir logo ya da şeffaf arka planlı PNG deneyin.";
      coz();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      LOGO.et = null;
      LOGO.no++;
      el("tk-logo-not").textContent = "Görsel okunamadı: PNG, JPG ya da SVG yükleyin.";
      coz();
    };
    img.src = url;
  });
}
function logoYenile() {
  const f = el("tk-logo").files && el("tk-logo").files[0];
  logoIsle(f || null, el("tk-logo-ters").checked).then(() => {
    sonAnahtar = "";
    if (window.__ADJY_TK) window.__ADJY_TK.hazir = false;
    S_.yenile?.();
  });
}
el("tk-logo").addEventListener("change", logoYenile);

// ---------------------------------------------------------------- KONTRAST
function parlaklik(h) {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function kontrast(a, b) {
  const [x, y] = [parlaklik(a), parlaklik(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("tk-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.32, -0.95, 0.38);
const matGovde = malzeme(0xe9e0c9, { roughness: 0.6 });
const matYazi = malzeme(0x1d2a52, { roughness: 0.48 });

/** Ekran ağı: keskin kenarlar keskin, yuvarlaklar yumuşak gölgelensin */
function gorunum(g) {
  const c = toCreasedNormals(g, Math.PI / 5);
  return c;
}
function geometri(p) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(p.pos, 3));
  g.setIndex(new THREE.BufferAttribute(p.idx, 1));
  return g;
}
function mesh(geo, mat, ad) {
  const m = new THREE.Mesh(gorunum(geo), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  m.name = ad;
  return m;
}

// ---------------------------------------------------------------- MODEL İŞÇİSİ
let SON = null; // { P, m, geo: {govde: [], yazi: [], stand}, halkalar: {ad: grup} }
let isci = null;
let calisiyor = false, bekleyen = null, gidenAyar = null, kurNo = 0, kuruluyorZaman = null, sonAnahtar = "";
let yedek = null; // Worker yoksa aynı iş bu iş parçacığında

try {
  isci = new Worker(new URL("./isci.js", import.meta.url), { type: "module" });
  isci.onmessage = (e) => sonucGeldi(e.data);
  isci.onerror = (e) => {
    e.preventDefault?.();
    isci = null;
    calisiyor = false;
    sonAnahtar = "";
    S_.yenile?.();
  };
} catch (e) {
  isci = null;
}

async function yedekKur(a, no) {
  try {
    if (!yedek) {
      const [geo, gm] = await Promise.all([import("../../_adjy/geo.js"), import("./geometri.js")]);
      await geo.geoHazir();
      yedek = gm;
    }
    const { sonuc } = yedek.paketle(yedek.modelKur(a.ayarlar), a.yogunluk);
    sonucGeldi({ tur: "sonuc", no, ...sonuc });
  } catch (err) {
    sonucGeldi({ tur: "hata", no, mesaj: String((err && err.message) || err) });
  }
}

function gonder(a) {
  if (calisiyor) {
    bekleyen = a;
    return;
  }
  calisiyor = true;
  gidenAyar = a;
  const no = ++kurNo;
  if (window.__ADJY_TK) window.__ADJY_TK.hazir = false;
  clearTimeout(kuruluyorZaman);
  kuruluyorZaman = setTimeout(() => { el("tk-kuruluyor").hidden = false; }, 250);
  if (isci) isci.postMessage({ tur: "kur", no, ayarlar: a.ayarlar, yogunluk: a.yogunluk });
  else setTimeout(() => yedekKur(a, no), 0);
}

function sonucGeldi(m) {
  calisiyor = false;
  if (m.no === kurNo) {
    if (m.tur === "hata") {
      const u = el("tk-uyari");
      u.hidden = false;
      u.textContent = "Takvim kurulamadı: " + m.mesaj;
    } else uygula(m, gidenAyar.P);
  }
  if (bekleyen) {
    const b = bekleyen;
    bekleyen = null;
    gonder(b);
  } else {
    clearTimeout(kuruluyorZaman);
    el("tk-kuruluyor").hidden = true;
    if (SON && window.__ADJY_TK) window.__ADJY_TK.hazir = true;
  }
}

/** Ayar değişti: model kurulsun (kare döngüsünden bağımsız; dongu ~24 ms toplar) */
function kur() {
  const P = oku();
  arayuzYaz(P);
  renkleriYaz(P);
  const yazilar = yazilariHazirla(P);
  const ayarlar = {
    bicim: P.bicim, D: P.D, aci: P.aci, hafta: P.hafta, adStil: P.adStil, dil: P.dil, yaziStil: P.yaziStil,
    kab: P.kab, tirtik: P.tirtik, tik: P.tik, madalyon: P.madalyon, yazilar, yer: P.yer,
  };
  const anahtar = JSON.stringify({ ...ayarlar, yazilar: [P.tip, P.pxMm, P.satir1, P.satir2, P.yil, P.alt, P.madalyon, LOGO.no], m: P.malzeme });
  if (anahtar === sonAnahtar) {
    if (SON) SON.P = P;
    tarihUygula();
    if (window.__ADJY_TK) window.__ADJY_TK.hazir = !!SON && !calisiyor;
    return;
  }
  sonAnahtar = anahtar;
  gonder({ ayarlar, yogunluk: YOGUNLUK[P.malzeme], P });
}

function uygula(m, P) {
  // Önceki ham geometriler bırakılır (ekran ağlarını modeliYaz bırakır)
  if (SON) {
    for (const g of [...SON.geo.govde, ...SON.geo.yazi, SON.geo.stand]) g.dispose();
  }
  const takvim = new THREE.Group();
  takvim.name = "takvim";
  takvim.matrixAutoUpdate = false;
  takvim.matrix.fromArray(m.montaj.takvim);
  const geo = { govde: [], yazi: [], stand: null };
  const halkalar = {};
  for (const e of m.elemanlar) {
    const grup = new THREE.Group();
    grup.name = e.ad;
    const gg = geometri(e.govde);
    geo.govde.push(gg);
    grup.add(mesh(gg, matGovde, `govde-${e.ad}`));
    if (e.yazi) {
      const gy = geometri(e.yazi);
      geo.yazi.push(gy);
      grup.add(mesh(gy, matYazi, `yazi-${e.ad}`));
    }
    if (e.tur === "halka") halkalar[e.ad] = { grup, N: e.N };
    takvim.add(grup);
  }
  geo.stand = geometri(m.stand);
  const stand = mesh(geo.stand, matGovde, "stand");
  stand.matrixAutoUpdate = false;
  stand.matrix.fromArray(m.montaj.stand);
  SON = { P, m, geo, halkalar };
  tarihUygula(false);
  S_.modeliYaz([takvim, stand]);
  S_.izgara.visible = !VITRIN;
  bilgiYaz();
  if (!S_.elleOynandi) S_.ortala();
  yerEsitle(m.bilgi.madalyonYer);
  window.__ADJY_TK = {
    yerlesim: () => yerlesimVer(SON),
    hazir: !bekleyen,
    olcum: { kutleG: m.olcum.kutleG, sureSaat: m.olcum.sureSaat },
    olcu: `${m.olcu.x.toFixed(0)} × ${m.olcu.y.toFixed(0)} × ${m.olcu.z.toFixed(0)} mm`,
  };
}

// ---------------------------------------------------------------- 2B YERLEŞİM
/** Düzenleyicinin alanları etkin (sığdırılmış) değerle eşitlenir; olay tetiklenmez */
function yerEsitle(y) {
  if (!y || !y.kutu) return;
  for (const [id, v] of [["tk-ort-x", +y.x.toFixed(1)], ["tk-ort-y", +y.y.toFixed(1)], ["tk-ort-s", Math.round(y.s * 1000) / 10]]) {
    if (Math.abs(sayi(id, 0) - v) > 0.051) el(id).value = String(v);
  }
}
/** 2B düzenleyici için madalyonun yüzü (mm, takvim ortası orijin, +Y yukarı) */
function yerlesimVer(son) {
  const y = son && son.m.bilgi.madalyonYer;
  if (!y) return null;
  const kontur = [];
  for (let i = 0; i < 64; i++) kontur.push([y.r * Math.cos((i / 64) * 2 * Math.PI), y.r * Math.sin((i / 64) * 2 * Math.PI)]);
  return { w: 2 * y.r, h: 2 * y.r, kontur, ogeler: y.kutu ? { orta: { kutu: y.kutu } } : {} };
}

// ---------------------------------------------------------------- TARİH (yalnız ekranda)
function tarihOku() {
  const v = el("tk-tarih").value;
  const [y, a, g] = (v || "").split("-").map(Number);
  const d = y && a && g ? new Date(y, a - 1, g) : BUGUN;
  return Number.isNaN(d.getTime()) ? BUGUN : d;
}
function tarihUygula(ciz = true) {
  const d = tarihOku();
  const P = SON ? SON.P : oku();
  const ad = etiketMetinleri(P);
  const sec = { gun: d.getDate() - 1, ay: d.getMonth(), hafta: (d.getDay() + 6) % 7 };
  const parca = [ad.gun[sec.gun], ad.ay[sec.ay]];
  if (P.hafta) parca.push(ad.hafta[sec.hafta]);
  el("tk-tarih-yazi").textContent = parca.join(" · ");
  if (!SON) return;
  for (const [k, h] of Object.entries(SON.halkalar)) {
    h.grup.rotation.z = ((sec[k] || 0) * 2 * Math.PI) / h.N;
    h.grup.updateMatrix();
  }
  if (ciz) {
    S_.model.updateMatrixWorld(true);
    S_.kirli = true;
  }
}

// ---------------------------------------------------------------- ARAYÜZ
function arayuzYaz(P) {
  el("tk-aci-satir").hidden = P.bicim === "dik";
  el("tk-bicim-not").textContent = P.bicim === "dik"
    ? "Kaidesinin üstünde dik durur; arkaya takılan stand devrilmesini önler."
    : "İki küçük ayağına basar, arkaya takılan standa yaslanır.";
  const haftaOlur = P.D >= SINIR.haftaMinD;
  el("tk-hafta").disabled = !haftaOlur;
  el("tk-hafta-not").textContent = haftaOlur
    ? "Gün, ay ve haftanın günü ayrı halkalarda döner."
    : `Haftanın günü halkası ${SINIR.haftaMinD} mm ve üstündeki takvimlerde.`;
  const yil = P.madalyon === "yil", logo = P.madalyon === "logo";
  el("tk-satir1-satir").hidden = yil || logo;
  el("tk-satir2-satir").hidden = yil;
  el("tk-yil-satir").hidden = !yil;
  el("tk-logo-satir").hidden = !logo;
  el("tk-satir2-etiket").textContent = logo ? "Logonun altındaki yazı" : "İkinci satır";
  el("tk-satir2-not").textContent = logo
    ? "Firma adı ya da kısa bir söz, logonun altına küçük yazılır. Boş bırakabilirsiniz."
    : "Firma adı, isim ya da kısa bir söz. İkinci satır daha küçük yazılır; boş bırakabilirsiniz.";
  el("tk-alt-not").textContent = P.bicim === "dik"
    ? "Kaidenin üstüne düz yazılır. Boş bırakabilirsiniz."
    : "Çerçevenin alt kenarında yay boyunca yazılır. Boş bırakabilirsiniz.";
}

function renkleriYaz(P) {
  matGovde.color.set(hex(P.renkGovde));
  matYazi.color.set(hex(P.renkYazi));
  const k = kontrast(hex(P.renkGovde), hex(P.renkYazi));
  el("tk-kontrast").textContent = k >= 4.5 ? "Rakamlar iyi okunur."
    : k >= 2.5 ? "Rakamlar yakından okunur; daha belirgin bir renk seçebilirsiniz."
    : "Renkler birbirine çok yakın: rakamlar zor seçilir.";
  S_.kirli = true;
}

const mmYaz = (v) => `${(+v).toFixed(1).replace(".", ",")} mm`;
function bilgiYaz() {
  const { P, m } = SON;
  const b = m.bilgi;
  el("tk-olcu").textContent = `Ø${P.D} mm · masada ${m.olcu.x.toFixed(0)} × ${m.olcu.y.toFixed(0)} × ${m.olcu.z.toFixed(0)} mm`;
  const u = el("tk-uyari");
  u.hidden = !b.uyarilar.length;
  u.textContent = b.uyarilar.join(" · ");
  const ym = b.yaziMm || {};
  const parca = [`rakamlar ${mmYaz(ym.gun || 0)}`];
  if (ym.madalyon) parca.push(`ortadaki yazı ${mmYaz(ym.madalyon)}`);
  el("tk-yazi-not").textContent = `Yazı boyu: ${parca.join(", ")}.`;

  const L = m.L;
  const halka = L.elemanlar.map((e) => `${e.ad} ${e.ic.toFixed(1)}–${e.dis.toFixed(1)}`).join(" · ");
  const kapali = m.elemanlar.every((e) => e.govde.kapali && (!e.yazi || e.yazi.kapali)) && m.stand.kapali;
  const o = m.olcum;
  tabloYaz(el("tk-tablo"), [
    ["Masada (montajlı)", `${m.olcu.x.toFixed(1)} × ${m.olcu.y.toFixed(1)} × ${m.olcu.z.toFixed(1)} mm`],
    ["Takvim baskısı", `${b.takvimBaski.map((v) => v.toFixed(1)).join(" × ")} mm · tek parça, ${m.elemanlar.length} gövde`],
    ["Stand baskısı", `${b.standBaski.map((v) => v.toFixed(1)).join(" × ")} mm · yan yatık`],
    ["Halkalar (r, mm)", halka],
    ["Boşluk / tutucu", `${MEK.bos} mm yatay · V dil ${MEK.dil} mm, yanak ${MEK.yanak}°`],
    ["Tık", P.tik ? `${b.tikSayisi} tırnak, çentik payı ${MEK.tirnakPay} mm` : "yok"],
    ["Yazı boyu", `gün ${mmYaz(ym.gun || 0)} · ay ${mmYaz(ym.ay || 0)}${P.hafta ? ` · hafta ${mmYaz(ym.hafta || 0)}` : ""} · orta ${mmYaz(ym.madalyon || 0)}`],
    ["Renk değişimi", `z = ${b.renkDegisimZ.toFixed(1)} mm (${Math.round(b.renkDegisimZ / 0.2) + 1}. katman)${P.yaziStil === "gomme" ? ", gömme" : ""}`],
    ["Ağlar", kapali ? "kapalı" : "AÇIK AĞ VAR"],
    [`Filament (${P.malzeme.toUpperCase()})`, `${o.kutleG.toFixed(0)} g (takvim ${o.kutleTakvim.toFixed(0)}, stand ${o.kutleStand.toFixed(0)})`],
    ["Baskı süresi ≈", `${sureYaz(o.sureSaat)} (takvim ${sureYaz(o.sureTakvim)}, stand ${sureYaz(o.sureStand)})`],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
function onEk() {
  const P = SON.P;
  const ad = P.madalyon === "yil" ? P.yil : P.satir1 || P.satir2;
  return `SUREKLI_TAKVIM_${dosyaAdi(ad || "takvim")}_${P.D}mm_${P.bicim}`;
}
function stlIndir(geos, ek) {
  if (!SON || !geos.length) return;
  indir(stl(geos, `${onEk()} ${ek}`), `${onEk()}_${ek}.stl`, "model/stl");
}
el("tk-stl-govde").addEventListener("click", () => SON && stlIndir(SON.geo.govde, "takvim"));
el("tk-stl-yazi").addEventListener("click", () => SON && stlIndir(SON.geo.yazi, "yazi"));
el("tk-stl-stand").addEventListener("click", () => SON && stlIndir([SON.geo.stand], "stand"));
el("tk-stl-tum").addEventListener("click", () => SON && stlIndir([...SON.geo.govde, ...SON.geo.yazi], "takvim_tum"));
el("tk-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, m } = SON;
  const b = m.bilgi, o = m.olcum, ym = b.yaziMm || {};
  indir(csv([
    ["Alan", "Deger"],
    ["Bicim", P.bicim === "dik" ? "dik disk, kaideli" : "egik, ayakli"], ["Cap_mm", P.D], ["Egim_derece", m.P.aci],
    ["Haftanin_gunu", P.hafta ? "var" : "yok"], ["Ad_uzunlugu", P.adStil], ["Dil", P.dil],
    ["Orta_yazi", P.madalyon === "yil" ? `yil: ${P.yil}` : P.madalyon === "logo" ? `logo: ${LOGO.ad || "-"}${P.satir2 ? " / " + P.satir2 : ""}` : [P.satir1, P.satir2].filter(Boolean).join(" / ")],
    ["Alt_kenar_yazisi", P.alt], ["Yazi_tipi", YAZI_TIPI[P.tip].ad], ["Yazi_bicimi", P.yaziStil === "gomme" ? "yuzle bir" : "kabarik"],
    ["Yazi_yuksekligi_mm", P.kab], ["Tirtik", P.tirtik ? "var" : "yok"], ["Tik", P.tik ? "var" : "yok"],
    ["Takvim_rengi", RENK[P.renkGovde][1]], ["Yazi_rengi", RENK[P.renkYazi][1]],
    ["Montajli_olcu_mm", `${m.olcu.x.toFixed(1)} x ${m.olcu.y.toFixed(1)} x ${m.olcu.z.toFixed(1)}`],
    ["Takvim_baski_mm", b.takvimBaski.map((v) => v.toFixed(1)).join(" x ")],
    ["Stand_baski_mm", b.standBaski.map((v) => v.toFixed(1)).join(" x ")],
    ["Halkalar_r_mm", m.L.elemanlar.map((e) => `${e.ad} ${e.ic.toFixed(1)}-${e.dis.toFixed(1)}`).join(" | ")],
    ["Bosluk_mm", MEK.bos], ["Yazi_boyu_gun_ay_hafta_orta_mm", [ym.gun, ym.ay, ym.hafta, ym.madalyon].map((v) => (v || 0).toFixed(1)).join(" / ")],
    ["Renk_degisimi_z_mm", b.renkDegisimZ.toFixed(1)],
    ["Malzeme", P.malzeme.toUpperCase()], ["Kutle_g", o.kutleG.toFixed(0)], ["Sure_sa", o.sureSaat.toFixed(2)],
    ["Uyarilar", b.uyarilar.join(" / ")],
  ]), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

// ---------------------------------------------------------------- HAZIR TAKVİMLER
const HAZIR = {
  masa: { "tk-bicim": "daire", "tk-cap": 160, "tk-aci": 68, "tk-hafta": true, "tk-adstil": "kisa", "tk-dil": "tr", "tk-madalyon": "yazi", "tk-satir1": "Kuzey Tasarım", "tk-satir2": "2027", "tk-alt": "", "tk-yazi-tipi": "modern", "tk-yazistil": "kabarik", "tk-tirtik": true, "tk-tik": true, "tk-renk-govde": "beyaz", "tk-renk-yazi": "mavi" },
  kurumsal: { "tk-bicim": "dik", "tk-cap": 170, "tk-hafta": true, "tk-adstil": "kisa", "tk-dil": "tr", "tk-madalyon": "yazi", "tk-satir1": "Kuzey Lojistik", "tk-satir2": "", "tk-alt": "Mutlu Yıllar", "tk-yazi-tipi": "modern", "tk-yazistil": "kabarik", "tk-tirtik": true, "tk-tik": true, "tk-renk-govde": "siyah", "tk-renk-yazi": "beyaz" },
  yil: { "tk-bicim": "daire", "tk-cap": 140, "tk-aci": 64, "tk-hafta": false, "tk-adstil": "tam", "tk-dil": "tr", "tk-madalyon": "yil", "tk-yil": "2027", "tk-alt": "", "tk-yazi-tipi": "klasik", "tk-yazistil": "gomme", "tk-tirtik": true, "tk-tik": true, "tk-renk-govde": "siyah", "tk-renk-yazi": "altin" },
  mini: { "tk-bicim": "daire", "tk-cap": 100, "tk-aci": 72, "tk-hafta": false, "tk-adstil": "kisa", "tk-dil": "tr", "tk-madalyon": "yazi", "tk-satir1": "Elif", "tk-satir2": "", "tk-alt": "", "tk-yazi-tipi": "yuvarlak", "tk-yazistil": "kabarik", "tk-tirtik": true, "tk-tik": true, "tk-renk-govde": "kirmizi", "tk-renk-yazi": "beyaz" },
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    // Ortadaki yazının yeri de sıfırlanır (hazır takvim kendi düzeniyle gelsin)
    alanlariYaz({ "tk-ort-x": 0, "tk-ort-y": 0, "tk-ort-s": 100, ...(HAZIR[b.dataset.hazir] || {}) });
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
    S_.elleOynandi = false;
  });
});

// ---------------------------------------------------------------- BAŞLAT
if (!el("tk-tarih").value) el("tk-tarih").value = yerelTarih(BUGUN);
const RENK_ALAN = ["tk-renk-govde", "tk-renk-yazi"];
let gecikme = null;
formBagla((t) => {
  if (t && t.id === "tk-tarih") return tarihUygula();
  if (t && t.id === "tk-logo") return; // logoYenile işler
  if (t && t.id === "tk-logo-ters") return logoYenile();
  if (t && RENK_ALAN.includes(t.id)) return renkleriYaz(oku());
  if (t && ["tk-cap", "tk-bicim", "tk-aci"].includes(t.id)) S_.elleOynandi = false;
  // Yeni model gelene dek "hazır" değil (ürün görseli eski modeli çekmesin)
  if (window.__ADJY_TK) window.__ADJY_TK.hazir = false;
  clearTimeout(gecikme);
  gecikme = setTimeout(() => S_.yenile?.(), 120);
});
yaziTipleriniBekle(YAZI_TIPI, () => {
  onbellek.clear();
  sonAnahtar = "";
  S_.yenile?.();
});
S_.dongu(kur);
