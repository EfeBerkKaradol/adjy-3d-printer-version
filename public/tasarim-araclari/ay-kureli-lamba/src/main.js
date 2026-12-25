/* Ay küreli lamba — ayarlar ve hazır lambalar. Sahne ve çıktılar: _adjy/lamba-sahne.js */
import { lambaArac, clamp, sayi, sec, f1, ISIK_RENK, RENK } from "../../_adjy/lamba-sahne.js";
import { maske, konturlar, yaziSigdir, yaziTipleriniBekle } from "../../_adjy/arac-ortak.js";
import { VARSAYILAN, SINIR, AYAKLAR, lambaKur, olcumHesap } from "./geometri.js";

const AYAK_AD = { sarmal: "Sarmal", halka: "Halka", yaprak: "Yapraklar" };
const AY_RENK = { beyaz: ISIK_RENK.beyaz, krem: ISIK_RENK.krem, sari: ISIK_RENK.sari, seftali: ISIK_RENK.seftali, mavi: ISIK_RENK.mavi, lavanta: ISIK_RENK.lavanta };
const YAZI_TIPI = { duz: { aile: '"Geist", system-ui, sans-serif', agirlik: 700 } };
const HARF = [104, 10.5]; // kaidenin ön yüzünde yazının sığdığı alan, mm

let yaziOn = ["", null, false];
/** Yazının dış hatları (mm); yazı tipi inince yeniden çizilir */
function yaziHat(metin) {
  const hazir = document.fonts?.check(`700 40px "Geist"`, "ĞğŞşİı") ?? true;
  if (yaziOn[0] === metin && yaziOn[2] === hazir) return yaziOn[1];
  const m = metin && maske(HARF[0] + 4, HARF[1] + 6, 20, (c) => { try { c.letterSpacing = "0.4px"; } catch { /* eski tarayıcı */ } yaziSigdir(c, metin, [0, 0, ...HARF], YAZI_TIPI.duz, 0.25); });
  const l = m ? konturlar(m, 0.03).map((d) => d.map((q) => [+q.x.toFixed(3), +q.y.toFixed(3)])) : null;
  yaziOn = [metin, l, hazir];
  return l;
}

const yaz = (ayak, kol, cap, boy, ay, ayakRenk) => ({ ayak, ...(ayak === "sarmal" ? { bant: kol } : ayak === "yaprak" ? { kanat: kol } : {}), cap, boy, "renk-ay": ay, "renk-ayak": ayakRenk });

const S_ = await lambaArac({
  ek: "ak",
  dosya: "AY_LAMBA",
  parcalar: [["ay", "Ay"], ["ayak", "Ayak"], ["duy", "Duy borusu"]],
  isikli: "ay",
  isikGec: { taban: 0.42, siddet: 0.62, kalin: 0.68 },
  geceIsik: { ampul: 0, suzulen: 2600 },
  oku: (id) => {
    const ayak = sec("ak-ayak", AYAKLAR), ay = AY_RENK[id("renk-ay").value] || AY_RENK.beyaz, ayakRenk = RENK[id("renk-ayak").value] || RENK.siyah;
    return {
      S: {
        ayak, kol: ayak === "sarmal" ? Number(sec("ak-bant", ["2", "3"])) : ayak === "yaprak" ? Number(sec("ak-kanat", ["4", "3", "5"])) : 2,
        D: clamp(sayi("ak-cap", 130), ...SINIR.D), boy: clamp(sayi("ak-boy", 285), ...SINIR.boy), yazi: yaziHat(id("yazi").value.trim().slice(0, 20)),
      },
      A: { ...VARSAYILAN, t: clamp(sayi("ak-et", 1.2), 1, 1.8), pay: clamp(sayi("ak-pay", 0.25), 0.15, 0.4) },
      renk: { ay, ayak: ayakRenk, duy: ayakRenk },
    };
  },
  alan: (P, id) => {
    for (const [k, v] of [["bant", "sarmal"], ["kanat", "yaprak"]]) {
      id(`${k}-satir`).hidden = P.S.ayak !== v;
      id(k).disabled = P.S.ayak !== v;
    }
  },
  kur: lambaKur,
  olcumHesap,
  olcuYazi: (s) => `Ay Ø${f1(s.olcu.D / 10)} · boy ${f1(s.olcu.boy / 10)} cm`,
  not: (s) => (s.olcu.uzadi ? `Bu çapla en kısa boy ${Math.round(s.olcu.boy)} mm.` : s.olcu.kisaldi ? `Yapraklı ayakta bu çapla en uzun boy ${Math.round(s.olcu.boy)} mm.` : ""),
  kay: () => ({ ay: 165, duy: 34, ampul: 70 }),
  tablo: (s) => [
    ["Ay", `Ø${f1(s.olcu.D)} mm · ${f1(s.olcum.ay, 0)} g · ${s.P.renk.ay[0]}`],
    ["Ayak", `${AYAK_AD[s.P.S.ayak]}${s.P.S.ayak === "halka" ? "" : `, ${s.P.S.kol} kol`} · kaide Ø${f1(2 * s.olcu.kaideR)} mm · ${f1(s.olcum.ayak, 0)} g · ${s.P.renk.ayak[0]}`],
    ["Duy borusu", `${f1(s.olcu.plakaUst - s.olcu.zs, 0)} mm · ${f1(s.olcum.duy, 0)} g`],
  ],
  csv: (s) => [["Ayak", AYAK_AD[s.P.S.ayak]], ["Kol", s.P.S.kol], ["Ay_capi_mm", s.olcu.D.toFixed(1)], ["Boy_mm", s.olcu.boy.toFixed(1)], ["Kaide_capi_mm", (2 * s.olcu.kaideR).toFixed(1)], ["Kaide_yazisi", document.getElementById("ak-yazi").value.trim()]],
  hazir: {
    siyah: yaz("sarmal", "2", 130, 285, "beyaz", "siyah"),
    halka: yaz("halka", "2", 140, 320, "beyaz", "acikgri"),
    lotus: yaz("yaprak", "4", 145, 280, "beyaz", "beyaz"),
    ceviz: yaz("yaprak", "3", 130, 265, "sari", "siyah"),
    bugday: yaz("sarmal", "3", 120, 275, "beyaz", "kirmizi"),
    mini: yaz("halka", "2", 110, 255, "mavi", "mavi"),
  },
  ilk: "siyah",
});
yaziTipleriniBekle(YAZI_TIPI, () => S_.yenile?.());
