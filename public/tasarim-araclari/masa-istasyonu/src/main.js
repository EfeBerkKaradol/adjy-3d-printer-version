/* ==========================================================================
   MODÜLER MASA İSTASYONU — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te, önizleme eşyaları src/esya.js'te. Burada:
     - taban, modüller, vurgu parçaları ve isimlik montajlı duruşta "model"
       grubunda; kulaklık, telefon, kalem gibi eşyalar grubun dışında: basılmaz;
     - modele dokununca o yuva seçilir, panelde modülü değişir;
     - isim tuvale çizilip kontura çevrilir, levhaya 0,8 mm kabartma (ayrı renk);
     - her STL kendi baskı duruşunda.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi,
  formBagla, alanlariYaz, tabloYaz, sureYaz, maske,
} from "../../_adjy/arac-ortak.js";
import { alanKonturu, alfaOku, FILAMENT_HEX, FILAMENT_AD } from "../../_adjy/foto-ortak.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { geoHazir, G } from "../../_adjy/geo.js";
import {
  D, H, YOGUNLUK, MODULLER, MODUL_ADLARI, VURGULU, VURGU_AD, ISIMLIK, BASKI, DURUS, VURGU_DURUS,
  yerlesim, modulKur, tabanKur, isimlikKur, harfKur, denge,
} from "./geometri.js";
import { esya } from "./esya.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const EK_RENK = [["krem", "Krem", "#e6d9bb"], ["toprak", "Pişmiş toprak", "#c45a3a"], ["adacayi", "Adaçayı", "#a3bb8e"], ["altin", "Altın", "#c9a03c"], ["bordo", "Bordo", "#8a1c34"]];
const RENK_HEX = { ...FILAMENT_HEX, ...Object.fromEntries(EK_RENK.map(([k, , h]) => [k, h])) };
const RENK_AD = { ...FILAMENT_AD, ...Object.fromEntries(EK_RENK.map(([k, a]) => [k, a])) };
const YAZI_TIPI = {
  modern: { aile: '"MI Poppins"', agirlik: 700, ad: "Modern" },
  klasik: { aile: '"MI Cormorant"', agirlik: 700, ad: "Klasik" },
  susli: { aile: '"MI Cinzel"', agirlik: 700, ad: "Süslü" },
  daktilo: { aile: '"MI Zilla"', agirlik: 700, ad: "Daktilo" },
  dar: { aile: '"MI Bebas"', agirlik: 400, ad: "Dar" },
};
const NOLAR = [1, 2, 3, 4];
const f1 = (v, n = 1) => v.toFixed(n).replace(".", ",");

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const renk = (id, yedek) => (RENK_HEX[el(id).value] ? el(id).value : yedek);
  const adet = clamp(parseInt(el("mi-adet").value, 10) || 3, 1, 4);
  return {
    liste: NOLAR.slice(0, adet).map((n) => (MODUL_ADLARI.includes(el(`mi-y${n}`).value) ? el(`mi-y${n}`).value : "tepsi")),
    taban: renk("mi-renk-taban", "krem"), modul: renk("mi-renk-modul", "adacayi"), vurgu: renk("mi-renk-vurgu", "toprak"),
    yazi: el("mi-yazi").value.trim().slice(0, 20),
    tip: YAZI_TIPI[el("mi-tip").value] ? el("mi-tip").value : "modern",
    pay: clamp(sayi("mi-pay", 0.25), 0.15, 0.4),
  };
}

// ---------------------------------------------------------------- İSİM
const olcer = document.createElement("canvas").getContext("2d");
let yaziBellek = { anahtar: "", sonuc: null };
/** Kontur (mm, sınır kutusu ortalı); isimlik yüksekliğine ve enCok genişliğe sığar */
function yaziKontur(metin, tipAd, enCok) {
  if (!metin) return null;
  // Küçük büyük harfli yazı tipinde i noktasız basılıyor: nokta ayrıca eklenir
  if (tipAd === "klasik") metin = metin.replace(/i/g, "i\u0307");
  const anahtar = [metin, tipAd, enCok.toFixed(1)].join("|");
  if (yaziBellek.anahtar === anahtar) return yaziBellek.sonuc;
  const tip = YAZI_TIPI[tipAd], font = (b) => `${tip.agirlik} ${b}px ${tip.aile}, "Geist", sans-serif`;
  olcer.font = font(100);
  const o = olcer.measureText(metin);
  const yuk = (o.actualBoundingBoxAscent + o.actualBoundingBoxDescent) / 100 || 0.8, gen = o.width / 100;
  const boy = Math.min(8.3 / yuk, (enCok - 0.4) / gen, 11.5);
  const orta = ((o.actualBoundingBoxAscent - o.actualBoundingBoxDescent) / 200) * boy;
  const m = maske(gen * boy + 6, boy * 2.6, 26, (c) => {
    c.scale(1, -1);
    c.font = font(boy);
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillText(metin, 0, orta);
    // İnce çizgiler 0,4 mm memeyle çıkabilsin
    c.lineJoin = "round";
    c.lineWidth = 0.3;
    c.strokeText(metin, 0, orta);
  });
  const dong = alanKonturu(alfaOku(m), m.w, m.h, m.pxMm, 0.02, 0.1).map((d) => d.map((p) => [p.x, p.y]));
  let sonuc = null;
  if (dong.length) {
    let x0 = Infinity, x1 = -Infinity;
    for (const d of dong) for (const [x] of d) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    sonuc = { dong: dong.map((d) => d.map(([x, y]) => [x - (x0 + x1) / 2, y])), w: x1 - x0 };
  }
  yaziBellek = { anahtar, sonuc };
  return sonuc;
}

