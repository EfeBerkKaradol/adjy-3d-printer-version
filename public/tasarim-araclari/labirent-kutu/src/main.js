/* ==========================================================================
   LABİRENTLİ HEDİYE KUTUSU — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te (manifold-3d, DOM'suz) ve src/isci.js
   üzerinden ayrı iş parçacığında kurulur (labirent oyuğu yüzlerce parçanın
   birleşimi; sayfa donmasın). Burada:
     - kapak yazısı tarayıcı yazı tipiyle tuvale çizilip kontura çevrilir
       (Türkçe harfler), işçiye çokgen olarak gider;
     - parçalar renklerine göre "model" grubuna konur: açık görünümde yan
       yana (labirent görünsün), kapalı görünümde montajlı (pim cebinde);
     - labirent numarası (tohum) durumda saklanır: atölye aynısını kurar;
     - atölye tablosu, STL (baskı yönünde) ve CSV.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi,
  formBagla, alanlariYaz, tabloYaz, sureYaz, maske, konturlar, yaziTipleriniBekle,
} from "../../_adjy/arac-ortak.js";
import { toCreasedNormals } from "../../_adjy/kirisik.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  beyaz: ["#f2f0ea", "Beyaz"], krem: ["#e9dfc8", "Krem"], adacayi: ["#a9b89a", "Adaçayı yeşili"],
  orman: ["#2f4a3a", "Orman yeşili"], pembe: ["#e8a9b5", "Pudra pembe"], mavi: ["#2a6fd6", "Mavi"],
  lacivert: ["#1f2b4d", "Lacivert"], hardal: ["#d9a441", "Hardal"], bakir: ["#a8602f", "Bakır"],
  bordo: ["#6e1f2a", "Bordo"], antrasit: ["#3a3c40", "Antrasit"], siyah: ["#1d1d1f", "Siyah"],
  gri: ["#9b9d9e", "Gri"], kirmizi: ["#c8242b", "Kırmızı"], mor: ["#6d4aa8", "Mor"], sari: ["#f2c21a", "Sarı"],
};
const hex = (ad) => (RENK[ad] || RENK.krem)[0];
const YAZI_TIPI = {
  // kalin: harf çevresine çizilen kalem (24 mm anma boyunda); küçük not
  // satırında da en ince çizgi 0,8 mm'nin altına inmesin
  yuvarlak: { aile: '"Baloo 2"', agirlik: 800, ad: "Yuvarlak", kalin: 0.9 },
  elyazisi: { aile: '"Pacifico"', agirlik: 400, ad: "El yazısı", kalin: 1.8 },
  modern: { aile: '"Geist"', agirlik: 800, ad: "Modern", kalin: 0.9 },
};
const ZORLUK_AD = { kolay: "Kolay", orta: "Orta", zor: "Zor" };
const DOKU_AD = { duz: "Düz", tirtil: "Tırtıl", dalga: "Dalga" };
const PARCA_AD = { govde: "Gövde", kapak: "Kapak", yazi: "Kapak yazısı", ic: "İç kutu" };

// ---------------------------------------------------------------- AYARLAR
function tohumOku() {
  const v = parseInt(String(el("lk-tohum").value).replace(/\D/g, ""), 10);
  return Number.isFinite(v) && v > 0 ? v % 1000000 || 1 : 1;
}
function oku() {
  const sec = (id, liste, yedek) => (liste.includes(el(id).value) ? el(id).value : yedek);
  const metin = (id, n) => (el(id).value || "").replace(/\s+/g, " ").trim().slice(0, n);
  return {
    zorluk: sec("lk-zorluk", ["kolay", "orta", "zor"], "kolay"),
    katman: el("lk-katman").value === "2" ? 2 : 1,
    tohum: tohumOku(),
    cap: clamp(sayi("lk-cap", 40), 30, 80),
    yuk: clamp(sayi("lk-yuk", 82), 40, 110),
    isim: metin("lk-isim", 14),
    not: metin("lk-not", 24),
    // 2B yerleşim: kapak yazısının kaydırması (mm) ve boyu (sığan boya göre %)
    yer: { x: sayi("lk-yazi-x", 0), y: sayi("lk-yazi-y", 0), s: clamp(sayi("lk-yazi-s", 100), 30, 300) / 100 },
    tip: YAZI_TIPI[el("lk-yazi-tipi").value] ? el("lk-yazi-tipi").value : "yuvarlak",
    doku: sec("lk-doku", ["duz", "tirtil", "dalga"], "dalga"),
    renkGovde: RENK[el("lk-renk-govde").value] ? el("lk-renk-govde").value : "orman",
    renkKapak: RENK[el("lk-renk-kapak").value] ? el("lk-renk-kapak").value : "krem",
    renkYazi: RENK[el("lk-renk-yazi").value] ? el("lk-renk-yazi").value : "bakir",
    gorunum: el("lk-gorunum").value === "kapali" ? "kapali" : "acik",
    malzeme: el("lk-malzeme").value === "petg" ? "petg" : "pla",
    cozum: !!el("lk-cozum").checked,
  };
}

// ---------------------------------------------------------------- YAZI → KONTUR
const onbellek = new Map();
const olcer = document.createElement("canvas").getContext("2d");

/**
 * Metni tarayıcı yazı tipiyle tuvale çizer, dış hatlarını mm çokgen olarak
 * döner. Kutu = yazı tipinin üst-alt payı (aksanlı harfler aynı boyda).
 * İnce çizgiler kalınlaşsın diye harflerin çevresi de çizilir.
 */
