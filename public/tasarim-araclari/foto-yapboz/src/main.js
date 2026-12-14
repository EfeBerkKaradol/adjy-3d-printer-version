/* ==========================================================================
   FOTOĞRAFLI YAPBOZ

   Fotoğraf 2–4 filament rengine ayrılır, gerçek geçmeli parçalara kesilir.
     yapboz   → bütün parçalar çözülmüş dizilişte, aralarında geçme boşluğu.
                Fotoğraf yüzü tablaya basılır: renkler yalnız ilk katmanlarda
                değişir, gövde tek renk devam eder (pürüzsüz ön yüz).
     çerçeve  → parçaların oturduğu tepsi: taban + kenar, altta yazı bandı,
                kalp ya da yıldız kabartması, parmak boşluğu.
     ayak     → çerçeveyi 15° yatık tutan eğik yarıklı takoz.

   Görünüş yönünde (fotoğraf üstte) kurulur; STL baskı yönünde çıkar
   (bkz. ../_adjy/foto-ortak.js).
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, maske, maskeBirlestir, maskeDoluMu, asindir,
  maskedenKati, hacim, olcum, stl, indir, dosyaAdi, csv, formBagla, alanlariYaz, tabloYaz, sureYaz,
  pahliKati, maskeCiz, maskeKopya, yaziSigdir, yuvarlakKutu, yaziTipleriniBekle,
} from "../../_adjy/arac-ortak.js";
import {
  FILAMENT_HEX, FILAMENT_AD, fotoModeli, inceEtiket, alfaOku, etiketKatisi, yuzAsagi, yapbozKes, egikAyak,
  gecikmeli, yuvaDugmeleriniBoya,
} from "../../_adjy/foto-ortak.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const ORNEK = {
  portre: "../_adjy/ornek-foto/portre.jpg", sehir: "../_adjy/ornek-foto/sehir.jpg", dag: "../_adjy/ornek-foto/dag.jpg",
  gunbatimi: "../_adjy/ornek-foto/gunbatimi.jpg", balon: "../_adjy/ornek-foto/balon.jpg", cicek: "../_adjy/ornek-foto/cicek.jpg",
};
const YAZI_TIPI = { yazi: { aile: '"Righteous"', agirlik: 400 } };
const CERCEVE = { taban: 1.2, pay: 0.5, kenar: 9, bant: 17, ust: 0.4, kabartma: 0.8 };
const ORAN = { yatay: [4, 3], dikey: [3, 4], kare: [1, 1] };

function oku() {
  const [ox, oy] = ORAN[el("fy-oran").value] || ORAN.yatay;
  const boy = clamp(sayi("fy-boy", 180), 100, 200);
  const W = ox >= oy ? boy : Math.round((boy * ox) / oy), H = oy >= ox ? boy : Math.round((boy * oy) / ox);
  const sutun = Math.round(clamp(sayi("fy-sutun", 8), 3, Math.min(12, Math.floor(W / 10))));
  const satir = Math.round(clamp((sutun * H) / W, 2, 16));
  const cerceve = el("fy-cerceve").value;
  return {
    W, H, sutun, satir,
    tohum: Math.round(clamp(sayi("fy-tohum", 7), 1, 99)),
    cerceve,
    yazi: cerceve === "yok" ? "" : el("fy-yazi").value.trim(),
    yaziX: sayi("fy-yazi-x", 0),
    yaziS: clamp(sayi("fy-yazi-s", 100), 50, 115) / 100,
    ayak: cerceve !== "yok" && el("fy-ayak").checked,
    govde: Math.round(clamp(sayi("fy-govde", 1), 1, 4)) - 1,
    renkCerceve: Math.round(clamp(sayi("fy-renk-cerceve", 1), 1, 4)) - 1,
    renkYazi: Math.round(clamp(sayi("fy-renk-yazi", 4), 1, 4)) - 1,
    T: clamp(sayi("fy-kalin", 2.4), 2, 3.2),
    tc: clamp(sayi("fy-renk-kat", 0.8), 0.4, 1.2),
    bosluk: clamp(sayi("fy-bosluk", 0.3), 0.2, 0.5),
    px: clamp(sayi("fy-px", 5), 4, 6),
  };
}

function kalpCiz(c, x, y, s) {
  c.moveTo(x, y - s * 0.95);
  c.bezierCurveTo(x - s * 1.5, y - s * 0.05, x - s * 0.8, y + s * 1.05, x, y + s * 0.4);
  c.bezierCurveTo(x + s * 0.8, y + s * 1.05, x + s * 1.5, y - s * 0.05, x, y - s * 0.95);
  c.closePath();
}
function yildizCiz(c, x, y, s) {
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? s * 0.45 : s;
    i ? c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)) : c.moveTo(x + r * Math.cos(a), y + r * Math.sin(a));
  }
  c.closePath();
}

/** Çerçevenin ölçüleri (mm); yb: bant ortası, çerçeve merkezine göre */
function cerceveOlcu(P) {
  const C = CERCEVE;
  const bant = P.yazi || P.cerceve === "kalp" || P.cerceve === "yildiz" ? C.bant : C.kenar;
  const gen = P.W + 2 * C.pay + 2 * C.kenar, yuk = P.H + 2 * C.pay + C.kenar + bant;
  return { bant, gen, yuk, kayY: (bant - C.kenar) / 2, yb: -yuk / 2 + bant / 2 };
}

