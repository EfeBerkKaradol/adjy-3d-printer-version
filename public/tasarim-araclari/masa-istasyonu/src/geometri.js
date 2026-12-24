/* ==========================================================================
   MODÜLER MASA İSTASYONU — geometri (saf hesap, three'siz)

   Tek taban, 1–4 yuva. Her modülün altında aynı "kızak" var: kum saati
   kesitli (altta geniş, belde dar, üstte yine geniş), tabandaki kanala
   arkadan sürülür, önde dayanır, sonunda küçük bir çıkıntıya oturur ("tık").
   Kızak masada duran üründe tabanın üstüyle aynı hizada biter.

   Koordinat: x sağa, y arkaya (0 = tabanın önü), z yukarı.
   Modül yerelinde z = 0 tabanın üst yüzü, kızak z ∈ [−8, 0]; x ortalı.

   Baskı, hepsi desteksiz:
     taban                       → olduğu gibi (alt yüz tablada)
     kulaklık direği, kol tutucu → yan yatık (x yukarı): kavis katman boyunca
                                   uzanır, kol kırılmaz; genişlik 44 mm
     telefon, tablet, kalemlik,
     tepsi                       → dik; kızaktan 45° açılarak genişler
     yastık, tepsi altlığı       → olduğu gibi · halka → ters · isimlik → sırtüstü
   Birim mm.
   ========================================================================== */
import { G } from "../../_adjy/geo.js";

export const YOGUNLUK = 1.24;
export const D = 108; // taban derinliği
export const H = 15; // taban yüksekliği
export const KIZAK = 8;
export const TABLA = 236;
const YB = 16; // kanalın öndeki başlangıcı
const YARI = 22; // kızak yarı genişliği
const BEL = 18.8;
const KOSE = 5; // kızağın ön köşe pahı
const CIKINTI_Y = D - 12;
const DIL = 10; // taban bölümünün geçme dili

/**
 * ust: üstündeki eşyayla birlikte yarı genişlik (komşuya boşluk bundan)
 * alt: gövdenin tabandaki yarı genişliği · yuk: eşya ağırlığı (kg) ve merkezi
 */
export const MODULLER = {
  kulaklik: { ad: "Kulaklık", ust: 78, alt: 30, yuk: [{ kg: 0.35, y: 52, z: 165 }] },
  kol: { ad: "Oyun kolu", ust: 80, alt: 30, yuk: [{ kg: 0.28, y: 56, z: 72 }] },
  kolcift: { ad: "İki oyun kolu", ust: 80, alt: 30, yuk: [{ kg: 0.28, y: 46, z: 72 }, { kg: 0.28, y: 80, z: 176 }] },
  telefon: { ad: "Telefon", ust: 41, alt: 38, yuk: [{ kg: 0.23, y: 62, z: 88 }] },
  tablet: { ad: "Tablet", ust: 90, alt: 51, yuk: [{ kg: 0.55, y: 80, z: 140 }] },
  kalemlik: { ad: "Kalemlik", ust: 41, alt: 38, yuk: [{ kg: 0.12, y: 64, z: 70 }] },
  tepsi: { ad: "Tepsi", ust: 43, alt: 43, yuk: [{ kg: 0.12, y: 60, z: 10 }] },
};
export const MODUL_ADLARI = Object.keys(MODULLER);
/** Kulaklık ve tablet, alçak tepsinin üstünden geçer; oyun kolunun ayakları geçmez */
const YUKSEK = new Set(["kulaklik", "tablet"]);

const rad = (d) => (d * Math.PI) / 180;
const kare = (x) => x * x;

/** İki modülün merkezleri arasındaki en az uzaklık */
function aralik(a, b) {
  const A = MODULLER[a], B = MODULLER[b];
  if (a === "tepsi" && YUKSEK.has(b)) return A.ust + B.alt + 5;
  if (b === "tepsi" && YUKSEK.has(a)) return A.alt + B.ust + 5;
  return A.ust + B.ust + 4;
}

