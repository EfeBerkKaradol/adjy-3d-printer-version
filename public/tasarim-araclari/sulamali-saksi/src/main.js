/* ==========================================================================
   KENDİNDEN SULAMALI SAKSI — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te (manifold-3d). Burada:
     - basılan parçalar montaj duruşunda "model" grubuna konur;
     - toprak, su, bitki ve kesik parçalar grubun dışında: basılmaz;
     - "İçini gör": saksı su ağzından ikiye kesilir; hazne, su, toprak kabı
       ve toprak görünür;
     - sürüklerken seyrek ızgarayla kurulur, durunca tam ayrıntı.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi, PLA,
  formBagla, alanlariYaz, tabloYaz, sureYaz, rastgele,
} from "../../_adjy/arac-ortak.js";
import { geoHazir } from "../../_adjy/geo.js";
import { DESENLER, SINIR, AYAK_BOY, VARSAYILAN, saksiKur, gorunum as yuzNormal, birak } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = Object.fromEntries([...document.querySelectorAll('[data-secim="sl-renk-dis"] [data-v]')].map((b) => [b.dataset.v, [b.title, b.style.getPropertyValue("--r").trim()]]));
const hex = (ad) => (RENK[ad] || RENK.beyaz)[1];
const DESEN_AD = { duz: "Düz", fitil: "Fitil", berberi: "Berberi kabartma", elmas: "Elmas kesim", dalga: "Dalga" };
const AYAK_AD = { yok: "Ayaksız", alcak: "Alçak ayak", yuksek: "Yüksek ayak" };
const f1 = (v, n = 1) => v.toFixed(n).replace(".", ",");

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const sec = (id, liste, yedek) => (liste.includes(el(id).value) ? el(id).value : yedek);
  const renk = (id, yedek) => (RENK[el(id).value] ? el(id).value : yedek);
  return {
    desen: sec("sl-desen", DESENLER, "fitil"),
    D: clamp(sayi("sl-cap", 150), ...SINIR.D),
    H: clamp(sayi("sl-boy", 140), ...SINIR.H),
    ayak: sec("sl-ayak", Object.keys(AYAK_BOY), "yok"),
    renk: { dis: renk("sl-renk-dis", "adacayi"), ic: renk("sl-renk-ic", "beyaz"), ayak: renk("sl-renk-ayak", "ahsap") },
    A: {
      ...VARSAYILAN,
      t: clamp(sayi("sl-et", 2.2), 2, 3.2), tic: clamp(sayi("sl-et-ic", 1.4), 1.2, 2.4), taban: clamp(sayi("sl-taban", 2.6), 2.2, 4),
      pay: clamp(sayi("sl-pay", 0.2), 0.1, 0.4), hazne: clamp(sayi("sl-hazne", 30), 20, 40),
    },
  };
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("sl-tuval"), kutu: document.querySelector(".yb-sahne") });
const BAKIS = { saksi: [0.42, -0.95, 0.5], kesit: [1, -0.34, 0.3], parca: [0.42, -0.95, 0.3] };
S_.bakis.set(...BAKIS.saksi);
S_.izgara.visible = false;
S_.renderer.toneMappingExposure = 1;
S_.gunes.shadow.normalBias = 0.6;
{ // Dik duvarlar üstten gelen ışıkta karanlık kalmasın: kameradan yana yumuşak dolgu
  const on = new THREE.DirectionalLight(0xffffff, 1.05);
  on.position.set(260, -420, 160);
  S_.sahne.add(on);
}

const mat = {
  dis: malzeme(0xffffff, { roughness: 0.62 }), ic: malzeme(0xffffff, { roughness: 0.6 }), ayak: malzeme(0xffffff, { roughness: 0.6 }),
  toprak: malzeme(0x4b3423, { roughness: 1 }),
  su: new THREE.MeshPhysicalMaterial({ color: 0x4aa3d8, roughness: 0.08, transparent: true, opacity: 0.62, depthWrite: false }),
  yaprak: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, side: THREE.DoubleSide, vertexColors: true }),
};
const ekKur = (ad) => { const g = new THREE.Group(); g.name = ad; S_.sahne.add(g); return g; };
const kesitGrup = ekKur("kesit-onizleme"), icerik = ekKur("icerik-onizleme"), bitkiGrup = ekKur("bitki-onizleme"), parcaGrup = ekKur("parca-onizleme");
for (const g of [kesitGrup, icerik, bitkiGrup, parcaGrup]) g.userData.adjyOlcuHaric = true;

const geoYap = (a) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(a.pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(a.nor, 3));
  return g;
};
const bosalt = (g) => { for (const c of [...g.children]) { g.remove(c); c.geometry?.dispose(); } };

/** Örnek bitki: sapları dibinden açılan, orta damarı kıvrık iri yapraklar (yalnız önizleme) */
function bitkiKur(R, boy) {
  const rnd = rastgele(7), poz = [], renk = [], ix = [];
  const ek = (P, w, c, tepe) => { // orta çizgi noktaları, yarı genişlik(t), renk
    const n0 = poz.length / 3, n = P.length;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), y = (i ? P[i].clone().sub(P[i - 1]) : P[1].clone().sub(P[0])).normalize();
      const yan = new THREE.Vector3().crossVectors(y, new THREE.Vector3(0, 0, 1));
      if (yan.lengthSq() < 1e-4) yan.set(1, 0, 0);
      yan.normalize();
      const yuk = new THREE.Vector3().crossVectors(yan, y), W = w(t);
      for (const s of [-1, -0.5, 0, 0.5, 1]) {
        const q = P[i].clone().addScaledVector(yan, s * W).addScaledVector(yuk, W * tepe * Math.abs(s));
        poz.push(q.x, q.y, q.z);
        const k = c.clone().multiplyScalar(s === 0 ? 1.22 : 0.9 + 0.12 * (1 - Math.abs(s)) + 0.1 * t);
        renk.push(k.r, k.g, k.b);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const a = n0 + i * 5 + k; ix.push(a, a + 1, a + 6, a, a + 6, a + 5); }
  };
  const tonlar = ["#3f7a45", "#4d8c4c", "#376b40", "#5c9a55"].map((c) => new THREE.Color(c));
  const N = 24;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), az = i * 2.39996 + rnd() * 0.3, eg = 1.12 - 0.95 * u + rnd() * 0.12;
    const yatay = new THREE.Vector3(Math.cos(az), Math.sin(az), 0), L = boy * (0.62 + 0.42 * u) * (0.9 + rnd() * 0.2);
    const kok = yatay.clone().multiplyScalar(R * 0.3 * (1 - u) * (0.5 + rnd() * 0.5));
    const nok = (t) => { const e = eg * (0.45 + 0.85 * t * t); return kok.clone().addScaledVector(yatay, L * t * Math.sin(e)).add(new THREE.Vector3(0, 0, L * t * Math.cos(e))); };
    const sapT = 0.42, sap = [], yap = [], c = tonlar[i % 4];
    for (let k = 0; k <= 6; k++) sap.push(nok((sapT * k) / 6));
    for (let k = 0; k <= 12; k++) yap.push(nok(sapT + ((1 - sapT) * k) / 12));
    ek(sap, () => boy * 0.009, new THREE.Color("#5f8a4a"), 0);
    const gen = boy * (0.1 + 0.03 * rnd());
    ek(yap, (t) => gen * Math.pow(Math.sin(Math.PI * Math.min(0.999, 0.04 + 0.96 * Math.pow(t, 0.78))), 0.85) + 0.02, c, 0.32);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(renk, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

/** Toprağın üstünde irili ufaklı taneler */
function taneKur(r, z) {
  const rnd = rastgele(3), n = 260, m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), malzeme(0xffffff, { roughness: 1 }), n);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.2832, p = Math.sqrt(rnd()) * r, s = 0.8 + rnd() * 1.7;
    q.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6));
    M.compose(new THREE.Vector3(p * Math.cos(a), p * Math.sin(a), z(p) + s * 0.25), q, new THREE.Vector3(s, s, s * 0.8));
    m.setMatrixAt(i, M);
    m.setColorAt(i, c.set(["#3a2618", "#4a3322", "#2a1a10", "#6b5138"][i % 4]));
  }
  m.name = "toprak-tane-onizleme";
  m.receiveShadow = true;
  return m;
}

