/* ==========================================================================
   SAHNELİ YILBAŞI TOPU — geometri (manifold-3d; saf hesap, DOM yok)

   Birim mm. Kurulu duruş: X sağ, Y arkaya, Z yukarı. Top iki yarımdır:
     arka   : sırtı düz kâse, sırtüstü basılır (en yatık yeri 46°)
     cerceve: önü açık halka; ekvatorda arkaya geçmeli oturur, ağzı yukarı
     panel  : ağzın alt parçası, isim ve yıl kabartma (tek renk değişimi);
              kenarı kürenin içine uyar, içeriden takılır, öne çıkamaz
     gok    : arka duvardaki disk, ay ve yıldızlar kabartma (renk değişimi)
     siluet : kar örtüsündeki yarığa dikilen fon
     karortu: sahnenin zemini; öğelerin izleri 0,8 mm yuva
     baslik : askı başlığı, tepedeki baklava dişe oturur
   Hepsi desteksiz. Öğeler çap 90 için çizilir, çapla ölçeklenir.
   ========================================================================== */
import {
  TAU, RAD, clamp, yumusak, karis, copKur, copSil, tut, onbellek, halkaKati, agdanKati, kutu, pahKutu, donel, prizma, levhaXZ, birlestir, cubuk,
  sdfKati, yBir, elips, kapsul, kure, karma, gur2, harfKati, tablaDiz,
} from "../../_adjy/kati-ortak.js";

export const DOKULAR = ["dilimli", "burgulu", "yildizli", "duz"];
export const OGELER = ["ev", "cam", "kardanadam", "hediye", "fener", "kopru", "yok"];
export const FONLAR = ["dag", "orman", "koy", "yok"];
export const GOKLER = ["ay", "yildiz", "kar", "duz"];
export const SINIR = { cap: [80, 120] };
const ET = 2.4, SIRT = 0.72, AGIZ = 0.6, YUVA = 0.8;
export const YAZI = { isim: { h: 7, enCok: 46 }, yil: { h: 4.8, enCok: 27 } }; // çap 90 için
const dik = (m) => m.rotate([90, 0, 0]), yat = (m) => m.rotate([-90, 0, 0]), duz = (m) => m;

const yildizCokgen = (r, ic = 0.42, n = 5, don = 90) => Array.from({ length: n * 2 }, (_, i) => { const a = (don + (i * 180) / n) * RAD, q = i & 1 ? r * ic : r; return [q * Math.cos(a), q * Math.sin(a)]; });

// ---------------------------------------------------------------- TOP
/** Dış yüzdeki kabartma: t açı, d derinlik ekseni (öne +) → dışa mm */
function desen(tur, R) {
  if (tur === "dilimli") return (t) => -1.5 * (1 - Math.abs(Math.cos(t * 11)) ** 0.7);
  if (tur === "burgulu") return (t, d) => -1.6 * (1 - Math.abs(Math.cos(t * 9 + (d / R) * 1.7)) ** 0.75);
  if (tur === "yildizli") {
    // Kürenin yüzünde şaşırtmalı iki sıra beş köşeli yıldız
    const N = 14, a = 0.105, b = 0.053, by = b * Math.sin(Math.PI / 5), ax = a - b * Math.cos(Math.PI / 5);
    return (t, d) => {
      let e = 0;
      for (const [d0, kay] of [[0.32, 0], [-0.25, 0.5]]) {
        const u = ((((t * N) / TAU + kay) % 1) + 1) % 1 - 0.5, x = ((u * TAU) / N) * Math.sqrt(1 - d0 * d0), y = Math.asin(clamp(d / R, -1, 1)) - Math.asin(d0);
        const dilim = TAU / 5, w = ((Math.atan2(x, y) % dilim) + dilim) % dilim, q = Math.min(w, dilim - w); // en yakın uçtan açı
        e = Math.max(e, clamp((((a * by) / (by * Math.cos(q) + ax * Math.sin(q)) - Math.hypot(x, y)) * R) / 0.9 + 0.3, 0, 1));
      }
      return e;
    };
  }
  return () => 0;
}
function topKur(G, R, tur) {
  const ri = R - ET, zs = -SIRT * R, za = AGIZ * R, f = desen(tur, R), n = tur === "duz" ? 180 : 420;
  const halka = (r, d) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, q = typeof r === "function" ? r(a) : r; return [q * Math.cos(a), q * Math.sin(a), d]; });
  const kesit = (d) => Math.sqrt(Math.max(0, R * R - d * d));
  const ic = G.M.sphere(ri, 160), diz = (a, b, k) => Array.from({ length: k + 1 }, (_, i) => a + ((b - a) * i) / k);
  // Arka kâse
  const sonuk = (d) => yumusak((d - zs) / 7) * yumusak((-1.5 - d) / 5);
  let arka = halkaKati(G, [halka(kesit(zs) - 0.7, zs), ...diz(zs + 0.7, 0, tur === "duz" ? 40 : 44).map((d) => halka((a) => kesit(d) + f(a, d) * sonuk(d), d))]);
  const dil = ri + 1.05;
  arka = arka.add(G.M.cylinder(3.4, dil, dil, 160).translate([0, 0, -1])).subtract(ic.intersect(kutu(G, -R, R, -R, R, zs + 2, R)));
  arka = arka.subtract(kutu(G, -R, R, R - 1.6, R + 5, -R, R));
  const b = 3; // askı başlığının baklava dişi
  arka = arka.add(levhaXZ(G, [[-b, 0], [0, -b], [b, 0], [b - 2.4, 2.4], [-b + 2.4, 2.4]], 4.4, R - 2.6));
  // Çerçeve: ekvatorda boncuklu kuşak, ağızda dışa dönük dudak
  const kusak = (a) => 0.45 * Math.abs(Math.sin(a * 48));
  const cH = [halka(R + 1.0, 0), halka((a) => R + 1.6 + kusak(a) * 0.4, 0.8), halka((a) => R + 1.8 + kusak(a), 1.8), halka((a) => R + 1.8 + kusak(a), 3.2), halka((a) => R + 1.3 + kusak(a) * 0.4, 4.3), halka(kesit(5.2) + 0.2, 5.2)];
  const s2 = (d) => yumusak((d - 5.4) / 3) * yumusak((za - 4.2 - d) / 3);
  for (const d of diz(5.8, za - 3.4, tur === "duz" ? 20 : 34)) cH.push(halka((a) => kesit(d) + f(a, d) * s2(d), d));
  const du = kesit(za);
  cH.push(halka(du + 2.2, za - 2.4), halka(du + 2.5, za - 1.6), halka(du + 2.2, za - 0.6), halka(du + 1.5, za));
  let on = halkaKati(G, cH).subtract(ic).subtract(donel(G, [[0, -1], [dil + 0.2, -1], [dil + 0.2, 2.7], [ri - 0.6, 2.7 + ET], [0, 2.7 + ET]], 160));
  on = on.subtract(kutu(G, -R, R, R - 1.6, R + 5, -R, R));
  return { arka, on };
}