/** Yuvaların yeri, taban eni ve bölüm yerleri (x: taban ortası 0) */
export function yerlesim(liste) {
  const x = [0];
  for (let i = 1; i < liste.length; i++) {
    let en = 0;
    for (let j = 0; j < i; j++) en = Math.max(en, x[j] + aralik(liste[j], liste[i]));
    x.push(en);
  }
  let sol = Math.max(...liste.map((m, i) => MODULLER[m].alt - x[i])) + 6;
  let sag = Math.max(...liste.map((m, i) => MODULLER[m].alt + x[i])) + 6;
  if (sol + sag < 104) sol = sag = 52;
  const W = sol + sag;
  const kay = (sol - sag) / 2; // [−sol, sag] ortalanır
  const xs = x.map((v) => v + kay);
  // Bölüm: tablaya sığmıyorsa yuvaların arasından, parçalar olabildiğince eşit
  const ara = [];
  for (let i = 1; i < xs.length; i++) ara.push((xs[i - 1] + xs[i]) / 2);
  let bolum = [];
  if (W > TABLA) {
    let enIyi = Infinity;
    for (let m = 1; m < 1 << ara.length; m++) {
      const s = ara.filter((_, i) => m & (1 << i));
      const k = [-W / 2, ...s, W / 2];
      // Sağdaki geçme dilleri de parçaya dahil
      const en = Math.max(...k.slice(1).map((v, i) => v - k[i] + (i < s.length ? DIL : 0)));
      const puan = (en > TABLA ? 1e6 : 0) + s.length * 1e3 + en;
      if (puan < enIyi) { enIyi = puan; bolum = s; }
    }
  }
  return { xs, W, bolum };
}

// ---------------------------------------------------------------- YARDIMCILAR
/** (a, b) profili w boyunca: a → y, b → z, w → x */
const YANDAN = [0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1];
/** (a, b) profili derinlik boyunca: a → x, b → z, w → −y */
const ONDEN = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1];
const cs = (p) => new G.CS([p], "Positive");
const daire = (x, y, r, n = 40) => G.CS.circle(r, n).translate([x, y]);
const kutu2 = (x0, y0, x1, y1) => cs([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
const kutu3 = (x0, x1, y0, y1, z0, z1) => G.M.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0]);
const kapama = (c, r) => c.offset(r, "Round", 2, 64).offset(-r, "Round", 2, 64);
const kosesiz = (c, r) => c.offset(-r, "Round", 2, 64).offset(r, "Round", 2, 64);

/** Merkez çizgisi [x, y, yarıçap]: Catmull-Rom ile yumuşak, kalınlığı değişen şerit */
function serit(nokta, bol = 8) {
  const P = [nokta[0], ...nokta, nokta[nokta.length - 1]];
  const q = [];
  for (let i = 1; i < P.length - 2; i++) {
    for (let k = 0; k < bol; k++) {
      const t = k / bol;
      q.push([0, 1, 2].map((e) => 0.5 * (2 * P[i][e] + (P[i + 1][e] - P[i - 1][e]) * t + (2 * P[i - 1][e] - 5 * P[i][e] + 4 * P[i + 1][e] - P[i + 2][e]) * t * t + (3 * P[i][e] - P[i - 1][e] - 3 * P[i + 1][e] + P[i + 2][e]) * t * t * t)));
    }
  }
  q.push(nokta[nokta.length - 1]);
  const d = q.map((v) => daire(v[0], v[1], v[2], 48));
  return G.CS.union(d.slice(1).map((v, i) => G.CS.hull([d[i], v])));
}

/** Kenarları r yarıçapla yuvarlak ekstrüzyon, w ∈ [−yari, yari]; basamak = katman */
function yuvarlakCek(ham, yari, r, basamak = 0.3) {
  const c = ham.simplify(0.02);
  const n = Math.max(1, Math.round(r / basamak));
  const parca = [];
  for (let i = 0; i < n; i++) {
    const h0 = (i * r) / n, orta = ((i + 0.5) * r) / n;
    const ic = r - Math.sqrt(Math.max(0, kare(r) - kare(r - orta)));
    const k = c.offset(-ic, "Round", 2, 48).simplify(0.02);
    const h = r / n + 1e-3;
    parca.push(k.extrude(h).translate([0, 0, -yari + h0]), k.extrude(h).translate([0, 0, yari - h0 - h]));
  }
  parca.push(c.extrude(2 * (yari - r)).translate([0, 0, -yari + r]));
  return G.M.union(parca);
}

