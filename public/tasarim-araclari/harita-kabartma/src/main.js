/* ==========================================================================
   ADRES KABARTMA HARİTA — arayüz

   Yer: Nominatim araması (yalnız "Ara"ya basınca) ya da enlem/boylam.
   Veri: Overpass (binalar, yollar, su, parklar); seçilen yer değişince bir
   kez alınır, aynı yerde alan küçülürse yeniden istenmez. Açılışta gömülü
   varsayılan yer (Moda) ağsız gelir; ağ yoksa örnek mahalle gösterilir ve
   sipariş verilemez.
   Model: geometri.js, ayrı iş parçacığında (isci.js) kurulur; sayfa donmaz.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi,
  formBagla, alanlariYaz, tabloYaz, sureYaz, maske, konturlar, yaziSigdir, yaziTipleriniBekle,
} from "../../_adjy/arac-ortak.js";
import { yerlesim, yaziKutulari } from "./geometri.js";
import { osmCoz, overpassSorgusu, kisaAd, OVERPASS, NOMINATIM, SORGU_KAT } from "./osm.js";
import { ornekOverpass, ORNEK_MERKEZ } from "./ornek-veri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  antrasit: "#3a3c40", siyah: "#1b1b1f", beyaz: "#f3f1ea", krem: "#e9dfc8", gri: "#a3a6aa",
  lacivert: "#1f2f5c", mavi: "#3f7fbf", turkuaz: "#21b5b0", acikmavi: "#8cc4ec",
  yesil: "#4f8a4b", acikyesil: "#8cbf5a", kirmizi: "#c8242b", altin: "#c9a24a", pembe: "#ef6fa5", ahsap: "#a7774f",
};
const TIP = {
  klasik: { aile: '"Bitter"', agirlik: 700 },
  modern: { aile: '"Geist"', agirlik: 700 },
  elyazisi: { aile: '"Dancing Script"', agirlik: 700 },
};
const PARCA_DUGME = { taban: "hk-stl-taban", bina: "hk-stl-bina", su: "hk-stl-su", park: "hk-stl-park", isaret: "hk-stl-isaret" };
const DOLGU = 0.63; // dilimleyiciyle ölçüldü: 3 çevre, %20 dolgu → hacmin ~%63'ü
// Renk değişimi: Kobra S1 yükleme 126 sn + temizleme + kule ≈ 3 dk (Slicer Next, 2026-11-30:
// varsayılan harita 55 değişim, 5 sa 39 dk; araç 5 sa 34 dk buluyor).
const RENK_DEGISIM_DK = 3.0;
const RENK_DEGISIM_G = 0.35;

function oku() {
  const r = (id) => RENK[el(id).value] || "#888888";
  return {
    bicim: el("hk-bicim").value === "daire" ? "daire" : "kare",
    kenar: clamp(sayi("hk-kenar", 150), 100, 200),
    yaricap: clamp(sayi("hk-yaricap", 300), 150, 600),
    abartma: clamp(sayi("hk-abartma", 1.5), 0.5, 3),
    isaret: el("hk-isaret").value,
    park: el("hk-park").checked,
    yazi1: el("hk-yazi1").value.trim(),
    yazi2: el("hk-yazi2").value.trim(),
    tip: TIP[el("hk-tip").value] ? el("hk-tip").value : "klasik",
    yer: { x: sayi("hk-yazi-x", 0), y: sayi("hk-yazi-y", 0), s: sayi("hk-yazi-s", 100) / 100 },
    renkler: { taban: r("hk-renk-taban"), bina: r("hk-renk-bina"), su: r("hk-renk-su"), isaret: r("hk-renk-isaret"), park: r("hk-renk-park") },
    renkAd: {
      taban: el("hk-renk-taban").value, bina: el("hk-renk-bina").value, su: el("hk-renk-su").value,
      isaret: el("hk-renk-isaret").value, park: el("hk-renk-park").value,
    },
  };
}

// ---------------------------------------------------------------- DURUM SATIRI
function durum(metin, tur) {
  const p = el("hk-durum");
  p.textContent = metin;
  p.classList.toggle("uyari", tur === "uyari");
  el("hk-yeniden").hidden = tur !== "uyari";
}
function uyari(metin) {
  const u = el("hk-uyari");
  u.hidden = !metin;
  u.textContent = metin || "";
}

// ---------------------------------------------------------------- YAZI KONTURU
// Yazı tarayıcının yazı tipiyle tuvale çizilir, dış hatları çıkarılır:
// Türkçe harfler (ğ, ş, ı, İ) yazı tipi dosyası olmadan doğru çıkar.
let yaziOnbellek = { anahtar: null, kontur: [] };
function yaziKonturu(a) {
  const kutular = yaziKutulari(a);
  const anahtar = JSON.stringify([a.bicim, a.kenar, a.tip, kutular]);
  if (yaziOnbellek.anahtar === anahtar) return yaziOnbellek.kontur;
  let kontur = [];
  if (kutular.length) {
    const Y = yerlesim(a);
    const y0 = -Y.R + Y.bant / 2; // bandın ortası (maske kendi ortasına göre çizer)
    const px = Math.min(12, 1800 / Y.L);
    const m = maske(Y.L, Y.bant + 2, px, (c) => {
      c.translate(0, -y0);
      for (const k of kutular) yaziSigdir(c, k.metin, [k.cx, k.cy, k.w, k.h], TIP[a.tip], 0.5);
    });
    kontur = konturlar(m, 0.03).map((d) => d.map((p) => [p.x, p.y + y0]));
  }
  yaziOnbellek = { anahtar, kontur };
  return kontur;
}

// ---------------------------------------------------------------- YAZI YERİ (2B düzenleyici)
// Yazı bloğu (iki satır birlikte) bandın içinde kaydırılır ve ölçeklenir.
// Varsayılan (0, 0, %100) bugünkü dizilişin aynısı. Sınır: kare bantta
// kenarlardan 6 mm, dairede kesimin daralan kirişi; harita alanına taşmaz.
let YER = null;
function yaziYerlestir(a, kontur) {
  const Y = yerlesim(a);
  const y0 = Y.daire ? -Y.R + Y.bant * 0.24 : -Y.R + 2.6;
  const y1 = Y.altY - 1.8;
  const rr = Y.R - 2.5;
  let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
  for (const d of kontur) for (const [x, y] of d) {
    if (x < bx0) bx0 = x;
    if (x > bx1) bx1 = x;
    if (y < by0) by0 = y;
    if (y > by1) by1 = y;
  }
  // İzin verilen alan varsayılan dizilişi her zaman kapsar (varsayılan aynen kalsın)
  const yAlt = Math.min(y0, by0), yUst = Math.max(y1, by1);
  const ym = (yAlt + yUst) / 2;
  const yuz = { w: Y.L, h: 2 * Math.max(ym + Y.R, Y.altY - ym) };
  if (Y.daire) {
    // Bandın altındaki daire kesimi: sağdaki kiriş ucundan aşağıdan sola
    const tR = Math.asin(clamp(Y.altY / Y.R, -1, 1));
    yuz.kontur = [];
    for (let i = 0; i <= 48; i++) {
      const t = tR + ((-Math.PI - 2 * tR) * i) / 48;
      yuz.kontur.push([Y.R * Math.cos(t), Y.R * Math.sin(t) - ym]);
    }
  } else {
    yuz.kontur = [[-Y.L / 2, -Y.R - ym], [Y.L / 2, -Y.R - ym], [Y.L / 2, Y.altY - ym], [-Y.L / 2, Y.altY - ym]];
    yuz.guvenli = { w: Y.L - 12, h: yUst - yAlt };
  }
  if (!kontur.length || !(bx1 > bx0)) {
    YER = { ...yuz, ogeler: {} };
    return { kontur, etkin: null };
  }
  const w0 = bx1 - bx0, h0 = by1 - by0, cx0 = (bx0 + bx1) / 2, cy0 = (by0 + by1) / 2;
  const yari0 = Math.max(Math.abs(bx0), Math.abs(bx1)) + 0.05;
  const yariGen = (yb) => {
    if (!Y.daire) return Math.max(Y.L / 2 - 6, yari0);
    const v = Math.sqrt(Math.max(0, rr * rr - yb * yb)) - 2;
    return yb >= by0 - 1e-6 ? Math.max(v, yari0) : v;
  };
  const yer = a.yer || { x: 0, y: 0, s: 1 };
  let s = clamp(Number(yer.s) || 1, 0.4, 3);
  s = Math.min(s, (yUst - yAlt) / h0);
  let cy, yari;
  for (let i = 0; i < 80; i++) {
    cy = clamp(cy0 + (Number(yer.y) || 0), yAlt + (h0 * s) / 2, yUst - (h0 * s) / 2);
    yari = yariGen(cy - (h0 * s) / 2);
    if ((w0 * s) / 2 <= yari + 1e-6 || s <= 0.4) break;
    s = Math.max(0.4, s * 0.97);
  }
  const cx = clamp(cx0 + (Number(yer.x) || 0), -yari + (w0 * s) / 2, yari - (w0 * s) / 2);
  const varsayilan = Math.abs(s - 1) < 1e-9 && Math.abs(cx - cx0) < 1e-9 && Math.abs(cy - cy0) < 1e-9;
  const yeni = varsayilan ? kontur : kontur.map((d) => d.map(([x, y]) => [(x - cx0) * s + cx, (y - cy0) * s + cy]));
  YER = { ...yuz, ogeler: { yazi: { kutu: { cx, cy: cy - ym, w: w0 * s, h: h0 * s } } } };
  return { kontur: yeni, etkin: { x: +(cx - cx0).toFixed(1), y: +(cy - cy0).toFixed(1), s: Math.round(s * 100) } };
}
// Alanlar etkin (sınırlanmış) değerle eşitlenir, olay tetiklenmez
function yerEsitle(e) {
  if (!e) return;
  for (const [id, d] of [["hk-yazi-x", e.x], ["hk-yazi-y", e.y], ["hk-yazi-s", e.s]]) {
    if (Math.abs(sayi(id, 0) - d) > 0.051) el(id).value = String(d);
  }
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("hk-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.12, -0.78, 0.85);
let SON = null;

// ---------------------------------------------------------------- MODEL İŞÇİSİ
let VERI = null; // { id, v, lat, lon, rKapsam, kaynak: "osm" | "ornek", ad }
let veriSayac = 0;
let isci = null;
let isciVeri = null;
let calisiyor = false, bekleyen = null, gidenAyar = null, gidenVeri = null, kurNo = 0, kuruluyorZaman = null;
let yedek = null; // Worker yoksa aynı iş bu iş parçacığında

try {
  isci = new Worker(new URL("./isci.js", import.meta.url), { type: "module" });
  isci.onmessage = (e) => sonucGeldi(e.data);
  isci.onerror = (e) => {
    e.preventDefault?.();
    isci = null;
    calisiyor = false;
    S_.yenile?.();
  };
} catch (e) {
  isci = null;
}

async function yedekKur(a, no) {
  if (!yedek) {
    const [geo, gm] = await Promise.all([import("../../_adjy/geo.js"), import("./geometri.js")]);
    await geo.geoHazir();
    yedek = gm;
  }
  try {
    const { sonuc } = yedek.paketle(yedek.modelKur(a, gidenVeri.v));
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
  gidenVeri = VERI;
  const no = ++kurNo;
  clearTimeout(kuruluyorZaman);
  kuruluyorZaman = setTimeout(() => { el("hk-kuruluyor").hidden = false; }, 250);
  if (isci) {
    if (isciVeri !== VERI.id) {
      isci.postMessage({ tur: "veri", id: VERI.id, veri: VERI.v });
      isciVeri = VERI.id;
    }
    isci.postMessage({ tur: "kur", no, ayarlar: a, veriId: VERI.id });
  } else {
    setTimeout(() => yedekKur(a, no), 0);
  }
}

function sonucGeldi(m) {
  calisiyor = false;
  if (m.no === kurNo) {
    if (m.tur === "hata") uyari("Model kurulamadı: " + m.mesaj);
    else uygula(m, gidenAyar, gidenVeri);
  }
  if (bekleyen) {
    const b = bekleyen;
    bekleyen = null;
    gonder(b);
  } else {
    clearTimeout(kuruluyorZaman);
    el("hk-kuruluyor").hidden = true;
  }
}

/** Ayar değişti: model kurulsun (kare döngüsünden bağımsız; dongu ~24 ms toplar) */
function kurIste() {
  if (!VERI) return;
  const a = oku();
  // Yeni veri gelene dek eldekiyle kurulur; o arada sipariş verilemez
  a.eksik = a.yaricap > VERI.rKapsam || !ayniYer(VERI, sayi("hk-enlem", NaN), sayi("hk-boylam", NaN));
  a.yaricap = Math.min(a.yaricap, VERI.rKapsam);
  const yy = yaziYerlestir(a, yaziKonturu(a));
  a.yaziKontur = yy.kontur;
  yerEsitle(yy.etkin);
  gonder(a);
}

