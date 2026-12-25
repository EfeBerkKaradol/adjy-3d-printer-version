/* ==========================================================================
   SOYUT MASA HEYKELİ — arayüz, sahne, çıktılar

   Geometri src/geometri.js'te. "model" grubundaki bütün ağlar basılır:
   heykel (uzunsa iki yarı), kaide, plaket ve harfleri. STL'ler aynı
   ağlardan, baskı duruşunda çıkar.
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi,
  maske, konturlar, formBagla, alanlariYaz, tabloYaz, sureYaz,
} from "../../_adjy/arac-ortak.js";
import { toCreasedNormals } from "../../_adjy/kirisik.js";
import { geoHazir, G } from "../../_adjy/geo.js";
import { BICIMLER, YUZEYLER, KAIDELER, ADET, SINIR, VARSAYILAN, DIS, heykelKur, harfKur, plaketYeri, copSil } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  beyaz: ["Beyaz", "#f3f1ea"], krem: ["Krem", "#e6d9bb"], kum: ["Kum", "#c8a283"], altin: ["Altın (ipek)", "#c9a03c"], bakir: ["Bakır (ipek)", "#b87a58"],
  gumus: ["Gümüş (ipek)", "#9ea4ac"], antrasit: ["Antrasit", "#4a4d52"], siyah: ["Siyah", "#1b1b1f"], kahve: ["Kahverengi", "#5b3a26"], bordo: ["Bordo", "#8a1c34"],
  kirmizi: ["Kırmızı", "#c8242b"], turuncu: ["Turuncu", "#ee7a1f"], tozpembe: ["Toz pembe", "#eba3bd"], adacayi: ["Adaçayı", "#a3bb8e"],
  koyuyesil: ["Koyu yeşil", "#1f5a3c"], lacivert: ["Lacivert", "#1f2f5c"], mavi: ["Mavi", "#2a6fd6"],
  gri: ["Gri", "#9b9d9e"], mor: ["Mor", "#6d4aa8"],
};
const IPEK = new Set(["altin", "bakir", "gumus"]);
const YAZI_TIPI = {
  klasik: { aile: '"SH Cormorant"', agirlik: 700, ad: "Klasik" },
  modern: { aile: '"SH Poppins"', agirlik: 700, ad: "Modern" },
  el: { aile: '"Pacifico"', agirlik: 400, ad: "El yazısı" },
  daktilo: { aile: '"SH Zilla"', agirlik: 700, ad: "Daktilo" },
};
const BICIM_AD = { sonsuz: "Sonsuzluk", alev: "Alev", burgu: "Burgu", kivrim: "Kıvrım" };
const ADET_ALAN = { sonsuz: "sh-halka", alev: "sh-dil", burgu: "sh-kol", kivrim: "sh-dalga" };
const PARCALAR = ["govde", "ust", "kaide", "plaket", "harf"];
const PARCA_AD = { govde: "Heykel", ust: "Heykelin üst yarısı", kaide: "Kaide", plaket: "Plaket", harf: "Plaket harfleri" };
const RENK_ALAN = { govde: "heykel", ust: "heykel", kaide: "kaide", plaket: "kaide", harf: "yazi" };
const f1 = (v, n = 1) => v.toFixed(n).replace(".", ",");

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const sec = (id, liste) => (liste.includes(el(id).value) ? el(id).value : liste[0]);
  const renk = (id, yedek) => (RENK[el(id).value] ? el(id).value : yedek);
  const bicim = sec("sh-bicim", BICIMLER);
  return {
    S: {
      bicim, adet: clamp(parseInt(el(ADET_ALAN[bicim]).value, 10) || 2, ...ADET[bicim]), burgu: clamp(sayi("sh-burgu", 60), ...SINIR.burgu),
      boy: clamp(sayi("sh-boy", 210), ...SINIR.boy), yuzey: sec("sh-yuzey", YUZEYLER), kaide: sec("sh-kaide", KAIDELER),
    },
    A: { ...VARSAYILAN, pay: clamp(sayi("sh-pay", 0.25), 0.15, 0.4), aci: clamp(sayi("sh-aci", 47), 35, 50) },
    yazi: [el("sh-yazi").value.trim().slice(0, 22), el("sh-yazi2").value.trim().slice(0, 28)],
    tip: YAZI_TIPI[el("sh-tip").value] ? el("sh-tip").value : "klasik",
    renk: { heykel: renk("sh-renk-heykel", "bakir"), kaide: renk("sh-renk-kaide", "siyah"), yazi: renk("sh-renk-yazi", "bakir") },
  };
}

// ---------------------------------------------------------------- YAZI
const olcer = document.createElement("canvas").getContext("2d");
/**
 * Plaket yazısının konturu (mm, ortalı). Bir satır plaketin yarısını,
 * iki satırda üstteki %40'ını, alttaki %24'ünü kaplar; uzun yazı enCok'a sığar.
 */
