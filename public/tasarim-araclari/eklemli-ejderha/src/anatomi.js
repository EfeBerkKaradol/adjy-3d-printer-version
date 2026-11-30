/* ==========================================================================
   EKLEMLİ EJDERHA — ANATOMİ (yontu alanları; DOM'suz)

   Her elemanın 3B biçimi bir işaretli uzaklık alanıdır (bkz. ./yontu.js).
   Boğumlar elemanın 2B izine (öndekinin süpürmesiyle kırpılmış) yumuşak
   kesişimle sınırlanır: eklem boşluğu 2B izden gelir, yontu onun içinde kalır
   ve kesik kenarları yuvarlanır.

   Yerel düzen (düz duruş): kafa −X'te, Z yukarı, Z = 0 tabla.
     kafa      halka (eklem 1) başlangıçta; burun ucu x = −Lh
     boğum i   ön pim J[i]'de, arka halka J[i+1]'de (yarıçap Ro)
   ========================================================================== */
import { G } from "../../_adjy/geo.js";
import { smin, smax, elipsoid, superElipsoid, koni, kure, silindir, zincir, ayna, birlik, bilesim, alandanKati } from "./yontu.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const yumusak = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const RAD = Math.PI / 180;

// ---------------------------------------------------------------- 2B İZ UZAKLIĞI
/**
 * Çokgen kümesine işaretli 2B uzaklık ızgarası (içeride negatif, çift-tek kuralı).
 * Döner: (x, y) → uzaklık (ızgara dışında büyük pozitif)
 */
export function izUzakligi(poligonlar, kutu, h) {
  const x0 = kutu[0] - 2 * h, y0 = kutu[1] - 2 * h;
  const nx = Math.ceil((kutu[2] - kutu[0]) / h) + 5, ny = Math.ceil((kutu[3] - kutu[1]) / h) + 5;
  const kenar = [];
  for (const pl of poligonlar) for (let i = 0; i < pl.length; i++) {
    const a = pl[i], b = pl[(i + 1) % pl.length];
    kenar.push(a[0], a[1], b[0], b[1]);
  }
  const ne = kenar.length / 4;
  const D = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    const y = y0 + j * h;
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * h;
      let d2 = Infinity, ic = false;
      for (let e = 0; e < ne; e++) {
        const ax = kenar[4 * e], ay = kenar[4 * e + 1], bx = kenar[4 * e + 2], by = kenar[4 * e + 3];
        const ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
        const l2 = ex * ex + ey * ey;
        const t = l2 > 0 ? clamp((wx * ex + wy * ey) / l2, 0, 1) : 0;
        const dx = wx - ex * t, dy = wy - ey * t;
        const q = dx * dx + dy * dy;
        if (q < d2) d2 = q;
        if ((ay > y) !== (by > y) && x < ax + ((y - ay) * ex) / ey) ic = !ic;
      }
      D[j * nx + i] = ic ? -Math.sqrt(d2) : Math.sqrt(d2);
    }
  }
  return (x, y) => {
    const fx = (x - x0) / h, fy = (y - y0) / h;
    if (fx < 0 || fy < 0 || fx > nx - 1.001 || fy > ny - 1.001) return 50;
    const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, b = j * nx + i;
    const c0 = D[b] + (D[b + 1] - D[b]) * u, c1 = D[b + nx] + (D[b + nx + 1] - D[b + nx]) * u;
    return c0 + (c1 - c0) * v;
  };
}

// ---------------------------------------------------------------- DOKU
/**
 * Yüzey oluğu: d derinliğinde, eğimi e olan V oluk (yarı genişlik d / e).
 * mesafe(x, y, z) desen çizgisine uzaklık; yalnız yüzeye yakın katmanda etkili.
 */
const oluk = (d, e, mesafe, sinir = null) => ({
  tur: "duzelt",
  fn: (v, x, y, z) => {
    if (v < -d - 0.2 || v > 0.6) return v;
    if (sinir && !sinir(x, y, z)) return v;
    const m = mesafe(x, y, z);
    if (m > d / e) return v;
    return Math.max(v, v + d - e * m);
  },
});