// ---------------------------------------------------------------- SONUÇ
/** Aynı katmanda birden çok renk varsa her katmanda renk değişimi olur */
function renkDegisimi(parcalar) {
  const araliklar = parcalar.map((p) => ({ renk: p.renk, z0: p.kutu.min[2], z1: p.kutu.max[2] }));
  const enZ = Math.max(...araliklar.map((r) => r.z1));
  let n = 0;
  for (let z = 0.1; z < enZ; z += 0.2) {
    const renkler = new Set(araliklar.filter((r) => r.z0 < z && r.z1 > z).map((r) => r.renk));
    n += Math.max(0, renkler.size - 1);
  }
  return n;
}

const MAT = {};
function uygula(m, a, V) {
  const aglar = [];
  const parcalar = m.parcalar.map((p) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p.pos, 3));
    g.setIndex(new THREE.BufferAttribute(p.idx, 1));
    g.computeVertexNormals();
    g.computeBoundingBox();
    if (!MAT[p.anahtar]) MAT[p.anahtar] = malzeme(p.renk, { roughness: p.anahtar === "su" ? 0.35 : 0.7, flatShading: true });
    MAT[p.anahtar].color.set(p.renk);
    aglar.push(ag(g, MAT[p.anahtar], p.anahtar));
    return { ...p, geom: g };
  });
  S_.modeliYaz(aglar);
  if (!S_.elleOynandi) S_.ortala();

  const hacim = parcalar.reduce((t, p) => t + p.denetim.hacimCm3, 0);
  const degisim = renkDegisimi(parcalar);
  const net = hacim * 1.24 * DOLGU;
  const kutleG = net + degisim * RENK_DEGISIM_G;
  const sureSaat = net / 28 + 0.25 + (degisim * RENK_DEGISIM_DK) / 60; // gerçek haritada dilimleyici ~28 g/sa
  const boyut = { x: m.olcu.x, y: m.olcu.y, z: m.olcu.z };
  SON = { a, parcalar, istatistik: m.istatistik, yer: m.yerlesim, hacim, degisim, olcum: { kutleG, sureSaat }, boyut, veri: V };
  window.__ADJY_HK = {
    hazir: V === VERI && V.kaynak === "osm" && !getiriliyor && !a.eksik,
    olcum: SON.olcum,
    olcu: `${boyut.x.toFixed(0)} × ${boyut.y.toFixed(0)} × ${boyut.z.toFixed(1)} mm`,
    konum: V.kaynak === "osm" ? `${V.lat.toFixed(6)}, ${V.lon.toFixed(6)} · ${a.yaricap} m` : "",
    yerlesim: () => YER,
  };
  bilgiYaz();
}

