/* ==========================================================================
   DUKTUR BÖCEK — ayarlar, hazır böcekler; geometri geometri.js'te
   ========================================================================== */
import { el, clamp, G, f1, sec, renkOku, yaziKontur, aracKur, YAZI_TIPI } from "../../_adjy/figur-arayuz.js";
import { sayi } from "../../_adjy/arac-ortak.js";
import { KISILER, KIYAFETLER, DESENLER, ANTENLER, KAIDELER, SINIR, YAZI, figurOku, bocek } from "./geometri.js";

const AD = {
  kisi: { duktur: "Duktur", diva: "Diva", ikili: "Diva ile Duktur" }, kiyafet: { yok: "Sade", forma: "Taraftar forması", onluk: "Doktor önlüğü" }, desen: { cubuk: "Çubuklu", parcali: "Parçalı", bant: "Bantlı", duz: "Düz" },
  anten: { kavisli: "Kavisli", yay: "Yaylı", kirik: "Sargılı", kalp: "Kalpli" }, kaide: { yuvarlak: "Yuvarlak", terlik: "Terlik", kare: "Köşeli" },
};
const yaz = (id, n) => el(`db-${id}`).value.trim().slice(0, n);

function oku() {
  const S = {
    kisi: sec("db-kisi", KISILER), kiyafet: sec("db-kiyafet", KIYAFETLER), desen: sec("db-desen", DESENLER), anten: sec("db-anten", ANTENLER), kaide: sec("db-kaide", KAIDELER),
    tac: el("db-tac").value !== "yok", boy: clamp(sayi("db-boy", 115), ...SINIR.boy),
  };
  if (S.kisi === "ikili") S.boy = Math.min(S.boy, SINIR.ikili);
  if (S.kisi === "diva") S.kiyafet = "yok";
  if (S.kiyafet !== "forma") S.desen = "duz";
  const r = (k) => renkOku(`db-renk-${k}`), onluk = S.kiyafet === "onluk", f1r = r("forma1"), f2r = r("forma2");
  return {
    S, A: { pay: clamp(sayi("db-pay", 0.2), 0.1, 0.4) }, tip: YAZI_TIPI[el("db-tip").value] ? el("db-tip").value : "modern",
    isim: yaz("isim", 10), no: yaz("no", 3), gogus: S.kiyafet === "forma" ? yaz("gogus", 10) : "", y1: yaz("y1", 18), b1: yaz("b1", 18), b2: yaz("b2", 20), b3: S.kisi === "ikili" ? yaz("b3", 18) : "",
    renk: {
      govde: r("govde"), kabuk: r("kabuk"), goz: "beyaz", bebek: "siyah", yuz: r("govde"), dudak: "kirmizi", boa: r("boa"), tac: "sari", onluk: "beyaz", stetoskop: "siyah", ayna: "tas",
      forma1: f1r, forma2: f2r, isimlik: onluk ? "beyaz" : f1r, isimyazi: onluk ? "kirmizi" : f2r, kaide: r("kaide"), kaideyazi: r("yazi"), kayis: r("kayis"), balon: "beyaz", balonyazi: "siyah",
    },
  };
}
function formDegisti() {
  const v = (id) => el(`db-${id}`).value, gizle = (id, g) => { el(`db-${id}-satir`).hidden = g; }, diva = v("kisi") === "diva", ikili = v("kisi") === "ikili", forma = !diva && v("kiyafet") === "forma";
  el("grup-kiyafet").hidden = diva;
  gizle("tac", v("kisi") === "duktur"); gizle("renk-boa", v("kisi") === "duktur"); gizle("b3", !ikili);
  for (const k of ["desen", "renk-forma1", "gogus"]) gizle(k, !forma);
  gizle("renk-forma2", !forma);
  for (const k of ["isim", "no"]) gizle(k, diva || v("kiyafet") === "yok");
  gizle("renk-kayis", v("kaide") !== "terlik"); gizle("tip", !v("y1").trim());
  el("db-boy-not").hidden = !ikili || sayi("db-boy", 115) <= SINIR.ikili;
}

/* Filament (g) ve süre (sa): Anycubic Slicer Next, Kobra S1, 0,16 mm, 2 çevre, %10 dolgu, figür parçaları
   ağaç destekli. Dört kurulumun 33 tablasına oturtuldu. V mm³, A mm², h mm. Her grup bir filament değişimi (DK) */