/**
 * Pul deseni (yandan bakışta x–z): sütun aralığı ax, sıra aralığı az, her sıra
 * yarım sütun kayık. Her pulun kuyruk tarafındaki yayı oluktur.
 */
function pulMesafe(R, ax, az) {
  return (x, y, z) => {
    const sz = Math.round(z / az);
    let m = Infinity;
    for (let ds = -1; ds <= 1; ds++) {
      const sira = sz + ds, cz = sira * az, kay = (((sira % 2) + 2) % 2) * (ax / 2);
      const jx = Math.round((x - kay) / ax);
      for (let dj = -1; dj <= 1; dj++) {
        const cx = (jx + dj) * ax + kay;
        const dx = x - cx, dz = z - cz;
        if (dx < 0) continue; // kuyruk tarafı yarısı
        m = Math.min(m, Math.abs(Math.hypot(dx, dz) - R));
      }
    }
    return m;
  };
}

// ---------------------------------------------------------------- KAFA
/**
 * Kutu kesitli ağız: x0 (uç) … x1 (kök) arasında yarı genişlik w0→w1, yükseklik
 * h0→h1; kesit süper elips, tabanı tabla. Uçlar yuvarlak.
 */
function kutuBurun(x0, x1, w0, w1, h0, h1, n, zTaban = () => 0, pah = 0) {
  return {
    kutu: [x0, -w1, 0, x1, w1, h1],
    f: (x, y, z) => {
      const t = clamp((x - x0) / (x1 - x0), 0, 1);
      // pah: tabanda 45° içe çekilme (çene altı yuvarlak görünür, desteksiz basılır)
      const w = w0 + (w1 - w0) * t - Math.max(0, pah - z), h = h0 + (h1 - h0) * t, zb = zTaban(x);
      // kesit tabandan (zb) tepeye süper elips: zb'de tam genişlik
      const k = ((Math.abs(y) / w) ** n + (Math.max(0, z - zb) / (h - zb)) ** n) ** (1 / n);
      const d = (k - 1) * Math.min(w, h - zb);
      return smax(zb > 0 ? Math.max(d, zb - z) : d, Math.max(x0 - x, x - x1), 2.5);
    },
  };
}

/**
 * Kafa alanı ve göz yerleri.
 * Döner: { liste (bilesim ilkeleri), kutu [x0,y0,x1,y1], zUst, gozler: [{ c, n, ra, rb, rd, egim }] }
 */
