/* ==========================================================================
   MASA LAMBALARI — ortak sahne ve çıktılar (alev-lamba, ay-kureli-lamba)

   Geometri aracın kendi src/geometri.js'inde. Burada:
     - basılan parçalar montaj duruşunda "model" grubunda;
     - duy, ampul, kablo ve gece odası grubun dışında: basılmaz;
     - gece: ampuldeki nokta ışık yarıklardan odaya vurur, PLA'nın geçirdiği
       ışık dış yüzde gölgelendiriciyle eklenir;
     - STL baskı duruşunda.

   lambaArac(cfg) — cfg:
     ek        öğe kimliklerinin öneki ("av") ve window'daki adın kaynağı
     parcalar  [[anahtar, ad], …]   isikli: ışığı geçiren parçanın anahtarı
     isikGec   { taban, kalin }     geçen ışığın şiddeti, kalın yerdeki payı
     oku()     { S, A, renk: { parça: [ad, hex] } }
     kur(G, S, A) geometri; olcumHesap(h, olcu, S)
     alan(P)   ayar satırlarını göster/gizle
     tablo(son) / csv(son) satırlar; olcuYazi(son); not(son) uyarı metni
     kay       parçalar görünümünde kayma { parça: mm, ampul: mm, duy: mm }
     hazir     { ad: alan değerleri }, ilk: açılışta seçili olan
     dosya     dosya adı kökü (ALEV_LAMBA)
   ========================================================================== */
import {
  THREE, el, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi, formBagla, alanlariYaz, tabloYaz, sureYaz, clamp, sayi,
} from "./arac-ortak.js";
import { geoHazir, G } from "./geo.js";
import { AMPUL, duyProfil, copSil } from "./lamba-ortak.js";

export { THREE, el, clamp, sayi, sureYaz };

export const ISIK_RENK = {
  beyaz: ["Beyaz", "#f5f2ea"], krem: ["Krem", "#eddfc0"], sari: ["Sarı", "#f2c21a"], seftali: ["Şeftali", "#f3bb98"],
  pembe: ["Pudra pembe", "#efb3bd"], lavanta: ["Lavanta", "#c9bfe3"], mavi: ["Mavi", "#2a6fd6"], nane: ["Nane", "#bfdcc6"],
  kirmizi: ["Kırmızı", "#c8242b"], mor: ["Mor", "#6d4aa8"],
};
export const RENK = {
  beyaz: ["Beyaz", "#f3f1ea"], krem: ["Krem", "#e6d9bb"], kum: ["Kum", "#c8a283"], kahve: ["Kahve", "#6b4630"], toprak: ["Pişmiş toprak", "#c45a3a"],
  sari: ["Sarı", "#f2c21a"], turuncu: ["Turuncu", "#ee7a1f"], kirmizi: ["Kırmızı", "#c8242b"], pembe: ["Pembe", "#ef6fa5"], adacayi: ["Adaçayı", "#a3bb8e"],
  yesil: ["Yeşil", "#2f8f46"], mavi: ["Mavi", "#2a6fd6"], lacivert: ["Lacivert", "#1f2f5c"], acikgri: ["Açık gri", "#c4c7cb"], antrasit: ["Antrasit", "#4a4d52"], siyah: ["Siyah", "#1b1b1f"],
  mor: ["Mor", "#6d4aa8"],
};
export const f1 = (v, n = 1) => v.toFixed(n).replace(".", ",");
export const sec = (id, liste) => (liste.includes(el(id).value) ? el(id).value : liste[0]);

/** Manifold → üçgen çorbası; normaller 34°'den yumuşak kenarlarda ortalanır. kalinFn: köşe başına 0–1 */
export function agYap(m, kalinFn) {
  const M = m.getMesh(), np = M.numProp, V = M.vertProperties, T = M.triVerts;
  const n = T.length, nk = V.length / np, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), fn = new Float32Array(n), kal = new Float32Array(n);
  const kk = new Float32Array(nk);
  if (kalinFn) for (let i = 0; i < nk; i++) kk[i] = kalinFn(V[i * np], V[i * np + 1], V[i * np + 2]);
  const say = new Uint32Array(nk + 1);
  for (let i = 0; i < n; i++) {
    const v = T[i] * np;
    pos[i * 3] = V[v]; pos[i * 3 + 1] = V[v + 1]; pos[i * 3 + 2] = V[v + 2];
    kal[i] = kk[T[i]];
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
  g.setAttribute("kalin", new THREE.BufferAttribute(kal, 1));
  return g;
}

function haleDokusu() {
  const t = document.createElement("canvas");
  t.width = t.height = 256;
  const c = t.getContext("2d"), g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,190,120,.4)");
  g.addColorStop(0.4, "rgba(255,165,90,.13)");
  g.addColorStop(1, "rgba(255,150,70,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  const d = new THREE.CanvasTexture(t);
  d.colorSpace = THREE.SRGBColorSpace;
  return d;
}

