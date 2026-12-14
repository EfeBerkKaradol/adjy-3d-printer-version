/* ==========================================================================
   İSİMLİ ANAHTARLIK

   İki parça, iki renk (kabarık yazıda):
     gövde → biçim (dikdörtgen, oval, kalp, etiket ya da harflerin kendisi),
             halka deliği, isteğe bağlı arkada NFC etiketi yuvası
     yazı  → isim ve alt satır, gövdenin üstünde 0,6 / 0,8 / 1 mm kabarık
   Oymada yazı gövdeye oyulur, tek renk.

   Yazı tarayıcının yazı tipiyle tuvale çizilir, dış hatları çıkarılır
   (Türkçe harfler sorunsuz); katılar manifold-3d ile kurulur
   (bkz. ./geometri.js). Baskı: düz yüz tablada, yazı yukarı, desteksiz.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, maske, konturlar, stl, indir, dosyaAdi, csv,
  formBagla, alanlariYaz, tabloYaz, sureYaz, yaziTipleriniBekle, PLA,
} from "../../_adjy/arac-ortak.js";
import { geoHazir, G } from "../../_adjy/geo.js";
import { modelKur, tablaDizilimi, BICIM, NFC_MIN_T, NFC_DERIN } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  lacivert: 0x1d2a52, siyah: 0x25262a, beyaz: 0xf3f1ea, kirmizi: 0xc4202b, turuncu: 0xe0742b, sari: 0xe8c547,
  yesil: 0x1f6b3a, mavi: 0x5d9bd8, mor: 0x6b4fa0, pembe: 0xe58fb0, gumus: 0xb9bcc2, altin: 0xd2a347,
};
const YAZI_TIPI = {
  yuvarlak: { aile: '"Baloo 2"', agirlik: 800, ad: "Yuvarlak" },
  elyazisi: { aile: '"Pacifico"', agirlik: 400, ad: "El yazısı" },
  modern: { aile: '"Geist"', agirlik: 800, ad: "Modern" },
};
// Küçük, çoğu kabuk olan parça: dilimleyicide ölçülen dolgu payı ve hız
const DOLGU = 0.67;
const GRAM_SAAT = 28;

// ---------------------------------------------------------------- PARAMETRE
function oku() {
  const tip = el("an-yazi-tipi").value;
  return {
    bicim: BICIM[el("an-bicim").value] ? el("an-bicim").value : "dikdortgen",
    L: sayi("an-uzunluk", 60),
    T: sayi("an-kalinlik", 3.2),
    r: sayi("an-kose", 4),
    d: sayi("an-delik", 5),
    H: sayi("an-yazi-yuk", 0.8),
    oyma: el("an-yazi-tur").value === "oyma",
    nfc: parseInt(el("an-nfc").value, 10) || 0,
    renkGovde: RENK[el("an-renk-govde").value] !== undefined ? el("an-renk-govde").value : "lacivert",
    renkYazi: RENK[el("an-renk-yazi").value] !== undefined ? el("an-renk-yazi").value : "beyaz",
    satir1: el("an-satir1").value.trim().slice(0, 16),
    satir2: el("an-satir2").value.trim().slice(0, 24),
    tip: YAZI_TIPI[tip] ? tip : "yuvarlak",
    px: clamp(Math.round(sayi("an-cozunurluk", 10)), 6, 16),
    adet: Math.round(clamp(sayi("an-adet", 1), 1, 40)),
    yer: {
      isim: { x: sayi("an-isim-x", 0), y: sayi("an-isim-y", 0), s: sayi("an-isim-s", 100) / 100 },
      alt: { x: sayi("an-alt-x", 0), y: sayi("an-alt-y", 0), s: sayi("an-alt-s", 100) / 100 },
    },
  };
}

// 2B düzenleyici: alanlar etkin (güvenli alana sığdırılmış) değerle eşitlenir, olay tetiklenmez
const YER_ALAN = { isim: ["an-isim-x", "an-isim-y", "an-isim-s"], alt: ["an-alt-x", "an-alt-y", "an-alt-s"] };
function yerEsitle(yer) {
  for (const [ad, [ax, ay, as]] of Object.entries(YER_ALAN)) {
    const v = yer.ogeler[ad];
    if (!v) continue;
    for (const [id, d] of [[ax, +v.etkin.x.toFixed(1)], [ay, +v.etkin.y.toFixed(1)], [as, Math.round(v.etkin.s * 100)]]) {
      if (Math.abs(sayi(id, 0) - d) > 0.051) el(id).value = String(d);
    }
  }
}

// ---------------------------------------------------------------- YAZI → KONTUR
/**
 * Satırı tarayıcının yazı tipiyle tuvale çizer, dış hatlarını çıkarır.
 * Mürekkep kutusu ortada; taban: yazı çizgisinin y'si (mm, +Y yukarı).
 * Ölçek önemsiz (geometri.js kutuya sığdırır); 10 mm'lik harfle çizilir.
 */
