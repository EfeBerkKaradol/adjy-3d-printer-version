/* ==========================================================================
   İSİMLİ YÜKSELTİLMİŞ MAMA KABI STANDI — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te (manifold-3d, DOM'suz). Burada: ayarların
   sınırları (iki kapta tabla 236 mm'ye sığsın diye çaplar kısılır), ismin
   tarayıcı yazı tipiyle tuvale çizilip kontura çevrilmesi, sahne ve indirme.
   Kaplar önizlemede yarı saydam çizilir; "model" grubunun dışındadır,
   baskıya ve ölçü çizgilerine girmez.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv,
  formBagla, alanlariYaz, tabloYaz, sureYaz, maske, konturlar, yaziSigdir, yaziTipleriniBekle,
} from "../../_adjy/arac-ortak.js";
import { toCreasedNormals } from "../../_adjy/kirisik.js";
import { geoHazir, G } from "../../_adjy/geo.js";
import { modelKur, olculer, duzenle, sinirlar, birak, S as SABIT } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  beyaz: 0xf2f0ea, krem: 0xe9dfc8, adacayi: 0xa9b89a, pembe: 0xe8a9b5, mavi: 0x2a6fd6,
  hardal: 0xd9a441, kiremit: 0xc0623f, antrasit: 0x3a3c40, siyah: 0x1d1d1f,
  gri: 0x9b9d9e, kirmizi: 0xc8242b, mor: 0x6d4aa8, sari: 0xf2c21a,
};
const RENK_AD = {
  beyaz: "Beyaz", krem: "Krem", adacayi: "Adaçayı yeşili", pembe: "Pudra pembe", mavi: "Mavi", gri: "Gri", kirmizi: "Kırmızı", mor: "Mor", sari: "Sarı",
  hardal: "Hardal", kiremit: "Kiremit", antrasit: "Antrasit", siyah: "Siyah",
};
const YAZI_TIPI = {
  yuvarlak: { aile: '"Baloo 2"', agirlik: 800, ad: "Yuvarlak" },
  elyazisi: { aile: '"Pacifico"', agirlik: 400, ad: "El yazısı" },
  modern: { aile: '"Geist"', agirlik: 800, ad: "Modern" },
};
const BOY = { kucuk: 70, orta: 120, buyuk: 170 };
const tr = (v, k = 1) => v.toLocaleString("tr-TR", { maximumFractionDigits: k });

function oku() {
  const isim = (el("mk-isim").value || "").replace(/\s+/g, " ").trim().slice(0, 14);
  return {
    kapSayisi: el("mk-kap-sayi").value === "2" ? 2 : 1,
    govdeCap: sayi("mk-govde", 145),
    dudakCap: sayi("mk-dudak", 165),
    kapDerinlik: sayi("mk-derinlik", 55),
    yukseklik: sayi("mk-yukseklik", 120),
    isim,
    isimVar: isim.length > 0,
    tip: YAZI_TIPI[el("mk-yazi-tipi").value] ? el("mk-yazi-tipi").value : "yuvarlak",
    yaziTuru: el("mk-yazi-turu").value === "oyma" ? "oyma" : "kabartma",
    simge: el("mk-simge").value,
    renkGovde: RENK[el("mk-renk-govde").value] !== undefined ? el("mk-renk-govde").value : "krem",
    renkYazi: RENK[el("mk-renk-yazi").value] !== undefined ? el("mk-renk-yazi").value : "kiremit",
    yer: { x: sayi("mk-isim-x", 0), y: sayi("mk-isim-y", 0), s: sayi("mk-isim-s", 100) / 100 },
  };
}

// ---------------------------------------------------------------- SINIRLAR
/** Kaydırıcı ve sayı alanının aralığını günceller, değeri içine alır */
function aralikYaz(id, min, max) {
  const r = el(id);
  const n = document.querySelector(`[data-bagli="${id}"]`);
  for (const e of [r, n]) {
    if (!e) continue;
    e.min = String(min);
    e.max = String(max);
  }
  const v = Math.min(max, Math.max(min, parseFloat(r.value) || min));
  if (String(v) !== r.value) r.value = String(v);
  if (n && String(v) !== n.value) n.value = String(v);
}

