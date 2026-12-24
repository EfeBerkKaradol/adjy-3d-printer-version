/* ==========================================================================
   DALGA DUVAR HEYKELİ — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te, src/isci.js onu ayrı iş parçacığında kurar.
   Geometri çerçevesi: x yana, y duvardan öne, z şerit boyunca. Sahnede
   kamera −Y'de durduğu için model Z ekseninde 180° döner; yatay heykelde
   önce Y ekseninde 90° yatar. Duvar ve konsol "model" grubunun dışında.
   ========================================================================== */
import { THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi, formBagla, alanlariYaz, tabloYaz, sureYaz } from "../../_adjy/arac-ortak.js";
import { geoDan, b64, isciIstemcisi, duvarOdasi, sablonPdf } from "../../_adjy/duvar-ortak.js";
import { RENK } from "../../_adjy/duvar-renk.js";
import { SINIR, VARSAYILAN, YUVA, olcumHesap } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");
const BURGU_AD = ["burgusuz", "yarım tur burgu", "tam tur burgu"];

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const adet = Math.round(clamp(sayi("sh-adet", 2), ...SINIR.adet));
  return {
    S: {
      adet, boy: clamp(sayi("sh-boy", 600), ...SINIR.boy), kivrim: clamp(sayi("sh-kivrim", 80), ...SINIR.kivrim), burgu: Math.round(clamp(sayi("sh-burgu", 1), ...SINIR.burgu)),
      gen: clamp(sayi("sh-gen", 46), ...SINIR.gen), yatay: el("sh-yon").value === "yatay",
    },
    A: { ...VARSAYILAN, T: clamp(sayi("sh-kal", VARSAYILAN.T), 9, 14), gap: clamp(sayi("sh-ara", VARSAYILAN.gap), 8, 12), pay: clamp(sayi("sh-pay", 0.2), 0.1, 0.35) },
    renk: Array.from({ length: adet }, (_, i) => RENK[el(`sh-renk-${i + 1}`).value] || RENK.altin),
  };
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("sh-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.izgara.visible = false;
S_.sahne.getObjectByName("zemin").visible = false;
const oda = duvarOdasi(S_.sahne);
const MAT = Array.from({ length: 3 }, () => malzeme(0xffffff, { roughness: 0.45 }));

let SON = null, imza = "", bekliyor = false, gorunum = "duvar";
const iste = isciIstemcisi(new URL("./isci.js", import.meta.url).href, (m) => {
  bekle(false);
  if (m.hata) { bekliyor = false; el("sh-uyari").hidden = false; el("sh-uyari").textContent = "Bu ölçü kurulamadı, bir ayarı değiştirin."; return; }
  modelYaz(m);
});
let bekleZaman = 0;
function bekle(v) {
  clearTimeout(bekleZaman);
  if (v) bekleZaman = setTimeout(() => { el("sh-bekle").hidden = false; }, 250); else el("sh-bekle").hidden = true;
}

function kur() {
  const P = oku();
  for (let i = 1; i <= 3; i++) { const kapali = i > P.S.adet; el(`sh-renk-${i}-satir`).hidden = kapali; el(`sh-renk-${i}`).disabled = kapali; el(`sh-stl-${i}`).hidden = kapali; }
  P.renk.forEach((r, i) => MAT[i].color.set(r[1]));
  S_.kirli = true;
  const yeni = JSON.stringify([P.S, P.A]);
  if (yeni === imza) {
    if (SON && !bekliyor) { SON.P = P; bilgiYaz(); yayinla(); }
    return;
  }
  imza = yeni;
  if (window.__ADJY_SH) window.__ADJY_SH.hazir = false; // ölçüm ve görsel betikleri eski modeli okumasın
  el("sh-uyari").hidden = true;
  bekliyor = true;
  bekle(true);
  iste({ S: P.S, A: P.A });
}
const DIK = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI);
const YATIK = DIK.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2));

function modelYaz(m) {
  const P = oku(), donus = P.S.yatay ? YATIK : DIK;
  if (JSON.stringify([P.S, P.A]) !== imza) return; // ayar bu arada değişti, yenisi yolda
  bekliyor = false;
  const parcalar = m.parcalar.map((p) => ({ ...p, geo: geoDan(p), baskiGeo: p.baski ? geoDan(p.baski) : null }));
  S_.modeliYaz(parcalar.map((p) => {
    const o = ag(p.geo, MAT[p.serit], p.ad);
    o.quaternion.copy(donus);
    o.userData.bilgi = p;
    return o;
  }));
  const kutu = S_.kutu.clone();
  SON = { P, donus, parcalar, tek: { pim: geoDan(m.tek.pim), ayak: geoDan(m.tek.ayak) }, olcu: m.olcu, kontur: m.kontur, ayaklar: m.ayaklar, olcum: olcumHesap(parcalar), kutu };
  yerlestir();
  bilgiYaz();
  yayinla();
}

