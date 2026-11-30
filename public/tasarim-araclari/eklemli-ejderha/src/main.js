/* ==========================================================================
   İSİMLİ EKLEMLİ EJDERHA — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te (manifold-3d, DOM'suz); 1–3 sn sürebildiği
   için src/isci.js Web Worker'ında kurulur (Worker yoksa aynı iş bu iş
   parçacığında). Burada: ayarlar, ismin harflerinin tarayıcı yazı tipiyle
   tuvale çizilip kontura çevrilmesi (Türkçe harfler sorunsuz), sahne,
   renkler (yeniden kurmadan), indirme düğmeleri ve köprü durumu.

   Parçalar (her biri ayrı renk atanabilir, aynı orijinde):
     govde  boğumlar, kafa, bacaklar          (renk 1)
     plaka  sırt plakaları ve dikenler        (renk 2; tek renkte 1)
     yazi   isim harfleri, plakaların üstünde (renk 3; iki renkte 1)
     goz    gözler, kafadaki yuvalarda        (renk 3; iki renkte 2)
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, maske, konturlar, stl, indir, csv,
  formBagla, alanlariYaz, tabloYaz, sureYaz, yaziTipleriniBekle, PLA,
} from "../../_adjy/arac-ortak.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  zumrut: 0x1f6b45, yesil: 0x6fae4f, turkuaz: 0x2aa7a0, mavi: 0x4f8fd0, lacivert: 0x1d2a52, mor: 0x5b3f8f,
  kirmizi: 0xb3262e, turuncu: 0xe0742b, sari: 0xe8c547, pembe: 0xe58fb0, beyaz: 0xf3f1ea, gumus: 0xb9bcc2,
  antrasit: 0x3a3c40, siyah: 0x1d1d1f, altin: 0xd2a347, bakir: 0xb8693a, krem: 0xefe6cf,
};
const RENK_AD = {
  zumrut: "Zümrüt", yesil: "Çimen yeşili", turkuaz: "Turkuaz", mavi: "Gök mavisi", lacivert: "Lacivert", mor: "Mor",
  kirmizi: "Kırmızı", turuncu: "Turuncu", sari: "Sarı", pembe: "Pembe", beyaz: "Beyaz", gumus: "Gümüş",
  antrasit: "Antrasit", siyah: "Siyah", altin: "Altın", bakir: "Bakır", krem: "Krem",
};
const TUR_AD = { ejderha: "Ejderha", yilan: "Yılan", kertenkele: "Kertenkele" };
const DIKEN_AD = { yok: "Yok", sivri: "Sivri", yaprak: "Yaprak", yuzgec: "Yüzgeç" };
const DOKU_AD = { duz: "Düz", pul: "Pul", zirh: "Zırh" };
const GOZ_AD = { yarik: "Ejder", yuvarlak: "Yuvarlak", badem: "Badem", uykulu: "Uykulu" };
const DUZEN_AD = { tek: "Tek renk", iki: "İki renk", uc: "Üç renk" };
const DIZILIM_AD = { duz: "düz", C: "yay biçiminde kıvrık", U: "U biçiminde kıvrık", S: "S biçiminde kıvrık" };
const ROL_AD = { govde: "Gövde", plaka: "Sırt plakaları", yazi: "İsim harfleri", goz: "Gözler" };
const YAZI = { aile: '"Baloo 2"', agirlik: 800 };

// Dilimleyiciyle ayarlandı (Anycubic Slicer Next, Kobra S1, 0,2 mm, PLA, tek renk):
//   12,0 cm³ → 10,1 g / 29 dk · 71,2 cm³ → 48,4 g / 119 dk · 192,1 cm³ → 115,8 g / 252 dk
// Küçük gövdelerde duvar payı büyük: basılan oran hacimle azalır.
const dolgu = (cm3) => clamp(0.85 - 0.0692 * Math.log(Math.max(1, cm3)), 0.4, 0.8);
const SAAT_GRAM = 0.036; // ≈ 28 g/sa (ince, çok parçalı; eklem boşlukları)
// Renk değişimi (Slicer Next, Kobra S1; 2026-11-30, 4 kurulum, 34–108 değişim): yazıcının
// yükleme süresi 126 sn + temizleme + kule ≈ 180 sn. Tek renkte temel süre dilimleyiciyle aynı.
const RENK_DEGISIM_DK = 3.0;
const RENK_DEGISIM_G = 0.35;

/** Rolün hangi renkle basıldığı (1 gövde, 2 sırt, 3 vurgu); geometri.js ile aynı kural */
function rolRengi(duzen, rol) {
  if (duzen === "tek") return 1;
  if (duzen === "iki") return rol === "govde" || rol === "yazi" ? 1 : 2;
  return rol === "govde" ? 1 : rol === "plaka" ? 2 : 3;
}