// ---------------------------------------------------------------- MODEL
let w = null;
let SON = null;
let imza = "";
let gorunum = "saksi";
let kaba = false;

function kur() {
  if (!w) return;
  const P = oku();
  for (const k of ["dis", "ic", "ayak"]) mat[k].color.set(hex(P.renk[k]));
  el("satir-sl-renk-ayak").hidden = P.ayak === "yok";
  el("sl-renk-ayak").disabled = P.ayak === "yok";
  for (const k of ["tabla", "bacak"]) el(`sl-stl-${k}`).disabled = P.ayak === "yok";
  S_.kirli = true;
  const yeniImza = JSON.stringify([P.desen, P.D, P.H, P.ayak, P.A, kaba]);
  if (SON && yeniImza === imza) {
    SON.P.renk = P.renk;
    bilgiYaz();
    yayinla();
    return;
  }
  imza = yeniImza;
  const k = saksiKur(w, P, kaba);
  if (SON) birak(SON.k);
  const { o } = k;
  const geo = Object.fromEntries(Object.entries(k.parca).map(([ad, m]) => [ad, yuzNormal(m, ad === "dis" && k.o.desen === "berberi" ? 70 : 38)]));
  SON = { P, k, o, geo, taslak: kaba };
  modelKur();
  const kutle = kutleHesap();
  SON.olcum = kutle;
  yerlestir();
  bilgiYaz();
  yayinla();
  if (kaba) {
    clearTimeout(ince);
    ince = setTimeout(() => { kaba = false; S_.yenile(); }, 380);
  }
}
let ince = 0;

