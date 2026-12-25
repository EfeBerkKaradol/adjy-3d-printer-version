/* ==========================================================================
   SAHNELİ YILBAŞI TOPU — ayarlar, hazır sahneler; geometri geometri.js'te
   ========================================================================== */
import { el, clamp, G, f1, sec, renkOku, yaziKontur, aracKur, YAZI_TIPI } from "../../_adjy/figur-arayuz.js";
import { sayi } from "../../_adjy/arac-ortak.js";
import { DOKULAR, OGELER, FONLAR, GOKLER, SINIR, YAZI, sahneliTop } from "./geometri.js";

const AD = {
  doku: { dilimli: "Dilimli", burgulu: "Burgulu", yildizli: "Yıldızlı", duz: "Düz" },
  oge: { ev: "Dağ evi", cam: "Çam", kardanadam: "Kardan adam", hediye: "Hediyeler", fener: "Sokak feneri", kopru: "Köprü", yok: "Boş" },
  fon: { dag: "Dağlar", orman: "Orman", koy: "Köy", yok: "Yok" }, gok: { ay: "Ay ve yıldızlar", yildiz: "Kuyruklu yıldız", kar: "Kar taneleri", duz: "Düz" },
};
const YER = ["sol", "orta", "sag"];

function oku() {
  return {
    S: {
      cap: clamp(sayi("ds-cap", 90), ...SINIR.cap), doku: sec("ds-doku", DOKULAR), sol: sec("ds-sol", OGELER), orta: sec("ds-orta", OGELER), sag: sec("ds-sag", OGELER),
      fon: sec("ds-fon", FONLAR), gok: sec("ds-gok", GOKLER), ayak: sec("ds-ayak", ["yok", "var"]),
    },
    A: { pay: clamp(sayi("ds-pay", 0.2), 0.1, 0.4) },
    isim: el("ds-isim").value.trim().slice(0, 18), yil: el("ds-yil").value.trim().slice(0, 12), tip: YAZI_TIPI[el("ds-tip").value] ? el("ds-tip").value : "klasik",
    renk: {
      top: renkOku("ds-renk-top"), cerceve: renkOku("ds-renk-cerceve"), panel: renkOku("ds-renk-cerceve"), yazi: renkOku("ds-renk-yazi"), gok: renkOku("ds-renk-gok"), yildiz: "krem",
      siluet: renkOku("ds-renk-fon"), kar: "beyaz", cam: "koyuyesil", ahsap: "ceviz", vurgu: renkOku("ds-renk-vurgu"), altin: renkOku("ds-renk-altin"),
    },
  };
}

// Yer düğmeleri: seçili yerin öğe ızgarası görünür
let yer = "orta";
function yerBoya() {
  for (const k of YER) {
    const b = document.querySelector(`[data-yer="${k}"]`);
    b.classList.toggle("on", k === yer);
    b.setAttribute("aria-pressed", k === yer ? "true" : "false");
    b.querySelector("small").textContent = AD.oge[el(`ds-${k}`).value] || "Boş";
    el(`ds-${k}-satir`).hidden = k !== yer;
  }
  el("ds-tip-satir").hidden = !el("ds-isim").value.trim() && !el("ds-yil").value.trim();
}
document.querySelectorAll("[data-yer]").forEach((b) => b.addEventListener("click", () => { yer = b.dataset.yer; yerBoya(); }));

/* Filament (g) ve süre (sa): Anycubic Slicer Next, Kobra S1, 0,2 mm, 2 çevre, %10 dolgu ile
   dilimlenen beş topun tablalarına oturtuldu. V mm³, A mm², h mm, n parça */
const kabuk = (p, P) => ({ g: p.A * 0.000866 + p.V * 0.000236, sa: p.A * 3.5e-5 * (P.S.doku === "duz" || P.S.doku === "yildizli" ? 0.92 : 1.1) });
const kabartma = (p) => ({ g: p.V * 0.00124, sa: 0.05 }); // renk değişimi
const OLCUM = {
  top: kabuk, cerceve: kabuk, yazi: kabartma, yildiz: kabartma,
  kar: (p) => ({ g: p.A * 0.000878 + p.V * 0.000119, sa: p.A * 2.17e-5 + p.V * 4.1e-6 + p.h * 0.0125 }),
  gok: (p) => ({ g: p.A * 0.000183 + p.V * 0.000953, sa: 0.004 + p.A * 1.57e-5 + p.h * 0.00515 }),
  siluet: (p) => ({ g: p.A * 0.000228 + p.V * 0.000797, sa: p.A * 1e-4 - p.V * 8.74e-5 }),
  panel: (p) => ({ g: p.A * 0.000586 + p.V * 0.00031, sa: 0.0025 + p.A * 2.2e-5 + p.h * 0.0065 }),
  kucuk: (p) => ({ g: p.A * 0.000687 + p.V * 0.000208, sa: p.A * 2.98e-5 + p.V * 1.72e-5 + p.h * 0.0042 }),
};

