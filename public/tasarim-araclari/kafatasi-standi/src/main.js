/* ==========================================================================
   KURU KAFA OYUNCU STANDI — arayüz, sahne, çıktılar

   Kafa kaynak/<yüzey><çene>.bin'den gelir (scripts/kafatasi-uret.mjs), boya
   göre ölçeklenir. Kaide, kol yuvası ve plaka src/geometri.js'te kurulur.
   "model" grubundakiler basılır; kulaklık ve oyun kolu yalnız önizleme.
   ========================================================================== */
import { THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi, formBagla, alanlariYaz, tabloYaz, sureYaz } from "../../_adjy/arac-ortak.js";
import { geoHazir } from "../../_adjy/geo.js";
import { binOku, normalli, agdan, olc, kati } from "../../_adjy/yontu.js";
import { YAZI_TIPI, yaziKontur, harfKati, tipleriBekle } from "../../_adjy/plaket.js";
import { RENK, IPEK, f1, secim, renkSec, boya, goster, geo, tablaya, b64, devrilme, hazirBagla, gorunumBagla } from "../../_adjy/heykel-ortak.js";
import { standKur, HK, BOY } from "./geometri.js";
import { kulaklikKur } from "./esya.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const PARCALAR = ["kafa", "kaide", "yuva", "plaket", "harf"];
const PARCA_AD = { kafa: "Kafa", kaide: "Kaide", yuva: "Kol yuvası", plaket: "İsim plakası", harf: "Plaka harfleri" };
const DOSYA = { kafa: "KAFA", kaide: "KAIDE", yuva: "KOL_YUVASI", plaket: "PLAKA", harf: "PLAKA_HARF" };
const BICIM_AD = { yalin: "Yalın", faset: "Fasetli", suslu: "Çiçek oymalı" };

