/* ==========================================================================
   TAŞIYICI HEYKEL — ayarlar, hazır heykeller; geometri geometri.js'te
   ========================================================================== */
import { el, clamp, G, f1, sec, renkOku, yaziKontur, aracKur, YAZI_TIPI } from "../../_adjy/figur-arayuz.js";
import { sayi } from "../../_adjy/arac-ortak.js";
import { YUKLER, POZLAR, KOLLAR, YUZEYLER, DESENLER, KAIDELER, SINIR, YAZI, figurOku, tasiyici } from "./geometri.js";

const AD = {
  yuk: { kase: "Kase", saksi: "Saksı", telefon: "Telefon rafı" }, poz: { ayakta: "Ayakta", diz: "Diz çökmüş" }, kol: { iki: "İki eliyle", tek: "Tek eliyle" }, yuzey: { yumusak: "Yumuşak", fasetli: "Fasetli" },
  desen: { duz: "Düz", yivli: "Yivli", burgulu: "Burgulu", fasetli: "Fasetli", dalgali: "Dalgalı" }, kaide: { yuvarlak: "Yuvarlak", sekizgen: "Sekizgen", kare: "Kare" },
};

function oku() {
  return {
    S: {
      yuk: sec("th-yuk", YUKLER), poz: sec("th-poz", POZLAR), kol: sec("th-kol", KOLLAR), yuzey: sec("th-yuzey", YUZEYLER), desen: sec("th-desen", DESENLER), kaide: sec("th-kaide", KAIDELER),
      cap: clamp(sayi("th-cap", 100), ...SINIR.cap), boy: clamp(sayi("th-boy", 100), ...SINIR.boy),
    },
    A: { pay: clamp(sayi("th-pay", 0.2), 0.1, 0.4) },
    y1: el("th-y1").value.trim().slice(0, 20), y2: el("th-y2").value.trim().slice(0, 24), tip: YAZI_TIPI[el("th-tip").value] ? el("th-tip").value : "klasik",
    renk: { figur: renkOku("th-renk-figur"), yuk: renkOku("th-renk-yuk"), kaide: renkOku("th-renk-kaide"), plaket: renkOku("th-renk-kaide"), yazi: renkOku("th-renk-yazi") },
  };
}
function formDegisti() {
  const raf = el("th-yuk").value === "telefon";
  el("th-desen-satir").hidden = el("th-cap-satir").hidden = raf;
  el("th-saksi-not").hidden = el("th-yuk").value !== "saksi";
  el("th-tip-satir").hidden = !el("th-y1").value.trim() && !el("th-y2").value.trim();
}

/* Filament (g) ve süre (sa): Anycubic Slicer Next, Kobra S1, 0,2 mm, 2 çevre, %10 dolgu ile
   dilimlenen on bir yüke ve altı figüre oturtuldu. V mm³, A mm², h mm. Kapta süre desene bağlı: [sabit, A payı] */
const KAP = { duz: [0.13, 2.95e-5], yivli: [0, 5.7e-5], burgulu: [0.09, 3.66e-5], fasetli: [0.3, 2.7e-5], dalgali: [0.13, 4.06e-5] };
const OLCUM = {
  figur: (p) => ({ g: p.A * 0.000833 + p.V * 0.000145, sa: p.A * 2.73e-5 + p.h * 0.0082 }),
  yuk: (p, P) => { const [a, b] = P.S.yuk === "telefon" ? [0, 6.3e-5] : KAP[P.S.desen]; return { g: p.A * 0.00105 + p.V * 0.000106, sa: a + b * p.A }; },
  kaide: (p) => ({ g: p.A * 0.000879 + p.V * 0.000123, sa: p.A * 2.9e-5 + p.h * 0.0045 }),
  plaket: (p) => ({ g: p.V * 0.00086, sa: 0.01 + p.V * 2.7e-5 }),
  yazi: (p) => ({ g: p.V * 0.00124, sa: 0.05 }), // renk değişimi
};

