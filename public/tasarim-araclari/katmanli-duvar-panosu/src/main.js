/* ==========================================================================
   KATMANLI YUVARLAK DUVAR PANOSU — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te, src/isci.js onu ayrı iş parçacığında kurar.
   Ayar değişince önce taslak (dilimsiz, kaba) görünür; basılacak parçalar
   gelene kadar hazir = false. Model grubu: katlar ve askı çemberi. Duvar,
   konsol ve vazolar grubun dışında. STL'ler baskı duruşunda.
   ========================================================================== */
import { THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi, formBagla, alanlariYaz, tabloYaz, sureYaz } from "../../_adjy/arac-ortak.js";
import { geoDan, b64, isciIstemcisi, duvarOdasi, sablonPdf } from "../../_adjy/duvar-ortak.js";
import { RENK } from "../../_adjy/duvar-renk.js";
import { BICIMLER, DOKULAR, SINIR, VARSAYILAN, YUVA, CEMBER, olcumHesap } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");
const BICIM_AD = { dalga: "Dalga ve güneş", tutulma: "Ay tutulması", halka: "Ağaç halkası", catlak: "Çatlak" };
const DOKU_AD = { duz: "Düz", ahsap: "Ahşap damarı", firca: "Fırça izi" };

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const sec = (id, liste) => (liste.includes(el(id).value) ? el(id).value : liste[0]);
  const kat = Math.round(clamp(sayi("kd-kat", 4), ...SINIR.kat));
  return {
    S: {
      D: clamp(sayi("kd-cap", 280), ...SINIR.D), kat, bicim: sec("kd-bicim", BICIMLER), doku: sec("kd-doku", DOKULAR),
      desen: Math.round(clamp(sayi("kd-desen", 3), ...SINIR.desen)), don: clamp(sayi("kd-don", 0), ...SINIR.don),
    },
    A: { ...VARSAYILAN, T: clamp(sayi("kd-taban", VARSAYILAN.T), 1.6, 4), kabarik: clamp(sayi("kd-kabarik", VARSAYILAN.kabarik), 1.6, 5), pay: clamp(sayi("kd-pay", 0.2), 0.1, 0.4) },
    renk: Array.from({ length: kat }, (_, i) => RENK[el(`kd-renk-${i + 1}`).value] || RENK.mese),
  };
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("kd-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.izgara.visible = false;
S_.sahne.getObjectByName("zemin").visible = false;
const oda = duvarOdasi(S_.sahne);
const MAT = Array.from({ length: 6 }, () => malzeme(0xffffff, { roughness: 0.68 }));
const cemberMat = MAT[0]; // çember 1. katla aynı filament

let SON = null, imza = "", bekliyor = false, gorunum = "duvar";
const iste = isciIstemcisi(new URL("./isci.js", import.meta.url).href, (m) => {
  if (m.hata) { bekliyor = false; bekle(false); el("kd-uyari").hidden = false; el("kd-uyari").textContent = "Bu ölçü kurulamadı, bir ayarı değiştirin."; return; }
  modelYaz(m);
});
let bekleZaman = 0;
function bekle(v) {
  clearTimeout(bekleZaman);
  if (v) bekleZaman = setTimeout(() => { el("kd-bekle").hidden = false; }, 250); else el("kd-bekle").hidden = true;
}

function kur() {
  const P = oku();
  for (let i = 1; i <= 6; i++) { const kapali = i > P.S.kat; el(`kd-renk-${i}-satir`).hidden = kapali; el(`kd-renk-${i}`).disabled = kapali; el(`kd-stl-${i}`).hidden = kapali; }
  P.renk.forEach((r, i) => MAT[i].color.set(r[1]));
  S_.kirli = true;
  const yeni = JSON.stringify([P.S, P.A]);
  if (yeni === imza) {
    if (SON && !bekliyor) { SON.P = P; bilgiYaz(); yayinla(); }
    return;
  }
  imza = yeni;
  if (window.__ADJY_KD) window.__ADJY_KD.hazir = false; // ölçüm ve görsel betikleri eski modeli okumasın
  el("kd-uyari").hidden = true;
  bekliyor = true;
  bekle(true);
  iste({ S: P.S, A: P.A });
}
function modelYaz(m) {
  const P = oku();
  if (JSON.stringify([P.S, P.A]) !== imza) return; // ayar bu arada değişti, yenisi yolda
  const parcalar = m.parcalar.map((p) => ({ ...p, geo: geoDan(p) }));
  S_.modeliYaz(parcalar.map((p) => {
    const o = ag(p.geo, p.kat < 0 ? cemberMat : MAT[p.kat], p.ad);
    o.rotation.x = Math.PI / 2; // panonun önü +Z → kameraya (−Y)
    o.userData.kat = p.kat;
    o.userData.z = p.z;
    return o;
  }));
  SON = { P, taslak: !!m.taslak, parcalar, olcu: m.olcu, aski: m.aski, olcum: m.taslak ? SON?.olcum : olcumHesap(parcalar, P.S.doku) };
  yerlestir();
  if (m.taslak) return;
  bekliyor = false;
  bekle(false);
  bilgiYaz();
  yayinla();
}

const f1 = (v, n = 1) => v.toFixed(n).replace(".", ",").replace(/,0$/, "");
const olcuYazi = () => `Ø${f1(SON.olcu.D / 10)} × ${f1(SON.olcu.derin / 10)} cm`;
function yayinla() {
  window.__ADJY_KD = {
    hazir: true,
    olcum: { kutleG: SON.olcum.kutleG, sureSaat: SON.olcum.sureSaat },
    olcu: olcuYazi(),
    durum: () => ({ ...SON.olcu, S: SON.P.S, olcum: SON.olcum, parcalar: SON.parcalar.map((p) => ({ ad: p.ad, kat: p.kat, en: p.en, hacim: p.hacim, yuzey: p.yuzey })) }),
    blender: blenderPaketi,
    gorunum: gorunumSec,
  };
}

// ---------------------------------------------------------------- GÖRÜNÜM
let olcuTazele = 0;
function yerlestir() {
  if (!SON) return;
  const parca = gorunum === "parca", D = SON.olcu.D, ara = 0.2 * D;
  for (const o of S_.model.children) o.position.y = -(o.userData.z + (parca ? (o.userData.kat + 1) * ara : 0));
  S_.model.updateMatrixWorld(true);
  S_.kutu.setFromObject(S_.model);
  S_.isik(S_.kutu);
  oda.goster(!parca);
  oda.kur(-D / 2 - 130);
  S_.sahne.background = parca ? null : new THREE.Color(0xd8d0c3);
  S_.bakis.set(...(parca ? [-1.15, -0.85, 0.34] : [-0.26, -1, 0.05]));
  S_.kutu.min.z -= (parca ? 0.12 : innerWidth < 760 ? 0.34 : 0.24) * D; // alttaki düğmeler ölçü yazısını örtmesin
  if (!S_.elleOynandi) S_.ortala();
  S_.kirli = true;
  clearTimeout(olcuTazele); // ölçü çizgileri kutuyu 250 ms saklar
  olcuTazele = setTimeout(() => { S_.kirli = true; }, 320);
}
function gorunumSec(g) {
  gorunum = g;
  for (const k of ["duvar", "parca"]) el(`kd-gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
  S_.elleOynandi = false;
  yerlestir();
}
for (const k of ["duvar", "parca"]) el(`kd-gor-${k}`).addEventListener("click", () => gorunumSec(k));

// ---------------------------------------------------------------- BİLGİ
function bilgiYaz() {
  const { P, olcu: o, olcum } = SON;
  el("kd-olcu-yazi").textContent = olcuYazi();
  const kat = P.renk.map((r, i) => { const L = SON.parcalar.filter((p) => p.kat === i); return [`${i + 1}. kat`, `${L.length} parça · ${r[0]}`]; });
  tabloYaz(el("kd-tablo"), [
    ["Pano", olcuYazi()], ["Desen", `${BICIM_AD[P.S.bicim]} ${P.S.desen} · ${DOKU_AD[P.S.doku]}`], ...kat,
    ["Askı çemberi", `${SON.parcalar.filter((p) => p.kat < 0).length} parça · Ø${f1(2 * o.cemberR + CEMBER.g)} mm`],
    ["Pim", `${o.pim} adet Ø4,6`], ["En büyük parça", `${f1(o.enBuyuk)} mm`], ["Vida arası", `${f1(o.askiAra)} mm`], ["Vidadan üst kenara", `${f1(o.askiUst)} mm`],
    ["Filament (PLA)", `${f1(olcum.kutleG, 0)} g`], ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
/** Parçalar tablaya hizalı ve aralıklı; üretim projesi her birini ayrı nesne yapar */
function diz(L) {
  let x = 0;
  return L.map((p) => {
    const g = p.geo.clone().rotateZ((p.aci * Math.PI) / 180);
    g.computeBoundingBox();
    const b = g.boundingBox;
    g.translate(x - b.min.x, -b.min.y, -b.min.z);
    x += b.max.x - b.min.x + 8;
    return g;
  });
}
function stlIndir(kat, ad) {
  if (!SON || SON.taslak) return;
  const L = SON.parcalar.filter((p) => p.kat === kat);
  if (L.length) indir(stl(diz(L), ad), `${ad}.stl`, "model/stl");
}
for (let i = 1; i <= 6; i++) el(`kd-stl-${i}`).addEventListener("click", () => { if (SON && i <= SON.P.S.kat) stlIndir(i - 1, `DUVAR_PANOSU_kat-${i}_${dosyaAdi(SON.P.renk[i - 1][0])}`); });
el("kd-stl-cember").addEventListener("click", () => SON && stlIndir(-1, `DUVAR_PANOSU_cember_${dosyaAdi(SON.P.renk[0][0])}`));
el("kd-sablon").addEventListener("click", () => {
  if (!SON || SON.taslak) return;
  const o = SON.olcu, R = o.D / 2, yay = Array.from({ length: 121 }, (_, i) => { const a = (i / 120) * Math.PI * 2; return [R * Math.sin(a), R * Math.cos(a)]; });
  indir(sablonPdf({
    baslik: `Delme şablonu – pano Ø${f1(o.D / 10)} cm`,
    notlar: ["Yüzde 100 ölçekle yazdırın. Şablonu duvara düz bantlayın, artıların ortasını delin (Ø6 dübel).", `Vida: 4 × 40 mm; başı duvardan 3,5 mm dışarıda kalsın. Pano, deliklerin ${f1(o.askiUst, 0)} mm üstünde biter.`],
    delikler: SON.aski.map(([x, y], i) => ({ x, y: y + YUVA.yol / 2, ad: i ? "2" : "1" })), hatlar: [yay],
  }), "DUVAR_PANOSU_delme-sablonu.pdf", "application/pdf");
});
el("kd-csv").addEventListener("click", () => {
  if (!SON || SON.taslak) return;
  const { P, olcu: o, olcum } = SON;
  indir(csv([
    ["Alan", "Deger"], ["Pano", olcuYazi()], ["Desen", `${BICIM_AD[P.S.bicim]} no ${P.S.desen}, ${P.S.don} derece`], ["Yuzey", DOKU_AD[P.S.doku]],
    ...P.renk.map((r, i) => [`Kat_${i + 1}`, r[0]]), ["Parca", SON.parcalar.length], ["Pim", o.pim], ["En_buyuk_parca_mm", o.enBuyuk.toFixed(1)],
    ["Vida_arasi_mm", o.askiAra.toFixed(1)], ["Vidadan_ust_kenara_mm", o.askiUst.toFixed(1)], ["Vida", "2 adet 4 x 40 mm yildiz basli, 6 mm dubel"],
    ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
  ]), "DUVAR_PANOSU_bilgi.csv", "text/csv;charset=utf-8");
});
/** Blender için: parçalar kendi çerçevesinde (ön +Z), kat yüksekliği bilgi'de */
function blenderPaketi() {
  if (!SON || SON.taslak) return null;
  return {
    bilgi: { ...SON.olcu, renk: SON.P.renk.map((r) => r[1]), parcalar: SON.parcalar.map((p) => ({ ad: p.ad, kat: p.kat, z: p.z })) },
    stl: Object.fromEntries(SON.parcalar.map((p) => [p.ad, b64([p.geo])])),
  };
}

// ---------------------------------------------------------------- HAZIR PANOLAR
const yaz = (bicim, doku, cap, kat, desen, don, ...renk) => ({
  "kd-bicim": bicim, "kd-doku": doku, "kd-cap": cap, "kd-kat": kat, "kd-desen": desen, "kd-don": don, ...Object.fromEntries(renk.map((r, i) => [`kd-renk-${i + 1}`, r])),
});
const HAZIR = {
  dalga: yaz("dalga", "ahsap", 280, 4, 3, 0, "ceviz", "altin", "kahve", "mese"),
  tutulma: yaz("tutulma", "firca", 300, 5, 4, 0, "siyah", "bakir", "kahve", "mese", "krem"),
  halka: yaz("halka", "ahsap", 300, 5, 5, 0, "siyah", "ceviz", "kahve", "mese", "kum"),
  damar: yaz("catlak", "firca", 300, 4, 2, 0, "altin", "ceviz", "antrasit", "siyah"),
  gece: yaz("dalga", "firca", 380, 5, 8, 0, "siyah", "krem", "lacivert", "petrol", "adacayi"),
  mini: yaz("tutulma", "duz", 200, 3, 6, 0, "kiremit", "kum", "krem"),
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    alanlariYaz(HAZIR[b.dataset.hazir] || {});
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
    S_.elleOynandi = false;
    S_.yenile?.();
  });
});

// ---------------------------------------------------------------- BAĞLA
let gecikme = null;
formBagla(() => {
  if (window.__ADJY_KD) window.__ADJY_KD.hazir = false;
  clearTimeout(gecikme);
  gecikme = setTimeout(() => S_.yenile?.(), 110);
});
document.querySelector('[data-hazir="dalga"]')?.classList.add("on");
S_.dongu(kur);
