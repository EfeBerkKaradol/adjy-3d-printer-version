/* ==========================================================================
   FINDIKKIRAN ASKER — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te. Burada:
     - kaide yazısı plaka yazı tipleriyle (fonts/, Türkçe harflerin hepsi
       var) tuvale çizilip kontura çevrilir; yazı yoksa plakaya yıldız dizisi;
     - her parçanın her rengi ayrı ağ olarak "model" grubuna konur (montaj
       duruşu);
     - "Parçalar" ve "Boylar" görünümleri model grubunun dışında: basılmaz,
       ölçülmez;
     - renk takımları ve bölge renkleri, 2B yerleşim kancası, atölye tablosu,
       STL/CSV, Blender dışa aktarımı.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi,
  formBagla, alanlariYaz, tabloYaz, sureYaz, maske,
} from "../../_adjy/arac-ortak.js";
import { alanKonturu, alfaOku } from "../../_adjy/foto-ortak.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { geoHazir, G } from "../../_adjy/geo.js";
import { modelKur, olcumHesap, baskiDurusu, BOYLAR, SAPKALAR, SAKALLAR, NESNELER, KAIDELER, PLAKA } from "./geometri.js";
import { HEX, AD, IPEK, BOLGELER, BOLGE_RENGI, PALETLER } from "./renkler.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const YEDEK_AILE = 'Georgia, "Segoe UI", sans-serif';
// kalin (em): ince serifler 0,4 mm memeyle basılsın; Modern zaten kalın, eklenirse e'nin gözü kapanır
const YAZI_TIPI = {
  klasik: { aile: '"FA Zilla"', agirlik: 700, kalin: 0.025, ad: "Klasik" },
  susli: { aile: '"FA Cinzel"', agirlik: 700, kalin: 0.035, ad: "Süslü" },
  modern: { aile: '"FA Poppins"', agirlik: 700, kalin: 0, ad: "Modern" },
};
const yaziTipi = (tip, boy) => `${tip.agirlik} ${boy}px ${tip.aile}, ${YEDEK_AILE}`;
const SAPKA_AD = { kalpak: "kalpak", tac: "taç", migfer: "tüylü miğfer" };
const SAKAL_AD = { uzun: "uzun", kivircik: "kıvırcık", sivri: "sivri", yok: "yalnız bıyık" };
const NESNE_AD = { asa: "asa", kilic: "kılıç", fener: "fener", yok: "yok" };
const KAIDE_AD = { kare: "kare", yuvarlak: "yuvarlak", sekizgen: "sekizgen" };
const DOSYALAR = {
  kaide: "Kaide", plaka: "Plaka", bacak: "Cizme-pantolon", govde: "Govde", kol: "Kol-apolet", bas: "Bas-sac",
  yuz: "Yuz-gogus-arma", sapka: "Sapka", nesne: "Elindeki", pim: "Pimler",
};

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const sec = (id, liste) => (liste.includes(el(id).value) ? el(id).value : liste[0]);
  const oge = (on, boy, y) => ({
    x: clamp(sayi(`fa-${on}-x`, 0), -24, 24), y: clamp(sayi(`fa-${on}-y`, y), -6, 6), boy: clamp(sayi(`fa-${on}-boy`, boy), 3.5, 12),
  });
  const renk = {};
  for (const [b] of BOLGELER) renk[b] = HEX[el(`fa-renk-${b}`).value] ? el(`fa-renk-${b}`).value : PALETLER.klasik[b];
  renk.ten = HEX[el("fa-renk-ten").value] ? el("fa-renk-ten").value : "ten";
  return {
    boy: sec("fa-boy", Object.keys(BOYLAR)), sapka: sec("fa-sapka", SAPKALAR), sakal: sec("fa-sakal", SAKALLAR),
    nesne: sec("fa-nesne", NESNELER), kaide: sec("fa-kaide", KAIDELER), yanak: el("fa-yanak").checked,
    yazi1: el("fa-yazi1").value.trim().slice(0, 22), yazi2: el("fa-yazi2").value.trim().slice(0, 26),
    tip: YAZI_TIPI[el("fa-tip").value] ? el("fa-tip").value : "klasik",
    y1: oge("y1", 6.2, 2.3), y2: oge("y2", 3.7, -3.1),
    pay: clamp(sayi("fa-pay", 0.3), 0.1, 0.5), duvar: sayi("fa-duvar", 0),
    renk,
  };
}

// ---------------------------------------------------------------- KAİDE YAZISI
const olcer = document.createElement("canvas").getContext("2d");
const onbellek = new Map();
const EN_GENIS = PLAKA.w - 4;

/** Bir satırın konturu, orijinde ortalı (büyük harf yüksekliğine göre); plakaya sığmazsa küçülür */
function satirKontur(metin, tipAd, boy) {
  if (!metin) return null;
  const anahtar = `${tipAd}|${boy.toFixed(2)}|${metin}`;
  if (onbellek.has(anahtar)) return onbellek.get(anahtar);
  const tip = YAZI_TIPI[tipAd];
  olcer.font = yaziTipi(tip, 100);
  const s = Math.min(1, (EN_GENIS * 100) / (olcer.measureText(metin).width * boy));
  const b = boy * s, font = yaziTipi(tip, b);
  const o = olcer.measureText(metin), cap = (olcer.measureText("H").actualBoundingBoxAscent || 70) * (b / 100);
  const ust = Math.max(cap, (o.actualBoundingBoxAscent * b) / 100), alt = Math.max(0, (o.actualBoundingBoxDescent * b) / 100);
  const m = maske((o.width * b) / 100 + b, 2 * Math.max(ust - cap / 2, alt + cap / 2) + b * 0.5, clamp(150 / b, 8, 34), (c) => {
    c.scale(1, -1);
    c.font = font;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillText(metin, 0, cap / 2);
    if (!tip.kalin) return;
    c.lineJoin = "round";
    c.lineWidth = tip.kalin * b;
    c.strokeText(metin, 0, cap / 2);
  });
  const dong = alanKonturu(alfaOku(m), m.w, m.h, m.pxMm, 0.02, 0.02).map((d) => d.map((p) => [p.x, p.y]));
  let k = null;
  if (dong.length) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const d of dong) for (const [x, y] of d) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    k = { donguler: dong, kutu: { x0, y0, x1, y1 }, kuculdu: s < 0.999 };
  }
  if (onbellek.size > 60) onbellek.clear();
  onbellek.set(anahtar, k);
  return k;
}
/** Yazı yazılmazsa plakaya beş yıldız */
function yildizDizisi() {
  const l = [];
  for (let j = -2; j <= 2; j++) {
    const R = j === 0 ? 3.9 : Math.abs(j) === 1 ? 3 : 2.3;
    l.push(Array.from({ length: 10 }, (_, i) => { const f = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? R * 0.42 : R; return [j * 8.4 + r * Math.cos(f), r * Math.sin(f)]; }));
  }
  return l;
}
function plakaKonturu(P) {
  const donguler = [], kutular = {};
  let kuculdu = false;
  for (const [ad, metin, o] of [["y1", P.yazi1, P.y1], ["y2", P.yazi2, P.y2]]) {
    const k = satirKontur(metin, P.tip, o.boy);
    if (!k) continue;
    kuculdu = kuculdu || k.kuculdu;
    for (const d of k.donguler) donguler.push(d.map(([x, y]) => [x + o.x, y + o.y]));
    kutular[ad] = { cx: o.x + (k.kutu.x0 + k.kutu.x1) / 2, cy: o.y + (k.kutu.y0 + k.kutu.y1) / 2, w: k.kutu.x1 - k.kutu.x0, h: k.kutu.y1 - k.kutu.y0 };
  }
  const bos = !donguler.length;
  // Plaka taşıyor mu (kenardan 0,8 mm içeride kırpılır)
  const tasti = Object.values(kutular).some((k) => Math.abs(k.cx) + k.w / 2 > PLAKA.w / 2 - 0.7 || Math.abs(k.cy) + k.h / 2 > PLAKA.h / 2 - 0.7);
  return {
    donguler: bos ? yildizDizisi() : donguler, kutular, tasti, kuculdu,
    anahtar: bos ? "yildiz" : JSON.stringify([P.yazi1, P.yazi2, P.tip, P.y1, P.y2, yaziSurumu]),
  };
}
let yaziSurumu = 0;