// ---------------------------------------------------------------- PARAMETRE
const sec = (id, izin, yedek) => (izin.includes(el(id).value) ? el(id).value : yedek);
function oku() {
  return {
    ayar: {
      tur: sec("ej-tur", ["ejderha", "yilan", "kertenkele"], "ejderha"),
      N: Math.round(clamp(sayi("ej-bogum", 16), 8, 24)),
      olcek: clamp(sayi("ej-olcek", 100), 80, 130) / 100,
      diken: sec("ej-diken", ["yok", "sivri", "yaprak", "yuzgec"], "sivri"),
      doku: sec("ej-doku", ["duz", "pul", "zirh"], "pul"),
      goz: sec("ej-goz", ["yarik", "yuvarlak", "badem", "uykulu"], "yarik"),
    },
    duzen: sec("ej-renk-duzen", ["tek", "iki", "uc"], "uc"),
    isim: (el("ej-isim").value || "").replace(/\s+/g, " ").trim().slice(0, 12),
    renk: {
      1: RENK[el("ej-renk-govde").value] !== undefined ? el("ej-renk-govde").value : "zumrut",
      2: RENK[el("ej-renk-sirt").value] !== undefined ? el("ej-renk-sirt").value : "altin",
      3: RENK[el("ej-renk-vurgu").value] !== undefined ? el("ej-renk-vurgu").value : "krem",
    },
  };
}

// ---------------------------------------------------------------- HARFLER → KONTUR
/**
 * Her harf tarayıcının yazı tipiyle tuvale çizilir, dış hatları çıkarılır
 * (mm, +Y yukarı, taban çizgisi y = 0, mürekkep x'te ortada). Ölçek
 * önemsiz: geometri.js harfi plakaya sığdırır. Boşluk → null (boş plaka).
 */
