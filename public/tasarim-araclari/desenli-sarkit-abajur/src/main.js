/* ==========================================================================
   DESENLİ SARKIT ABAJUR — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te (saf hesap, three'siz). Burada:
     - abajur asılı duruşta "model" grubuna konur; basılan yalnız bu;
     - duy, bilezik, ampul, kablo ve gece odası grubun dışında: basılmaz;
     - gece: ampulde gölge düşüren nokta ışık (kafes duvara vurur), PLA'nın
       geçirdiği ışık duvar kalınlığına göre dış yüze eklenir;
     - STL baskı duruşunda (yaka tablada) ve daha sık ağla.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi,
  formBagla, alanlariYaz, tabloYaz, sureYaz,
} from "../../_adjy/arac-ortak.js";
import { DUY, VARSAYILAN, FORMLAR, DESENLER, SINIR, tekrar, abajurAgi, asiliAg, duyProfil } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  beyaz: ["Beyaz", "#f3f1ea"], krem: ["Krem", "#e6d9bb"], sari: ["Sarı", "#f2c21a"], turuncu: ["Turuncu", "#ee7a1f"], kirmizi: ["Kırmızı", "#c8242b"],
  toprak: ["Pişmiş toprak", "#c45a3a"], pembe: ["Pembe", "#ef6fa5"], adacayi: ["Adaçayı", "#a3bb8e"], yesil: ["Yeşil", "#2f8f46"], mavi: ["Mavi", "#2a6fd6"],
  lacivert: ["Lacivert", "#1f2f5c"], acikgri: ["Açık gri", "#c4c7cb"], antrasit: ["Antrasit", "#4a4d52"], siyah: ["Siyah", "#1b1b1f"], bakir: ["Bakır", "#b5845c"],
  mor: ["Mor", "#6d4aa8"],
};
const hex = (ad) => (RENK[ad] || RENK.beyaz)[1];
const FORM_AD = { koni: "Koni", kubbe: "Kubbe", can: "Çan", fener: "Fener" };
const DESEN_AD = { elmas: "Elmas", teras: "Teras", burgu: "Burgu", lamel: "Lamel", sevron: "Şevron", yelpaze: "Yelpaze", orgu: "Hasır", pul: "Pul" };

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const sec = (id, liste, yedek) => (liste.includes(el(id).value) ? el(id).value : yedek);
  return {
    form: sec("da-form", FORMLAR, "koni"),
    desen: sec("da-desen", DESENLER, "elmas"),
    D: clamp(sayi("da-cap", 230), ...SINIR.D),
    H: clamp(sayi("da-boy", 175), ...SINIR.H),
    S: clamp(sayi("da-sik", 45), ...SINIR.S),
    K: clamp(sayi("da-derin", 60), ...SINIR.K),
    B: clamp(sayi("da-burgu", 0), ...SINIR.B),
    renk: RENK[el("da-renk").value] ? el("da-renk").value : "beyaz",
    kablo: RENK[el("da-kablo").value] ? el("da-kablo").value : "siyah",
    A: {
      ...VARSAYILAN,
      t: clamp(sayi("da-et", 1.4), 1, 2.2), F: clamp(sayi("da-flans", 2.4), 1.6, 3.2),
      ampulPay: clamp(sayi("da-ampul", 15), 12, 40), egim: Math.tan((clamp(sayi("da-egim", 45), 30, 48) * Math.PI) / 180),
    },
    duyCap: clamp(sayi("da-duy", 40.5), 39.5, 43),
  };
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("da-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(0.32, -0.95, -0.2);
S_.kontrol.maxPolarAngle = Math.PI * 0.72; // asılı lamba: alttan da bakılır
S_.izgara.visible = false;
const zemin = S_.sahne.getObjectByName("zemin");
zemin.material.opacity = 0.1;
S_.renderer.toneMappingExposure = 1;

/* PLA'nın geçirdiği ışık: iç yüze düşen ampul ışığının bir kısmı dış yüzden
   sıcak renkte çıkar; duvar kalınlaştıkça azalır, desen ışıkta belirir. */