/** Parça → sahnedeki kopyaları: [ağ adı, malzeme, ad, z dönüşü, saksıyla yükselir mi] */
function dizilim() {
  const l = [["dis", "dis", "dis-saksi", 0, true], ["ic", "ic", "ic-saksi", 0, true], ["fitil", "ic", "toprak-kabi", 0, true]];
  if (SON.k.parca.tabla) {
    l.push(["tabla", "ayak", "ayak-tabla", 0, false]);
    SON.o.acilar.forEach((a, i) => l.push(["bacak", "ayak", `ayak-bacak-${i + 1}`, a, false]));
  }
  return l;
}

function modelKur() {
  const { k, o, geo } = SON;
  const g3 = {};
  S_.modeliYaz(dizilim().map(([par, m, ad, don, ust]) => {
    // Üç ayak aynı ağı paylaşamaz: modeliYaz her ağın geometrisini bırakır
    const a = ag(g3[par] ? g3[par].clone() : (g3[par] = geoYap(geo[par])), mat[m], ad);
    a.rotation.z = (don * Math.PI) / 180;
    a.userData.z0 = ust ? o.zSaksi : par === "tabla" ? o.legH : 0;
    return a;
  }));
  bosalt(icerik);
  bosalt(bitkiGrup);
  bosalt(kesitGrup);
  SON.kesitli = false;
  const topZ = o.H - 13;
  icerik.add(ag(geoYap(yuzNormal(k.toprak)), mat.toprak, "toprak-onizleme"));
  icerik.add(taneKur(o.Rt - 7, (p) => topZ + 3.2 * (1 - p / o.Rt)));
  const su = ag(geoYap(yuzNormal(k.su)), mat.su, "su-onizleme");
  su.castShadow = false;
  icerik.add(su);
  const b = ag(bitkiKur(o.R, clamp(o.H * 0.5 + o.R * 0.75, 70, 190)), mat.yaprak, "bitki-onizleme");
  b.position.z = topZ + 1;
  bitkiGrup.add(b);
}

