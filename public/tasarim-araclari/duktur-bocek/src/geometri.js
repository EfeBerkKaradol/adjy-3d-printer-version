/* ==========================================================================
   DUKTUR BÖCEK — geometri (DOM ve three yok; ölçüm betikleri de kullanır)

   İki karakter: Duktur (erkek) ve Diva. Renk parçalarına ayrılmış ağlar
   figur/*.bin'den gelir (scripts/bocek/). Kaynak birimde ayak altı z = 4,02;
   figür k ile büyür, kaide ve balon büyümez. Birim mm, Z yukarı, ön −Y.
   Her parça ayrı basılır, yapıştırılır; kabuklar takılma yönünde denendi.
   ========================================================================== */
import { TAU, RAD, copKur, onbellek, agdanKati, cubuk, prizma, birlestir, harfKati, kutu } from "../../_adjy/kati-ortak.js";

export const KISILER = ["duktur", "diva", "ikili"];
export const KIYAFETLER = ["yok", "forma", "onluk"];
export const DESENLER = ["cubuk", "parcali", "bant", "duz"];
export const ANTENLER = ["kavisli", "yay", "kirik", "kalp"];
export const KAIDELER = ["yuvarlak", "terlik", "kare"];
export const SINIR = { boy: [90, 150], ikili: 130 };
export const YAZI = { kaide: 6.6, balon: 5.4, balonEn: 44 };
const Z0 = 4.02, GOM = 1, HK = 8, BT = 3, DIREK = 4.2;

/** .bin → { parca: { ad: { kose, uc } }, anten, yatak } (biçim: scripts/bocek/paket.mjs) */
export function figurOku(buf) {
  const h = new Uint32Array(buf, 0, 1)[0], B = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, h))), t0 = 4 + h, parca = {};
  for (const [ad, p] of Object.entries(B.parca)) {
    const q = new Uint16Array(buf, t0 + p.o, p.nv * 3), kose = new Float32Array(p.nv * 3), b = t0 + p.o + Math.ceil((p.nv * 6) / 4) * 4;
    for (let i = 0; i < kose.length; i++) kose[i] = p.mn[i % 3] + (q[i] / 65535) * p.d[i % 3];
    parca[ad] = { kose, uc: p.kisa ? Uint32Array.from(new Uint16Array(buf, b, p.nt)) : new Uint32Array(buf, b, p.nt) };
  }
  return { ...B, parca };
}

// ---------------------------------------------------------------- ANTEN
/** Düz yatan anten: x dışa, y uzunluk, alt yüzü düz (z = −0,8). Tek yanı kırık olan "kirik"te sag = true */
function anten(G, stil) {
  const yol = [];
  if (stil === "yay") for (let i = 0; i <= 34; i++) { const t = i / 34; yol.push([2.6 * Math.sin(t * TAU * 2.5) * Math.min(1, t * 4), 29 * t, 1.4 - 0.35 * t]); }
  else if (stil === "kirik") yol.push([0, 0, 1.5], [0.8, 5, 1.45], [2.4, 10, 1.4], [4.2, 13.6, 1.35], [9.4, 10.6, 1.25], [13.2, 5.6, 1.1], [15.2, 0.6, 0.9]);
  else for (let i = 0; i <= 16; i++) { const t = i / 16, b = stil === "kalp" ? 0.62 : 1; yol.push([17.5 * b * t * t * (1.25 - 0.25 * t), 30 * (t - (0.36 * b) * t * t * t), 1.55 - 0.7 * t]); }
  const l = [];
  for (let i = 1; i < yol.length; i++) l.push(cubuk(G, [yol[i - 1][0], yol[i - 1][1], 0], [yol[i][0], yol[i][1], 0], yol[i - 1][2], yol[i][2], 16));
  for (const [x, y, r] of yol) l.push(G.M.sphere(r, 16).translate([x, y, 0]));
  const [ux, uy] = yol[yol.length - 1];
  if (stil === "kalp") {
    const c = [];
    for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU; c.push([0.33 * 16 * Math.sin(a) ** 3, 0.33 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]); }
    l.push(prizma(G, c.reverse(), 2.4, -0.8).rotate([0, 0, 14]).translate([ux - 0.4, uy + 3.9, 0]));
  } else l.push(G.M.sphere(stil === "yay" ? 2.3 : 1.25, 24).translate([ux, uy, 0]));
  if (stil === "kirik") l.push(cubuk(G, [3.0, 11.4, 0], [6.6, 12.2, 0], 2.3, 2.3, 24)); // sargı
  return birlestir(G, l).trimByPlane([0, 1, 0], 0.05).add(cubuk(G, [0, -3, 0], [0, 0.4, 0], 0.98, 0.98, 20)).trimByPlane([0, 0, 1], -0.8);
}
const matris = (U, d, p) => { const n = [U[1] * d[2] - U[2] * d[1], U[2] * d[0] - U[0] * d[2], U[0] * d[1] - U[1] * d[0]]; return [...U, 0, ...d, 0, ...n, 0, ...p, 1]; };