// ---------------------------------------------------------------- SAHNE
await geoHazir();
if (document.fonts) {
  const yukle = Object.values(YAZI_TIPI).map((t) => document.fonts.load(`${t.agirlik} 40px ${t.aile}`, "ĞğŞşİıÖöÜüÇç2027"));
  await Promise.race([Promise.allSettled(yukle), new Promise((r) => setTimeout(r, 4000))]);
}
const SAHNE = document.querySelector(".yb-sahne");
const S_ = sahneKur({ tuval: el("fa-tuval"), kutu: SAHNE });
const BAKIS = { butun: new THREE.Vector3(0.26, -1, 0.16), parcalar: new THREE.Vector3(0.45, -1, 0.14), boylar: new THREE.Vector3(0.12, -1, 0.08) };
S_.bakis.copy(BAKIS.butun);
// Asker ince uzun: kadrajı doldurunca kaidesi alttaki görünüm düğmelerinin altında kalıyor; biraz uzaktan ve yukarıda gösterilir
const ortalaTemel = S_.ortala;
S_.ortala = () => {
  ortalaTemel();
  const { kamera, kontrol } = S_;
  const yon = kamera.position.clone().sub(kontrol.target).multiplyScalar(1.1);
  const kay = 2 * yon.length() * Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2)) * (SAHNE.clientHeight < 480 ? 0.075 : 0.035);
  kontrol.target.z -= kay;
  kamera.position.copy(kontrol.target).add(yon);
  kontrol.update();
  S_.kirli = true;
};