function yaziKontur(metin, tipAd) {
  if (!metin) return null;
  const anahtar = `${tipAd}|${metin}`;
  if (onbellek.has(anahtar)) return onbellek.get(anahtar);
  const tip = YAZI_TIPI[tipAd];
  const F = 24;
  olcer.font = `${tip.agirlik} ${F}px ${tip.aile}`;
  const gen = olcer.measureText(metin).width + F * 0.8;
  const ref = olcer.measureText("İĞÜÖŞÇÂgyşçğ");
  const ust = ref.actualBoundingBoxAscent || F * 0.95;
  const alt = ref.actualBoundingBoxDescent || F * 0.25;
  const taban = (alt - ust) / 2;
  const m = maske(gen, ust + alt + F * 0.4, 9, (c) => {
    c.scale(1, -1);
    c.font = `${tip.agirlik} ${F}px ${tip.aile}`;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillText(metin, 0, -taban);
    c.lineJoin = "round";
    c.lineWidth = tip.kalin;
    c.strokeText(metin, 0, -taban);
  });
  const dong = konturlar(m, 0.025);
  let sonuc = null;
  if (dong.length) {
    let x0 = Infinity, x1 = -Infinity;
    for (const d of dong) for (const p of d) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); }
    sonuc = {
      donguler: dong.map((d) => d.map((p) => [p.x, p.y])),
      kutu: { x0, x1, y0: taban - alt, y1: taban + ust },
    };
  }
  if (onbellek.size > 40) onbellek.clear();
  onbellek.set(anahtar, sonuc);
  return sonuc;
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("lk-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.18, -0.92, 0.62);
const MAT = {
  govde: malzeme(0x2f4a3a, { roughness: 0.58 }),
  kapak: malzeme(0xe9dfc8, { roughness: 0.55 }),
  yazi: malzeme(0xa8602f, { roughness: 0.45 }),
};
const cozumGrup = new THREE.Group();
cozumGrup.name = "baglam-cozum";
S_.sahne.add(cozumGrup);

// ---------------------------------------------------------------- MODEL İŞÇİSİ
let isci = null;
let calisiyor = false, bekleyen = null, kurNo = 0, kuruluyorZaman = null, sonGiden = null;
let yedek = null; // Worker yoksa aynı iş bu iş parçacığında

try {
  isci = new Worker(new URL("./isci.js", import.meta.url), { type: "module" });
  isci.onmessage = (e) => sonucGeldi(e.data);
  isci.onerror = (e) => {
    e.preventDefault?.();
    isci = null;
    calisiyor = false;
    kurIste();
  };
} catch (e) {
  isci = null;
}

async function yedekKur(a, no) {
  if (!yedek) {
    const [geo, gm] = await Promise.all([import("../../_adjy/geo.js"), import("./geometri.js")]);
    await geo.geoHazir();
    yedek = { gm, onb: {}, gonderilen: {} };
  }
  try {
    const { sonuc } = yedek.gm.paketle(yedek.gm.modelKur(a, yedek.onb), yedek.gonderilen);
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
  const no = ++kurNo;
  sonGiden = no;
  clearTimeout(kuruluyorZaman);
  kuruluyorZaman = setTimeout(() => { el("lk-kuruluyor").hidden = false; }, 250);
  if (isci) isci.postMessage({ tur: "kur", no, ayarlar: a });
  else setTimeout(() => yedekKur(a, no), 0);
}

let SON = null;
let gorunumP = null;
const GEO = {}; // ad → baskı yönündeki ekran ağı

function sonucGeldi(m) {
  calisiyor = false;
  if (m.tur === "hata") uyariYaz("Model kurulamadı: " + m.mesaj);
  else uygula(m);
  if (bekleyen) {
    const b = bekleyen;
    bekleyen = null;
    gonder(b);
  } else {
    clearTimeout(kuruluyorZaman);
    el("lk-kuruluyor").hidden = true;
    if (window.__ADJY_LK) window.__ADJY_LK.hazir = m.tur === "sonuc";
  }
}

/** Ayar değişti: model kurulsun (dongu ~24 ms toplar) */
function kurIste() {
  const P = oku();
  const satirlar = [P.isim, P.not].filter(Boolean).map((s) => yaziKontur(s, P.tip)).filter(Boolean);
  const ayar = {
    zorluk: P.zorluk, tohum: P.tohum, cap: P.cap, yuk: P.yuk, katman: P.katman, doku: P.doku,
    yazi: { anahtar: `${P.tip}|${P.isim}|${P.not}|${satirlar.length}|${P.yer.x}|${P.yer.y}|${P.yer.s}`, satirlar, yer: P.yer },
  };
  if (window.__ADJY_LK) window.__ADJY_LK.hazir = false;
  gonder(ayar);
}

// ---------------------------------------------------------------- SONUÇ
function geometriYap(p) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(p.pos, 3));
  g.setIndex(new THREE.BufferAttribute(p.idx, 1));
  const c = toCreasedNormals(g, Math.PI / 5); // keskin kenarlar keskin, yuvarlaklar yumuşak
  g.dispose();
  c.computeBoundingBox();
  return c;
}