export function kafaAlani(P) {
  const { Lh, Wh, H } = P.kafa;
  const E = P.ek[1];
  const tur = P.A.tur, gozStil = P.A.goz;
  const L = [];
  const ek = (p, k = 1.2) => L.push({ p, k, tur: "ek" });
  const cik = (p, k = 0.6) => L.push({ p, k, tur: "cik" });
  const gozler = [];
  // Ense: eklem halkası (yuvayı ve pencere köprüsünü taşır), kafatasına boyunla bağlanır
  const halkaH = E.zt + 2.4;
  ek(silindir(0, 0, E.Ro + 0.2, -1, halkaH), 0);

  if (tur === "ejderha") {
    // Kafatası: yüksek, yanları basık; alın öne eğik
    ek(elipsoid([-0.3 * Lh, 0, 0.44 * H], [0.24 * Lh, 0.36 * Wh, 0.52 * H], [1, 0, 0.25]), 0);
    // Ense kası: kafatasından halkaya
    ek(koni([-0.2 * Lh, 0, 0.36 * H], [-0.02 * Lh, 0, 0.24 * H], 0.28 * Wh, E.Ro * 0.95, 0.85), 2.5);
    // Ağız: uzun, kutu kesitli, buruna doğru alçalıp daralır. Üst çene ağız
    // çizgisinden yukarı; alt çene daha dar ve alçak (dudak gölgesi), tabanı tablada
    const agizZ = (x) => (0.2 + 0.1 * clamp((x + Lh) / (0.62 * Lh), 0, 1) ** 2) * H;
    ek(kutuBurun(-0.99 * Lh, -0.36 * Lh, 0.19 * Wh, 0.33 * Wh, 0.42 * H, 0.66 * H, 2.4, (x) => agizZ(x) - 0.7), 0);
    ek(kutuBurun(-0.92 * Lh, -0.42 * Lh, 0.14 * Wh, 0.28 * Wh, 0.27 * H, 0.4 * H, 2.2, () => 0, 0.11 * Wh), 0.8);
    // Burun ucu: kabarık burun delikleri
    ek(ayna(kure([-0.91 * Lh, 0.1 * Wh, 0.4 * H], 0.075 * Wh)), 1.0);
    // Burun sırtı: alından buruna inen kemik
    ek(koni([-0.84 * Lh, 0, 0.42 * H], [-0.5 * Lh, 0, 0.66 * H], 0.06 * Wh, 0.09 * Wh, 1), 1.4);
    // Yanak (çene kası): ağız köşesinin arkasında
    ek(ayna(elipsoid([-0.3 * Lh, 0.24 * Wh, 0.26 * H], [0.14 * Lh, 0.12 * Wh, 0.2 * H])), 2.0);
    // Kaşlar: gözün üstünde, arkaya-yukarı kalkan kemer (öfkeli bakış)
    ek(ayna(elipsoid([-0.46 * Lh, 0.19 * Wh, 0.8 * H], [0.17 * Lh, 0.08 * Wh, 0.11 * H], [1, 0.34, 0.34])), 1.2);
    // Alın sırtı
    ek(koni([-0.56 * Lh, 0, 0.72 * H], [-0.2 * Lh, 0, 0.92 * H], 0.05 * Wh, 0.075 * Wh, 1), 1.0);
    // Boynuzlar: kafatasının arkasından dik (≥ 50°) yukarı-geriye, sivri
    const b = [
      [-0.33 * Lh, 0.17 * Wh, 0.7 * H, 0.11 * Wh],
      [-0.27 * Lh, 0.22 * Wh, 0.98 * H, 0.085 * Wh],
      [-0.21 * Lh, 0.27 * Wh, 1.18 * H, 0.06 * Wh],
      [-0.16 * Lh, 0.3 * Wh, 1.32 * H, 0.035 * Wh],
      [-0.13 * Lh, 0.31 * Wh, 1.4 * H, 0.3],
    ];
    ek(ayna(zincir(b, 1, 0.8)), 1.6);
    // Yanak dikenleri: çene köşesinden geriye-dışa
    ek(ayna(koni([-0.36 * Lh, 0.33 * Wh, 0.26 * H], [-0.1 * Lh, 0.55 * Wh, 0.2 * H], 0.075 * Wh, 0.3, 0.9)), 1.2);
    ek(ayna(koni([-0.28 * Lh, 0.33 * Wh, 0.42 * H], [-0.07 * Lh, 0.47 * Wh, 0.42 * H], 0.06 * Wh, 0.3, 0.9)), 1.0);
    // Ağız çizgisi: burun ucundan ağız köşesine, köşede kalkık
    const agiz = agizZ;
    L.push(oluk(1.0, 1.0, (x, y, z) => Math.abs(z - agiz(x)), (x) => x > -1.05 * Lh && x < -0.38 * Lh));
    // Dişler: alt çeneden yukarı, dudağın dışında
    for (const [fx, fr] of [[-0.86, 1], [-0.76, 0.85], [-0.66, 0.7]]) {
      const x = fx * Lh, t = clamp((x + 0.99 * Lh) / (0.63 * Lh), 0, 1);
      const y = (0.19 + 0.14 * t) * Wh + 0.15;
      ek(ayna(koni([x, y - 0.4, agiz(x) - 1.4], [x - 0.2, y, agiz(x) + 1.6 * fr], 0.85 * fr, 0.22, 1)), 0.3);
    }
    // Burun delikleri
    cik(ayna(elipsoid([-0.92 * Lh, 0.1 * Wh, 0.47 * H], [0.03 * Lh, 0.04 * Wh, 0.06 * H], [1, 0.6, 0])), 0.3);
    gozler.push({ c: [-0.5 * Lh, 0.25 * Wh, 0.66 * H], ra: 0.08 * Lh, egimZ: 18, egimY: 38 });
  } else if (tur === "yilan") {
    // Engerek: geniş üçgen kafa, yassı tepe, yuvarlak burun
    ek(superElipsoid([-0.5 * Lh, 0, 0], [0.38 * Lh, 0.47 * Wh, 0.92 * H], 2.4), 0);
    ek(elipsoid([-0.8 * Lh, 0, 0.1 * H], [0.2 * Lh, 0.33 * Wh, 0.66 * H]), 3.0);
    ek(koni([-0.25 * Lh, 0, 0.3 * H], [-0.02 * Lh, 0, 0.25 * H], 0.3 * Wh, E.Ro * 0.95, 0.8), 2.5);
    // Göz üstü pulları
    ek(ayna(elipsoid([-0.6 * Lh, 0.27 * Wh, 0.86 * H], [0.13 * Lh, 0.08 * Wh, 0.1 * H], [1, -0.15, 0])), 1.2);
    L.push(oluk(0.9, 1.1, (x, y, z) => Math.abs(z - 0.3 * H), (x) => x > -1.05 * Lh && x < -0.35 * Lh));
    cik(ayna(elipsoid([-0.95 * Lh, 0.1 * Wh, 0.55 * H], [0.03 * Lh, 0.035 * Wh, 0.07 * H])), 0.3);
    // Çatal dil: tablada, burnun önünde
    const x0 = -Lh + 1.0;
    ek(koni([x0, 0, 0.5], [x0 - 0.2 * Lh, 0, 0.5], 0.85, 0.75, 0.75), 0.3);
    ek(ayna(koni([x0 - 0.19 * Lh, 0, 0.5], [x0 - 0.32 * Lh, 0.07 * Lh, 0.5], 0.75, 0.55, 0.75)), 0.3);
    gozler.push({ c: [-0.6 * Lh, 0.34 * Wh, 0.6 * H], ra: 0.085 * Lh, egimZ: 5, egimY: 22 });
  } else {
    // Kertenkele: uzun, alçak, yuvarlak burun; göz tümsekleri tepede
    ek(elipsoid([-0.4 * Lh, 0, 0.2 * H], [0.32 * Lh, 0.46 * Wh, 0.8 * H]), 0);
    ek(koni([-0.5 * Lh, 0, 0.3 * H], [-0.9 * Lh, 0, 0.24 * H], 0.36 * Wh, 0.16 * Wh, 0.75), 3.0);
    ek(elipsoid([-0.9 * Lh, 0, 0.24 * H], [0.1 * Lh, 0.18 * Wh, 0.32 * H]), 1.5);
    ek(koni([-0.22 * Lh, 0, 0.3 * H], [-0.02 * Lh, 0, 0.25 * H], 0.36 * Wh, E.Ro * 0.95, 0.8), 2.5);
    ek(ayna(elipsoid([-0.5 * Lh, 0.25 * Wh, 0.82 * H], [0.12 * Lh, 0.12 * Wh, 0.2 * H])), 1.6);
    L.push(oluk(0.9, 1.1, (x, y, z) => Math.abs(z - 0.32 * H), (x) => x > -1.05 * Lh && x < -0.42 * Lh));
    cik(ayna(elipsoid([-0.2 * Lh, 0.44 * Wh, 0.5 * H], [0.06 * Lh, 0.05 * Wh, 0.12 * H])), 0.4); // kulak deliği
    cik(ayna(elipsoid([-0.95 * Lh, 0.08 * Wh, 0.46 * H], [0.025 * Lh, 0.035 * Wh, 0.06 * H])), 0.3);
    gozler.push({ c: [-0.5 * Lh, 0.27 * Wh, 0.92 * H], ra: 0.075 * Lh, egimZ: 10, egimY: 48 });
  }
  if (gozStil === "uykulu") {
    // yarı kapalı kapak: gözün üst yarısını örten kabarık kapak
    const g = gozler[0];
    ek(ayna(elipsoid([g.c[0], g.c[1] - 0.3, g.c[2] + 0.35 * g.ra], [1.12 * g.ra, 0.62 * g.ra, 0.55 * g.ra], [1, 0, 0.1])), 0.6);
  }
  const f = bilesim(L);
  const ust = { ejderha: 1.42, yilan: 1.0, kertenkele: 1.2 }[tur] * H + 1;
  const kutu = [-Lh - (tur === "yilan" ? 0.4 * Lh : 0.05 * Lh), -0.62 * Wh, E.Ro + 0.5, 0.62 * Wh];
  return { f, kutu, zUst: Math.max(ust, halkaH + 1), gozler: gozler.map((g) => gozYerlestir(f, g, gozStil)) };
}