/**
 * Bant yazısının etkin yeri: kaydırma ve boyut, bantta kalacak kadar sınırlanır
 * (kalp/yıldız varsa onlara değmez). Varsayılan (0 mm, %100) eski yerleşimin aynısı.
 */
const olcer = document.createElement("canvas").getContext("2d");
function yaziYeri(P, O) {
  if (!P.yazi) return null;
  const tip = YAZI_TIPI.yazi;
  const kalpli = P.cerceve === "kalp" || P.cerceve === "yildiz";
  const sinir = kalpli ? O.gen * 0.355 - O.bant * 0.24 * 1.5 - 1 : O.gen / 2 - 5;
  const kw = P.yaziS <= 1 ? O.gen * 0.6 * P.yaziS : Math.max(O.gen * 0.6, Math.min(O.gen * 0.6 * P.yaziS, 2 * sinir));
  const kh = O.bant * 0.5 * P.yaziS;
  // yaziSigdir'in sığdırma hesabı: 100 px'te ölçülür, orantılanır
  olcer.font = `${tip.agirlik} 100px ${tip.aile}`;
  const m = olcer.measureText(P.yazi);
  const boy = kh * 1.25;
  const w0 = (m.width * boy) / 100;
  const h0 = (((m.actualBoundingBoxAscent || 72) + (m.actualBoundingBoxDescent || 0)) * boy) / 100;
  const f = Math.min(1, kw / Math.max(1e-6, w0), kh / Math.max(1e-6, h0));
  const tw = w0 * f, th = h0 * f;
  const lim = Math.max(0, sinir - tw / 2);
  const x = clamp(P.yaziX, -lim, lim);
  return { x, s: P.yaziS, kw, kh, kutu: { cx: x, cy: O.yb - O.kayY, w: tw, h: th } };
}

