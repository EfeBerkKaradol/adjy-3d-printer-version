/* ==========================================================================
   MODÜLER SARKIT LAMBA — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te (saf hesap, three'siz). Burada:
     - abajurlar montaj duruşunda "model" grubuna konur; basılan yalnız bunlar;
     - duy, bilezik, ampul, kablo ve gece odası grubun dışında: basılmaz;
     - gece: ampulde gölge düşüren nokta ışık (delik deseni duvara vurur),
       PLA'nın geçirdiği ışık abajurun dış yüzünde gölgelendiriciyle eklenir;
     - STL baskı duruşunda (flanş tablada).
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi, PLA,
  formBagla, alanlariYaz, tabloYaz, sureYaz,
} from "../../_adjy/arac-ortak.js";
import { DUY, VARSAYILAN, BICIMLER, DESENLER, SINIR, yerlesimKur, katAgi, montajAgi, duyProfil } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  beyaz: ["Beyaz", "#f3f1ea"], krem: ["Krem", "#e6d9bb"], sari: ["Sarı", "#f2c21a"], turuncu: ["Turuncu", "#ee7a1f"], kirmizi: ["Kırmızı", "#c8242b"],
  toprak: ["Pişmiş toprak", "#c45a3a"], pembe: ["Pembe", "#ef6fa5"], adacayi: ["Adaçayı", "#a3bb8e"], yesil: ["Yeşil", "#2f8f46"], mavi: ["Mavi", "#2a6fd6"],
  lacivert: ["Lacivert", "#1f2f5c"], acikgri: ["Açık gri", "#c4c7cb"], antrasit: ["Antrasit", "#4a4d52"], siyah: ["Siyah", "#1b1b1f"], bakir: ["Bakır", "#b5845c"],
  mor: ["Mor", "#6d4aa8"],
};
const hex = (ad) => (RENK[ad] || RENK.beyaz)[1];
const BICIM_AD = { koni: "Koni", can: "Çan", kase: "Kâse", tabak: "Tabak", disk: "Disk", silindir: "Silindir" };
const DESEN_AD = { baklava: "Baklava", damla: "Damla", yarik: "Yarık", yok: "Düz" };
const NOLAR = [1, 2, 3];

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const sec = (id, liste, yedek) => (liste.includes(el(id).value) ? el(id).value : yedek);
  const adet = clamp(parseInt(el("ms-kat").value, 10) || 1, 1, 3);
  const s = clamp(sayi("ms-oran", 56), ...SINIR.s);
  const katlar = NOLAR.slice(0, adet).map((no) => ({
    no,
    bicim: sec(`ms-k${no}-bicim`, BICIMLER, "koni"),
    yon: sec(`ms-k${no}-yon`, ["asagi", "yukari"], "asagi"),
    D: clamp(sayi(`ms-k${no}-cap`, 180), ...SINIR.D),
    H: clamp(sayi(`ms-k${no}-boy`, 100), ...SINIR.H),
    desen: sec(`ms-k${no}-desen`, DESENLER, "baklava"),
    p: clamp(sayi(`ms-k${no}-delik`, 9), ...SINIR.p),
    s,
    renk: RENK[el(`ms-k${no}-renk`).value] ? el(`ms-k${no}-renk`).value : "beyaz",
  }));
  return {
    katlar,
    kablo: RENK[el("ms-kablo").value] ? el("ms-kablo").value : "siyah",
    A: {
      ...VARSAYILAN,
      t: clamp(sayi("ms-et", 1.2), 0.8, 2), F: clamp(sayi("ms-flans", 2), 1.2, 2.4), kopru: clamp(sayi("ms-kopru", 1.6), 1.2, 4),
      pay: clamp(sayi("ms-pay", 3), 2, 8), ampulPay: clamp(sayi("ms-ampul", 15), 12, 40),
    },
    duyCap: clamp(sayi("ms-duy", 40.5), 39.5, 43),
  };
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("ms-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(0.32, -0.95, -0.14);
S_.kontrol.maxPolarAngle = Math.PI * 0.72; // asılı lamba: alttan da bakılır
S_.izgara.visible = false;
const zemin = S_.sahne.getObjectByName("zemin");
zemin.material.opacity = 0.1;
S_.renderer.toneMappingExposure = 1;

/* PLA'nın geçirdiği ışık: iç yüze düşen ampul ışığının bir kısmı dış yüzden
   sıcak renkte çıkar. gecirgen: içinde başka abajur varsa azalır. */
