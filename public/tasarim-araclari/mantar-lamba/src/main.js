/* ==========================================================================
   MANTAR MASA LAMBASI — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te. Burada:
     - şapka, gövde ve kaide montaj duruşunda "model" grubunda; basılan bunlar;
     - duy, ampul, kablo ve gece odası grubun dışında: basılmaz;
     - gece: ampuldeki nokta ışık şapkanın altından masaya ve kaideye vurur,
       PLA'nın geçirdiği ışık şapkanın dış yüzünde gölgelendiriciyle eklenir;
     - STL baskı duruşunda.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi,
  formBagla, alanlariYaz, tabloYaz, sureYaz,
} from "../../_adjy/arac-ortak.js";
import { geoHazir, G } from "../../_adjy/geo.js";
import { DUY, AMPUL, VARSAYILAN, SINIR, BICIMLER, YUZEYLER, GOVDELER, lambaKur, olcumHesap, duyProfil, copSil } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const SAPKA_RENK = {
  beyaz: ["Beyaz", "#f5f2ea"], krem: ["Krem", "#eddfc0"], sari: ["Sarı", "#f2c21a"], seftali: ["Şeftali", "#f3bb98"],
  pembe: ["Pudra pembe", "#efb3bd"], lavanta: ["Lavanta", "#c9bfe3"], mavi: ["Mavi", "#2a6fd6"], nane: ["Nane", "#bfdcc6"],
  kirmizi: ["Kırmızı", "#c8242b"], mor: ["Mor", "#6d4aa8"],
};
const RENK = {
  beyaz: ["Beyaz", "#f3f1ea"], krem: ["Krem", "#e6d9bb"], kum: ["Kum", "#c8a283"], kahve: ["Kahve", "#6b4630"], toprak: ["Pişmiş toprak", "#c45a3a"],
  sari: ["Sarı", "#f2c21a"], turuncu: ["Turuncu", "#ee7a1f"], kirmizi: ["Kırmızı", "#c8242b"], pembe: ["Pembe", "#ef6fa5"], adacayi: ["Adaçayı", "#a3bb8e"],
  yesil: ["Yeşil", "#2f8f46"], mavi: ["Mavi", "#2a6fd6"], lacivert: ["Lacivert", "#1f2f5c"], acikgri: ["Açık gri", "#c4c7cb"], antrasit: ["Antrasit", "#4a4d52"], siyah: ["Siyah", "#1b1b1f"],
  mor: ["Mor", "#6d4aa8"],
};
const BICIM_AD = { sivri: "Sivri", kubbe: "Kubbe", yassi: "Yassı", can: "Çan" };
const YUZEY_AD = { duz: "Düz", plise: "Plise", dalga: "Dalga", benek: "Benek" };
const GOVDE_AD = { konik: "Konik", bogum: "Boğumlu", bombe: "Bombeli" };
const PARCALAR = ["sapka", "govde", "kaide"];
const PARCA_AD = { sapka: "Şapka", govde: "Gövde", kaide: "Kaide" };

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const sec = (id, liste) => (liste.includes(el(id).value) ? el(id).value : liste[0]);
  return {
    S: {
      D: clamp(sayi("mn-cap", 220), ...SINIR.D), boy: clamp(sayi("mn-boy", 300), ...SINIR.boy),
      bicim: sec("mn-bicim", BICIMLER), yuzey: sec("mn-yuzey", YUZEYLER), govde: sec("mn-govde", GOVDELER), etek: sec("mn-etek", ["duz", "fistolu"]),
      n: Math.round(clamp(sayi("mn-dilim", 32), ...SINIR.n) / 2) * 2,
    },
    A: { ...VARSAYILAN, t: clamp(sayi("mn-et", 1.2), 0.8, 2), pay: clamp(sayi("mn-pay", 0.25), 0.15, 0.4), ampulPay: clamp(sayi("mn-ampul", 15), 15, 30) },
    renk: {
      sapka: SAPKA_RENK[el("mn-renk-sapka").value] || SAPKA_RENK.beyaz,
      govde: RENK[el("mn-renk-govde").value] || RENK.kum,
      kaide: RENK[el("mn-renk-kaide").value] || RENK.krem,
    },
  };
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("mn-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(0.3, -0.95, 0.27);
S_.izgara.visible = false;
S_.renderer.toneMappingExposure = 1;
const zemin = S_.sahne.getObjectByName("zemin");

/* PLA'nın geçirdiği ışık: ampul (dikey üç nokta) iç yüze ne açıyla düşüyorsa
   dış yüzden o oranda sıcak ışık çıkar; plise ve benek ışıkta böyle okunur. */
