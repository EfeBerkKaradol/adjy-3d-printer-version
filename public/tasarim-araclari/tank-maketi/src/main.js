/* ==========================================================================
   TANK MAKETİ — arayüz, sahne, çıktılar (geometri: src/geometri.js)
   ========================================================================== */
import {
  THREE, el, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi,
  maske, konturlar, maskedenKati, formBagla, alanlariYaz, tabloYaz, sureYaz,
} from "../../_adjy/arac-ortak.js";
import { toCreasedNormals } from "../../_adjy/kirisik.js";
import { geoHazir, G } from "../../_adjy/geo.js";
import { OLCEK, NO_ALAN, tankYukle, tankKur, kaideKur, kaideOlcu } from "./geometri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  beyaz: ["Beyaz", "#f3f1ea"], krem: ["Krem", "#e6d9bb"], kum: ["Kum", "#c8a283"], altin: ["Altın (ipek)", "#c9a03c"], bakir: ["Bakır (ipek)", "#b87a58"],
  gumus: ["Gümüş (ipek)", "#9ea4ac"], antrasit: ["Antrasit", "#4a4d52"], siyah: ["Siyah", "#1b1b1f"], kahve: ["Kahverengi", "#5b3a26"], bordo: ["Bordo", "#8a1c34"],
  kirmizi: ["Kırmızı", "#c8242b"], turuncu: ["Turuncu", "#ee7a1f"], tozpembe: ["Toz pembe", "#eba3bd"], adacayi: ["Adaçayı", "#a3bb8e"],
  zeytin: ["Zeytin yeşili", "#5a6238"], haki: ["Haki", "#8d8457"], koyuyesil: ["Koyu yeşil", "#1f5a3c"], lacivert: ["Lacivert", "#1f2f5c"], mavi: ["Mavi", "#2a6fd6"],
  gri: ["Gri", "#9b9d9e"], mor: ["Mor", "#6d4aa8"],
};
const IPEK = new Set(["altin", "bakir", "gumus"]);
const YAZI_TIPI = { modern: { aile: '"TM Poppins"', ad: "Modern" }, daktilo: { aile: '"TM Zilla"', ad: "Daktilo" }, klasik: { aile: '"TM Cormorant"', ad: "Klasik" } };
const KAIDE_AD = { yok: "Yok", duz: "Düz", arazi: "Arazi", tas: "Taş yol" };
const PARCALAR = ["ust", "karin", "sol", "sag", "namlu", "mg", "pim", "kaide", "harf"];
const PARCA_AD = { ust: "Gövde", karin: "Karın", sol: "Sol palet takımı", sag: "Sağ palet takımı", namlu: "Namlu", mg: "Makineli tüfek", pim: "Montaj pimleri", kaide: "Kaide", harf: "Kaide yazısı" };
const RENK_ALAN = { ust: "govde", karin: "govde", namlu: "govde", mg: "govde", pim: "govde", sol: "palet", sag: "palet", kaide: "kaide", harf: "yazi" };
const TANK = ["ust", "karin", "sol", "sag", "namlu", "mg"];
const f1 = (v, n = 1) => v.toFixed(n).replace(".", ",");

function oku() {
  const sec = (id, liste) => (liste.includes(el(id).value) ? el(id).value : liste[0]);
  const renk = (id, yedek) => (RENK[el(id).value] ? el(id).value : yedek);
  const kaide = sec("tm-kaide", ["yok", "duz", "arazi", "tas"]);
  return {
    olcek: +sec("tm-olcek", ["50", "72", "35"]), mg: el("tm-mg").value !== "yok", no: el("tm-no").value.trim().slice(0, 4), kaide,
    yazi: kaide === "yok" ? [] : [el("tm-yazi").value.trim().slice(0, 24), el("tm-yazi2").value.trim().slice(0, 30)].filter(Boolean),
    tip: YAZI_TIPI[el("tm-tip").value] ? el("tm-tip").value : "modern",
    renk: { govde: renk("tm-renk-govde", "zeytin"), palet: renk("tm-renk-palet", "antrasit"), kaide: renk("tm-renk-kaide", "kum"), yazi: renk("tm-renk-yazi", "antrasit") },
  };
}