const HARF = new Map();
function harfKonturu(ch) {
  if (HARF.has(ch)) return HARF.get(ch);
  const REF = 10;
  const olc = document.createElement("canvas").getContext("2d");
  olc.font = `${YAZI.agirlik} ${REF * 10}px ${YAZI.aile}`;
  const m = olc.measureText(ch);
  const sol = (m.actualBoundingBoxLeft || 0) / 10, sag = (m.actualBoundingBoxRight || m.width) / 10;
  const ust = (m.actualBoundingBoxAscent || REF * 0.75) / 10, alt = (m.actualBoundingBoxDescent || 0) / 10;
  const mk = maske(sol + sag + 2, 2 * Math.max(ust, alt) + 2, 14, (c) => {
    c.font = `${YAZI.agirlik} ${REF}px ${YAZI.aile}`;
    c.scale(1, -1); // tuval mm'de ters; harf düz okunsun
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    c.fillText(ch, (sol - sag) / 2, 0);
  });
  const d = konturlar(mk, 0.015);
  let sonuc = null;
  if (d.length) {
    const poligonlar = d.map((pl) => pl.map((v) => [v.x, v.y]));
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const pl of poligonlar) for (const [x, y] of pl) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    sonuc = { poligonlar, x0, x1, y0, y1 };
  }
  if (HARF.size > 80) HARF.clear();
  HARF.set(ch, sonuc);
  return sonuc;
}
/** İsmin harfleri; hepsi aynı dikey ölçekte (en yüksek şapka ile en derin çengel arası) */
function isimHarfleri(isim) {
  const harfler = [...isim.toLocaleUpperCase("tr-TR")].map((ch) => (ch === " " ? null : harfKonturu(ch)));
  const dolu = harfler.filter(Boolean);
  if (!dolu.length) return [];
  const ref = [Math.min(...dolu.map((h) => h.y0)), Math.max(...dolu.map((h) => h.y1))];
  return harfler.map((h) => (h ? { poligonlar: h.poligonlar, x0: h.x0, x1: h.x1, ref } : null));
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("ej-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.35, -0.85, 0.75);
const MAT = { 1: malzeme(RENK.zumrut, { roughness: 0.42 }), 2: malzeme(RENK.altin, { roughness: 0.34, metalness: 0.05 }), 3: malzeme(RENK.krem, { roughness: 0.5 }) };

function renkleriUygula() {
  if (!SON) return;
  const P = oku();
  for (const i of [1, 2, 3]) MAT[i].color.setHex(RENK[P.renk[i]]);
  for (const mesh of S_.model.children) {
    const rol = mesh.userData.rol;
    if (rol) mesh.material = MAT[rolRengi(P.duzen, rol)];
  }
  S_.kirli = true;
  SON.duzen = P.duzen;
  SON.renk = P.renk;
  olcumHesap();
  bilgiYaz();
}

// ---------------------------------------------------------------- MODEL İŞÇİSİ
let isci = null;
let yedek = null; // Worker yoksa aynı iş bu iş parçacığında
let calisiyor = false, bekleyen = null, kurNo = 0, kuruluyorZaman = null;
const istekler = new Map(); // "tek" istekleri: no → { coz, red }

function isciKur() {
  try {
    isci = new Worker(new URL("./isci.js", import.meta.url), { type: "module" });
    isci.onmessage = (e) => mesaj(e.data);
    isci.onerror = (e) => {
      e.preventDefault?.();
      isci = null;
      calisiyor = false;
      kurIste();
    };
  } catch (e) {
    isci = null;
  }
}
isciKur();

async function yedekCalistir(m) {
  if (!yedek) {
    const [geo, gm] = await Promise.all([import("../../_adjy/geo.js"), import("./geometri.js")]);
    await geo.geoHazir();
    yedek = { gm, son: null, no: 0 };
  }
  const { gm } = yedek;
  try {
    if (m.tur === "kur") {
      const s = gm.modelKur(m.ayar, m.harfler);
      if (yedek.son) gm.birak(yedek.son);
      yedek.son = s;
      yedek.no = m.no;
      const { sonuc } = gm.paketle(s);
      mesaj({ tur: "sonuc", no: m.no, ...sonuc });
    } else if (m.tur === "tek") {
      if (!yedek.son || yedek.no !== m.modelNo) throw new Error("model değişti, yeniden deneyin");
      const u = gm.tekParcaKur(yedek.son);
      const d = gm.diziler([u]);
      u.delete();
      mesaj({ tur: "tek", no: m.no, ...d });
    }
  } catch (err) {
    mesaj({ tur: "hata", istek: m.tur, no: m.no, mesaj: String((err && err.message) || err) });
  }
}
function postala(m) {
  if (isci) isci.postMessage(m);
  else setTimeout(() => yedekCalistir(m), 0);
}

let gidenP = null;
function gonder(P) {
  // kurulurken hazır değil: ölçüm ve görsel betikleri eski modeli okumasın
  if (window.__ADJY_EJ) window.__ADJY_EJ.hazir = false;
  if (calisiyor) {
    bekleyen = P;
    return;
  }
  calisiyor = true;
  gidenP = P;
  const no = ++kurNo;
  clearTimeout(kuruluyorZaman);
  kuruluyorZaman = setTimeout(() => { el("ej-kuruluyor").hidden = false; }, 250);
  postala({ tur: "kur", no, ayar: P.ayar, harfler: P.harfler });
}

function mesaj(m) {
  if (m.tur === "tek" || (m.tur === "hata" && m.istek === "tek")) {
    const b = istekler.get(m.no);
    istekler.delete(m.no);
    if (b) m.tur === "tek" ? b.coz(m) : b.red(new Error(m.mesaj));
    return;
  }
  calisiyor = false;
  if (m.no === kurNo) {
    if (m.tur === "hata") uyariYaz(["Model kurulamadı: " + m.mesaj]);
    else uygula(m, gidenP);
  }
  if (bekleyen) {
    const b = bekleyen;
    bekleyen = null;
    gonder(b);
  } else {
    clearTimeout(kuruluyorZaman);
    el("ej-kuruluyor").hidden = true;
  }
}

let tekNo = 0;
function tekParcaIste() {
  return new Promise((coz, red) => {
    const no = ++tekNo + 1e6;
    istekler.set(no, { coz, red });
    postala({ tur: "tek", no, modelNo: SON.no });
  });
}

/** Ayar değişti: model kurulsun (~120 ms sonra; yazarken her harfte değil) */
let zamanli = null;
function kurIste() {
  clearTimeout(zamanli);
  zamanli = setTimeout(() => {
    const P = oku();
    P.harfler = isimHarfleri(P.isim);
    gonder(P);
  }, 120);
}

// ---------------------------------------------------------------- SONUÇ
let SON = null;

/** Aynı katmanda birden çok renk varsa o katmanda renk değişimi olur */
function renkDegisimi(parcalar, duzen) {
  if (duzen === "tek") return 0;
  const aralik = [];
  for (const p of parcalar) for (const [z0, z1] of p.araliklar) aralik.push({ renk: rolRengi(duzen, p.rol), z0, z1 });
  const enZ = Math.max(...aralik.map((r) => r.z1));
  let n = 0, onceki = null;
  for (let z = 0.1; z < enZ; z += 0.2) {
    const renkler = [...new Set(aralik.filter((r) => r.z0 < z && r.z1 > z).map((r) => r.renk))].sort();
    n += Math.max(0, renkler.length - 1);
    // katman tek renkse ve bir öncekinin son rengi değilse yine bir değişim
    if (onceki && renkler.length === 1 && onceki[onceki.length - 1] !== renkler[0]) n++;
    onceki = renkler;
  }
  return n;
}

function olcumHesap() {
  const cm3 = SON.m.hacim / 1000;
  const net = cm3 * PLA * dolgu(cm3);
  const degisim = renkDegisimi(SON.m.parcalar, SON.duzen);
  SON.degisim = degisim;
  SON.olcum = {
    kutleG: net + degisim * RENK_DEGISIM_G,
    sureSaat: net * SAAT_GRAM + 0.12 + (degisim * RENK_DEGISIM_DK) / 60,
  };
  window.__ADJY_EJ = {
    hazir: true,
    olcum: SON.olcum,
    olcu: SON.olcuYazi,
    boy: `${Math.round(SON.m.bilgi.boyDuz / 10)} cm`,
  };
}

function uygula(m, P) {
  const aglar = [];
  for (const p of m.parcalar) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p.pos, 3));
    g.setIndex(new THREE.BufferAttribute(p.idx, 1));
    let gor = g;
    if (p.nrm) {
      // işçide yumuşatılmış normaller: basamaklı sırt ekranda düzgün eğri görünür
      g.setAttribute("normal", new THREE.BufferAttribute(p.nrm, 3));
    } else {
      gor = toCreasedNormals(g, Math.PI / 5);
      g.dispose();
    }
    const mesh = ag(gor, MAT[rolRengi(P.duzen, p.rol)], ROL_AD[p.rol]);
    mesh.userData.rol = p.rol;
    aglar.push(mesh);
  }
  S_.modeliYaz(aglar);
  const o = m.olcu;
  SON = {
    no: m.no, m, P, duzen: P.duzen, renk: P.renk,
    olcuYazi: `${o.x.toFixed(0)} × ${o.y.toFixed(0)} × ${o.z.toFixed(0)} mm`,
  };
  for (const i of [1, 2, 3]) MAT[i].color.setHex(RENK[P.renk[i]]);
  olcumHesap();
  bilgiYaz();
  if (!S_.elleOynandi) S_.ortala();
}