/** Çerçeve: taban + kenar (tek renk) ve bant kabartması (ikinci renk) */
function cerceveKur(P) {
  const C = CERCEVE;
  const O = cerceveOlcu(P);
  const { bant, gen, yuk, kayY } = O;
  const Y = yaziYeri(P, O);
  const px = 5;
  const dis = (c) => { c.beginPath(); yuvarlakKutu(c, -gen / 2, -yuk / 2, gen, yuk, 6); c.fill(); };
  const yuva = (c) => { c.beginPath(); yuvarlakKutu(c, -P.W / 2 - C.pay, kayY - P.H / 2 - C.pay, P.W + 2 * C.pay, P.H + 2 * C.pay, 2.4); c.fill(); };
  const hKenar = P.T + C.ust;

  const taban = maske(gen + 2, yuk + 2, px, dis);
  const kenar = maske(gen + 2, yuk + 2, px, dis);
  maskeCiz(kenar, yuva, "destination-out");
  // Parmak boşluğu: sağ kenarın ortasında, parçayı kaldırmak için
  maskeCiz(kenar, (c) => { c.beginPath(); c.arc(gen / 2 - C.kenar, kayY, 8, 0, Math.PI * 2); c.fill(); }, "destination-out");

  const yb = -yuk / 2 + bant / 2;
  const sus = maske(gen + 2, yuk + 2, px, (c) => {
    if (Y) yaziSigdir(c, P.yazi, [Y.x, yb, Y.kw, Y.kh], YAZI_TIPI.yazi, 0.4);
    const ciz = P.cerceve === "kalp" ? kalpCiz : P.cerceve === "yildiz" ? yildizCiz : null;
    if (!ciz) return;
    const s = bant * 0.24;
    c.beginPath();
    if (P.yazi) {
      for (const x of [-gen * 0.42, -gen * 0.355, gen * 0.355, gen * 0.42]) ciz(c, x, yb, s);
    } else {
      const n = Math.max(5, Math.round(gen / 26) | 1);
      for (let i = 0; i < n; i++) ciz(c, -gen * 0.42 + (gen * 0.84 * i) / (n - 1), yb, i % 2 ? s * 0.72 : s);
    }
    c.fill();
  });
  // İç şerit: yuvanın çevresinde ikinci renkte ince bir çizgi (paspartu gibi).
  // Yalın çerçevede (düz, yazısız) yok: o tek renk kalır.
  if (P.cerceve !== "duz" || P.yazi) {
    const cevre = (c, pay) => yuvarlakKutu(c, -P.W / 2 - C.pay - pay, kayY - P.H / 2 - C.pay - pay, P.W + 2 * (C.pay + pay), P.H + 2 * (C.pay + pay), 2.4 + pay);
    const serit = maske(gen + 2, yuk + 2, px, (c) => { c.beginPath(); cevre(c, 2.9); c.fill(); });
    maskeCiz(serit, (c) => { c.beginPath(); cevre(c, 1.7); c.fill(); }, "destination-out");
    maskeBirlestir(sus, serit, "lighter");
  }
  maskeBirlestir(sus, asindir(maskeKopya(kenar), 1.4), "destination-in");

  const gTaban = maskedenKati(taban, C.taban, 0);
  const gKenar = pahliKati(kenar, hKenar, C.taban, 0.6, 3);
  const gSus = maskeDoluMu(sus) ? pahliKati(sus, C.kabartma, C.taban + hKenar, 0.2, 1) : null;
  const govde = mergeGeometries([gTaban, gKenar].map((g) => (g.index ? g.toNonIndexed() : g)), false);
  govde.computeVertexNormals();
  for (const g of [govde, gSus]) g?.translate(0, -kayY, 0);
  return { govde, sus: gSus, gen, yuk, kalin: C.taban + hKenar, kayY };
}

/** İki ayrı ayak: tek uzun takoz yerine az filament, geniş basış */
function ikiAyak(gen, kalin, yuk) {
  const a = egikAyak({ boy: 26, yarik: kalin + 0.35, egim: 15, levha: yuk });
  const sag = a.geo.clone();
  a.geo.translate(-gen * 0.27, 0, 0);
  sag.translate(gen * 0.27, 0, 0);
  const geo = mergeGeometries([a.geo, sag], false);
  geo.computeVertexNormals();
  return { geo, derinlik: a.derinlik, yukseklik: a.yukseklik };
}