function uygula(m) {
  for (const p of m.parcalar) {
    if (p.ayni && GEO[p.ad]) continue;
    if (!p.pos) continue;
    GEO[p.ad]?.geo.dispose();
    GEO[p.ad] = { geo: geometriYap(p), denetim: p.denetim };
  }
  for (const ad of Object.keys(GEO)) {
    if (!m.parcalar.some((p) => p.ad === ad)) {
      GEO[ad].geo.dispose();
      delete GEO[ad];
    }
  }
  SON = { ...m, denetim: Object.fromEntries(m.parcalar.map((p) => [p.ad, GEO[p.ad]?.denetim])) };
  sahneYaz();
  bilgiYaz();
  const o = olcum();
  yerEsitle(m.bilgi.yaziYer);
  window.__ADJY_LK = {
    yerlesim: () => yerlesimVer(SON),
    hazir: !bekleyen,
    olcum: { kutleG: o.kutleG, sureSaat: o.sureSaat },
    olcu: `Ø${m.olcu.x.toFixed(0)} × ${m.olcu.z.toFixed(0)} mm`,
    labirent: `No ${m.P.tohum} · ${ZORLUK_AD[m.P.zorluk].toLocaleLowerCase("tr-TR")} · ${m.labirentler.map((L) => L.cozumAdim).join(" + ")} adım`,
  };
}