function bilgiYaz() {
  if (!SON) return;
  const { a, parcalar, istatistik: s, boyut, olcum: o, hacim, degisim } = SON;
  el("hk-olcu").textContent = `${a.bicim === "daire" ? "Ø " : ""}${boyut.x.toFixed(0)}${a.bicim === "daire" ? "" : " × " + boyut.y.toFixed(0)} mm · ${boyut.z.toFixed(1)} mm yükseklik`;
  const notlar = [];
  if (SON.veri.kaynak === "ornek") notlar.push("Örnek mahalle gösteriliyor");
  else if (!s.bina && !s.yol) notlar.push("Bu çevrede haritada bina ya da yol yok");
  else if (s.bina > 4000) notlar.push("Çok yoğun bir alan: daha küçük bir alan seçmek ayrıntıyı artırır");
  if (!getiriliyor) uyari(notlar.join(" · "));
  const satirlar = [
    ["Dış ölçü", `${boyut.x.toFixed(1)} × ${boyut.y.toFixed(1)} × ${boyut.z.toFixed(1)} mm`],
    ["Konum", SON.veri.kaynak === "osm" ? `${SON.veri.lat.toFixed(5)}, ${SON.veri.lon.toFixed(5)}` : "örnek (gerçek değil)"],
    ["Alan", `${a.yaricap} m yarıçap · 1 mm = ${(1 / s.olcek).toFixed(1)} m`],
    ["Bina / yol", `${s.bina} / ${s.yol}`],
    ["En yüksek bina", `${s.binaEnYuk.toFixed(1)} mm`],
    ["İşaret", s.isaretYuk ? `${s.isaretYuk.toFixed(1)} mm` : "yok"],
  ];
  for (const p of parcalar) {
    satirlar.push([p.ad, `${p.denetim.hacimCm3.toFixed(1)} cm³ · ${p.denetim.kapali ? "kapalı" : "AÇIK"} · ${a.renkAd[p.anahtar] || ""}`]);
  }
  satirlar.push(
    ["Hacim", `${hacim.toFixed(1)} cm³`],
    ["Renk değişimi", `${degisim} kez`],
    ["Filament (PLA)", `${o.kutleG.toFixed(0)} g`],
    ["Baskı süresi ≈", sureYaz(o.sureSaat)],
  );
  tabloYaz(el("hk-tablo"), satirlar);
  for (const [k, id] of Object.entries(PARCA_DUGME)) el(id).disabled = !parcalar.some((p) => p.anahtar === k);
}