const virgul = (v, n = 1) => v.toFixed(n).replace(".", ",");
function uyariYaz(l) {
  const u = el("ej-uyari");
  u.hidden = !l.length;
  u.textContent = l.join(" · ");
}

function bilgiYaz() {
  const { m, P, olcum: o } = SON;
  const b = m.bilgi, A = m.A;
  el("ej-olcu").textContent = `${SON.olcuYazi} · açık boyu ${Math.round(b.boyDuz / 10)} cm`;
  uyariYaz(m.uyarilar);

  // Ayar notları
  const bn = el("ej-bogum-not");
  if (b.N < b.Nistenen) {
    bn.textContent = `Bu boyda en çok ${b.N} boğum tablaya sığar; ${b.N} boğumla basılır. Daha çok boğum için boyu küçültün.`;
    bn.classList.add("uyari");
  } else {
    bn.textContent = `${b.N} boğum, açık boyu yaklaşık ${Math.round(b.boyDuz / 10)} cm. Boğum arttıkça hayvan uzar ve daha çok kıvrılır.`;
    bn.classList.remove("uyari");
  }
  el("ej-olcek-not").textContent = b.dizilim === "duz"
    ? "Düz hâliyle tablaya sığıyor."
    : `Tablaya ${DIZILIM_AD[b.dizilim]} basılır; eklemler kutudan çıkınca oynar, düz açılır.`;
  const isimNot = el("ej-isim-not");
  if (P.isim && b.harfSayi < [...P.isim].length) {
    isimNot.textContent = b.harfSayi
      ? `Plakalara ismin ilk ${b.harfSayi} harfi sığıyor. Boğum sayısını ya da boyu artırın.`
      : "Bu boyda plakalar harf için küçük kalıyor: boyu artırın.";
    isimNot.classList.add("uyari");
  } else {
    isimNot.textContent = "Her sırt plakasına bir harf kabartılır; Türkçe harfler olduğu gibi basılır. Boş bırakırsanız plakalarda süs olur.";
    isimNot.classList.remove("uyari");
  }
  const duzen = SON.duzen;
  el("ej-renk-sirt-satir").hidden = duzen === "tek";
  el("ej-renk-vurgu-satir").hidden = duzen !== "uc";
  el("ej-renk-sirt-satir").querySelector(".yb-etiket").textContent = duzen === "iki" ? "Sırt plakaları ve gözler" : "Sırt plakaları";
  el("ej-renk-not").textContent = "";
  for (const [rol, id] of [["plaka", "ej-stl-plaka"], ["yazi", "ej-stl-yazi"], ["goz", "ej-stl-goz"]]) {
    el(id).disabled = !m.parcalar.some((p) => p.rol === rol);
  }

  const satirlar = [
    ["Model", `${TUR_AD[A.tur]}, ${b.N} boğum${b.N < b.Nistenen ? ` (istenen ${b.Nistenen})` : ""}, boy %${Math.round(A.olcek * 100)}`],
    ["Görünüş", `Diken ${DIKEN_AD[A.diken].toLocaleLowerCase("tr-TR")}, doku ${DOKU_AD[A.doku].toLocaleLowerCase("tr-TR")}, göz ${GOZ_AD[A.goz].toLocaleLowerCase("tr-TR")}`],
    ["Baskı ölçüsü", `${virgul(m.olcu.x)} × ${virgul(m.olcu.y)} × ${virgul(m.olcu.z)} mm`],
    ["Dizilim", `${DIZILIM_AD[b.dizilim]}${b.dizilimAci ? `, eklem başına ${b.dizilimAci}°` : ""}; açık boyu ${Math.round(b.boyDuz)} mm`],
    ["Eklem", `dikey pim, iki ucu 45° konik; boşluk ${virgul(b.eklem.bosluk)} mm, hareket ±${b.eklem.aci}°; pim Ø${virgul(Math.min(...b.eklem.pim.map((x) => x.cap)))}–${virgul(Math.max(...b.eklem.pim.map((x) => x.cap)))} mm`],
    ["İsim", P.isim ? `${P.isim.toLocaleUpperCase("tr-TR")} (${b.harfSayi}/${b.isimUzunluk} harf${b.harfBoy ? `, en küçük ${virgul(b.harfBoy)} mm` : ""})` : "yok"],
    ["Renk düzeni", DUZEN_AD[duzen]],
  ];
  for (const p of m.parcalar) {
    const r = rolRengi(duzen, p.rol);
    satirlar.push([ROL_AD[p.rol], `${p.kabuk} kabuk · ${virgul(p.hacim / 1000, 2)} cm³ · renk ${r} (${RENK_AD[SON.renk[r]]})${p.denetim.kapali ? "" : " · AÇIK AĞ"}`]);
  }
  satirlar.push(
    ["Renk değişimi", duzen === "tek" ? "yok" : `${SON.degisim} kez`],
    ["Filament (PLA)", `${virgul(o.kutleG)} g`],
    ["Baskı süresi ≈", sureYaz(o.sureSaat)],
    ["Kurulum", `${b.sure} ms`],
  );
  tabloYaz(el("ej-tablo"), satirlar);
}