/** Saksıyı x = 0 düzleminde keser (−X yarısı kalır); düğmeye basılınca kurulur */
function kesitKur() {
  if (SON.kesitli) return;
  SON.kesitli = true;
  const { k } = SON;
  const yari = (m, d) => { const y = m.trimByPlane([-1, 0, 0], d), a = yuzNormal(y); y.delete(); return geoYap(a); };
  for (const [m, mt, ad] of [[k.parca.dis, mat.dis, "dis"], [k.parca.ic, mat.ic, "ic"], [k.parca.fitil, mat.ic, "fitil"], [k.toprak, mat.toprak, "toprak"], [k.su, mat.su, "su"]]) {
    const a = ag(yari(m, ad === "su" ? 0.05 : 0), mt, `kesit-${ad}`);
    if (ad === "su") { a.castShadow = false; a.renderOrder = 2; }
    kesitGrup.add(a);
  }
}

// ---------------------------------------------------------------- GÖRÜNÜM
let olcuTazele = 0;
function yerlestir() {
  if (!SON) return;
  const { o } = SON;
  const parca = gorunum === "parca", kesit = gorunum === "kesit";
  if (kesit) kesitKur();
  // Parçalar: takma sırasıyla alttan yukarı — ayak, tabla, hazne, iç saksı, toprak kabı
  const ara = 0.16 * o.H + 14;
  const kay = { "ayak-tabla": ara, "dis-saksi": o.legH ? 2.1 * ara : 0 };
  kay["ic-saksi"] = kay["dis-saksi"] + o.Hd - o.zIc + ara;
  kay["toprak-kabi"] = kay["ic-saksi"] + o.H - o.A.taban + ara * 0.8;
  for (const m of S_.model.children) {
    m.position.z = m.userData.z0;
    m.visible = !parca && (!kesit || m.name.startsWith("ayak"));
  }
  // Ayrı duran parçalar kopyadır: ölçü çizgileri dağınık hâli ölçmesin
  parcaGrup.clear();
  if (parca) for (const m of S_.model.children) {
    const q = m.clone();
    q.visible = true;
    q.position.z = m.userData.z0 + (kay[m.name] || 0);
    parcaGrup.add(q);
  }
  kesitGrup.visible = kesit;
  icerik.visible = gorunum === "saksi";
  bitkiGrup.visible = !parca;
  kesitGrup.position.z = icerik.position.z = bitkiGrup.position.z = o.zSaksi;
  S_.model.updateMatrixWorld(true);
  parcaGrup.updateMatrixWorld(true);
  S_.kutu.setFromObject(parca ? parcaGrup : S_.model); // gizliler dâhil: kesitte de saksının tamamı kadrajda
  if (!parca) S_.kutu.max.z += o.H * 0.42; // bitkiye yer
  S_.isik(S_.kutu);
  if (!S_.elleOynandi) S_.ortala();
  S_.kirli = true;
  // Ölçü çizgileri kutuyu 250 ms saklar: değişiklikten sonra bir kare daha çizilsin
  clearTimeout(olcuTazele);
  olcuTazele = setTimeout(() => { S_.kirli = true; }, 320);
}