function oku() {
  return {
    bicim: secim("kk-bicim", ["yalin", "faset", "suslu"]), acik: secim("kk-cene", ["kapali", "acik"]) === "acik" ? 1 : 0,
    boy: clamp(sayi("kk-boy", 214), 200, 230), kol: secim("kk-kol", ["var", "yok"]) === "var", tur: secim("kk-kaide", ["oval", "kose"]),
    yazi: el("kk-yazi").value.trim().slice(0, 14), tip: YAZI_TIPI[el("kk-tip").value] ? el("kk-tip").value : "modern",
    renk: { kafa: renkSec("kk-renk-kafa", "krem"), kaide: renkSec("kk-renk-kaide", "siyah"), yuva: renkSec("kk-renk-yuva", "siyah"), yazi: renkSec("kk-renk-yazi", "krem") },
  };
}
const parcaRengi = (P, k) => P.renk[{ kafa: "kafa", kaide: "kaide", yuva: "yuva", plaket: "kaide", harf: "yazi" }[k]];

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("kk-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.5, -1, 0.3);
S_.izgara.visible = false;
const MAT = Object.fromEntries(PARCALAR.map((k) => [k, malzeme(0xffffff)]));
const esya = new THREE.Group();
esya.name = "esya-onizleme";
S_.sahne.add(esya);
const E_MAT = { bant: malzeme(0x2b2d31, { roughness: 0.42 }), yastik: malzeme(0x3a3c41, { roughness: 0.9 }), govde: malzeme(0xd9dbde, { roughness: 0.45 }), tus: malzeme(0x2b2d31, { roughness: 0.5 }) };

// ---------------------------------------------------------------- MODEL
/* Filament ve süre: Anycubic Slicer Next, Kobra S1, 0,2 mm, 3 çevre, %10 yıldırım
   dolgu; dört kurulumda dilimlenen parçalara oturtuldu. A: mm², V: mm³ */
const OLCUM = {
  kafa: (p, b) => ({ g: p.A * (b === "suslu" ? 1.516e-3 : 1.473e-3), sa: p.A * { yalin: 4.12e-5, faset: 4.38e-5, suslu: 5.81e-5 }[b] }),
  kaide: (p) => ({ g: p.A * 1.402e-3, sa: p.A * 3.31e-5 }),
  yuva: (p) => ({ g: p.A * 1.432e-3, sa: p.A * 3.18e-5 }),
  plaket: (p) => ({ g: p.V * 8.2e-4, sa: p.V * 2.3e-5 }),
  harf: (p) => ({ g: p.V * 1.24e-3, sa: 0.1 }), // renk değişimi
};
let wasm = null, SON = null, imza = "", gorunum = "esya", sira = 0;
const kafalar = new Map(), kollar = {};
/** Kafa: çözülmüş ağ, gölgelendirme ve taban kesiti (bir kez) */
function kafaAl(ad) {
  if (!kafalar.has(ad)) kafalar.set(ad, binOku(new URL(`../kaynak/${ad}.bin`, import.meta.url)).then((m) => {
    const g = geo(normalli(m, ad.startsWith("faset") ? 0.9995 : 0.8)), M = kati(wasm, m), taban = M.slice(1.5);
    M.delete();
    return { g, taban, ...olc(m) };
  }));
  return kafalar.get(ad);
}

/** Yeni model kurulurken köprü eski ölçümü okumasın */
const mesgul = () => { if (window.__ADJY_KK) window.__ADJY_KK.hazir = false; };
async function kur() {
  const P = oku(), yazili = !!P.yazi;
  goster("kk-renk-yuva", P.kol);
  goster("kk-tip", yazili);
  goster("kk-renk-yazi", yazili);
  for (const k of PARCALAR) boya(MAT[k], parcaRengi(P, k));
  S_.kirli = true;
  const yeni = JSON.stringify([P.bicim, P.acik, P.boy, P.kol, P.tur, P.yazi, yazili && P.tip]);
  if (yeni === imza) { // yalnız renk değişti; model hâlâ kuruluyorsa bitince okunur
    if (SON?.imza === yeni) { SON.P = P; bilgiYaz(); yayinla(); }
    return;
  }
  imza = yeni;
  mesgul();
  const no = ++sira;
  const K = await kafaAl(`${P.bicim}${P.acik}`);
  if (no !== sira) return; // bu arada ayar değişti
  const s = (P.boy - HK) / BOY[P.acik], plakH = P.kol ? 30 : 34;
  const yk = yaziKontur(P.yazi, P.tip, { enAz: P.kol ? 42 : 56, enCok: P.kol ? 42 : 92, h: plakH });
  const R = standKur(wasm, K.taban, { s, H: BOY[P.acik], tur: P.tur, kol: P.kol, yazi: yk ? { w: yk.w, h: plakH } : null });
  const parca = { kaide: R.kaide, yuva: R.kol, plaket: R.plaket, harf: yk ? harfKati(wasm.CrossSection, yk.dong, plakH).translate([0, R.yaziY, 0]) : null };
  const g = { kafa: K.g.clone().scale(s, s, s).translate(0, 0, HK) }, o = { kafa: { V: K.V * s ** 3, A: K.A * s ** 2, m: K.m.map((v, i) => v * s + (i === 2 ? HK : 0)) } }, denetim = {};
  for (const [k, m] of Object.entries(parca)) {
    if (!m) continue;
    const a = agdan(m);
    g[k] = geo(normalli(a, 0.8));
    o[k] = olc(a);
    denetim[k] = { durum: String(m.status()), kabuk: m.decompose().length };
  }
  const kutle = Object.fromEntries(Object.entries(o).map(([k, p]) => [k, OLCUM[k](p, P.bicim)]));
  // Taban noktaları ve devrilme: yüksüz, kulaklıkla (330 g), kol takılı (260 g)
  const taban = [];
  for (const k of ["kaide", "yuva"]) if (g[k]) { const p = g[k].attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0.7) taban.push([p.getX(i), p.getY(i)]); }
  const ml = Object.keys(kutle).map((k) => [kutle[k].g, o[k].m]), kulak = [330, [0, 12 * s, P.boy - 62]];
  const denge = { bos: devrilme(ml, taban), kulaklik: devrilme([...ml, kulak], taban) };
  if (R.kolYer) denge.ikisi = devrilme([...ml, kulak, [260, [0, R.kolYer.y + 25, R.kolYer.z + 22]]], taban);
  for (const m of Object.values(parca)) m?.delete();
  S_.modeliYaz(PARCALAR.filter((k) => g[k]).map((k) => ag(g[k], MAT[k], k)));
  // Eşyalar gerçek ölçüde ve gerçek yerinde
  for (const m of [...esya.children]) { esya.remove(m); if (!m.userData.kalici) m.geometry.dispose(); }
  const kl = kulaklikKur(wasm.Manifold, { zUst: P.boy, ic: 67 * s + 3, y0: 12 * s });
  for (const k of ["bant", "yastik"]) { esya.add(ag(geo(normalli(agdan(kl[k]), 0.8)), E_MAT[k], `${k}-onizleme`)); kl[k].delete(); }
  if (R.kolYer) for (const k of ["govde", "tus"]) {
    kollar[k] ||= binOku(new URL(`../kaynak/esya-${k}.bin`, import.meta.url)).then((m) => geo(normalli(m, 0.7)).translate(0, 29, 15));
    const kg = await kollar[k];
    if (no !== sira) return;
    const m = ag(kg, E_MAT[k], `${k}-onizleme`);
    m.userData.kalici = true;
    m.rotation.x = (R.kolYer.egim * Math.PI) / 180;
    m.position.set(0, R.kolYer.y + 0.6, R.kolYer.z + 0.2);
    esya.add(m);
  }
  const boyut = S_.kutu.getSize(new THREE.Vector3());
  const kutu = Object.fromEntries(Object.entries(g).map(([k, q]) => { q.computeBoundingBox(); return [k, q.boundingBox.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(1))]; }));
  SON = { imza: yeni, P: oku(), s, R: { tepe: R.tepe, kolYer: R.kolYer }, g, o, kutle, denge, denetim, boyut, kutu, olcum: { kutleG: Object.values(kutle).reduce((t, x) => t + x.g, 0), sureSaat: Object.values(kutle).reduce((t, x) => t + x.sa, 0) } };
  yerlestir();
  bilgiYaz();
  yayinla();
}