// ---------------------------------------------------------------- KUR
const S_ = sahneKur({ tuval: el("fy-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.08, -0.5, 0.95);
const mat = [0, 1, 2, 3].map(() => malzeme(0x888888));
const matCerceve = malzeme(0x888888), matSus = malzeme(0x888888), matAyak = malzeme(0x888888);
let SON = null;
const yenile = gecikmeli(() => S_.yenile?.(), 120);
const FOTO = fotoModeli("fy", yenile, ORNEK);

// ---------------------------------------------------------------- 2B YERLEŞİM
// Fotoğrafın yüzdeki kutusu (mm, yapboz merkezi 0, y yukarı). Asıl durum
// zoom / kx / ky; düzenleyici gizli fy-foto-x/y alanlarına mm yazar, burada
// kx / ky'ye çevrilir (o alanlar kayda girmez, hep buradan türetilir).
function fotoKutusu(P) {
  const r = FOTO.resim;
  if (!r) return null;
  const s = Math.max(P.W / r.width, P.H / r.height) * clamp(sayi("fy-zoom", 1), 1, 3);
  const w = r.width * s, h = r.height * s;
  const px = Math.max(0, (w - P.W) / 2), py = Math.max(0, (h - P.H) / 2);
  return { w, h, px, py, cx: -clamp(sayi("fy-kx", 0), -1, 1) * px, cy: -clamp(sayi("fy-ky", 0), -1, 1) * py };
}
function kirpmaEsitle() {
  const k = fotoKutusu(oku());
  if (!k) return;
  for (const [id, p, c] of [["fy-foto-x", k.px, k.cx], ["fy-foto-y", k.py, k.cy]]) {
    const e = el(id), m = Math.floor(p * 10) / 10;
    e.min = String(-m);
    e.max = String(m);
    e.value = String(Math.round(c * 10) / 10);
  }
}
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id !== "fy-foto-x" && t.id !== "fy-foto-y") return kirpmaEsitle();
  const k = fotoKutusu(oku());
  if (!k) return;
  const yatay = t.id === "fy-foto-x", p = yatay ? k.px : k.py;
  const hedef = el(yatay ? "fy-kx" : "fy-ky");
  hedef.value = String(p > 0.05 ? Math.round(clamp(-sayi(t.id, 0) / p, -1, 1) * 1000) / 1000 : 0);
  const bagli = document.querySelector(`[data-bagli="${hedef.id}"]`);
  if (bagli) bagli.value = hedef.value;
});
function yerlesim() {
  const P = oku();
  const f = fotoKutusu(P);
  if (!f) return null;
  const C = P.cerceve !== "yok" ? cerceveOlcu(P) : null;
  const Y = C ? yaziYeri(P, C) : null;
  // Yüz: çerçeve (yoksa yapboz); fotoğraf yüzden büyükse tuval onu da kapsar
  const yx = C ? C.gen / 2 : P.W / 2, yy = C ? C.yuk / 2 + C.kayY : P.H / 2;
  const kontur = C ? yuvarlakKontur(C.gen, C.yuk, 6, -C.kayY) : yuvarlakKontur(P.W, P.H, 1.6, 0);
  return {
    w: 2 * Math.max(yx, Math.abs(f.cx) + f.w / 2),
    h: 2 * Math.max(yy, Math.abs(f.cy) + f.h / 2),
    kontur,
    guvenli: { w: P.W, h: P.H },
    ogeler: { foto: { kutu: { cx: f.cx, cy: f.cy, w: f.w, h: f.h } }, yazi: Y ? { kutu: Y.kutu } : null },
  };
}
/** Köşeleri r yuvarlak dikdörtgenin konturu (mm, merkez (0, dy)) */
function yuvarlakKontur(W, H, r, dy) {
  const p = [];
  const k = [[W / 2 - r, H / 2 - r, 0], [-W / 2 + r, H / 2 - r, 90], [-W / 2 + r, -H / 2 + r, 180], [W / 2 - r, -H / 2 + r, 270]];
  for (const [x, y, a0] of k) for (let i = 0; i <= 6; i++) {
    const a = ((a0 + (90 * i) / 6) * Math.PI) / 180;
    p.push([x + r * Math.cos(a), y + dy + r * Math.sin(a)]);
  }
  return p;
}

