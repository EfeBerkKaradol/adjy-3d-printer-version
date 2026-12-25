/* ==========================================================================
   SÜSLÜ KEDİ — ayarlar, hazır kediler; geometri geometri.js'te
   ========================================================================== */
import { el, clamp, G, f1, sec, renkOku, yaziKontur, aracKur, YAZI_TIPI } from "../../_adjy/figur-arayuz.js";
import { sayi } from "../../_adjy/arac-ortak.js";
import { KAIDELER, SINIR, YAZI, figurOku, stlOku, kedi } from "./geometri.js";

const AD = { kaide: { oval: "Oval", kare: "Köşeli", yok: "Kaidesiz" } };
let FIGUR = null;

function oku() {
  const kaide = sec("sk-kaide", KAIDELER);
  return {
    S: { boy: clamp(sayi("sk-boy", 150), ...SINIR.boy), kaide }, A: { pay: clamp(sayi("sk-pay", 0.2), 0.1, 0.4) },
    y1: kaide === "yok" ? "" : el("sk-y1").value.trim().slice(0, 16), tip: YAZI_TIPI[el("sk-tip").value] ? el("sk-tip").value : "klasik",
    renk: { kedi: renkOku("sk-renk-kedi"), kaide: renkOku("sk-renk-kaide"), yazi: renkOku("sk-renk-yazi") },
  };
}
function formDegisti() {
  const yok = el("sk-kaide").value === "yok", bos = !el("sk-y1").value.trim();
  el("sk-y1-satir").hidden = el("sk-renk-kaide-satir").hidden = yok;
  el("sk-tip-satir").hidden = el("sk-renk-yazi-satir").hidden = yok || bos;
}

/* Filament (g) ve süre (sa): Anycubic Slicer Next, Kobra S1, 0,16 mm, 2 çevre, %10 dolgu, ağaç destek (yalnız
   tabladan). Asıl dosya dört boyda dilimlendi; k = boy / 200,6. Kaide V mm³ */
const KEDI = (k) => ({ g: 207 * k ** 2.03, sa: 14.1 * k ** 1.65 });
const OLCUM = { kedi: (p, P) => KEDI(P.S.boy / 200.649), kaide: (p) => ({ g: p.V * 4.24e-4, sa: 0.05 + p.V * 1.19e-5 }), yazi: (p) => ({ g: p.V * 0.00124, sa: 0.06 }) };

const hazir = (boy, kaide, y1, tip, r) => ({ "sk-boy": boy, "sk-kaide": kaide, "sk-y1": y1, "sk-tip": tip, "sk-renk-kedi": r[0], "sk-renk-kaide": r[1], "sk-renk-yazi": r[2] });
const HAZIR = {
  duman: hazir(150, "oval", "Duman", "klasik", ["tas", "siyah", "tas"]),
  altin: hazir(150, "oval", "Kraliçe", "klasik", ["altin", "siyah", "altin"]),
  gece: hazir(180, "kare", "Gece", "klasik", ["siyah", "tas", "siyah"]),
  pamuk: hazir(150, "oval", "Pamuk", "el", ["beyaz", "mavi", "beyaz"]),
  yakut: hazir(150, "kare", "Yakut", "modern", ["kirmizi", "siyah", "kirmizi"]),
  sade: hazir(120, "yok", "", "klasik", ["beyaz", "beyaz", "beyaz"]),
};

const r0 = await fetch(new URL("../figur/kedi.bin", import.meta.url));
if (!r0.ok) throw new Error("Kedi yüklenemedi");
FIGUR = figurOku(await r0.arrayBuffer());

const S_ = await aracKur({
  on: "sk", genel: "__ADJY_SK", dosya: "SUSLU_HEYKEL", HAZIR, ilk: "duman", yaziAlan: ["sk-y1"], bakis: [-0.42, -1, 0.3],
  gruplar: { kedi: "Kedi", kaide: "Kaide", yazi: "Kaide yazısı" }, ust: { yazi: "kaide" }, oku, formDegisti,
  imza: (P) => JSON.stringify([FIGUR.ad, P.S, P.A, P.y1, P.y1 ? P.tip : ""]),
  esik: (g) => (g === "kedi" ? 70 : 30),
  kur: (P) => kedi(G, FIGUR, P.S, P.A, yaziKontur([{ m: P.y1, h: YAZI.h * Math.min(1, P.S.boy / 140) }], P.tip, P.S.boy * 0.3)),
  olcum: (k, p, P) => OLCUM[k](p, P),
  olcu: (s) => `${f1(s.o.kedi / 10)} cm kedi · toplam ${f1(s.o.boy / 10)} cm`,
  tablo: (s) => [["Kedi ağı", s.o.asil ? "Asıl dosya (üretime hazır)" : "ÖNİZLEME: üretimden önce asıl STL'yi seçin"], ["Kaide", AD.kaide[s.P.S.kaide]], ["Devrilme açısı", `${f1(s.o.aci, 1)}°`]],
  bilgi: (s) => [["Kedi_agi", s.o.asil ? "asil" : "ONIZLEME"], ["Kedi_boyu_mm", s.P.S.boy], ["Olcek_yuzde", f1((s.P.S.boy / 200.649) * 100, 1)], ["Kaide", AD.kaide[s.P.S.kaide]], ["Kaide_yazisi", s.P.y1 || "-"], ["Yazi_tipi", YAZI_TIPI[s.P.tip].ad], ["Devrilme_acisi", f1(s.o.aci, 1)]],
});

// Atölye: asıl STL bilgisayardan okunur, hiçbir yere yüklenmez
el("sk-asil").addEventListener("change", async (e) => {
  const d = e.target.files?.[0], not = el("sk-asil-not");
  if (!d) return;
  not.textContent = "Okunuyor…";
  try {
    const f = stlOku(await d.arrayBuffer(), `${d.name}:${d.size}`);
    if (Math.abs(f.boy - 200.649) > 0.5) throw new Error(`Bu dosya Ornate_Cat.stl değil (boyu ${f1(f.boy)} mm, beklenen 200,6 mm)`);
    FIGUR = f; S_.yenile?.();
    not.textContent = `${d.name} yüklendi: STL ve 3MF artık tam ayrıntılı.`;
  } catch (h) { not.textContent = h.message; }
});