// ---------------------------------------------------------------- ÇIKTILAR
function dosyaKoku() {
  const P = SON.P, A = SON.m.A;
  const ad = (P.isim || "isimsiz").toLocaleLowerCase("tr-TR")
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "isimsiz";
  return `EKLEMLI_${A.tur.toUpperCase()}_${ad}_${SON.m.bilgi.N}bogum`;
}
function stlIndir(pos, idx, dosya, baslik) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  indir(stl([g], baslik), dosya, "model/stl");
  g.dispose();
}
const ROL_NO = { govde: 1, plaka: 2, yazi: 3, goz: 4 };
for (const rol of ["govde", "plaka", "yazi", "goz"]) {
  el(`ej-stl-${rol}`).addEventListener("click", () => {
    if (!SON) return;
    const p = SON.m.parcalar.find((x) => x.rol === rol);
    if (!p) return;
    const r = rolRengi(SON.duzen, rol);
    stlIndir(p.pos, p.idx, `${dosyaKoku()}_${ROL_NO[rol]}_${rol}_renk${r}-${SON.renk[r]}.stl`, `${dosyaKoku()} ${rol}`);
  });
}
el("ej-stl-tek").addEventListener("click", async () => {
  if (!SON) return;
  const d = el("ej-stl-tek");
  d.disabled = true;
  try {
    const t = await tekParcaIste();
    stlIndir(t.pos, t.idx, `${dosyaKoku()}_tek_parca.stl`, `${dosyaKoku()} tek renk`);
  } catch (e) {
    uyariYaz(["Tek parça dosyası hazırlanamadı: " + e.message]);
  } finally {
    d.disabled = false;
  }
});
el("ej-csv").addEventListener("click", () => {
  if (!SON) return;
  const { m, P, olcum: o } = SON;
  const b = m.bilgi, A = m.A;
  indir(csv([
    ["Alan", "Deger"],
    ["Tur", TUR_AD[A.tur]], ["Bogum", b.N], ["Bogum_istenen", b.Nistenen], ["Boy_yuzde", Math.round(A.olcek * 100)],
    ["Diken", DIKEN_AD[A.diken]], ["Doku", DOKU_AD[A.doku]], ["Goz", GOZ_AD[A.goz]],
    ["Isim", P.isim], ["Isim_basilan_harf", b.harfSayi], ["Harf_en_kucuk_mm", b.harfBoy.toFixed(1)],
    ["Olcu_mm", `${m.olcu.x.toFixed(1)} x ${m.olcu.y.toFixed(1)} x ${m.olcu.z.toFixed(1)}`],
    ["Acik_boy_mm", b.boyDuz.toFixed(0)], ["Dizilim", `${b.dizilim}${b.dizilimAci ? " " + b.dizilimAci + " derece" : ""}`],
    ["Eklem_bosluk_mm", b.eklem.bosluk], ["Eklem_hareket_derece", b.eklem.aci],
    ["Renk_duzeni", DUZEN_AD[SON.duzen]],
    ...m.parcalar.map((p) => [`Parca_${p.rol}`, `renk ${rolRengi(SON.duzen, p.rol)} ${RENK_AD[SON.renk[rolRengi(SON.duzen, p.rol)]]}, ${p.kabuk} kabuk, ${(p.hacim / 1000).toFixed(2)} cm3`]),
    ["Renk_degisimi", SON.degisim], ["Kutle_g_PLA", o.kutleG.toFixed(1)], ["Sure_sa", o.sureSaat.toFixed(2)],
  ]), `${dosyaKoku()}_bilgi.csv`, "text/csv;charset=utf-8");
});