// ---------------------------------------------------------------- ÖĞELER (çap 90; taban z = 0)
const evKur = (G) => {
  const w = 8.4, d = 6.6, h = 10.5, t = 1.5, cat = [[-w, 0], [w, 0], [w, h], [0, h + w * 0.98], [-w, h]];
  let ev = levhaXZ(G, cat, 2 * d, -d);
  const c = [];
  for (let z = 2.1; z < h - 0.5; z += 2.1) {
    // Kütük aralıkları: 45° oluk
    const o = levhaXZ(G, [[0, z - 0.45], [0.45, z], [0, z + 0.45], [-3, z + 0.45], [-3, z - 0.45]], 40, -20);
    c.push(o.translate([-w, 0, 0]), o.rotate([0, 0, 180]).translate([w, 0, 0]));
    const p = levhaXZ(G, [[0, z - 0.45], [0.45, z], [0, z + 0.45], [-3, z + 0.45], [-3, z - 0.45]], 40, -20).rotate([0, 0, 90]);
    c.push(p.translate([0, -d, 0]), p.rotate([0, 0, 180]).translate([0, d, 0]));
  }
  // İç boşluk: ışık bloğu alttan girer
  const ib = [[-w + t, -1], [w - t, -1], [w - t, h - 0.6], [0.4, h + w - t - 1.6], [-0.4, h + w - t - 1.6], [-w + t, h - 0.6]];
  c.push(levhaXZ(G, ib, 2 * (d - t), -d + t));
  const kemer = (x, z0, g, y) => [[x - g, z0], [x + g, z0], [x + g, z0 + y], [x + g * 0.5, z0 + y + g * 0.8], [x - g * 0.5, z0 + y + g * 0.8], [x - g, z0 + y]];
  const pen = [kemer(-4.4, 3.6, 1.75, 2.5), kemer(4.4, 3.6, 1.75, 2.5), kemer(0, 11.6, 1.5, 1.6)];
  for (const p of pen) c.push(levhaXZ(G, p, 4, -d - 1));
  for (const s of [-1, 1]) c.push(levhaXZ(G, kemer(0, 3.6, 2.1, 2.5), 4, -2).rotate([0, 0, 90]).translate([s * w, 0, 0]));
  ev = ev.subtract(birlestir(G, c));
  // Kapı: içe oturan tahta, sövesi ve kolu
  const kp = kemer(0, 0, 1.75, 5.2);
  ev = ev.add(levhaXZ(G, kemer(0, 0, 2.5, 5.4), 1.1, -d - 0.5)).subtract(levhaXZ(G, kp, 0.9, -d - 0.9)).subtract(birlestir(G, [-0.6, 0.6].map((x) => kutu(G, x - 0.16, x + 0.16, -d - 1, -d + 0.3, 0.5, 6)))).add(kutu(G, 0.95, 1.5, -d - 0.45, -d + 0.4, 3, 3.6));
  // Baca: arka sağ yamaçtan çıkar
  ev = ev.add(kutu(G, 2.8, 6.4, 0.6, 4.2, h - 2, h + 9.4).subtract(kutu(G, 3.7, 5.5, 1.5, 3.3, h + 6, h + 20))).subtract(levhaXZ(G, ib, 2 * (d - t), -d + t));
  const isik = levhaXZ(G, ib.map(([x, z]) => [x * 0.965, z < 0 ? 0 : z - 0.35]), 2 * (d - t) - 0.4, -d + t + 0.2);
  // Kar yüklü çatı: kalın, saçağı dalgalı; alınlığı aşağı basılır
  const ust = [], alt = [], k = Math.SQRT1_2, sac = 3.0, yan = [];
  for (let i = 0; i <= 12; i++) { const u = i / 12, x = (w + sac * 0.78) * (1 - u), z = h + w * 0.98 - x * 0.98; yan.push([x + (2.6 + 0.35 * Math.sin(i * 1.9)) * k, z + (2.6 + 0.35 * Math.sin(i * 1.9)) * k]); }
  ust.push(...yan.slice(0, -1), [1.1, h + w * 0.98 + 3.3], [-1.1, h + w * 0.98 + 3.4], ...yan.slice(0, -1).reverse().map(([x, z]) => [-x, z]));
  alt.push([-(w + sac * 0.78), h - sac * 0.76 + 0.1], [0, h + w * 0.98 + 0.12], [w + sac * 0.78, h - sac * 0.76 + 0.1]);
  const cp = [...ust, ...alt], CS = G.CS.ofPolygons([cp], "NonZero"), cd = d + 1.8;
  let kar = CS.extrude(2 * cd - 1.2).translate([0, 0, 0.6]).add(CS.offset(-0.5, "Round").extrude(2 * cd)).rotate([90, 0, 0]).translate([0, cd, 0]);
  kar = kar.subtract(kutu(G, 2.6, 6.6, 0.4, 4.4, 0, 60)).add(kutu(G, 2.5, 6.7, 0.3, 4.5, h + 9.5, h + 10.7).subtract(kutu(G, 3.7, 5.5, 1.5, 3.3, 0, 60)));
  // baca üstündeki kar ayrı gövde olurdu: bacanın kendisinde kalır
  kar = kar.decompose().sort((a, b) => b.volume() - a.volume())[0];
  return { p: [{ g: "ahsap", m: ev, y: duz }, { g: "altin", m: isik, y: duz }, { g: "kar", m: kar, y: (m) => m.rotate([-90, 0, 0]) }] };
};
const camKur = (G) => {
  // Kat kat etekli çam; her katın altı 45°, alt etek tablaya oturur
  const n = 132, kat = [[0, 10.4, 5.6], [7.6, 8.7, 4.4], [13.6, 7.1, 3.4], [18.8, 5.5, 2.4], [23.4, 3.9, 1.5]], H = [];
  const hal = (r, z, g = 0, f = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, c = 0.5 + 0.5 * Math.cos(9 * a + f), q = r * (1 - g * (1 - c ** 0.7)); return [q * Math.cos(a), q * Math.sin(a), z]; });
  kat.forEach(([z, r, ic], k) => {
    const alt = k ? kat[k - 1][2] : r - 0.8, zd = z + (k ? r - alt : 0.8), ust = k < 4 ? kat[k + 1][0] : 29.5, f = k * 2.1;
    for (const t of k ? [0, 0.3, 0.65, 1] : [0, 1]) H.push(hal(karis(alt, r, t), karis(z, zd, t), 0.26 * (k ? t : 1), f));
    for (const t of [0.12, 0.4, 0.7, 0.97]) H.push(hal(karis(r, ic, t ** 0.8), karis(zd + 0.4, ust, t), 0.26 * (1 - 0.8 * t), f));
  });
  H.push(hal(0.7, 31));
  const m = halkaKati(G, H).add(kutu(G, -0.75, 0.75, -1.1, 1.1, 27, 33.4));
  const yz = levhaXZ(G, yildizCokgen(4.2, 0.46), 2.2, -1.1).translate([0, 0, 35.2]).subtract(kutu(G, -0.9, 0.9, -5, 5, 20, 33.5));
  return { p: [{ g: "cam", m, y: duz }, { g: "altin", m: yz, y: (q) => q.rotate([-90, 0, 0]) }] };
};
const kardanKur = (G) => {
  const govde = (x, y, z) => -yBir(yBir(elips(x, y, z, 0, 0, 5.6, 8.0, 7.7, 6.9), elips(x, y, z, 0, 0, 14.6, 5.9, 5.7, 5.2), 2.2), kapsul(x, y, z, [0, 0, 14], [0, 0, 19], 3.4), 1.2);
  let g = sdfKati(G, govde, [[-9, -9, -1], [9, 9, 23]], 0.6).trimByPlane([0, 0, 1], 0.4).translate([0, 0, -0.4]).trimByPlane([0, 0, -1], -18.6);
  for (const [z, y] of [[8.2, -7.1], [12.9, -5.5], [16.2, -5.2]]) g = g.subtract(cubuk(G, [0, y - 2, z], [0, y + 0.7, z], 0.85, 0.85, 14));
  for (const s of [-1, 1]) g = g.subtract(cubuk(G, [s * 3, 0, 15.2], [s * 8, -0.4, 16.8], 0.95, 0.95, 12)); // kol deliği
  g = g.subtract(G.M.cylinder(3, 1.7, 1.7, 24).translate([0, 0, 15.8]));
  const bas = (x, y, z) => -elips(x, y, z, 0, 0, 22.4, 4.9, 4.7, 4.5);
  let b = sdfKati(G, bas, [[-6, -6, 17], [6, 6, 28]], 0.5).trimByPlane([0, 0, 1], 18.8).trimByPlane([0, 0, -1], -26.2).add(G.M.cylinder(2.8, 1.45, 1.45, 24).translate([0, 0, 16.1]));
  for (const s of [-1, 1]) b = b.subtract(cubuk(G, [s * 1.7, -7, 23.6], [s * 1.55, -3.6, 23.5], 0.62, 0.62, 12));
  for (let i = 0; i < 5; i++) { const a = (-150 + i * 30) * RAD; b = b.subtract(cubuk(G, [2.2 * Math.cos(a), -7, 21.9 + 1.5 * Math.sin(a)], [2.2 * Math.cos(a), -3.7, 21.9 + 1.5 * Math.sin(a)], 0.36, 0.36, 8)); }
  b = b.subtract(cubuk(G, [0, -7, 22.4], [0, -2.6, 22.4], 0.9, 0.9, 14));
  const burun = donel(G, [[0, 0], [1.15, 0], [1.15, 0.5], [0.45, 4.2], [0, 4.4]], 20).add(G.M.cylinder(1.7, 0.72, 0.72, 16).translate([0, 0, -1.6]));
  // Atkı: boyunda halka, önde sarkan uç; ters basılır
  let at = donel(G, [[3.35, 17.4], [6.0, 17.4], [6.3, 18.3], [6.0, 19.5], [5.4, 20.2], [3.9, 20.2], [3.35, 19.6]], 48);
  const uc = (x0, x1, z0, z1) => { const l = []; for (const [x, z] of [[x0, z1], [x1, z1], [x0 - 0.4, z0], [x1 - 0.2, z0]]) { const yy = -Math.sqrt(Math.max(0, 1 - ((z - 14.6) / 5.2) ** 2)) * 5.7 - 0.12; l.push([x, Math.min(-4.6, yy), z], [x, Math.min(-4.6, yy) - 1.4, z]); } return G.M.hull(l); };
  at = at.add(uc(1.0, 3.8, 11.6, 18.9)).subtract(birlestir(G, [1.6, 2.5, 3.4].map((x) => kutu(G, x - 0.45, x - 0.05, -9, -3, 10, 12.6)))).subtract(g.translate([0, 0, 0]));
  at = at.subtract(b).decompose().sort((x, y) => y.volume() - x.volume())[0];
  const sap = donel(G, [[0, 26.2], [5.4, 26.2], [5.6, 26.9], [5.2, 27.4], [3.7, 27.5], [3.5, 32], [3.2, 32.5], [0, 32.5]], 44);
  const kol = (s) => { const y = (x, z) => [s * x, -0.4 * (x - 3) / 5, z]; return birlestir(G, [cubuk(G, y(3.4, 15.3), y(13.2, 19.0), 0.78, 0.7, 10), cubuk(G, y(10.4, 17.9), y(12.4, 21.4), 0.68, 0.62, 10), cubuk(G, y(10.8, 18.1), y(13.6, 16.9), 0.68, 0.62, 10)]).intersect(kutu(G, -20, 20, -1.2, 0.3, 0, 40)); };
  return { p: [{ g: "kar", m: g, y: duz }, { g: "vurgu", m: at, y: (m) => m.rotate([180, 0, 0]) }, { g: "kar", m: b, y: (m) => m.rotate([180, 0, 0]) }, { g: "altin", m: burun.rotate([90, 0, 0]).translate([0, -4.62, 22.4]), y: (m) => m.rotate([-90, 0, 0]) }, { g: "ahsap", m: sap, y: duz }, { g: "ahsap", m: kol(1), y: (m) => m.rotate([-90, 0, 0]) }, { g: "ahsap", m: kol(-1), y: (m) => m.rotate([-90, 0, 0]) }] };
};
const paket = (G, w, h) => {
  const k = w / 2, o = 1.15, der = 0.75; // şerit yarı eni, oluk
  let m = pahKutu(G, w, w, h, 0.6);
  m = m.subtract(birlestir(G, [kutu(G, -o - 0.12, o + 0.12, -k - 1, k + 1, h - der, h + 1), kutu(G, -k - 1, k + 1, -o - 0.12, o + 0.12, h - der, h + 1), ...[0, 90, 180, 270].map((a) => kutu(G, k - der, k + 1, -o - 0.12, o + 0.12, -1, h + 1).rotate([0, 0, a]))]));
  let s = birlestir(G, [kutu(G, -o, o, -k, k, h - der + 0.08, h + 0.5), kutu(G, -k, k, -o, o, h - der + 0.08, h + 0.5), ...[0, 90, 180, 270].map((a) => kutu(G, k - der + 0.08, k + 0.35, -o, o, 0, h + 0.5).rotate([0, 0, a]))]);
  // Fiyonk: iki dolgun ilmek, iki uç
  const f = (x, y, z) => { const ax = Math.abs(x); let d = Math.max(elips(ax, y, z, 2.6, 0, h + 2.0, 2.7, 1.5, 1.75), -elips(ax, y, z, 2.75, 0, h + 2.1, 1.35, 9, 0.62)); d = yBir(d, elips(x, y, z, 0, 0, h + 1.5, 1.25, 1.35, 1.4), 0.5); d = yBir(d, kapsul(ax, y, z, [0.4, -0.6, h + 0.75], [3.2, -2.7, h + 0.7], 0.75, 0.85), 0.4); return -d; };
  s = s.add(sdfKati(G, f, [[-6, -4, h - 0.5], [6, 3, h + 5]], 0.4).trimByPlane([0, 0, 1], h));
  return { m, s };
};
const hediyeKur = (G) => {
  const a = paket(G, 12.4, 10.2), b = paket(G, 8.4, 6.6), A = (m) => m.rotate([0, 0, 14]).translate([-3.6, 2.2, 0]), B = (m) => m.rotate([0, 0, -20]).translate([6.2, -6.9, 0]);
  return { p: [{ g: "vurgu", m: A(a.m), y: duz }, { g: "altin", m: A(a.s), y: duz }, { g: "cam", m: B(b.m), y: duz }, { g: "altin", m: B(b.s), y: duz }] };
};
const fenerKur = (G) => {
  const direk = donel(G, [[0, 0], [4.6, 0], [4.6, 1.4], [3.6, 2.2], [3.3, 3.6], [2.1, 5.2], [1.6, 6.6], [1.5, 20], [2.2, 20.8], [2.2, 21.5], [1.6, 22.2], [3.9, 24.6], [3.9, 25.6], [0, 25.6]], 40).subtract(G.M.cylinder(2, 2.35, 2.35, 6).translate([0, 0, 24.7]));
  const cam = G.M.cylinder(7.7, 2.15, 3.0, 6).translate([0, 0, 24.75]);
  const sap = donel(G, [[0, 32.5], [4.4, 32.5], [4.5, 33.1], [2.9, 34.6], [1.4, 36.2], [1.5, 36.9], [0.9, 37.8], [0, 38]], 6);
  return { p: [{ g: "ahsap", m: direk, y: duz }, { g: "altin", m: cam, y: duz }, { g: "ahsap", m: sap, y: duz }] };
};
const kopruKur = (G) => {
  // Önden bakan kemerli köprü; altından donmuş dere geçer
  const W = 13.4, d = 4.6, ust = (x) => 9.4 - 6.2 * (x / W) ** 2, p = [], q = [];
  for (let i = 0; i <= 24; i++) { const x = -W + (2 * W * i) / 24; p.push([x, ust(x)]); }
  for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI; q.push([7.2 * Math.cos(a), Math.max(-0.01, 6.4 * Math.sin(a) ** 0.92)]); }
  let m = levhaXZ(G, [[W, 0], ...p.slice().reverse(), [-W, 0], ...q.slice().reverse()], 2 * d, -d);
  const kes = [];
  for (let x = -W + 1.6; x < W - 0.8; x += 2.05) kes.push(kutu(G, x - 0.2, x + 0.2, -d - 1, d + 1, ust(x) - 0.55, ust(x) + 3));
  // Taş derzleri kemerin alnında
  for (let i = 0; i <= 8; i++) { const a = ((i + 0.5) / 9) * Math.PI, c = Math.cos(a), s = Math.sin(a) ** 0.92; for (const y of [-1, 1]) kes.push(G.M.hull([[7.2 * c, 6.4 * s], [9.6 * c, 8.4 * s]].flatMap(([x, z]) => [[x - 0.2, y * d - 0.35, z], [x + 0.2, y * d - 0.35, z], [x - 0.2, y * d + 0.5, z], [x + 0.2, y * d + 0.5, z], [x, y * d, z + 0.3]]))); }
  m = m.subtract(birlestir(G, kes));
  // Korkuluk: dikmeler ve kavisli küpeşte
  const l = [m];
  for (const y of [-d + 0.8, d - 0.8]) {
    for (const x of [-11.6, -7.0, -2.35, 2.35, 7.0, 11.6]) l.push(kutu(G, x - 0.75, x + 0.75, y - 0.8, y + 0.8, ust(x) - 2, ust(x) + 5.2));
    const k = p.slice(2, -2).map(([x, z]) => [x, z + 4.2]);
    l.push(levhaXZ(G, [...k, ...k.slice().reverse().map(([x, z]) => [x, z + 1.3])].reverse(), 1.6, y - 0.8));
  }
  return { p: [{ g: "ahsap", m: birlestir(G, l), y: duz }] };
};
const KUR = { ev: evKur, cam: camKur, kardanadam: kardanKur, hediye: hediyeKur, fener: fenerKur, kopru: kopruKur };