const MAT = {};
for (const b of Object.keys(BOLGE_RENGI)) { MAT[b] = malzeme(0xffffff); MAT[b].name = b; }
Object.assign(MAT.isik, { emissive: new THREE.Color("#f6b020"), emissiveIntensity: 0.35 });
const matSoluk = new THREE.MeshStandardMaterial({ color: 0xb9b6ae, roughness: 0.9 });
const matInsan = new THREE.MeshStandardMaterial({ color: 0xcfccc4, roughness: 1 });

// Patlatılmış ve boy karşılaştırma görünümleri: model grubunun dışında
const parcaGrup = new THREE.Group();
parcaGrup.name = "parcalar-onizleme";
parcaGrup.visible = false;
const boyGrup = new THREE.Group();
boyGrup.name = "boylar-onizleme";
boyGrup.visible = false;
S_.sahne.add(parcaGrup, boyGrup);
let gorunum = "butun";

// Aynı katı yeniden ağa çevrilmez (yazı değişince yalnız plaka kurulur)
const GEO = new WeakMap();
function geometriAl(man, k) {
  if (!GEO.has(man)) {
    const b = iz1(man, k);
    const gi = G.geometri(THREE, b);
    const g = toCreasedNormals(gi, Math.PI / 5.5);
    gi.dispose();
    b.delete();
    GEO.set(man, g);
  }
  return GEO.get(man);
}
const iz1 = (man, k) => man.scale([k, k, k]);

// ---------------------------------------------------------------- MODEL
let SON = null;
let imza = "";

