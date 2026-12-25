/* ==========================================================================
   KAPI NUMARASI VE İSİMLİK TABELASI — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te (manifold-3d, DOM'suz). Burada:
     - yazılar tarayıcının yazı tipiyle tuvale çizilip kontura çevrilir
       (Türkçe harfler: ğ ş ı İ ö ü ç), geometriye çokgen olarak verilir;
     - plaka ve yazı ayrı renkte iki ağ olarak "model" grubuna konur;
     - isteğe bağlı kapı / duvar arka planı (basılmaz, model grubunun dışında);
     - kontrast önerisi, okunma uzaklığı, atölye tablosu, STL/CSV.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi,
  formBagla, alanlariYaz, tabloYaz, sureYaz, maske, konturlar, yaziTipleriniBekle,
} from "../../_adjy/arac-ortak.js";
import { geoHazir, G } from "../../_adjy/geo.js";
import { modelKur, olcumHesap, ANAHTAR_MIN_T, KAT } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  lacivert: ["#1d2a52", "Lacivert"], antrasit: ["#3a3d42", "Antrasit"], siyah: ["#222326", "Siyah"],
  yesil: ["#1f4d36", "Orman yeşili"], bordo: ["#6e1f2a", "Bordo"], bakir: ["#a8602f", "Bakır"],
  gri: ["#9ea3a8", "Taş grisi"], krem: ["#e9e0c9", "Krem"], beyaz: ["#f3f1ea", "Beyaz"], altin: ["#c9a24a", "Altın sarısı"],
  kirmizi: ["#c8242b", "Kırmızı"], mavi: ["#2a6fd6", "Mavi"], mor: ["#6d4aa8", "Mor"],
};
const hex = (ad) => (RENK[ad] || RENK.beyaz)[0];
const YAZI_TIPI = {
  klasik: { aile: '"Roboto Slab"', agirlik: 800, ad: "Klasik" },
  modern: { aile: '"Geist"', agirlik: 800, ad: "Modern" },
  yuvarlak: { aile: '"Baloo 2"', agirlik: 800, ad: "Yuvarlak" },
};
const YOGUNLUK = { petg: 1.27, asa: 1.07 };
const KAPI = {
  mese: { renk: 0xb8875a, ahsap: true }, ceviz: { renk: 0x6a4834, ahsap: true },
  antrasit: { renk: 0x3b3e43 }, beyaz: { renk: 0xe8e6e0 }, duvar: { renk: 0xd8d0c0, duvar: true },
};

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const sec = (id, liste, yedek) => (liste.includes(el(id).value) ? el(id).value : yedek);
  return {
    bicim: sec("kt-bicim", ["dikdortgen", "oval", "kemer", "ev", "rakam"], "dikdortgen"),
    numara: el("kt-numara").value.trim().slice(0, 5),
    satir1: el("kt-satir1").value.trim().slice(0, 22),
    satir2: el("kt-satir2").value.trim().slice(0, 22),
    hiza: sec("kt-hiza", ["orta", "sol", "yan"], "orta"),
    tip: YAZI_TIPI[el("kt-yazi-tipi").value] ? el("kt-yazi-tipi").value : "klasik",
    simge: sec("kt-simge", ["yok", "yaprak", "ev", "kalp", "pati"], "yok"),
    W: clamp(sayi("kt-gen", 180), 120, 230),
    H: clamp(sayi("kt-boy", 120), 60, 200),
    T: clamp(sayi("kt-kalin", 5.2), 4, 8),
    kab: clamp(sayi("kt-kabartma", 1.6), 1.2, 2),
    cerceve: el("kt-cerceve").checked,
    cEn: clamp(sayi("kt-cerceve-en", 5), 4, 8),
    montaj: sec("kt-montaj", ["vida", "bant", "anahtar"], "vida"),
    delik: el("kt-delik").value === "4" ? 4 : 2,
    renkPlaka: RENK[el("kt-renk-plaka").value] ? el("kt-renk-plaka").value : "lacivert",
    renkYazi: RENK[el("kt-renk-yazi").value] ? el("kt-renk-yazi").value : "beyaz",
    cerceveRenk: el("kt-cerceve-renk").value === "plaka" ? "plaka" : "yazi",
    kapi: KAPI[el("kt-kapi").value] && !VITRIN ? el("kt-kapi").value : "yok",
    malzeme: YOGUNLUK[el("kt-malzeme").value] ? el("kt-malzeme").value : "petg",
    delikCap: clamp(sayi("kt-delik-cap", 4), 3.5, 5),
    pxMm: clamp(sayi("kt-cozunurluk", 9), 6, 14),
    yer: {
      numara: { x: sayi("kt-num-x", 0), y: sayi("kt-num-y", 0), s: sayi("kt-num-s", 100) / 100 },
      yazi: { x: sayi("kt-yazi-x", 0), y: sayi("kt-yazi-y", 0), s: sayi("kt-yazi-s", 100) / 100 },
    },
  };
}

// 2B düzenleyici: alanlar etkin (güvenli alana sığdırılmış) değerle eşitlenir, olay tetiklenmez
const YER_ALAN = { numara: ["kt-num-x", "kt-num-y", "kt-num-s"], yazi: ["kt-yazi-x", "kt-yazi-y", "kt-yazi-s"] };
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
const onbellek = new Map();
const olcer = document.createElement("canvas").getContext("2d");

/**
 * Metni tarayıcı yazı tipiyle tuvale çizer, dış hatlarını mm çokgen olarak döner.
 * numara: kutu = mürekkep sınırı (rakamlar tabelayı doldursun)
 * satır : kutu = yazı tipinin üst-alt payı (aksanlı/kuyruklu harfler aynı boyda)
 */