// ---------------------------------------------------------------- 2B YERLEŞİM
/** Düzenleyicinin alanları etkin (sığdırılmış) değerle eşitlenir; olay tetiklenmez */
function yerEsitle(y) {
  if (!y || !y.kutu) return;
  for (const [id, v] of [["lk-yazi-x", +y.x.toFixed(1)], ["lk-yazi-y", +y.y.toFixed(1)], ["lk-yazi-s", Math.round(y.s * 1000) / 10]]) {
    if (Math.abs(sayi(id, 0) - v) > 0.051) el(id).value = String(v);
  }
}
/** 2B düzenleyici için kapağın üstü (mm, kapak ortası orijin, +Y yukarı) */
function yerlesimVer(son) {
  const y = son && son.bilgi.yaziYer;
  if (!y) return null;
  const kontur = [];
  for (let i = 0; i < 64; i++) kontur.push([y.r * Math.cos((i / 64) * 2 * Math.PI), y.r * Math.sin((i / 64) * 2 * Math.PI)]);
  return { w: 2 * y.r, h: 2 * y.r, kontur, ogeler: y.kutu ? { yazi: { kutu: y.kutu } } : {} };
}

const olcum = () => {
  const P = oku();
  return P.malzeme === "petg" ? SON.olcumPetg : SON.olcum;
};

/** Parçaları görünüme göre yerleştirir (geometri değişmeden) */
function sahneYaz() {
  if (!SON) return;
  const P = oku();
  const { yerlesim: y, bilgi: b } = SON;
  MAT.govde.color.set(hex(P.renkGovde));
  MAT.kapak.color.set(hex(P.renkKapak));
  MAT.yazi.color.set(hex(P.renkYazi));
  const derece = THREE.MathUtils.degToRad;
  const iki = SON.P.katman === 2;
  // Açıkta labirentin ağzı kameraya baksın; kapalıda kapak yazısı düz okunsun
  const rotG = P.gorunum === "kapali" ? -y.kapakAci : -90 - y.girisAci;
  const yer = {};
  if (P.gorunum === "kapali") {
    yer.govde = { x: 0, z: 0, rz: rotG };
    yer.kapak = { x: 0, z: y.kapakZ, rz: rotG + y.kapakAci };
    if (iki) yer.ic = { x: 0, z: y.icZ + y.icYuk, rz: rotG + y.icAci, ters: true };
  } else {
    const ara = 16;
    const gen = [b.Rko * 2, iki ? b.Rh * 2 : 0, b.Rko * 2];
    const top = gen.reduce((s, v) => s + v, 0) + ara * (iki ? 2 : 1);
    let x = -top / 2;
    const merkez = (w) => { const c = x + w / 2; x += w + ara; return c; };
    yer.govde = { x: merkez(gen[0]), z: 0, rz: rotG };
    if (iki) yer.ic = { x: merkez(gen[1]), z: y.icYuk, rz: -90 - y.girisAci2, ters: true };
    yer.kapak = { x: merkez(gen[2]), z: 0, rz: 0 };
  }
  yer.yazi = yer.kapak;
  const aglar = [];
  for (const p of SON.parcalar) {
    const g = GEO[p.ad];
    const t = yer[p.ad];
    if (!g || !t) continue;
    const mesh = ag(g.geo, p.ad === "govde" ? MAT.govde : p.ad === "yazi" ? MAT.yazi : MAT.kapak, p.ad);
    mesh.rotation.order = "ZYX";
    mesh.rotation.set(t.ters ? Math.PI : 0, 0, derece(t.rz));
    mesh.position.set(t.x, 0, t.z);
    aglar.push(mesh);
  }
  // modeliYaz eski ağların geometrisini atıyor: GEO'daki ağlar paylaşıldığından önce ayır
  for (const c of [...S_.model.children]) S_.model.remove(c);
  S_.modeliYaz(aglar);
  cozumCiz(P, yer);
  if (gorunumP !== P.gorunum || !S_.elleOynandi) {
    gorunumP = P.gorunum;
    S_.elleOynandi = false;
    S_.ortala();
  }
}

