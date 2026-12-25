/* ==========================================================================
   Ejderha Başlı Lamba — arayüz (ortak akış: ../../_adjy/yontu-arac.js)

   Gece: ampuldeki nokta ışık gölgeyle ağızdan ve boyun yarıklarından odaya
   vurur; gözler ışığı geçiren ayrı parçalar olduğu için kendileri parlar.
   ========================================================================== */
import { yontuArac, RENK, GOZ_RENK, sec, sayi, clamp, f1 } from "../../_adjy/yontu-arac.js";
import { AMPUL, duyProfil } from "../../_adjy/lamba-ortak.js";

/**
 * Kütle ve süre: Anycubic Slicer Next, 0,2 mm, 2 çevre, %5 dolgu (kaide %10) dilimlerinden.
 * Büyük parçalarda kabuk payı (alan) + dolgu payı (hacim).
 */
function olcumHesap(son) {
  const H = son.hacim, A = (k) => (son.parca[k] ? son.parca[k].alan / 100 : 0), V = (k) => (H[k] || 0) / 1000;
  const yarimG = 0.1056 * A("yarim") + 0.0548 * V("yarim"), yarimS = 0.0045 * A("yarim") + 0.5;
  const kutleG = 2 * yarimG + 2 * V("boynuz") * 0.375 + (V("disU") + V("disA")) * 0.965 + 2 * V("goz") * 0.4 + 15.8 + V("kaide") * 0.279 + (V("levha") + V("yazi")) * 1.2;
  const sureSaat = 2 * yarimS + 2 * (0.115 + 0.0095 * V("boynuz")) + 0.43 + 0.36 + 0.76 + 0.0066 * V("kaide") + (son.parca.levha ? 0.08 : 0);
  return { kutleG, sureSaat };
}

function haleDokusu(THREE) {
  const t = document.createElement("canvas");
  t.width = t.height = 256;
  const c = t.getContext("2d"), g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,190,110,.55)");
  g.addColorStop(0.35, "rgba(255,160,80,.16)");
  g.addColorStop(1, "rgba(255,140,60,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  const d = new THREE.CanvasTexture(t);
  d.colorSpace = THREE.SRGBColorSpace;
  return d;
}