/** Kızak ya da kanal; c: her yönde pay (kanalda +) */
function kizak(c = 0, y1 = D) {
  const u = YARI + c, b = BEL + c, z0 = -KIZAK - (c ? 0.3 : 0), z1 = c ? 0.5 : 0;
  const yan = cs([[-u, z0], [u, z0], [u, -KIZAK], [b, -KIZAK + 3.2], [b, -KIZAK + 4.2], [u, -KIZAK + 7.4], [u, z1], [-u, z1], [-u, -KIZAK + 7.4], [-b, -KIZAK + 4.2], [-b, -KIZAK + 3.2], [-u, -KIZAK]]);
  const boy = yan.extrude(y1 - YB + c).transform(ONDEN).translate([0, y1, 0]);
  const plan = cs([[-u + KOSE, YB - c], [u - KOSE, YB - c], [u, YB - c + KOSE], [u, y1 + 1], [-u, y1 + 1], [-u, YB - c + KOSE]]);
  return boy.intersect(plan.extrude(40).translate([0, 0, -30]));
}
/** "Tık": kanalın dibinde küçük kubbe; kızakta karşılığı oyuk */
const kubbe = (z, r, h) => {
  const R = (kare(r) + kare(h)) / (2 * h);
  return G.M.sphere(R, 64).translate([0, CIKINTI_Y, z + h - R]);
};

/** Yandan profil → modül: 44 mm genişlik, kızak bölgesi kum saati */
function yandanModul(profil, r = 1.8) {
  const taban = kutu2(YB, -KIZAK, D, 0);
  const govde = yuvarlakCek(profil.add(kutu2(YB + 4, -1.2, D - 4, 0)), YARI, r).intersect(kutu3(-50, 50, -50, D + 40, 0, 400));
  const alt = taban.extrude(2 * YARI).translate([0, 0, -YARI]).transform(YANDAN).intersect(kizak(0));
  return govdeYandan(govde, alt);
}
function govdeYandan(govde, alt) {
  return G.M.union([govde, alt]).subtract(kubbe(-KIZAK, 4.6, 0.75));
}

/** Kızağın üstünden 45° açılan zarf: dik basılan modüller bunun içinde kalır */
function zarf(ustZ, kaydir = 0) {
  const k = (d) => {
    const u = YARI + d, p = KOSE + d * 0.586; // 45° pah köşesi de 45° açılır
    return cs([[-u + p, YB - d], [u - p, YB - d], [u, YB - d + p], [u, D + d], [-u, D + d], [-u, YB - d + p]]).extrude(0.01).translate([0, 0, d]);
  };
  return G.M.hull([k(-6), k(ustZ)]).translate([0, 0, kaydir]);
}

// ---------------------------------------------------------------- MODÜLLER
export const KULAKLIK = { ustZ: 213.5, yastikH: 11, y0: 30, y1: 74 };
const RAY_Y = (KULAKLIK.y0 + KULAKLIK.y1) / 2;
/** Yastık rayı: kırlangıç kuyruğu, x boyunca */
const ray = (c) => {
  const z = KULAKLIK.ustZ, a = 6.5 + c, b = 9 + c, h = 3.2 + (c ? 0.25 : 0);
  return cs([[RAY_Y - a, z - 0.6], [RAY_Y + a, z - 0.6], [RAY_Y + a, z], [RAY_Y + b, z + h], [RAY_Y - b, z + h], [RAY_Y - a, z]]);
};
function kulaklik() {
  const govde = kapama(serit([
    [87, -6, 16], [89, 14, 11.5], [91, 60, 8.4], [92, 120, 7.8], [89.5, 166, 7.8], [81, 193, 7.8], [68, 204.5, 8], [54, 206, 7.5], [30, 206, 7.5], [22, 210, 6.8], [16.5, 217.5, 5.5],
  ]), 26).add(ray(0));
  // Kolun üstü yastık boyunca düz
  const duz = kutu2(KULAKLIK.y0 - 0.5, KULAKLIK.ustZ, KULAKLIK.y1 + 6, KULAKLIK.ustZ + 30).subtract(ray(0));
  const m = yuvarlakCek(govde.subtract(duz), YARI, 1.8).transform(YANDAN).intersect(kutu3(-50, 50, -50, D, 0, 400));
  return govdeYandan(m, kizak(0));
}
/** Yastık: kulaklık bandının oturduğu bombeli, yumuşak üst (ayrı renk) */
function yastik() {
  const h = KULAKLIK.yastikH, R = 50, r = 3, noktalar = [];
  const L = (KULAKLIK.y1 - KULAKLIK.y0) / 2;
  const yay = (x) => h - (R - Math.sqrt(kare(R) - kare(x)));
  for (let k = 0; k <= 8; k++) {
    const f = (k / 8) * (Math.PI / 2), y = L - r + r * Math.cos(f), dz = r * (1 - Math.sin(f)), dx = r * (1 - Math.sin(f)) * 0.5;
    for (let i = -14; i <= 14; i++) {
      const x = (i / 14) * (YARI - dx);
      for (const s of [-1, 1]) noktalar.push([x, s * y, yay(x) - dz]);
    }
  }
  for (const x of [-YARI, YARI]) for (const y of [-L, L]) {
    noktalar.push([x, y - Math.sign(y) * 0.8, 0], [x, y, 0.8]);
  }
  return G.M.hull(noktalar).translate([0, RAY_Y, KULAKLIK.ustZ]).subtract(ray(0.2).extrude(60).translate([0, 0, -30]).transform(YANDAN));
}