// ---------------------------------------------------------------- FON VE GÖK
/** Fon silueti (çap 90; x–y, y yukarı): { alt: çokgenler, kab: öndeki kabartma, del: pencereler } */
function fonCiz(tur) {
  const T = -22; // kar örtüsünün içinde biter, altı kesilir
  if (tur === "dag") {
    const tepe = [[-46, -9], [-37, 3], [-30, -1], [-20, 14], [-15.5, 10.5], [-11, 13], [-1, -0.5], [4, 4], [8, 1.5], [18, 19.5], [22.5, 14], [26, 15.5], [36, -1], [46, -8]];
    const kar = [];
    for (const [x, y, g] of [[-20, 14, 0], [-11, 13, 0], [18, 19.5, 1]]) { const b = g ? 1.25 : 0.95; kar.push([[x, y + 0.01], [x + 5.6 * b, y - 7.4 * b], [x + 3.2 * b, y - 5.6 * b], [x + 1.6 * b, y - 8.6 * b], [x - 0.6 * b, y - 5.4 * b], [x - 2.8 * b, y - 8.2 * b], [x - 4.1 * b, y - 5.2 * b], [x - 5.6 * b, y - 7.0 * b]]); }
    return { alt: [[[-46, T], [46, T], ...tepe.slice().reverse()]], kab: kar, del: [] };
  }
  if (tur === "orman") {
    const agac = (x, t, b) => { const p = [[x - 1.1, T], [x + 1.1, T]], n = 5, sag = []; for (let i = 0; i < n; i++) { const u = i / n, z0 = karis(t - b * 1.05, t, u), r = (b * 0.42) * (1 - u) ** 0.9 + 0.6; sag.push([r, z0], [r * 0.52, z0 + (b * 1.05) / n - 0.2]); } return [p[0], p[1], [x + 1.1, t - b * 1.05], ...sag.map(([r, z]) => [x + r, z]), [x, t + 1.5], ...sag.slice().reverse().map(([r, z]) => [x - r, z]), [x - 1.1, t - b * 1.05]]; };
    return { alt: [[-37, 5, 23], [-29, 13, 29], [-21.5, 8, 25], [-14, 16.5, 32], [-6, 9, 25], [1.5, 13.5, 29], [9, 7, 23], [16, 18, 33], [24, 11, 27], [31, 14, 29], [38, 5, 23]].map((a) => agac(...a)), kab: [], del: [] };
  }
  // köy: sivri çatılı evler, saat kulesi
  const alt = [[[-46, T], [46, T], [46, -13], [-46, -13]]], kab = [], del = [];
  for (const [x, w, h, c] of [[-33, 6.4, -1, 6.5], [-20.5, 5.8, 5, 7], [-9, 5.6, -0.5, 6], [13.5, 6, 3, 7], [26, 6.4, 6.5, 7], [37, 5.4, 0, 6]]) {
    alt.push([[x - w, T], [x + w, T], [x + w, h], [x + w + 0.9, h - 0.2], [x, h + c], [x - w - 0.9, h - 0.2], [x - w, h]], [[x + w * 0.35, h], [x + w * 0.35 + 1.9, h], [x + w * 0.35 + 1.9, h + c + 0.4], [x + w * 0.35, h + c + 0.4]]);
    kab.push([[x - w - 0.9, h - 0.2], [x - w - 0.2, h - 1.3], [x, h + c - 1.9], [x + w + 0.2, h - 1.3], [x + w + 0.9, h - 0.2], [x, h + c]]);
    for (const sx of [-0.5, 0.5]) for (const y of [h - 5, h - 11]) del.push([[x + sx * w - 1, y], [x + sx * w + 1, y], [x + sx * w + 1, y + 2.6], [x + sx * w - 1, y + 2.6]]);
  }
  alt.push([[-1.6, T], [6.6, T], [6.6, 11], [7.5, 11], [7.5, 12], [2.5, 22], [-2.5, 12], [-2.5, 11], [-1.6, 11]]);
  del.push(Array.from({ length: 20 }, (_, i) => [2.5 + 2.1 * Math.cos((i / 20) * TAU), 7 + 2.1 * Math.sin((i / 20) * TAU)]), [[1.5, -3], [3.5, -3], [3.5, 1], [1.5, 1]]);
  return { alt, kab, del };
}
function gokCiz(G, tur, r) {
  const l = [], P = (c, x, y) => l.push(G.CS.ofPolygons([c.map((q) => [q[0] + x, q[1] + y])], "NonZero"));
  const yildizlar = (b) => { for (const [x, y, q] of b) if (Math.hypot(x, y) + q < r - 0.8) P(yildizCokgen(q, 0.4, q > 2 ? 5 : 4), x, y); };
  if (tur === "ay") {
    l.push(G.CS.circle(6.4, 64).translate([-12, 19]).subtract(G.CS.circle(5.6, 64).translate([-8.9, 20.7])));
    yildizlar([[3, 26, 2.2], [13, 22, 1.7], [-1, 17.5, 1.6], [20, 12, 2.2], [-22, 8, 1.7], [9, 13, 1.6], [-24, 15.5, 1.5], [22, 20, 1.5]]);
  } else if (tur === "yildiz") {
    // Kuyruklu yıldız: yay çizen üç iz
    P(yildizCokgen(5, 0.42), 10, 17);
    for (const [k, w] of [[0, 1.0], [2.6, 0.8], [-2.6, 0.8]]) { const u = [], a = []; for (let i = 0; i <= 14; i++) { const t = i / 14, x = 5.4 - 26 * t + (k < 0 ? 1.5 : 0), y = 17.5 + k * (1 - 0.3 * t) + 7.5 * Math.sin(t * 1.9) - 6.4 * t * t, q = w * (1 - t * 0.55); u.push([x, y + q]); a.push([x, y - q]); } l.push(G.CS.ofPolygons([[...a.reverse(), ...u]], "NonZero")); }
    yildizlar([[22, 11, 1.7], [18, 25, 1.6], [-3, 10, 1.6], [-23, 6, 1.7], [-12, 10.5, 1.5], [3, 28.5, 1.5]]);
  } else if (tur === "kar") {
    const tane = (x, y, q) => { for (let k = 0; k < 6; k++) { const a = k * 60, e = (c) => l.push(G.CS.ofPolygons([c], "NonZero").rotate(a).translate([x, y])); e([[-0.5, 0], [0.5, 0], [0.5, q], [-0.5, q]]); e([[0, q * 0.5], [q * 0.42, q * 0.8], [q * 0.42 - 0.62, q * 0.8 + 0.72], [-0.5, q * 0.5 + 0.8]]); e([[0, q * 0.5], [0.5, q * 0.5 + 0.8], [-q * 0.42 + 0.62, q * 0.8 + 0.72], [-q * 0.42, q * 0.8]]); } };
    for (const a of [[-11, 18, 6.2], [7, 24, 4.6], [17, 12.5, 5.2], [0, 9.5, 3.6], [-23.5, 6, 4], [20, 22.4, 2.8], [-1.5, 29.5, 2.8]]) if (Math.hypot(a[0], a[1]) + a[2] < r - 0.6) tane(...a);
  }
  return l.length ? l.reduce((t, q) => t.add(q)) : null;
}