const f1 = (v, n = 1) => v.toFixed(n).replace(".", ",").replace(/,0$/, "");
const olcuYazi = () => { const b = SON.kutu; return `${f1((b.max.x - b.min.x) / 10)} × ${f1((b.max.z - b.min.z) / 10)} × ${f1(-b.min.y / 10)} cm`; };
/** Geometri çerçevesi → duvarın önden görünüşü [x, yukarı] */
const duvara = (x, z) => (SON.P.S.yatay ? [-z, -x] : [-x, z]);
function yayinla() {
  window.__ADJY_SH = {
    hazir: true,
    olcum: { kutleG: SON.olcum.kutleG, sureSaat: SON.olcum.sureSaat },
    olcu: olcuYazi(),
    durum: () => ({ ...SON.olcu, S: SON.P.S, olcum: SON.olcum, parcalar: SON.parcalar.map((p) => ({ ad: p.ad, tur: p.tur, serit: p.serit, hacim: p.hacim, yuzey: p.yuzey })) }),
    blender: blenderPaketi,
    gorunum: gorunumSec,
  };
}

// ---------------------------------------------------------------- GÖRÜNÜM
let olcuTazele = 0;
function yerlestir() {
  if (!SON) return;
  const parca = gorunum === "parca", boy = SON.P.S.boy;
  for (const o of S_.model.children) {
    const p = o.userData.bilgi, v = new THREE.Vector3();
    if (parca) v.set(0, p.tur === "ayak" ? -46 : 0, (p.sira - (p.say - 1) / 2) * 0.1 * boy);
    o.position.copy(v.applyQuaternion(SON.donus));
  }
  S_.model.updateMatrixWorld(true);
  S_.kutu.setFromObject(S_.model);
  S_.isik(S_.kutu);
  oda.goster(!parca);
  oda.kur(S_.kutu.min.z - 150);
  S_.sahne.background = parca ? null : new THREE.Color(0xd8d0c3);
  S_.bakis.set(...(parca ? [-1, -0.62, 0.16] : [-0.34, -1, 0.04]));
  S_.kutu.min.z -= (parca ? 0.12 : innerWidth < 760 ? 0.24 : 0.16) * Math.max(300, S_.kutu.max.z - S_.kutu.min.z);
  if (!S_.elleOynandi) S_.ortala();
  S_.kirli = true;
  clearTimeout(olcuTazele); // ölçü çizgileri kutuyu 250 ms saklar
  olcuTazele = setTimeout(() => { S_.kirli = true; }, 320);
}
function gorunumSec(g) {
  gorunum = g;
  for (const k of ["duvar", "parca"]) el(`sh-gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
  S_.elleOynandi = false;
  yerlestir();
}
for (const k of ["duvar", "parca"]) el(`sh-gor-${k}`).addEventListener("click", () => gorunumSec(k));

// ---------------------------------------------------------------- BİLGİ
function bilgiYaz() {
  const { P, olcu: o, olcum } = SON;
  el("sh-olcu-yazi").textContent = olcuYazi();
  tabloYaz(el("sh-tablo"), [
    ["Heykel", olcuYazi()], ["Biçim", `${P.S.adet} şerit · ${BURGU_AD[P.S.burgu]} · ${P.S.yatay ? "yatay" : "dikey"}`],
    ...P.renk.map((r, i) => [`${i + 1}. şerit`, `${SON.parcalar.filter((p) => p.serit === i && p.tur === "serit").length} parça · ${r[0]}`]),
    ["Şerit eni", o.gen < o.istenenGen ? `${f1(o.gen)} mm (eğim için daraltıldı)` : `${f1(o.gen)} mm`], ["En dik eğim", `${f1(o.egim, 0)}° (düşeyden)`],
    ["Pim", `${o.pimAdet} adet · ${f1(o.kw)} × 4,4 × ${f1(o.pimBoy)} mm`], ["Pim çevresi et", `${f1(o.pimEti)} mm`], ["Askı ayağı", `${o.ayakAdet} adet`], ["En uzun parça", `${f1(o.enBoy)} mm`],
    ["Filament (PLA)", `${f1(olcum.kutleG, 0)} g`], ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
function diz(geolar) {
  let x = 0;
  return geolar.map((q) => {
    const g = q.clone();
    g.computeBoundingBox();
    const b = g.boundingBox;
    g.translate(x - b.min.x, -b.min.y, -b.min.z);
    x += b.max.x - b.min.x + 20;
    return g;
  });
}
const kaydet = (geolar, ad) => indir(stl(diz(geolar), ad), `${ad}.stl`, "model/stl");
for (let i = 1; i <= 3; i++) el(`sh-stl-${i}`).addEventListener("click", () => {
  if (SON && i <= SON.P.S.adet) kaydet(SON.parcalar.filter((p) => p.tur === "serit" && p.serit === i - 1).map((p) => p.baskiGeo), `DUVAR_HEYKELI_serit-${i}_${dosyaAdi(SON.P.renk[i - 1][0])}`);
});
for (const tur of ["ayak", "pim"]) el(`sh-stl-${tur}`).addEventListener("click", () => {
  if (SON && SON.parcalar.some((p) => p.tur === tur)) kaydet(SON.parcalar.filter((p) => p.tur === tur).map(() => SON.tek[tur]), `DUVAR_HEYKELI_${tur}`);
});
el("sh-sablon").addEventListener("click", () => {
  if (!SON) return;
  const hatlar = SON.kontur.map((K) => [...K.map(([x, z, e]) => duvara(x - e, z)), ...[...K].reverse().map(([x, z, e]) => duvara(x + e, z)), duvara(K[0][0] - K[0][2], K[0][1])]);
  indir(sablonPdf({
    baslik: `Delme şablonu – duvar heykeli ${olcuYazi()}`,
    notlar: ["Yüzde 100 ölçekle yazdırın, sayfaları kesik çizgiden bindirip bantlayın. Artıların ortasını delin (Ø6 dübel).", "Vida: 4 × 40 mm yıldız başlı; başı duvardan 3,5 mm dışarıda kalsın. Gri hat şeridin duvardaki yeridir."],
    delikler: SON.ayaklar.flatMap((L, i) => L.map(([x, z], k) => { const [a, b] = duvara(x, z); return { x: a, y: b + YUVA.yol / 2, ad: `${i + 1}${k ? "B" : "A"}` }; })), hatlar,
  }), "DUVAR_HEYKELI_delme-sablonu.pdf", "application/pdf");
});
el("sh-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, olcu: o, olcum } = SON;
  indir(csv([
    ["Alan", "Deger"], ["Heykel", olcuYazi()], ["Serit", P.S.adet], ["Yon", P.S.yatay ? "yatay" : "dikey"], ["Burgu", BURGU_AD[P.S.burgu]], ...P.renk.map((r, i) => [`Renk_${i + 1}`, r[0]]),
    ["Parca", o.parca], ["Pim", o.pimAdet], ["Aski_ayagi", o.ayakAdet], ["En_uzun_parca_mm", o.enBoy.toFixed(1)], ["En_dik_egim", o.egim.toFixed(1)],
    ["Vida", `${o.ayakAdet} adet 4 x 40 mm yildiz basli, 6 mm dubel`], ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
  ]), "DUVAR_HEYKELI_bilgi.csv", "text/csv;charset=utf-8");
});
/** Blender için: parçalar geometri çerçevesinde; yön ve sıra bilgi'de */
function blenderPaketi() {
  if (!SON) return null;
  return {
    bilgi: { ...SON.olcu, yatay: SON.P.S.yatay, S: SON.P.S, renk: SON.P.renk.map((r) => r[1]), parcalar: SON.parcalar.map((p) => ({ ad: p.ad, tur: p.tur, serit: p.serit, sira: p.sira, say: p.say })) },
    stl: Object.fromEntries(SON.parcalar.map((p) => [p.ad, b64([p.geo])])),
  };
}

// ---------------------------------------------------------------- HAZIR HEYKELLER
const yaz = (adet, boy, kivrim, burgu, gen, yon, ...renk) => ({
  "sh-adet": adet, "sh-boy": boy, "sh-kivrim": kivrim, "sh-burgu": burgu, "sh-gen": gen, "sh-yon": yon, ...Object.fromEntries(renk.map((r, i) => [`sh-renk-${i + 1}`, r])),
});
const HAZIR = {
  ikili: yaz(2, 600, 80, 1, 46, "dikey", "altin", "siyah"),
  tek: yaz(1, 800, 100, 1, 60, "dikey", "bakir"),
  uclu: yaz(3, 700, 90, 2, 46, "dikey", "petrol", "krem", "altin"),
  sakin: yaz(2, 600, 100, 0, 52, "dikey", "kum", "ceviz"),
  yatay: yaz(2, 750, 80, 1, 50, "yatay", "lacivert", "kum"),
  mini: yaz(2, 400, 60, 1, 36, "dikey", "adacayi", "krem"),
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
  if (window.__ADJY_SH) window.__ADJY_SH.hazir = false;
  clearTimeout(gecikme);
  gecikme = setTimeout(() => S_.yenile?.(), 90);
});
document.querySelector('[data-hazir="ikili"]')?.classList.add("on");
S_.dongu(kur);