/** Kolun iki bacağı arasına giren çanak: dudak, oturak, sırt (yandan) */
const canak = (y, z) => serit([[y - 21, z + 21, 3.8], [y - 19, z + 9, 4.4], [y - 10, z, 5], [y + 2, z - 1.5, 5.6], [y + 13, z + 6, 5.6], [y + 20, z + 22, 5], [y + 33, z + 58, 3.6]]);
export const CANAK = { kol: [[50, 47]], kolcift: [[36, 45], [74, 150]] };
function kol() {
  const [[y, z]] = CANAK.kol;
  const govde = kapama(serit([[80, -6, 17], [80, 12, 11.5], [71, 28, 8.8], [y + 2, z - 3, 7]]), 14).add(canak(y, z));
  return yandanModul2(kapama(govde, 5));
}
function kolcift() {
  const [[y0, z0], [y1, z1]] = CANAK.kolcift;
  const govde = kapama(G.CS.union([
    serit([[84, -6, 18], [86, 14, 12.5], [89, 50, 8.6], [90, 95, 8], [86, 128, 7.8], [y1 + 3, z1 - 3, 7]]),
    serit([[84, 8, 12], [66, 22, 8.5], [y0 + 3, z0 - 3, 7]]),
  ]), 7);
  return yandanModul2(kapama(govde.add(canak(y0, z0)).add(canak(y1, z1)), 4));
}
function yandanModul2(profil) {
  const m = yuvarlakCek(profil, YARI, 1.8).transform(YANDAN).intersect(kutu3(-50, 50, -50, 200, 0, 400));
  // Tabanın arkasını aşan alt kısım yok: kızakla aynı hizada biter
  return govdeYandan(m.subtract(kutu3(-50, 50, D, 200, -1, 60)), kizak(0));
}