// ---------------------------------------------------------------- HEPSİ
/**
 * S { cap, doku, sol, orta, sag, fon, gok, ayak: "yok" | "var" }, yazi: [{ dong, y }] (panel üstünde, y: çap 90'da mm)
 * Döner { parca: [{ ad, grup, m, b, ac }], olcu }
 */
export function sahneliTop(G, S, A = {}, yazi = []) {
  copKur(G);
  const pay = A.pay ?? 0.2, R = S.cap / 2, s = R / 45, ri = R - ET, za = AGIZ * R, zs = -SIRT * R, l = [], ekle = (ad, grup, m, y, ac) => l.push({ ad, grup, m, b: y(m), ac });
  const T = onbellek(`top${S.cap}-${S.doku}`, () => topKur(G, R, S.doku));
  ekle("arka", "top", dik(T.arka), yat, [0, 0, 0]);
  ekle("cerceve", "cerceve", dik(T.on), yat, [0, -R * 1.9, 0]);

  const zemZ = -0.34 * R; // kar örtüsünün ortalama kotu
  // Panel: kürenin içine oturan yay parçası, üst kenarı kar gibi dalgalı
  const p1 = za - 0.8, p0 = p1 - 2.6, ust = [];
  for (let i = 0; i <= 40; i++) { const x = -R + (2 * R * i) / 40; ust.push([x, zemZ + s * (1.5 + 0.9 * Math.sin(x / s / 7.5 + 0.6) + 0.5 * Math.sin(x / s / 3.4))]); }
  let panel = prizma(G, [[-R, -R], [R, -R], ...ust.slice().reverse()], p1 - p0, p0).intersect(G.M.sphere(ri - 0.15, 160));
  ekle("panel", "panel", dik(panel), yat, [0, -R * 1.25, 0]);
  if (yazi.length) ekle("yazi", "yazi", dik(birlestir(G, yazi.map((q) => harfKati(G, q.dong, 0.81, p1 - 0.01).translate([0, q.y * s, 0])))), yat, [0, -R * 1.25, 0]);

  // Gök diski
  const rg = Math.sqrt((ri - 0.3) ** 2 - (zs + 2) ** 2), g1 = zs + 2 + 1.4;
  ekle("gok", "gok", dik(G.M.cylinder(1.4, rg, rg, 120).translate([0, 0, zs + 2.02])), yat, [0, -R * 0.12, 0]);
  const gc = gokCiz(G, S.gok, rg / s);
  if (gc) ekle("isiklar", "yildiz", dik(gc.scale([s, s]).extrude(0.8).translate([0, 0, g1 + 0.02])), yat, [0, -R * 0.12, 0]);

  // Öğeler: yerleri ve yuvaları
  const oge = [["sol", -23.2, -4.6, 8], ["orta", 0, 9.2, 0], ["sag", 23.2, -4.6, -8]].filter(([k]) => S[k] && S[k] !== "yok");
  const oy = [], doldur = [];
  for (const [k, x0, y, don] of oge) {
    const x = x0 - (k === "orta" && S[k] === "hediye" ? 1.8 : 0);
    const E = onbellek("oge-" + S[k], () => KUR[S[k]](G)), sz = k === "orta" ? 1.06 : 1, z = zemZ - YUVA + s * (k === "orta" ? 1.4 : 0);
    const kx = S[k] === "kopru" ? (k === "orta" ? 0.9 : 0.8) : 1;
    const yer = (m) => m.scale([s * sz * kx, s * sz * kx, s * sz * kx]).rotate([0, 0, don]).translate([x * s, y * s, z]), geri = (y2) => (m) => y2(m.translate([-x * s, -y * s, -z]).rotate([0, 0, -don]));
    E.p.forEach((p, i) => {
      const m = yer(p.m);
      ekle(`${S[k]}-${k}-${i + 1}`, p.g, m, geri(p.y), [x * s * 0.5, -R * 0.62, 6 + i * 7 * s]);
      if (p.m.boundingBox().min[2] < 0.3) for (const h of [0.05, YUVA - 0.05]) doldur.push(m.slice(z + h).offset(pay, "Round").extrude(30).translate([0, 0, z]));
    });
    oy.push({ x: x * s, y: y * s, r: (S[k] === "kopru" ? 14 : 11) * s, z: z + YUVA, tur: S[k] });
  }

  // Kar örtüsü: küreye oturan dilim, üstü dalgalı
  const y0 = -(p0 - 0.2), y1 = -(g1 + 0.3), alt = zemZ - 7.5 * s, n = 84, ny = Math.round((n * (y1 - y0)) / (2 * R)), dere = oy.find((o) => o.tur === "kopru");
  const kot = (x, y) => {
    const a = x / s, b = y / s;
    let h = zemZ + s * (1.5 * Math.exp(-(((a + 34) / 11) ** 2) - ((b - 8) / 16) ** 2) + 1.8 * Math.exp(-(((a - 36) / 10) ** 2) - ((b - 10) / 14) ** 2) + 0.7 * gur2(a / 9, b / 9, 5) + 0.25 * gur2(a / 3.6, b / 3.6, 7) + 0.03 * Math.max(0, b + 10));
    for (const o of oy) { const d = Math.hypot(x - o.x, y - o.y); h = karis(o.z, h, yumusak((d - o.r) / (6 * s))); }
    if (dere) { const u = Math.abs(a - dere.x / s - 3.4 * Math.sin((b - dere.y / s) / 9)); h -= 1.3 * s * (1 - yumusak((u - 3.8) / 3)); }
    return h;
  };
  const kose = [], uc = [], id = (i, j, u) => (i * (ny + 1) + j) * 2 + u;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= ny; j++) { const x = -R + (2 * R * i) / n, y = y0 + ((y1 - y0) * j) / ny; kose.push(x, y, alt, x, y, kot(x, y)); }
  const dort = (a, b, c, d) => uc.push(a, b, c, a, c, d);
  for (let i = 0; i < n; i++) for (let j = 0; j < ny; j++) { dort(id(i, j, 1), id(i + 1, j, 1), id(i + 1, j + 1, 1), id(i, j + 1, 1)); dort(id(i, j, 0), id(i, j + 1, 0), id(i + 1, j + 1, 0), id(i + 1, j, 0)); }
  for (let i = 0; i < n; i++) { dort(id(i, 0, 0), id(i + 1, 0, 0), id(i + 1, 0, 1), id(i, 0, 1)); dort(id(i + 1, ny, 0), id(i, ny, 0), id(i, ny, 1), id(i + 1, ny, 1)); }
  for (let j = 0; j < ny; j++) { dort(id(0, j + 1, 0), id(0, j, 0), id(0, j, 1), id(0, j + 1, 1)); dort(id(n, j, 0), id(n, j + 1, 0), id(n, j + 1, 1), id(n, j, 1)); }
  let kar = agdanKati(G, kose, uc).intersect(G.M.sphere(ri - 0.2, 128));
  if (doldur.length) kar = kar.subtract(birlestir(G, doldur));

  // Fon: örtüdeki yarığa dikilir
  if (S.fon && S.fon !== "yok") {
    const yF = 0.47 * R, t = 1.8, rf = Math.sqrt((ri - 0.5) ** 2 - (yF + t) ** 2), C = fonCiz(S.fon), cs = (p) => p.map((q) => G.CS.ofPolygons([q], "NonZero")).reduce((a, b) => a.add(b));
    let c2 = cs(C.alt).scale([s, s]).intersect(G.CS.circle(rf, 120)).subtract(G.CS.square([4 * R, 2 * R], true).translate([0, zemZ - 4.4 * s - R]));
    if (C.del.length) c2 = c2.subtract(cs(C.del).scale([s, s]));
    let f = c2.extrude(t);
    if (C.kab.length) f = f.add(cs(C.kab).scale([s, s]).intersect(c2).extrude(0.7).translate([0, 0, t - 0.01]));
    f = f.decompose().sort((a, b) => b.volume() - a.volume())[0].translate([0, 0, -yF - t]);
    kar = kar.subtract(c2.offset(pay, "Miter").extrude(t + 0.8 + pay * 2).translate([0, 0, -yF - t - pay]).rotate([90, 0, 0]));
    kar = kar.subtract(kutu(G, -rf - 0.3, rf + 0.3, yF - pay, yF + t + pay, zemZ - 4.4 * s - 0.2, R).intersect(G.M.sphere(ri - 0.2 + 1, 64)));
    ekle("fon", "siluet", dik(f), yat, [0, -R * 0.4, 10 * s]);
  }
  kar = kar.decompose().sort((a, b) => b.volume() - a.volume())[0];
  ekle("karortu", "kar", kar, duz, [0, -R * 0.62, 0]);

  // Askı başlığı: tırtıklı bilezik, kubbe ve halka
  const nb = 96, hb = (r, z, k = 0) => Array.from({ length: nb }, (_, i) => { const a = (i / nb) * TAU, q = r + k * Math.abs(Math.cos(a * 9)); return [q * Math.cos(a), q * Math.sin(a), z]; });
  let bas = halkaKati(G, [hb(6.6, 0), hb(7.2, 0.5), hb(7.2, 1.4), hb(6.3, 1.9, 0.5), hb(6.1, 5.0, 0.5), hb(6.3, 5.5), hb(6.3, 6.3), hb(4.8, 7.6), hb(2.6, 8.4)]);
  const ha = (r) => Array.from({ length: 40 }, (_, i) => [r * Math.cos((i / 40) * TAU), r * Math.sin((i / 40) * TAU)]);
  bas = bas.add(levhaXZ(G, ha(4.6), 2.8, -1.4).translate([0, 0, 11.4])).add(kutu(G, -2.6, 2.6, -1.4, 1.4, 6, 9)).subtract(levhaXZ(G, ha(2.6), 9, -4.5).translate([0, 0, 11.4]));
  const bz = R - 1.6;
  bas = bas.subtract(prizma(G, [[-3 - 2 * pay, 0], [-0.6 - 2 * pay, -2.4 - pay], [0.6 + 2 * pay, -2.4 - pay], [3 + 2 * pay, 0], [0, 3 + 2 * pay]], 4.1, -0.5));
  ekle("baslik", "altin", bas.translate([0, 0, bz]), duz, [0, 0, R * 0.35]);

  // Masa ayağı: küreye uyan çember, ekvator kuşağına yer açık
  let taban = -R - 2.3; // ekvator kuşağı
  if (S.ayak === "var") {
    taban = -R - 4.2;
    let a = donel(G, [[0.26 * R, 0], [0.6 * R, 0], [0.61 * R, 1.2], [0.57 * R, 2.6 * s], [0.5 * R, 5 * s], [0.44 * R, 11 * s], [0.38 * R, 11 * s], [0.26 * R, 7 * s]], 120).translate([0, 0, taban]);
    a = a.subtract(G.M.sphere(R + (S.doku === "yildizli" ? 1.25 : 0.25), 160)).subtract(dik(G.M.cylinder(5.8, R + 2.8, R + 2.8, 160).translate([0, 0, -0.4])));
    a = a.decompose().sort((x, y) => y.volume() - x.volume())[0];
    ekle("ayak", "cerceve", a, duz, [0, 0, -R * 0.4]);
  }

  for (const p of l) { p.m = p.m.translate([0, 0, -taban]); }
  let x0 = 1e9, x1 = -1e9, yy0 = 1e9, yy1 = -1e9, z1 = 0;
  for (const p of l) { const b = p.m.boundingBox(); x0 = Math.min(x0, b.min[0]); x1 = Math.max(x1, b.max[0]); yy0 = Math.min(yy0, b.min[1]); yy1 = Math.max(yy1, b.max[1]); z1 = Math.max(z1, b.max[2]); }
  return { parca: l, olcu: { en: x1 - x0, derin: yy1 - yy0, boy: z1, cap: S.cap } };
}
export const tabla = (G, parca, grup) => tablaDiz(G, parca.filter((p) => p.grup === grup).map((p) => p.b));
export { copSil, tut };