const gece = { value: 0 };
const isikYeri = { value: new THREE.Vector3(0, 0, 230) };
const sapkaMat = malzeme(0xffffff, { roughness: 0.55 });
sapkaMat.onBeforeCompile = (sh) => {
  sh.uniforms.uGece = gece;
  sh.uniforms.uIsik = isikYeri;
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nattribute float kalin;\nvarying float vKalin;\nvarying vec3 vMnP;\nvarying vec3 vMnN;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvKalin = kalin;\nvMnP = (modelMatrix * vec4(position, 1.0)).xyz;\nvMnN = mat3(modelMatrix) * normal;");
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying float vKalin;\nvarying vec3 vMnP;\nvarying vec3 vMnN;\nuniform float uGece;\nuniform vec3 uIsik;")
    .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      if (uGece > 0.0) {
        float top = 0.0, disa = 0.0;
        vec3 n = normalize(vMnN);
        for (int i = -1; i <= 1; i++) {
          vec3 y = vMnP - uIsik - vec3(0.0, 0.0, float(i) * 20.0);
          float d = length(y);
          float c = dot(y / d, n);
          disa = max(disa, c);
          top += max(0.0, c) * 5200.0 / (d * d + 1500.0);
        }
        // iç yüzden seken ışık + doğrudan gelen
        float g = smoothstep(0.0, 0.12, disa) * (0.10 + 0.95 * min(top / 3.0, 0.9)) * (1.0 - 0.5 * vKalin);
        totalEmissiveRadiance += uGece * g * pow(diffuseColor.rgb, vec3(1.35)) * vec3(1.0, 0.60, 0.28) * 1.55;
      }`);
};
const MAT = { sapka: sapkaMat, govde: malzeme(0xffffff, { roughness: 0.55 }), kaide: malzeme(0xffffff, { roughness: 0.55 }) };

// Basılmayanlar
const ek = new THREE.Group();
ek.name = "duy-onizleme";
S_.sahne.add(ek);
const duyMat = malzeme(0xf1eee6, { roughness: 0.35, side: THREE.DoubleSide });
const kabloMat = malzeme(0xe9e4d8, { roughness: 0.6 });
const ampulMat = new THREE.MeshStandardMaterial({ color: 0xfdfaf2, roughness: 0.25, emissive: 0xffd9a0, emissiveIntensity: 0, side: THREE.DoubleSide });
const donel = (profil, mat, ad) => {
  const g = new THREE.LatheGeometry(profil.map(([r, z]) => new THREE.Vector2(r, z)), 64);
  g.rotateX(Math.PI / 2); // Y → Z yukarı
  return ag(g, mat, ad);
};
const ampul = donel(AMPUL, ampulMat, "ampul-onizleme");
ampul.castShadow = false;
ek.add(ampul);
let ekAglar = [];

// Gece odası: masa düzlemi ve uzak duvarlar, içten görünür
const oda = new THREE.Mesh(new THREE.BoxGeometry(2000, 2000, 1500), new THREE.MeshStandardMaterial({ color: 0xbfae9a, roughness: 0.95, side: THREE.BackSide }));
oda.name = "gece-golge";
oda.userData.adjyOlcuHaric = true;
oda.receiveShadow = true;
oda.visible = false;
oda.position.z = 749.5;
S_.sahne.add(oda);
const lamba = new THREE.PointLight(0xffb469, 0, 0, 1.6);
lamba.castShadow = true;
lamba.shadow.mapSize.set(1024, 1024);
lamba.shadow.camera.near = 8;
lamba.shadow.camera.far = 2600;
lamba.shadow.bias = -0.0012;
lamba.shadow.normalBias = 0.6;
lamba.shadow.radius = 9;
// Şapkanın iç yüzünden seken ışık: ağzın içinde dört gölgesiz lamba; gövdeye ve kaideye vurur
const seken = [0, 1, 2, 3].map(() => new THREE.PointLight(0xffb878, 0, 0, 1));
// Şapkadan süzülen ışık: gölgesiz, zayıf; duvara vurur
const suzulen = new THREE.PointLight(0xffb469, 0, 0, 1.6);
const hale = new THREE.Sprite(new THREE.SpriteMaterial({ map: haleDokusu(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
for (const o of [lamba, suzulen, hale, ...seken]) { o.visible = false; S_.sahne.add(o); }
function haleDokusu() {
  const t = document.createElement("canvas");
  t.width = t.height = 256;
  const c = t.getContext("2d");
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,190,120,.4)");
  g.addColorStop(0.4, "rgba(255,165,90,.13)");
  g.addColorStop(1, "rgba(255,150,70,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  const d = new THREE.CanvasTexture(t);
  d.colorSpace = THREE.SRGBColorSpace;
  return d;
}

// ---------------------------------------------------------------- AĞ
/** Manifold → üçgen çorbası; normaller 34°'den yumuşak kenarlarda ortalanır */
function agYap(m) {
  const M = m.getMesh(), np = M.numProp, V = M.vertProperties, T = M.triVerts;
  const n = T.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), fn = new Float32Array(n);
  const say = new Uint32Array(V.length / np + 1);
  for (let i = 0; i < n; i++) {
    const v = T[i] * np;
    pos[i * 3] = V[v]; pos[i * 3 + 1] = V[v + 1]; pos[i * 3 + 2] = V[v + 2];
    say[T[i] + 1]++;
  }
  for (let i = 1; i < say.length; i++) say[i] += say[i - 1];
  const kom = new Uint32Array(n), dolu = say.slice();
  for (let i = 0; i < n; i++) kom[dolu[T[i]]++] = (i / 3) | 0;
  for (let t = 0; t < n; t += 3) {
    const a = t * 3;
    const ux = pos[a + 3] - pos[a], uy = pos[a + 4] - pos[a + 1], uz = pos[a + 5] - pos[a + 2];
    const wx = pos[a + 6] - pos[a], wy = pos[a + 7] - pos[a + 1], wz = pos[a + 8] - pos[a + 2];
    fn[t] = uy * wz - uz * wy; fn[t + 1] = uz * wx - ux * wz; fn[t + 2] = ux * wy - uy * wx;
  }
  for (let i = 0; i < n; i++) {
    const t = ((i / 3) | 0) * 3, L0 = Math.hypot(fn[t], fn[t + 1], fn[t + 2]) || 1;
    let x = 0, y = 0, z = 0;
    for (let q = say[T[i]]; q < say[T[i] + 1]; q++) {
      const u = kom[q] * 3, L = Math.hypot(fn[u], fn[u + 1], fn[u + 2]);
      if (fn[u] * fn[t] + fn[u + 1] * fn[t + 1] + fn[u + 2] * fn[t + 2] >= 0.83 * L * L0) { x += fn[u]; y += fn[u + 1]; z += fn[u + 2]; }
    }
    const L = Math.hypot(x, y, z) || 1;
    nor[i * 3] = x / L; nor[i * 3 + 1] = y / L; nor[i * 3 + 2] = z / L;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  return g;
}
/** Kabartma beneklerde et kalın: ışık az geçer. Köşe başına 0–1 */
function kalinlik(g, benekler) {
  const p = g.attributes.position, k = new Float32Array(p.count);
  if (benekler.length) for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    for (const b of benekler) {
      const d = Math.hypot(x - b.x, y - b.y, z - b.z) / b.R;
      if (d < 1) k[i] = Math.max(k[i], Math.min(1, (1 - d) * 2));
    }
  }
  g.setAttribute("kalin", new THREE.BufferAttribute(k, 1));
}
const cevir = (g, R) => { // baskı → montaj: X ekseninde 180° ve yükseklik
  const h = g.clone().rotateX(Math.PI);
  return h.translate(0, 0, R);
};

// ---------------------------------------------------------------- MODEL
let SON = null;
let imza = "";
let gorunum = "gunduz";

function kur() {
  const P = oku();
  const { S, A } = P;
  // Dilim yalnız işe yaradığı yerde
  const dilimli = S.yuzey === "plise" || S.yuzey === "dalga" || S.etek === "fistolu";
  el("mn-dilim-satir").hidden = !dilimli;
  el("mn-dilim").disabled = !dilimli;
  for (const k of PARCALAR) MAT[k].color.set(P.renk[k][1]);
  S_.kirli = true;
  const yeni = JSON.stringify([S, A]);
  if (SON && yeni === imza) {
    SON.P = P;
    bilgiYaz();
    yayinla();
    return;
  }
  imza = yeni;
  const R = lambaKur(G, S, A);
  const baski = {}, hacim = {};
  for (const k of PARCALAR) { baski[k] = agYap(R.baski[k]); hacim[k] = R.baski[k].volume(); }
  copSil();
  kalinlik(baski.sapka, R.benekler);
  const o = R.olcu;
  const montaj = { sapka: cevir(baski.sapka, o.boy), govde: cevir(baski.govde, o.plakaUst), kaide: baski.kaide.clone() };
  S_.modeliYaz(PARCALAR.map((k) => ag(montaj[k], MAT[k], k)));

  for (const m of ekAglar) { ek.remove(m); m.geometry.dispose(); }
  const dp = duyProfil(o.plakaUst);
  const kablo = new THREE.CatmullRomCurve3([[0, 0, o.plakaUst - 40], [0, 0, 60], [0, 0, 14], [0, 12, 4.2], [0, 30, 3.4], [0, o.kaideR, 3.4], [6, o.kaideR + 50, 3.4], [60, o.kaideR + 130, 3.4], [190, o.kaideR + 170, 3.4]].map((p) => new THREE.Vector3(...p)), false, "centripetal");
  ekAglar = [donel(dp.govde, duyMat, "duy-onizleme"), donel(dp.ust, duyMat, "bilezik-onizleme"), donel(dp.alt, duyMat, "bilezik2-onizleme"),
    ag(new THREE.TubeGeometry(kablo, 160, 2.9, 14), kabloMat, "kablo-onizleme")];
  ek.add(...ekAglar);
  isikYeri.value.set(0, 0, o.ampulZ + 38);

  SON = { P, R: { olcu: o, denge: R.denge }, baski, hacim, olcum: olcumHesap(hacim, o, S), kutu: S_.kutu.clone() };
  const not = el("mn-boy-not");
  not.hidden = !o.uzadi;
  not.textContent = o.uzadi ? `Bu şapkayla en kısa boy ${Math.round(o.boy)} mm.` : "";
  yerlestir();
  bilgiYaz();
  yayinla();
}

const f1 = (v, n = 1) => v.toFixed(n).replace(".", ",");
const olcuYazi = () => `Ø${f1(SON.R.olcu.D / 10)} × ${f1(SON.R.olcu.boy / 10)} cm`;

function yayinla() {
  window.__ADJY_MN = {
    hazir: true,
    olcum: { kutleG: SON.olcum.kutleG, sureSaat: SON.olcum.sureSaat },
    olcu: olcuYazi(),
    durum: () => ({ ...SON.R.olcu, denge: SON.R.denge, hacim: SON.hacim, olcum: SON.olcum }),
    blender: blenderPaketi,
    gorunum: gorunumSec,
  };
}

// ---------------------------------------------------------------- GÖRÜNÜM
function yerlestir() {
  if (!SON) return;
  const o = SON.R.olcu, parca = gorunum === "parca";
  const kay = { sapka: parca ? 150 : 0, govde: parca ? 45 : 0, kaide: 0 };
  for (const m of S_.model.children) m.position.z = kay[m.name] || 0;
  ampul.position.z = o.ampulZ + (parca ? 85 : 0);
  ekAglar.forEach((m) => { m.position.z = m.name === "kablo-onizleme" ? 0 : kay.govde; });
  S_.model.updateMatrixWorld(true);
  S_.kutu.setFromObject(S_.model);
  if (parca && innerWidth < 760) S_.kutu.min.z -= 60;
  const zb = isikYeri.value.z;
  lamba.position.set(0, 0, zb - 14);
  suzulen.position.set(0, 0, zb + 60);
  seken.forEach((l, i) => { const a = 0.6 + (i * Math.PI) / 2; l.position.set(o.D * 0.3 * Math.cos(a), o.D * 0.3 * Math.sin(a), o.agiz + 22); });
  hale.position.set(0, 0, zb);
  hale.scale.set(o.D * 2.4, o.D * 2.4, 1);
  S_.isik(S_.kutu);
  lamba.shadow.needsUpdate = true;
  // Alttaki görünüm düğmeleri ölçü yazılarını örtmesin: kadraj biraz aşağıdan ortalanır
  if (!parca) S_.kutu.min.z -= (innerWidth < 760 ? 0.34 : 0.24) * o.boy;
  if (!S_.elleOynandi) S_.ortala();
  S_.kirli = true;
  clearTimeout(olcuTazele); // ölçü çizgileri kutuyu 250 ms saklar
  olcuTazele = setTimeout(() => { S_.kirli = true; }, 320);
}
let olcuTazele = 0;

function isikUygula() {
  const g = gorunum === "gece";
  gece.value = g ? 1 : 0;
  oda.visible = lamba.visible = suzulen.visible = hale.visible = g;
  zemin.visible = !g;
  lamba.intensity = g ? 15000 : 0;
  suzulen.intensity = g ? 3400 : 0;
  for (const l of seken) { l.visible = g; l.intensity = g ? 62 : 0; }
  ampulMat.emissiveIntensity = g ? 3 : 0;
  for (const o of S_.sahne.children) {
    if (!o.isLight || o === lamba || o === suzulen || seken.includes(o)) continue;
    if (o.userData.taban === undefined) o.userData.taban = o.intensity;
    o.intensity = o.userData.taban * (g ? (o.isHemisphereLight ? 0.24 : 0) : 1);
  }
  S_.sahne.background = g ? new THREE.Color(0x14110e) : null;
  S_.renderer.toneMapping = g ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  S_.sahne.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  S_.kirli = true;
}

function gorunumSec(g) {
  gorunum = g;
  for (const k of ["gunduz", "gece", "parca"]) el(`mn-gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
  S_.elleOynandi = false;
  isikUygula();
  yerlestir();
}
for (const k of ["gunduz", "gece", "parca"]) el(`mn-gor-${k}`).addEventListener("click", () => gorunumSec(k));