const KONTUR = new Map();
function satirKonturu(metin, tipAd, px) {
  if (!metin) return null;
  const anahtar = `${tipAd}|${px}|${metin}`;
  if (KONTUR.has(anahtar)) return KONTUR.get(anahtar);
  const tip = YAZI_TIPI[tipAd];
  const REF = 10;
  const olc = document.createElement("canvas").getContext("2d");
  olc.font = `${tip.agirlik} ${REF * 10}px ${tip.aile}`;
  const m = olc.measureText(metin);
  const sol = (m.actualBoundingBoxLeft || 0) / 10;
  const sag = (m.actualBoundingBoxRight || m.width) / 10;
  const ust = (m.actualBoundingBoxAscent || REF * 7.5) / 10;
  const alt = (m.actualBoundingBoxDescent || 0) / 10;
  const x0 = (sol - sag) / 2, y0 = (ust - alt) / 2;
  const mk = maske(sol + sag + 2, ust + alt + 2, px, (c) => {
    c.font = `${tip.agirlik} ${REF}px ${tip.aile}`;
    c.scale(1, -1); // tuval mm'de ters; yazı düz okunsun
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    c.fillText(metin, x0, y0);
  });
  const donguler = konturlar(mk, 0.02);
  const sonuc = donguler.length ? { poligonlar: donguler.map((d) => d.map((v) => [v.x, v.y])), taban: -y0 } : null;
  if (KONTUR.size > 60) KONTUR.clear();
  KONTUR.set(anahtar, sonuc);
  return sonuc;
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("an-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.18, -0.75, 0.95);
const matGovde = malzeme(RENK.lacivert);
const matYazi = malzeme(RENK.beyaz);
let SON = null;

function geometri(man) {
  const g = G.geometri(THREE, man);
  const duz = g.toNonIndexed(); // keskin kenarlar düz gölgelensin
  g.dispose();
  duz.computeVertexNormals();
  return duz;
}

function kur() {
  if (!G.hazir) return;
  const P = oku();
  let m;
  try {
    m = modelKur(P, [satirKonturu(P.satir1, P.tip, P.px), satirKonturu(P.satir2, P.tip, P.px)]);
  } catch (e) {
    console.error(e);
    const u = el("an-uyari");
    u.hidden = false;
    u.textContent = "Model kurulamadı: yazıyı ya da ölçüyü değiştirip yeniden deneyin";
    return;
  }
  if (SON) SON.m.sil();
  yerEsitle(m.yerlesim);

  matGovde.color.setHex(RENK[P.renkGovde]);
  matYazi.color.setHex(RENK[P.renkYazi]);
  const aglar = [];
  for (const p of m.parcalar) {
    const mesh = ag(geometri(p.man), p.ad === "yazi" ? matYazi : matGovde, p.ad === "yazi" ? "Yazı" : "Gövde");
    aglar.push(mesh);
  }
  S_.modeliYaz(aglar);

  const vToplam = m.tekParca.volume();
  const vGovde = m.parcalar[0].man.volume();
  const vYazi = m.parcalar[1] ? m.parcalar[1].man.volume() : 0;
  const kutleG = (vToplam / 1000) * PLA * DOLGU;
  const sureSaat = kutleG / GRAM_SAAT + 0.1 + (m.parcalar[1] ? 0.05 : 0);
  SON = { P, m, vToplam, vGovde, vYazi, olcum: { kutleG, sureSaat } };
  bilgiYaz();
  if (!S_.elleOynandi) S_.ortala();
  const o = m.olcu;
  window.__ADJY_AN = {
    hazir: true,
    olcum: SON.olcum,
    olcu: `${o.x.toFixed(0)} × ${o.y.toFixed(0)} × ${o.z.toFixed(1).replace(".", ",")} mm`,
    yerlesim: () => m.yerlesim,
  };
}

const virgul = (v, n = 1) => v.toFixed(n).replace(".", ",");

function bilgiYaz() {
  const { P, m, olcum: o, vGovde, vYazi } = SON;
  const A = m.A, b = m.bilgi;
  el("an-olcu").textContent = `${m.olcu.x.toFixed(0)} × ${m.olcu.y.toFixed(0)} mm · ${virgul(m.olcu.z)} mm kalınlık`;

  const uyarilar = [...m.uyarilar];
  if (!P.satir1 && !P.satir2) uyarilar.push("Yazı yok: anahtarlık düz basılır");
  const u = el("an-uyari");
  u.hidden = !uyarilar.length;
  u.textContent = uyarilar.join(" · ");

  // Ayar notları
  const koseVar = P.bicim === "dikdortgen" || P.bicim === "etiket";
  for (const id of ["an-kose"]) {
    el(id).disabled = !koseVar;
    const n = document.querySelector(`[data-bagli="${id}"]`);
    if (n) n.disabled = !koseVar;
  }
  el("an-kose-not").textContent = koseVar ? "" : "Bu biçimin kenarları zaten yuvarlak.";
  const nfcNot = el("an-nfc-not");
  nfcNot.textContent = P.bicim === "yazi"
    ? "Yalnız yazı biçiminde NFC yuvası için yer yok; başka bir biçim seçin."
    : "Arkada yapışkanlı yuvarlak NFC etiketi için sığ bir yuva açılır; telefonu yaklaştırınca kartvizitiniz, sosyal hesabınız ya da iletişim bilginiz açılır.";
  nfcNot.classList.toggle("uyari", P.bicim === "yazi" && P.nfc > 0);
  const kNot = el("an-kalinlik-not");
  const yukseldi = A.nfc && A.T > A.Tistenen + 1e-6;
  kNot.textContent = yukseldi
    ? `NFC yuvası için kalınlık ${virgul(NFC_MIN_T)} mm'ye çıkarıldı.`
    : A.oyma ? "Yazı bu kalınlığın içine oyulur." : "Kabarık yazı bu kalınlığın üstünde durur.";
  kNot.classList.toggle("uyari", !!yukseldi);
  el("an-renk-not").textContent = A.oyma ? "Oyma yazı gövde renginde kalır; yazı rengi yalnız kabarık yazıda kullanılır." : "";
  const yNot = el("an-yazi-not");
  yNot.textContent = b.ince ? "Bu yazı tipinin çizgileri bu boyda çok ince kalıyor: Yuvarlak ya da Modern daha net basılır." : "";
  yNot.classList.toggle("uyari", !!yNot.textContent);

  const katman = Math.round(A.T / 0.2);
  const dizi = tablaBasina();
  tabloYaz(el("an-tablo"), [
    ["Biçim", BICIM[A.bicim].ad],
    ["Dış ölçü", `${virgul(m.olcu.x)} × ${virgul(m.olcu.y)} × ${virgul(m.olcu.z)} mm`],
    ["Gövde kalınlığı", `${virgul(A.T)} mm`],
    ["Yazı", A.oyma ? `oyma, ${virgul(A.H)} mm derin` : `kabarık, ${virgul(A.H)} mm`],
    ["Harf yüksekliği", b.harf[0] ? `${virgul(b.harf[0])} mm${b.harf[1] ? ` · alt satır ${virgul(b.harf[1])} mm` : ""}` : "—"],
    ["Kalınlaştırma", b.kalinlastirma ? `${virgul(b.kalinlastirma)} mm (ince çizgi)` : "yok"],
    ["Halka deliği", `Ø${virgul(A.d)} mm, kenarda ≥ 2,5 mm et`],
    ["NFC yuvası", b.nfc ? `Ø${b.nfc.cap} × ${virgul(NFC_DERIN)} mm, alt yüzde` : "yok"],
    ["Renk değişimi", b.renkDegisimZ ? `Z = ${virgul(b.renkDegisimZ, 2)} mm (${katman + 1}. katman, 0,2 mm)` : "yok (tek renk)"],
    ["Gövde hacmi", `${virgul(vGovde / 1000, 2)} cm³`],
    ["Yazı hacmi", vYazi ? `${virgul(vYazi / 1000, 2)} cm³` : "—"],
    ["Filament (PLA)", `${virgul(o.kutleG)} g`],
    ["Baskı süresi ≈", sureYaz(o.sureSaat)],
    ["Tabla dizilimi", `${dizi} adet / tabla (236 × 236 mm)`],
  ]);
  const adetNot = el("an-adet-not");
  const tabla = Math.ceil(P.adet / dizi);
  adetNot.textContent = `Tabla dizilimi ${P.adet} kopyayı ${tabla > 1 ? `${tabla} tablaya` : "tek tablaya"} dizer (tabla başına en çok ${dizi}).`;
}

/** Tabla başına sığan adet (ızgara, gerekirse 90° dönük) */
function tablaBasina() {
  const bb = SON.m.tekParca.boundingBox();
  const w = bb.max[0] - bb.min[0], h = bb.max[1] - bb.min[1];
  const f = (a, c) => Math.floor((236 + 4) / (a + 4)) * Math.floor((236 + 4) / (c + 4));
  return Math.max(1, f(w, h), f(h, w));
}

// ---------------------------------------------------------------- ÇIKTILAR
function onEk() {
  const P = SON.P;
  return `ANAHTARLIK_${SON.m.A.bicim}_${dosyaAdi(P.satir1 || P.satir2 || "yazisiz")}_${Math.round(SON.m.olcu.x)}mm`;
}
function stlIndir(man, ad, baslik) {
  const g = G.geometri(THREE, man);
  indir(stl([g], baslik), ad, "model/stl");
  g.dispose();
}
el("an-stl-govde").addEventListener("click", () => {
  if (!SON) return;
  stlIndir(SON.m.parcalar[0].man, `${onEk()}_1_govde_${SON.P.renkGovde}.stl`, onEk() + " govde");
});
el("an-stl-yazi").addEventListener("click", () => {
  if (!SON || !SON.m.parcalar[1]) return;
  stlIndir(SON.m.parcalar[1].man, `${onEk()}_2_yazi_${SON.P.renkYazi}.stl`, onEk() + " yazi");
});
el("an-stl-tek").addEventListener("click", () => {
  if (!SON) return;
  stlIndir(SON.m.tekParca, `${onEk()}_tek_parca.stl`, onEk() + " tek renk");
});
el("an-dizi").addEventListener("click", () => {
  if (!SON) return;
  const dz = tablaDizilimi(SON.m.parcalar, SON.P.adet);
  const cok = dz.tablalar.length > 1;
  dz.tablalar.forEach((t, i) => {
    t.parcalar.forEach((p, j) => {
      const renk = p.ad === "yazi" ? SON.P.renkYazi : SON.P.renkGovde;
      const tabla = cok ? `_tabla${i + 1}` : "";
      stlIndir(p.man, `${onEk()}_dizilim${tabla}_${t.adet}adet_${j + 1}_${p.ad}_${renk}.stl`, `${onEk()} dizilim ${p.ad}`);
    });
  });
  dz.sil();
});
el("an-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, m, olcum: o } = SON;
  const A = m.A, b = m.bilgi;
  const dizi = tablaBasina();
  indir(
    csv([
      ["Alan", "Deger"],
      ["Bicim", BICIM[A.bicim].ad],
      ["Isim", P.satir1],
      ["Alt_satir", P.satir2],
      ["Yazi_tipi", YAZI_TIPI[P.tip].ad],
      ["Yazi", A.oyma ? "oyma" : "kabarik"],
      ["Yazi_derinlik_mm", A.H],
      ["Olcu_mm", `${m.olcu.x.toFixed(1)} x ${m.olcu.y.toFixed(1)} x ${m.olcu.z.toFixed(1)}`],
      ["Govde_kalinlik_mm", A.T],
      ["Kose_yaricap_mm", A.bicim === "dikdortgen" || A.bicim === "etiket" ? A.r : "-"],
      ["Halka_deligi_mm", A.d],
      ["NFC_yuvasi", b.nfc ? `D${b.nfc.cap} x ${NFC_DERIN} mm (alt yuz)` : "yok"],
      ["Harf_yukseklik_mm", b.harf.map((h) => h.toFixed(1)).join(" / ")],
      ["Kalinlastirma_mm", b.kalinlastirma.toFixed(2)],
      ["Renk_degisim_Z_mm", b.renkDegisimZ ?? "-"],
      ["Govde_renk", P.renkGovde],
      ["Yazi_renk", A.oyma ? "-" : P.renkYazi],
      ["Kutle_g_PLA", o.kutleG.toFixed(1)],
      ["Sure_sa", o.sureSaat.toFixed(2)],
      ["Adet", P.adet],
      ["Tabla_basina_adet", dizi],
      ["Tabla_sayisi", Math.ceil(P.adet / dizi)],
      ["Toplam_kutle_g", (o.kutleG * P.adet).toFixed(0)],
    ]),
    `${onEk()}_bilgi.csv`,
    "text/csv;charset=utf-8"
  );
});

// ---------------------------------------------------------------- HAZIR ANAHTARLIKLAR
const SIFIR = { "an-isim-x": 0, "an-isim-y": 0, "an-isim-s": 100, "an-alt-x": 0, "an-alt-y": 0, "an-alt-s": 100 };
const HAZIR = {
  isim: { "an-bicim": "dikdortgen", "an-satir1": "Defne", "an-satir2": "", "an-yazi-tipi": "yuvarlak", "an-yazi-tur": "kabartma", "an-nfc": "0", "an-uzunluk": 60, "an-renk-govde": "lacivert", "an-renk-yazi": "beyaz" },
  kalp: { "an-bicim": "kalp", "an-satir1": "Ece & Can", "an-satir2": "14.02.2027", "an-yazi-tipi": "elyazisi", "an-yazi-tur": "kabartma", "an-nfc": "0", "an-uzunluk": 60, "an-renk-govde": "kirmizi", "an-renk-yazi": "beyaz" },
  canta: { "an-bicim": "etiket", "an-satir1": "Selin Aydın", "an-satir2": "İstanbul", "an-yazi-tipi": "modern", "an-yazi-tur": "kabartma", "an-nfc": "25", "an-uzunluk": 75, "an-renk-govde": "turuncu", "an-renk-yazi": "siyah" },
  yazi: { "an-bicim": "yazi", "an-satir1": "Gökçe", "an-satir2": "", "an-yazi-tipi": "elyazisi", "an-yazi-tur": "kabartma", "an-nfc": "0", "an-uzunluk": 60, "an-renk-govde": "pembe", "an-renk-yazi": "beyaz" },
  firma: { "an-bicim": "dikdortgen", "an-satir1": "Kuzey Yapı", "an-satir2": "Hoş geldiniz", "an-yazi-tipi": "modern", "an-yazi-tur": "oyma", "an-nfc": "0", "an-uzunluk": 70, "an-renk-govde": "siyah", "an-renk-yazi": "beyaz" },
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    alanlariYaz({ ...SIFIR, ...(HAZIR[b.dataset.hazir] || {}) });
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
    S_.elleOynandi = false;
  });
});

function sayac() {
  for (const [id, en] of [["an-satir1", 16], ["an-satir2", 24]]) {
    const s = el(`${id}-sayac`);
    if (s) s.textContent = `${el(id).value.length}/${en}`;
  }
}

// Ayar değişince ~120 ms sonra yeniden kur (yazarken her harfte değil)
let zamanli = null;
function planla() {
  clearTimeout(zamanli);
  zamanli = setTimeout(() => (S_.simdiKur ? S_.simdiKur() : S_.yenile?.()), 120);
}

formBagla((t) => {
  if (t && (t.id === "an-satir1" || t.id === "an-satir2")) sayac();
  if (t && t.closest && !t.closest("[data-hazir]") && ["an-bicim", "an-satir1", "an-satir2", "an-yazi-tipi", "an-nfc"].includes(t.id)) {
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.remove("on"));
  }
  if (t && ["an-bicim", "an-uzunluk"].includes(t.id)) S_.elleOynandi = false;
  planla();
});
sayac();

await geoHazir();
S_.dongu(kur);
// Yazı tipleri inince konturlar yeniden çıkarılsın (ilk karede yedek yazı tipi olabilir)
yaziTipleriniBekle(YAZI_TIPI, () => {
  KONTUR.clear();
  planla();
});