// ---------------------------------------------------------------- FİGÜR
/** Parça → [grup, açılma yönü, baskıya çeviren dönüş] */
const ONE = [-90, 0, 0], ARKAYA = [90, 0, 0], TERS = [180, 0, 0];
const TAKIM = {
  duktur: { govde: ["govde", [0, 0, 0]], kanat: ["kabuk", [0, 26, -8], TERS], kapuson: ["kabuk", [0, 14, 26]], goz: ["goz", [0, -16, 6], ONE], bebek: ["bebek", [0, -26, 6], ONE] },
  diva: { govde: ["govde", [0, 0, 0]], kanat: ["kabuk", [0, 28, -6]], kapuson: ["kabuk", [0, 10, 44]], bas: ["yuz", [0, 0, 26]], dudak: ["dudak", [0, -16, 26], ONE], boaOn: ["boa", [0, -26, 0], ONE], boaArka: ["boa", [0, 14, 8], ARKAYA] },
};
/** Formayı iki renge böler; dikey çizgiler yan yatık baskıda katman sınırına gelir */
function forma(G, m, desen) {
  if (desen === "duz") return [m, null];
  const L = [];
  if (desen === "parcali") L.push(kutu(G, 0, 60, -60, 60, 0, 99));
  else if (desen === "bant") for (const z of [36.4, 45.6, 54.8]) L.push(kutu(G, -60, 60, -60, 60, z, z + 4.6));
  else for (const x of [-19.8, -11, -2.2, 6.6, 15.4]) L.push(kutu(G, x, x + 4.4, -60, 60, 0, 99));
  const b = birlestir(G, L);
  return [m.subtract(b), m.intersect(b)];
}
/** Düz yatağa oturan yazı levhası: { levha, harf } düz; yer() yerine koyar */
function isimlik(G, Y, yazi, k, yon) {
  const w = Y.w * k, h = Y.h * k, r = 1.3 * k, levha = G.CS.square([w - 2 * r, h - 2 * r], true).offset(r, "Round").extrude(1.2);
  return { levha, harf: harfKati(G, yazi.dong, 0.8, 1.2), yer: (m) => m.rotate([90, 0, yon > 0 ? 180 : 0]).rotate([yon * Y.egim, 0, 0]).translate(Y.p.map((v) => v * k)) };
}
/** Karakterin bütün parçaları; ayak altı z = 0'da, X0 kadar kaydırılmış. l'ye ekler, gövdeyi döndürür */
function karakter(G, F, kisi, S, yazi, k, X0, l) {
  const kati = (p) => onbellek(`${kisi}:${p}`, () => ({ m: agdanKati(G, F.parca[p].kose, F.parca[p].uc) })).m, kay = [X0, 0, HK - GOM - Z0 * k], ek = kisi + "-";
  const koy = (ad, grup, m, ac, don) => l.push({ ad: ek + ad, grup, m: m.translate(kay), b: don ? m.rotate(don) : m, ac: ac.map((v) => v * k) });
  for (const [p, [grup, ac, don]] of Object.entries(TAKIM[kisi])) koy(p, grup, kati(p).scale([k, k, k]), ac, don);
  const xc = (F.anten[0].p[0] + F.anten[1].p[0]) / 2;
  F.anten.forEach(({ p, d }, i) => {
    const s = p[0] < xc ? -1 : 1, stil = S.anten === "kirik" && s < 0 ? "kavisli" : S.anten, a = onbellek(`anten:${stil}`, () => ({ m: anten(G, stil) })).m;
    const o = p.map((v, j) => v - (kisi === "duktur" ? 0.45 : 0) * d[j]), c = s * d[0], U0 = [s - c * d[0], -c * d[1], -c * d[2]], L = Math.hypot(...U0), U = U0.map((v) => v / L);
    const duz = s > 0 ? a : a.mirror([0, 0, 1]);
    koy(`anten${i}`, "kabuk", duz.transform(matris(U, d, o)).scale([k, k, k]), [s * 8, 0, kisi === "diva" ? 66 : 48]);
    const q = l[l.length - 1]; q.b = a.scale([k, k, k]);
  });
  const levha = (Y, y, yon, ad) => {
    if (!y) return;
    const t = isimlik(G, Y, y, k, yon), ac = [0, yon * 46, yon > 0 ? -4 : 0];
    l.push({ ad: `isimlik-${ad}`, grup: "isimlik", m: t.yer(t.levha).translate(kay), b: t.levha, ac: ac.map((v) => v * k) }, { ad: `isimyazi-${ad}`, grup: "isimyazi", m: t.yer(t.harf).translate(kay), b: t.harf, ac: ac.map((v) => v * k * 1.12) });
  };
  if (kisi === "duktur" && S.kiyafet === "forma") {
    const yan = S.desen === "cubuk" || S.desen === "parcali";
    for (const [p, ac] of [["formaOn", [0, -20, 0]], ["formaArka", [0, 38, -4]]]) forma(G, kati(p), S.desen).forEach((m, i) => { if (m && m.volume() > 1) koy(`${p}${i + 1}`, `forma${i + 1}`, m.scale([k, k, k]), ac, yan ? [0, -90, 0] : null); });
    levha(F.yatak.sirt, yazi.sirt, 1, "sirt"); levha(F.yatak.on, yazi.gogus, -1, "gogus");
  } else if (kisi === "duktur" && S.kiyafet === "onluk") {
    for (const [p, ac] of [["onlukSag", [-12, -18, 0]], ["onlukSol", [12, -18, 0]], ["onlukArka", [0, 38, -8]]]) koy(p, "onluk", kati(p).scale([k, k, k]), ac);
    koy("stetoskop", "stetoskop", kati("stetoskop").scale([k, k, k]), [0, -34, 0], ONE); koy("ayna", "ayna", kati("ayna").scale([k, k, k]), [0, -26, 14], ONE);
    levha(F.yatak.sirt, yazi.sirt, 1, "sirt");
  }
  if (kisi === "diva" && S.tac) koy("tac", "tac", kati("tac").scale([k, k, k]), [0, 10, 62], [20, 0, 0]);
}