function gorunumSec(g) {
  if (g === gorunum) return;
  gorunum = g;
  for (const k of ["saksi", "kesit", "parca"]) el(`sl-gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
  S_.bakis.set(...BAKIS[g]);
  S_.elleOynandi = false;
  yerlestir();
}
for (const k of ["saksi", "kesit", "parca"]) el(`sl-gor-${k}`).addEventListener("click", () => gorunumSec(k));

// ---------------------------------------------------------------- ÖLÇÜM VE BİLGİ
/** Filament ve süre: dolu duvarlı kap + seyrek dolgulu ayak */
/** 60.000 mm² yan yüzeyde saat; Kobra S1, 0,28 mm, 4 çevre (dilimleyici ölçümü) */
const DIS_SURE = { duz: 3.25, fitil: 6.2, berberi: 5.05, elmas: 5.8, dalga: 4.3 };
function kutleHesap() {
  const { parca, o } = SON.k;
  const cc = (m) => (m ? m.volume() / 1000 : 0), g = (m, oran) => cc(m) * PLA * oran;
  const p = { dis: g(parca.dis, 0.965), ic: g(parca.ic, 0.93), fitil: g(parca.fitil, 0.93), tabla: g(parca.tabla, 0.4), bacak: g(parca.bacak, 0.32) * 3 };
  const kutleG = Object.values(p).reduce((x, y) => x + y, 0);
  // Dış saksının süresi yüzeyiyle ve desenin köşe sayısıyla gider
  const dis = DIS_SURE[o.desen] * Math.pow((Math.PI * o.D * o.H) / 60000, 1.2);
  const ic = 0.35 + 0.0213 * (cc(parca.ic) + cc(parca.fitil));
  return { kutleG, sureSaat: dis + ic + 0.0235 * (p.tabla + p.bacak), parca: p };
}
const mlYaz = (v) => `${Math.round(v / 10) * 10} ml`;
function olcuYazi() {
  const { o } = SON;
  return `Ø${f1(o.D / 10)} × ${f1((o.H + o.zSaksi) / 10)} cm`;
}
function bilgiYaz() {
  const { P, o, k, olcum, geo } = SON;
  const ml = mlYaz(k.suMl);
  el("sl-olcu-yazi").textContent = `${olcuYazi()} · Su haznesi ${ml}`;
  el("sl-hazne-not").textContent = `Su haznesi ${ml}. Boyutla birlikte büyür.`;
  const boy = (m) => { const b = m.boundingBox(); return [0, 1, 2].map((i) => f1(b.max[i] - b.min[i])).join(" × "); };
  const ad = { dis: "Hazneli dış saksı", ic: "İç saksı", fitil: "Toprak kabı", tabla: "Ayak tablası", bacak: "Ayak (3 adet)" };
  tabloYaz(el("sl-tablo"), [
    ["Saksı", `${olcuYazi()}, ${DESEN_AD[P.desen]}, ${AYAK_AD[P.ayak]}`],
    ...Object.entries(k.parca).map(([q, m]) => [ad[q], `${boy(m)} mm · ${f1(olcum.parca[q], 0)} g · ${Math.round(geo[q].pos.length / 9000)} bin üçgen`]),
    ["Hazne", `${ml}, en çok ${f1(o.hw, 0)} mm derin`],
    ["En ince dış duvar", `${f1(P.A.t)} mm (kabartma + ${f1(o.kab)} mm)`],
    ["Filament", `${f1(olcum.kutleG, 0)} g`],
    ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

function yayinla() {
  const { o, k, olcum } = SON;
  window.__ADJY_SL = {
    hazir: !SON.taslak,
    olcum: { kutleG: olcum.kutleG, sureSaat: olcum.sureSaat },
    olcu: olcuYazi(),
    hazne: mlYaz(k.suMl),
    gorunum: gorunumSec,
    durum: () => ({ parca: Object.fromEntries(Object.entries(k.parca).map(([ad, m]) => { const b = m.boundingBox(); return [ad, { boy: [0, 1, 2].map((i) => b.max[i] - b.min[i]), cm3: m.volume() / 1000, ucgen: m.numTri() }]; })), suMl: k.suMl, taslak: SON.taslak }),
    blender: blenderPaketi,
    stl: (ad) => b64(parcaStl(ad)),
  };
}

// ---------------------------------------------------------------- ÇIKTILAR
/** Baskı duruşunda parça: tabana oturur, ortalı; üç ayak yan yana */
function parcaStl(ad) {
  const g = geoYap(SON.geo[ad]);
  g.computeBoundingBox();
  const c = g.boundingBox.getCenter(new THREE.Vector3());
  g.translate(-c.x, -c.y, -g.boundingBox.min.z);
  const l = ad === "bacak" ? [-1, 0, 1].map((i) => g.clone().translate(0, i * 34, 0)) : [g];
  return stl(l, `sulamali saksi ${ad}`);
}
const DOSYA = { dis: "hazneli-dis-saksi", ic: "ic-saksi", fitil: "toprak-kabi", tabla: "ayak-tablasi", bacak: "uc-ayak" };
const RENK_KIM = { dis: "dis", ic: "ic", fitil: "ic", tabla: "ayak", bacak: "ayak" };
for (const ad of Object.keys(DOSYA)) {
  el(`sl-stl-${ad}`).addEventListener("click", () => {
    if (!SON?.k.parca[ad]) return;
    const { P, o } = SON;
    indir(parcaStl(ad), `SAKSI_${DOSYA[ad]}_${P.desen}_${o.D}x${o.H}_${dosyaAdi(RENK[P.renk[RENK_KIM[ad]]][0])}.stl`, "model/stl");
  });
}
el("sl-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, o, k, olcum } = SON;
  indir(csv([
    ["Alan", "Deger"], ["Saksi", olcuYazi()], ["Desen", DESEN_AD[P.desen]], ["Ayak", AYAK_AD[P.ayak]],
    ["Dis_saksi_renk", RENK[P.renk.dis][0]], ["Ic_saksi_renk", RENK[P.renk.ic][0]], ["Ayak_renk", P.ayak === "yok" ? "-" : RENK[P.renk.ayak][0]],
    ["Hazne_ml", Math.round(k.suMl)], ["En_yuksek_su_mm", o.hw.toFixed(1)], ["Dis_duvar_en_ince_mm", P.A.t], ["Hazne_tabani_mm", P.A.taban], ["Gecme_payi_mm", P.A.pay],
    ...Object.entries(olcum.parca).filter(([q]) => k.parca[q]).map(([q, g]) => [`${DOSYA[q]}_g`, g.toFixed(1)]),
    ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
  ]), "SAKSI_bilgi.csv", "text/csv;charset=utf-8");
});

function b64(buf) {
  const u = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
/** Blender için: parçalar, su ve toprak montaj duruşunda (saksı z = 0'da) */
function blenderPaketi() {
  if (!SON) return null;
  const { P, o, k, geo } = SON;
  const s = (a) => b64(stl([geoYap(a)], "sulamali saksi"));
  return {
    bilgi: {
      D: o.D, H: o.H, Hd: o.Hd, Rt: o.Rt, Rb: o.Rb, legH: o.legH, zSaksi: o.zSaksi, zIc: o.zIc, zSu: o.zSu, taban: o.A.taban, hp: o.hp, rf: o.rf, toprakZ: o.H - 13,
      acilar: o.acilar || [], suMl: k.suMl, renk: Object.fromEntries(Object.entries(P.renk).map(([q, r]) => [q, hex(r)])),
    },
    parca: { ...Object.fromEntries(Object.entries(geo).map(([ad, a]) => [ad, s(a)])), su: s(yuzNormal(k.su)), toprak: s(yuzNormal(k.toprak)) },
  };
}

// ---------------------------------------------------------------- HAZIR SAKSILAR
const paket = (desen, cap, boy, ayak, dis, ic, rAyak) => ({
  "sl-desen": desen, "sl-cap": cap, "sl-boy": boy, "sl-ayak": ayak, "sl-renk-dis": dis, "sl-renk-ic": ic, "sl-renk-ayak": rAyak,
});
const HAZIR = {
  adacayi: paket("fitil", 145, 130, "yok", "acikgri", "beyaz", "ahsap"),
  berberi: paket("berberi", 155, 150, "yok", "kirmizi", "beyaz", "ahsap"),
  ayakli: paket("fitil", 180, 160, "yuksek", "beyaz", "beyaz", "ahsap"),
  elmas: paket("elmas", 145, 135, "yok", "siyah", "beyaz", "siyah"),
  iskandinav: paket("duz", 140, 130, "alcak", "beyaz", "beyaz", "ahsap"),
  feslegen: paket("dalga", 115, 110, "yok", "sari", "beyaz", "beyaz"),
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    alanlariYaz(HAZIR[b.dataset.hazir] || {});
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
    S_.elleOynandi = false;
    kaba = false;
    S_.yenile?.();
  });
});

// ---------------------------------------------------------------- BAĞLA
let gecikme = 0;
let sonAyak = el("sl-ayak").value;
formBagla((t) => {
  // Boy ya da ayak değişince saksı kadrajda kalsın
  if (t?.id === "sl-ayak" && t.value !== sonAyak) { sonAyak = t.value; S_.elleOynandi = false; }
  if (t?.type === "range") { kaba = true; clearTimeout(ince); }
  clearTimeout(gecikme);
  gecikme = setTimeout(() => S_.yenile?.(), 60);
});
document.querySelector('[data-hazir="adacayi"]')?.classList.add("on");
geoHazir().then((m) => { w = m; S_.dongu(kur); });
