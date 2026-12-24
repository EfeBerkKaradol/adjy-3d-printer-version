/* ==========================================================================
   MODÜLER ŞARAP RAFI — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te. Burada:
     - modüller montajlı duruşta "model" grubunda (köprü bunu ölçer ve basar);
     - şişeler ve "Modüller" (ayrık) görünümü bu grubun dışında: basılmaz,
       ağırlığa ve fiyata girmez;
     - yazı tuvale çizilip kontura çevrilir, isimliğe 0,6 mm gömülür (ayrı renk);
     - 2B yerleşim kancası, atölye tablosu, STL/CSV, Blender dışa aktarımı.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi,
  formBagla, alanlariYaz, tabloYaz, sureYaz, maske,
} from "../../_adjy/arac-ortak.js";
import { alanKonturu, alfaOku, FILAMENT_HEX, FILAMENT_AD } from "../../_adjy/foto-ortak.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { geoHazir, G } from "../../_adjy/geo.js";
import {
  SISELER, DOKULAR, KULP_EN_COK, YOGUNLUK, ayarlariDuzenle, modulKur, modulTarifleri, siseProfili, siseMerkezi, siseYerleri, denge,
} from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const EK_RENK = [
  ["krem", "Krem", "#e6d9bb"], ["toprak", "Pişmiş toprak", "#c45a3a"], ["adacayi", "Adaçayı", "#a3bb8e"],
  ["altin", "Altın", "#c9a03c"], ["bordo", "Bordo", "#8a1c34"],
];
const RENK_HEX = { ...FILAMENT_HEX, ...Object.fromEntries(EK_RENK.map(([k, , h]) => [k, h])) };
const RENK_AD = { ...FILAMENT_AD, ...Object.fromEntries(EK_RENK.map(([k, a]) => [k, a])) };
const YAZI_TIPI = {
  klasik: { aile: '"SR Cormorant"', agirlik: 700, ad: "Klasik" },
  susli: { aile: '"SR Cinzel"', agirlik: 700, ad: "Süslü" },
  daktilo: { aile: '"SR Zilla"', agirlik: 700, ad: "Daktilo" },
  modern: { aile: '"SR Poppins"', agirlik: 700, ad: "Modern" },
  dar: { aile: '"SR Bebas"', agirlik: 400, ad: "Dar" },
};
const fontu = (tip, boy) => `${tip.agirlik} ${boy}px ${tip.aile}, "Geist", sans-serif`;
const f1 = (v, n = 1) => v.toFixed(n).replace(".", ",");

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const renk = (id, yedek) => (RENK_HEX[el(id).value] ? el(id).value : yedek);
  return {
    sise: SISELER[el("sr-sise").value] ? el("sr-sise").value : "bordo",
    adet: sayi("sr-adet", 3),
    dizilim: el("sr-dizilim").value === "kule" ? "kule" : "petek",
    doku: DOKULAR[el("sr-doku").value] ? el("sr-doku").value : "oluklu",
    derinlik: sayi("sr-derinlik", 90),
    kulp: el("sr-kulp").checked,
    yazi: el("sr-yazi").value.trim().slice(0, 24),
    tip: YAZI_TIPI[el("sr-tip").value] ? el("sr-tip").value : "klasik",
    yaziBoy: clamp(sayi("sr-yazi-boy", 13), 5, 24),
    yaziX: sayi("sr-yazi-x", 0),
    yaziY: sayi("sr-yazi-y", 0),
    renkler: [1, 2, 3, 4, 5].map((i) => renk(`sr-renk-${i}`, "krem")),
    renkYazi: renk("sr-renk-yazi", "siyah"),
    et: sayi("sr-et", 2.6), pay: sayi("sr-pay", 0.3), oluk: sayi("sr-oluk", 1.6),
  };
}

// ---------------------------------------------------------------- YAZI
const olcer = document.createElement("canvas").getContext("2d");
let yaziBellek = { anahtar: "", sonuc: null };
/** Yazının konturu (mm, büyük harf ortası y = 0), sığmıyorsa genişliğe küçülür */
function yaziKontur(metin, tipAd, boy, enCok) {
  if (!metin) return null;
  // Küçük büyük harfli yazı tipinde i noktasız basılıyor: nokta ayrıca eklenir
  if (tipAd === "klasik") metin = metin.replace(/i/g, "i\u0307");
  const anahtar = [metin, tipAd, boy, enCok.toFixed(1)].join("|");
  if (yaziBellek.anahtar === anahtar) return yaziBellek.sonuc;
  const tip = YAZI_TIPI[tipAd];
  olcer.font = fontu(tip, boy);
  const gen0 = olcer.measureText(metin).width;
  if (gen0 > enCok) boy *= enCok / gen0;
  const font = fontu(tip, boy);
  olcer.font = font;
  const capH = olcer.measureText("H").actualBoundingBoxAscent || boy * 0.7;
  const m = maske(Math.min(gen0, enCok) + boy, boy * 2.4, clamp(200 / boy, 8, 24), (c) => {
    c.scale(1, -1);
    c.font = font;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillText(metin, 0, capH / 2);
    // İnce serifler 0,4 mm memeyle çıkabilsin
    c.lineJoin = "round";
    c.lineWidth = 0.35;
    c.strokeText(metin, 0, capH / 2);
  });
  const dong = alanKonturu(alfaOku(m), m.w, m.h, m.pxMm, 0.03, 0.15).map((d) => d.map((p) => [p.x, p.y]));
  let sonuc = null;
  if (dong.length) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const d of dong) for (const [x, y] of d) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    sonuc = { dong, x0, x1, y0, y1 };
  }
  yaziBellek = { anahtar, sonuc };
  return sonuc;
}