/** Göz: yüzeydeki yeri (alanın sıfırı) bulunur; göz küresi 0,7 mm dışarı taşar */
function gozYerlestir(f, g, stil) {
  const ra = g.ra;
  const oran = stil === "yuvarlak" ? 0.92 : stil === "uykulu" ? 0.6 : 0.62;
  const rb = ra * oran, rd = 0.55 * ra;
  // dış normal: yana ve yukarı (egimY), öne (egimZ)
  const n = [-Math.sin(g.egimZ * RAD) * Math.cos(g.egimY * RAD), Math.cos(g.egimZ * RAD) * Math.cos(g.egimY * RAD), Math.sin(g.egimY * RAD)];
  // içerden dışa yürüyerek yüzeyi bul: önce içeri gir, sonra dışarı çık
  const p = (s) => [g.c[0] + n[0] * s, g.c[1] + n[1] * s, g.c[2] + n[2] * s];
  let t = -8;
  while (t < 8 && f(...p(t)) >= 0) t += 0.05;
  while (t < 10 && f(...p(t)) < 0) t += 0.05;
  const yuzey = p(t);
  const c = [yuzey[0] - n[0] * (rd - 0.7), yuzey[1] - n[1] * (rd - 0.7), yuzey[2] - n[2] * (rd - 0.7)];
  return { c, n, ra, rb, rd, stil };
}

