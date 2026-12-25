/* ==========================================================================
   TAŞ KULE KALEMLİK — ayarlar, hazır kuleler; geometri geometri.js'te
   ========================================================================== */
import { el, clamp, G, f1, sec, renkOku, yaziKontur, aracKur, YAZI_TIPI } from "../../_adjy/figur-arayuz.js";
import { sayi } from "../../_adjy/arac-ortak.js";
import { BICIMLER, TASLAR, TACLAR, ESYALAR, SINIR, LEVHA, kuleKalemlik } from "./geometri.js";

const BICIM_AD = { yuvarlak: "Yuvarlak", sekizgen: "Sekizgen", burclu: "Burçlu" }, TAS_AD = { kesme: "Kesme taş", moloz: "Moloz taş", tugla: "Tuğla" }, TAC_AD = { mazgal: "Mazgallı", duz: "Düz", yikik: "Yıkık" };
const ESYA_AD = { yok: "Boş", kitap: "Kitaplar", iksir: "İksirler", fener: "Fener", fici: "Fıçı", merdiven: "Merdiven", sarmasik: "Sarmaşık", mantar: "Mantarlar", kedi: "Kedi" };
const YER = [1, 2, 3, 4, 5], esyaId = (i) => `kk-esya${i}`;

function oku() {
  return {
    S: {
      cap: clamp(sayi("kk-cap", 88), ...SINIR.cap), boy: clamp(sayi("kk-boy", 118), ...SINIR.boy), bicim: sec("kk-bicim", BICIMLER), tas: sec("kk-tas", TASLAR), tac: sec("kk-tac", TACLAR),
      bolme: sec("kk-bolme", ["yok", "iki", "uc"]), esya: YER.map((i) => sec(esyaId(i), ESYALAR)),
    },
    A: { pay: clamp(sayi("kk-pay", 0.22), 0.1, 0.4) },
    yazi: el("kk-yazi").value.trim().slice(0, 16), tip: YAZI_TIPI[el("kk-tip").value] ? el("kk-tip").value : "klasik",
    renk: {
      tas: renkOku("kk-renk-tas"), zemin: renkOku("kk-renk-zemin"), yesil: renkOku("kk-renk-zemin"), ahsap: renkOku("kk-renk-ahsap"), tabela: renkOku("kk-renk-ahsap"),
      vurgu: renkOku("kk-renk-vurgu"), vurgu2: renkOku("kk-renk-vurgu2"), krem: "krem", yazi: "krem",
    },
  };
}

// Yer düğmeleri: seçili yerin eşya ızgarası görünür
let yer = 1;
function yerBoya() {
  for (const i of YER) {
    const b = document.querySelector(`[data-yer="${i}"]`), v = el(esyaId(i)).value;
    b.classList.toggle("on", i === yer);
    b.setAttribute("aria-pressed", i === yer ? "true" : "false");
    b.querySelector("small").textContent = ESYA_AD[v] || "Boş";
    el(`kk-esya${i}-satir`).hidden = i !== yer;
  }
  el("kk-tip-satir").hidden = !el("kk-yazi").value.trim();
}
document.querySelectorAll("[data-yer]").forEach((b) => b.addEventListener("click", () => { yer = +b.dataset.yer; yerBoya(); }));

/* Filament (g) ve süre (sa): Anycubic Slicer Next, Kobra S1, 0,2 mm, 2 çevre, %10 dolgu
   ile dilimlenen dokuz kulenin tablalarına oturtuldu. V mm³, A mm², h mm, n parça */
const OLCUM = {
  tas: (p) => ({ g: p.A * 0.001018 + p.V * 0.0001059, sa: p.A * 4.606e-5 - p.V * 7.884e-6 + p.h * 0.004633 }),
  zemin: (p) => ({ g: p.A * 0.000816 + p.V * 0.000136, sa: p.V * 2.84e-5 - p.A * 3.68e-5 + p.h * 0.024 }),
  yesil: (p) => ({ g: p.V * 0.00122, sa: 0.023 + p.A * 0.0001257 }),
  yazi: (p) => ({ g: p.V * 0.00124, sa: 0.05 }), // renk değişimi
  kucuk: (p) => ({ g: p.A * 0.00066 + p.V * 0.000193, sa: 0.03 + p.A * 3.2e-5 - p.V * 4.9e-6 + p.h * 0.0074 }),
};