// ---------------------------------------------------------------- SAHNE
await geoHazir();
if (document.fonts) {
  const yukle = Object.values(YAZI_TIPI).map((t) => document.fonts.load(`${t.agirlik} 40px ${t.aile}`, "ĞğŞşİıÖöÜüÇç&2027"));
  await Promise.race([Promise.allSettled(yukle), new Promise((r) => setTimeout(r, 4000))]);
}
const S_ = sahneKur({ tuval: el("mi-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.42, -1, 0.42);
const matTaban = malzeme(0xe6d9bb), matVurgu = malzeme(0xc45a3a);
// Yuva başına ayrı malzeme: seçilen modül kısa süre parlar
const matModul = NOLAR.map(() => malzeme(0xa3bb8e));
const esyaGrup = new THREE.Group();
esyaGrup.name = "esya-onizleme";
S_.sahne.add(esyaGrup);
let gorunum = "dolu";

// ---------------------------------------------------------------- MODEL
const geoYap = (man, aci = 5.5) => {
  const ham = G.geometri(THREE, man);
  const g = toCreasedNormals(ham, Math.PI / aci);
  ham.dispose();
  return g;
};
const parcaYap = (man) => ({ man, geo: geoYap(man), V: man.volume(), A: man.surfaceArea() });
/** Kurulmuş modüller (biçim ayardan bağımsız: bir kez kurulur) */
const modulBellek = new Map();
function modulAl(ad) {
  if (!modulBellek.has(ad)) {
    const m = modulKur(ad);
    modulBellek.set(ad, { govde: parcaYap(m.govde), vurgu: m.vurgu ? parcaYap(m.vurgu) : null });
  }
  return modulBellek.get(ad);
}
let tabanBellek = { anahtar: "", parcalar: [] };
let isimBellek = { anahtar: "", isimlik: null, harf: null };

/**
 * Filament (g): t mm kabuk + d oranında dolgu; süre: g / hiz (g/sa).
 * Katsayılar Anycubic Slicer Next, Kobra S1, 0,2 mm, 2 çevre, %10 dolgu
 * dilimlerine oturtuldu (17 parça, en büyük sapma %2).
 */
const KATSAYI = {
  taban: { t: 0.86, d: 0.08, hiz: 45.5 },
  yan: { t: 0.85, d: 0.09, hiz: 44 }, // kulaklık direği, kol tutucu (yan yatık)
  dik: { t: 0.81, d: 0.11, hiz: 26 }, // telefon, tablet
  ince: { t: 0.76, d: 0.2, hiz: 27 }, // kalemlik
  tepsi: { t: 0.76, d: 0.2, hiz: 38 },
  kucuk: { t: 0.7, d: 0.14, hiz: 29 }, // yastık, halka, altlık
  isim: { t: 9, d: 1, hiz: 18 },
};
const TUR = { kulaklik: "yan", kol: "yan", kolcift: "yan", telefon: "dik", tablet: "dik", kalemlik: "ince", tepsi: "tepsi" };
const hesapla = (p, tur) => {
  const { t, d, hiz } = KATSAYI[tur], kabuk = Math.min(p.V, p.A * t), g = ((kabuk + (p.V - kabuk) * d) / 1000) * YOGUNLUK;
  return { g, sa: g / hiz };
};

let SON = null;
function kur() {
  const P = oku();
  yuvaAlanlari(P);
  matTaban.color.set(RENK_HEX[P.taban]);
  matModul.forEach((m) => m.color.set(RENK_HEX[P.modul]));
  matVurgu.color.set(RENK_HEX[P.vurgu]);

  const yer = yerlesim(P.liste);
  const isimEnCok = Math.min(yer.W - 48, 220);
  const yk = yaziKontur(P.yazi, P.tip, isimEnCok - 14);
  const isimW = yk ? clamp(yk.w + 22, ISIMLIK.enAz, isimEnCok) : 0;

  const ta = JSON.stringify([yer, isimW, P.pay]);
  if (tabanBellek.anahtar !== ta) {
    tabanBellek.parcalar.forEach((p) => p.man.delete());
    tabanBellek = { anahtar: ta, parcalar: tabanKur(yer, isimW, P.pay).map((t) => ({ ...parcaYap(t.man), x0: t.x0, x1: t.x1 })) };
  }
  const ia = yk ? [P.yazi, P.tip, isimW].join("|") : "";
  if (isimBellek.anahtar !== ia) {
    isimBellek.isimlik?.man.delete(); isimBellek.harf?.man.delete();
    isimBellek = { anahtar: ia, isimlik: yk ? parcaYap(isimlikKur(isimW)) : null, harf: yk ? parcaYap(harfKur(yk.dong)) : null };
  }
  const taban = tabanBellek.parcalar, { isimlik, harf } = isimBellek;
  const moduller = P.liste.map((ad, i) => ({ ad, no: i + 1, x: yer.xs[i], ...modulAl(ad) }));

  const aglar = [];
  const koy = (geo, mat, ad, x, z, ek) => { const m = ag(geo, mat, ad); m.position.set(x, 0, z); m.userData = { ...m.userData, ev: [x, 0, z], ...ek }; aglar.push(m); };
  taban.forEach((t, i) => koy(t.geo, matTaban, `taban-${i + 1}`, 0, 0, { tur: "taban", i, n: taban.length }));
  moduller.forEach((m, i) => {
    koy(m.govde.geo, matModul[i], `modul-${m.no}`, m.x, H, { tur: "modul", no: m.no });
    if (m.vurgu) koy(m.vurgu.geo, matVurgu, `vurgu-${m.no}`, m.x, H, { tur: "vurgu", no: m.no, ad: m.ad });
  });
  if (isimlik) { koy(isimlik.geo, matTaban, "isimlik", 0, 0, { tur: "isimlik" }); koy(harf.geo, matVurgu, "harf", 0, 0, { tur: "isimlik" }); }
  // Önbellekteki geometriler sahnede kalır: modeliYaz yalnız ekran kartı kopyasını siler
  S_.modeliYaz(aglar);

  const olc = {
    taban: taban.map((t) => hesapla(t, "taban")),
    modul: moduller.map((m) => hesapla(m.govde, TUR[m.ad])),
    vurgu: moduller.map((m) => (m.vurgu ? hesapla(m.vurgu, "kucuk") : { g: 0, sa: 0 })),
    isim: isimlik ? [hesapla(isimlik, "isim"), hesapla(harf, "isim")] : [],
  };
  const hepsi = Object.values(olc).flat(), gr = (l) => l.map((o) => o.g);
  const kutle = { taban: gr(olc.taban), modul: gr(olc.modul), vurgu: gr(olc.vurgu) };
  const kutleG = hepsi.reduce((a, o) => a + o.g, 0), sureSaat = hepsi.reduce((a, o) => a + o.sa, 0);
  const parcaSayisi = taban.length + moduller.length + kutle.vurgu.filter(Boolean).length + (isimlik ? 1 : 0);
  const agirlik = [
    ...taban.map((t, i) => ({ kg: kutle.taban[i] / 1000, x: (t.x0 + t.x1) / 2, y: D / 2, z: H / 2 })),
    ...moduller.map((m, i) => { const b = m.govde.man.boundingBox(); return { kg: kutle.modul[i] / 1000, x: m.x, y: 74, z: H + b.max[2] * 0.42 }; }),
  ];
  const b = S_.kutu;
  SON = {
    P, yer, taban, moduller, isimlik, harf, isimW, kutle, parcaSayisi, olcum: { kutleG, sureSaat }, dg: denge(yer, P.liste, agirlik),
    boyut: [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z],
  };
  esyalariKur();
  yerlestir();
  bilgiYaz();
  yayinla();
}

function yayinla() {
  window.__ADJY_MI = { hazir: true, olcum: { ...SON.olcum }, olcu: olcuYazi(), durum: durumOku, blender: blenderPaketi, gorunum: gorunumSec, bakis: (x, y, z) => { S_.bakis.set(x, y, z); S_.elleOynandi = false; S_.ortala(); S_.kirli = true; } };
}
const olcuYazi = () => `${SON.P.liste.length} yuva · ${f1(SON.yer.W / 10, 0)} × ${f1(D / 10, 0)} × ${f1(SON.boyut[2] / 10, 0)} cm`;

// ---------------------------------------------------------------- GÖRÜNÜMLER
function esyalariKur() {
  for (const c of [...esyaGrup.children]) esyaGrup.remove(c);
  for (const m of SON.moduller) {
    const e = esya(m.ad);
    e.position.x += m.x;
    e.position.z += H;
    esyaGrup.add(e);
  }
  esyaGrup.updateMatrixWorld(true);
}
let olcuTazele = 0;
function yerlestir() {
  const parca = gorunum === "parca";
  for (const m of S_.model.children) {
    const u = m.userData, [x, y, z] = u.ev;
    m.position.set(x, y, z);
    if (!parca) continue;
    // Modüller geriye çıkmış, vurgu parçaları yerinden kalkmış, isimlik öne inmiş
    if (u.tur === "taban") m.position.x += (u.i - (u.n - 1) / 2) * 34;
    const kay = u.no ? tabanKaymasi(x) : 0;
    if (u.tur === "modul") m.position.set(x + kay, 78, z);
    if (u.tur === "vurgu") m.position.set(x + kay + (u.ad === "kulaklik" ? -52 : 0), 78, z + (u.ad === "kulaklik" ? 0 : u.ad === "kalemlik" ? 26 : 34));
    if (u.tur === "isimlik") m.position.set(0, -34, 0);
  }
  esyaGrup.visible = gorunum === "dolu";
  S_.model.updateMatrixWorld(true);
  S_.kutu.setFromObject(S_.model);
  if (gorunum === "dolu") S_.kutu.expandByObject(esyaGrup);
  S_.isik(S_.kutu);
  if (!S_.elleOynandi) S_.ortala();
  S_.kirli = true;
  // Ölçü çizgileri kutuyu 250 ms saklar: değişiklikten sonra bir kare daha çizilsin
  clearTimeout(olcuTazele);
  olcuTazele = setTimeout(() => { S_.kirli = true; }, 320);
}
const tabanKaymasi = (x) => { const n = SON.taban.length, i = SON.taban.findIndex((t) => x >= t.x0 && x <= t.x1); return (Math.max(0, i) - (n - 1) / 2) * 34; };
function gorunumSec(g) {
  gorunum = g;
  for (const k of ["dolu", "bos", "parca"]) el(`mi-gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
  if (!SON) return;
  S_.elleOynandi = false;
  yerlestir();
}
for (const k of ["dolu", "bos", "parca"]) el(`mi-gor-${k}`).addEventListener("click", () => gorunumSec(k));

// ---------------------------------------------------------------- SEÇİLİ YUVA
let secili = 1;
function yuvaAlanlari(P) {
  const adet = P.liste.length;
  if (secili > adet) secili = adet;
  el("mi-sekme-satir").hidden = adet < 2;
  document.querySelectorAll("[data-yuva]").forEach((s) => { s.hidden = Number(s.dataset.yuva) !== secili; });
  document.querySelectorAll("#mi-sekme [data-no]").forEach((b) => {
    const no = Number(b.dataset.no), ad = P.liste[no - 1];
    b.hidden = no > adet;
    b.classList.toggle("on", no === secili);
    b.setAttribute("aria-pressed", no === secili ? "true" : "false");
    if (!ad) return;
    b.querySelector("svg").innerHTML = document.querySelector(`[data-secim="mi-y1"] [data-v="${ad}"] svg`).innerHTML;
    b.querySelector("span").textContent = MODULLER[ad].ad;
  });
  for (const no of NOLAR) el(`mi-y${no}`).disabled = no > adet;
}
let parla = 0;
function sec(no, goster = true) {
  secili = no;
  if (SON) yuvaAlanlari(SON.P);
  window.dispatchEvent(new Event("resize"));
  if (!goster) return;
  clearTimeout(parla);
  matModul.forEach((m, i) => { m.emissive.set(i === no - 1 ? 0x5b34d6 : 0); m.emissiveIntensity = 0.4; });
  S_.kirli = true;
  parla = setTimeout(() => { matModul.forEach((m) => m.emissive.set(0)); S_.kirli = true; }, 450);
}
document.querySelectorAll("#mi-sekme [data-no]").forEach((b) => b.addEventListener("click", () => sec(Number(b.dataset.no))));

// Modelde modüle (ya da üstündeki eşyaya) dokununca o yuva seçilir; sürükleme seçim değil
{
  const isin = new THREE.Raycaster();
  let bas = null;
  const tuval = el("mi-tuval");
  tuval.addEventListener("pointerdown", (e) => { bas = [e.clientX, e.clientY]; });
  tuval.addEventListener("pointerup", (e) => {
    if (!bas || Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 5 || !SON) return;
    const r = tuval.getBoundingClientRect();
    isin.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), S_.kamera);
    const hedef = esyaGrup.visible ? [...S_.model.children, esyaGrup] : S_.model.children;
    const v = isin.intersectObjects(hedef, true)[0];
    if (!v) return;
    let o = v.object;
    if (o.userData.no) return sec(o.userData.no);
    while (o && o.parent !== esyaGrup) o = o.parent;
    if (o) sec(esyaGrup.children.indexOf(o) + 1);
  });
}

// ---------------------------------------------------------------- BİLGİ
function bilgiYaz() {
  const { P, yer, taban, moduller, isimlik, kutle, olcum, dg, boyut } = SON;
  el("mi-olcu-yazi").textContent = olcuYazi();
  const not = [];
  if (taban.length > 1) not.push(`Taban ${f1(yer.W / 10, 0)} cm: ${taban.length} parça basılır, alttan geçmeyle birleşir.`);
  if (P.liste.includes("tablet") && P.liste.length > 1) not.push("Komşu modül varken tablet dik durur.");
  el("mi-not").hidden = !not.length;
  el("mi-not").textContent = not.join(" ");
  const vurgulu = [...new Set(P.liste.filter((m) => VURGULU.has(m)))].map((m) => VURGU_AD[m]);
  if (isimlik) vurgulu.push("isim");
  el("mi-renk-vurgu-satir").hidden = !vurgulu.length;
  el("mi-vurgu-not").hidden = !vurgulu.length;
  el("mi-vurgu-not").textContent = `Vurgu: ${vurgulu.join(", ")}.`;
  el("mi-tip-satir").hidden = el("mi-tip").disabled = !P.yazi;
  for (const n of NOLAR) {
    el(`mi-stl-t${n}`).hidden = n > taban.length;
    el(`mi-stl-m${n}`).hidden = n > moduller.length;
    el(`mi-stl-v${n}`).hidden = !moduller[n - 1]?.vurgu;
  }
  el("mi-stl-isimlik").hidden = el("mi-stl-harf").hidden = !isimlik;
  tabloYaz(el("mi-tablo"), [
    ["İstasyon", boyut.map((v) => f1(v, 0)).join(" × ") + " mm"],
    ["Taban", taban.map((t) => `${f1(t.x1 - t.x0, 0)} mm`).join(" + ")],
    ...moduller.map((m, i) => [`${m.no}. ${MODULLER[m.ad].ad}`, `${f1(kutle.modul[i], 0)} g${m.vurgu ? ` + ${f1(kutle.vurgu[i], 0)} g` : ""}`]),
    ["Taban filamenti", `${f1(kutle.taban.reduce((a, v) => a + v, 0), 0)} g`],
    ["Parça sayısı", String(SON.parcaSayisi)],
    ["Devrilme açısı (en kötü)", `${f1(dg.enAz, 0)}°`],
    ["Filament (PLA)", `${f1(olcum.kutleG, 0)} g`],
    ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
const onEk = () => `MASA_ISTASYONU_${SON.P.liste.length}yuva${SON.P.yazi ? "_" + dosyaAdi(SON.P.yazi) : ""}`;
/** Baskı duruşu; tablaya oturur. ortak: isimlik ile harfler aynı kaydırmada kalsın */
function baskiGeo(geo, durus, ortak) {
  const m = new THREE.Matrix4().fromArray(BASKI[durus]);
  const g = geo.clone().applyMatrix4(m), k = (ortak ? ortak.clone().applyMatrix4(m) : g);
  k.computeBoundingBox();
  const b = k.boundingBox;
  return g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
}
const ver = (geo, ad) => indir(stl([geo], ad), `${onEk()}_${ad}.stl`, "model/stl");
for (const n of NOLAR) {
  el(`mi-stl-t${n}`).addEventListener("click", () => { const t = SON?.taban[n - 1]; if (t) ver(baskiGeo(t.geo, "dik"), `taban-${n}`); });
  el(`mi-stl-m${n}`).addEventListener("click", () => { const m = SON?.moduller[n - 1]; if (m) ver(baskiGeo(m.govde.geo, DURUS[m.ad]), `modul-${n}-${m.ad}`); });
  el(`mi-stl-v${n}`).addEventListener("click", () => { const m = SON?.moduller[n - 1]; if (m?.vurgu) ver(baskiGeo(m.vurgu.geo, VURGU_DURUS[m.ad]), `vurgu-${n}-${m.ad}`); });
}
el("mi-stl-isimlik").addEventListener("click", () => { if (SON?.isimlik) ver(baskiGeo(SON.isimlik.geo, "sirt"), "isimlik"); });
el("mi-stl-harf").addEventListener("click", () => { if (SON?.harf) ver(baskiGeo(SON.harf.geo, "sirt", SON.isimlik.geo), "isimlik-harf"); });
el("mi-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, yer, taban, moduller, kutle, olcum, dg, boyut } = SON;
  indir(csv([
    ["Alan", "Deger"], ["Yuva_sayisi", P.liste.length], ["Olcu_mm", boyut.map((v) => v.toFixed(0)).join(" x ")],
    ["Taban_parca", taban.map((t) => (t.x1 - t.x0).toFixed(1)).join(" + ")], ["Taban_rengi", RENK_AD[P.taban]], ["Modul_rengi", RENK_AD[P.modul]], ["Vurgu_rengi", RENK_AD[P.vurgu]],
    ...moduller.map((m, i) => [`Yuva_${m.no}`, `${MODULLER[m.ad].ad}, x ${m.x.toFixed(1)} mm, ${kutle.modul[i].toFixed(0)} g`]),
    ["Isim", P.yazi || "-"], ["Yazi_tipi", P.yazi ? YAZI_TIPI[P.tip].ad : "-"], ["Kizak_payi_mm", P.pay], ["Yuva_yerleri_mm", yer.xs.map((x) => x.toFixed(1)).join(" / ")],
    ["Devrilme_acisi_derece", dg.enAz.toFixed(1)], ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
  ]), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

/** Test ve atölye: ağ denetimi, çakışma, baskı boyutları */
function durumOku({ carpisma = true } = {}) {
  const { yer, taban, moduller, isimlik, harf, dg, P } = SON;
  const parcalar = [
    ...taban.map((t, i) => ({ ad: `taban-${i + 1}`, man: t.man, geo: t.geo, durus: "dik", yer: [0, 0, 0] })),
    ...moduller.map((m) => ({ ad: `modul-${m.no}-${m.ad}`, man: m.govde.man, geo: m.govde.geo, durus: DURUS[m.ad], yer: [m.x, 0, H] })),
    ...moduller.filter((m) => m.vurgu).map((m) => ({ ad: `vurgu-${m.no}-${m.ad}`, man: m.vurgu.man, geo: m.vurgu.geo, durus: VURGU_DURUS[m.ad], yer: [m.x, 0, H] })),
    ...(isimlik ? [{ ad: "isimlik", man: isimlik.man, geo: isimlik.geo, durus: "sirt", yer: [0, 0, 0] }, { ad: "harf", man: harf.man, geo: harf.geo, durus: "sirt", yer: [0, 0, 0], harf: true }] : []),
  ];
  const sonuc = parcalar.map((p) => {
    const g = baskiGeo(p.geo, p.durus), d = G.denetle(p.man), b = (g.computeBoundingBox(), g.boundingBox);
    return { ad: p.ad, kapali: d.kapali, kabuk: d.kabuk, ucgen: d.ucgen, V: d.hacimCm3, A: p.man.surfaceArea() / 100, baski: ["x", "y", "z"].map((e) => +(b.max[e] - b.min[e]).toFixed(1)) };
  });
  const cakisma = [];
  if (carpisma) {
    const kati = parcalar.map((p) => p.man.translate(p.yer));
    for (let i = 0; i < kati.length; i++) for (let j = i + 1; j < kati.length; j++) {
      const k = kati[i].intersect(kati[j]), v = k.volume(); k.delete();
      if (v > 0.01) cakisma.push([parcalar[i].ad, parcalar[j].ad, +v.toFixed(3)]);
    }
    kati.forEach((k) => k.delete());
  }
  return { liste: P.liste, yer, parcalar: sonuc, cakisma, denge: dg, kutle: SON.kutle, olcum: SON.olcum };
}

/** Blender için: parçalar yerel duruşta (x sağa, y arkaya, z yukarı), yerleri bilgide */
function blenderPaketi() {
  const { P, yer, taban, moduller, isimlik, harf, isimW } = SON;
  const b64 = (geo) => {
    const u = new Uint8Array(stl([geo], "parca"));
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  return {
    bilgi: {
      W: yer.W, D, H, xs: yer.xs, bolum: yer.bolum, liste: P.liste, isimW, yazi: P.yazi,
      renk: { taban: RENK_HEX[P.taban], modul: RENK_HEX[P.modul], vurgu: RENK_HEX[P.vurgu] },
    },
    taban: taban.map((t) => b64(t.geo)), modul: moduller.map((m) => b64(m.govde.geo)), vurgu: moduller.map((m) => (m.vurgu ? b64(m.vurgu.geo) : null)),
    isimlik: isimlik ? b64(isimlik.geo) : null, harf: harf ? b64(harf.geo) : null,
  };
}

// ---------------------------------------------------------------- HAZIR İSTASYONLAR
const ORNEKLER = ["ELİF", "OYUNCU 1"];
const paket = (liste, taban, modul, vurgu, yazi = "", tip = "modern") => ({
  alan: { "mi-adet": liste.length, ...Object.fromEntries(liste.map((m, i) => [`mi-y${i + 1}`, m])), "mi-renk-taban": taban, "mi-renk-modul": modul, "mi-renk-vurgu": vurgu },
  yazi, tip,
});
const HAZIR = {
  calisma: paket(["kulaklik", "telefon", "kalemlik"], "krem", "adacayi", "toprak"),
  oyuncu: paket(["kulaklik", "kolcift"], "siyah", "antrasit", "turuncu", "OYUNCU 1", "dar"),
  yalin: paket(["telefon", "kalemlik"], "beyaz", "beyaz", "altin"),
  giris: paket(["tepsi", "telefon"], "kahve", "krem", "toprak"),
  kulaklik: paket(["kulaklik"], "antrasit", "acikgri", "turuncu"),
  tablet: paket(["tablet", "kalemlik"], "lacivert", "acikgri", "sari"),
  tam: paket(["kalemlik", "telefon", "tepsi", "kulaklik"], "krem", "toprak", "lacivert", "ELİF"),
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    const { alan, yazi, tip } = HAZIR[b.dataset.hazir];
    // Müşterinin yazdığı isim paketle değişmez; yalnız boşluk ya da örnek isim değişir
    const simdi = el("mi-yazi").value.trim();
    alanlariYaz({ ...alan, ...(!simdi || ORNEKLER.includes(simdi) ? { "mi-yazi": yazi, "mi-tip": tip } : {}) });
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
    secili = 1;
    S_.elleOynandi = false;
    S_.yenile?.();
  });
});

// ---------------------------------------------------------------- BAĞLA
let gecikme = null;
let sonAdet = el("mi-adet").value;
formBagla((t) => {
  if (t && t.id === "mi-adet" && t.value !== sonAdet) {
    // Yeni yuva eklenince onu doldurmaya geç
    if (Number(t.value) > Number(sonAdet)) secili = Number(t.value);
    sonAdet = t.value;
  }
  if (t && /^mi-(adet|y\d)$/.test(t.id)) S_.elleOynandi = false;
  clearTimeout(gecikme);
  gecikme = setTimeout(() => S_.yenile?.(), 70);
});
document.fonts?.addEventListener?.("loadingdone", () => {
  yaziBellek = { anahtar: "", sonuc: null };
  if (SON?.P.yazi) { isimBellek.anahtar = "-"; S_.yenile?.(); }
});
document.querySelector('[data-hazir="calisma"]')?.classList.add("on");
S_.dongu(kur);