// ---------------------------------------------------------------- HARİTA VERİSİ
let getiriliyor = false;
let denetci = null;
let getirZaman = null;
const ayniYer = (d, lat, lon) => d && Math.abs(d.lat - lat) < 1e-6 && Math.abs(d.lon - lon) < 1e-6;

function veriKoy(d) {
  VERI = { ...d, id: ++veriSayac };
  S_.elleOynandi = false;
  S_.yenile?.();
}

function planlaGetir(ms = 700) {
  clearTimeout(getirZaman);
  getirZaman = setTimeout(haritaGetir, ms);
}

let VARSAYILAN = null;
async function varsayilanYukle() {
  try {
    const r = await fetch(new URL("./varsayilan-moda.json", import.meta.url));
    if (!r.ok) return null;
    const j = await r.json();
    VARSAYILAN = { v: j.veri, lat: j.lat, lon: j.lon, rKapsam: j.B, kaynak: "osm", ad: j.ad };
  } catch (e) {
    VARSAYILAN = null;
  }
  return VARSAYILAN;
}

/**
 * OSM verisi önce sitenin önbellekli adresinden (/api/harita-verisi: aynı yer
 * ikinci kez anında gelir, atölye siparişteki haritanın aynısını alır).
 * O adres yoksa ya da yanıt veremezse doğrudan Overpass'a sorulur.
 */