const kule = (bicim, tas, tac, cap, boy, bolme, esya, yazi, tip, r) => ({
  "kk-bicim": bicim, "kk-tas": tas, "kk-tac": tac, "kk-cap": cap, "kk-boy": boy, "kk-bolme": bolme, ...Object.fromEntries(esya.map((e, i) => [esyaId(i + 1), e])), "kk-yazi": yazi, "kk-tip": tip,
  "kk-renk-tas": r[0], "kk-renk-zemin": r[1], "kk-renk-ahsap": r[2], "kk-renk-vurgu": r[3], "kk-renk-vurgu2": r[4],
});
const HAZIR = {
  bilge: kule("yuvarlak", "kesme", "mazgal", 88, 118, "yok", ["kitap", "fener", "iksir", "sarmasik", "yok"], "Kalemler", "klasik", ["tas", "yosun", "ceviz", "kirmizi", "hardal"]),
  orman: kule("yuvarlak", "moloz", "yikik", 84, 128, "yok", ["mantar", "sarmasik", "kedi", "yok", "yok"], "", "klasik", ["kum", "koyuyesil", "kahve", "kirmizi", "turuncu"]),
  kale: kule("burclu", "tugla", "mazgal", 92, 125, "yok", ["fici", "sarmasik", "merdiven", "yok", "yok"], "Kale", "daktilo", ["antrasit", "adacayi", "ceviz", "bordo", "altin"]),
  simya: kule("sekizgen", "kesme", "duz", 88, 112, "uc", ["iksir", "kitap", "fener", "yok", "yok"], "Atölye", "daktilo", ["beyaz", "tas", "kahve", "lacivert", "buz"]),
  kedili: kule("yuvarlak", "tugla", "duz", 86, 108, "iki", ["kedi", "kitap", "yok", "yok", "yok"], "Çalışma Odası", "el", ["toprak", "adacayi", "ceviz", "adacayi", "siyah"]),
  yalin: kule("sekizgen", "moloz", "mazgal", 78, 105, "yok", ["yok", "yok", "yok", "yok", "yok"], "", "klasik", ["tas", "tas", "ceviz", "kirmizi", "hardal"]),
  buyuk: kule("yuvarlak", "kesme", "mazgal", 108, 140, "uc", ["kitap", "iksir", "merdiven", "sarmasik", "fici"], "Resim Kulesi", "klasik", ["kum", "yosun", "kahve", "mor", "hardal"]),
};

aracKur({
  on: "kk", genel: "__ADJY_KK", dosya: "KULE", HAZIR, ilk: "bilge", yaziAlan: ["kk-yazi"], bakis: [0.34, -1, 0.46],
  gruplar: { tas: "Kule", zemin: "Zemin", ahsap: "Ahşap parçalar", tabela: "Tabela", vurgu: "1. renk eşyalar", vurgu2: "2. renk eşyalar", krem: "Krem parçalar", yesil: "Sarmaşık", yazi: "Tabela harfleri" },
  ust: { yazi: "tabela" }, oku, formDegisti: yerBoya,
  imza: (P) => JSON.stringify([P.S, P.A, P.yazi, P.yazi ? P.tip : ""]),
  kur(P) {
    const y = yaziKontur([{ m: P.yazi, h: 5.2 }], P.tip, LEVHA.enCok - 13);
    return kuleKalemlik(G, { ...P.S, levhaW: y ? clamp(Math.ceil(y.w + 13), LEVHA.enAz, LEVHA.enCok) : 0 }, P.A, y?.dong);
  },
  olcum: (k, p) => (OLCUM[k] || OLCUM.kucuk)(p),
  olcu: (s) => `${f1(s.o.en / 10)} × ${f1(s.o.derin / 10)} × ${f1(s.o.boy / 10)} cm`,
  tablo: (s) => [
    ["Kule", `${BICIM_AD[s.P.S.bicim]}, ${TAS_AD[s.P.S.tas]}, ${TAC_AD[s.P.S.tac]}`], ["Kalem gözü", `Ø${f1(s.o.icCap, 0)} × ${f1(s.o.icDerin, 0)} mm · ~${s.o.kalem} kalem`],
    ["Eşyalar", s.P.S.esya.map((e) => ESYA_AD[e]).join(", ")],
  ],
  bilgi: (s) => [
    ["Bicim", BICIM_AD[s.P.S.bicim]], ["Tas", TAS_AD[s.P.S.tas]], ["Tepe", TAC_AD[s.P.S.tac]], ["Kule_capi_mm", s.P.S.cap], ["Kule_boyu_mm", s.P.S.boy], ["Bolme", s.P.S.bolme],
    ["Sag_on", ESYA_AD[s.P.S.esya[0]]], ["Sol_on", ESYA_AD[s.P.S.esya[1]]], ["Sag_yan", ESYA_AD[s.P.S.esya[2]]], ["Sol_yan", ESYA_AD[s.P.S.esya[3]]], ["Arka", ESYA_AD[s.P.S.esya[4]]],
    ["Isim", s.P.yazi || "-"], ["Yazi_tipi", s.P.yazi ? YAZI_TIPI[s.P.tip].ad : "-"],
  ],
});