/** Kemer: genişliğin yarısı yarıçaplı, tepesi zt'de */
const kemer = (yari, z0, zt, r = yari) => {
  const a = G.CS.hull([daire(-yari + r, zt - r, r, 96), daire(yari - r, zt - r, r, 96)]);
  return G.CS.hull([a, kutu2(-yari, z0, yari, z0 + 1)]);
};
export const EKRAN = {
  telefon: { W: 74, zl: 14, boy: 104, egim: 20, dudak: 10, icW: 17, yay: 60 },
  tablet: { W: 100, zl: 27, boy: 124, egim: 22, dudak: 12, icW: 29, yay: 80 },
};
function ekran(tip) {
  const { W, zl, boy, egim, dudak, icW, yay } = EKRAN[tip];
  const e = rad(egim), y0 = 47;
  const uc = [y0 + Math.sin(e) * boy, zl + Math.cos(e) * boy];
  const ztepe = uc[1] + 3;
  // Arkada payanda: ekranın sırtından tabana geniş bir yayla iner
  const sirt = G.CS.union([G.CS.hull([daire(y0, zl - 3, 5.4), daire(...uc, 3.1)]), kutu2(y0, -0.5, y0 + 46, 2.5)])
    .offset(yay, "Round", 2, 256).offset(-yay, "Round", 2, 256);
  const ayak = G.CS.union([kutu2(21.6, -0.5, y0 + 8, zl), serit([[24.4, zl - 6, 2.8], [24.4, zl + 2, 2.8], [23.8, zl + dudak, 2.5]])]);
  const profil = kapama(sirt.add(ayak), 2.5);
  // Kanal kökü yumuşak: telefonun alt kenarı köşeye takılmaz
  let m = yuvarlakCek(profil, W / 2, 1.8).transform(YANDAN);
  // Sırt önden kemer; ön dudağın köşeleri yuvarlak
  const onSiluet = kemer(W / 2, -1, ztepe);
  m = m.intersect(onSiluet.extrude(260).transform(ONDEN).translate([0, 200, 0]));
  const dudakSil = kutu2(-W / 2, -1, W / 2, zl).add(G.CS.hull([daire(-W / 2 + 7, zl + dudak - 5, 7.5), daire(W / 2 - 7, zl + dudak - 5, 7.5), kutu2(-W / 2, zl - 1, W / 2, zl)]));
  m = m.subtract(kutu3(-W, W, 0, 30, zl, zl + 40).subtract(dudakSil.extrude(100).transform(ONDEN).translate([0, 60, 0])));
  m = m.intersect(zarf(260));
  // Pencere: üstü damla biçimli (köprü kalmaz), altı kablo yoluna iner; dudakta U çentik
  const tepe = ztepe - (tip === "telefon" ? 15 : 18), zc = tepe - icW * 1.3, y45 = icW * Math.SQRT1_2;
  const damla = G.CS.hull([daire(0, zc, icW, 96), cs([[-y45, zc + y45], [y45, zc + y45], [0, zc + icW * Math.SQRT2]]), kutu2(-icW * 0.82, zl + 9, icW * 0.82, zl + 10)]).intersect(kutu2(-60, 0, 60, tepe));
  const yol = G.CS.hull([daire(0, zl - 1, 7, 48), kutu2(-7, zl + 8, 7, zl + 14)]);
  const pencere = kapama(kosesiz(damla, 4).add(yol), 5);
  m = m.subtract(pencere.extrude(180).transform(ONDEN).translate([0, 211, 0]));
  const agiz = kapama(G.CS.union([yol, kutu2(-7, zl, 7, zl + 40), kutu2(-40, zl + dudak + 2.4, 40, zl + 40)]), 3);
  m = m.subtract(agiz.extrude(50).transform(ONDEN).translate([0, 32, 0]));
  return G.M.union([m, kizak(0)]).subtract(kubbe(-KIZAK, 4.6, 0.75));
}

export const KALEM = { R: 36, y: 64, h: 86, halka: 7, et: 2.1 };
/** Yivli daire: dışa bombeli çıtalar */
function yivli(R, a = 0.9, n = 28) {
  const p = [];
  for (let i = 0; i < n * 14; i++) {
    const f = (i / (n * 14)) * Math.PI * 2, r = R - a * (1 - Math.sqrt(Math.abs(Math.cos((n * f) / 2))));
    p.push([r * Math.cos(f), r * Math.sin(f)]);
  }
  return cs(p);
}
function kalemlik() {
  const { R, y, h, et } = KALEM, ic = R - et;
  const dis = yivli(R).translate([0, y]).extrude(h + 0.4).translate([0, 0, -0.4]).intersect(zarf(120));
  const oyuk = daire(0, y, ic, 128).extrude(h).translate([0, 0, 2]).intersect(zarf(120, 2.6));
  return G.M.union([dis.subtract(oyuk), kizak(0)]).subtract(kubbe(-KIZAK, 4.6, 0.75));
}
function halka() {
  const { R, y, h, halka: hh, et } = KALEM, ic = R - et;
  const c = yivli(R).subtract(daire(0, 0, ic - 1.6, 128));
  const ust = G.M.union([
    c.extrude(hh - 1.2),
    ...[0.12, 0.45, 1].map((d, i) => yivli(R).offset(-d, "Round").subtract(daire(0, 0, ic - 1.6 + d, 128)).extrude(0.402).translate([0, 0, hh - 1.201 + i * 0.4])),
  ]);
  const yaka = daire(0, 0, ic - 0.2, 128).subtract(daire(0, 0, ic - 1.6, 128)).extrude(5.01).translate([0, 0, -5]);
  return G.M.union([ust, yaka]).translate([0, y, h]);
}