const olcuYazi = () => { const b = SON.boyut; return `${f1(b.x / 10)} × ${f1(b.y / 10)} × ${f1(b.z / 10)} cm`; };
function yayinla() {
  window.__ADJY_KK = {
    hazir: true, olcu: olcuYazi(), olcum: SON.olcum, gorunum: gorunumSec, blender: blenderPaketi,
    durum: () => ({ s: SON.s, ...SON.R, o: SON.o, kutle: SON.kutle, denge: SON.denge, denetim: SON.denetim, kutu: SON.kutu, olcum: SON.olcum }),
  };
}

// ---------------------------------------------------------------- GÖRÜNÜM
let olcuTazele = 0;
function yerlestir() {
  if (!SON) return;
  const ayri = gorunum === "parca", dar = innerWidth < 760;
  esya.visible = gorunum === "esya";
  for (const m of S_.model.children) m.position.set(0, !ayri ? 0 : { yuva: -55, plaket: SON.P.kol ? -80 : -30, harf: SON.P.kol ? -80 : -30 }[m.name] || 0, ayri && m.name === "kafa" ? 50 : 0);
  S_.model.updateMatrixWorld(true);
  S_.kutu.setFromObject(S_.model);
  S_.isik(S_.kutu);
  if (esya.visible) { const e = new THREE.Box3().setFromObject(esya); S_.kutu.union(e); }
  S_.kutu.min.z -= (dar ? 0.28 : 0.16) * SON.P.boy; // alttaki düğmeler kaideyi örtmesin
  if (!S_.elleOynandi) S_.ortala();
  S_.kirli = true;
  clearTimeout(olcuTazele); // ölçü çizgileri kutuyu 250 ms saklar
  olcuTazele = setTimeout(() => { S_.kirli = true; }, 320);
}
const gorunumSec = gorunumBagla("kk", ["esya", "montaj", "parca"], (g) => { gorunum = g; S_.elleOynandi = false; yerlestir(); });