const gece = { value: 0 };
const isikYeri = { value: new THREE.Vector3(0, 0, DUY.ampulZ) };
const govdeMat = malzeme(0xffffff, { roughness: 0.55 });
govdeMat.onBeforeCompile = (sh) => {
  sh.uniforms.uGece = gece;
  sh.uniforms.uIsik = isikYeri;
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nattribute float kalinlik;\nvarying float vDaK;\nvarying vec3 vDaP;\nvarying vec3 vDaN;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvDaK = kalinlik;\nvDaP = (modelMatrix * vec4(position, 1.0)).xyz;\nvDaN = mat3(modelMatrix) * normal;");
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying float vDaK;\nvarying vec3 vDaP;\nvarying vec3 vDaN;\nuniform float uGece;\nuniform vec3 uIsik;")
    .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      if (uGece > 0.0) {
        vec3 y = vDaP - uIsik;
        float d = length(y);
        float disa = max(0.0, dot(y / d, normalize(vDaN)));
        float sac = 0.3 + 0.7 * disa;
        float gecen = exp(-max(0.0, min(vDaK, 5.0) - 1.2) / 2.6);
        totalEmissiveRadiance += uGece * gecen * smoothstep(-0.12, 0.1, dot(y / d, normalize(vDaN))) * sac * pow(diffuseColor.rgb, vec3(1.25)) * vec3(1.0, 0.66, 0.34) * (130.0 / (d + 25.0));
      }`);
};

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
lamba.shadow.mapSize.set(2048, 2048);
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

const geoYap = (a, kal) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(a.pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(a.nor, 3));
  if (kal) g.setAttribute("kalinlik", new THREE.BufferAttribute(kal, 1));
  return g;
};

function kur() {
  const P = oku();
  const { A } = P;
  govdeMat.color.set(hex(P.renk));
  kabloMat.color.set(hex(P.kablo));
  S_.kirli = true;
  const yeniImza = JSON.stringify([A, P.duyCap, P.form, P.desen, P.D, P.H, P.S, P.K, P.B]);
  if (SON && yeniImza === imza) {
    SON.P.renk = P.renk;
    SON.P.kablo = P.kablo;
    bilgiYaz();
    yayinla();
    return;
  }
  imza = yeniImza;
  DUY.delikR = P.duyCap / 2;

  const kati = abajurAgi(P, A);
  S_.modeliYaz([ag(geoYap(asiliAg(kati, A), kati.kal), govdeMat, "abajur")]);

  for (const m of duyAglari) { ek.remove(m); m.geometry.dispose(); }
  const dp = duyProfil(DUY.zHalkaUst + A.F);
  duyAglari = [donel(dp.govde, duyMat, "duy-govde-onizleme"), donel(dp.bilezik, duyMat, "duy-bilezik-onizleme")];
  ek.add(...duyAglari);
  const tavan = Math.max(S_.kutu.max.z, dp.kabloZ) + 420;
  kablo.scale.z = tavan - dp.kabloZ;
  kablo.position.z = (tavan + dp.kabloZ) / 2;

  const kutu = S_.kutu.clone();
  SON = { P, A, dp, kati, olcum: olcumHesap(kati, P), boy: kutu.getSize(new THREE.Vector3()), kutu };
  yerlestir();
  bilgiYaz();
  yayinla();
}

/**
 * Filament ve süre. Anycubic Slicer Next, Kobra S1, 0,2 mm, 3 çevre ile
 * dilimlenen hazır abajurlara (161–368 g) oturtuldu. Gram başına süreyi
 * desen belirler: köşe ve yön değişimi çok olan yavaşlar.
 */
const SAAT_G = { elmas: 0.045, teras: 0.0268, burgu: 0.0268, lamel: 0.0368, sevron: 0.0412, orgu: 0.0336, pul: 0.0288 };
function olcumHesap(k, P) {
  const kutleG = (k.hacim / 1000) * 1.19;
  return { kutleG, sureSaat: Math.max(0.5, kutleG * (SAAT_G[P.desen] || 0.022 + 0.0042 * tekrar(P))) };
}

function olcuYazi() {
  const b = SON.boy;
  return `Ø${(Math.max(b.x, b.y) / 10).toFixed(1).replace(".", ",")} × ${(b.z / 10).toFixed(1).replace(".", ",")} cm`;
}

function yayinla() {
  const { P, kati } = SON;
  window.__ADJY_DA = {
    hazir: true,
    olcum: { ...SON.olcum },
    olcu: olcuYazi(),
    durum: () => ({ form: P.form, desen: P.desen, cap: 2 * kati.rMax, boy: kati.hMax, tekrar: tekrar(P), ucgen: kati.ucgen, egim: kati.egimEnCok, hacimCm3: kati.hacim / 1000 }),
    blender: blenderPaketi,
    gorunum: gorunumSec,
  };
}

// ---------------------------------------------------------------- GÖRÜNÜM
let olcuTazele = 0;
function yerlestir() {
  if (!SON) return;
  const parca = gorunum === "parca";
  for (const m of S_.model.children) m.position.z = parca ? -45 : 0;
  S_.model.updateMatrixWorld(true);
  S_.kutu.setFromObject(S_.model);
  // Takma sırası: abajur, bilezik, en son ampul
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
  for (const k of ["gunduz", "gece", "parca"]) el(`da-gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
  S_.elleOynandi = false;
  isikUygula();
  yerlestir();
}
for (const k of ["gunduz", "gece", "parca"]) el(`da-gor-${k}`).addEventListener("click", () => gorunumSec(k));