// ---------------------------------------------------------------- KAİDE, BALON
const elips = (n, cx, cy, rx, ry, u, bel = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a), x = Math.sign(c) * Math.abs(c) ** (2 / u); return [cx + rx * x, cy + ry * Math.sign(s) * Math.abs(s) ** (2 / u) * (1 - bel * Math.exp(-(((x + 0.25) / 0.34) ** 2)))]; });
function kaideKur(G, S, k, ikili) {
  const rx = (ikili ? 70 : 36) * k, y0 = -22 * k - 13, y1 = 17 * k, cy = (y0 + y1) / 2, ry = (y1 - y0) / 2, ek = S.kaide === "terlik" ? 34 : 0, xr = rx + ek;
  const cs = G.CS.ofPolygons([S.kaide === "yuvarlak" ? elips(200, 0, cy, rx, ry, 2.7) : S.kaide === "kare" ? elips(200, 0, cy, rx, ry, 9) : elips(240, ek / 2, cy, (rx + xr) / 2, ry, 3.2, 0.1)], "NonZero");
  const kat = (o, a, b) => cs.offset(-o, "Round").extrude(b - a).translate([0, 0, a]);
  const m = birlestir(G, S.kaide === "terlik" ? [kat(0.5, 0, 0.6), kat(0, 0.5, 3), kat(1, 2.9, 3.9), kat(0, 3.8, HK - 0.9), kat(0.7, HK - 1, HK)] : [kat(0.5, 0, 0.6), kat(0, 0.5, HK - 1.4), kat(0.6, HK - 1.5, HK - 0.7), kat(1.4, HK - 0.8, HK)]);
  let kayis = null;
  if (S.kaide === "terlik") {
    // Bant: YZ'de kemer, yan yatırılıp basılır
    const xa = rx + 4, en = 22, a = ry - 7.5, yuk = 26, dis = [], ic = [];
    for (let i = 0; i <= 48; i++) { const t = (i / 48) * Math.PI, u = 2.5, f = (r, h) => [r * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** (2 / u), h * Math.abs(Math.sin(t)) ** (2 / u)]; dis.push(f(a, yuk)); ic.push(f(a - 3, yuk - 3)); }
    const kem = G.CS.ofPolygons([[...dis, ...ic.reverse()]], "NonZero"), duz = kem.extrude(en), D = 1.2;
    const yer = duz.rotate([90, 0, 90]).translate([xa, cy, HK - D]);
    kayis = { m: yer, b: duz, yuva: kem.offset(0.2, "Miter").extrude(en + 0.4).rotate([90, 0, 90]).translate([xa - 0.2, cy, HK - D]) };
  }
  return { m, kayis, rx, y0, y1, cy, ry };
}
/** Konuşma balonu + direği: tek düz parça, yazı ve çerçeve kabarık. s: hangi yana açılır */
function balon(G, yazi, s, k, pay) {
  const w = Math.max(24, yazi.w + 9), h = yazi.h + 7.5, zA = 84 * k, x0 = -7, cx = s * (x0 + w / 2), cz = zA + h / 2;
  const g = G.CS.square([w - 9, h - 9 > 1 ? h - 9 : 1], true).offset(4.5, "Round").translate([cx, cz]);
  const kuyruk = G.CS.ofPolygons([s > 0 ? [[x0 + 5, zA + 1], [x0 - 5, zA - 8], [x0 + 13, zA + 1]] : [[-x0 - 13, zA + 1], [-x0 + 5, zA - 8], [-x0 - 5, zA + 1]]], "NonZero");
  const dis = g.add(kuyruk), direk = G.CS.square([DIREK, zA + 3 + 6]).translate([-DIREK / 2, -6]);
  const levha = dis.add(direk).extrude(BT), cerceve = dis.offset(-0.9, "Round").subtract(dis.offset(-2, "Round")).extrude(0.8).translate([0, 0, BT]);
  return { levha, yazi: cerceve.add(harfKati(G, yazi.dong, 0.8, BT).translate([cx, cz, 0])), yuva: kutu(G, -DIREK / 2 - pay, DIREK / 2 + pay, -BT / 2 - pay, BT / 2 + pay, -6.2, 5), yer: (m) => m.rotate([90, 0, 0]).translate([0, BT / 2, 0]) };
}