async function osmGetir(lat, lon, rKapsam, sinyal) {
  const yLat = Math.round(lat * 1e4) / 1e4, yLon = Math.round(lon * 1e4) / 1e4, yR = Math.round(rKapsam / 10) * 10;
  try {
    const y = await fetch(`/api/harita-verisi?lat=${yLat}&lon=${yLon}&r=${yR}`, { signal: sinyal });
    if (y.ok) return await y.json();
    if (y.status === 429) throw Object.assign(new Error("http"), { durum: 429 });
  } catch (e) {
    if (sinyal.aborted || (e && e.durum === 429)) throw e;
  }
  const yanit = await fetch(OVERPASS, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
    body: "data=" + encodeURIComponent(overpassSorgusu(lat, lon, rKapsam * SORGU_KAT)),
    signal: sinyal,
  });
  if (!yanit.ok) throw Object.assign(new Error("http"), { durum: yanit.status });
  return yanit.json();
}

async function haritaGetir() {
  const lat = sayi("hk-enlem", NaN), lon = sayi("hk-boylam", NaN);
  const r = clamp(sayi("hk-yaricap", 300), 150, 600);
  if (!(Math.abs(lat) <= 85) || !(Math.abs(lon) <= 180)) {
    durum("Geçerli bir enlem (−85…85) ve boylam (−180…180) girin.", "uyari");
    return;
  }
  // Eldeki veri bu yeri ve alanı kapsıyorsa yeniden istenmez
  if (VERI && VERI.kaynak === "osm" && ayniYer(VERI, lat, lon) && VERI.rKapsam >= r) {
    S_.yenile?.();
    return;
  }
  if (VARSAYILAN && ayniYer(VARSAYILAN, lat, lon) && VARSAYILAN.rKapsam >= r) {
    if (!ayniYer(VERI, lat, lon) || VERI.rKapsam < r) veriKoy(VARSAYILAN);
    durum(`${VARSAYILAN.v.binalar.length} bina, ${VARSAYILAN.v.yollar.length} yol.`);
    return;
  }
  denetci?.abort();
  const bu = new AbortController();
  denetci = bu;
  const zaman = setTimeout(() => bu.abort("zaman"), 100000);
  getiriliyor = true;
  if (window.__ADJY_HK) window.__ADJY_HK.hazir = false;
  durum("Harita verisi alınıyor…");
  uyari("Harita verisi alınıyor…");
  // Küçük alanlarda bile 300 m'lik veri alınır: alanı büyütünce yeniden sormaya gerek kalmaz
  const rKapsam = Math.max(r, 300);
  try {
    const json = await osmGetir(lat, lon, rKapsam, bu.signal);
    if (denetci !== bu) return;
    const v = osmCoz(json, lat, lon, rKapsam);
    getiriliyor = false;
    veriKoy({ v, lat, lon, rKapsam, kaynak: "osm" });
    if (!v.binalar.length && !v.yollar.length) durum("Bu çevrede haritada bina ya da yol bulunamadı. Başka bir yer deneyin.", "uyari");
    else durum(`${v.binalar.length} bina, ${v.yollar.length} yol bulundu.`);
  } catch (err) {
    if (denetci !== bu) return; // daha yeni bir istek var
    getiriliyor = false;
    let m = "Harita verisi alınamadı. Biraz sonra yeniden deneyin.";
    if (navigator.onLine === false) m = "İnternet bağlantısı yok gibi görünüyor. Bağlantınızı kontrol edip yeniden deneyin.";
    else if (err && err.durum === 429) m = "Harita sunucusu şu an çok yoğun. Birkaç saniye sonra yeniden deneyin.";
    else if ((err && (err.durum === 504 || err.durum === 503)) || bu.signal.aborted) m = "Harita sunucusu zamanında yanıt vermedi. Daha küçük bir alan seçip yeniden deneyin.";
    durum(m, "uyari");
    if (!VERI) {
      veriKoy({ v: osmCoz(ornekOverpass(), ORNEK_MERKEZ.lat, ORNEK_MERKEZ.lon, 600), lat: ORNEK_MERKEZ.lat, lon: ORNEK_MERKEZ.lon, rKapsam: 600, kaynak: "ornek" });
    } else {
      uyari(VERI.kaynak === "ornek" ? "Örnek mahalle gösteriliyor" : "Önceki yer gösteriliyor");
      S_.yenile?.();
    }
  } finally {
    clearTimeout(zaman);
  }
}