// ---------------------------------------------------------------- BİLGİ
function bilgiYaz() {
  const { P, A, kati, olcum } = SON;
  el("da-olcu-yazi").textContent = olcuYazi();
  const f = (v, n = 1) => v.toFixed(n).replace(".", ",");
  tabloYaz(el("da-tablo"), [
    ["Abajur", `${FORM_AD[P.form]}, ${DESEN_AD[P.desen]} (${tekrar(P)}), ${RENK[P.renk][0]}`],
    ["Ölçü", `Ø${f(2 * kati.rMax)} × ${f(kati.hMax)} mm`],
    ["En çok sarkma açısı", `${f(kati.egimEnCok, 0)}° (dikeyden)`],
    ["Yakanın altında kalan diş", `${f(A.F + DUY.halkaH)} mm`],
    ["Ampul çevresi boşluk", `≥ ${f(A.ampulPay, 0)} mm (A60)`],
    ["Filament (PLA)", `${f(olcum.kutleG)} g`],
    ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
const adi = () => `SARKIT_ABAJUR_${SON.P.desen}_${SON.P.form}_${dosyaAdi(RENK[SON.P.renk][0])}_${Math.round(2 * SON.kati.rMax)}mm`;
el("da-stl").addEventListener("click", () => {
  if (SON) indir(stl([geoYap(abajurAgi(SON.P, SON.A, "uretim"))], adi()), `${adi()}.stl`, "model/stl");
});
el("da-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, A, kati, olcum } = SON;
  indir(csv([
    ["Alan", "Deger"], ["Form", FORM_AD[P.form]], ["Desen", `${DESEN_AD[P.desen]}, ${tekrar(P)} tekrar`], ["Derinlik_yuzde", P.K], ["Burgu_derece", P.B],
    ["Olcu_mm", `${(2 * kati.rMax).toFixed(1)} x ${kati.hMax.toFixed(1)}`], ["Renk", RENK[P.renk][0]], ["Kablo", RENK[P.kablo][0]],
    ["Duy_halkasi_ic_cap_mm", 2 * DUY.delikR], ["Et_mm", A.t], ["Yaka_mm", A.F], ["Ampul", "E27 A60 LED, en cok 9 W"],
    ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
  ]), "SARKIT_ABAJUR_bilgi.csv", "text/csv;charset=utf-8");
});

/** Blender için: asılı duruşta ham köşe/normal/kalınlık (f32, base64) ve duy, ampul */
function blenderPaketi(kalite = "uretim") {
  if (!SON) return null;
  const b64 = (dizi) => {
    const u = new Uint8Array(dizi.buffer, dizi.byteOffset, dizi.byteLength);
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const parca = (g) => { const h = g.index ? g.toNonIndexed() : g; return { pos: b64(h.attributes.position.array), nor: b64(h.attributes.normal.array) }; };
  const kati = abajurAgi(SON.P, SON.A, kalite), asili = asiliAg(kati, SON.A);
  return {
    bilgi: { desen: SON.P.desen, form: SON.P.form, renk: hex(SON.P.renk), kablo: hex(SON.P.kablo), kabloZ: SON.dp.kabloZ, ampul: [0, 0, DUY.ampulZ], cap: 2 * kati.rMax, boy: kati.hMax },
    abajur: { pos: b64(asili.pos), nor: b64(asili.nor), kal: b64(kati.kal) },
    duy: duyAglari.map((m) => parca(m.geometry)),
    ampul: parca(ampul.geometry),
    taban: parca(ampulTaban.geometry),
  };
}

// ---------------------------------------------------------------- HAZIR ABAJURLAR
const h = (form, desen, cap, boy, sik, derin, burgu, renk, kablo) => ({
  "da-form": form, "da-desen": desen, "da-cap": cap, "da-boy": boy, "da-sik": sik, "da-derin": derin, "da-burgu": burgu, "da-renk": renk, "da-kablo": kablo,
});
const HAZIR = {
  elmas: h("koni", "elmas", 230, 175, 45, 60, 0, "beyaz", "siyah"),
  teras: h("kubbe", "teras", 230, 170, 30, 55, 0, "acikgri", "siyah"),
  burgu: h("koni", "burgu", 220, 200, 35, 70, 60, "mavi", "beyaz"),
  lamel: h("can", "lamel", 234, 180, 50, 60, 0, "beyaz", "kirmizi"),
  sevron: h("kubbe", "sevron", 230, 175, 40, 60, 0, "siyah", "siyah"),
  yelpaze: h("can", "yelpaze", 232, 170, 50, 60, 0, "mor", "beyaz"),
  hasir: h("fener", "orgu", 210, 215, 50, 60, 0, "beyaz", "siyah"),
  kozalak: h("fener", "pul", 205, 215, 40, 70, 0, "acikgri", "siyah"),
  lale: h("fener", "yelpaze", 196, 190, 0, 85, 35, "kirmizi", "siyah"),
  kovan: h("fener", "teras", 220, 185, 65, 80, 0, "sari", "siyah"),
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
  clearTimeout(gecikme);
  gecikme = setTimeout(() => S_.yenile?.(), 90);
});
document.querySelector('[data-hazir="elmas"]')?.classList.add("on");
S_.dongu(kur);