/** Göz katıları (sağ ve sol) ve gövdeden oyulacak yuva */
export function gozKatilari(k, gozler) {
  const goz = [], yuva = [];
  for (const g of gozler) {
    for (const s of [1, -1]) {
      const n = [g.n[0], s * g.n[1], g.n[2]];
      const c = [g.c[0], s * g.c[1], g.c[2]];
      // yerel eksenler: e1 kafa boyunca (n'ye dik), e2 = n, e3 = e1 × e2
      let e1 = [1, 0, 0];
      const dot = e1[0] * n[0] + e1[1] * n[1] + e1[2] * n[2];
      e1 = [e1[0] - dot * n[0], e1[1] - dot * n[1], e1[2] - dot * n[2]];
      const l = Math.hypot(...e1); e1 = e1.map((v) => v / l);
      const e3 = [e1[1] * n[2] - e1[2] * n[1], e1[2] * n[0] - e1[0] * n[2], e1[0] * n[1] - e1[1] * n[0]];
      // 4 × 4, sütun sıralı: sütunlar ölçeklenmiş eksenler ve öteleme
      const mat = (sx, sy, sz, o = c) => [
        e1[0] * sx, e1[1] * sx, e1[2] * sx, 0,
        n[0] * sy, n[1] * sy, n[2] * sy, 0,
        e3[0] * sz, e3[1] * sz, e3[2] * sz, 0,
        o[0], o[1], o[2], 1,
      ];
      const kure1 = k(G.M.sphere(1, 40));
      const top = k(kure1.transform(mat(g.ra, g.rd, g.rb)));
      yuva.push(k(kure1.transform(mat(g.ra + 0.02, g.rd + 0.02, g.rb + 0.02))));
      // bebek: dışa bakan yüzde 0,45 mm oyuk
      const dis = [c[0] + n[0] * g.rd, c[1] + n[1] * g.rd, c[2] + n[2] * g.rd];
      let bebek;
      if (g.stil === "yarik" || g.stil === "badem") {
        const en = g.stil === "yarik" ? Math.max(0.45, 0.12 * g.ra) : Math.max(0.7, 0.32 * g.rb);
        bebek = k(kure1.transform(mat(en, 0.6, g.stil === "yarik" ? 0.85 * g.rb : 0.32 * g.rb * 1.6, dis)));
      } else {
        const r = Math.max(0.7, 0.36 * g.rb);
        bebek = k(kure1.transform(mat(r, 0.6, r, dis)));
      }
      let m = k(top.subtract(bebek));
      if (g.stil === "uykulu") {
        // üst yarı kapağın altında kalır
        const kes = k(G.M.cube([4 * g.ra, 4 * g.ra, 4 * g.ra], true).translate([c[0], c[1], c[2] + 2 * g.ra + 0.05 * g.rb]));
        m = k(m.subtract(kes));
      }
      goz.push(m);
    }
  }
  return { goz, yuva };
}