function kur() {
  const P = oku();
  const pl = plakaKonturu(P);
  const yeni = JSON.stringify([P.boy, P.sapka, P.sakal, P.nesne, P.kaide, P.yanak, P.pay, P.duvar, pl.anahtar]);
  if (!SON || yeni !== imza) {
    imza = yeni;
    const m = modelKur({ ...P, plaka: { donguler: pl.donguler, anahtar: pl.anahtar } });
    const k = m.A.k;
    const aglar = [];
    for (const p of m.parcalar) for (const s of p.kabuklar) {
      const a = ag(geometriAl(s.man, k), MAT[s.bolge], `${dosyaAdi(p.ad)}-${s.bolge}`);
      a.userData.rol = p.dosya;
      a.userData.patla = p.patla.map((v) => v * k);
      aglar.push(a);
    }
    S_.modeliYaz(aglar);
    SON = { P, m, k, pl, aglar, olcum: olcumHesap(m.parcalar, k) };
    if (gorunum !== "butun") gorunumKur();
  }
  SON.P = P;
  SON.pl = pl;
  renkle(P);
  bilgiYaz();
  if (!S_.elleOynandi) gorunumOrtala();
  yayinla();
}

function yayinla() {
  const { olcum } = SON;
  window.__ADJY_FA = {
    hazir: true,
    olcum: { kutleG: olcum.kutleG, sureSaat: olcum.sureSaat },
    olcu: `${BOYLAR[SON.P.boy].ad}, ${Math.round(SON.m.yukseklikMm / 10)} cm`,
    renkOzeti: () => BOLGELER.map(([b, ad]) => `${ad.toLocaleLowerCase("tr")} ${AD[SON.P.renk[b]].toLocaleLowerCase("tr")}`).join(", "),
    yerlesim: () => (SON ? { w: PLAKA.w, h: PLAKA.h, kontur: null, guvenli: { w: PLAKA.w - 2, h: PLAKA.h - 2 }, kutular: SON.pl.kutular } : null),
    durum: atolyeDurumu,
    blender: blenderPaketi,
  };
}

function bolgeHex(b, P) {
  const [tur, v] = BOLGE_RENGI[b];
  return tur === "s" ? v : HEX[P.renk[v]];
}
function renkle(P) {
  for (const b of Object.keys(BOLGE_RENGI)) {
    const [tur, v] = BOLGE_RENGI[b];
    const ipek = tur === "b" ? IPEK.has(P.renk[v]) : b === "celik";
    MAT[b].color.set(bolgeHex(b, P));
    MAT[b].roughness = ipek ? 0.3 : 0.55;
    MAT[b].metalness = ipek ? 0.22 : 0;
  }
  for (const [b] of BOLGELER) document.querySelector(`.fa-bolgeler [data-v="${b}"]`)?.style.setProperty("--r", HEX[P.renk[b]]);
  S_.kirli = true;
}