export const TEPSI = { yari: 42, y0: 12, y1: D, h: 22 };
const tepsiPlan = (ic) => {
  const r = 15, { yari, y0, y1 } = TEPSI, k = (x, y) => daire(x, y, r - ic, 64);
  return G.CS.hull([k(-yari + r, y0 + r), k(yari - r, y0 + r), k(-yari + r, y1 - r), k(yari - r, y1 - r)]);
};
const tepsiIc = (pay = 0) => tepsiPlan(2.4 + pay).extrude(40).intersect(zarf(60, 3.3 + pay * 1.42)).intersect(kutu3(-60, 60, 0, 200, 2, 60));
function tepsi() {
  const dis = G.M.union([
    tepsiPlan(0).extrude(TEPSI.h - 0.5).translate([0, 0, -0.4]),
    ...[0.12, 0.4, 0.8].map((d, i) => tepsiPlan(d).extrude(0.302).translate([0, 0, TEPSI.h - 0.901 + i * 0.3])),
  ]).intersect(zarf(60));
  return G.M.union([dis.subtract(tepsiIc()), kizak(0)]).subtract(kubbe(-KIZAK, 4.6, 0.75));
}
/** Tepsinin içine konan yivli altlık (ayrı renk) */
function altlik() {
  const govde = tepsiIc(0.3).intersect(kutu3(-60, 60, 0, 200, 2, 4));
  const yiv = [];
  for (let y = TEPSI.y0 + 8; y < TEPSI.y1 - 4; y += 4) yiv.push(G.M.cylinder(120, 0.85, 0.85, 16).rotate([0, 90, 0]).translate([-60, y, 4.1]));
  return govde.subtract(G.M.union(yiv));
}

const KURUCU = {
  kulaklik: [kulaklik, yastik], kol: [kol], kolcift: [kolcift], telefon: [() => ekran("telefon")], tablet: [() => ekran("tablet")],
  kalemlik: [kalemlik, halka], tepsi: [tepsi, altlik],
};
/** { govde, vurgu } Manifold; vurgu: yastık, halka ya da altlık (yoksa null) */
export function modulKur(ad) {
  const [g, v] = KURUCU[ad];
  return { govde: g(), vurgu: v ? v() : null };
}
export const VURGULU = new Set(["kulaklik", "kalemlik", "tepsi"]);
export const VURGU_AD = { kulaklik: "kulaklık yastığı", kalemlik: "kalemlik halkası", tepsi: "tepsi altlığı" };

// ---------------------------------------------------------------- TABAN
export const ISIMLIK = { t: 2.6, zt: 11.6, kabart: 0.8, enAz: 60 };
/** İsimlik levhası: arkası geniş (kırlangıç), üstü 45°; taban arkasından değil alttan sürülür */
function isimlikKati(w, c) {
  const { t, zt } = ISIMLIK, a = w / 2 + c, b = a + 1.6, z0 = c ? -1 : 0.3, y1 = t + c;
  const n = [];
  for (const s of [-1, 1]) n.push([s * a, 0, z0], [s * b, y1, z0], [s * a, 0, zt + c], [s * b, y1, zt + c - y1]);
  const g = G.M.hull(n);
  // Kanalda ön yüzün önüne taşan pay: yüz tam açılsın
  return c ? G.M.union([g, G.M.hull([[-a, 0.01, z0], [a, 0.01, z0], [-a, 0.01, zt + c], [a, 0.01, zt + c], [-a, -1, z0], [a, -1, z0], [-a, -1, zt + c], [a, -1, zt + c]])]) : g;
}

/** Bölüm geçmesi: planda kırlangıç, alttan yukarı oturur; üstte 3 mm kabuk kalır */
const gecme = (x, y, c) => cs([[x - 2, y - 6 - c], [x, y - 6 - c], [x + DIL + c, y - 9 - c], [x + DIL + c, y + 9 + c], [x, y + 6 + c], [x - 2, y + 6 + c]]);

/**
 * @param yer yerlesim() sonucu
 * @param isimW isimlik eni (0: yok)
 * @returns parçalar soldan sağa: [{ man, x0, x1 }]
 */