function yaziKontur(metin, tipAd, tur, pxMm) {
  if (!metin) return null;
  const anahtar = `${tur}|${tipAd}|${pxMm}|${metin}`;
  if (onbellek.has(anahtar)) return onbellek.get(anahtar);
  const tip = YAZI_TIPI[tipAd];
  const F = tur === "numara" ? 60 : 24; // anma boyu (mm); geometri ölçekler
  const px = tur === "numara" ? Math.max(5, pxMm * 0.8) : pxMm;
  olcer.font = `${tip.agirlik} ${F}px ${tip.aile}`;
  const gen = olcer.measureText(metin).width + F * 0.6;
  const ref = olcer.measureText("İĞÜÖŞÇÂgyşçğ");
  const ust = ref.actualBoundingBoxAscent || F * 0.95;
  const alt = ref.actualBoundingBoxDescent || F * 0.25;
  const taban = (alt - ust) / 2; // yazı kutusu y = 0'a ortalı
  const m = maske(gen, ust + alt + F * 0.3, px, (c) => {
    c.scale(1, -1); // tuval mm'de ters: yazı düz okunsun
    c.font = `${tip.agirlik} ${F}px ${tip.aile}`;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillText(metin, 0, -taban);
  });
  const dong = konturlar(m, 0.025);
  let sonuc = null;
  if (dong.length) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const d of dong) for (const p of d) {
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    }
    sonuc = {
      donguler: dong.map((d) => d.map((p) => [p.x, p.y])),
      kutu: tur === "numara" ? { x0, y0, x1, y1 } : { x0, x1, y0: taban - alt, y1: taban + ust },
    };
  }
  if (onbellek.size > 40) onbellek.clear();
  onbellek.set(anahtar, sonuc);
  return sonuc;
}