// ---------------------------------------------------------------- BİLGİ
function bilgiYaz() {
  const { P, olcum } = SON, o = SON.R.olcu, d = SON.R.denge;
  el("mn-olcu-yazi").textContent = olcuYazi();
  tabloYaz(el("mn-tablo"), [
    ["Lamba", olcuYazi()],
    ["Şapka", `${BICIM_AD[P.S.bicim]}, ${YUZEY_AD[P.S.yuzey].toLocaleLowerCase("tr")} · Ø${f1(o.D)} × ${f1(o.H)} mm · ${f1(olcum.sapka, 0)} g · ${P.renk.sapka[0]}`],
    ["Gövde", `${GOVDE_AD[P.S.govde]} · ${f1(o.govdeBoy)} mm · kollar Ø${f1(2 * o.kolR)} · ${f1(olcum.govde, 0)} g · ${P.renk.govde[0]}`],
    ["Kaide", `Ø${f1(2 * o.kaideR)} mm · ${f1(olcum.kaide, 0)} g · ${P.renk.kaide[0]}`],
    ["Ampul çevresi boşluk", `${f1(o.ampulBosluk)} mm (C35)`],
    ["Devrilme açısı", `${f1(d.aci, 0)}° · ağırlık merkezi ${f1(d.z, 0)} mm`],
    ["Filament (PLA)", `${f1(olcum.kutleG)} g`],
    ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
const parcaAdi = (k) => `MANTAR_LAMBA_${dosyaAdi(PARCA_AD[k])}_${dosyaAdi(SON.P.renk[k][0])}`;
for (const k of PARCALAR) {
  el(`mn-stl-${k}`).addEventListener("click", () => {
    if (SON) indir(stl([SON.baski[k]], parcaAdi(k)), `${parcaAdi(k)}.stl`, "model/stl");
  });
}
el("mn-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, olcum } = SON, o = SON.R.olcu, d = SON.R.denge;
  indir(csv([
    ["Alan", "Deger"], ["Lamba", olcuYazi()], ["Sapka", `${BICIM_AD[P.S.bicim]}, ${YUZEY_AD[P.S.yuzey]}, etek ${P.S.etek}`], ["Dilim", P.S.n], ["Govde", GOVDE_AD[P.S.govde]],
    ["Sapka_rengi", P.renk.sapka[0]], ["Govde_rengi", P.renk.govde[0]], ["Kaide_rengi", P.renk.kaide[0]],
    ["Sapka_mm", `${o.D.toFixed(1)} x ${o.H.toFixed(1)}`], ["Govde_boyu_mm", o.govdeBoy.toFixed(1)], ["Kaide_capi_mm", (2 * o.kaideR).toFixed(1)],
    ["Ampul_boslugu_mm", o.ampulBosluk.toFixed(1)], ["Devrilme_acisi", d.aci.toFixed(1)], ["Duy", "E14, tam disli, govde 28 mm, iki bilezik"], ["Ampul", "E14 C35 LED mum, en cok 6 W"],
    ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
  ]), "MANTAR_LAMBA_bilgi.csv", "text/csv;charset=utf-8");
});

/** Blender için: parçalar montaj ve baskı duruşunda, duy, ampul; STL'ler base64 */
function blenderPaketi() {
  if (!SON) return null;
  const b64 = (g) => {
    const u = new Uint8Array(stl([g], "mantar lamba"));
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const o = SON.R.olcu, duy = {};
  for (const m of ekAglar) if (m.name !== "kablo-onizleme") duy[m.name.split("-")[0]] = b64(m.geometry);
  return {
    bilgi: { ...o, renk: Object.fromEntries(PARCALAR.map((k) => [k, SON.P.renk[k][1]])) },
    stl: { sapka: b64(cevir(SON.baski.sapka, o.boy)), govde: b64(cevir(SON.baski.govde, o.plakaUst)), kaide: b64(SON.baski.kaide), ampul: b64(ampul.geometry), ...duy },
  };
}

// ---------------------------------------------------------------- HAZIR LAMBALAR
const yaz = (bicim, yuzey, dilim, etek, cap, boy, govde, rs, rg, rk) => ({
  "mn-bicim": bicim, "mn-yuzey": yuzey, "mn-dilim": dilim, "mn-etek": etek, "mn-cap": cap, "mn-boy": boy, "mn-govde": govde,
  "mn-renk-sapka": rs, "mn-renk-govde": rg, "mn-renk-kaide": rk,
});
const HAZIR = {
  sivri: yaz("sivri", "plise", 32, "duz", 220, 300, "konik", "beyaz", "acikgri", "beyaz"),
  kubbe: yaz("kubbe", "duz", 32, "duz", 200, 290, "bombe", "sari", "beyaz", "beyaz"),
  yassi: yaz("yassi", "dalga", 28, "duz", 235, 260, "konik", "mavi", "beyaz", "mavi"),
  fistolu: yaz("can", "duz", 32, "fistolu", 210, 310, "bogum", "mor", "beyaz", "mor"),
  benekli: yaz("kubbe", "benek", 32, "duz", 205, 270, "bombe", "kirmizi", "beyaz", "beyaz"),
  mini: yaz("kubbe", "dalga", 20, "duz", 140, 200, "konik", "beyaz", "siyah", "siyah"),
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
document.querySelector('[data-hazir="sivri"]')?.classList.add("on");
await geoHazir();
S_.dongu(kur);