/**
 * F: { duktur, diva } (figurOku); S: { kisi, kiyafet, desen, anten, tac, kaide, boy (%) }; A: { pay }
 * yazi: { sirt, gogus, kaide, balon, balon2 } (her biri null ya da { dong, w, h }) → { parca, olcu }
 */
export function bocek(G, F, S, A, yazi) {
  copKur(G);
  const l = [], ikili = S.kisi === "ikili", k = (ikili ? Math.min(S.boy, SINIR.ikili) : S.boy) / 100, K = kaideKur(G, S, k, ikili);
  const kisi = ikili ? [["diva", -35 * k], ["duktur", 35 * k]] : [[S.kisi, 0]];
  let kaide = K.m, V = 0;
  for (const [ad, x] of kisi) {
    const n = l.length;
    karakter(G, F[ad], ad, S, yazi, k, x, l);
    const g = l[n].m, iz = g.slice(HK - GOM + 0.25); // ayak izleri
    kaide = kaide.subtract(iz.offset(A.pay + 0.05, "Round").extrude(GOM + 2).translate([0, 0, HK - GOM]));
    for (let i = n; i < l.length; i++) V += l[i].m.volume();
  }
  if (K.kayis) { kaide = kaide.subtract(K.kayis.yuva); l.push({ ad: "kayis", grup: "kayis", m: K.kayis.m, b: K.kayis.b, ac: [26, 0, 0] }); }
  if (yazi.kaide) { const h = harfKati(G, yazi.kaide.dong, 0.8, HK).translate([0, K.y0 + 7.4, 0]); l.push({ ad: "kaideyazi", grup: "kaideyazi", m: h, b: h, ac: [0, 0, -30] }); }
  // Balon direği: figürün arka yanında; terlikte bandın karşısında
  const yB = 8 * k, bal = [];
  if (yazi.balon) bal.push([ikili ? -1 : S.kaide === "terlik" ? -1 : 1, yazi.balon]);
  if (ikili && yazi.balon2) bal.push([1, yazi.balon2]);
  bal.forEach(([s, y], i) => {
    const B = balon(G, y, s, k, A.pay), x = s * (ikili ? 65 : 31.5) * k, kay = [x, yB, HK];
    kaide = kaide.subtract(B.yuva.translate(kay));
    const m = B.yer(B.levha).translate(kay), t = B.yer(B.yazi).translate(kay), ac = [s * 16, 10, 12];
    const dy = i * 200; // baskıda ikinci balon yanına dizilir
    l.push({ ad: `balon${i}`, grup: "balon", m, b: B.levha.translate([dy, 0, 0]), ac }, { ad: `balonyazi${i}`, grup: "balonyazi", m: t, b: B.yazi.translate([dy, 0, 0]), ac });
  });
  l.push({ ad: "kaide", grup: "kaide", m: kaide, b: kaide, ac: [0, 0, -30] });
  diz(l);
  // Devrilme: ağırlık merkezi ile en yakın kenar (figür %40, kaide %35 dolu sayılır)
  const mF = V * 0.4, mK = kaide.volume() * 0.35, z = (mF * (HK + 48 * k) + mK * HK * 0.5) / (mF + mK), y = (mK * K.cy) / (mF + mK), aci = Math.atan2(Math.min(K.y1 - y, y - K.y0) - 1, z) / RAD;
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const p of l) { const b = p.m.boundingBox(); mn = mn.map((v, i) => Math.min(v, b.min[i])); mx = mx.map((v, i) => Math.max(v, b.max[i])); }
  const fg = l.filter((p) => !/^(balon|kaide|kayis)/.test(p.grup)).reduce((t, p) => Math.max(t, p.m.boundingBox().max[2]), 0);
  return { parca: l, olcu: { en: mx[0] - mn[0], derin: mx[1] - mn[1], boy: mx[2], figur: fg, kaideEn: kaide.boundingBox().max[0] - kaide.boundingBox().min[0], kaideDerin: K.y1 - K.y0, aci: Math.min(aci, 45) } };
}
/** Aynı nesnede basılan gruplar (levha + yazısı, formanın iki rengi) baskıda birlikte dizilir */
const BIRLIK = [["forma1", "forma2"], ["isimlik", "isimyazi"], ["balon", "balonyazi"]];
function diz(l) {
  for (const [a, b] of BIRLIK) {
    const ek = {}, al = (p) => p.ad.replace(/^(isimlik|isimyazi|balonyazi|balon)-?/, "").replace(/^(duktur-forma(?:On|Arka))\d$/, "$1");
    for (const p of l) if (p.grup === a || p.grup === b) (ek[al(p)] ||= []).push(p);
    let x = 0;
    for (const g of Object.values(ek)) {
      const bb = g.map((p) => p.b.boundingBox()), mn = [0, 1, 2].map((i) => Math.min(...bb.map((q) => q.min[i]))), mx = Math.max(...bb.map((q) => q.max[0]));
      for (const p of g) p.b = p.b.translate([x - mn[0], -mn[1], -mn[2]]);
      x += mx - mn[0] + 6;
    }
  }
}
export { copSil, tablaDiz } from "../../_adjy/kati-ortak.js";