// ---------------------------------------------------------------- BOĞUM
/**
 * Boğum alanı.
 * @param iz  (x, y) → 2B işaretli uzaklık (kırpılmış iz)
 */
export function bogumAlani(P, i, iz) {
  const { seg, ek, J, N, A, T } = P;
  const s = seg[i], W = s.W, H = s.H, tur = A.tur;
  const Jf = J[i];
  const sonMu = i === N;
  const Jr = sonMu ? Jf + s.Lb : J[i + 1];
  const Ror = sonMu ? 0.5 * W : ek[i + 1].Ro;
  const L = [];
  const ek_ = (p, k = 1.2) => L.push({ p, k, tur: "ek" });
  // Gövde: önden arkaya yükselen sırt (bindirmeli zırh görünüşü); arka halka çevresi tam yükseklik
  const xa = Jf - 0.1 * W, xb = sonMu ? Jr + 0.2 * W : Jr + Ror + 0.6;
  const xc = (xa + xb) / 2, Lx = (xb - xa) / 2;
  // [ön yükseklik oranı, arkaya artış, tepe yarı genişlik oranı, omuz yuvarlaması / W]
  const kesit = { ejderha: [0.56, 0.44, 0.56, 0.22], yilan: [0.84, 0.16, 0.66, 0.18], kertenkele: [0.8, 0.2, 0.68, 0.17] }[tur];
  // görünen ön kenar (öndeki halkanın süpürmesi bitince) ve sırtın tepesi (arka halka)
  const xv = Jf + ek[i].Ro + 0.5, xp = sonMu ? Jf + 0.6 * (Jr - Jf) : Jr;
  const omuz = kesit[3] * W;
  ek_({
    kutu: [xa, -W / 2, 0, xb, W / 2, H],
    f: (x, y, z) => {
      // sırt önden arkaya yükselir: her boğum öndekinin altına giriyormuş gibi (bindirmeli zırh)
      const t = (x - xv) / (xp - xv);
      // tepeye boğumun ilk %65'inde ulaşır; arka yarı düz (sırt plakası ve isim orada)
      const hz = H * (kesit[0] + kesit[1] * Math.sin((Math.PI / 2) * clamp(t / 0.65, 0, 1)));
      // kesit: tabanda tam genişlik, yanlar tepeye doğru içe eğik, tepe geniş ve düz, omuz yuvarlak
      const g = clamp(z / hz, 0, 1);
      const wy = (W / 2) * (1 - (1 - kesit[2]) * g ** 1.3);
      const d = smax(0.92 * (Math.abs(y) - wy), z - hz, omuz);
      return smax(d, Math.abs(x - xc) - Lx, 2.0);
    },
  }, 0);
  if (!sonMu) {
    // halka yuvayı taşır: en az pim tepesi + 2,4 mm
    ek_(silindir(Jr, 0, Ror + 0.2, -1, ek[i + 1].zt + 2.4), 0.8);
  } else {
    // kuyruk ucu
    const xT = Jr;
    if (T.kuyruk === "maca") {
      ek_(koni([xT - 0.3 * W, 0, 0.22 * H], [xT + 0.5 * W, 0, 0.12 * H], 0.3 * W, 0.15 * W, 0.7), 2);
      // maça bıçağı: izin kendisi, ortası kabarık yassı levha
      const xb0 = xT + 0.3 * W;
      ek_({
        kutu: [xb0, -0.7 * W, 0, xT + 1.9 * W, 0.7 * W, 0.3 * H],
        f: (x, y, z) => {
          const d = iz(x, y);
          const tepe = 0.24 * H * Math.sqrt(clamp(-d / (0.18 * W), 0, 1)) + 1.0;
          return Math.max(d, z - tepe, xb0 - x);
        },
      }, 1.5);
    } else {
      const uz = T.kuyruk === "sivri" ? 1.6 : 2.6;
      ek_(koni([xT - 0.4 * W, 0, 0.3 * H], [xT + uz * W, 0, 0.12 * H], 0.42 * W, T.kuyruk === "sivri" ? 1.0 : 0.8, 0.7), 2.5);
    }
  }
  // Bacak ya da yan diken
  const bacakVar = P.bacak && (i === P.bacak.on || i === P.bacak.arka);
  const bacakKomsu = P.bacak && [P.bacak.on, P.bacak.arka].some((b) => Math.abs(b - i) === 1);
  if (!sonMu && bacakVar) {
    ek_(ayna(bacak(Jf + 0.52 * s.p, W / 2 - 0.26 * W, W, H, i === P.bacak.on)), 1.6);
  } else if (!sonMu && A.diken !== "yok" && W >= 11 && !bacakKomsu) {
    const d = yanDiken(A.diken, Jf, s.p, W, H);
    if (d) ek_(ayna(d), 1.4);
  }
  // Karın çizgisi: yan yüzeyde, tabandan zs + 1 mm yukarıda
  L.push(oluk(0.6, 1.0, (x, y, z) => Math.abs(z - (s.zs + 1.2))));
  // Doku
  const zMin = s.zs + 0.3 * (H - s.zs);
  if (A.doku === "pul") {
    // yan yüzeyde (yandan bakışta x–z düzleminde) kuyruğa bakan pul sıraları
    const R = clamp(0.15 * W, 2.4, 3.8);
    L.push(oluk(0.6, 0.75, pulMesafe(R, 1.5 * R, 0.95 * R), (x, y, z) => z > zMin && Math.abs(y) > 0.22 * W));
  } else if (A.doku === "zirh" && !sonMu) {
    // halka eksenine eş merkezli zırh bantları
    const r0 = ek[i + 1].Ro + 0.8;
    L.push(oluk(0.55, 0.8, (x, y) => {
      const r = Math.hypot(x - Jr, y) - r0;
      const q = ((r % 2.8) + 2.8) % 2.8;
      return Math.abs(q - 1.4) > 1.0 ? Math.abs(Math.abs(q - 1.4) - 1.4) : 9;
    }, (x, y, z) => z > zMin && x < Jr + 0.2));
  } else if (A.doku === "zirh") {
    L.push(oluk(0.55, 0.8, (x) => { const q = (((x - Jf) % 2.8) + 2.8) % 2.8; return Math.min(q, 2.8 - q); }, (x, y, z) => z > zMin));
  }
  // İzle sınırla: kesik kenarlar 2,4 mm yuvarlanır (boğum ucu dik duvar gibi durmaz), iz 0,2 mm içeride
  L.push({ tur: "duzelt", fn: (v, x, y) => smax(v, iz(x, y) + 0.2, 2.4) });
  return { f: bilesim(L), zUst: sonMu ? H : Math.max(H, ek[i + 1].zt + 2.4) + 0.6 };
}