export function tabanKur(yer, isimW, pay = 0.25) {
  const { W, xs, bolum } = yer, r = 20, R = 3.2;
  const kose = (ic, h, z) => G.CS.hull([[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([s, u]) => daire(s * (W / 2 - r), u ? D - r : r, r - ic, 72))).extrude(h).translate([0, 0, z]);
  const dilim = [kose(1, 0.01, 0), kose(0, 0.01, 1)];
  for (let k = 0; k <= 8; k++) {
    const f = (k / 8) * (Math.PI / 2);
    dilim.push(kose(R * (1 - Math.cos(f)), 0.01, H - R + R * Math.sin(f) - 0.01));
  }
  let g = G.M.hull(dilim);
  const kanal = kizak(pay, D + 2).subtract(kubbe(-KIZAK - 0.3, 4.2, 0.6));
  const oyuk = xs.map((x) => kanal.translate([x, 0, H]));
  if (isimW) oyuk.push(isimlikKati(isimW, 0.2));
  g = g.subtract(G.M.union(oyuk));
  if (!bolum.length) return [{ man: g, x0: -W / 2, x1: W / 2 }];
  const kenar = [-W / 2 - 1, ...bolum, W / 2 + 1];
  return kenar.slice(1).map((x1, i) => {
    const x0 = kenar[i];
    let p = g.intersect(kutu3(x0, x1, -5, D + 5, -1, H + 1));
    // Sağ ucunda erkek, sol ucunda dişi geçme
    if (i < bolum.length) p = G.M.union([p, ...[27, D - 27].map((y) => gecme(x1, y, 0).extrude(H - 3.3).translate([0, 0, 0]))]);
    if (i > 0) p = p.subtract(G.M.union([27, D - 27].map((y) => gecme(x0, y, 0.2).extrude(H - 3 + 1).translate([0, 0, -1]))));
    return { man: p, x0: Math.max(x0, -W / 2), x1: Math.min(x1, W / 2) };
  });
}
export const isimlikKur = (w) => isimlikKati(w, 0);
/** Kabartma harfler: kontur (x, z) düzleminde, orta noktası isimliğin ortası */
export function harfKur(donguler) {
  const c = new G.CS(donguler, "EvenOdd");
  return c.extrude(ISIMLIK.kabart).transform(ONDEN).translate([0, 0, (ISIMLIK.zt + 0.3) / 2 - 0.2]);
}

// ---------------------------------------------------------------- BASKI DURUŞU VE DENGE
/** Baskı duruşu matrisi (4×4 sütun öncelikli), tablaya oturtma ayrıca */
export const BASKI = {
  dik: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  yan: [0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1], // x → z, y → x, z → y
  ters: [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1],
  sirt: [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1], // y → −z, z → y
};
export const DURUS = { kulaklik: "yan", kol: "yan", kolcift: "yan", telefon: "dik", tablet: "dik", kalemlik: "dik", tepsi: "dik" };
export const VURGU_DURUS = { kulaklik: "dik", kalemlik: "ters", tepsi: "dik" };

/**
 * Dolu ve en kötü kurulumda (yalnız kulaklık takılı) devrilme açıları.
 * parcalar: [{ kg, x, y, z }] ürünün kendi kütleleri (z tabandan)
 */
export function denge(yer, liste, parcalar) {
  const hesap = (yukler) => {
    const t = [...parcalar, ...yukler], kg = t.reduce((a, p) => a + p.kg, 0);
    const o = (e) => t.reduce((a, p) => a + p.kg * p[e], 0) / kg;
    const x = o("x"), y = o("y"), z = o("z");
    const aci = (pay) => (Math.atan2(pay, z) * 180) / Math.PI;
    return { kg, x, y, z, yan: aci(yer.W / 2 - Math.abs(x)), on: aci(y), arka: aci(D - y) };
  };
  const yuk = liste.flatMap((m, i) => MODULLER[m].yuk.map((q) => ({ m, kg: q.kg, x: yer.xs[i], y: q.y, z: q.z + H })));
  const enAz = (h) => Math.min(h.yan, h.on, h.arka);
  const durumlar = [hesap(yuk), ...yuk.map((q) => hesap([q]))];
  return { dolu: durumlar[0], enAz: Math.min(...durumlar.map(enAz)) };
}