function kur() {
  if (!FOTO.hazir) return;
  const P = oku();
  const R = FOTO.etiketle(P.W, P.H, 0.5);
  if (P.govde >= R.n) P.govde = 0;
  if (P.renkCerceve >= R.n) P.renkCerceve = 0;
  if (P.renkYazi >= R.n) P.renkYazi = R.n - 1;

  // Dış hat ve geçme kesimleri
  const tut = maske(P.W, P.H, P.px, (c) => { c.beginPath(); yuvarlakKutu(c, -P.W / 2, -P.H / 2, P.W, P.H, 1.6); c.fill(); });
  maskeCiz(tut, (c) => yapbozKes(c, P.W, P.H, P.sutun, P.satir, P.tohum, P.bosluk), "destination-out");
  const alfa = alfaOku(tut);
  const ince = inceEtiket(R.et, R.cw, R.ch, P.W, P.H, tut.w, tut.h, P.px);

  const renkGeo = [];
  for (let k = 0; k < R.n; k++) renkGeo.push(etiketKatisi(ince, tut.w, tut.h, P.px, alfa, k, P.tc, P.T - P.tc));
  const govde = etiketKatisi(ince, tut.w, tut.h, P.px, alfa, -1, P.T - P.tc, 0);
  renkGeo[P.govde] = renkGeo[P.govde] ? mergeGeometries([renkGeo[P.govde], govde], false) : govde;
  renkGeo[P.govde].computeVertexNormals();

  const C = P.cerceve !== "yok" ? cerceveKur(P) : null;
  // Yazı yeri sınırlandıysa alan etkin değeri gösterir (olay tetiklenmez)
  const Y = C ? yaziYeri(P, cerceveOlcu(P)) : null;
  if (Y && Math.abs(sayi("fy-yazi-x", 0) - Y.x) > 0.051) el("fy-yazi-x").value = String(+Y.x.toFixed(1));
  kirpmaEsitle();
  const A = P.ayak && C ? ikiAyak(C.gen, C.kalin, C.yuk) : null;

  // Sahne: yapboz çerçevenin yuvasında
  const z0 = C ? CERCEVE.taban : 0;
  const aglar = [];
  renkGeo.forEach((g, k) => {
    if (!g) return;
    mat[k].color.set(R.hex[k]);
    const m = ag(g, mat[k], `renk${k + 1}`);
    m.position.z = z0;
    aglar.push(m);
  });
  if (C) {
    matCerceve.color.set(R.hex[P.renkCerceve]);
    matSus.color.set(R.hex[P.renkYazi]);
    aglar.push(ag(C.govde, matCerceve, "cerceve"));
    if (C.sus) aglar.push(ag(C.sus, matSus, "cerceveYazi"));
  }
  if (A) {
    matAyak.color.set(R.hex[P.renkCerceve]);
    const m = ag(A.geo, matAyak, "ayak");
    m.position.y = -(C.yuk / 2 + C.kayY) - 10 - A.derinlik / 2;
    aglar.push(m);
  }
  S_.modeliYaz(aglar);

  const vRenk = renkGeo.map((g) => hacim(g));
  const vCerceve = C ? hacim(C.govde) + hacim(C.sus) : 0;
  const vAyak = A ? hacim(A.geo) : 0;
  const katman = Math.round(P.tc / 0.2);
  const o = olcum(vRenk.reduce((a, b) => a + b, 0) + vCerceve + vAyak, 0);
  o.sureSaat += (katman * (R.n - 1) * 1.6) / 60; // renk değişimi ≈ 1,6 dk
  SON = { P, R, renkGeo, C, A, vRenk, vCerceve, vAyak, olcum: o };

  bilgiYaz();
  if (!S_.elleOynandi) S_.ortala();
  window.__ADJY_FY = {
    hazir: true,
    olcum: o,
    olcu: `${P.W} × ${P.H} mm · ${P.sutun * P.satir} parça`,
    renkler: R.slot.map((k) => FILAMENT_AD[k]).join(", "),
    yerlesim,
  };
}