/** Atölye: çözüm yolu (basılmaz; model grubunun dışında) */
function cozumCiz(P, yer) {
  for (const c of [...cozumGrup.children]) {
    cozumGrup.remove(c);
    c.geometry.dispose();
    c.material.dispose();
  }
  if (!P.cozum || !SON) return;
  SON.labirentler.forEach((L, i) => {
    const t = i === 0 ? yer.govde : yer.ic;
    if (!t) return;
    const r = L.R - 1.0;
    const pt = [];
    const n = L.Nc;
    let aOnce = null;
    for (const h of L.yol) {
      let a = ((h % n) / n) * 360;
      if (aOnce !== null) {
        while (a - aOnce > 180) a -= 360;
        while (aOnce - a > 180) a += 360;
      }
      const z = L.satirZ[Math.floor(h / n)];
      if (aOnce !== null) {
        const zOnce = pt[pt.length - 1].z;
        for (let k = 1; k <= 8; k++) {
          const ak = THREE.MathUtils.degToRad(aOnce + ((a - aOnce) * k) / 8);
          pt.push(new THREE.Vector3(r * Math.cos(ak), r * Math.sin(ak), zOnce + ((z - zOnce) * k) / 8));
        }
      } else {
        const ak = THREE.MathUtils.degToRad(a);
        pt.push(new THREE.Vector3(r * Math.cos(ak), r * Math.sin(ak), z));
      }
      aOnce = a;
    }
    const cizgi = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pt), new THREE.LineBasicMaterial({ color: 0xff3d00, depthTest: false }));
    cizgi.name = "baglam-cozum-cizgi";
    cizgi.renderOrder = 5;
    cizgi.rotation.z = THREE.MathUtils.degToRad(t.rz);
    // İç kutu: çizgi kullanım yönündeki (yerel) koordinatta
    cizgi.position.set(t.x, 0, i === 0 ? 0 : t.ters ? t.z - SON.yerlesim.icYuk : t.z);
    cozumGrup.add(cizgi);
  });
}

function uyariYaz(s) {
  const u = el("lk-uyari");
  u.hidden = !s;
  u.textContent = s || "";
}