// ---------------------------------------------------------------- ARAMA (Nominatim)
let sonArama = 0;
async function ara() {
  const q = el("hk-ara").value.trim();
  const liste = el("hk-sonuclar");
  if (q.length < 2) {
    liste.innerHTML = "<p>Bir adres ya da yer adı yazın.</p>";
    return;
  }
  // Nominatim kuralı: saniyede en fazla bir istek
  const bekle = 1100 - (Date.now() - sonArama);
  if (bekle > 0) await new Promise((r) => setTimeout(r, bekle));
  sonArama = Date.now();
  const dugme = el("hk-ara-dugme");
  dugme.disabled = true;
  liste.innerHTML = "<p>Aranıyor…</p>";
  try {
    const url = `${NOMINATIM}?format=json&limit=5&addressdetails=1&accept-language=tr&q=${encodeURIComponent(q)}`;
    const r = await fetch(url, { headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(String(r.status));
    const sonuc = await r.json();
    liste.innerHTML = "";
    if (!sonuc.length) {
      liste.innerHTML = "<p>Bulunamadı. Mahalle ve şehir adını da ekleyip yeniden deneyin.</p>";
      return;
    }
    for (const s of sonuc) {
      const b = document.createElement("button");
      b.type = "button";
      const ad = document.createElement("b");
      ad.textContent = kisaAd(s);
      const ek = document.createElement("small");
      ek.textContent = s.display_name;
      b.append(ad, ek);
      b.addEventListener("click", () => secildi(s));
      liste.append(b);
    }
  } catch (e) {
    liste.innerHTML = navigator.onLine === false
      ? "<p>İnternet bağlantısı yok gibi görünüyor. Enlem ve boylamla da seçebilirsiniz.</p>"
      : "<p>Arama şu an yapılamadı. Biraz sonra yeniden deneyin ya da enlem ve boylam girin.</p>";
  } finally {
    setTimeout(() => { dugme.disabled = false; }, 1000);
  }
}
function secildi(s) {
  el("hk-sonuclar").innerHTML = "";
  alanlariYaz({
    "hk-enlem": Number(s.lat).toFixed(6),
    "hk-boylam": Number(s.lon).toFixed(6),
    "hk-yazi1": kisaAd(s).slice(0, 32),
  });
  planlaGetir(0);
}
el("hk-ara-dugme").addEventListener("click", ara);
el("hk-ara").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    ara();
  }
});
el("hk-yeniden").addEventListener("click", () => planlaGetir(0));