// ---------------------------------------------------------------- SAHNE
await geoHazir();
if (document.fonts) {
  const yukle = Object.values(YAZI_TIPI).map((t) => document.fonts.load(`${t.agirlik} 40px ${t.aile}`, "ĞğŞşİıÖöÜüÇç&2027"));
  await Promise.race([Promise.allSettled(yukle), new Promise((r) => setTimeout(r, 4000))]);
}
const S_ = sahneKur({ tuval: el("sr-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.5, -1, 0.34);
const matlar = [0, 1, 2, 3, 4].map(() => malzeme(0xe6d9bb, { roughness: 0.5 }));
const matYazi = malzeme(0x1b1b1f, { roughness: 0.55 });

// Baskı koordinatı (x aynalı, z derinlik) → raf (x sağa, y arkaya, z yukarı)
const DIK = new THREE.Matrix4().set(-1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1);
const siseGrup = new THREE.Group(); siseGrup.name = "sise-onizleme";
const ayrikGrup = new THREE.Group(); ayrikGrup.name = "ayrik-onizleme"; ayrikGrup.visible = false;
S_.sahne.add(siseGrup, ayrikGrup);
let gorunum = "dolu";

// Şişe: koyu cam yansısı için küçük bir oda ortamı (yalnız şişe malzemelerinde)
const pmrem = new THREE.PMREMGenerator(S_.renderer);
const ortam = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();
const cam = (renk) => new THREE.MeshPhysicalMaterial({ color: renk, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMap: ortam, envMapIntensity: 0.9 });
const CAM = { bordo: cam(0x14261a), burgonya: cam(0x2c3315), sampanya: cam(0x12301f) };
const KAPSUL = {
  bordo: new THREE.MeshStandardMaterial({ color: 0x5d1424, roughness: 0.38, envMap: ortam, envMapIntensity: 0.5 }),
  burgonya: new THREE.MeshStandardMaterial({ color: 0x23211f, roughness: 0.4, envMap: ortam, envMapIntensity: 0.5 }),
  sampanya: new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.3, envMap: ortam, envMapIntensity: 0.7 }),
};
function etiketDokusu() {
  const t = document.createElement("canvas");
  t.width = 1024; t.height = 512;
  const c = t.getContext("2d");
  c.fillStyle = "#f2ecdd"; c.fillRect(0, 0, 1024, 512);
  c.strokeStyle = "#8c7a55"; c.lineWidth = 6; c.strokeRect(26, 26, 972, 460);
  c.fillStyle = "#2a2622"; c.textAlign = "center";
  c.font = '700 190px "SR Cormorant", serif'; c.fillText("ADJY", 512, 320);
  const d = new THREE.CanvasTexture(t);
  d.colorSpace = THREE.SRGBColorSpace;
  return d;
}
const matEtiket = new THREE.MeshStandardMaterial({ map: etiketDokusu(), roughness: 0.85 });
const siseGeo = {};
/** Şişe grubu: ekseni z, dibi z = 0 */
function sise(tip) {
  if (!siseGeo[tip]) {
    const n = siseProfili(tip), r = SISELER[tip].cap / 2, L = SISELER[tip].boy;
    const kes = L - (tip === "sampanya" ? 88 : 58);
    const boyun = (q) => { for (let i = 1; i < n.length; i++) if (n[i][1] >= q && n[i][1] > n[i - 1][1]) return n[i - 1][0] + ((n[i][0] - n[i - 1][0]) * (q - n[i - 1][1])) / (n[i][1] - n[i - 1][1]); return 0; };
    const lathe = (l) => new THREE.LatheGeometry(l.map(([a, b]) => new THREE.Vector2(a, b)), 56).rotateX(Math.PI / 2);
    const govde = lathe(n);
    const kapsul = lathe([[boyun(kes) + 0.1, kes], ...Array.from({ length: 6 }, (_, i) => kes + ((L - 50 - kes) * (i + 1)) / 7).map((q) => [boyun(q) + 0.35, q]), ...n.filter((q) => q[1] > L - 50 && q[1] > kes).map(([a, b]) => [a ? a + 0.35 : 0, b + (a ? 0 : 0.3)])]);
    const etiket = new THREE.CylinderGeometry(r + 0.25, r + 0.25, 74, 40, 1, true, -1.15, 2.3).rotateX(Math.PI / 2).translate(0, 0, tip === "bordo" ? 100 : 78);
    siseGeo[tip] = { govde, kapsul, etiket };
  }
  const g = new THREE.Group();
  for (const [ad, mat] of [["govde", CAM[tip]], ["kapsul", KAPSUL[tip]], ["etiket", matEtiket]]) {
    const me = new THREE.Mesh(siseGeo[tip][ad], mat);
    me.castShadow = ad === "govde"; me.receiveShadow = true;
    g.add(me);
  }
  return g;
}

// ---------------------------------------------------------------- MODEL
/** Kurulmuş modüller: aynı biçim yeniden kurulmaz (renk, görünüm, şişe sayısı) */
const bellek = new Map();
let SON = null;
function modulAl(A, tarif, yaziAnahtar) {
  const anahtar = JSON.stringify([A.S.yuva, A.e, A.t, A.D, A.c, A.doku, A.ayakPay, A.plaket, A.kulp, { ...tarif, yazi: tarif.taban ? yaziAnahtar : "" }]);
  if (bellek.has(anahtar)) {
    const v = bellek.get(anahtar);
    bellek.delete(anahtar); bellek.set(anahtar, v); // en son kullanılan sona
    return v;
  }
  const m = modulKur(A, tarif);
  const geo = (man) => {
    const ham = G.geometri(THREE, man);
    const g = toCreasedNormals(ham, Math.PI / 5);
    ham.dispose();
    return g;
  };
  const v = { ...m, geo: geo(m.man), yaziGeo: m.yazi ? geo(m.yazi) : null, denetim: G.denetle(m.man) };
  bellek.set(anahtar, v);
  if (bellek.size > 24) {
    const [ilk, eski] = bellek.entries().next().value;
    bellek.delete(ilk);
    eski.man.delete(); eski.yazi?.delete(); eski.geo.dispose(); eski.yaziGeo?.dispose();
  }
  return v;
}

/** Yerel profil (0, 0) → rafta (cx, y); derinlik ortalı değil: ön yüz y = 0 */
const yerMat = (x, z, y = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(DIK);
function modulAglari(m, i, mat) {
  const l = [ag(m.geo, matlar[i], `modul-${i + 1}`)];
  if (m.yaziGeo) l.push(ag(m.yaziGeo, matYazi, "yazi"));
  for (const o of l) { o.matrixAutoUpdate = false; o.matrix.copy(mat); o.userData.rol = o.name; }
  return l;
}

function kur() {
  const P = oku();
  const A = ayarlariDuzenle({ ...P, yaziVar: !!P.yazi });
  const enCok = A.plaketW - 12;
  const yk = yaziKontur(P.yazi, P.tip, P.yaziBoy, enCok);
  const yazi = yk ? yk.dong.map((d) => d.map(([x, y]) => [x + P.yaziX, y + P.yaziY])) : null;
  const tarifler = modulTarifleri(A, yazi);
  const moduller = tarifler.map((t) => modulAl(A, t, [P.yazi, P.tip, P.yaziBoy, P.yaziX, P.yaziY, enCok].join("|")));

  matlar.forEach((m, i) => m.color.set(RENK_HEX[P.renkler[i]]));
  matYazi.color.set(RENK_HEX[P.renkYazi]);
  // modeliYaz eski ağların geometrisini atar; önbellektekiler yeniden yüklenir (dispose yalnız GPU kopyasını siler)
  const aglar = moduller.flatMap((m, i) => modulAglari(m, i, yerMat(A.satirlar[i].cx, A.satirlar[i].y)));
  S_.modeliYaz(aglar);

  const kutle = moduller.map((m) => (m.plastik / 1000) * YOGUNLUK + (m.yazi ? 3 : 0));
  const kutleG = kutle.reduce((a, v) => a + v, 0);
  // 8 mm³/sn akış; modül başına ısınma ve ilk katman, yazıda iki filament değişimi
  const sureSaat = kutleG / 35.7 + 0.12 * moduller.length + (yazi ? 0.15 : 0);
  const b = S_.kutu;
  SON = {
    P, A, tarifler, moduller, kutle, olcum: { kutleG, sureSaat }, yk, dg: denge(A, kutle),
    boyut: [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z],
  };
  siseleriKur();
  gorunumKur();
  bilgiYaz();
  if (!S_.elleOynandi) S_.ortala();
  yayinla();
}

/** Köprünün ve testlerin okuduğu durum */
function yayinla() {
  window.__ADJY_SR = {
    hazir: true,
    olcum: SON.olcum,
    olcu: olcuYazi(),
    yerlesim: yerlesimBilgisi,
    durum: durumOku,
    blender: blenderPaketi,
  };
}
function olcuYazi() {
  const { A, boyut } = SON;
  return `${A.adet} şişe, ${A.liste.length} modül · ${(boyut[0] / 10).toFixed(0)} × ${(A.D / 10).toFixed(0)} × ${(boyut[2] / 10).toFixed(0)} cm`;
}
function yerlesimBilgisi() {
  if (!SON) return null;
  const { A, P, yk } = SON;
  return {
    w: A.plaketW, h: A.plaketH, guvenli: { w: A.plaketW - 6, h: A.plaketH - 4 },
    kutu: yk ? { cx: P.yaziX + (yk.x0 + yk.x1) / 2, cy: P.yaziY + (yk.y0 + yk.y1) / 2, w: yk.x1 - yk.x0, h: yk.y1 - yk.y0 } : null,
  };
}

// ---------------------------------------------------------------- GÖRÜNÜMLER
function siseleriKur() {
  for (const c of [...siseGrup.children]) siseGrup.remove(c);
  const { A } = SON;
  const mz = siseMerkezi(A.sise);
  siseYerleri(A).forEach((q, i) => {
    // Yazı varken alt sıra boş çizilir: şişe boyunları isimliği kapatmasın
    if (SON.P.yazi && i < A.liste[0]) return;
    const g = sise(A.sise);
    // Ağırlık merkezi rafın ortasında, boyun öne; etiket hafif dönük dursun
    g.rotation.set(Math.PI / 2, 0, 0);
    const kap = new THREE.Group();
    g.rotation.z = 0;
    kap.add(g);
    g.children.forEach((c) => { c.rotation.z = ((i * 37) % 17 - 8) * 0.012; });
    kap.position.set(q.x, A.D / 2 + mz, q.y);
    siseGrup.add(kap);
  });
  siseGrup.updateMatrixWorld(true);
}
/** Ayrık görünüm: modüller yan yana, kilit dilleri görünsün diye aralıklı yükselir */
function gorunumKur() {
  for (const c of [...ayrikGrup.children]) ayrikGrup.remove(c);
  const { A, moduller } = SON;
  if (gorunum === "ayrik") {
    moduller.forEach((m, i) => modulAglari(m, i, yerMat(A.satirlar[i].cx, A.satirlar[i].y + i * 46)).forEach((o) => ayrikGrup.add(o)));
    ayrikGrup.updateMatrixWorld(true);
  }
  S_.model.visible = gorunum !== "ayrik";
  siseGrup.visible = gorunum === "dolu";
  ayrikGrup.visible = gorunum === "ayrik";
  S_.kutu.setFromObject(gorunum === "ayrik" ? ayrikGrup : S_.model);
  if (gorunum === "dolu") S_.kutu.expandByObject(siseGrup);
  S_.isik(S_.kutu);
  S_.kirli = true;
}
function gorunumSec(g) {
  gorunum = g;
  for (const k of ["dolu", "bos", "ayrik"]) el(`sr-gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
  if (!SON) return;
  gorunumKur();
  S_.elleOynandi = false;
  S_.ortala();
}
for (const k of ["dolu", "bos", "ayrik"]) el(`sr-gor-${k}`).addEventListener("click", () => gorunumSec(k));

// ---------------------------------------------------------------- BİLGİ
function bilgiYaz() {
  const { P, A, moduller, olcum, dg, boyut } = SON;
  el("sr-olcu-yazi").textContent = olcuYazi();
  const goster = (id, var_) => { el(id).hidden = !var_; };
  goster("sr-dizilim-satir", P.adet >= 5);
  const n1 = el("sr-dizilim-not");
  n1.hidden = !(P.dizilim === "petek" && !A.ucluOldu);
  n1.textContent = `${A.S.ad} şişesinde sıralar ikişerli dizilir.`;
  const n2 = el("sr-derinlik-not");
  n2.hidden = P.derinlik >= A.enAzD;
  n2.textContent = `Bu yükseklikte raf devrilmesin diye derinlik ${A.D} mm.`;
  goster("sr-kulp-satir", P.adet <= KULP_EN_COK);
  goster("sr-tip-satir", !!P.yazi);
  goster("sr-yazi-ince", !!P.yazi);
  for (let i = 2; i <= 5; i++) goster(`sr-renk-${i}-satir`, i <= moduller.length);
  goster("sr-renk-yazi-satir", !!P.yazi);
  el("sr-hepsi").hidden = moduller.length < 2;
  for (let i = 1; i <= 5; i++) el(`sr-stl-${i}`).hidden = i > moduller.length;
  el("sr-stl-yazi").hidden = !moduller[0].yazi;

  const kap = moduller.every((m) => m.denetim.kapali && m.denetim.kabuk === 1);
  tabloYaz(el("sr-tablo"), [
    ["Raf", boyut.map((v) => f1(v, 0)).join(" × ") + " mm"],
    ["Sıralar (alttan)", A.liste.join(" + ")],
    ["Yuva / adım", `Ø${f1(A.S.yuva, 0)} / ${f1(A.p)} mm`],
    ["Et / oluk / pay", `${f1(A.t)} / ${f1(A.e)} / ${f1(A.c, 2)} mm`],
    ["Kilit stroku", `${f1(A.s)} mm: arkadan indir, öne it`],
    ["Tabladaki açı", moduller.map((m) => `${m.tablaAci}°`).join(", ")],
    ["Ağ denetimi", kap ? "kapalı, modül başına 1 kabuk" : "SORUNLU"],
    ["Dolu ağırlık merkezi", `yana ${f1(dg.x)} mm, yükseklik ${f1(dg.z, 0)} mm`],
    ["Taban payı", `${f1(dg.yanPay)} mm (yana ${f1(dg.yanAci, 0)}°, öne ${f1(dg.onAci, 0)}°)`],
    ["Filament (PLA)", `${f1(olcum.kutleG, 0)} g`],
    ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
const onEk = () => `SARAP_RAFI_${SON.A.sise}_${SON.A.adet}li${SON.P.yazi ? "_" + dosyaAdi(SON.P.yazi) : ""}`;
/** Baskı duruşu: ön yüz tablada; üçlü modül tablaya çapraz. Yazı aynı dönüşte. */
function baskiGeo(m, geo) {
  return geo.clone().applyMatrix4(new THREE.Matrix4().makeRotationZ((-m.tablaAci * Math.PI) / 180));
}
for (let i = 1; i <= 5; i++) {
  el(`sr-stl-${i}`).addEventListener("click", () => {
    const m = SON?.moduller[i - 1];
    if (m) indir(stl([baskiGeo(m, m.geo)], `${onEk()} modul ${i}`), `${onEk()}_modul-${i}.stl`, "model/stl");
  });
}
el("sr-stl-yazi").addEventListener("click", () => {
  const m = SON?.moduller[0];
  if (m?.yaziGeo) indir(stl([baskiGeo(m, m.yaziGeo)], `${onEk()} yazi`), `${onEk()}_yazi.stl`, "model/stl");
});
el("sr-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, A, olcum, dg, boyut, kutle } = SON;
  indir(csv([
    ["Alan", "Deger"], ["Sise", A.S.ad], ["Sise_sayisi", A.adet], ["Siralar_alttan", A.liste.join("+")],
    ["Raf_mm", boyut.map((v) => v.toFixed(0)).join(" x ")], ["Derinlik_mm", A.D], ["Doku", DOKULAR[A.doku]], ["Kulp", A.kulp ? "var" : "yok"],
    ["Yazi", P.yazi || "-"], ["Yazi_tipi", P.yazi ? YAZI_TIPI[P.tip].ad : "-"], ["Yazi_rengi", P.yazi ? RENK_AD[P.renkYazi] : "-"],
    ...kutle.map((g, i) => [`Modul_${i + 1}`, `${A.liste[i]} yuva, ${RENK_AD[P.renkler[i]]}, ${g.toFixed(0)} g`]),
    ["Et_mm", A.t.toFixed(2)], ["Kilit_payi_mm", A.c], ["Kilit_stroku_mm", A.s.toFixed(1)],
    ["Taban_payi_mm", dg.yanPay.toFixed(1)], ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
  ]), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

/** Atölye ve test: ölçü, denetim, çakışma (montajlı ve kilide girerken) */
function durumOku({ carpisma = true } = {}) {
  if (!SON) return null;
  const { A, moduller, dg, tarifler } = SON;
  const basilan = moduller.map((m) => {
    const d = m.man.rotate([0, 0, -m.tablaAci]), b = d.boundingBox();
    d.delete();
    return [0, 1, 2].map((i) => b.max[i] - b.min[i]);
  });
  const sonuc = {
    liste: A.liste, D: A.D, p: A.p, h: A.h, s: A.s, basilan, denge: dg, satirlar: A.satirlar, ayakYari: A.ayakYari,
    kutle: SON.kutle, ucgen: moduller.map((m) => m.denetim.ucgen), denetim: moduller.map((m) => m.denetim), diller: tarifler.map((t) => t.diller),
    yaziDenetim: moduller[0].yazi ? G.denetle(moduller[0].yazi) : null,
    olcum: SON.olcum, boyut: SON.boyut,
  };
  if (carpisma) {
    // Baskı koordinatında: x aynalı, y yukarı, z derinlik
    const yer = (i, dz = 0, dy = 0) => moduller[i].man.translate([-A.satirlar[i].cx, A.satirlar[i].y + dy, dz]);
    const kesisim = (a, b) => { const k = a.intersect(b), v = k.volume(); k.delete(); return v; };
    sonuc.carpisma = [];
    for (let i = 1; i < moduller.length; i++) {
      const a = yer(i - 1), kilitli = yer(i), v = { kilitli: kesisim(a, kilitli) };
      // İniş: s kadar arkada, yukarıdan; eşik 0,25 mm geçme
      const ac = yer(i, A.s, 0.35), inis = [2, 5, 9].map((q) => { const t = yer(i, A.s, q), w = kesisim(a, t); t.delete(); return w; });
      v.acik = kesisim(a, ac); v.inis = inis;
      // Kilit gerçekten tutuyor mu: yukarı, sağa, sola, öne 1,5 mm zorla
      const it = (dx, dy, dz) => { const t = kilitli.translate([dx, dy, dz]), w = kesisim(a, t); t.delete(); return w; };
      v.yukari = it(0, 1.5, 0); v.sag = it(1.5, 0, 0); v.sol = it(-1.5, 0, 0); v.one = it(0, 0, -1.5); v.arkaya = it(0, 0, 1.2);
      a.delete(); kilitli.delete(); ac.delete();
      sonuc.carpisma.push(v);
    }
    if (moduller.length > 2) {
      const a = yer(0), b = yer(2);
      sonuc.birAtla = kesisim(a, b); a.delete(); b.delete();
    }
    if (moduller[0].yazi) sonuc.yaziCakisma = kesisim(moduller[0].man, moduller[0].yazi);
    // Şişe yuvaya girer mi: her şişe silindiri rafla kesişmesin
    const yv = siseYerleri(A);
    sonuc.siseCakisma = yv.map((q) => {
      const c = G.M.cylinder(A.D + 40, A.S.cap / 2, A.S.cap / 2, 128).translate([-q.x, q.y, -20]);
      const w = moduller.map((_, i) => { const t = yer(i), x = kesisim(t, c); t.delete(); return x; }).reduce((x, y) => x + y, 0);
      c.delete();
      return w;
    });
  }
  return sonuc;
}

/** Blender için: modüller (yerel, dik duruşta: x sağa, y arkaya, z yukarı) ve yerleşim */
function blenderPaketi() {
  const { A, P, moduller } = SON;
  const b64 = (geo) => {
    const g = geo.clone().applyMatrix4(DIK), u = new Uint8Array(stl([g], "modul"));
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  return {
    moduller: moduller.map((m) => b64(m.geo)), yazi: moduller[0].yaziGeo ? b64(moduller[0].yaziGeo) : null,
    bilgi: {
      D: A.D, s: A.s, h: A.h, p: A.p, Ro: A.Ro, Y0: A.Y0, liste: A.liste, satirlar: A.satirlar, boyut: SON.boyut, ayakYari: A.ayakYari,
      renkler: P.renkler.slice(0, moduller.length).map((r) => RENK_HEX[r]), renkYazi: RENK_HEX[P.renkYazi],
      sise: { tip: A.sise, profil: siseProfili(A.sise), cap: A.S.cap, boy: A.S.boy, merkez: siseMerkezi(A.sise), yerler: siseYerleri(A) },
    },
  };
}

// ---------------------------------------------------------------- HAZIR RAFLAR
const ORNEK_YAZI = "ELİF & MERT";
const TEMEL = { "sr-sise": "bordo", "sr-dizilim": "petek", "sr-doku": "oluklu", "sr-derinlik": 90, "sr-kulp": true };
const renkler = (...l) => Object.fromEntries(l.map((r, i) => [`sr-renk-${i + 1}`, r]));
const HAZIR = {
  uclu: { ...TEMEL, "sr-adet": 3, ...renkler("toprak", "krem"), "sr-renk-yazi": "siyah" },
  altili: { ...TEMEL, "sr-adet": 6, ...renkler("adacayi", "adacayi", "krem"), "sr-renk-yazi": "siyah" },
  dokuzlu: { ...TEMEL, "sr-adet": 9, "sr-dizilim": "kule", "sr-doku": "dalgali", "sr-derinlik": 95, ...renkler("bordo", "kirmizi", "toprak", "altin", "krem"), "sr-renk-yazi": "krem" },
  sampanya: { ...TEMEL, "sr-sise": "sampanya", "sr-adet": 2, "sr-doku": "elmas", ...renkler("altin"), "sr-renk-yazi": "siyah" },
  isimli: { ...TEMEL, "sr-adet": 4, ...renkler("krem", "krem"), "sr-renk-yazi": "bordo", yazi: ORNEK_YAZI },
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    const { yazi = "", ...alan } = HAZIR[b.dataset.hazir] || {};
    // Müşterinin yazdığı yazı (ve yeri) paketle değişmez; yalnız boşluk ya da örnek yazı değişir
    const simdi = el("sr-yazi").value.trim();
    if (!simdi || simdi === ORNEK_YAZI) Object.assign(alan, { "sr-yazi": yazi, "sr-tip": "klasik", "sr-yazi-boy": 15, "sr-yazi-x": 0, "sr-yazi-y": 0 });
    alanlariYaz(alan);
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
    S_.elleOynandi = false;
  });
});
el("sr-hepsi").addEventListener("click", () => {
  const r = el("sr-renk-1").value;
  alanlariYaz(renkler(r, r, r, r, r));
});

// ---------------------------------------------------------------- BAĞLA
let gecikme = null;
formBagla((t) => {
  if (t && ["sr-sise", "sr-adet", "sr-dizilim", "sr-derinlik", "sr-kulp"].includes(t.id)) S_.elleOynandi = false;
  clearTimeout(gecikme);
  gecikme = setTimeout(() => S_.yenile?.(), 90);
});
document.fonts?.addEventListener?.("loadingdone", () => {
  yaziBellek = { anahtar: "", sonuc: null };
  if (SON?.P.yazi) { bellek.clear(); S_.yenile?.(); }
});
document.querySelector('[data-hazir="uclu"]')?.classList.add("on");
S_.dongu(kur);
