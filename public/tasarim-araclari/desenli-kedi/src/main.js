/* ==========================================================================
   DESENLİ KEDİ HEYKELİ — arayüz, sahne, çıktılar

   Desenli gövde ve baş kaynak/*.bin'den gelir (scripts/desenli-kedi-uret.mjs),
   boya göre ölçeklenir. Tasma, kaide ve plaka src/geometri.js'te kurulur.
   ========================================================================== */
import { THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi, formBagla, alanlariYaz, tabloYaz, sureYaz } from "../../_adjy/arac-ortak.js";
import { geoHazir } from "../../_adjy/geo.js";
import { binOku, normalli, agdan, olc } from "../../_adjy/yontu.js";
import { YAZI_TIPI, yaziKontur, harfKati, tipleriBekle } from "../../_adjy/plaket.js";
import { RENK, IPEK, f1, secim, renkSec, boya, goster, geo, tablaya, b64, devrilme, hazirBagla, gorunumBagla } from "../../_adjy/heykel-ortak.js";
import { tasmaKur, kaideKur, BOY } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const PARCALAR = ["govde", "bas", "tasma", "kaide", "plaket", "harf"];
const PARCA_AD = { govde: "Gövde", bas: "Baş", tasma: "Tasma", kaide: "Kaide", plaket: "İsim plakası", harf: "Plaka harfleri" };
const DOSYA = { govde: "GOVDE", bas: "BAS", tasma: "TASMA", kaide: "KAIDE", plaket: "PLAKA", harf: "PLAKA_HARF" };
const DESEN_AD = { yaprak: "Yaprak", sarmal: "Sarmal", petek: "Petek", organik: "Organik" }, YOG = ["seyrek", "orta", "sik"], PLAK = 14;