// ---------------------------------------------------------------- KONTRAST
function parlaklik(h) {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function kontrast(a, b) {
  const [x, y] = [parlaklik(a), parlaklik(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
function kontrastYaz(P) {
  const kp = hex(P.renkPlaka), ky = hex(P.renkYazi);
  const k = kontrast(kp, ky);
  const ornek = el("kt-ornek");
  ornek.style.background = kp;
  ornek.style.color = ky;
  ornek.textContent = P.numara || "12";
  const metin = k >= 7 ? "Çok iyi okunur: uzaktan ve akşam ışığında da seçilir."
    : k >= 4.5 ? "İyi okunur."
    : k >= 3 ? "Yakından okunur; uzaktan zorlaşır."
    : "Renkler birbirine çok yakın: numara uzaktan seçilmez.";
  el("kt-kontrast").textContent = metin;
  // Öneri: plakaya göre en okunur yazı rengi
  const adaylar = Array.from(el("kt-renk-yazi").options).map((o) => o.value).filter((v) => v !== P.renkPlaka && RENK[v]);
  const en = adaylar.reduce((s, v) => (kontrast(kp, hex(v)) > kontrast(kp, hex(s)) ? v : s), adaylar[0]);
  const b = el("kt-oneri");
  const goster = k < 4.5 && en && kontrast(kp, hex(en)) > k + 1;
  b.hidden = !goster;
  if (goster) {
    b.textContent = `Öneri: ${RENK[en][1].toLocaleLowerCase("tr-TR")} yazı`;
    b.dataset.renk = en;
  }
}
el("kt-oneri").addEventListener("click", () => {
  const v = el("kt-oneri").dataset.renk;
  if (v) alanlariYaz({ "kt-renk-yazi": v });
});

// ---------------------------------------------------------------- SAHNE
await geoHazir();
const S_ = sahneKur({ tuval: el("kt-tuval"), kutu: document.querySelector(".yb-sahne") });
const BAKIS = new THREE.Vector3(-0.12, -0.75, 0.75);
const BAKIS_KAPI = new THREE.Vector3(0, -0.1, 1);
S_.bakis.copy(BAKIS);
const matPlaka = malzeme(0x1d2a52, { roughness: 0.62 });
const matYazi = malzeme(0xf3f1ea, { roughness: 0.5 });

// Kapı / duvar önizlemesi: model grubunun dışında, basılmaz, ölçülmez
const kapiGrup = new THREE.Group();
kapiGrup.name = "kapi-onizleme";
kapiGrup.visible = false;
S_.sahne.add(kapiGrup);
let kapiTur = null;

function ahsapDoku(duvar) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const x = c.getContext("2d");
  x.fillStyle = "#ffffff";
  x.fillRect(0, 0, 512, 512);
  let t = 7;
  const r = () => ((t = (t * 16807) % 2147483647) / 2147483647);
  if (duvar) {
    for (let i = 0; i < 9000; i++) {
      const g = 200 + r() * 55;
      x.fillStyle = `rgba(${g | 0},${g | 0},${g | 0},0.35)`;
      x.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3);
    }
  } else {
    for (let i = 0; i < 140; i++) {
      const g = 150 + r() * 90;
      x.strokeStyle = `rgba(${g | 0},${(g * 0.95) | 0},${(g * 0.9) | 0},${0.15 + r() * 0.25})`;
      x.lineWidth = 0.6 + r() * 2.4;
      x.beginPath();
      const x0 = r() * 512;
      x.moveTo(x0, 0);
      for (let y = 0; y <= 512; y += 32) x.lineTo(x0 + Math.sin(y / 70 + i) * 4 + (r() - 0.5) * 2, y);
      x.stroke();
    }
  }
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  return tx;
}

function kapiKur(tur) {
  if (tur === kapiTur) return;
  kapiTur = tur;
  for (const c of [...kapiGrup.children]) {
    kapiGrup.remove(c);
    c.geometry?.dispose();
    c.material?.map?.dispose();
    c.material?.dispose();
  }
  const K = KAPI[tur];
  if (!K) return;
  const doku = ahsapDoku(!!K.duvar);
  doku.repeat.set(K.duvar ? 4 : 2, K.duvar ? 4 : 5);
  const mat = new THREE.MeshStandardMaterial({ color: K.renk, map: doku, roughness: K.duvar ? 0.95 : 0.7 });
  const kutu = (w, h, d, x, y, z, m = mat) => {
    const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    me.position.set(x, y, z);
    me.receiveShadow = true;
    kapiGrup.add(me);
    return me;
  };
  const Z = -0.4; // kapı yüzü: plakanın arkası (Z = 0) hemen önünde
  if (K.duvar) {
    kutu(2400, 1800, 40, 0, -200, Z - 20);
    return;
  }
  // 900 × 2000 kapı kanadı, plaka göz hizasında; iki pano çıtası ve kol
  kutu(900, 2000, 40, 0, -450, Z - 20);
  const cita = (x0, y0, x1, y1) => {
    const e = 16, h = 3;
    kutu(x1 - x0, e, h, (x0 + x1) / 2, y0 + e / 2, Z + h / 2);
    kutu(x1 - x0, e, h, (x0 + x1) / 2, y1 - e / 2, Z + h / 2);
    kutu(e, y1 - y0 - 2 * e, h, x0 + e / 2, (y0 + y1) / 2, Z + h / 2);
    kutu(e, y1 - y0 - 2 * e, h, x1 - e / 2, (y0 + y1) / 2, Z + h / 2);
  };
  cita(-330, -300, 330, 460);
  cita(-330, -1360, 330, -420);
  const metal = new THREE.MeshStandardMaterial({ color: 0xb9b6ae, metalness: 0.85, roughness: 0.3 });
  const gul = new THREE.Mesh(new THREE.CylinderGeometry(26, 28, 8, 40), metal);
  gul.rotation.x = Math.PI / 2;
  gul.position.set(360, -360, Z + 4);
  gul.castShadow = true;
  kapiGrup.add(gul);
  const kol = kutu(120, 18, 14, 310, -360, Z + 18, metal);
  kol.castShadow = true;
}

// ---------------------------------------------------------------- MODEL
let SON = null;
function kur() {
  const P = oku();
  const yazilar = {
    numara: yaziKontur(P.numara, P.tip, "numara", P.pxMm),
    satirlar: P.bicim === "rakam" ? [] : [P.satir1, P.satir2].filter(Boolean).map((s) => yaziKontur(s, P.tip, "satir", P.pxMm)).filter(Boolean),
  };
  const m = modelKur({
    bicim: P.bicim, W: P.W, H: P.H, T: P.T, cerceve: P.cerceve, cEn: P.cEn, kab: P.kab,
    hiza: P.hiza, simge: P.simge, montaj: P.montaj, delik: P.delik, delikCap: P.delikCap,
    cerceveRenk: P.cerceveRenk, renkPlaka: hex(P.renkPlaka), renkYazi: hex(P.renkYazi), yazilar, yer: P.yer,
  });
  yerEsitle(m.yerlesim);
  const aglar = [];
  const geos = {};
  for (const p of m.parcalar) {
    const gi = G.geometri(THREE, p.man);
    const g = gi.toNonIndexed(); // keskin kenarlar düz gölgelensin
    gi.dispose();
    g.computeVertexNormals();
    geos[p.ad] = g;
    aglar.push(ag(g, p.ad === "plaka" ? matPlaka : matYazi, p.ad === "plaka" ? "plaka" : "yazi"));
  }
  matPlaka.color.set(hex(P.renkPlaka));
  matYazi.color.set(hex(P.renkYazi));
  S_.modeliYaz(aglar);

  // Kapıda gör: düz yatan tabelaya önden bakılır, çevresinde kapı görünür
  kapiKur(P.kapi);
  kapiGrup.visible = P.kapi !== "yok";
  S_.izgara.visible = !VITRIN && P.kapi === "yok";
  const boy = S_.kutu.getSize(new THREE.Vector3());
  if (P.kapi !== "yok") S_.kutu.expandByVector(new THREE.Vector3(boy.x * 0.55, boy.y * 0.55, 0));
  const yeniBakis = P.kapi !== "yok" ? BAKIS_KAPI : BAKIS;
  if (!S_.bakis.equals(yeniBakis)) {
    S_.bakis.copy(yeniBakis);
    S_.elleOynandi = false;
  }

  const olcum = olcumHesap(m.parcalar, YOGUNLUK[P.malzeme], m.bilgi.T);
  // Önceki modelin manifold nesneleri (WASM belleği) bırakılır
  if (SON) for (const p of SON.m.parcalar) p.man.delete();
  SON = { P, m, geos, olcum };
  bilgiYaz();
  if (!S_.elleOynandi) S_.ortala();
  window.__ADJY_KT = {
    hazir: true,
    olcum: { kutleG: olcum.kutleG, sureSaat: olcum.sureSaat },
    olcu: `${m.olcu.x.toFixed(0)} × ${m.olcu.y.toFixed(0)} × ${m.olcu.z.toFixed(1)} mm`,
    yerlesim: () => m.yerlesim,
  };
}

function bilgiYaz() {
  const { P, m, olcum } = SON;
  const b = m.bilgi;
  el("kt-olcu").textContent = `${m.olcu.x.toFixed(0)} × ${m.olcu.y.toFixed(0)} mm · ${m.olcu.z.toFixed(1)} mm kalınlık`;
  const u = el("kt-uyari");
  u.hidden = !b.uyarilar.length;
  u.textContent = b.uyarilar.join(" · ");

  // Okunma uzaklığı: kabaca her 2,5 cm harf boyu için 10 m
  el("kt-okunur").textContent = b.numaraMm
    ? `Numara ${b.numaraMm.toFixed(0)} mm boyunda: yaklaşık ${Math.max(2, Math.round(b.numaraMm / 2.5))} metreden okunur.`
    : "";
  el("kt-bicim-not").textContent = P.bicim === "rakam"
    ? "Tabela numaranın kendi hattında kesilir, arkadan bir bağ plakası rakamları birleştirir. Bu biçimde yalnız numara ve simge basılır."
    : "";
  const rakam = P.bicim === "rakam";
  for (const id of ["kt-satir1-satir", "kt-satir2-satir", "kt-hiza-satir", "kt-cerceve-satir", "kt-cerceve-renk-satir"]) el(id).hidden = rakam;
  el("kt-cerceve-en-satir").hidden = rakam || !P.cerceve;
  el("kt-delik-satir").hidden = P.montaj !== "vida" || rakam;
  el("kt-montaj-not").textContent = {
    vida: `Ø${P.delikCap.toFixed(1).replace(".", ",")} mm havşa başlı vidayla; vida başı yüzeyle bir olur. Vida ve dübel pakete dahil değildir.`,
    bant: "Arkada çift taraflı bant için iki yuva var; 19 mm dış mekân köpük bandı kullanın. Düz ve temiz yüzeylerde.",
    anahtar: `Arkada gizli askı yuvası: kapıya ya da duvara çaktığınız vidanın başına takılır, önden hiçbir şey görünmez. Plaka en az ${ANAHTAR_MIN_T.toFixed(0)} mm kalınlıkta basılır.`,
  }[P.montaj];
  kontrastYaz(P);

  const parca = (ad) => m.parcalar.find((p) => p.ad === ad);
  const den = (p) => (p ? G.denetle(p.man) : null);
  const dp = den(parca("plaka")), dy = den(parca("yazi"));
  const katman = Math.round(b.renkDegisimZ / KAT);
  tabloYaz(el("kt-tablo"), [
    ["Dış ölçü", `${m.olcu.x.toFixed(1)} × ${m.olcu.y.toFixed(1)} × ${m.olcu.z.toFixed(1)} mm`],
    ["Biçim", { dikdortgen: "Dikdörtgen", oval: "Oval", kemer: "Kemer", ev: "Ev", rakam: "Yalnız numara" }[P.bicim]],
    ["Plaka / kabartma", `${b.T.toFixed(1)} mm / ${P.kab.toFixed(1)} mm`],
    ["Renk değişimi", `z = ${b.renkDegisimZ.toFixed(1)} mm (${katman + 1}. katman)`],
    ["Numara / satır", `${b.numaraMm.toFixed(0)} mm / ${b.satirMm.map((h) => h.toFixed(0)).join(", ") || "—"} mm`],
    ["Takma", P.montaj === "vida" ? `${b.delikler.length} × Ø${P.delikCap} havşa` : P.montaj === "bant" ? `bant yuvası ${b.bantCm2.toFixed(0)} cm²` : `${b.anahtarlar.length} gizli askı`],
    ["Plaka", dp ? `${dp.hacimCm3.toFixed(1)} cm³ · ${dp.kapali ? "kapalı" : "AÇIK"} · ${dp.kabuk} kabuk` : "—"],
    ["Yazı", dy ? `${dy.hacimCm3.toFixed(1)} cm³ · ${dy.kapali ? "kapalı" : "AÇIK"} · ${dy.kabuk} parça` : "—"],
    [`Filament (${P.malzeme.toUpperCase()})`, `${olcum.kutleG.toFixed(0)} g`],
    ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
function onEk() {
  const P = SON.P;
  return `KAPI_TABELASI_${dosyaAdi(P.numara || "tabela")}_${P.bicim}_${Math.round(SON.m.olcu.x)}x${Math.round(SON.m.olcu.y)}`;
}
function stlIndir(adlar, ek) {
  if (!SON) return;
  const geos = adlar.map((a) => SON.geos[a]).filter(Boolean);
  if (!geos.length) return;
  // Parçalar baskı yönünde ve aynı orijinde (arka yüz Z = 0, yazı plakanın üstünde)
  indir(stl(geos, `${onEk()} ${ek}`), `${onEk()}_${ek}.stl`, "model/stl");
}
el("kt-stl-plaka").addEventListener("click", () => stlIndir(["plaka"], "plaka"));
el("kt-stl-yazi").addEventListener("click", () => stlIndir(["yazi"], "yazi"));
el("kt-stl-tum").addEventListener("click", () => stlIndir(["plaka", "yazi"], "tum"));
el("kt-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, m, olcum } = SON;
  const b = m.bilgi;
  indir(csv([
    ["Alan", "Deger"],
    ["Bicim", P.bicim], ["Numara", P.numara], ["Satir_1", P.satir1], ["Satir_2", P.satir2],
    ["Yerlesim", P.hiza], ["Yazi_tipi", YAZI_TIPI[P.tip].ad], ["Simge", P.simge],
    ["Olcu_mm", `${m.olcu.x.toFixed(1)} x ${m.olcu.y.toFixed(1)} x ${m.olcu.z.toFixed(1)}`],
    ["Plaka_kalinligi_mm", b.T.toFixed(1)], ["Kabartma_mm", P.kab.toFixed(1)],
    ["Cerceve", P.bicim === "rakam" || !P.cerceve ? "yok" : `${P.cEn} mm, ${P.cerceveRenk === "yazi" ? "yazi rengi" : "plaka rengi"}`],
    ["Numara_yuksekligi_mm", b.numaraMm.toFixed(1)],
    ["Takma", P.montaj], ["Delik_sayisi", P.montaj === "vida" ? b.delikler.length : 0], ["Delik_cap_mm", P.delikCap],
    ["Plaka_rengi", RENK[P.renkPlaka][1]], ["Yazi_rengi", RENK[P.renkYazi][1]],
    ["Renk_degisimi_z_mm", b.renkDegisimZ.toFixed(1)],
    ["Malzeme", P.malzeme.toUpperCase()], ["Kutle_g", olcum.kutleG.toFixed(0)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
    ["Uyarilar", b.uyarilar.join(" / ")],
  ]), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

// ---------------------------------------------------------------- HAZIR TABELALAR
const SIFIR = { "kt-num-x": 0, "kt-num-y": 0, "kt-num-s": 100, "kt-yazi-x": 0, "kt-yazi-y": 0, "kt-yazi-s": 100 };
const HAZIR = {
  klasik: { "kt-bicim": "dikdortgen", "kt-gen": 180, "kt-boy": 120, "kt-numara": "12", "kt-satir1": "Yılmaz Ailesi", "kt-satir2": "", "kt-hiza": "orta", "kt-yazi-tipi": "klasik", "kt-simge": "yok", "kt-cerceve": true, "kt-renk-plaka": "mavi", "kt-renk-yazi": "beyaz", "kt-montaj": "vida", ...SIFIR },
  bahce: { "kt-bicim": "kemer", "kt-gen": 200, "kt-boy": 140, "kt-numara": "7B", "kt-satir1": "Hoş geldiniz", "kt-satir2": "", "kt-hiza": "orta", "kt-yazi-tipi": "yuvarlak", "kt-simge": "yaprak", "kt-cerceve": true, "kt-renk-plaka": "kirmizi", "kt-renk-yazi": "beyaz", "kt-montaj": "vida", ...SIFIR },
  yuva: { "kt-bicim": "ev", "kt-gen": 180, "kt-boy": 170, "kt-numara": "4", "kt-satir1": "Şahin", "kt-satir2": "Yeni yuvamız", "kt-hiza": "orta", "kt-yazi-tipi": "yuvarlak", "kt-simge": "kalp", "kt-cerceve": true, "kt-renk-plaka": "beyaz", "kt-renk-yazi": "kirmizi", "kt-montaj": "anahtar", ...SIFIR },
  modern: { "kt-bicim": "rakam", "kt-gen": 200, "kt-boy": 110, "kt-numara": "27", "kt-yazi-tipi": "modern", "kt-simge": "yok", "kt-renk-plaka": "gri", "kt-renk-yazi": "siyah", "kt-montaj": "vida", ...SIFIR },
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    alanlariYaz(HAZIR[b.dataset.hazir] || {});
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
  });
});

// Gizli askı en az 6 mm plaka ister: seçilince kalınlık alanı da büyür
document.addEventListener("change", (e) => {
  if (e.target.id === "kt-montaj" && e.target.value === "anahtar" && sayi("kt-kalin", 5.2) < ANAHTAR_MIN_T) {
    alanlariYaz({ "kt-kalin": ANAHTAR_MIN_T });
  }
});

let gecikme = null;
formBagla((t) => {
  if (t && ["kt-gen", "kt-boy", "kt-bicim", "kt-kapi"].includes(t.id)) S_.elleOynandi = false;
  clearTimeout(gecikme);
  gecikme = setTimeout(() => S_.yenile?.(), 120);
});
yaziTipleriniBekle(YAZI_TIPI, () => {
  onbellek.clear();
  S_.yenile?.();
});
S_.dongu(kur);