function bilgiYaz() {
  if (!SON) return;
  const P = oku();
  const { bilgi: b, labirentler: Ls, olcu } = SON;
  const o = olcum();
  const iki = SON.P.katman === 2;
  el("lk-olcu").textContent = `Ø${olcu.x.toFixed(0)} × ${olcu.z.toFixed(0)} mm · iç Ø${b.icCap} × ${b.icYuk.toFixed(0)} mm`;
  uyariYaz(b.uyarilar.join(" · "));
  const L = Ls[0];
  el("lk-ozet").innerHTML = "";
  const kutu = (deger, ad) => {
    const d = document.createElement("div");
    const v = document.createElement("b");
    v.textContent = deger;
    const s = document.createElement("small");
    s.textContent = ad;
    d.append(v, s);
    el("lk-ozet").append(d);
  };
  kutu(Ls.map((x) => `${x.Nc}×${x.Nr}`).join(" + "), "hücre");
  kutu(Ls.map((x) => x.cozumAdim).join(" + "), "adımda çıkar");
  kutu(Ls.map((x) => x.cikmaz).join(" + "), "çıkmaz sokak");
  el("lk-katman-not").textContent = iki
    ? "Kapağı açınca ikinci bir kapak çıkar: gövdenin içindeki iç kutunun kendi labirenti var. Hediye iç kutunun altında."
    : "Kapak gövdedeki labirentte yürür; en altta tık diye oturur.";
  el("lk-stl-ic").hidden = !iki;
  document.querySelectorAll("[data-olcu]").forEach((x) => {
    const h = OLCU[x.dataset.olcu];
    x.classList.toggle("on", h && h.cap === P.cap && h.yuk === P.yuk);
  });

  const satirlar = [
    ["Dış ölçü", `Ø${olcu.x.toFixed(1)} × ${olcu.z.toFixed(1)} mm`],
    ["İç boşluk", `Ø${b.icCap} × ${b.icYuk.toFixed(1)} mm`],
    ["Labirent no / zorluk", `${SON.P.tohum} / ${ZORLUK_AD[SON.P.zorluk]}`],
  ];
  for (const x of Ls) {
    satirlar.push([x.ad, `${x.Nc}×${x.Nr} · adım ${((2 * Math.PI * x.R) / x.Nc).toFixed(1)}×${x.pz.toFixed(1)} · çözüm ${x.cozumAdim} adım (${x.cozumMm.toFixed(0)} mm) · çıkmaz ${x.cikmaz}`]);
  }
  satirlar.push(
    ["Pim / oluk", `Ø${b.pim.cap.toFixed(2)} uç, yatay boşluk 0,45 · oluk 2,0 derin, 5,6 ağız`],
    ["Kapak–gövde", `çapta 0,55 mm · tık cebi 2 mm`],
  );
  for (const p of SON.parcalar) {
    const d = SON.denetim[p.ad];
    const k = p.kutu;
    const boy = [0, 1, 2].map((i) => (k.max[i] - k.min[i]).toFixed(0)).join("×");
    const renk = RENK[p.ad === "govde" ? P.renkGovde : p.ad === "yazi" ? P.renkYazi : P.renkKapak][1];
    satirlar.push([PARCA_AD[p.ad], `${boy} mm · ${p.hacimCm3.toFixed(1)} cm³ · ~${(o.parca[p.ad] || 0).toFixed(0)} g · ${d ? (d.kapali ? "kapalı" : "AÇIK") + " " + d.kabuk + " kabuk" : ""} · ${renk}`]);
  }
  satirlar.push(
    [`Filament (${P.malzeme.toUpperCase()})`, `${o.kutleG.toFixed(0)} g`],
    ["Baskı süresi ≈", sureYaz(o.sureSaat)],
  );
  tabloYaz(el("lk-tablo"), satirlar);
}