function bilgiYaz() {
  const { P, R, C, A, vRenk, vCerceve, vAyak, olcum: o } = SON;
  const parca = P.sutun * P.satir;
  el("fy-olcu").textContent = `${P.W} × ${P.H} mm · ${parca} parça`;
  for (let i = 1; i <= 4; i++) el(`fy-renk-${i}-satir`).hidden = i > R.n;
  for (const id of ["fy-yazi-satir", "fy-renk-cerceve-satir", "fy-renk-yazi-satir", "fy-ayak-satir"]) el(id).hidden = !C;
  for (const on of ["fy-govde", "fy-renk-cerceve", "fy-renk-yazi"]) yuvaDugmeleriniBoya(on, R.hex);
  const uyarilar = [];
  const S = Math.min(P.W / P.sutun, P.H / P.satir);
  if (S < 13) uyarilar.push("Parçalar 13 mm'den küçük: geçmeler ince kalır");
  if (!FOTO.kullanici) uyarilar.push("Örnek fotoğraf: kendi fotoğrafınızı yükleyin");
  const u = el("fy-uyari");
  u.hidden = !uyarilar.length;
  u.textContent = uyarilar.join(" · ");
  for (let i = 1; i <= 4; i++) el(`fy-stl-r${i}`).hidden = !SON.renkGeo[i - 1];
  el("fy-stl-cerceve").hidden = !C;
  el("fy-stl-cerceve-yazi").hidden = !(C && C.sus);
  el("fy-stl-ayak").hidden = !A;
  tabloYaz(el("fy-tablo"), [
    ["Yapboz", `${P.W} × ${P.H} × ${P.T.toFixed(1)} mm`],
    ["Parça", `${P.sutun} × ${P.satir} = ${parca} · ≈ ${S.toFixed(0)} mm`],
    ["Renkler", R.slot.map((k, i) => `${i + 1} ${FILAMENT_AD[k]} %${Math.round(R.pay[i] * 100)}`).join(" · ")],
    ["Gövde", `${P.govde + 1} ${FILAMENT_AD[R.slot[P.govde]]}`],
    ["Renk katı", `${P.tc.toFixed(1)} mm · ${Math.round(P.tc / 0.2)} katman · ≈ ${Math.round(P.tc / 0.2) * (R.n - 1)} değişim`],
    ["Yapboz hacmi", `${(vRenk.reduce((a, b) => a + b, 0) / 1000).toFixed(1)} cm³`],
    ["Çerçeve", C ? `${C.gen.toFixed(0)} × ${C.yuk.toFixed(0)} × ${C.kalin.toFixed(1)} mm · ${(vCerceve / 1000).toFixed(1)} cm³` : "yok"],
    ["Ayak", A ? `2 adet · ${(vAyak / 1000).toFixed(1)} cm³, 15° yatık` : "yok"],
    ["Filament (PLA)", `${o.kutleG.toFixed(0)} g`],
    ["Baskı süresi ≈", sureYaz(o.sureSaat)],
  ]);
}