// ---------------------------------------------------------------- ÇIKTILAR
function onEk() {
  const a = SON.a;
  const yer = dosyaAdi(a.yazi1 || "harita").slice(0, 24);
  return `HARITA_${yer}_${a.bicim}${Math.round(a.kenar)}_r${a.yaricap}`;
}
for (const [k, id] of Object.entries(PARCA_DUGME)) {
  el(id).addEventListener("click", () => {
    const p = SON && SON.parcalar.find((q) => q.anahtar === k);
    if (!p) return;
    indir(stl([p.geom], `${onEk()} ${k}`), `${onEk()}_${k}.stl`, "model/stl");
  });
}
el("hk-stl-tum").addEventListener("click", () => {
  if (!SON) return;
  indir(stl(SON.parcalar.map((p) => p.geom), onEk()), `${onEk()}_tum.stl`, "model/stl");
});
el("hk-csv").addEventListener("click", () => {
  if (!SON) return;
  const { a, boyut, olcum: o, istatistik: s, veri } = SON;
  const satir = [
    ["Alan", "Deger"],
    ["Enlem", veri.kaynak === "osm" ? veri.lat.toFixed(6) : "ornek"],
    ["Boylam", veri.kaynak === "osm" ? veri.lon.toFixed(6) : "ornek"],
    ["Yaricap_m", a.yaricap], ["Olcek_m_per_mm", (1 / s.olcek).toFixed(2)], ["Bina_abartma", a.abartma],
    ["Bicim", a.bicim], ["Kenar_mm", a.kenar], ["Isaret", a.isaret], ["Park", a.park ? "evet" : "hayir"],
    ["Yazi_1", a.yazi1], ["Yazi_2", a.yazi2], ["Yazi_tipi", a.tip],
    ["Yazi_yeri_x_y_mm_olcek", `${sayi("hk-yazi-x", 0)}; ${sayi("hk-yazi-y", 0)}; ${sayi("hk-yazi-s", 100)}%`],
    ["Bina_sayisi", s.bina], ["Yol_sayisi", s.yol], ["En_yuksek_bina_mm", s.binaEnYuk.toFixed(1)],
    ...SON.parcalar.map((p) => [`Parca_${p.anahtar}`, `${p.denetim.hacimCm3.toFixed(2)} cm3; ${a.renkAd[p.anahtar] || ""} ${p.renk}; ${p.denetim.kapali ? "kapali" : "ACIK"}`]),
    ["Olcu_mm", `${boyut.x.toFixed(1)} x ${boyut.y.toFixed(1)} x ${boyut.z.toFixed(1)}`],
    ["Renk_degisimi", SON.degisim], ["Kutle_g_PLA", o.kutleG.toFixed(0)], ["Sure_sa", o.sureSaat.toFixed(2)],
    ["Atif", "Harita verisi (c) OpenStreetMap katkicilari, ODbL"],
  ];
  indir(csv(satir), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

// ---------------------------------------------------------------- HAZIR RENKLER
const HAZIR = {
  antrasit: { "hk-bicim": "kare", "hk-kenar": 150, "hk-isaret": "kalp", "hk-renk-taban": "antrasit", "hk-renk-bina": "krem", "hk-renk-su": "mavi", "hk-renk-isaret": "kirmizi" },
  gece: { "hk-bicim": "daire", "hk-kenar": 160, "hk-isaret": "yildiz", "hk-renk-taban": "lacivert", "hk-renk-bina": "beyaz", "hk-renk-su": "turkuaz", "hk-renk-isaret": "altin" },
  kagit: { "hk-bicim": "kare", "hk-kenar": 130, "hk-isaret": "igne", "hk-renk-taban": "beyaz", "hk-renk-bina": "antrasit", "hk-renk-su": "acikmavi", "hk-renk-isaret": "kirmizi" },
  ahsap: { "hk-bicim": "daire", "hk-kenar": 140, "hk-isaret": "kalp", "hk-renk-taban": "ahsap", "hk-renk-bina": "krem", "hk-renk-su": "turkuaz", "hk-renk-isaret": "kirmizi" },
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    // Hazır tarz yazıyı da bandın ortasına, ilk boyuna döndürür
    alanlariYaz({ ...(HAZIR[b.dataset.hazir] || {}), "hk-yazi-x": 0, "hk-yazi-y": 0, "hk-yazi-s": 100 });
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
  });
});