// ---------------------------------------------------------------- ÇIKTILAR
function onEk() {
  const P = SON.P;
  return `LABIRENT_KUTU_${P.tohum}_${P.zorluk}_${P.katman}kat_D${P.cap}xH${P.yuk}`;
}
function stlIndir(adlar, ek) {
  if (!SON) return;
  const geos = adlar.map((a) => GEO[a]?.geo).filter(Boolean);
  if (!geos.length) return;
  indir(stl(geos, `${onEk()} ${ek}`), `${onEk()}_${ek}.stl`, "model/stl");
}
el("lk-stl-govde").addEventListener("click", () => stlIndir(["govde"], "govde"));
el("lk-stl-kapak").addEventListener("click", () => stlIndir(["kapak"], "kapak"));
el("lk-stl-yazi").addEventListener("click", () => stlIndir(["yazi"], "kapak-yazi"));
el("lk-stl-ic").addEventListener("click", () => stlIndir(["ic"], "ic-kutu"));
el("lk-stl-tum").addEventListener("click", () => {
  if (!SON) return;
  // Baskı yönünde, yan yana; kapak ve yazısı aynı yerde (tek nesne, iki renk)
  const b = SON.bilgi;
  const sira = [["govde", b.Rko], ["kapak", b.Rko], ["ic", b.Rh || 0]];
  const geos = [];
  let x = 0;
  for (const [ad, r] of sira) {
    if (!GEO[ad]) continue;
    const kaydir = (g) => { const c = g.clone(); c.translate(x + r, 0, 0); return c; };
    geos.push(kaydir(GEO[ad].geo));
    if (ad === "kapak" && GEO.yazi) geos.push(kaydir(GEO.yazi.geo));
    x += 2 * r + 8;
  }
  indir(stl(geos, `${onEk()} tum`), `${onEk()}_tum.stl`, "model/stl");
  geos.forEach((g) => g.dispose());
});
el("lk-csv").addEventListener("click", () => {
  if (!SON) return;
  const P = oku();
  const { bilgi: b, labirentler: Ls, olcu } = SON;
  const o = olcum();
  const sat = [
    ["Alan", "Deger"],
    ["Labirent_tohumu", SON.P.tohum], ["Zorluk", ZORLUK_AD[SON.P.zorluk]], ["Kat", SON.P.katman],
  ];
  Ls.forEach((L, i) => {
    const k = i ? "Ic_labirent" : "Dis_labirent";
    sat.push(
      [`${k}_izgara`, `${L.Nc} x ${L.Nr}`],
      [`${k}_hucre_adimi_mm`, `${((2 * Math.PI * L.R) / L.Nc).toFixed(2)} x ${L.pz.toFixed(2)}`],
      [`${k}_cozum_yolu_adim`, L.cozumAdim],
      [`${k}_cozum_yolu_mm`, L.cozumMm.toFixed(0)],
      [`${k}_cikmaz_sokak`, L.cikmaz],
      [`${k}_cikmaz_orani`, (L.cikmazOrani * 100).toFixed(0) + "%"],
    );
  });
  sat.push(
    ["Dis_olcu_mm", `D${olcu.x.toFixed(1)} x ${olcu.z.toFixed(1)}`],
    ["Ic_bosluk_mm", `D${b.icCap} x ${b.icYuk.toFixed(1)}`],
    ["Isim", P.isim], ["Not", P.not], ["Yazi_tipi", YAZI_TIPI[P.tip].ad], ["Yazi_boyu_mm", (b.yaziBoy || []).map((h) => h.toFixed(1)).join(" / ")],
    ["Kapak_dokusu", DOKU_AD[SON.P.doku]],
    ["Govde_rengi", RENK[P.renkGovde][1]], ["Kapak_rengi", RENK[P.renkKapak][1]], ["Yazi_rengi", RENK[P.renkYazi][1]],
    ["Pim_oluk_yatay_bosluk_mm", "0.45"], ["Kapak_govde_capta_bosluk_mm", "0.55"], ["Tik_cebi_mm", "2.0"],
    ["Parcalar", SON.parcalar.map((p) => PARCA_AD[p.ad]).join(" / ")],
    ["Malzeme", P.malzeme.toUpperCase()], ["Kutle_g", o.kutleG.toFixed(0)], ["Sure_sa", o.sureSaat.toFixed(2)],
    ["Uyarilar", b.uyarilar.join(" / ")],
  );
  indir(csv(sat), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

// ---------------------------------------------------------------- HAZIR KUTULAR
const OLCU = { yuzuk: { cap: 40, yuk: 40 }, para: { cap: 40, yuk: 82 }, kart: { cap: 57, yuk: 88 } };
const HAZIR = {
  para: { "lk-zorluk": "kolay", "lk-katman": "1", "lk-cap": 40, "lk-yuk": 82, "lk-isim": "İyi ki doğdun", "lk-not": "", "lk-yazi-tipi": "yuvarlak", "lk-doku": "dalga", "lk-renk-govde": "mavi", "lk-renk-kapak": "siyah", "lk-renk-yazi": "beyaz", "lk-tohum": "4821" },
  kart: { "lk-zorluk": "orta", "lk-katman": "1", "lk-cap": 57, "lk-yuk": 88, "lk-isim": "Elif", "lk-not": "Mutlu yıllar", "lk-yazi-tipi": "elyazisi", "lk-doku": "tirtil", "lk-renk-govde": "siyah", "lk-renk-kapak": "gri", "lk-renk-yazi": "sari", "lk-tohum": "2026" },
  yuzuk: { "lk-zorluk": "orta", "lk-katman": "1", "lk-cap": 40, "lk-yuk": 40, "lk-isim": "Evet mi?", "lk-not": "", "lk-yazi-tipi": "elyazisi", "lk-doku": "duz", "lk-renk-govde": "kirmizi", "lk-renk-kapak": "mor", "lk-renk-yazi": "beyaz", "lk-tohum": "1402" },
  usta: { "lk-zorluk": "zor", "lk-katman": "2", "lk-cap": 45, "lk-yuk": 60, "lk-isim": "Sabır", "lk-not": "Açabilirsen senin", "lk-yazi-tipi": "modern", "lk-doku": "dalga", "lk-renk-govde": "gri", "lk-renk-kapak": "sari", "lk-renk-yazi": "siyah", "lk-tohum": "31337" },
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    // Kapak yazısının yeri de sıfırlanır (hazır kutu kendi düzeniyle gelsin)
    alanlariYaz({ "lk-yazi-x": 0, "lk-yazi-y": 0, "lk-yazi-s": 100, ...(HAZIR[b.dataset.hazir] || {}) });
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
  });
});
document.querySelectorAll("[data-olcu]").forEach((b) => {
  b.addEventListener("click", () => {
    const h = OLCU[b.dataset.olcu];
    if (h) alanlariYaz({ "lk-cap": h.cap, "lk-yuk": h.yuk });
  });
});
el("lk-yeni").addEventListener("click", () => {
  let n = Math.floor(Math.random() * 999999) + 1;
  try { n = (crypto.getRandomValues(new Uint32Array(1))[0] % 999999) + 1; } catch { /* Math.random yeter */ }
  if (n === tohumOku()) n = (n % 999999) + 1;
  alanlariYaz({ "lk-tohum": String(n) });
});
// Labirent numarası yalnız rakam
el("lk-tohum").addEventListener("input", (e) => {
  const t = e.target;
  const v = t.value.replace(/\D/g, "").slice(0, 6);
  if (v !== t.value) t.value = v;
});