function onEk() {
  const P = SON.P;
  return `YAPBOZ_${P.W}x${P.H}_${P.sutun * P.satir}parca`;
}
for (let i = 1; i <= 4; i++) {
  el(`fy-stl-r${i}`).addEventListener("click", () => {
    const g = SON && SON.renkGeo[i - 1];
    if (!g) return;
    indir(stl([yuzAsagi(g, SON.P.T)], `renk${i}`), `${onEk()}_renk${i}_${dosyaAdi(FILAMENT_AD[SON.R.slot[i - 1]])}.stl`, "model/stl");
  });
}
for (const [id, al, ad] of [
  ["fy-stl-cerceve", () => SON.C && SON.C.govde, "cerceve"],
  ["fy-stl-cerceve-yazi", () => SON.C && SON.C.sus, "cerceve-yazi"],
  ["fy-stl-ayak", () => SON.A && SON.A.geo, "ayak"],
]) {
  el(id).addEventListener("click", () => {
    const g = SON && al();
    if (g) indir(stl([g], ad), `${onEk()}_${ad}.stl`, "model/stl");
  });
}
el("fy-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, R, olcum: o } = SON;
  indir(csv([
    ["Alan", "Deger"], ["Yapboz_mm", `${P.W}x${P.H}x${P.T}`], ["Parca", `${P.sutun}x${P.satir}`], ["Kesim_deseni", P.tohum],
    ["Gecme_boslugu_mm", P.bosluk], ["Renk_kati_mm", P.tc],
    ...R.slot.map((k, i) => [`Renk_${i + 1}`, `${FILAMENT_AD[k]} ${R.hex[i]} %${Math.round(R.pay[i] * 100)}`]),
    ["Govde_rengi", P.govde + 1], ["Cerceve", P.cerceve], ["Cerceve_yazisi", P.yazi], ["Ayak", P.ayak ? "evet" : "hayir"],
    ["Baski_yonu", "Yapboz: fotograf yuzu tablada; cerceve ve ayak: taban tablada"],
    ["Kutle_g_PLA", o.kutleG.toFixed(0)], ["Sure_sa", o.sureSaat.toFixed(2)],
  ]), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

// Hazır yapbozlar fotoğrafı değiştirmez: biçim, parça ve çerçeve; kırpma ve yazı yeri sıfırlanır
const SIFIR = { "fy-zoom": 1, "fy-kx": 0, "fy-ky": 0, "fy-yazi-x": 0, "fy-yazi-s": 100 };
const HAZIR = {
  aile: { "fy-mod": "renkli", "fy-renk-sayi": 4, "fy-oran": "yatay", "fy-boy": 180, "fy-sutun": 8, "fy-cerceve": "kalp", "fy-ayak": true, ...SIFIR },
  manzara: { "fy-mod": "renkli", "fy-renk-sayi": 4, "fy-oran": "yatay", "fy-boy": 200, "fy-sutun": 8, "fy-cerceve": "duz", "fy-ayak": true, ...SIFIR },
  yuz: { "fy-mod": "sb", "fy-renk-sayi": 4, "fy-oran": "kare", "fy-boy": 200, "fy-sutun": 10, "fy-cerceve": "duz", "fy-ayak": false, ...SIFIR },
  mini: { "fy-mod": "renkli", "fy-renk-sayi": 3, "fy-oran": "kare", "fy-boy": 120, "fy-sutun": 4, "fy-cerceve": "yok", ...SIFIR },
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", (e) => {
    if (e.isTrusted) FOTO.onerBekliyor = true;
    alanlariYaz(HAZIR[b.dataset.hazir] || {});
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
  });
});

formBagla((t) => {
  if (t && ["fy-oran", "fy-boy", "fy-cerceve", "fy-ayak"].includes(t.id)) S_.elleOynandi = false;
  yenile();
});
S_.dongu(kur);
yaziTipleriniBekle(YAZI_TIPI, yenile);
// Üretim araçları (renkli 3MF) ve sınama için
window.__ADJY_FY_ONER = () => { FOTO.onerBekliyor = true; yenile(); };
window.__ADJY_SAHNE_MODEL = () => S_.model;