function bilgiYaz() {
  const { P, kutle, olcum, denge, g, kutu } = SON;
  el("kk-olcu-yazi").textContent = olcuYazi();
  for (const k of PARCALAR) el(`kk-stl-${k}`).hidden = !g[k];
  tabloYaz(el("kk-tablo"), [
    ["Stand", `${BICIM_AD[P.bicim]}, çene ${P.acik ? "açık" : "kapalı"}, ${olcuYazi()}`],
    ...PARCALAR.filter((k) => g[k]).map((k) => [PARCA_AD[k], `${kutu[k].map((v) => f1(v, 0)).join(" × ")} mm · ${f1(kutle[k].g, 0)} g · ${RENK[parcaRengi(P, k)][0]}`]),
    ["Devrilme açısı", `boş ${f1(denge.bos.aci, 0)}° · kulaklıkla ${f1(denge.kulaklik.aci, 0)}°${denge.ikisi ? ` · kolla ${f1(denge.ikisi.aci, 0)}°` : ""}`],
    ["Filament (PLA)", `${f1(olcum.kutleG, 0)} g`],
    ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
/** Baskı duruşu: kafa ve kaide ayakta, yuva yan yatık, plaka ve harfleri aynı orijinde sırtüstü */
function baskiGeo(k) {
  if (k === "yuva") return tablaya(SON.g[k], (g) => g.rotateY(Math.PI / 2));
  if (k !== "plaket" && k !== "harf") return tablaya(SON.g[k]);
  const p = SON.g.plaket.clone().rotateX(-Math.PI / 2);
  p.computeBoundingBox();
  const b = p.boundingBox;
  return SON.g[k].clone().rotateX(-Math.PI / 2).translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
}
const parcaAdi = (k) => `OYUNCU_${DOSYA[k]}_${dosyaAdi(RENK[parcaRengi(SON.P, k)][0])}`;
for (const k of PARCALAR) el(`kk-stl-${k}`).addEventListener("click", () => {
  if (SON?.g[k]) indir(stl([baskiGeo(k)], parcaAdi(k)), `${parcaAdi(k)}.stl`, "model/stl");
});
el("kk-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, denge, kutu, g, olcum } = SON;
  indir(csv([
    ["Alan", "Deger"], ["Yuzey", BICIM_AD[P.bicim]], ["Cene", P.acik ? "acik" : "kapali"], ["Stand_boyu_mm", P.boy], ["Kol_yuvasi", P.kol ? "var" : "yok"], ["Kaide", P.tur], ["Yazi", P.yazi || "-"],
    ...PARCALAR.filter((k) => g[k]).flatMap((k) => [[`${DOSYA[k]}_mm`, kutu[k].join(" x ")], [`${DOSYA[k]}_renk`, RENK[parcaRengi(P, k)][0]]]),
    ["Devrilme_kulaklikla", denge.kulaklik.aci.toFixed(1)], ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
  ]), "OYUNCU_STANDI_bilgi.csv", "text/csv;charset=utf-8");
});

/** Blender için (scripts/figur-sahne.py): basılan parçalar ve eşyalar montaj duruşunda, STL base64 */
function blenderPaketi() {
  if (!SON) return null;
  const e = Object.fromEntries(esya.children.map((m) => { m.updateMatrix(); return [`esya-${m.name.split("-")[0]}`, b64(m.geometry.clone().applyMatrix4(m.matrix), "esya")]; }));
  return {
    bilgi: {
      ...SON.R, s: SON.s, boy: SON.P.boy, bicim: SON.P.bicim, boyut: SON.boyut.toArray(),
      parca: [...Object.keys(SON.g).map((k) => ({ ad: k, grup: k, renk: RENK[parcaRengi(SON.P, k)][1], ipek: IPEK.has(parcaRengi(SON.P, k)) })), ...Object.keys(e).map((k) => ({ ad: k, grup: k, renk: "#2b2d31", ipek: false }))],
    },
    stl: { ...Object.fromEntries(Object.entries(SON.g).map(([k, g]) => [k, b64(g, "oyuncu standi")])), ...e },
  };
}

// ---------------------------------------------------------------- HAZIR STANDLAR
const paket = (bicim, cene, boy, kol, kaide, rk, rd, ry, yazi = "", tip = "modern", rz = rk) => ({
  alan: { "kk-bicim": bicim, "kk-cene": cene, "kk-boy": boy, "kk-kol": kol, "kk-kaide": kaide, "kk-renk-kafa": rk, "kk-renk-kaide": rd, "kk-renk-yuva": ry, "kk-renk-yazi": rz },
  yazi: { "kk-yazi": yazi }, tip: { "kk-tip": tip },
});
hazirBagla({
  klasik: paket("yalin", "kapali", 214, "var", "oval", "krem", "siyah", "siyah"),
  fasetli: paket("faset", "acik", 226, "var", "kose", "kirmizi", "siyah", "antrasit"),
  cicek: paket("suslu", "kapali", 216, "var", "oval", "beyaz", "koyuyesil", "koyuyesil"),
  altin: paket("suslu", "acik", 226, "yok", "kose", "altin", "siyah", "siyah", "Kaptan", "klasik"),
  gece: paket("yalin", "acik", 226, "var", "kose", "antrasit", "siyah", "kirmizi", "GECE", "modern", "kirmizi"),
  sade: paket("yalin", "kapali", 206, "yok", "oval", "beyaz", "antrasit", "antrasit"),
  mor: paket("faset", "kapali", 212, "var", "kose", "mor", "siyah", "turuncu", "Atlas", "modern", "turuncu"),
}, alanlariYaz, () => { mesgul(); S_.elleOynandi = false; S_.yenile?.(); });

// ---------------------------------------------------------------- BAĞLA
let gecikme = null;
formBagla(() => { clearTimeout(gecikme); gecikme = setTimeout(() => S_.yenile?.(), 90); });
document.querySelector('[data-hazir="klasik"]')?.classList.add("on");
wasm = await geoHazir();
await Promise.all([tipleriBekle(), kafaAl("yalin0")]);
document.fonts?.addEventListener?.("loadingdone", () => { if (SON?.P.yazi) { imza = ""; S_.yenile?.(); } });
S_.dongu(kur);