// ---------------------------------------------------------------- YAZI
const olcer = document.createElement("canvas").getContext("2d");
/** Satırları w × h mm alana ortalar; maske döner. tekBoy: tek satırda büyük harf boyu */
function yaziMaske(satirlar, tipAd, w, h) {
  const aile = YAZI_TIPI[tipAd].aile, font = (b) => `700 ${b}px ${aile}, "Geist", sans-serif`;
  const l = satirlar.map((m) => (tipAd === "klasik" ? m.replace(/i/g, "i\u0307") : m));
  const pay = l.length === 1 ? [0.62] : [0.36, 0.23];
  const o = l.map((m, i) => {
    olcer.font = font(100);
    const q = olcer.measureText(m), H = olcer.measureText("H").actualBoundingBoxAscent / 100;
    return { m, H, boy: Math.min((pay[i] * h) / H, w / (q.width / 100)) };
  });
  const top = o.reduce((t, q) => t + q.H * q.boy, 0) + (o.length - 1) * 0.24 * h;
  let y = top / 2;
  return maske(w + 6, h + 6, 24, (c) => {
    c.scale(1, -1);
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.lineJoin = "round";
    c.lineWidth = 0.25;
    for (const q of o) {
      c.font = font(q.boy);
      const t = -(y - q.H * q.boy);
      c.fillText(q.m, 0, t);
      c.strokeText(q.m, 0, t);
      y -= q.H * q.boy + 0.24 * h;
    }
  });
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("tm-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(0.95, -1, 0.55);
S_.izgara.visible = false;
const MAT = Object.fromEntries(PARCALAR.map((k) => [k, malzeme(0xffffff)]));
function boya(P) {
  for (const k of PARCALAR) {
    const r = P.renk[RENK_ALAN[k]], ipek = IPEK.has(r);
    MAT[k].color.set(RENK[r][1]);
    MAT[k].roughness = ipek ? 0.34 : 0.6;
    MAT[k].metalness = ipek ? 0.22 : 0;
  }
}

// ---------------------------------------------------------------- ÖLÇÜM
/* Anycubic Slicer Next, Kobra S1, 0,16 mm, 2 çevre, %8 dolgu: parça başına
   [gram, saat], ölçek 1:72, 1:50, 1:35. */
const TABLO = {
  72: { ust: [13.4, 0.69], karin: [6.6, 0.24], sol: [4.6, 0.37], sag: [4.6, 0.37], namlu: [1.0, 0.18], mg: [0.9, 0.16], pim: [0.3, 0.1] },
  50: { ust: [32.4, 1.41], karin: [15.0, 0.48], sol: [12.0, 0.75], sag: [12.1, 0.75], namlu: [2.3, 0.43], mg: [2.1, 0.28], pim: [0.5, 0.1] },
  35: { ust: [76.1, 2.81], karin: [34.6, 1.0], sol: [28.7, 1.61], sag: [29.1, 1.62], namlu: [4.6, 0.8], mg: [4.7, 0.54], pim: [0.5, 0.1] },
};
const KAIDE_OLCUM = { duz: [0.00055, 0.0000112], arazi: [0.00042, 0.000017], tas: [0.0005, 0.000017] }; // [g, sa] / mm³, dilimlenen 4 kaideden

let SON = null, imza = "", tankImza = "", TANKGEO = null, gorunum = "montaj";

const puruz = (g, a = Math.PI / 6) => { const c = toCreasedNormals(g, a); g.dispose(); return c; };

function kur() {
  const P = oku(), s = OLCEK[P.olcek], kaideli = P.kaide !== "yok";
  for (const id of ["tm-yazi", "tm-yazi2", "tm-renk-kaide"]) el(id).disabled = el(`${id}-satir`).hidden = !kaideli;
  const yazili = P.yazi.length > 0;
  el("tm-tip").disabled = el("tm-tip-satir").hidden = !yazili;
  el("tm-renk-yazi").disabled = el("tm-renk-yazi-satir").hidden = !yazili;
  boya(P);
  S_.kirli = true;
  const yeni = JSON.stringify([P.olcek, P.mg, P.no, P.kaide, P.yazi, yazili ? P.tip : ""]);
  if (SON && yeni === imza) {
    SON.P = P;
    bilgiYaz();
    yayinla();
    return;
  }
  imza = yeni;
  const ti = JSON.stringify([P.olcek, P.mg, P.no]);
  if (ti !== tankImza) {
    let no = null;
    if (P.no) {
      no = konturlar(yaziMaske([P.no], "modern", NO_ALAN.w * s, NO_ALAN.h * s / 0.62), 0.02).map((d) => d.map((p) => [p.x, p.y]));
      if (!no.length) no = null;
    }
    const R = tankKur(G, WASM.Mesh, { s, mg: P.mg, noKontur: no });
    TANKGEO = { geo: {}, denetim: {} };
    for (const [k, m] of Object.entries(R)) {
      const b = m.boundingBox(), d = m.status();
      TANKGEO.denetim[k] = { kapali: d === "NoError" || d === 0, boyut: [0, 1, 2].map((i) => +(b.max[i] - b.min[i]).toFixed(1)) };
      TANKGEO.geo[k] = puruz(G.geometri(THREE, m));
      m.delete();
    }
    tankImza = ti;
  }
  const geo = { ...TANKGEO.geo }, denetim = { ...TANKGEO.denetim };
  const kutle = Object.fromEntries(Object.keys(geo).map((k) => [k, { g: TABLO[P.olcek][k][0], sa: TABLO[P.olcek][k][1] }]));
  let z0 = 0, ko = null;
  if (kaideli) {
    const K = kaideKur(P.kaide, s, yazili), V = Math.abs(hacimMm3(K.geo));
    z0 = K.zt;
    ko = K.o;
    geo.kaide = puruz(K.geo, Math.PI / 4);
    const [g, sa] = KAIDE_OLCUM[P.kaide];
    kutle.kaide = { g: V * g, sa: V * sa + 0.1 };
    if (yazili) {
      const m = yaziMaske(P.yazi, P.tip, ko.w - 14, ko.serit - 1.5);
      geo.harf = maskedenKati(m, 0.8, K.seritZ, 0.02);
      if (geo.harf) {
        geo.harf.translate(0, ko.y0 + ko.serit / 2 + 0.6, 0);
        kutle.harf = { g: Math.abs(hacimMm3(geo.harf)) * 0.00124 + 1.5, sa: 0.15 };
      } else delete geo.harf;
    }
    for (const k of ["kaide", "harf"]) if (geo[k]) {
      geo[k].computeBoundingBox();
      const b = geo[k].boundingBox.getSize(new THREE.Vector3());
      denetim[k] = { kapali: G.denetle(geo[k]).kapali, boyut: b.toArray().map((v) => +v.toFixed(1)) };
    }
  }
  S_.modeliYaz(PARCALAR.filter((k) => geo[k]).map((k) => ag(k === "kaide" || k === "harf" ? geo[k] : geo[k].clone(), MAT[k], k)));
  SON = { P, s, z0, ko, geo, kutle, denetim, olcum: { kutleG: Object.values(kutle).reduce((t, x) => t + x.g, 0), sureSaat: Object.values(kutle).reduce((t, x) => t + x.sa, 0) } };
  yerlestir();
  const kb = new THREE.Box3();
  for (const m of S_.model.children) if (m.visible) kb.union(new THREE.Box3().setFromObject(m));
  if (gorunum === "montaj" || !SON.boyut) SON.boyut = montajBoyu();
  bilgiYaz();
  yayinla();
}
function hacimMm3(g) {
  const p = g.attributes.position, n = g.index;
  let t = 0;
  const N = n ? n.count : p.count, a = new THREE.Vector3(), b = a.clone(), c = a.clone();
  for (let i = 0; i < N; i += 3) {
    const [x, y, z] = [0, 1, 2].map((k) => (n ? n.getX(i + k) : i + k));
    a.fromBufferAttribute(p, x); b.fromBufferAttribute(p, y); c.fromBufferAttribute(p, z);
    t += a.dot(b.cross(c)) / 6;
  }
  return t;
}
function montajBoyu() {
  const k = new THREE.Box3();
  for (const [ad, g] of Object.entries(SON.geo)) {
    if (ad === "pim") continue;
    g.computeBoundingBox();
    const b = g.boundingBox.clone();
    if (TANK.includes(ad)) b.translate(new THREE.Vector3(0, 0, SON.z0));
    k.union(b);
  }
  return k.getSize(new THREE.Vector3());
}
const olcuYazi = () => { const b = SON.boyut; return `${f1(b.y / 10)} × ${f1(b.x / 10)} × ${f1(b.z / 10)} cm`; };

function yayinla() {
  window.__ADJY_TM = {
    hazir: true, olcum: { ...SON.olcum }, olcu: olcuYazi(),
    durum: () => ({ kutle: SON.kutle, denetim: SON.denetim, olcum: SON.olcum, ko: SON.ko }),
    blender: blenderPaketi, baski: () => paketle((k) => baskiGeo(k)), gorunum: gorunumSec,
  };
}

// ---------------------------------------------------------------- GÖRÜNÜM
let olcuTazele = 0;
function yerlestir() {
  if (!SON) return;
  const parca = gorunum === "parca", s = SON.s;
  for (const m of S_.model.children) {
    const k = m.name;
    m.position.set(0, 0, TANK.includes(k) ? SON.z0 : 0);
    m.visible = k !== "pim" || parca;
    if (!parca) continue;
    if (TANK.includes(k)) m.position.z += 8 * s;
    if (k === "ust") m.position.z += 14 * s;
    if (k === "namlu") m.position.set(0, -14 * s, m.position.z + 14 * s);
    if (k === "mg") m.position.z += 24 * s;
    if (k === "sol") m.position.x = -12 * s;
    if (k === "sag") m.position.x = 12 * s;
    if (k === "pim") m.position.set(0, -44 * s, SON.z0);
  }
  S_.model.updateMatrixWorld(true);
  S_.kutu.makeEmpty();
  for (const m of S_.model.children) if (m.visible) S_.kutu.expandByObject(m);
  S_.isik(S_.kutu);
  S_.kutu.min.z -= 0.14 * S_.kutu.getSize(new THREE.Vector3()).y;
  if (!S_.elleOynandi) S_.ortala();
  S_.kirli = true;
  clearTimeout(olcuTazele);
  olcuTazele = setTimeout(() => { S_.kirli = true; }, 320);
}
function gorunumSec(g) {
  gorunum = g;
  for (const k of ["montaj", "parca"]) el(`tm-gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
  S_.elleOynandi = false;
  yerlestir();
}
for (const k of ["montaj", "parca"]) el(`tm-gor-${k}`).addEventListener("click", () => gorunumSec(k));

// ---------------------------------------------------------------- BİLGİ
function bilgiYaz() {
  const { P, geo, kutle, olcum, denetim } = SON;
  el("tm-olcu-yazi").textContent = `1:${P.olcek} · ${olcuYazi()}`;
  for (const k of PARCALAR) el(`tm-stl-${k}`).hidden = !geo[k];
  tabloYaz(el("tm-tablo"), [
    ["Maket", `Object 268, 1:${P.olcek}`], ["Toplam ölçü", olcuYazi()], ["Kaide", KAIDE_AD[P.kaide]],
    ...PARCALAR.filter((k) => geo[k]).map((k) => [PARCA_AD[k], `${denetim[k].boyut.map((v) => f1(v, 0)).join(" × ")} mm · ${f1(kutle[k].g)} g · ${RENK[P.renk[RENK_ALAN[k]]][0]}`]),
    ["Filament (PLA)", `${f1(olcum.kutleG, 0)} g`], ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
const DURUS = { karin: (g) => g.rotateX(Math.PI), sol: (g) => g.rotateY(Math.PI / 2), sag: (g) => g.rotateY(-Math.PI / 2), namlu: (g) => g.rotateX(-Math.PI / 2) };
/** Baskı duruşu: tablada z = 0, ortalı; kaide ve yazısı aynı orijinde */
function baskiGeo(k) {
  const g = SON.geo[k].clone();
  if (k === "kaide" || k === "harf") return g.translate(0, -(SON.ko.y0 + SON.ko.y1) / 2, 0);
  DURUS[k]?.(g);
  g.computeBoundingBox();
  const b = g.boundingBox;
  return g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
}
const parcaAdi = (k) => `TANK_${dosyaAdi(PARCA_AD[k])}_${dosyaAdi(RENK[SON.P.renk[RENK_ALAN[k]]][0])}`;
for (const k of PARCALAR) el(`tm-stl-${k}`).addEventListener("click", () => {
  if (SON?.geo[k]) indir(stl([baskiGeo(k)], parcaAdi(k)), `${parcaAdi(k)}.stl`, "model/stl");
});
el("tm-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, geo, denetim, kutle, olcum } = SON;
  indir(csv([
    ["Alan", "Deger"], ["Model", "Object 268 (pongespob_paresquants, CC BY-SA 4.0)"], ["Olcek", `1:${P.olcek}`], ["Olcu", olcuYazi()], ["Kule_numarasi", P.no || "-"],
    ["Kaide", KAIDE_AD[P.kaide]], ["Yazi", P.yazi.join(" / ") || "-"], ["Yazi_tipi", P.yazi.length ? YAZI_TIPI[P.tip].ad : "-"],
    ...PARCALAR.filter((k) => geo[k]).map((k) => [dosyaAdi(PARCA_AD[k]), `${denetim[k].boyut.join(" x ")} mm; ${kutle[k].g.toFixed(1)} g; ${kutle[k].sa.toFixed(2)} sa; ${RENK[P.renk[RENK_ALAN[k]]][0]}`]),
    ["Kutle_g", olcum.kutleG.toFixed(1)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
  ]), "TANK_bilgi.csv", "text/csv;charset=utf-8");
});

function paketle(al) {
  const b64 = (g) => {
    const u = new Uint8Array(stl([g], "tank"));
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  return Object.fromEntries(Object.keys(SON.geo).map((k) => [k, b64(al(k))]));
}
/** Blender için: parçalar montaj duruşunda */
function blenderPaketi() {
  const { P, geo, z0, s, ko } = SON;
  const e = (deger) => Object.fromEntries(Object.keys(geo).map((k) => [k, deger(P.renk[RENK_ALAN[k]])]));
  return { bilgi: { s, z0, ko, boyut: SON.boyut.toArray(), renk: e((r) => RENK[r][1]), ipek: e((r) => IPEK.has(r)) }, stl: paketle((k) => (TANK.includes(k) ? geo[k].clone().translate(0, 0, z0) : geo[k])) };
}

// ---------------------------------------------------------------- HAZIR MAKETLER
const paket = (olcek, no, kaide, rg, rp, rk = "kum", yazi = ["", ""], ry = "siyah", mg = "var") => ({
  alan: { "tm-olcek": olcek, "tm-mg": mg, "tm-kaide": kaide, "tm-renk-govde": rg, "tm-renk-palet": rp, "tm-renk-kaide": rk, "tm-renk-yazi": ry }, no, yazi,
});
const HAZIR = {
  raf: paket("50", "", "yok", "zeytin", "siyah"),
  arazi: paket("50", "268", "arazi", "zeytin", "siyah", "kum"),
  col: paket("50", "14", "arazi", "kum", "siyah", "gri"),
  kis: paket("50", "07", "tas", "beyaz", "siyah", "gri"),
  hediye: paket("50", "34", "duz", "gri", "siyah", "siyah", ["Kaptan Emre", "İyi ki doğdun · 2027"], "beyaz"),
  cep: paket("72", "", "yok", "gri", "siyah"),
  buyuk: paket("35", "268", "arazi", "zeytin", "siyah", "kum"),
};
const ORNEK_YAZI = new Set(Object.values(HAZIR).flatMap((h) => h.yazi).filter(Boolean)), ORNEK_NO = new Set(Object.values(HAZIR).map((h) => h.no));
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    const { alan, no, yazi } = HAZIR[b.dataset.hazir];
    // Müşterinin yazdığı yazı ve numara paketle silinmez
    const y = [el("tm-yazi").value.trim(), el("tm-yazi2").value.trim()], ornek = y.every((v) => !v || ORNEK_YAZI.has(v));
    alanlariYaz({ ...alan, ...(ornek ? { "tm-yazi": yazi[0], "tm-yazi2": yazi[1] } : {}), ...(ORNEK_NO.has(el("tm-no").value.trim()) ? { "tm-no": no } : {}) });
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
document.querySelector('[data-hazir="raf"]')?.classList.add("on");
const WASM = await geoHazir();
await tankYukle(G);
if (document.fonts) {
  const yukle = Object.values(YAZI_TIPI).map((t) => document.fonts.load(`700 40px ${t.aile}`, "ĞğŞşİıÖöÜüÇç&2027"));
  await Promise.race([Promise.allSettled(yukle), new Promise((r) => setTimeout(r, 4000))]);
}
S_.dongu(kur);