const top = (cap, doku, sol, orta, sag, fon, gok, ayak, isim, yil, tip, r) => ({
  "ds-cap": cap, "ds-doku": doku, "ds-sol": sol, "ds-orta": orta, "ds-sag": sag, "ds-fon": fon, "ds-gok": gok, "ds-ayak": ayak, "ds-isim": isim, "ds-yil": yil, "ds-tip": tip,
  "ds-renk-top": r[0], "ds-renk-cerceve": r[1], "ds-renk-yazi": r[2], "ds-renk-gok": r[3], "ds-renk-fon": r[4], "ds-renk-vurgu": r[5], "ds-renk-altin": r[6],
});
const HAZIR = {
  dagevi: top(90, "burgulu", "cam", "ev", "kardanadam", "dag", "ay", "yok", "Yılmaz Ailesi", "2027", "klasik", ["bordo", "bordo", "krem", "lacivert", "buz", "kirmizi", "altin"]),
  koy: top(100, "dilimli", "hediye", "cam", "fener", "koy", "kar", "var", "Mutlu Yıllar", "2027", "el", ["koyuyesil", "altin", "koyuyesil", "lacivert", "mavi", "kirmizi", "altin"]),
  orman: top(90, "yildizli", "cam", "kopru", "ev", "orman", "yildiz", "yok", "Elif & Can", "2027", "klasik", ["beyaz", "beyaz", "bordo", "mor", "adacayi", "bordo", "altin"]),
  ilk: top(90, "dilimli", "hediye", "kardanadam", "cam", "dag", "yildiz", "yok", "Defne", "İlk yılbaşı", "el", ["pembe", "pembe", "bordo", "buz", "beyaz", "pembe", "altin"]),
  dostlar: top(100, "duz", "kardanadam", "ev", "kardanadam", "orman", "kar", "yok", "Kardeşler", "2027", "modern", ["mavi", "mavi", "beyaz", "lacivert", "buz", "turuncu", "gumus"]),
  sade: top(80, "burgulu", "yok", "cam", "yok", "dag", "ay", "yok", "", "2027", "klasik", ["krem", "krem", "bakir", "antrasit", "gumus", "bordo", "bakir"]),
  buyuk: top(120, "burgulu", "kopru", "ev", "fener", "koy", "ay", "var", "Demir Ailesi", "2027", "klasik", ["lacivert", "lacivert", "altin", "mor", "buz", "kirmizi", "altin"]),
};

aracKur({
  on: "ds", genel: "__ADJY_DS", dosya: "SAHNELI_TOP", HAZIR, ilk: "dagevi", yaziAlan: ["ds-isim", "ds-yil"], bakis: [0.36, -1, 0.16],
  gruplar: {
    top: "Topun arkası", cerceve: "Çerçeve", panel: "İsim paneli", yazi: "Panel yazısı", gok: "Gökyüzü", yildiz: "Gök kabartması", siluet: "Fon", kar: "Kar parçaları", cam: "Yeşil parçalar", ahsap: "Ahşap parçalar",
    vurgu: "Renkli parçalar", altin: "Askı ve ışıklar",
  },
  ust: { yazi: "panel", yildiz: "gok" }, oku, formDegisti: yerBoya,
  imza: (P) => JSON.stringify([P.S, P.A, P.isim, P.yil, P.isim || P.yil ? P.tip : ""]),
  kur(P) {
    const s = P.S.cap / 90, l = [];
    const a = yaziKontur([{ m: P.isim, h: YAZI.isim.h * s }], P.tip, YAZI.isim.enCok * s), b = yaziKontur([{ m: P.yil, h: YAZI.yil.h * s * (P.isim ? 1 : 1.5) }], P.tip, (P.isim ? YAZI.yil.enCok : 40) * s);
    if (a) l.push({ dong: a.dong, y: b ? -20.1 : -22.6 });
    if (b) l.push({ dong: b.dong, y: a ? -28.2 : -22.6 });
    return sahneliTop(G, P.S, P.A, l);
  },
  olcum: (k, p, P) => (OLCUM[k] || OLCUM.kucuk)(p, P),
  olcu: (s) => `Ø${f1(s.o.cap / 10)} cm · askısıyla ${f1(s.o.boy / 10)} cm`,
  tablo: (s) => [["Top", `Ø${s.P.S.cap} mm, ${AD.doku[s.P.S.doku]}`], ["Sahne", YER.map((k) => AD.oge[s.P.S[k]]).join(", ")], ["Fon ve gök", `${AD.fon[s.P.S.fon]} · ${AD.gok[s.P.S.gok]}`]],
  bilgi: (s) => [
    ["Cap_mm", s.P.S.cap], ["Doku", AD.doku[s.P.S.doku]], ["Sol", AD.oge[s.P.S.sol]], ["Orta", AD.oge[s.P.S.orta]], ["Sag", AD.oge[s.P.S.sag]], ["Fon", AD.fon[s.P.S.fon]], ["Gok", AD.gok[s.P.S.gok]],
    ["Ayak", s.P.S.ayak === "var" ? "Var" : "Yok"], ["Isim", s.P.isim || "-"], ["Alt_satir", s.P.yil || "-"], ["Yazi_tipi", YAZI_TIPI[s.P.tip].ad],
  ],
});