// Yalnız görünümü ya da rengi değiştiren alanlar modeli yeniden kurmaz
const SADECE_SAHNE = ["lk-gorunum", "lk-renk-govde", "lk-renk-kapak", "lk-renk-yazi", "lk-cozum"];
const SADECE_BILGI = ["lk-malzeme"];
let gecikme = null;
formBagla((t) => {
  if (t && SADECE_SAHNE.includes(t.id)) {
    sahneYaz();
    bilgiYaz();
    return;
  }
  if (t && SADECE_BILGI.includes(t.id)) {
    if (SON) {
      bilgiYaz();
      const o = olcum();
      if (window.__ADJY_LK) window.__ADJY_LK.olcum = { kutleG: o.kutleG, sureSaat: o.sureSaat };
    }
    return;
  }
  if (t && ["lk-cap", "lk-yuk", "lk-katman"].includes(t.id)) S_.elleOynandi = false;
  if (window.__ADJY_LK) window.__ADJY_LK.hazir = false; // yeni model gelene dek
  clearTimeout(gecikme);
  gecikme = setTimeout(kurIste, 120);
});
yaziTipleriniBekle(YAZI_TIPI, () => {
  onbellek.clear();
  kurIste();
});

S_.dongu(() => {}); // sahne döngüsü; model işçiden gelir
kurIste();