function sinirGuncelle() {
  const sn = sinirlar(el("mk-kap-sayi").value, sayi("mk-derinlik", 55));
  aralikYaz("mk-govde", sn.dgMin, sn.dgMax);
  aralikYaz("mk-dudak", Math.round(sayi("mk-govde", 145)) + SABIT.DUDAK_FARK, sn.ddMax);
  aralikYaz("mk-yukseklik", sn.hMin, sn.hMax);

  el("mk-kap-not").textContent = sn.n === 2
    ? `İki kap yan yana tek parça tablaya sığsın diye kap kenarı en fazla ${tr(sn.ddMax / 10)} cm, gövdesi en fazla ${tr(sn.dgMax / 10)} cm olabilir. Daha büyük kaplar için tek kaplı standı seçin.`
    : `Kenar çapı ${tr(sn.ddMax / 10)} cm'ye kadar kaplar sığar.`;
  el("mk-kap-not").classList.toggle("uyari", sn.n === 2);
  el("mk-yuk-not").textContent = sn.hMin > SABIT.HMIN
    ? `Kabınız ${tr(sayi("mk-derinlik", 55))} mm derin: dibi yere değmesin diye stand en az ${sn.hMin} mm. Kabın ağzı, hayvan dik dururken göğsünün hizasına gelmeli.`
    : "Kabın ağzı, hayvan dik dururken göğsünün hizasına gelmeli; boynunu eğmeden yer.";
  const h = sayi("mk-yukseklik", 120);
  document.querySelectorAll("[data-boy]").forEach((b) => b.classList.toggle("on", Math.max(BOY[b.dataset.boy], sn.hMin) === h));
}

// ---------------------------------------------------------------- YAZI
/** İsmi levhanın yazı kutusuna çizip kontura çevirir (levha düz duruşu, mm) */
function yaziKonturu(P, L) {
  if (!P.isimVar || !L.levha) return { poligon: null, harf: 0 };
  const lv = L.levha;
  const [cx, cy, w, h] = lv.yaziKutu;
  if (w < 8 || h < 6) return { poligon: null, harf: 0 };
  let harf = 0;
  const m = maske(lv.wp, lv.hp, 8, (c) => {
    harf = yaziSigdir(c, P.isim, [cx, cy, w, h], YAZI_TIPI[P.tip], 0.45);
  });
  const donguler = konturlar(m, 0.03).map((d) => d.map((p) => [p.x, p.y]));
  if (!donguler.length) return { poligon: null, harf };
  // 2B yerleşim: mürekkep kutusu levhanın güvenli alanında kalacak şekilde ölçek ve kaydırma
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const d of donguler) for (const [x, y] of d) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const g = guvenliAlan(lv);
  const bw = x1 - x0, bh = y1 - y0, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const s = clamp(P.yer.s, 0.3, Math.min(2.5, g.w / bw, g.h / bh));
  const kw = bw * s, kh = bh * s;
  const kx = clamp(mx * s + P.yer.x, -(g.w - kw) / 2, (g.w - kw) / 2);
  const ky = clamp(my * s + P.yer.y, -(g.h - kh) / 2, (g.h - kh) / 2);
  const dx = kx - mx * s, dy = ky - my * s;
  const poligon = donguler.map((d) => d.map(([x, y]) => [x * s + dx, y * s + dy]));
  return { poligon, harf: harf * s, yer: { kutu: { cx: kx, cy: ky, w: kw, h: kh }, etkin: { x: dx, y: dy, s } } };
}

/** Levhada yazının taşmayacağı alan: kenardan 2,5 mm içeri (pahın içi) */
function guvenliAlan(lv) {
  return { w: lv.wp - 5, h: lv.hp - 5 };
}

/** Düzenleyicinin alanları etkin (sığdırılmış) değerle eşitlenir; olay tetiklenmez */
function yerEsitle(yer) {
  if (!yer) return;
  const e = yer.etkin;
  for (const [id, v] of [["mk-isim-x", +e.x.toFixed(1)], ["mk-isim-y", +e.y.toFixed(1)], ["mk-isim-s", Math.round(e.s * 100)]]) {
    if (Math.abs(sayi(id, 0) - v) > 0.051) el(id).value = String(v);
  }
}