function oku() {
  return {
    desen: secim("dk-desen", Object.keys(DESEN_AD)), yog: YOG.indexOf(secim("dk-yog", YOG)), boy: clamp(sayi("dk-boy", 180), 150, 230),
    kulak: secim("dk-kulak", ["dik", "yana", "bukuk"]), goz: secim("dk-goz", ["acik", "uykulu"]), kuyruk: secim("dk-kuyruk", ["one", "yana", "yukari"]), led: secim("dk-led", ["yok", "var"]) === "var",
    yazi: el("dk-yazi").value.trim().slice(0, 14), tip: YAZI_TIPI[el("dk-tip").value] ? el("dk-tip").value : "modern",
    renk: { govde: renkSec("dk-renk-govde", "turuncu"), bas: renkSec("dk-renk-bas", "turuncu"), tasma: renkSec("dk-renk-tasma", "lacivert"), kaide: renkSec("dk-renk-kaide", "krem"), yazi: renkSec("dk-renk-yazi", "lacivert") },
  };
}
const parcaRengi = (P, k) => P.renk[{ plaket: "kaide", harf: "yazi" }[k] || k];

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("dk-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-1, -0.95, 0.3);
S_.izgara.visible = false;
const MAT = Object.fromEntries(PARCALAR.map((k) => [k, malzeme(0xffffff)]));
MAT.govde.side = THREE.DoubleSide;
// LED mum yalnız önizleme
const mum = new THREE.Group();
mum.name = "mum-onizleme";
{
  const g = new THREE.CylinderGeometry(18.5, 18.5, 15, 48).rotateX(Math.PI / 2).translate(0, 0, 7.5), a = new THREE.SphereGeometry(4, 24, 16).scale(1, 1, 2.6).translate(0, 0, 23);
  mum.add(new THREE.Mesh(g, malzeme(0xf4f1e6)), new THREE.Mesh(a, new THREE.MeshBasicMaterial({ color: 0xffd58a })));
  const l = new THREE.PointLight(0xffb45a, 26000, 0, 2);
  l.position.set(0, 0, 38);
  mum.add(l);
}
mum.visible = false;
S_.sahne.add(mum);

// ---------------------------------------------------------------- MODEL
/* Filament ve süre: Anycubic Slicer Next, Kobra S1, 0,2 mm, 3 çevre, %10 yıldırım
   dolgu; dört kurulumda dilimlenen parçalara oturtuldu. A: mm², V: mm³ */
const OLCUM = {
  govde: (p, d) => ({ g: p.A * 1.012e-3 + p.V * 1.036e-4, sa: p.A * (d === "yaprak" ? 7.35e-5 : 7.1e-5) }),
  bas: (p) => ({ g: p.A * 1.445e-3, sa: 0.36 + p.A * 4.6e-5 }),
  tasma: (p) => ({ g: p.A * 1.12e-3, sa: p.A * 4.9e-5 }),
  kaide: (p) => ({ g: p.A * 1.052e-3 + p.V * 4.36e-5, sa: p.A * 3.72e-5 }),
  plaket: (p) => ({ g: p.V * 9.1e-4, sa: p.V * 4.1e-5 }),
  harf: (p) => ({ g: p.V * 1.24e-3, sa: 0.1 }), // renk değişimi
};
let wasm = null, tasma = null, izler = null, SON = null, imza = "", gorunum = "montaj", sira = 0;
const aglar = new Map();
/** Çözülmüş, gölgelendirilmiş nominal ağ; son 12 parça saklanır */
function agAl(ad, kirik) {
  let s = aglar.get(ad);
  if (s) aglar.delete(ad);
  else {
    s = binOku(new URL(`../kaynak/${ad}.bin`, import.meta.url)).then((m) => ({ g: geo(normalli(m, kirik)), ...olc(m) }));
    s.catch(() => aglar.delete(ad)); // ağ kesildiyse yeniden denensin
  }
  aglar.set(ad, s);
  if (aglar.size > 12) { const [k, eski] = aglar.entries().next().value; aglar.delete(k); eski.then((e) => e.g.dispose(), () => {}); }
  return s;
}
const govdeAl = (P) => agAl(`${P.kuyruk}-${P.desen}-${P.yog}`, 0.72), basAl = (P) => agAl(`${P.kulak}-${P.goz}`, 0.75);

/** Yeni model kurulurken köprü eski ölçümü okumasın */
const mesgul = () => { if (window.__ADJY_DK) window.__ADJY_DK.hazir = false; };
async function kur() {
  const P = oku(), yazili = !!P.yazi;
  goster("dk-tip", yazili);
  goster("dk-renk-yazi", yazili);
  el("dk-gor-mum").hidden = !P.led;
  if (!P.led && gorunum === "mum") gorunumSec("montaj");
  for (const k of PARCALAR) boya(MAT[k], parcaRengi(P, k));
  S_.kirli = true;
  const yeni = JSON.stringify([P.desen, P.yog, P.boy, P.kulak, P.goz, P.kuyruk, P.led, P.yazi, yazili && P.tip]);
  if (yeni === imza) { // yalnız renk değişti; model hâlâ kuruluyorsa bitince okunur
    if (SON?.imza === yeni) { SON.P = P; bilgiYaz(); yayinla(); }
    return;
  }
  imza = yeni;
  mesgul();
  const no = ++sira;
  const [G, B] = await Promise.all([govdeAl(P), basAl(P)]);
  if (no !== sira) return; // bu arada ayar değişti
  const s = P.boy / BOY, yk = yaziKontur(P.yazi, P.tip, { enAz: 40, enCok: 76, h: PLAK });
  const R = kaideKur(wasm, { s, ...izler[P.kuyruk], led: P.led, yazi: yk ? { w: yk.w, h: PLAK } : null });
  const g = {}, o = {}, denetim = {};
  const olcekle = (k, { g: q, V, A, m }) => { g[k] = q.clone().scale(s, s, s).translate(0, 0, R.H); o[k] = { V: V * s ** 3, A: A * s ** 2, m: m.map((v, i) => v * s + (i === 2 ? R.H : 0)) }; };
  olcekle("govde", G);
  olcekle("bas", B);
  olcekle("tasma", tasma);
  const parca = { kaide: R.kaide, plaket: R.plaket, harf: yk ? harfKati(wasm.CrossSection, yk.dong, PLAK).translate([0, R.yaziY, 0]) : null };
  for (const [k, m] of Object.entries(parca)) {
    if (!m) continue;
    const a = agdan(m);
    g[k] = geo(normalli(a, 0.86));
    o[k] = olc(a);
    denetim[k] = { durum: String(m.status()), kabuk: m.decompose().length };
    m.delete();
  }
  const kutle = Object.fromEntries(Object.entries(o).map(([k, p]) => [k, OLCUM[k](p, P.desen)]));
  const taban = [], p = g.kaide.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0.7) taban.push([p.getX(i), p.getY(i)]);
  const denge = { bos: devrilme(Object.keys(kutle).map((k) => [kutle[k].g, o[k].m]), taban) };
  S_.modeliYaz(PARCALAR.filter((k) => g[k]).map((k) => ag(g[k], MAT[k], k)));
  mum.position.set(0, 20 * s, 0.2);
  const boyut = S_.kutu.getSize(new THREE.Vector3());
  const kutu = Object.fromEntries(Object.entries(g).map(([k, q]) => { q.computeBoundingBox(); return [k, q.boundingBox.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(1))]; }));
  SON = { imza: yeni, P: oku(), s, H: R.H, g, o, kutle, denge, denetim, boyut, kutu, olcum: { kutleG: Object.values(kutle).reduce((t, x) => t + x.g, 0), sureSaat: Object.values(kutle).reduce((t, x) => t + x.sa, 0) } };
  yerlestir();
  bilgiYaz();
  yayinla();
}