const heykel = (yuk, poz, kol, yuzey, desen, cap, boy, kaide, y1, y2, tip, r) => ({
  "th-yuk": yuk, "th-poz": poz, "th-kol": kol, "th-yuzey": yuzey, "th-desen": desen, "th-cap": cap, "th-boy": boy, "th-kaide": kaide, "th-y1": y1, "th-y2": y2, "th-tip": tip,
  "th-renk-figur": r[0], "th-renk-yuk": r[1], "th-renk-kaide": r[2], "th-renk-yazi": r[3],
});
const HAZIR = {
  hasat: heykel("kase", "ayakta", "iki", "yumusak", "yivli", 110, 100, "yuvarlak", "Bereket", "", "klasik", ["krem", "toprak", "krem", "toprak"]),
  bahce: heykel("saksi", "diz", "iki", "yumusak", "burgulu", 100, 100, "yuvarlak", "Annemin Bahçesi", "", "el", ["beyaz", "adacayi", "beyaz", "yosun"]),
  nobetci: heykel("telefon", "diz", "iki", "fasetli", "duz", 100, 100, "sekizgen", "Şarjda", "Rahatsız etmeyin", "modern", ["antrasit", "altin", "antrasit", "altin"]),
  nilufer: heykel("kase", "diz", "tek", "yumusak", "dalgali", 120, 90, "yuvarlak", "", "", "klasik", ["krem", "pembe", "krem", "pembe"]),
  tas: heykel("saksi", "ayakta", "tek", "fasetli", "fasetli", 90, 100, "kare", "", "", "modern", ["tas", "tas", "antrasit", "tas"]),
  tunc: heykel("kase", "ayakta", "iki", "fasetli", "fasetli", 100, 90, "sekizgen", "Emeğe Saygı", "2027", "modern", ["bakir", "bakir", "siyah", "bakir"]),
  masa: heykel("telefon", "ayakta", "tek", "yumusak", "duz", 100, 80, "yuvarlak", "Deniz", "", "klasik", ["beyaz", "lacivert", "lacivert", "beyaz"]),
};

// Figür ağları: hepsi baştan istenir, seçimde beklenmez
const FIGUR = {};
await Promise.all(POZLAR.flatMap((p) => KOLLAR.flatMap((k) => YUZEYLER.map(async (y) => {
  const ad = `${p}-${k}-${y}`, r = await fetch(new URL(`../figur/${ad}.bin`, import.meta.url));
  if (!r.ok) throw new Error(`Figür yüklenemedi: ${ad}`);
  FIGUR[ad] = figurOku(await r.arrayBuffer());
}))));

aracKur({
  on: "th", genel: "__ADJY_TH", dosya: "TASIYICI_HEYKEL", HAZIR, ilk: "hasat", yaziAlan: ["th-y1", "th-y2"], bakis: [0.34, -1, 0.2],
  gruplar: { figur: "Figür", yuk: "Taşıdığı", kaide: "Kaide", plaket: "Kaide levhası", yazi: "Kaide yazısı" },
  ust: { yazi: "plaket" }, oku, formDegisti,
  imza: (P) => JSON.stringify([P.S, P.A, P.y1, P.y2, P.y1 || P.y2 ? P.tip : ""]),
  esik: (g, P) => (g === "figur" ? (P.S.yuzey === "fasetli" ? 1 : 50) : g === "yuk" && P.S.yuk !== "telefon" ? (P.S.desen === "fasetli" ? 24 : 50) : 30),
  kur(P) {
    const a = yaziKontur([{ m: P.y1, h: YAZI.h1 }], P.tip, YAZI.enCok), b = yaziKontur([{ m: P.y2, h: P.y1 ? YAZI.h2 : YAZI.h1 }], P.tip, YAZI.enCok), l = [a, b].filter(Boolean);
    const ara = 1.8, H = l.reduce((t, s) => t + s.h, 0) + ara * (l.length - 1);
    let y = H / 2;
    const yazi = l.length ? { iki: l.length > 1, w: Math.max(...l.map((s) => s.w)), l: l.map((s) => { const q = { dong: s.dong, y: y - s.h / 2 }; y -= s.h + ara; return q; }) } : null;
    return tasiyici(G, FIGUR[`${P.S.poz}-${P.S.kol}-${P.S.yuzey}`], P.S, P.A, yazi);
  },
  olcum: (k, p, P) => OLCUM[k](p, P),
  olcu: (s) => `${f1(s.o.boy / 10)} cm boyunda · kaide ${f1(s.o.kaide / 10)} cm`,
  tablo: (s) => [
    ["Taşıdığı", s.P.S.yuk === "telefon" ? AD.yuk.telefon : `${AD.yuk[s.P.S.yuk]}, Ø${s.P.S.cap} mm, ${AD.desen[s.P.S.desen]}`], ["Figür", `${AD.poz[s.P.S.poz]}, ${AD.kol[s.P.S.kol].toLocaleLowerCase("tr")}, ${AD.yuzey[s.P.S.yuzey].toLocaleLowerCase("tr")}, ${f1(s.o.figur, 0)} mm`],
    ["Dolu yükle devrilme açısı", `${f1(s.o.aci, 1)}°`],
  ],
  bilgi: (s) => [
    ["Tasidigi", AD.yuk[s.P.S.yuk]], ["Desen", AD.desen[s.P.S.desen]], ["Cap_mm", s.P.S.cap], ["Poz", AD.poz[s.P.S.poz]], ["Kol", AD.kol[s.P.S.kol]], ["Yuzey", AD.yuzey[s.P.S.yuzey]], ["Buyukluk_yuzde", s.P.S.boy],
    ["Kaide", AD.kaide[s.P.S.kaide]], ["Yazi_1", s.P.y1 || "-"], ["Yazi_2", s.P.y2 || "-"], ["Yazi_tipi", YAZI_TIPI[s.P.tip].ad], ["Devrilme_acisi", f1(s.o.aci, 1)],
  ],
});
