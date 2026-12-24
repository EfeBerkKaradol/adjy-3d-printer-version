/* Alev masa lambası — ayarlar ve hazır lambalar. Sahne ve çıktılar: _adjy/lamba-sahne.js */
import { lambaArac, clamp, sayi, sec, f1, ISIK_RENK, RENK } from "../../_adjy/lamba-sahne.js";
import { VARSAYILAN, SINIR, BICIMLER, DILIM, lambaKur, olcumHesap } from "./geometri.js";

const BICIM_AD = { alev: "Alev", damla: "Damla", sarmal: "Sarmal" };
const GOVDE_RENK = { ...ISIK_RENK, kum: RENK.kum, kahve: RENK.kahve, toprak: RENK.toprak, turuncu: RENK.turuncu, antrasit: RENK.antrasit };

const yaz = (bicim, dilim, burgu, boy, en, govde, kaide) => ({ bicim, dilim, burgu, boy, en, "renk-govde": govde, "renk-kaide": kaide });

await lambaArac({
  ek: "av",
  dosya: "ALEV_LAMBA",
  parcalar: [["govde", "Gövde"], ["ayak", "Duy ayağı"], ["kaide", "Kaide"]],
  isikli: "govde",
  isikGec: { taban: 0.2, siddet: 0.62, kalin: 0.72 },
  geceIsik: { ampul: 7500, suzulen: 700 },
  oku: (id) => {
    const govde = GOVDE_RENK[id("renk-govde").value] || GOVDE_RENK.beyaz;
    return {
      S: {
        bicim: sec("av-bicim", BICIMLER), sira: Number(sec("av-dilim", ["1", "0", "2"])), burgu: clamp(sayi("av-burgu", 55), ...SINIR.burgu),
        boy: clamp(sayi("av-boy", 245), ...SINIR.boy), en: clamp(sayi("av-en", 116), ...SINIR.en),
      },
      A: { ...VARSAYILAN, t: clamp(sayi("av-et", 1.3), 1, 2), pay: clamp(sayi("av-pay", 0.25), 0.15, 0.4), ampulPay: clamp(sayi("av-ampul", 15), 15, 25) },
      renk: { govde, ayak: govde, kaide: RENK[id("renk-kaide").value] || RENK.kahve },
    };
  },
  alan: (P) => {
    // Dilim düğmeleri seçili biçimdeki gerçek sayıyı gösterir
    document.querySelectorAll('[data-secim="av-dilim"] [data-v]').forEach((b) => { b.textContent = DILIM[P.S.bicim][Number(b.dataset.v)]; });
  },
  kur: lambaKur,
  olcumHesap,
  olcuYazi: (s) => `${f1(s.olcu.en / 10)} × ${f1(s.olcu.boy / 10)} cm`,
  not: (s) => (s.olcu.genis ? `Ampulün payı için genişlik ${Math.round(s.olcu.en)} mm.` : ""),
  kay: () => ({ govde: 175, ayak: 38, duy: 38, ampul: 62 }),
  tablo: (s) => [
    ["Gövde", `${BICIM_AD[s.P.S.bicim]}, ${s.olcu.n} dilim, burgu %${s.P.S.burgu} · ${f1(s.olcum.govde, 0)} g · ${s.P.renk.govde[0]}`],
    ["Duy ayağı", `${f1(s.olcum.ayak, 0)} g · ${s.P.renk.ayak[0]}`],
    ["Kaide", `Ø${f1(2 * s.olcu.kaideR)} mm · ${f1(s.olcum.kaide, 0)} g · ${s.P.renk.kaide[0]}`],
  ],
  csv: (s) => [["Bicim", BICIM_AD[s.P.S.bicim]], ["Dilim", s.olcu.n], ["Burgu_yuzde", s.P.S.burgu], ["Genislik_mm", s.olcu.en.toFixed(1)], ["Kaide_capi_mm", (2 * s.olcu.kaideR).toFixed(1)]],
  hazir: {
    mese: yaz("alev", "1", 60, 245, 116, "beyaz", "kahve"),
    kor: yaz("alev", "0", 45, 250, 110, "turuncu", "antrasit"),
    damla: yaz("damla", "1", 30, 225, 135, "krem", "kum"),
    girdap: yaz("sarmal", "1", 60, 245, 118, "beyaz", "beyaz"),
    bal: yaz("damla", "2", 85, 215, 125, "sari", "kahve"),
    mercan: yaz("sarmal", "0", 100, 225, 112, "seftali", "toprak"),
  },
  ilk: "mese",
});