const gece = { value: 0 };
const isikYeri = { value: new THREE.Vector3(0, 0, DUY.ampulZ) };
function katMalzemesi() {
  const m = malzeme(0xffffff, { roughness: 0.55 });
  m.userData.gecirgen = { value: 1 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGece = gece;
    sh.uniforms.uIsik = isikYeri;
    sh.uniforms.uGecirgen = m.userData.gecirgen;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMsP;\nvarying vec3 vMsN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMsP = (modelMatrix * vec4(position, 1.0)).xyz;\nvMsN = mat3(modelMatrix) * normal;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMsP;\nvarying vec3 vMsN;\nuniform float uGece;\nuniform float uGecirgen;\nuniform vec3 uIsik;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        if (uGece > 0.0) {
          vec3 y = vMsP - uIsik;
          float d = length(y);
          float disa = max(0.0, dot(y / d, normalize(vMsN)));
          float sac = 0.25 + 0.75 * disa;
          totalEmissiveRadiance += uGece * uGecirgen * step(0.001, disa) * sac * pow(diffuseColor.rgb, vec3(1.25)) * vec3(1.0, 0.66, 0.34) * (130.0 / (d + 25.0));
        }`);
  };
  return m;
}
const katMat = NOLAR.map(katMalzemesi);

// Basılmayanlar
const ek = new THREE.Group();
ek.name = "duy-onizleme";
S_.sahne.add(ek);
const duyMat = malzeme(0xf1eee6, { roughness: 0.35 });
const kabloMat = malzeme(0x1b1b1f, { roughness: 0.6 });
const ampulMat = new THREE.MeshStandardMaterial({ color: 0xfdfaf2, roughness: 0.25, emissive: 0xffd9a0, emissiveIntensity: 0 });
const tabanMat = malzeme(0xe9e6df, { roughness: 0.4 });
const donel = (profil, mat, ad) => {
  const g = new THREE.LatheGeometry(profil.map(([r, z]) => new THREE.Vector2(r, z)), 72);
  g.rotateX(Math.PI / 2); // Y → Z yukarı
  const m = ag(g, mat, ad);
  mat.side = THREE.DoubleSide;
  return m;
};
/** A60 ampul: cam küre + boyun (r, z); merkez DUY.ampulZ */
const ampulProfil = (() => {
  const p = [];
  const Z = DUY.ampulZ, R = DUY.ampulR;
  for (let i = 0; i <= 18; i++) {
    const a = -Math.PI / 2 + (i / 18) * (Math.PI / 2 + 0.72);
    p.push([R * Math.cos(a), Z + R * Math.sin(a)]);
  }
  p.push([17.5, Z + 26], [14.5, Z + 33], [13.6, Z + 40]);
  return p;
})();
const ampul = donel(ampulProfil, ampulMat, "ampul-onizleme");
ampul.castShadow = false;
const ampulTaban = donel([[13.6, DUY.ampulZ + 40], [14, DUY.ampulZ + 41], [14, DUY.ampulZ + 56]], tabanMat, "ampul-taban-onizleme");
ek.add(ampul, ampulTaban);
const kablo = ag(new THREE.CylinderGeometry(3, 3, 1, 20).rotateX(Math.PI / 2), kabloMat, "kablo-onizleme");
kablo.castShadow = false;
ek.add(kablo);
let duyAglari = [];

// Gece odası: içten görünen kutu; delik deseni duvara, tavana ve zemine vurur
const oda = new THREE.Mesh(new THREE.BoxGeometry(1700, 1700, 1500), new THREE.MeshStandardMaterial({ color: 0xcdbfae, roughness: 0.95, side: THREE.BackSide }));
oda.name = "gece-golge";
oda.userData.adjyOlcuHaric = true;
oda.receiveShadow = true;
oda.visible = false;
S_.sahne.add(oda);
const lamba = new THREE.PointLight(0xffb469, 0, 0, 1.6);
lamba.position.set(0, 0, DUY.ampulZ);
lamba.castShadow = true;
lamba.shadow.mapSize.set(1024, 1024);
lamba.shadow.camera.near = 8;
lamba.shadow.camera.far = 2600;
lamba.shadow.bias = -0.0012;
lamba.shadow.normalBias = 0.6;
lamba.shadow.radius = 3;
lamba.visible = false;
S_.sahne.add(lamba);
const hale = new THREE.Sprite(new THREE.SpriteMaterial({ map: haleDokusu(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
hale.scale.set(420, 420, 1);
hale.position.copy(lamba.position);
hale.visible = false;
S_.sahne.add(hale);
function haleDokusu() {
  const t = document.createElement("canvas");
  t.width = t.height = 256;
  const c = t.getContext("2d");
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,205,140,.55)");
  g.addColorStop(0.25, "rgba(255,170,90,.2)");
  g.addColorStop(1, "rgba(255,150,70,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  const d = new THREE.CanvasTexture(t);
  d.colorSpace = THREE.SRGBColorSpace;
  return d;
}

// ---------------------------------------------------------------- MODEL
let SON = null;
let imza = "";
let gorunum = "gunduz";
const agBellek = new Map();

const geoYap = (a) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(a.pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(a.nor, 3));
  return g;
};

function kur() {
  const P = oku();
  const { A } = P;
  katAlanlari(P);
  P.katlar.forEach((k) => katMat[k.no - 1].color.set(hex(k.renk)));
  kabloMat.color.set(hex(P.kablo));
  S_.kirli = true;
  const yeniImza = JSON.stringify([A, P.duyCap, P.katlar.map((k) => [k.no, k.bicim, k.yon, k.D, k.H, k.desen, k.p, k.s])]);
  if (SON && yeniImza === imza) {
    P.katlar.forEach((k, i) => { SON.P.katlar[i].renk = k.renk; });
    SON.P.kablo = P.kablo;
    bilgiYaz();
    yayinla();
    return;
  }
  imza = yeniImza;
  DUY.delikR = P.duyCap / 2;

  const Y = yerlesimKur(P.katlar, A);
  const aglar = [];
  for (const k of P.katlar) {
    // Profil komşu katlara da bağlı; ağ yalnız kendi profili değişince kurulur
    const a = JSON.stringify([A, DUY.delikR, k.desen, k.p, k.s, k.prof.H, Array.from(k.prof.r, (x) => Math.round(x * 100))]);
    let kati = agBellek.get(a);
    if (!kati) {
      if (agBellek.size > 24) agBellek.clear();
      kati = katAgi(k, A);
      agBellek.set(a, kati);
    }
    k.ag = kati;
    const m = ag(geoYap(montajAgi(kati, k)), katMat[k.no - 1], `kat${k.no}`);
    m.userData.no = k.no;
    aglar.push(m);
  }
  S_.modeliYaz(aglar);

  for (const m of duyAglari) { ek.remove(m); m.geometry.dispose(); }
  const dp = duyProfil(Y.ustZ);
  duyAglari = [donel(dp.govde, duyMat, "duy-govde-onizleme"), donel(dp.bilezik, duyMat, "duy-bilezik-onizleme")];
  ek.add(...duyAglari);
  const tavan = Math.max(S_.kutu.max.z, dp.kabloZ) + 420;
  kablo.scale.z = tavan - dp.kabloZ;
  kablo.position.z = (tavan + dp.kabloZ) / 2;

  // Çap büyüdükçe içteki abajur dıştakine ışığın bir kısmını bırakır
  for (const grup of [Y.asagi, Y.yukari]) grup.forEach((k, j) => { katMat[k.no - 1].userData.gecirgen.value = (k.isaret > 0 ? 0.3 : 1) * Math.pow(0.55, j); });

  const hacim = P.katlar.reduce((t, k) => t + k.ag.hacim, 0);
  const olcum = olcumHesap(P.katlar);
  const kutu = S_.kutu.clone();
  SON = { P, A, Y, dp, hacim, olcum, boy: kutu.getSize(new THREE.Vector3()), kutu };
  yerlestir();
  bilgiYaz();
  yayinla();
}

/**
 * Filament ve süre. Anycubic Slicer Next, Kobra S1, 0,2 mm, 3 çevre ile
 * dilimlenen 9 abajura (20–67 g) oturtuldu: süre = kütle + katman payı.
 */
function olcumHesap(katlar) {
  let kutleG = 0, sureSaat = 0;
  for (const k of katlar) {
    const g = (k.ag.hacim / 1000) * PLA;
    kutleG += g * 0.93;
    sureSaat += Math.max(900, 169 * g + 20 * k.ag.hMax - 565) / 3600;
  }
  return { kutleG, sureSaat };
}

function olcuYazi() {
  const b = SON.boy;
  return `Ø${(Math.max(b.x, b.y) / 10).toFixed(1).replace(".", ",")} × ${(b.z / 10).toFixed(1).replace(".", ",")} cm`;
}

function yayinla() {
  window.__ADJY_MS = {
    hazir: true,
    olcum: { ...SON.olcum },
    olcu: olcuYazi(),
    durum: () => ({
      katlar: SON.P.katlar.map((k) => ({ no: k.no, bicim: k.bicim, yon: k.yon, cap: 2 * k.ag.rMax, boy: k.ag.hMax, delik: k.ag.delik, genisleme: k.genisleme, ucgen: k.ag.pos.length / 9, hacimCm3: k.ag.hacim / 1000 })),
    }),
    blender: blenderPaketi,
    gorunum: gorunumSec,
  };
}

// ---------------------------------------------------------------- GÖRÜNÜM
let olcuTazele = 0;
function yerlestir() {
  if (!SON) return;
  const n = SON.Y.sira.length;
  const parca = gorunum === "parca";
  for (const m of S_.model.children) {
    const k = SON.P.katlar.find((x) => x.no === m.userData.no);
    // Montaj sırası: en alttaki flanş en son takılır, en uzağa iner
    let z = 0;
    if (parca) {
      z = -45;
      for (let f = n - 1; f > k.flans; f--) z -= 40 + SON.Y.sira[f].ag.hMax * (SON.Y.sira[f].isaret < 0 ? 0.55 : 0.2);
      if (k.isaret > 0) z -= k.ag.hMax;
    }
    m.position.z = z;
  }
  S_.model.updateMatrixWorld(true);
  S_.kutu.setFromObject(S_.model);
  // Takma sırası: abajurlar, bilezik, en son ampul
  const alt = S_.kutu.min.z;
  duyAglari[1].position.z = parca ? alt - 22 : 0;
  ampul.position.z = ampulTaban.position.z = parca ? alt - 44 - (DUY.ampulZ + 56) : 0;
  if (parca) S_.kutu.min.z = alt - 44 - 56 - DUY.ampulR;
  zemin.position.z = S_.kutu.min.z - 170;
  oda.position.z = Math.max(S_.kutu.max.z + 330, 420) - 750;
  if (parca || SON.dp.kabloZ + 40 > S_.kutu.max.z) S_.kutu.max.z = SON.dp.kabloZ + 40;
  if (!parca) S_.kutu.min.z = Math.min(S_.kutu.min.z, DUY.ampulZ - DUY.ampulR);
  // Dar ekranda görünüm düğmeleri ampulün üstüne binmesin
  if (parca && innerWidth < 760) S_.kutu.min.z -= (S_.kutu.max.z - S_.kutu.min.z) * 0.3;
  S_.isik(S_.kutu);
  lamba.shadow.needsUpdate = true;
  if (!S_.elleOynandi) S_.ortala();
  S_.kirli = true;
  // Ölçü çizgileri kutuyu 250 ms saklar: değişiklikten sonra bir kare daha çizilsin
  clearTimeout(olcuTazele);
  olcuTazele = setTimeout(() => { S_.kirli = true; }, 320);
}

function isikUygula() {
  const g = gorunum === "gece";
  gece.value = g ? 1 : 0;
  oda.visible = lamba.visible = hale.visible = g;
  zemin.visible = !g;
  lamba.intensity = g ? 24000 : 0;
  ampulMat.emissiveIntensity = g ? 3.2 : 0;
  for (const o of S_.sahne.children) {
    if (!o.isLight || o === lamba) continue;
    if (o.userData.taban === undefined) o.userData.taban = o.intensity;
    o.intensity = o.userData.taban * (g ? (o.isHemisphereLight ? 0.16 : 0) : 1);
  }
  S_.sahne.background = g ? new THREE.Color(0x14110e) : null;
  S_.renderer.toneMapping = g ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  S_.renderer.toneMappingExposure = 1;
  S_.sahne.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  S_.kirli = true;
}

function gorunumSec(g) {
  gorunum = g;
  for (const k of ["gunduz", "gece", "parca"]) el(`ms-gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
  S_.elleOynandi = false;
  isikUygula();
  yerlestir();
}
for (const k of ["gunduz", "gece", "parca"]) el(`ms-gor-${k}`).addEventListener("click", () => gorunumSec(k));

// ---------------------------------------------------------------- SEÇİLİ ABAJUR
let secili = 1;
function katAlanlari(P) {
  const adet = P.katlar.length;
  if (secili > adet) secili = adet;
  el("ms-sekme-satir").hidden = adet < 2;
  document.querySelectorAll("[data-kat]").forEach((s) => { s.hidden = Number(s.dataset.kat) !== secili; });
  document.querySelectorAll("#ms-sekme [data-no]").forEach((b) => {
    const no = Number(b.dataset.no);
    b.hidden = no > adet;
    b.classList.toggle("on", no === secili);
    b.setAttribute("aria-pressed", no === secili ? "true" : "false");
    b.querySelector("i").style.setProperty("--r", hex(el(`ms-k${no}-renk`).value));
  });
  for (const no of NOLAR) {
    document.querySelectorAll(`[data-kat="${no}"] select, [data-kat="${no}"] input`).forEach((e) => { e.disabled = no > adet; });
    el(`ms-stl-${no}`).disabled = no > adet;
  }
}
function sec(no) {
  if (no === secili) return;
  secili = no;
  if (SON) katAlanlari(SON.P);
  window.ADJY?.duzeniYenile && window.dispatchEvent(new Event("resize"));
}
document.querySelectorAll("#ms-sekme [data-no]").forEach((b) => b.addEventListener("click", () => sec(Number(b.dataset.no))));

// Modelde abajura dokununca o abajur seçilir (sürükleme seçim değil)
{
  const isin = new THREE.Raycaster();
  let bas = null;
  const tuval = el("ms-tuval");
  tuval.addEventListener("pointerdown", (e) => { bas = [e.clientX, e.clientY]; });
  tuval.addEventListener("pointerup", (e) => {
    if (!bas || Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 5 || S_.model.children.length < 2) return;
    const r = tuval.getBoundingClientRect();
    isin.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), S_.kamera);
    const v = isin.intersectObjects(S_.model.children, false)[0];
    if (v) sec(v.object.userData.no);
  });
}