// ---------------------------------------------------------------- FORM
function sayaclar() {
  for (const id of ["hk-yazi1", "hk-yazi2"]) {
    const e = el(id);
    // Köprü müşteri kipinde etiket metnini yeniden yazabiliyor; sayaç gitmiş olabilir
    const sayac = el(id + "-sayac");
    if (e && sayac) sayac.textContent = `${e.value.length}/${e.maxLength}`;
  }
  const parkSatir = el("hk-renk-park-satir");
  if (parkSatir) parkSatir.hidden = !el("hk-park").checked;
}
formBagla((t) => {
  if (t && t.id === "hk-ara") return; // yazarken istek yok: yalnız Ara
  if (t && (t.id === "hk-enlem" || t.id === "hk-boylam")) planlaGetir(800);
  if (t && t.id === "hk-yaricap") planlaGetir(900);
  if (t && ["hk-kenar", "hk-bicim", "hk-yaricap"].includes(t.id)) S_.elleOynandi = false;
  if (t && t.id && t.id.startsWith("hk-renk-")) {
    const hazir = Object.entries(HAZIR).find(([, h]) => Object.entries(h).every(([id, v]) => el(id).value === v));
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", !!hazir && x.dataset.hazir === hazir[0]));
  }
  sayaclar();
  S_.yenile?.();
});
yaziTipleriniBekle(TIP, () => {
  yaziOnbellek.anahtar = null;
  S_.yenile?.();
});
sayaclar();
S_.dongu(kurIste);

// Açılış: gömülü varsayılan yer ağsız gelir; köprü kayıtlı bir yer yazarsa o istenir
varsayilanYukle().then(() => haritaGetir());
