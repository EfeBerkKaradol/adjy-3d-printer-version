/* ==========================================================================
   SÜSLÜ HAYVANLAR — ayarlar, hazır heykeller; geometri geometri.js'te
   ========================================================================== */
import { el, clamp, G, f1, sec, renkOku, yaziKontur, aracKur, YAZI_TIPI } from "../../_adjy/figur-arayuz.js";
import { sayi } from "../../_adjy/arac-ortak.js";
import { HAYVAN, KAIDELER, SINIR, YAZI, enAz, figurOku, heykel } from "./geometri.js";

const AD = { hayvan: { kurt: "Kurt", ayi: "Ayı", aslan: "Aslan başı", at: "At", geyik: "Geyik", ceylan: "Ceylan" }, kaide: { oval: "Oval", kare: "Köşeli", yok: "Kaidesiz" } };

function oku() {
  const kaide = sec("sh-kaide", KAIDELER), hayvan = sec("sh-hayvan", HAYVAN);
  return {
    S: { hayvan, boy: clamp(sayi("sh-boy", 150), enAz(hayvan), SINIR.boy[1]), kaide }, A: { pay: clamp(sayi("sh-pay", 0.2), 0.1, 0.4) },
    y1: kaide === "yok" ? "" : el("sh-y1").value.trim().slice(0, 16), tip: YAZI_TIPI[el("sh-tip").value] ? el("sh-tip").value : "klasik",
    renk: { heykel: renkOku("sh-renk-heykel"), kaide: renkOku("sh-renk-kaide"), yazi: renkOku("sh-renk-yazi") },
  };
}
function formDegisti() {
  const az = enAz(el("sh-hayvan").value);
  if (+el("sh-boy").value < az) el("sh-boy").value = document.querySelector('[data-bagli="sh-boy"]').value = String(az);
  const yok = el("sh-kaide").value === "yok", bos = !el("sh-y1").value.trim();
  el("sh-y1-satir").hidden = el("sh-renk-kaide-satir").hidden = yok;
  el("sh-tip-satir").hidden = el("sh-renk-yazi-satir").hidden = yok || bos;
}

/* Heykel: [15 cm'de g, sa, boya göre g ve sa üsleri]. Anycubic Slicer Next, Kobra S1, 0,16 mm, 2 çevre, %10 dolgu,
   ağaç destek (yalnız tabladan); her hayvan 12, 15 ve 20 cm'de dilimlendi. Kaide V mm³ */
const HEYKEL = { kurt: [120.6, 9.18, 2.15, 1.8], ayi: [164.4, 12.38, 2.22, 1.84], aslan: [148.6, 9.97, 2.18, 1.86], at: [83, 6.3, 2.18, 1.82], geyik: [54.9, 4.68, 2.25, 1.73], ceylan: [72.6, 6.01, 2.3, 1.83] };
const OLCUM = {
  heykel: (p, P) => { const [g, sa, ug, us] = HEYKEL[P.S.hayvan], k = P.S.boy / 150; return { g: g * k ** ug, sa: sa * k ** us }; },
  kaide: (p) => ({ g: p.V * 4.24e-4, sa: 0.05 + p.V * 1.19e-5 }), yazi: (p) => ({ g: p.V * 0.00124, sa: 0.06 }),
};

const hazir = (hayvan, boy, kaide, y1, tip, r) => ({ "sh-hayvan": hayvan, "sh-boy": boy, "sh-kaide": kaide, "sh-y1": y1, "sh-tip": tip, "sh-renk-heykel": r[0], "sh-renk-kaide": r[1], "sh-renk-yazi": r[2] });
const HAZIR = {
  kurt: hazir("kurt", 150, "oval", "Alp", "klasik", ["tas", "siyah", "tas"]),
  aslan: hazir("aslan", 150, "oval", "Kral", "klasik", ["altin", "siyah", "altin"]),
  at: hazir("at", 150, "kare", "Poyraz", "klasik", ["siyah", "tas", "siyah"]),
  ayi: hazir("ayi", 150, "oval", "Kutup", "modern", ["beyaz", "mavi", "beyaz"]),
  geyik: hazir("geyik", 180, "oval", "Toros", "klasik", ["kirmizi", "siyah", "kirmizi"]),
  ceylan: hazir("ceylan", 150, "oval", "Elif", "el", ["beyaz", "altin", "beyaz"]),
  kizil: hazir("aslan", 150, "kare", "Aslanım", "el", ["kirmizi", "siyah", "kirmizi"]),
  akat: hazir("at", 150, "oval", "Rüzgâr", "el", ["beyaz", "siyah", "beyaz"]),
  karakurt: hazir("kurt", 180, "kare", "Gölge", "klasik", ["siyah", "tas", "siyah"]),
  bozayi: hazir("ayi", 120, "yok", "", "klasik", ["tas", "tas", "tas"]),
};

// Yalnız seçili hayvanın ağı beklenir; ötekiler sahne açılınca arkadan iner
const FIGUR = {}, INEN = {};
const indir = (ad) => (INEN[ad] ??= fetch(new URL(`../figur/${ad}.bin`, import.meta.url)).then(async (r) => {
  if (!r.ok) throw new Error(`Heykel yüklenemedi: ${ad}`);
  FIGUR[ad] = figurOku(await r.arrayBuffer(), ad);
}).catch((h) => { delete INEN[ad]; throw h; }));
await indir(sec("sh-hayvan", HAYVAN));

let son = Object.keys(FIGUR)[0], S_ = null;
S_ = await aracKur({
  on: "sh", genel: "__ADJY_SH", dosya: "SUSLU_HAYVAN", HAZIR, ilk: "kurt", yaziAlan: ["sh-y1"], bakis: [-0.42, -1, 0.3],
  gruplar: { heykel: "Heykel", kaide: "Kaide", yazi: "Kaide yazısı" }, ust: { yazi: "kaide" }, oku, formDegisti,
  imza: (P) => JSON.stringify([!!FIGUR[P.S.hayvan], P.S, P.A, P.y1, P.y1 ? P.tip : ""]),
  esik: (g) => (g === "heykel" ? 70 : 30),
  kur: (P) => {
    if (FIGUR[P.S.hayvan]) son = P.S.hayvan;
    else indir(P.S.hayvan).then(() => S_?.yenile?.(), (h) => console.error(h));
    window.__ADJY_SH_CIZILEN = son;
    return heykel(G, FIGUR[son], P.S, P.A, yaziKontur([{ m: P.y1, h: YAZI.h * Math.min(1, P.S.boy / 140) }], P.tip, P.S.boy * 0.3));
  },
  olcum: (k, p, P) => OLCUM[k](p, P),
  olcu: (s) => `${f1(s.o.heykel / 10)} cm ${AD.hayvan[s.P.S.hayvan].toLocaleLowerCase("tr")} · toplam ${f1(s.o.boy / 10)} cm`,
  tablo: (s) => [["Hayvan", AD.hayvan[s.P.S.hayvan]], ["Kaide", AD.kaide[s.P.S.kaide]], ["Devrilme açısı", `${f1(s.o.aci, 1)}°`]],
  bilgi: (s) => [["Hayvan", AD.hayvan[s.P.S.hayvan]], ["Heykel_boyu_mm", s.P.S.boy], ["Kaide", AD.kaide[s.P.S.kaide]], ["Kaide_yazisi", s.P.y1 || "-"], ["Yazi_tipi", YAZI_TIPI[s.P.tip].ad], ["Devrilme_acisi", f1(s.o.aci, 1)]],
});
S_.yenile?.();
for (const ad of HAYVAN) indir(ad).catch(() => {});