// ---------------------------------------------------------------- BİLGİ
function bilgiYaz() {
  const { P, A, Y, olcum } = SON;
  el("ms-olcu-yazi").textContent = olcuYazi();
  const f = (v, n = 1) => v.toFixed(n).replace(".", ",");
  tabloYaz(el("ms-tablo"), [
    ["Lamba", olcuYazi()],
    ...P.katlar.map((k) => [`${k.no}. ${BICIM_AD[k.bicim]}, ${RENK[k.renk][0]}`, `Ø${f(2 * k.ag.rMax)} × ${f(k.ag.hMax)} mm · ${k.ag.delik} delik · ${f((k.ag.hacim / 1000) * PLA * 0.93, 0)} g${k.genisleme > 0.5 ? ` · +${f(k.genisleme)} mm genişledi` : ""}`]),
    ["Takma sırası (üstten)", Y.sira.slice().reverse().map((k) => `${k.no}.`).join(" → ")],
    ["Bileziğin altında kalan diş", `${f(Y.sira.length * A.F + DUY.halkaH)} mm`],
    ["Ampul çevresi boşluk", `≥ ${f(A.ampulPay, 0)} mm (A60)`],
    ["Filament (PLA)", `${f(olcum.kutleG)} g`],
    ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
const katBul = (no) => SON && SON.P.katlar.find((k) => k.no === no);
const katAdi = (k) => `SARKIT_LAMBA_${k.no}_abajur_${k.bicim}_${dosyaAdi(RENK[k.renk][0])}_${Math.round(2 * k.ag.rMax)}mm`;
for (const no of NOLAR) {
  el(`ms-stl-${no}`).addEventListener("click", () => {
    const k = katBul(no);
    if (k) indir(stl([geoYap(k.ag)], katAdi(k)), `${katAdi(k)}.stl`, "model/stl");
  });
}
el("ms-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, A, olcum } = SON;
  indir(csv([
    ["Alan", "Deger"], ["Lamba", olcuYazi()], ["Abajur_sayisi", P.katlar.length],
    ...P.katlar.flatMap((k) => [
      [`${k.no}_bicim`, BICIM_AD[k.bicim]], [`${k.no}_yon`, k.yon === "yukari" ? "yukari" : "asagi"], [`${k.no}_olcu_mm`, `${(2 * k.ag.rMax).toFixed(1)} x ${k.ag.hMax.toFixed(1)}`],
      [`${k.no}_desen`, `${DESEN_AD[k.desen]}, ${k.ag.delik} delik`], [`${k.no}_renk`, RENK[k.renk][0]], [`${k.no}_flans_sirasi_alttan`, k.flans + 1],
    ]),
    ["Kablo", RENK[P.kablo][0]], ["Duy_halkasi_ic_cap_mm", 2 * DUY.delikR], ["Et_mm", A.t], ["Flans_mm", A.F], ["Ampul", "E27 A60 LED, en cok 9 W"],
    ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
  ]), "SARKIT_LAMBA_bilgi.csv", "text/csv;charset=utf-8");
});

/** Blender için: katlar montaj ve baskı duruşunda, duy; STL'ler base64 */
function blenderPaketi() {
  if (!SON) return null;
  const b64 = (geos) => {
    const u = new Uint8Array(stl(geos, "sarkit lamba"));
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  return {
    bilgi: {
      katlar: SON.P.katlar.map((k) => ({ no: k.no, renk: hex(k.renk), yon: k.yon, flans: k.flans })),
      ampul: { merkez: [0, 0, DUY.ampulZ], cap: 2 * DUY.ampulR },
      kablo: { alt: SON.dp.kabloZ, renk: hex(SON.P.kablo) },
    },
    kat: SON.P.katlar.map((k) => ({ montaj: b64([geoYap(montajAgi(k.ag, k))]), baski: b64([geoYap(k.ag)]) })),
    duy: b64(duyAglari.map((m) => m.geometry)),
    ampul: b64([ampul.geometry]),
    taban: b64([ampulTaban.geometry]),
  };
}

// ---------------------------------------------------------------- HAZIR LAMBALAR
const katYaz = (no, bicim, yon, cap, boy, desen, delik, renk) => ({
  [`ms-k${no}-bicim`]: bicim, [`ms-k${no}-yon`]: yon, [`ms-k${no}-cap`]: cap, [`ms-k${no}-boy`]: boy, [`ms-k${no}-desen`]: desen, [`ms-k${no}-delik`]: delik, [`ms-k${no}-renk`]: renk,
});
const HAZIR = {
  koni: { "ms-kat": 1, ...katYaz(1, "koni", "asagi", 190, 125, "baklava", "9", "beyaz"), "ms-kablo": "siyah" },
  can: { "ms-kat": 2, ...katYaz(1, "can", "asagi", 132, 118, "damla", "9", "beyaz"), ...katYaz(2, "tabak", "asagi", 205, 30, "yarik", "9", "mavi"), "ms-kablo": "beyaz" },
  gunbatimi: {
    "ms-kat": 3, ...katYaz(1, "koni", "asagi", 122, 132, "yarik", "9", "sari"), ...katYaz(2, "koni", "asagi", 164, 88, "yarik", "9", "kirmizi"),
    ...katYaz(3, "koni", "asagi", 206, 50, "yarik", "9", "mor"), "ms-kablo": "siyah",
  },
  disk: { "ms-kat": 1, ...katYaz(1, "disk", "asagi", 208, 16, "yarik", "9", "siyah"), "ms-kablo": "siyah" },
  nordik: { "ms-kat": 2, ...katYaz(1, "kase", "asagi", 196, 92, "baklava", "9", "beyaz"), ...katYaz(2, "koni", "yukari", 118, 44, "baklava", "7", "kirmizi"), "ms-kablo": "kirmizi" },
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    alanlariYaz(HAZIR[b.dataset.hazir] || {});
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
    secili = 1;
    S_.elleOynandi = false;
    S_.yenile?.();
  });
});

// ---------------------------------------------------------------- BAĞLA
let gecikme = null;
let sonKat = el("ms-kat").value;
formBagla((t) => {
  if (t && t.id === "ms-kat" && t.value !== sonKat) {
    // Yeni abajur eklenince onu düzenlemeye geç
    if (Number(t.value) > Number(sonKat)) secili = Number(t.value);
    sonKat = t.value;
    S_.elleOynandi = false;
  }
  clearTimeout(gecikme);
  gecikme = setTimeout(() => S_.yenile?.(), 60);
});
document.querySelector('[data-hazir="koni"]')?.classList.add("on");
S_.dongu(kur);