/** 2B düzenleyici için levhanın yüzü (mm, levha ortası orijin, +Y yukarı) */
function yerlesimVer(L, yer) {
  const lv = L.levha;
  if (!lv) return null;
  const g = guvenliAlan(lv);
  return { w: lv.wp, h: lv.hp, guvenli: g, ogeler: yer ? { isim: { kutu: yer.kutu } } : {} };
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("mk-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.55, -0.95, 0.62);
const matGovde = malzeme(RENK.krem, { roughness: 0.6 });
const matYazi = malzeme(RENK.kiremit, { roughness: 0.55 });

// Kaplar: yarı saydam, baskıya girmez ("model" grubunun dışında)
const kapGrup = new THREE.Group();
kapGrup.name = "kaplar";
S_.sahne.add(kapGrup);
const kapMat = new THREE.MeshStandardMaterial({
  color: 0xd6dbe2, metalness: 0.25, roughness: 0.22, transparent: true, opacity: 0.3,
  depthWrite: false, side: THREE.DoubleSide,
});

function kaplariCiz(M) {
  for (const c of [...kapGrup.children]) {
    kapGrup.remove(c);
    c.geometry.dispose();
  }
  const { a, L } = M;
  const rG = a.Dg / 2, rD = a.Dd / 2, z0 = a.H, d = a.derinlik, rA = a.Dg * 0.39;
  // Paslanmaz kap kesiti: dış yüz dipten kenara, kenar kıvrımı, iç yüz geri
  const p = [
    [0, z0 - d], [rA - 3, z0 - d], [rA, z0 - d + 3], [rG, z0 - 1], [rG + 0.8, z0], [rD - 1.5, z0], [rD, z0 + 1],
    [rD - 1.5, z0 + 1.8], [rG + 0.5, z0 + 1.0], [rG - 0.8, z0 - 1], [rA - 0.8, z0 - d + 3.5], [rA - 3, z0 - d + 0.8], [0, z0 - d + 0.8],
  ].map(([r, z]) => new THREE.Vector2(r, z));
  for (const x of L.kaplar) {
    const g = new THREE.LatheGeometry(p, 96);
    g.rotateX(Math.PI / 2);
    g.translate(x, 0, 0);
    const m = new THREE.Mesh(g, kapMat);
    m.renderOrder = 2;
    kapGrup.add(m);
  }
}

/** Ekran ağı: keskin kenarlar keskin, yuvarlaklar yumuşak gölgelensin */
function gorunum(man) {
  const g = G.geometri(THREE, man);
  const c = toCreasedNormals(g, Math.PI / 5);
  g.dispose();
  return c;
}

// ---------------------------------------------------------------- KUR
let MODEL = null;
let SON = null;

function kur() {
  if (!G.hazir) return;
  sinirGuncelle();
  const P = oku();
  const ayar = {
    kapSayisi: P.kapSayisi, govdeCap: P.govdeCap, dudakCap: P.dudakCap, kapDerinlik: P.kapDerinlik,
    yukseklik: P.yukseklik, yaziTuru: P.yaziTuru, simge: P.simge, isimVar: P.isimVar,
  };
  const L0 = olculer(duzenle(ayar));
  const { poligon, harf, yer } = yaziKonturu(P, L0);
  yerEsitle(yer);
  const yerlesim = yerlesimVer(L0, yer);
  const yeni = modelKur(ayar, poligon);
  birak(MODEL);
  MODEL = yeni;

  matGovde.color.setHex(RENK[P.renkGovde]);
  matYazi.color.setHex(RENK[P.renkYazi]);
  S_.modeliYaz(MODEL.parcalar.map((p) => ag(gorunum(p.man), p.renk === "yazi" ? matYazi : matGovde, p.kod)));
  kaplariCiz(MODEL);

  // Ölçüm: PLA, dilimleyiciyle ayarlanmış kaba tahmin (bkz. geometri.js)
  const olcum = { kutleG: MODEL.kutleG, sureSaat: MODEL.sureSaat };
  SON = { P, M: MODEL, olcum, harf };
  bilgiYaz();
  if (!S_.elleOynandi) S_.ortala();
  window.__ADJY_MK = { hazir: true, olcum, olcu: MODEL.olcu, yerlesim: () => yerlesim };
}

function bilgiYaz() {
  const { P, M, olcum: o, harf } = SON;
  const { a, L } = M;
  el("mk-olcu").textContent = `${M.olcu.replace(" mm", "")} mm · ${a.n === 2 ? "iki kap" : "tek kap"}`;
  let uyar = "";
  if (P.isimVar && harf > 0 && harf < 9) uyar = "İsim uzun: harfler küçülüyor, kısaltmayı deneyin";
  const u = el("mk-uyari");
  u.hidden = !uyar;
  u.textContent = uyar;
  ["levha", "yazi"].forEach((k) => { el(`mk-stl-${k}`).disabled = !M.parcalar.some((p) => p.kod === k); });

  const satirlar = [
    ["Stand", `${M.olcu} (taban ${L.taban.W.toFixed(0)} × ${L.taban.D.toFixed(0)}, tabla ${L.Wt} × ${L.Dt})`],
    ["Kap", `${a.n} × gövde Ø${a.Dg} / kenar Ø${a.Dd} / derinlik ${a.derinlik} mm · delik Ø${(a.Dg + SABIT.DELIK_PAY).toFixed(1)}`],
  ];
  for (const p of M.parcalar) {
    const bb = p.baski.boundingBox();
    const boy = [0, 1, 2].map((i) => (bb.max[i] - bb.min[i]).toFixed(0)).join(" × ");
    satirlar.push([p.ad, `${boy} mm · ~${p.kutleG.toFixed(0)} g · ${p.renk === "yazi" ? RENK_AD[P.renkYazi] : RENK_AD[P.renkGovde]}`]);
  }
  satirlar.push(
    ["Filament (PLA)", `${o.kutleG.toFixed(0)} g`],
    ["Baskı süresi ≈", sureYaz(o.sureSaat)],
    ["Ek malzeme", "4 × Ø12 mm kendinden yapışkanlı silikon ped"],
  );
  if (L.levha) satirlar.push(["Levha", `${L.levha.wp.toFixed(0)} × ${L.levha.hp.toFixed(0)} mm · ${a.yaziTuru}${harf ? ` · harf ${harf.toFixed(0)} mm` : ""}`]);
  tabloYaz(el("mk-tablo"), satirlar);
}

// ---------------------------------------------------------------- ÇIKTI
function onEk() {
  const P = SON.P, a = SON.M.a;
  const ad = (P.isim || "standi").toLocaleLowerCase("tr-TR")
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "standi";
  return `MAMA_STANDI_${ad}_${a.n}kap_${a.H}mm`;
}
function parcaIndir(kod) {
  if (!SON) return;
  const p = SON.M.parcalar.find((x) => x.kod === kod);
  if (!p) return;
  const g = G.geometri(THREE, p.baski);
  indir(stl([g], `${onEk()} ${kod}`), `${onEk()}_${kod}.stl`, "model/stl");
  g.dispose();
}
for (const k of ["tabla", "govde", "levha", "yazi"]) el(`mk-stl-${k}`).addEventListener("click", () => parcaIndir(k));
el("mk-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, M, olcum: o } = SON;
  const { a, L } = M;
  indir(csv([
    ["Alan", "Deger"],
    ["Kap_sayisi", a.n], ["Kap_govde_cap_mm", a.Dg], ["Kap_kenar_cap_mm", a.Dd], ["Kap_derinlik_mm", a.derinlik],
    ["Delik_cap_mm", (a.Dg + SABIT.DELIK_PAY).toFixed(1)], ["Yukseklik_mm", a.H],
    ["Tabla_mm", `${L.Wt} x ${L.Dt} x ${SABIT.TP}`], ["Taban_mm", `${L.taban.W.toFixed(1)} x ${L.taban.D.toFixed(1)}`],
    ["Isim", P.isim], ["Yazi_tipi", YAZI_TIPI[P.tip].ad], ["Yazi", a.yaziTuru], ["Simge", a.simge],
    ["Stand_rengi", RENK_AD[P.renkGovde]], ["Yazi_rengi", RENK_AD[P.renkYazi]],
    ...M.parcalar.map((p) => [`Parca_${p.kod}_g`, p.kutleG.toFixed(0)]),
    ["Kutle_g_PLA", o.kutleG.toFixed(0)], ["Sure_sa", o.sureSaat.toFixed(2)],
    ["Ek_malzeme", "4 x 12 mm silikon ped"],
  ]), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

// ---------------------------------------------------------------- FORM
document.querySelectorAll("[data-boy]").forEach((b) => {
  b.addEventListener("click", () => {
    const sn = sinirlar(el("mk-kap-sayi").value, sayi("mk-derinlik", 55));
    alanlariYaz({ "mk-yukseklik": Math.max(BOY[b.dataset.boy], sn.hMin) });
  });
});

let bekleyen = null;
formBagla((t) => {
  sinirGuncelle();
  if (t && ["mk-kap-sayi", "mk-dudak", "mk-yukseklik"].includes(t.id)) S_.elleOynandi = false;
  clearTimeout(bekleyen);
  bekleyen = setTimeout(() => S_.yenile?.(), 120);
});

sinirGuncelle();
await geoHazir();
S_.dongu(kur);
yaziTipleriniBekle(YAZI_TIPI, () => S_.yenile?.());