const DK = 0.05, COK = { cubuk: 18, parcali: 2, bant: 10, duz: 0 };
const OLCUM = {
  govde: (p) => ({ g: p.V * 1.76e-4 + p.A * 1.81e-3, sa: p.A * 1.17e-4 + p.h * 0.0072 }),
  kabuk: (p) => ({ g: p.V * 3.49e-4 + p.A * 9.7e-4, sa: p.A * 8.2e-5 + p.h * 0.0045 }),
  yuz: (p) => ({ g: p.V * 9.05e-4, sa: p.V * 9.2e-5 }), goz: (p) => ({ g: p.V * 2.77e-3, sa: 0.04 + p.V * 2.5e-4 }), bebek: (p) => ({ g: p.V * 2e-3, sa: 0.011 }), dudak: (p) => ({ g: p.V * 1.84e-3, sa: 0.045 }),
  boa: (p) => ({ g: p.A * 1.39e-3, sa: p.A * 1.45e-4 }), tac: (p) => ({ g: p.V * 1.74e-3, sa: 0.02 + p.V * 2.2e-4 }), onluk: (p) => ({ g: p.A * 9.55e-4, sa: p.A * 9.2e-5 }),
  stetoskop: (p) => ({ g: p.V * 3.5e-3, sa: p.V * 3.8e-4 }), ayna: (p) => ({ g: p.V * 3.2e-3, sa: p.V * 5.4e-4 }),
  forma1: (p) => ({ g: p.V * 1.83e-3, sa: p.V * 1.72e-4 }), forma2: (p, P) => ({ g: p.V * 1.83e-3, sa: p.V * 1.72e-4 + COK[P.S.desen] * DK }),
  isimlik: (p) => ({ g: p.V * 1.22e-3, sa: p.V * 8.5e-5 }), kaide: (p) => ({ g: p.V * 4.24e-4, sa: p.V * 1.19e-5 }), balon: (p) => ({ g: p.V * 9.2e-4, sa: p.V * 4.1e-5 }), kayis: (p) => ({ g: p.V * 8.2e-4, sa: p.V * 6.7e-5 }),
};
const olcum = (k, p, P) => { const o = OLCUM[k]?.(p, P) || { g: p.V * 0.00124, sa: 0 }; return { g: o.g, sa: o.sa + DK }; };

const hazir = (o, r) => ({
  "db-kisi": o.kisi || "duktur", "db-kiyafet": o.kiyafet || "yok", "db-desen": o.desen || "cubuk", "db-anten": o.anten || "kavisli", "db-tac": o.tac || "var", "db-kaide": o.kaide || "yuvarlak", "db-boy": o.boy || 115,
  "db-isim": o.isim ?? "DUKTUR", "db-no": o.no ?? "112", "db-gogus": o.gogus ?? "LÜLÜLÜ", "db-b1": o.b1 || "", "db-b2": o.b2 || "", "db-b3": o.b3 || "", "db-y1": o.y1 || "", "db-tip": o.tip || "modern",
  "db-renk-govde": r[0], "db-renk-kabuk": r[1], "db-renk-kaide": r[2], "db-renk-yazi": r[3], "db-renk-boa": r[4] || "kirmizi", "db-renk-kayis": r[5] || "mavi", "db-renk-forma1": r[6] || "sari", "db-renk-forma2": r[7] || "lacivert",
});
const HAZIR = {
  yetisin: hazir({ kiyafet: "onluk", b1: "Geldim geldim!", y1: "Acil Servis" }, ["ceviz", "ceviz", "beyaz", "kirmizi"]),
  lululu: hazir({ kisi: "ikili", kiyafet: "onluk", b1: "LÜLÜLÜ!", b2: "Duktur yok mu duktur?", b3: "Geldim geldim!", y1: "Acil Servis", boy: 105 }, ["ceviz", "ceviz", "beyaz", "kirmizi"]),
  sarilacivert: hazir({ kiyafet: "forma", b1: "Şampiyon biziz!", y1: "Taraftar" }, ["ceviz", "ceviz", "siyah", "sari", "kirmizi", "mavi", "sari", "lacivert"]),
  sarikirmizi: hazir({ kiyafet: "forma", desen: "parcali", b1: "Bastır!", b2: "Duktur arkanda", y1: "Taraftar" }, ["ceviz", "ceviz", "kirmizi", "sari", "kirmizi", "mavi", "sari", "kirmizi"]),
  siyahbeyaz: hazir({ kiyafet: "forma", anten: "yay", b1: "Hakem duktur ister!", y1: "Taraftar" }, ["ceviz", "ceviz", "siyah", "beyaz", "kirmizi", "mavi", "beyaz", "siyah"]),
  bordomavi: hazir({ kiyafet: "forma", desen: "bant", b1: "Uy duktur!", y1: "Taraftar" }, ["ceviz", "ceviz", "mavi", "beyaz", "kirmizi", "mavi", "bordo", "mavi"]),
  diva: hazir({ kisi: "diva", anten: "kalp", b1: "Duktur yok mu", b2: "duktur?", y1: "Diva" }, ["ceviz", "ceviz", "mor", "beyaz"]),
  terlik: hazir({ anten: "kirik", kaide: "terlik", b1: "LÜLÜLÜ!", b2: "Duktur yok mu?", y1: "Terlikten Kurtulan" }, ["ceviz", "ceviz", "beyaz", "mavi", "kirmizi", "mavi"]),
};

const FIGUR = {};
await Promise.all(["duktur", "diva"].map(async (ad) => {
  const r = await fetch(new URL(`../figur/${ad}.bin`, import.meta.url));
  if (!r.ok) throw new Error(`Figür yüklenemedi: ${ad}`);
  FIGUR[ad] = figurOku(await r.arrayBuffer());
}));