/** Bacak (+Y yarısı): omuz, baldır, ön kol, pençe ve tırnaklı parmaklar; pençe tablada */
function bacak(x, yr, W, H, on) {
  const yon = on ? -1 : 1;
  const kok = [x, yr, 0.36 * H];
  const diz = [x + yon * 0.03 * W, W / 2 + 0.2 * W, 0.2 * H];
  const bilek = [diz[0] + yon * 0.09 * W, diz[1] + 0.14 * W, 0.055 * W];
  const p = [
    elipsoid([x, W / 2 - 0.04 * W, 0.4 * H], [0.19 * W, 0.17 * W, 0.3 * H]),
    zincir([[...kok, 0.13 * W], [...diz, 0.095 * W], [...bilek, 0.065 * W]], 1, 0.8),
    elipsoid([bilek[0], bilek[1], 0.035 * W], [0.09 * W, 0.085 * W, 0.06 * W]),
  ];
  const a0 = Math.atan2(0.18, yon * 0.1);
  for (const da of [-36, 0, 36]) {
    const a = a0 + da * RAD, Lp = (da ? 0.15 : 0.18) * W, r = Math.max(0.8, 0.045 * W);
    const q = (f, z) => [bilek[0] + f * Lp * Math.cos(a), bilek[1] + f * Lp * Math.sin(a), z];
    p.push(zincir([[...q(0.2, r), r], [...q(0.78, r * 0.85), r * 0.85], [...q(1, 0.35), 0.3]], 1, 0.3));
  }
  return birlik(p, 1.0);
}