function sahne(S_, { THREE, mat, malzeme }) {
  const zemin = S_.sahne.getObjectByName("zemin");
  S_.renderer.toneMappingExposure = 1;
  const ek = new THREE.Group();
  ek.name = "duy-onizleme"; // basılmaz
  S_.sahne.add(ek);
  const duyMat = malzeme(0xf1eee6, { roughness: 0.35, side: THREE.DoubleSide }), kabloMat = malzeme(0x2c2b2a, { roughness: 0.6 });
  const ampulMat = new THREE.MeshStandardMaterial({ color: 0xfdfaf2, roughness: 0.25, emissive: 0xffd9a0, emissiveIntensity: 0, side: THREE.DoubleSide });
  const donelAg = (p, m) => { const g = new THREE.LatheGeometry(p.map(([r, z]) => new THREE.Vector2(r, z)), 64); g.rotateX(Math.PI / 2); return new THREE.Mesh(g, m); };
  let kurulu = false, ampul = null, duylar = [];

  const oda = new THREE.Mesh(new THREE.BoxGeometry(1700, 1700, 1300), new THREE.MeshStandardMaterial({ color: 0xb3a18d, roughness: 0.95, side: THREE.BackSide }));
  oda.name = "gece-golge";
  oda.userData.adjyOlcuHaric = true;
  oda.receiveShadow = true;
  oda.position.set(0, 0, 649.5);
  const lamba = new THREE.PointLight(0xffa552, 0, 0, 1.5);
  lamba.castShadow = true;
  lamba.shadow.mapSize.set(1024, 1024);
  lamba.shadow.camera.near = 20; // ampulün kendisi gölge düşürmesin
  lamba.shadow.camera.far = 2400;
  lamba.shadow.bias = -0.002;
  lamba.shadow.normalBias = 0.8;
  lamba.shadow.radius = 7;
  // Ağzın içi ve önü: dişler ve dil ışıkta seçilsin
  const agiz = new THREE.PointLight(0xff9a45, 0, 260, 1.4), hale = new THREE.Sprite(new THREE.SpriteMaterial({ map: haleDokusu(THREE), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
  hale.name = "hale-onizleme";
  hale.userData.adjyOlcuHaric = true;
  for (const o of [oda, lamba, agiz, hale]) { o.visible = false; S_.sahne.add(o); }

  function kurulunca(son) {
    const o = son.olcu;
    if (!kurulu) {
      kurulu = true;
      ampul = donelAg(AMPUL, ampulMat);
      const dp = duyProfil(o.plakaUst);
      duylar = [donelAg(dp.govde, duyMat), donelAg(dp.ust, duyMat), donelAg(dp.alt, duyMat)];
      const yol = [[0, 0, o.plakaUst - 40], [0, 0, 14], [0, 12, 4.2], [0, 26, 3.4], [0, o.kaideR + 6, 3.4], [8, o.kaideR + 50, 3.4], [60, o.kaideR + 120, 3.4], [180, o.kaideR + 150, 3.4]];
      const kablo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(yol.map((p) => new THREE.Vector3(...p)), false, "centripetal"), 200, 2.9, 14), kabloMat);
      kablo.castShadow = true;
      ek.add(ampul, ...duylar, kablo);
    }
    lamba.position.set(0, 0, o.ampulZ + 40);
    agiz.position.set(0, -(o.O[0] + 34 * o.s), o.agiz[2] + 6);
    hale.position.set(0, -o.agiz[0] - 10, o.agiz[2]);
    hale.scale.set(150 * o.s, 150 * o.s, 1);
    ampul.position.z = o.ampulZ;
  }
  let eski = null;
  function gorunum(ad, son) {
    const g = ad === "gece";
    ampul.position.z = son.olcu.ampulZ;
    const goz = mat("goz");
    goz.emissive.copy(goz.color);
    goz.emissiveIntensity = g ? 0.85 : 0.12;
    if (eski === g) return;
    eski = g;
    oda.visible = lamba.visible = agiz.visible = hale.visible = g;
    zemin.visible = !g;
    lamba.intensity = g ? 9000 : 0;
    agiz.intensity = g ? 420 : 0;
    ampulMat.emissiveIntensity = g ? 3 : 0;
    for (const o of S_.sahne.children) {
      if (!o.isLight || o === lamba || o === agiz) continue;
      if (o.userData.taban === undefined) o.userData.taban = o.intensity;
      o.intensity = o.userData.taban * (g ? (o.isHemisphereLight ? 0.8 : 0.32) : 1);
    }
    S_.sahne.background = g ? new THREE.Color(0x14110e) : null;
    S_.renderer.toneMapping = g ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    S_.sahne.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  }
  return { kurulunca, gorunum, renk: () => { const goz = mat("goz"); goz.emissive.copy(goz.color); } };
}

/** Geometrideki boy, ağız kapalıyken ulaşılacak yer; başın tepesi bunun bu kadarı (24–46° ortalaması) */
const TEPE = 0.945;

yontuArac({
  ek: "el", dosya: "EJDERHA_LAMBA",
  isci: new URL("./isci.js", import.meta.url),
  modul: async () => { const m = await import("./geometri.js"); return { kur: m.lambaKur, copSil: m.copSil, VARSAYILAN: m.VARSAYILAN }; },
  varsayilan: { pay: 0.25, aci: 15, h: 0.75 },
  bakis: [-0.82, -0.86, 0.22],
  oku(id) {
    const r = (k, l) => l[id(k).value] || Object.values(l)[0];
    const S = {
      boy: clamp(sayi("el-boy", 200), 194, 222) / TEPE, agiz: clamp(sayi("el-agiz", 36), 24, 46), yarik: id("yarik").value !== "yok",
      boynuz: sec("el-boynuz", ["uzun", "koc", "tac", "dal"]), boynuzBoy: clamp(sayi("el-boynuz-boy", 100), 70, 115),
      pul: sec("el-pul", ["pul", "zirh", "tas"]), yele: sec("el-yele", ["diken", "yelken", "yok"]), kaide: sec("el-kaide", ["tas", "yuvarlak"]),
    };
    const kaide = r("renk-kaide", RENK), boynuz = r("renk-boynuz", RENK);
    return { S, yazi: { metin: id("yazi").value, tip: id("tip").value }, renk: { govde: r("renk-govde", RENK), boynuz, goz: r("renk-goz", GOZ_RENK), kaide, levha: kaide, yazi: boynuz, ayak: kaide } };
  },
  alan(P, id) { id("tip-satir").hidden = !P.S.harf; },
  atolye: (id) => ({ pay: clamp(parseFloat(id("pay").value) || 0.25, 0.15, 0.4) }),
  malzeme: () => ({ goz: { roughness: 0.18 }, boynuz: { roughness: 0.42 } }),
  olcumHesap,
  olcuYazi: (s) => `${sayi("el-boy", 200) / 10} cm boy · ağız ${s.P.S.agiz}°`.replace(".", ","),
  tablo: (s) => [["Baş yüksekliği", `${sayi("el-boy", 200)} mm`], ["Kaide", `Ø${f1(2 * s.olcu.kaideR, 0)} mm`], ["Ampul çevresi boşluk", `${f1(s.olcu.ampulBosluk)} mm (C35)`], ["Devrilme açısı", `${f1(s.olcu.denge.aci, 0)}°`]],
  csv: (s) => [["Lamba_boyu_mm", sayi("el-boy", 200)], ["Agiz_acikligi", s.P.S.agiz], ["Boynuz", s.P.S.boynuz], ["Deri", s.P.S.pul], ["Yele", s.P.S.yele], ["Isim", s.P.yazi.metin], ["Duy", "E14, tam disli, govde 28 mm, iki bilezik"], ["Ampul", "E14 C35 LED mum, en cok 4 W"], ["Devrilme_acisi", s.olcu.denge.aci.toFixed(1)]],
  renkAdlari: [["govde", "Govde_rengi"], ["boynuz", "Boynuz_rengi"], ["goz", "Goz_rengi"], ["kaide", "Kaide_rengi"]],
  stl: [
    { id: "sol", ad: "Sol yarım", renk: "govde", parcalar: [["yarim"]] },
    { id: "sag", ad: "Sağ yarım", renk: "govde", parcalar: [["yarim", true]] },
    { id: "boynuz", ad: "Boynuzlar", renk: "boynuz", parcalar: [["boynuz"], ["boynuz", true]] },
    { id: "dis", ad: "Dişlikler", renk: "boynuz", parcalar: [["disU"], ["disA"]] },
    { id: "goz", ad: "Gözler", renk: "goz", parcalar: [["goz"], ["goz", true]] },
    { id: "kaide", ad: "Kaide", renk: "kaide", parcalar: [["kaide"]] },
    { id: "ayak", ad: "Duy ayağı", renk: "ayak", parcalar: [["ayak"], ["pim", false, 7]] },
    { id: "levha", ad: "İsim levhası", renk: "levha", parcalar: [["levha+yazi"]] },
  ],
  gorunumler: ["gunduz", "gece", "parca"],
  kay(son, o, n) {
    const s = son.olcu.s, y = n === 0 ? -1 : 1; // montajda önce sol (x < 0)
    return { yarim: [y * 62 * s, 0, 30], boynuz: [y * 100 * s, 15 * s, 60], goz: [y * 78 * s, -30 * s, 38], disU: [0, -62 * s, 62], disA: [0, -78 * s, 0], pim: [0, 0, 30], levha: [0, -34, -4], yazi: [0, -46, -4] }[o.kat] || [0, 0, 0];
  },
  sahne,
  ilk: "muhafiz",
  hazir: {
    muhafiz: { boy: 200, agiz: 36, yarik: "var", boynuz: "uzun", "boynuz-boy": 100, pul: "pul", yele: "diken", kaide: "tas", "renk-govde": "zumrut", "renk-boynuz": "kemik", "renk-goz": "kehribar", "renk-kaide": "antrasit" },
    ofke: { boy: 213, agiz: 46, yarik: "var", boynuz: "tac", "boynuz-boy": 105, pul: "zirh", yele: "yelken", kaide: "tas", "renk-govde": "bordo", "renk-boynuz": "kemik", "renk-goz": "kehribar", "renk-kaide": "siyah" },
    gece: { boy: 204, agiz: 40, yarik: "var", boynuz: "uzun", "boynuz-boy": 115, pul: "zirh", yele: "diken", kaide: "tas", "renk-govde": "siyah", "renk-boynuz": "acikgri", "renk-goz": "kizil", "renk-kaide": "antrasit" },
    buz: { boy: 204, agiz: 32, yarik: "var", boynuz: "dal", "boynuz-boy": 100, pul: "pul", yele: "yelken", kaide: "tas", "renk-govde": "mavi", "renk-boynuz": "beyaz", "renk-goz": "buz", "renk-kaide": "acikgri" },
    kadim: { boy: 200, agiz: 28, yarik: "yok", boynuz: "koc", "boynuz-boy": 110, pul: "tas", yele: "diken", kaide: "tas", "renk-govde": "acikgri", "renk-boynuz": "kemik", "renk-goz": "yesil", "renk-kaide": "antrasit" },
    hazine: { boy: 204, agiz: 38, yarik: "var", boynuz: "koc", "boynuz-boy": 115, pul: "zirh", yele: "diken", kaide: "yuvarlak", "renk-govde": "altin", "renk-boynuz": "kemik", "renk-goz": "kizil", "renk-kaide": "kahve" },
    buyucu: { boy: 200, agiz: 34, yarik: "var", boynuz: "tac", "boynuz-boy": 95, pul: "tas", yele: "yelken", kaide: "yuvarlak", "renk-govde": "mor", "renk-boynuz": "acikgri", "renk-goz": "mor", "renk-kaide": "siyah" },
    basucu: { boy: 194, agiz: 28, yarik: "yok", boynuz: "uzun", "boynuz-boy": 75, pul: "pul", yele: "yok", kaide: "yuvarlak", "renk-govde": "turkuaz", "renk-boynuz": "beyaz", "renk-goz": "kehribar", "renk-kaide": "lacivert" },
  },
});