// ---------------------------------------------------------------- HAZIR MODELLER
const HAZIR = {
  zumrut: { "ej-tur": "ejderha", "ej-bogum": 16, "ej-olcek": 100, "ej-diken": "sivri", "ej-doku": "pul", "ej-goz": "yarik", "ej-isim": "Defne", "ej-renk-duzen": "uc", "ej-renk-govde": "zumrut", "ej-renk-sirt": "altin", "ej-renk-vurgu": "krem" },
  ates: { "ej-tur": "ejderha", "ej-bogum": 20, "ej-olcek": 110, "ej-diken": "yuzgec", "ej-doku": "zirh", "ej-goz": "badem", "ej-isim": "Çağan", "ej-renk-duzen": "uc", "ej-renk-govde": "kirmizi", "ej-renk-sirt": "siyah", "ej-renk-vurgu": "altin" },
  yilan: { "ej-tur": "yilan", "ej-bogum": 22, "ej-olcek": 100, "ej-diken": "yok", "ej-doku": "pul", "ej-goz": "yuvarlak", "ej-isim": "Şimşek", "ej-renk-duzen": "iki", "ej-renk-govde": "mor", "ej-renk-sirt": "gumus", "ej-renk-vurgu": "krem" },
  kertenkele: { "ej-tur": "kertenkele", "ej-bogum": 14, "ej-olcek": 100, "ej-diken": "yaprak", "ej-doku": "pul", "ej-goz": "uykulu", "ej-isim": "İpek", "ej-renk-duzen": "iki", "ej-renk-govde": "turkuaz", "ej-renk-sirt": "sari", "ej-renk-vurgu": "krem" },
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    alanlariYaz(HAZIR[b.dataset.hazir] || {});
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
    S_.elleOynandi = false;
  });
});

function sayac() {
  el("ej-isim-sayac").textContent = `${el("ej-isim").value.length}/12`;
}

const RENK_ALANI = ["ej-renk-duzen", "ej-renk-govde", "ej-renk-sirt", "ej-renk-vurgu"];
formBagla((t) => {
  if (!t || !t.id) return;
  if (t.id === "ej-isim") sayac();
  if (t.closest && !t.closest("[data-hazir]") && !RENK_ALANI.includes(t.id)) {
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.remove("on"));
  }
  if (RENK_ALANI.includes(t.id)) {
    renkleriUygula(); // geometri değişmez
    return;
  }
  if (["ej-tur", "ej-bogum", "ej-olcek"].includes(t.id)) S_.elleOynandi = false;
  kurIste();
});
sayac();

// Kare döngüsü yalnız çizer; model işçide, ayar değişince kurulur
S_.dongu(() => {});
kurIste();
// Yazı tipi inince harfler yeniden çıkarılsın (ilk anda yedek yazı tipi olabilir)
yaziTipleriniBekle({ harf: YAZI }, () => {
  HARF.clear();
  kurIste();
});