const S_ = await aracKur({
  on: "db", genel: "__ADJY_DB", dosya: "DUKTUR_BOCEK", HAZIR, ilk: "yetisin", yaziAlan: ["db-isim", "db-no", "db-gogus", "db-b1", "db-b2", "db-b3", "db-y1"], bakis: [0.36, -1, 0.3],
  gruplar: { govde: "Gövde", kabuk: "Kanat, başlık, anten", goz: "Göz", bebek: "Göz bebeği", yuz: "Diva yüzü", dudak: "Dudak", boa: "Atkı", tac: "Taç", onluk: "Önlük", stetoskop: "Stetoskop", ayna: "Alın aynası", forma1: "Forma 1. renk", forma2: "Forma 2. renk", isimlik: "İsim levhası", isimyazi: "İsim yazısı", kaide: "Kaide", kaideyazi: "Kaide yazısı", kayis: "Terlik bandı", balon: "Balon", balonyazi: "Balon yazısı" },
  ust: { forma2: "forma1", isimyazi: "isimlik", kaideyazi: "kaide", balonyazi: "balon" }, oku, formDegisti,
  imza: (P) => JSON.stringify([P.S, P.A, P.isim, P.no, P.gogus, P.y1, P.b1, P.b2, P.b3, P.y1 ? P.tip : ""]),
  esik: (g) => (/^(kaide|kayis|balon|isim|forma|onluk)/.test(g) ? 34 : 60),
  kur(P) {
    const k = P.S.boy / 100, Y = FIGUR.duktur.yatak, sig = (sat, w, h, o) => { let c = null; for (let q = 1; q > 0.4; q -= 0.08) { c = yaziKontur(sat.map((s) => ({ ...s, h: s.h * q })), "modern", w, o); if (!c || c.h <= h) break; } return c; };
    const kiy = P.S.kiyafet !== "yok", bal = (a, b) => yaziKontur([{ m: a, h: YAZI.balon }, { m: b, h: a ? YAZI.balon * 0.8 : YAZI.balon }], "modern", YAZI.balonEn, { ara: 2.2 });
    return bocek(G, FIGUR, P.S, P.A, {
      sirt: kiy ? sig([{ m: P.isim, h: 3 * k }, { m: P.no, h: (P.isim ? 8 : 10) * k }], Y.sirt.w * k - 0.8, Y.sirt.h * k - 1.4, { ara: 1.3 * k, kalin: 0.16 }) : null,
      gogus: P.gogus ? sig([{ m: P.gogus, h: 2.9 * k }], Y.on.w * k - 0.6, Y.on.h * k - 0.8, { kalin: 0.14 }) : null,
      kaide: yaziKontur([{ m: P.y1, h: YAZI.kaide }], P.tip, P.S.kisi === "ikili" ? 90 * k : 46 * k), balon: bal(P.b1, P.b2), balon2: bal(P.b3, ""),
    });
  },
  olcum,
  olcu: (s) => `${f1(s.o.figur / 10)} cm boyunda · kaide ${f1(s.o.kaideEn / 10)} × ${f1(s.o.kaideDerin / 10)} cm`,
  tablo: (s) => [
    ["Karakter", AD.kisi[s.P.S.kisi]], ["Kıyafet", s.P.S.kiyafet === "forma" ? `${AD.kiyafet.forma}, ${AD.desen[s.P.S.desen].toLocaleLowerCase("tr")}` : AD.kiyafet[s.P.S.kiyafet]], ["Anten", AD.anten[s.P.S.anten]], ["Devrilme açısı", `${f1(s.o.aci, 1)}°`],
  ],
  bilgi: (s) => [
    ["Karakter", AD.kisi[s.P.S.kisi]], ["Kiyafet", AD.kiyafet[s.P.S.kiyafet]], ["Desen", s.P.S.kiyafet === "forma" ? AD.desen[s.P.S.desen] : "-"], ["Anten", AD.anten[s.P.S.anten]], ["Kaide", AD.kaide[s.P.S.kaide]], ["Buyukluk_yuzde", s.P.S.boy],
    ["Sirt_ismi", s.P.isim || "-"], ["Sirt_no", s.P.no || "-"], ["Gogus", s.P.gogus || "-"], ["Balon", [s.P.b1, s.P.b2].filter(Boolean).join(" / ") || "-"], ["Duktur_balonu", s.P.b3 || "-"], ["Kaide_yazisi", s.P.y1 || "-"], ["Yazi_tipi", YAZI_TIPI[s.P.tip].ad], ["Devrilme_acisi", f1(s.o.aci, 1)],
  ],
});
// Güneş daha önden: balonun ve formanın yüzü figürün gölgesinde kalmasın
const isik = S_.isik;
S_.isik = (b) => { isik(b); const t = S_.gunes.target.position, r = S_.gunes.position.distanceTo(t); S_.gunes.position.set(t.x - r * 0.42, t.y - r * 0.78, t.z + r * 0.46); };
S_.isik(S_.kutu); S_.kirli = true;