const olcuYazi = () => { const b = SON.boyut; return `${f1(b.x / 10)} × ${f1(b.y / 10)} × ${f1(b.z / 10)} cm`; };
function yayinla() {
  window.__ADJY_DK = {
    hazir: true, olcu: olcuYazi(), olcum: SON.olcum, gorunum: gorunumSec, blender: blenderPaketi,
    durum: () => ({ s: SON.s, H: SON.H, o: SON.o, kutle: SON.kutle, denge: SON.denge, denetim: SON.denetim, kutu: SON.kutu, olcum: SON.olcum }),
  };
}

// ---------------------------------------------------------------- GÖRÜNÜM
let olcuTazele = 0;
function yerlestir() {
  if (!SON) return;
  const ayri = gorunum === "parca", dar = innerWidth < 760;
  mum.visible = gorunum === "mum" && SON.P.led;
  for (const m of S_.model.children) m.position.z = !ayri ? 0 : { bas: 52, tasma: 26, kaide: -30, plaket: -30, harf: -30 }[m.name] || 0;
  for (const m of S_.model.children) m.position.y = ayri && (m.name === "plaket" || m.name === "harf") ? -18 : 0;
  S_.model.updateMatrixWorld(true);
  S_.kutu.setFromObject(S_.model);
  S_.isik(S_.kutu);
  S_.kutu.min.z -= (dar ? 0.28 : 0.16) * SON.P.boy; // alttaki düğmeler kaideyi örtmesin
  if (!S_.elleOynandi) S_.ortala();
  S_.kirli = true;
  clearTimeout(olcuTazele); // ölçü çizgileri kutuyu 250 ms saklar
  olcuTazele = setTimeout(() => { S_.kirli = true; }, 320);
}
const gorunumSec = gorunumBagla("dk", ["montaj", "mum", "parca"], (g) => { gorunum = g; S_.elleOynandi = false; yerlestir(); });