/** Yan diken (+Y yarısı), tabanda yatık */
function yanDiken(stil, J, p, W, H) {
  const xa = J + 0.55 * p, ya = W / 2 - 0.2 * W;
  if (stil === "sivri") {
    return koni([xa - 0.02 * p, ya, 0.14 * H], [xa + 0.3 * p + 0.1 * W, W / 2 + 0.2 * W, 0.06 * H], 0.17 * p, 0.3, 0.75);
  }
  if (stil === "yaprak") {
    const a = 35 * RAD, cx = xa + 0.08 * p + 0.06 * W, cy = W / 2 + 0.07 * W;
    return birlik([
      elipsoid([cx, cy, 0.06 * H], [0.17 * W, 0.08 * W, 0.12 * H], [Math.cos(a), Math.sin(a), 0]),
      koni([xa, ya, 0.1 * H], [xa + 0.05 * p, W / 2, 0.08 * H], 0.07 * W, 0.06 * W, 0.8),
    ], 0.8);
  }
  if (stil === "yuzgec") {
    const kok = [xa, ya, 0.12 * H];
    const uclar = [[xa + 0.3 * p + 0.08 * W, W / 2 + 0.17 * W], [xa + 0.06 * p, W / 2 + 0.21 * W], [xa - 0.14 * p, W / 2 + 0.16 * W]];
    return birlik([
      ...uclar.map(([ux, uy]) => koni(kok, [ux, uy, 0.06 * H], 0.06 * W, 0.4, 0.8)),
      elipsoid([xa + 0.05 * p, W / 2 + 0.08 * W, 0.04 * H], [0.24 * p + 0.04 * W, 0.12 * W, 0.07 * H]),
    ], 0.8);
  }
  return null;
}

// ---------------------------------------------------------------- KATI
/** Alanı katıya çevirir: kutu 2B (x0, y0, x1, y1) */
export function yontuKur(alan, kutu, h) {
  return alandanKati(alan.f, kutu, alan.zUst, h);
}