// ---------------------------------------------------------------- GÖRÜNÜMLER
let patla = null; // { t0 }
function insanSilueti() {
  // 1,70 m, sade insan biçimi: yalnız ölçek için
  const yari = [[14, 790], [34, 40], [120, 0], [128, 26], [98, 62], [102, 470], [128, 800], [150, 930], [206, 900], [228, 1010], [236, 1240], [214, 1390], [140, 1440], [62, 1462], [54, 1500], [90, 1560], [94, 1625], [66, 1682], [0, 1700]];
  const egri = new THREE.SplineCurve(yari.slice(4).map(([x, y]) => new THREE.Vector2(x, y))).getPoints(90);
  const sag = [...yari.slice(0, 4).map(([x, y]) => new THREE.Vector2(x, y)), ...egri];
  const s = new THREE.Shape([...sag, ...sag.slice(0, -1).reverse().map((p) => new THREE.Vector2(-p.x, p.y))]);
  const g = new THREE.ExtrudeGeometry(s, { depth: 26, bevelEnabled: false });
  g.rotateX(Math.PI / 2);
  return g;
}
function etiketSprite(yazi, olcek) {
  const t = document.createElement("canvas");
  t.width = 512; t.height = 128;
  const c = t.getContext("2d");
  c.font = "600 74px Geist, system-ui, sans-serif";
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--a-yazi").trim() || "#171717";
  c.fillText(yazi, 256, 66);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(t), depthTest: false }));
  sp.scale.set(olcek * 4, olcek, 1);
  return sp;
}
const cmYaz = (mm) => `${Math.round(mm / 10)} cm`;
function gorunumKur() {
  if (!SON) return;
  for (const g of [parcaGrup, boyGrup]) for (const c of [...g.children]) g.remove(c);
  if (gorunum === "parcalar") {
    for (const a of SON.aglar) {
      const m = new THREE.Mesh(a.geometry, a.material);
      m.castShadow = true; m.receiveShadow = true;
      m.userData.patla = a.userData.patla;
      m.position.set(...a.userData.patla);
      parcaGrup.add(m);
    }
  } else if (gorunum === "boylar") {
    const X = { masa: -620, buyuk: -370, dev: 0 };
    const yaziBoy = SAHNE.clientHeight < 480 ? 105 : 72;
    for (const [ad, B] of Object.entries(BOYLAR)) {
      const g = new THREE.Group(), o = B.k / SON.k;
      for (const a of SON.aglar) { const m = new THREE.Mesh(a.geometry, ad === SON.P.boy ? a.material : matSoluk); m.castShadow = true; m.receiveShadow = true; g.add(m); }
      g.scale.setScalar(o);
      g.position.x = X[ad];
      const e = etiketSprite(cmYaz((SON.m.yukseklikMm / SON.k) * B.k), yaziBoy);
      e.position.set(X[ad], -40, (SON.m.yukseklikMm / SON.k) * B.k + 60);
      boyGrup.add(g, e);
    }
    const i = new THREE.Mesh(insanSilueti(), matInsan);
    i.position.set(520, 60, 0);
    i.castShadow = true;
    const e = etiketSprite("170 cm", yaziBoy);
    e.position.set(520, 0, 1770);
    boyGrup.add(i, e);
  }
  for (const g of [parcaGrup, boyGrup]) g.updateMatrixWorld(true);
}
function gorunumOrtala() {
  const hedef = { butun: S_.model, parcalar: parcaGrup, boylar: boyGrup }[gorunum];
  S_.kutu.setFromObject(hedef);
  S_.isik(S_.kutu);
  S_.ortala();
}
function gorunumSec(g) {
  gorunum = g;
  document.documentElement.classList.toggle("fa-ayri", g !== "butun");
  for (const k of ["butun", "parcalar", "boylar"]) el(`fa-gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
  gorunumKur();
  S_.model.visible = g === "butun";
  parcaGrup.visible = g === "parcalar";
  boyGrup.visible = g === "boylar";
  S_.izgara.visible = g !== "boylar" && !VITRIN;
  S_.bakis.copy(BAKIS[g]);
  S_.elleOynandi = false;
  gorunumOrtala();
  patla = g === "parcalar" && !matchMedia("(prefers-reduced-motion: reduce)").matches ? { t0: performance.now() } : null;
}
for (const k of ["butun", "parcalar", "boylar"]) el(`fa-gor-${k}`).addEventListener("click", () => gorunumSec(k));
/** Parçalar açılırken 0,7 sn'lik ayrılma */
function kareIsi(an) {
  if (!patla) return false;
  const t = clamp((an - patla.t0) / 700, 0, 1), s = 1 - (1 - t) ** 3;
  for (const m of parcaGrup.children) m.position.set(...m.userData.patla.map((v) => v * s));
  if (t >= 1) patla = null;
  return true;
}

// ---------------------------------------------------------------- BİLGİ
let atolyeVeri = null;
/** Baskı duruşları (yalnız atölyede ya da testte istenince): ölçü, denetim */
function atolyeDurumu() {
  if (!SON) return null;
  if (atolyeVeri && atolyeVeri.imza === imza) return atolyeVeri;
  const l = SON.m.parcalar.map((p) => {
    const b = baskiDurusu(p, SON.k);
    const d = b.kabuklar.map((s) => G.denetle(s.man));
    b.kabuklar.forEach((s) => s.man.delete());
    return { ad: p.ad, dosya: p.dosya, bolgeler: p.kabuklar.map((s) => s.bolge), olcu: b.olcu, kapali: d.every((x) => x.kapali), kabuk: d.map((x) => x.kabuk), gram: p.kabuklar.reduce((t, s) => t + s.gram, 0) };
  });
  const en = l.reduce((a, b) => (Math.max(...b.olcu) > Math.max(...a.olcu) ? b : a));
  atolyeVeri = { imza, parcalar: l, enBuyuk: { ad: en.ad, olcu: en.olcu }, yukseklikMm: SON.m.yukseklikMm, kutleG: SON.olcum.kutleG, sureSaat: SON.olcum.sureSaat };
  return atolyeVeri;
}
function bilgiYaz() {
  const { P, m, olcum, pl } = SON;
  el("fa-olcu-yazi").textContent = `${BOYLAR[P.boy].ad} · ${cmYaz(m.yukseklikMm)}`;
  const u = el("fa-uyari"), uy = [];
  if (pl.tasti) uy.push("Yazı plakaya sığmadı, kenarı kırpıldı: küçültün ya da ortalayın");
  u.hidden = !uy.length;
  u.textContent = uy.join(" · ");
  const y = m.yukseklikMm / SON.k;
  el("fa-boy-not").textContent = `Bu şapkayla: Masa ${cmYaz(y)}, Büyük ${cmYaz(y * BOYLAR.buyuk.k)}, Dev ${cmYaz(y * BOYLAR.dev.k)}. Büyük boylar içi boş parçalardan, pimle birleşir.`;
  const atolye = el("fa-tablo");
  if (!atolye.offsetParent) return; // müşteri kipinde hesaplanmaz
  const f = (v, n = 1) => v.toFixed(n).replace(".", ",");
  const D = atolyeDurumu();
  tabloYaz(atolye, [
    ["Yükseklik", `${f(m.yukseklikMm, 0)} mm (k = ${SON.k})`],
    ["Baskı parçası", `${D.parcalar.length}`],
    ["En büyük parça", `${D.enBuyuk.ad}: ${D.enBuyuk.olcu.map((v) => f(v, 0)).join(" × ")} mm`],
    ["Ağ denetimi", D.parcalar.every((p) => p.kapali) ? "hepsi kapalı" : `AÇIK: ${D.parcalar.filter((p) => !p.kapali).map((p) => p.ad).join(", ")}`],
    ["Pim payı", `${f(m.A.pay, 2)} mm`],
    ["Duvar", m.A.ici ? `${f(m.A.t * SON.k)} mm, içi boş` : "dolu gövde, %10 dolgu"],
    ["Filament (PLA)", `${f(olcum.kutleG, 0)} g`],
    ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
function onEk() {
  const P = SON.P;
  return `FINDIKKIRAN_${dosyaAdi(P.yazi1 || "asker")}_${P.boy}`;
}
/** Bir dosyanın parçaları: baskı duruşunda, aralarında 8 mm, raf raf */
function dosyaGeolari(dosya) {
  const geos = [];
  let x = 0, y = 0, raf = 0;
  for (const p of SON.m.parcalar) {
    if (p.dosya !== dosya) continue;
    const b = baskiDurusu(p, SON.k);
    if (x > 0 && x + b.olcu[0] > 420) { x = 0; y += raf + 8; raf = 0; }
    for (const s of b.kabuklar) {
      const g = G.geometri(THREE, s.man);
      g.translate(x + b.olcu[0] / 2, y + b.olcu[1] / 2, 0);
      geos.push(g);
      s.man.delete();
    }
    x += b.olcu[0] + 8;
    raf = Math.max(raf, b.olcu[1]);
  }
  return geos;
}
for (const [d, ad] of Object.entries(DOSYALAR)) {
  el(`fa-stl-${d}`).addEventListener("click", () => {
    if (!SON) return;
    const geos = dosyaGeolari(d);
    if (!geos.length) return;
    indir(stl(geos, `${onEk()} ${ad}`), `${onEk()}_${ad}.stl`, "model/stl");
    geos.forEach((g) => g.dispose());
  });
}
el("fa-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, olcum, m } = SON, D = atolyeDurumu();
  indir(csv([
    ["Alan", "Deger"],
    ["Boy", `${BOYLAR[P.boy].ad} (${m.yukseklikMm.toFixed(0)} mm)`], ["Sapka", SAPKA_AD[P.sapka]], ["Sakal", SAKAL_AD[P.sakal]], ["Al_yanak", P.yanak ? "evet" : "hayir"],
    ["Elindeki", NESNE_AD[P.nesne]], ["Kaide", KAIDE_AD[P.kaide]], ["Isim", P.yazi1], ["Alt_satir", P.yazi2], ["Yazi_tipi", YAZI_TIPI[P.tip].ad],
    ...BOLGELER.map(([b, ad]) => [`Renk: ${ad}`, AD[P.renk[b]]]), ["Renk: Ten", AD[P.renk.ten]],
    ["Pim_payi_mm", m.A.pay], ["Kutle_g", olcum.kutleG.toFixed(0)], ["Sure_sa", olcum.sureSaat.toFixed(1)],
    [], ["Parca", "En_x_boy_x_yukseklik_mm", "Renk_bolgeleri", "Gram", "Dosya"],
    ...D.parcalar.map((p) => [p.ad, p.olcu.map((v) => v.toFixed(1)).join(" x "), p.bolgeler.join(" + "), p.gram.toFixed(1), DOSYALAR[p.dosya]]),
  ]), `${onEk()}_parcalar.csv`, "text/csv;charset=utf-8");
});

/** Blender için: her parçanın her rengi montaj duruşunda ayrı STL (base64), renk ve patlatma kayması */
function blenderPaketi() {
  if (!SON) return null;
  const b64 = (buf) => {
    const u = new Uint8Array(buf);
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const P = SON.P;
  return {
    k: SON.k, H: SON.m.yukseklikMm, boy: P.boy, ayar: { sapka: P.sapka, sakal: P.sakal, nesne: P.nesne, kaide: P.kaide },
    parcalar: SON.m.parcalar.flatMap((p) => p.kabuklar.map((s) => ({
      ad: p.ad, grup: p.dosya, bolge: s.bolge, renk: bolgeHex(s.bolge, P),
      ipek: BOLGE_RENGI[s.bolge][0] === "b" ? IPEK.has(P.renk[BOLGE_RENGI[s.bolge][1]]) : s.bolge === "celik",
      patla: p.patla.map((v) => v * SON.k), stl: b64(stl([geometriAl(s.man, SON.k)], p.ad)),
    }))),
  };
}

// ---------------------------------------------------------------- RENK TAKIMLARI
function paletYaz(ad) {
  const p = PALETLER[ad];
  if (p) alanlariYaz(Object.fromEntries(BOLGELER.map(([b]) => [`fa-renk-${b}`, p[b]])));
}
/** Bölge renkleri bir takımla aynıysa o takım, değilse "Kendi renklerim" seçili görünür */
function paletEsle() {
  const ad = Object.keys(PALETLER).find((k) => BOLGELER.every(([b]) => el(`fa-renk-${b}`).value === PALETLER[k][b])) || "ozel";
  if (el("fa-palet").value !== ad) el("fa-palet").value = ad;
}
let paletYaziliyor = false;

// ---------------------------------------------------------------- HAZIR ASKERLER
const YERLESIM = { "fa-y1-x": 0, "fa-y1-y": 2.3, "fa-y1-boy": 6.2, "fa-y2-x": 0, "fa-y2-y": -3.1, "fa-y2-boy": 3.7 };
const HAZIR = {
  klasik: { "fa-boy": "masa", "fa-palet": "klasik", "fa-renk-ten": "ten", "fa-sapka": "kalpak", "fa-sakal": "uzun", "fa-nesne": "asa", "fa-kaide": "kare", "fa-tip": "klasik", "fa-yazi1": "Mutlu Yıllar", "fa-yazi2": "2027" },
  pembe: { "fa-boy": "dev", "fa-palet": "pembe", "fa-renk-ten": "acikten", "fa-sapka": "tac", "fa-sakal": "kivircik", "fa-nesne": "asa", "fa-kaide": "yuvarlak", "fa-tip": "susli", "fa-yazi1": "Hoş Geldiniz", "fa-yazi2": "2027" },
  lacivert: { "fa-boy": "buyuk", "fa-palet": "lacivert", "fa-renk-ten": "ten", "fa-sapka": "migfer", "fa-sakal": "sivri", "fa-nesne": "kilic", "fa-kaide": "sekizgen", "fa-tip": "klasik", "fa-yazi1": "Evin Muhafızı", "fa-yazi2": "2027" },
  isimli: { "fa-boy": "masa", "fa-palet": "yesil", "fa-renk-ten": "ten", "fa-sapka": "tac", "fa-sakal": "uzun", "fa-nesne": "fener", "fa-kaide": "yuvarlak", "fa-tip": "modern", "fa-yazi1": "Defne", "fa-yazi2": "İlk yılbaşı 2027" },
  kar: { "fa-boy": "masa", "fa-palet": "beyaz", "fa-renk-ten": "acikten", "fa-sapka": "kalpak", "fa-sakal": "uzun", "fa-nesne": "asa", "fa-kaide": "sekizgen", "fa-tip": "susli", "fa-yazi1": "Mutlu Yıllar", "fa-yazi2": "2027" },
};
const YAZI_ALANI = ["fa-yazi1", "fa-yazi2"];
const PAKET_YAZISI = new Set(Object.values(HAZIR).flatMap((h) => YAZI_ALANI.map((a) => h[a])));
let yaziDokunuldu = false;
YAZI_ALANI.forEach((a) => el(a).addEventListener("input", (e) => { if (e.isTrusted) yaziDokunuldu = true; }));
/** Müşteri kendi yazısını yazdıysa paket onu ve yerini değiştirmez */
const kendiYazisi = () => yaziDokunuldu || YAZI_ALANI.some((a) => !PAKET_YAZISI.has(el(a).value));
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    const h = { ...HAZIR[b.dataset.hazir], ...YERLESIM, "fa-yanak": true };
    if (kendiYazisi()) for (const a of [...YAZI_ALANI, ...Object.keys(YERLESIM)]) delete h[a];
    alanlariYaz(h);
    paletYaz(h["fa-palet"]);
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
    S_.elleOynandi = false;
    if (gorunum !== "butun") gorunumSec("butun");
  });
});

// ---------------------------------------------------------------- BAĞLA
let gecikme = null;
const form = formBagla((t) => {
  if (t?.id === "fa-palet" && !paletYaziliyor) {
    paletYaziliyor = true;
    paletYaz(t.value);
    paletYaziliyor = false;
  } else if (t?.id?.startsWith("fa-renk-") && !paletYaziliyor) paletEsle();
  if (t?.id === "fa-bolge") el("fa-tekerlek").dataset.secim = `fa-renk-${t.value}`;
  if (t && ["fa-boy", "fa-sapka"].includes(t.id)) S_.elleOynandi = false;
  form?.boya();
  clearTimeout(gecikme);
  gecikme = setTimeout(() => S_.yenile?.(), 60);
});
document.fonts?.addEventListener?.("loadingdone", () => {
  onbellek.clear();
  yaziSurumu++;
  S_.yenile?.();
});
document.querySelector('[data-hazir="klasik"]')?.classList.add("on");
S_.dongu(kur, kareIsi);