function bilgiYaz() {
  const { P, kutle, olcum, denge, g, kutu } = SON;
  el("dk-olcu-yazi").textContent = olcuYazi();
  for (const k of PARCALAR) el(`dk-stl-${k}`).hidden = !g[k];
  tabloYaz(el("dk-tablo"), [
    ["Heykel", `${DESEN_AD[P.desen]} desen, ${olcuYazi()}${P.led ? ", LED mum yeri" : ""}`],
    ...PARCALAR.filter((k) => g[k]).map((k) => [PARCA_AD[k], `${kutu[k].map((v) => f1(v, 0)).join(" × ")} mm · ${f1(kutle[k].g, 0)} g · ${RENK[parcaRengi(P, k)][0]}`]),
    ["Devrilme açısı", `${f1(denge.bos.aci, 0)}°`],
    ["Filament (PLA)", `${f1(olcum.kutleG, 0)} g`],
    ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
/** Baskı duruşu: tasma ters, plaka ve harfleri aynı orijinde sırtüstü, ötekiler ayakta */
function baskiGeo(k) {
  if (k === "tasma") return tablaya(SON.g[k], (g) => g.rotateX(Math.PI));
  if (k !== "plaket" && k !== "harf") return tablaya(SON.g[k]);
  const p = SON.g.plaket.clone().rotateX(-Math.PI / 2);
  p.computeBoundingBox();
  const b = p.boundingBox;
  return SON.g[k].clone().rotateX(-Math.PI / 2).translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
}
const parcaAdi = (k) => `KEDI_${DOSYA[k]}_${dosyaAdi(RENK[parcaRengi(SON.P, k)][0])}`;
for (const k of PARCALAR) el(`dk-stl-${k}`).addEventListener("click", () => {
  if (SON?.g[k]) indir(stl([baskiGeo(k)], parcaAdi(k)), `${parcaAdi(k)}.stl`, "model/stl");
});
el("dk-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, denge, kutu, g, olcum } = SON;
  indir(csv([
    ["Alan", "Deger"], ["Desen", DESEN_AD[P.desen]], ["Yogunluk", YOG[P.yog]], ["Kedi_boyu_mm", P.boy], ["Kulak", P.kulak], ["Goz", P.goz], ["Kuyruk", P.kuyruk], ["LED_mum_yeri", P.led ? "var" : "yok"], ["Yazi", P.yazi || "-"],
    ...PARCALAR.filter((k) => g[k]).flatMap((k) => [[`${DOSYA[k]}_mm`, kutu[k].join(" x ")], [`${DOSYA[k]}_renk`, RENK[parcaRengi(P, k)][0]]]),
    ["Devrilme_derece", denge.bos.aci.toFixed(1)], ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
  ]), "DESENLI_KEDI_bilgi.csv", "text/csv;charset=utf-8");
});

/** Blender için (scripts/figur-sahne.py): parçalar montaj duruşunda, STL base64 */
function blenderPaketi() {
  if (!SON) return null;
  const e = Object.entries(SON.g);
  return {
    bilgi: { s: SON.s, H: SON.H, boy: SON.P.boy, desen: SON.P.desen, led: SON.P.led, boyut: SON.boyut.toArray(), parca: e.map(([k]) => ({ ad: k, grup: k, renk: RENK[parcaRengi(SON.P, k)][1], ipek: IPEK.has(parcaRengi(SON.P, k)) })) },
    stl: Object.fromEntries(e.map(([k, g]) => [k, b64(g, "desenli kedi")])),
  };
}

// ---------------------------------------------------------------- HAZIR KEDİLER
const paket = (desen, yog, boy, kulak, goz, kuyruk, led, rg, rb, rt, rk, yazi = "", tip = "modern", rz = rt) => ({
  alan: { "dk-desen": desen, "dk-yog": yog, "dk-boy": boy, "dk-kulak": kulak, "dk-goz": goz, "dk-kuyruk": kuyruk, "dk-led": led, "dk-renk-govde": rg, "dk-renk-bas": rb, "dk-renk-tasma": rt, "dk-renk-kaide": rk, "dk-renk-yazi": rz },
  yazi: { "dk-yazi": yazi }, tip: { "dk-tip": tip },
});
hazirBagla({
  sarman: paket("yaprak", "orta", 180, "dik", "acik", "one", "yok", "turuncu", "turuncu", "lacivert", "krem"),
  fener: paket("organik", "orta", 200, "dik", "acik", "yukari", "var", "siyah", "siyah", "altin", "siyah"),
  pamuk: paket("petek", "orta", 180, "dik", "uykulu", "yana", "yok", "beyaz", "beyaz", "tozpembe", "tozpembe", "Pamuk", "el", "beyaz"),
  altin: paket("sarmal", "orta", 200, "dik", "acik", "one", "yok", "altin", "altin", "siyah", "siyah"),
  siyam: paket("organik", "sik", 180, "yana", "acik", "one", "yok", "krem", "kahve", "bordo", "kahve"),
  orman: paket("yaprak", "sik", 190, "bukuk", "uykulu", "one", "var", "adacayi", "adacayi", "koyuyesil", "koyuyesil"),
  duman: paket("sarmal", "sik", 180, "dik", "acik", "yukari", "yok", "antrasit", "antrasit", "kirmizi", "antrasit", "Duman", "modern", "beyaz"),
}, alanlariYaz, () => { mesgul(); S_.elleOynandi = false; S_.yenile?.(); });

// ---------------------------------------------------------------- BAĞLA
let gecikme = null;
formBagla(() => { clearTimeout(gecikme); gecikme = setTimeout(() => S_.yenile?.(), 90); });
document.querySelector('[data-hazir="sarman"]')?.classList.add("on");
const ilk = Promise.all([govdeAl(oku()), basAl(oku())]);
wasm = await geoHazir();
{ const m = tasmaKur(wasm), a = agdan(m); m.delete(); tasma = { g: geo(normalli(a, 0.8)), ...olc(a) }; }
izler = await (await fetch(new URL("../kaynak/izler.json", import.meta.url))).json();
await Promise.all([tipleriBekle(), ilk]);
document.fonts?.addEventListener?.("loadingdone", () => { if (SON?.P.yazi) { imza = ""; S_.yenile?.(); } });
S_.dongu(kur);