export async function lambaArac(cfg) {
  if (VITRIN) document.documentElement.classList.add("yb-vitrin");
  const id = (s) => el(`${cfg.ek}-${s}`);
  const PARCA = cfg.parcalar.map(([k]) => k), PARCA_AD = Object.fromEntries(cfg.parcalar);

  // ------------------------------------------------------------- SAHNE
  const S_ = sahneKur({ tuval: id("tuval"), kutu: document.querySelector(".yb-sahne") });
  S_.bakis.set(...(cfg.bakis || [0.3, -0.95, 0.2]));
  S_.izgara.visible = false;
  S_.renderer.toneMappingExposure = 1;
  const zemin = S_.sahne.getObjectByName("zemin");

  const gece = { value: 0 }, isikYeri = { value: new THREE.Vector3(0, 0, 100) };
  const gec = { taban: 0.34, siddet: 1, kalin: 0.6, ...cfg.isikGec };
  const isikMat = malzeme(0xffffff, { roughness: 0.55 });
  isikMat.onBeforeCompile = (sh) => {
    sh.uniforms.uGece = gece;
    sh.uniforms.uIsik = isikYeri;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float kalin;\nvarying float vKalin;\nvarying vec3 vLP;\nvarying vec3 vLN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvKalin = kalin;\nvLP = (modelMatrix * vec4(position, 1.0)).xyz;\nvLN = mat3(modelMatrix) * normal;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vKalin;\nvarying vec3 vLP;\nvarying vec3 vLN;\nuniform float uGece;\nuniform vec3 uIsik;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        if (uGece > 0.0) {
          float top = 0.0, disa = 0.0;
          vec3 n = normalize(vLN);
          for (int i = -1; i <= 1; i++) {
            vec3 y = vLP - uIsik - vec3(0.0, 0.0, float(i) * 20.0);
            float d = length(y);
            float c = dot(y / d, n);
            disa = max(disa, c);
            top += max(0.0, c) * 5200.0 / (d * d + 1500.0);
          }
          // iç yüzden seken ışık + doğrudan gelen; kalın yerde sönük
          float g = smoothstep(-0.05, 0.2, disa) * (${gec.taban.toFixed(3)} + 0.95 * min(top / 3.0, 0.9)) * (1.0 - ${gec.kalin.toFixed(3)} * vKalin);
          totalEmissiveRadiance += uGece * g * pow(diffuseColor.rgb, vec3(1.35)) * vec3(1.0, 0.60, 0.28) * ${(1.55 * gec.siddet).toFixed(3)};
        }`);
  };
  const MAT = Object.fromEntries(PARCA.map((k) => [k, k === cfg.isikli ? isikMat : malzeme(0xffffff, { roughness: 0.55 })]));

  // Basılmayanlar
  const ek = new THREE.Group();
  ek.name = "duy-onizleme";
  S_.sahne.add(ek);
  const duyMat = malzeme(0xf1eee6, { roughness: 0.35, side: THREE.DoubleSide });
  const kabloMat = malzeme(0xe9e4d8, { roughness: 0.6 });
  const ampulMat = new THREE.MeshStandardMaterial({ color: 0xfdfaf2, roughness: 0.25, emissive: 0xffd9a0, emissiveIntensity: 0, side: THREE.DoubleSide });
  const donelAg = (profil, mat, ad) => {
    const g = new THREE.LatheGeometry(profil.map(([r, z]) => new THREE.Vector2(r, z)), 64);
    g.rotateX(Math.PI / 2); // Y → Z yukarı
    return ag(g, mat, ad);
  };
  const ampul = donelAg(AMPUL, ampulMat, "ampul-onizleme");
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
  // Işıklı yüzeyden süzülen: gölgesiz, zayıf; odaya ve kaideye vurur
  const suzulen = [0, 1, 2].map(() => new THREE.PointLight(0xffb469, 0, 0, 1.6));
  const hale = new THREE.Sprite(new THREE.SpriteMaterial({ map: haleDokusu(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }));
  for (const o of [lamba, hale, ...suzulen]) { o.visible = false; S_.sahne.add(o); }

  // ------------------------------------------------------------- MODEL
  let SON = null, imza = "", gorunum = "gunduz", olcuTazele = 0;

  function kur() {
    const P = cfg.oku(id);
    cfg.alan?.(P, id);
    for (const k of PARCA) MAT[k].color.set(P.renk[k][1]);
    S_.kirli = true;
    const yeni = JSON.stringify([P.S, P.A]);
    if (SON && yeni === imza) {
      SON.P = P;
      bilgiYaz();
      yayinla();
      return;
    }
    imza = yeni;
    const R = cfg.kur(G, P.S, P.A);
    const baski = {}, hacim = {}, montaj = {};
    for (const k of PARCA) {
      baski[k] = agYap(R.baski[k], k === cfg.isikli ? R.kalin : null);
      hacim[k] = R.baski[k].volume();
      montaj[k] = agYap(R.montaj[k], k === cfg.isikli ? (R.kalinMontaj || (R.kalin && ((x, y, z) => R.kalin(x, y, z - R.isikliZ)))) : null);
    }
    copSil();
    S_.modeliYaz(PARCA.map((k) => ag(montaj[k], MAT[k], k)));

    for (const m of ekAglar) { ek.remove(m); m.geometry.dispose(); }
    const o = R.olcu, dp = duyProfil(o.plakaUst);
    const [ux, uy] = o.kabloUcu || [0, 0];
    const yol = [[0, 0, o.plakaUst - 40], ...(o.kabloYolu || []), [ux, uy, 14], [ux, uy + 12, 4.2], [ux, uy + 26, 3.4], [ux, o.kaideR, 3.4], [6, o.kaideR + 50, 3.4], [60, o.kaideR + 130, 3.4], [190, o.kaideR + 170, 3.4]];
    const kablo = new THREE.CatmullRomCurve3(yol.map((p) => new THREE.Vector3(...p)), false, "centripetal");
    ekAglar = [donelAg(dp.govde, duyMat, "duy-onizleme"), donelAg(dp.ust, duyMat, "bilezik-onizleme"), donelAg(dp.alt, duyMat, "bilezik2-onizleme"),
      ag(new THREE.TubeGeometry(kablo, 220, 2.9, 14), kabloMat, "kablo-onizleme")];
    ek.add(...ekAglar);
    isikYeri.value.set(0, 0, o.ampulZ + 38);

    SON = { P, olcu: o, denge: R.denge, baski, hacim, olcum: cfg.olcumHesap(hacim, o, P.S), kutu: S_.kutu.clone() };
    const uyari = cfg.not?.(SON) || "", n = id("not");
    if (n) { n.hidden = !uyari; n.textContent = uyari; }
    yerlestir();
    bilgiYaz();
    yayinla();
  }

  function yayinla() {
    window.__ADJY_LAMBA = {
      hazir: true,
      olcum: { kutleG: SON.olcum.kutleG, sureSaat: SON.olcum.sureSaat },
      olcu: cfg.olcuYazi(SON),
      ek: cfg.ozet?.(SON) || [],
      durum: () => ({ ...SON.olcu, denge: SON.denge, hacim: SON.hacim, olcum: SON.olcum }),
      blender: blenderPaketi,
      gorunum: gorunumSec,
    };
  }

  // ------------------------------------------------------------- GÖRÜNÜM
  function yerlestir() {
    if (!SON) return;
    const o = SON.olcu, parca = gorunum === "parca";
    const kay = parca ? cfg.kay(SON) : {};
    for (const m of S_.model.children) m.position.z = kay[m.name] || 0;
    ampul.position.z = o.ampulZ + (kay.ampul || 0);
    ekAglar.forEach((m) => { m.position.z = m.name === "kablo-onizleme" ? 0 : kay.duy || 0; });
    S_.model.updateMatrixWorld(true);
    S_.kutu.setFromObject(S_.model);
    const boy = S_.kutu.max.z;
    if (parca && innerWidth < 760) S_.kutu.min.z -= 60;
    const zb = isikYeri.value.z;
    lamba.position.set(0, 0, zb);
    const w = (S_.kutu.max.x - S_.kutu.min.x) * 0.5;
    suzulen.forEach((l, i) => { const a = -Math.PI / 2 + (i * TAU3); l.position.set((w + 25) * Math.cos(a), (w + 25) * Math.sin(a), zb); });
    hale.position.set(0, 0, zb + 10);
    hale.scale.set(boy * 1.9, boy * 1.9, 1);
    S_.isik(S_.kutu);
    lamba.shadow.needsUpdate = true;
    // Alttaki görünüm düğmeleri ölçü yazılarını örtmesin: kadraj biraz aşağıdan ortalanır
    S_.kutu.min.z -= (parca ? 0.12 : innerWidth < 760 ? 0.34 : 0.2) * boy;
    if (!S_.elleOynandi) S_.ortala();
    S_.kirli = true;
    clearTimeout(olcuTazele); // ölçü çizgileri kutuyu 250 ms saklar
    olcuTazele = setTimeout(() => { S_.kirli = true; }, 320);
  }
  const TAU3 = (Math.PI * 2) / 3;

  function isikUygula() {
    const g = gorunum === "gece", gi = cfg.geceIsik || {};
    gece.value = g ? 1 : 0;
    oda.visible = lamba.visible = hale.visible = g;
    zemin.visible = !g;
    lamba.intensity = g ? gi.ampul ?? 15000 : 0;
    for (const l of suzulen) { l.visible = g; l.intensity = g ? gi.suzulen ?? 900 : 0; }
    ampulMat.emissiveIntensity = g ? 3 : 0;
    for (const o of S_.sahne.children) {
      if (!o.isLight || o === lamba || suzulen.includes(o)) continue;
      if (o.userData.taban === undefined) o.userData.taban = o.intensity;
      o.intensity = o.userData.taban * (g ? (o.isHemisphereLight ? 0.24 : 0) : 1);
    }
    S_.sahne.background = g ? new THREE.Color(0x14110e) : null;
    S_.renderer.toneMapping = g ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    S_.sahne.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
    S_.kirli = true;
  }
  const GOR = ["gunduz", "gece", "parca"];
  function gorunumSec(g) {
    gorunum = g;
    for (const k of GOR) id(`gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
    S_.elleOynandi = false;
    isikUygula();
    yerlestir();
  }
  for (const k of GOR) id(`gor-${k}`).addEventListener("click", () => gorunumSec(k));

  // ------------------------------------------------------------- BİLGİ VE ÇIKTI
  function bilgiYaz() {
    const { olcum, olcu: o, denge: d } = SON;
    id("olcu-yazi").textContent = cfg.olcuYazi(SON);
    tabloYaz(id("tablo"), [
      ["Lamba", cfg.olcuYazi(SON)], ...cfg.tablo(SON),
      ["Ampul çevresi boşluk", `${f1(o.ampulBosluk)} mm (C35)`],
      ["Devrilme açısı", `${f1(d.aci, 0)}° · ağırlık merkezi ${f1(d.z, 0)} mm`],
      ["Filament (PLA)", `${f1(olcum.kutleG)} g`],
      ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
    ]);
  }
  const parcaAdi = (k) => `${cfg.dosya}_${dosyaAdi(PARCA_AD[k])}_${dosyaAdi(SON.P.renk[k][0])}`;
  for (const k of PARCA) {
    id(`stl-${k}`).addEventListener("click", () => {
      if (SON) indir(stl([SON.baski[k]], parcaAdi(k)), `${parcaAdi(k)}.stl`, "model/stl");
    });
  }
  id("csv").addEventListener("click", () => {
    if (!SON) return;
    const { P, olcum, olcu: o, denge: d } = SON;
    indir(csv([
      ["Alan", "Deger"], ["Lamba", cfg.olcuYazi(SON)], ...cfg.csv(SON), ...PARCA.map((k) => [`${PARCA_AD[k]}_rengi`, P.renk[k][0]]),
      ["Ampul_boslugu_mm", o.ampulBosluk.toFixed(1)], ["Devrilme_acisi", d.aci.toFixed(1)], ["Duy", "E14, tam disli, govde 28 mm, iki bilezik"], ["Ampul", "E14 C35 LED mum, en cok 6 W"],
      ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
    ]), `${cfg.dosya}_bilgi.csv`, "text/csv;charset=utf-8");
  });

  /** Blender için: basılan parçalar montaj duruşunda, duy, bilezikler ve ampul; STL'ler base64 */
  function blenderPaketi() {
    if (!SON) return null;
    const b64 = (g) => {
      const u = new Uint8Array(stl([g], cfg.dosya));
      let s = "";
      for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      return btoa(s);
    };
    const duy = {}, basilan = {};
    for (const m of ekAglar) if (m.name !== "kablo-onizleme") duy[m.name.split("-")[0].replace("duy", "soket")] = b64(m.geometry);
    for (const m of S_.model.children) basilan[m.name] = b64(m.geometry);
    return {
      bilgi: { ...SON.olcu, renk: Object.fromEntries(PARCA.map((k) => [k, SON.P.renk[k][1]])) },
      stl: { ...basilan, ampul: b64(ampul.geometry), ...duy },
    };
  }

  // ------------------------------------------------------------- HAZIR LAMBALAR
  document.querySelectorAll("[data-hazir]").forEach((b) => {
    b.addEventListener("click", () => {
      const d = cfg.hazir[b.dataset.hazir] || {};
      alanlariYaz(Object.fromEntries(Object.entries(d).map(([k, v]) => [`${cfg.ek}-${k}`, v])));
      document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
      S_.elleOynandi = false;
      S_.yenile?.();
    });
  });
  let gecikme = null;
  formBagla(() => {
    clearTimeout(gecikme);
    gecikme = setTimeout(() => S_.yenile?.(), 90);
  });
  document.querySelector(`[data-hazir="${cfg.ilk}"]`)?.classList.add("on");
  await geoHazir();
  S_.dongu(kur);
  return S_;
}