function yaziKontur(satirlar, tipAd, { enCok, h }) {
  // Küçük büyük harfli yazı tipinde i noktasız basılıyor: nokta ayrıca eklenir
  const l = satirlar.filter(Boolean).map((m) => (tipAd === "klasik" ? m.replace(/i/g, "i\u0307") : m));
  if (!l.length) return null;
  const tip = YAZI_TIPI[tipAd], font = (b) => `${tip.agirlik} ${b}px ${tip.aile}, "Geist", sans-serif`;
  const pay = l.length === 1 ? [0.46] : [0.33, 0.245], bosluk = 0.1 * h;
  const olc = l.map((m, i) => {
    olcer.font = font(100);
    // Satır yüksekliği yazıdan bağımsız: büyük harf boyu + kuyruk
    const o = olcer.measureText(m), r = olcer.measureText("H");
    const buyuk = r.actualBoundingBoxAscent / 100, ust = o.actualBoundingBoxAscent / 100, alt = o.actualBoundingBoxDescent / 100, gen = o.width / 100;
    const boy = Math.min((pay[i] * h) / buyuk, (enCok - 14) / gen, (l.length === 1 ? 0.74 : i ? 0.32 : 0.42) * h / (ust + alt));
    return { m, boy, ust: ust * boy, alt: alt * boy, w: gen * boy };
  });
  // Plaketin altında ve üstünde en az 2,2 mm boşluk
  const ham = olc.reduce((t, o) => t + o.ust + o.alt, 0) + (olc.length > 1 ? bosluk : 0), kc = Math.min(1, (h - 4.4) / ham);
  for (const o of olc) for (const k of ["boy", "ust", "alt", "w"]) o[k] *= kc;
  const top = olc.reduce((t, o) => t + o.ust + o.alt, 0) + (olc.length > 1 ? Math.min(bosluk, h - 3 - olc.reduce((t, o) => t + o.ust + o.alt, 0)) : 0);
  const w = Math.max(...olc.map((o) => o.w));
  let y = top / 2;
  const m = maske(w + 8, h + 8, 24, (c) => {
    c.scale(1, -1);
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.lineJoin = "round";
    c.lineWidth = 0.32; // ince çizgiler 0,4 mm memeyle çıkabilsin
    olc.forEach((o, i) => {
      c.font = font(o.boy);
      const t = -(y - o.ust);
      c.fillText(o.m, 0, t);
      c.strokeText(o.m, 0, t);
      y -= o.ust + o.alt + (i ? 0 : top - olc.reduce((a, q) => a + q.ust + q.alt, 0));
    });
  });
  const dong = konturlar(m, 0.02).map((d) => d.map((p) => [p.x, p.y]));
  if (!dong.length) return null;
  let x0 = Infinity, x1 = -Infinity;
  for (const d of dong) for (const [x] of d) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  return { dong: dong.map((d) => d.map(([x, yy]) => [x - (x0 + x1) / 2, yy])), w: Math.ceil(clamp(x1 - x0 + 13, 48, enCok)) };
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("sh-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.32, -1, 0.24);
S_.izgara.visible = false;
const MAT = Object.fromEntries(PARCALAR.map((k) => [k, malzeme(0xffffff)]));
function boya(P) {
  for (const k of PARCALAR) {
    const r = P.renk[RENK_ALAN[k]], ipek = IPEK.has(r);
    MAT[k].color.set(RENK[r][1]);
    MAT[k].roughness = ipek ? 0.34 : 0.58;
    MAT[k].metalness = ipek ? 0.22 : 0;
  }
}

// ---------------------------------------------------------------- MODEL
/* Filament (g): yüzey × kabuk + hacim × dolgu. Süre (sa): yüzey ve yükseklik.
   Katsayılar Anycubic Slicer Next, Kobra S1, 0,2 mm, 2 çevre, %8 dolgu ile
   dilimlenen 18 parçaya oturtuldu: gram sapması en çok %5 (uzun heykelin ince
   üst yarısında %19 fazla), süre sapması en çok %7. p: { V, A, h } */
const PLA = 0.00124;
const OLCUM = {
  heykel: (p, nervur) => ({ g: (p.A * 0.703 + p.V * 0.143) * PLA, sa: p.A * 4.58e-5 + p.h * 0.00544 + (nervur ? 0.29 : 0) }),
  kaide: (p) => { const g = (p.A * 0.771 + p.V * 0.075) * PLA; return { g, sa: g * 0.0168 + p.h * 0.00642 }; },
  plaket: (p) => ({ g: p.V * 0.66 * PLA, sa: p.V * 2.6e-5 }),
  harf: (p) => ({ g: p.V * PLA, sa: 0.1 }), // renk değişimi ve temizleme kulesi
};

let SON = null, imza = "", gorunum = "montaj";

function kur() {
  const P = oku();
  // Yalnız seçili biçimin sayısı ve yazılı kaidenin ayarları görünür
  for (const [b, id] of Object.entries(ADET_ALAN)) el(id).disabled = el(`${id}-satir`).hidden = b !== P.S.bicim;
  const yazili = P.yazi.some(Boolean);
  el("sh-tip").disabled = el("sh-tip-satir").hidden = !yazili;
  el("sh-renk-yazi").disabled = el("sh-renk-yazi-satir").hidden = !yazili;
  boya(P);
  S_.kirli = true;
  const yeni = JSON.stringify([P.S, P.A, P.yazi, yazili ? P.tip : ""]);
  if (SON && yeni === imza) {
    SON.P = P;
    bilgiYaz();
    yayinla();
    return;
  }
  imza = yeni;
  const yk = yaziKontur(P.yazi, P.tip, plaketYeri(P.S));
  const R = heykelKur(G, { ...P.S, yaziW: yk ? yk.w : 0 }, P.A);
  if (yk) R.parca.harf = harfKur(G, yk.dong, R.olcu);
  const Hk = R.olcu.Hk, geo = {}, kati = {};
  for (const k of PARCALAR) {
    const m = R.parca[k];
    if (!m) continue;
    const ham = G.geometri(THREE, m);
    // Faset düz görünür; diğerlerinde yalnız sert kenarlar kırılır
    geo[k] = toCreasedNormals(ham, k !== "kaide" && P.S.yuzey === "faset" ? 0.03 : Math.PI / 5.5);
    ham.dispose();
    if (k === "govde" || k === "ust") geo[k].translate(0, 0, Hk);
    const kb = m.boundingBox();
    kati[k] = { V: m.volume(), A: m.surfaceArea(), h: kb.max[2] - kb.min[2] };
  }
  const denetim = denetle(R);
  copSil();
  S_.modeliYaz(PARCALAR.filter((k) => geo[k]).map((k) => ag(geo[k], MAT[k], k)));
  const kutle = Object.fromEntries(Object.entries(kati).map(([k, p]) => [k, OLCUM[k === "govde" || k === "ust" ? "heykel" : k](p, P.S.yuzey === "nervur")]));
  const sureSaat = Object.values(kutle).reduce((t, x) => t + x.sa, 0);
  const boyut = S_.kutu.getSize(new THREE.Vector3());
  SON = { P, o: R.olcu, denge: R.denge, geo, kati, kutle, denetim, boyut, yaziW: yk ? yk.w : 0, olcum: { kutleG: Object.values(kutle).reduce((t, x) => t + x.g, 0), sureSaat } };
  el("sh-boy-not").hidden = !geo.ust;
  yerlestir();
  bilgiYaz();
  yayinla();
}

/** Yalnız istenince (test, atölye tablosu): kapalı katı, kabuk sayısı */
function denetle(R) {
  return Object.fromEntries(Object.entries(R.parca).filter(([, m]) => m).map(([k, m]) => {
    const d = G.denetle(m), b = m.boundingBox();
    return [k, { kapali: d.kapali, kabuk: d.kabuk, boyut: [0, 1, 2].map((i) => +(b.max[i] - b.min[i]).toFixed(1)) }];
  }));
}

const olcuYazi = () => { const b = SON.boyut; return `${f1(b.x / 10)} × ${f1(b.y / 10)} × ${f1(b.z / 10)} cm`; };

function yayinla() {
  window.__ADJY_SH = {
    hazir: true,
    olcum: { kutleG: SON.olcum.kutleG, sureSaat: SON.olcum.sureSaat },
    olcu: olcuYazi(),
    durum: () => ({ ...SON.o, denge: SON.denge, kati: SON.kati, kutle: SON.kutle, olcum: SON.olcum, denetim: SON.denetim, yaziW: SON.yaziW }),
    blender: blenderPaketi,
    gorunum: gorunumSec,
  };
}

// ---------------------------------------------------------------- GÖRÜNÜM
let olcuTazele = 0;
function yerlestir() {
  if (!SON) return;
  const o = SON.o, parca = gorunum === "parca", dar = innerWidth < 760;
  for (const m of S_.model.children) {
    const k = m.name;
    m.position.set(0, 0, 0);
    if (!parca) continue;
    if (k === "govde") m.position.z = 46;
    if (k === "ust") m.position.z = 90;
    if (k === "plaket" || k === "harf") m.position.y = -26;
  }
  S_.model.updateMatrixWorld(true);
  S_.kutu.setFromObject(S_.model);
  S_.isik(S_.kutu);
  // Alttaki görünüm düğmeleri kaideyi örtmesin
  S_.kutu.min.z -= (dar ? 0.3 : 0.2) * o.toplam;
  if (!S_.elleOynandi) S_.ortala();
  S_.kirli = true;
  clearTimeout(olcuTazele); // ölçü çizgileri kutuyu 250 ms saklar
  olcuTazele = setTimeout(() => { S_.kirli = true; }, 320);
}
function gorunumSec(g) {
  gorunum = g;
  for (const k of ["montaj", "parca"]) el(`sh-gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
  S_.elleOynandi = false;
  yerlestir();
}
for (const k of ["montaj", "parca"]) el(`sh-gor-${k}`).addEventListener("click", () => gorunumSec(k));

// ---------------------------------------------------------------- BİLGİ
function bilgiYaz() {
  const { P, o, denge, geo, kutle, olcum, denetim } = SON;
  el("sh-olcu-yazi").textContent = olcuYazi();
  for (const k of PARCALAR) el(`sh-stl-${k}`).hidden = !geo[k];
  tabloYaz(el("sh-tablo"), [
    ["Heykel", `${BICIM_AD[P.S.bicim]} × ${P.S.adet}, ${olcuYazi()}`],
    ...PARCALAR.filter((k) => geo[k]).map((k) => [PARCA_AD[k], `${denetim[k].boyut.map((v) => f1(v, 0)).join(" × ")} mm · ${f1(kutle[k].g, 0)} g · ${RENK[P.renk[RENK_ALAN[k]]][0]}`]),
    ...(geo.ust ? [["Bölme yüksekliği", `${f1(o.bolme, 0)} mm`]] : []),
    ["En büyük sarkma", `${f1(o.sarkma, 0)}°`],
    ["Kıvrım genliği", o.genlik.map((g) => `%${Math.round(g * 100)}`).join(" / ")],
    ["Devrilme açısı", `${f1(denge.aci, 0)}° · ağırlık merkezi ${f1(denge.z, 0)} mm`],
    ["Filament (PLA)", `${f1(olcum.kutleG, 0)} g`],
    ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
/** Baskı duruşu: heykel, üst yarı ve kaide olduğu gibi; plaket ve harfleri aynı orijinde sırtüstü */
function baskiGeo(k) {
  const g = SON.geo[k].clone();
  if (k === "plaket" || k === "harf") {
    g.rotateX(-Math.PI / 2); // ön yüz (−Y) yukarı
    const p = SON.geo.plaket.clone().rotateX(-Math.PI / 2);
    p.computeBoundingBox();
    const b = p.boundingBox;
    return g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
  }
  g.computeBoundingBox();
  const b = g.boundingBox;
  return g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
}
const parcaAdi = (k) => `HEYKEL_${dosyaAdi(PARCA_AD[k])}_${dosyaAdi(RENK[SON.P.renk[RENK_ALAN[k]]][0])}`;
for (const k of PARCALAR) el(`sh-stl-${k}`).addEventListener("click", () => {
  if (SON?.geo[k]) indir(stl([baskiGeo(k)], parcaAdi(k)), `${parcaAdi(k)}.stl`, "model/stl");
});
el("sh-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, o, denge, geo, denetim, olcum } = SON;
  indir(csv([
    ["Alan", "Deger"], ["Bicim", `${BICIM_AD[P.S.bicim]} x ${P.S.adet}`], ["Burulma_yuzde", P.S.burgu], ["Yuzey", P.S.yuzey], ["Olcu", olcuYazi()], ["Heykel_boyu_mm", P.S.boy],
    ["Kaide", P.S.kaide], ["Yazi", P.yazi.filter(Boolean).join(" / ") || "-"], ["Yazi_tipi", SON.yaziW ? YAZI_TIPI[P.tip].ad : "-"],
    ["Heykel_rengi", RENK[P.renk.heykel][0]], ["Kaide_rengi", RENK[P.renk.kaide][0]], ["Yazi_rengi", SON.yaziW ? RENK[P.renk.yazi][0] : "-"],
    ...PARCALAR.filter((k) => geo[k]).map((k) => [`${dosyaAdi(PARCA_AD[k])}_mm`, denetim[k].boyut.join(" x ")]),
    ["Bolme_mm", o.bolme || "-"], ["Sarkma_derece", o.sarkma.toFixed(1)], ["Devrilme_acisi", denge.aci.toFixed(1)], ["Gecme_payi_mm", P.A.pay],
    ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
  ]), "HEYKEL_bilgi.csv", "text/csv;charset=utf-8");
});

/** Blender için: parçalar montaj duruşunda, STL base64 */
function blenderPaketi() {
  if (!SON) return null;
  const b64 = (g) => {
    const u = new Uint8Array(stl([g], "soyut heykel"));
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const { P, o, geo } = SON;
  return {
    bilgi: { ...o, dis: DIS, yuzey: P.S.yuzey, renk: Object.fromEntries(Object.keys(geo).map((k) => [k, RENK[P.renk[RENK_ALAN[k]]][1]])), ipek: Object.fromEntries(Object.keys(geo).map((k) => [k, IPEK.has(P.renk[RENK_ALAN[k]])])) },
    stl: Object.fromEntries(Object.entries(geo).map(([k, g]) => [k, b64(g)])),
  };
}

// ---------------------------------------------------------------- HAZIR HEYKELLER
const paket = (bicim, adet, burgu, yuzey, boy, kaide, rh, rk, yazi = ["", ""], tip = "klasik", ry = rh) => ({
  alan: { "sh-bicim": bicim, [ADET_ALAN[bicim]]: adet, "sh-burgu": burgu, "sh-yuzey": yuzey, "sh-boy": boy, "sh-kaide": kaide, "sh-renk-heykel": rh, "sh-renk-kaide": rk, "sh-renk-yazi": ry },
  yazi, tip,
});
const HAZIR = {
  halka: paket("sonsuz", 1, 60, "nervur", 210, "blok", "kirmizi", "siyah"),
  alev: paket("alev", 3, 60, "duz", 220, "basamak", "siyah", "beyaz"),
  burgu: paket("burgu", 2, 65, "duz", 215, "yuvarlak", "altin", "siyah"),
  kivrim: paket("kivrim", 2, 80, "nervur", 220, "blok", "beyaz", "beyaz"),
  odul: paket("burgu", 3, 55, "duz", 200, "basamak", "altin", "siyah", ["TEŞEKKÜRLER", "Yılın Öğretmeni 2026"], "klasik"),
  cift: paket("sonsuz", 2, 70, "duz", 200, "blok", "beyaz", "kirmizi", ["Elif & Can", "14 . 02 . 2020"], "el"),
  faset: paket("alev", 2, 50, "faset", 200, "altigen", "gri", "siyah"),
  konsol: paket("burgu", 2, 80, "nervur", 320, "blok", "mavi", "beyaz"),
};
const ORNEKLER = new Set(Object.values(HAZIR).flatMap((h) => h.yazi).filter(Boolean));
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    const { alan, yazi, tip } = HAZIR[b.dataset.hazir];
    // Müşterinin yazdığı yazı paketle değişmez; yalnız boşluk ya da örnek yazı değişir
    const simdi = [el("sh-yazi").value.trim(), el("sh-yazi2").value.trim()];
    const ornek = simdi.every((v) => !v || ORNEKLER.has(v));
    alanlariYaz({ ...alan, ...(ornek ? { "sh-yazi": yazi[0], "sh-yazi2": yazi[1], "sh-tip": tip } : {}) });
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
document.querySelector('[data-hazir="halka"]')?.classList.add("on");
await geoHazir();
if (document.fonts) {
  const yukle = Object.values(YAZI_TIPI).map((t) => document.fonts.load(`${t.agirlik} 40px ${t.aile}`, "ĞğŞşİıÖöÜüÇç&2027"));
  await Promise.race([Promise.allSettled(yukle), new Promise((r) => setTimeout(r, 4000))]);
  // Geç gelen yazı tipi: yazılı plaket yeniden kurulur
  document.fonts.addEventListener?.("loadingdone", () => { if (SON?.yaziW) { imza = ""; S_.yenile?.(); } });
}
S_.dongu(kur);
