/* ==========================================================================
   İSİMLİ EKLEMLİ EJDERHA — GEOMETRİ (DOM'suz; Node'da ve Web Worker'da çalışır)

   Tek parçada, desteksiz basılan, tabladan oynar hâlde çıkan eklemli hayvan
   (ejderha, yılan, kertenkele). Bütün katılar manifold-3d işlemlerinden çıkar
   (bkz. ../../_adjy/geo.js); "three" kullanılmaz (Worker'da import map yok).

   ZİNCİR (düz duruşta; kafa −X'te, kuyruk +X'te, Z yukarı, Z = 0 tabla)
     eleman 0       kafa: çene çizgisi, burun delikleri, göz yuvası, boynuz/kulak
     eleman 1 … N   boğumlar; N. boğum kuyruk ucu (maça / sivri / ince)
     eklem j        eleman j−1'in arka halkası ile eleman j'nin önündeki pim

   EKLEM (yana sallanan dikey eksenli menteşe, tek parça basılır)
     pim   : eleman j'nin boynuna bağlı; altta tablaya oturan 45° koni, ortada
             silindir, üstte 45° daralan koni (iki ucu konik: kopmaz, yuvadan
             çıkmaz). Boyun pime z ∈ [zb, zt] bandında bağlanır; boynun altı
             gövde ile pim arasında ~2–3 mm'lik kısa köprü.
     yuva  : eleman j−1'in halkasında pimin her yönde 0,4 mm büyütülmüşü
             (koni yüzeylerinde yatay 0,57 / dikey 0,57, silindirde 0,4 mm).
             Alt bölüm (z < zb − 0,4) tam halka: pim ne aşağı düşer ne yana
             kayar; üst koni yuvanın 45° tavanı altında: yukarı çıkamaz.
     pencere: boynun ±31,5° süpürdüğü dilim (0,46 mm payla) halkadan yalnız
             boyun bandında açılır; üstü köprüyle kapalı (≤ 10 mm), sırt düz kalır.
     gövde : her eleman, öndekinin ±31,5° süpürdüğü alandan 0,46 mm uzak
             kalacak biçimde 2B'de kırpılır; hareket ±30° boyunca değmez.

   BİÇİM (./anatomi.js, ./yontu.js)
     Kafa ve boğumlar 3B yontu: işaretli uzaklık alanlarının yumuşak bileşimi,
     levelSet ile tek kabuk. Kafa: kafatası, yassı burun, alt çene, kaş
     kemerleri, boynuzlar, yanak dikenleri, dişler, ağız çizgisi, burun
     delikleri; göz ayrı renkli küre, bebeği oyuk. Boğum: önden arkaya
     yükselen sırt, karın çizgisi, pul / zırh oluğu; bacaklar omuz, baldır,
     pençe ve tırnaklı parmaklarla. Boğumun yontusu 2B izine (eklem boşluğu
     oradan gelir) yumuşak kesişimle sınırlanır; sonra ize tam kesilir.

   BASKI
     Yontu alanı desteksiz baskı süzgecinden geçer (her katman altındakinin
     ≤ 43° taşkını), tabanda 0,25 mm pah (fil ayağı). Sırt plakaları sırtın
     en yüksek yerine 0,8 mm gömülü 1,6 mm (8 katman), harfler plakanın
     üstünde 0,8 mm (4 katman), gözler yuvada. 236 mm'den uzun zincir eklem
     açılarıyla (≤ 26°) C / U / S biçiminde kıvrılarak dizilir.
   ========================================================================== */
import { G, geoHazir } from "../../_adjy/geo.js";
import { kafaAlani, bogumAlani, gozKatilari, izUzakligi, yontuKur } from "./anatomi.js";

const KAT = 0.2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const katUst = (v) => Math.ceil(v / KAT - 1e-6) * KAT;
const kat = (v) => Math.round(v / KAT) * KAT;
const RAD = Math.PI / 180;

export const BOSLUK = 0.4; // hareketli yüzeyler arası (yüzeye dik)
const PAY = 0.46; // süpürmede boşluk + ayrık açı adımının payı
export const ACI = 30; // her eklemde yana hareket (±°)
const ACI_S = 31.5; // süpürme açısı (ölçü payı dahil)
export const TABLA = 236;
const DIZ_ARA = 0.6; // basım diziliminde komşu olmayan elemanlar arası en az boşluk
const DIZ_ACI = 26; // dizilimde eklem açısı sınırı
const PLAKA_H = 1.6; // sırt plakası (8 katman): yarısı sırta gömülü
const PLAKA_GOM = 0.8; // plakanın sırta gömülen kısmı
const HARF_H = 0.8; // kabarık harf (4 katman)
const DOKU_D = 0.45; // pul / zırh oyma derinliği (yüzeye dik)
const GOZ_D = 1.0; // göz yuvası derinliği
const HARF_MIN = 5.2; // plakada okunur en küçük harf boyu (mm)

export const SINIR = { N: [8, 24], olcek: [0.8, 1.3], isim: 12 };

export const TURLER = {
  ejderha: {
    ad: "Ejderha", W: 26, adim: 0.58,
    profil: [[0, 0.62], [0.12, 0.84], [0.28, 1], [0.45, 0.97], [1, 0.36]],
    bacak: [0.18, 0.5], kafa: { L: 1.7, W: 1.0, H: 0.86 }, yuk: 0.74, kuyruk: "maca",
  },
  yilan: {
    ad: "Yılan", W: 21, adim: 0.6,
    profil: [[0, 0.8], [0.1, 0.94], [0.25, 1], [0.62, 0.94], [1, 0.36]],
    bacak: null, kafa: { L: 1.45, W: 1.15, H: 0.66 }, yuk: 0.68, kuyruk: "sivri",
  },
  kertenkele: {
    ad: "Kertenkele", W: 22, adim: 0.56,
    profil: [[0, 0.66], [0.12, 0.94], [0.24, 1], [0.42, 0.9], [0.58, 0.62], [1, 0.32]],
    bacak: [0.15, 0.44], kafa: { L: 1.6, W: 0.95, H: 0.6 }, yuk: 0.58, kuyruk: "ince",
  },
};
export const DIKEN = { yok: "Yok", sivri: "Sivri", yaprak: "Yaprak", yuzgec: "Yüzgeç" };
export const DOKU = { duz: "Düz", pul: "Pul", zirh: "Zırh" };
export const GOZ = { yarik: "Ejder", yuvarlak: "Yuvarlak", badem: "Badem", uykulu: "Uykulu" };
export const RENK_DUZENI = { tek: "Tek renk", iki: "İki renk", uc: "Üç renk" };
export const ROLLER = ["govde", "plaka", "yazi", "goz"];
export const ROL_AD = { govde: "Gövde", plaka: "Sırt plakaları", yazi: "İsim harfleri", goz: "Gözler" };

/** Rolün hangi renkle basıldığı (1 gövde, 2 sırt, 3 vurgu) */
export function rolRengi(duzen, rol) {
  if (duzen === "tek") return 1;
  if (duzen === "iki") return rol === "govde" || rol === "yazi" ? 1 : 2;
  return rol === "govde" ? 1 : rol === "plaka" ? 2 : 3;
}

export function ayarDuzelt(a = {}) {
  return {
    tur: TURLER[a.tur] ? a.tur : "ejderha",
    N: Math.round(clamp(+a.N || 16, ...SINIR.N)),
    olcek: clamp(+a.olcek || 1, ...SINIR.olcek),
    diken: DIKEN[a.diken] ? a.diken : "sivri",
    doku: DOKU[a.doku] ? a.doku : "pul",
    goz: GOZ[a.goz] ? a.goz : "yarik",
    renkDuzeni: RENK_DUZENI[a.renkDuzeni] ? a.renkDuzeni : "uc",
  };
}

// ---------------------------------------------------------------- YARDIMCILAR
function izci() {
  const liste = [];
  const k = (x) => (liste.push(x), x);
  k.birak = (sakla) => {
    for (const x of liste) if (!sakla || !sakla.has(x)) try { x.delete(); } catch { /* zaten silinmiş */ }
    liste.length = 0;
  };
  return k;
}

function profilOku(tablo, t) {
  if (t <= tablo[0][0]) return tablo[0][1];
  for (let i = 1; i < tablo.length; i++) {
    const [t1, v1] = tablo[i], [t0, v0] = tablo[i - 1];
    if (t <= t1) {
      const u = (t - t0) / (t1 - t0);
      return v0 + (v1 - v0) * u * u * (3 - 2 * u);
    }
  }
  return tablo[tablo.length - 1][1];
}

function superelips(cx, cy, a, b, n = 2.4, m = 80) {
  const p = [];
  for (let i = 0; i < m; i++) {
    const t = (i / m) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
    p.push([cx + a * Math.sign(c) * Math.abs(c) ** (2 / n), cy + b * Math.sign(s) * Math.abs(s) ** (2 / n)]);
  }
  return p;
}
const elips = (cx, cy, a, b, m = 80) => superelips(cx, cy, a, b, 2, m);
/** Badem: iki ucu sivri mercek (x boyunca a, y boyunca b) */
function badem(a, b, us = 0.75, m = 40) {
  const p = [];
  for (let i = 0; i <= m; i++) { const u = -1 + (2 * i) / m; p.push([(a / 2) * u, (b / 2) * (1 - u * u) ** us]); }
  for (let i = m - 1; i > 0; i--) { const u = -1 + (2 * i) / m; p.push([(a / 2) * u, -(b / 2) * (1 - u * u) ** us]); }
  return p;
}
function bezier(p0, p1, p2, n) {
  const o = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    o.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]);
  }
  return o;
}

const cok = (k, pts) => k(new G.CS([pts], "NonZero"));
function daire(k, r, x = 0, y = 0, n = 64) {
  const c = k(G.CS.circle(r, n));
  return x || y ? k(c.translate([x, y])) : c;
}
const ofs = (k, cs, d, n = 40) => k(k(cs.offset(d, "Round", 2, n)).simplify(0.012));
const ac = (k, cs, r) => (r > 0 ? ofs(k, ofs(k, cs, -r), r) : cs); // açma: sivri uç/ince şerit yuvarlanır, içinde kalır
const kapa = (k, cs, r) => (r > 0 ? ofs(k, ofs(k, cs, r), -r) : cs); // kapama: iç köşelere dolgu
function birlesim(k, liste) {
  const l = liste.filter((x) => x && !x.isEmpty());
  if (!l.length) return k(G.CS.square(0));
  return l.length === 1 ? l[0] : k(G.CS.union(l));
}
const zarf = (k, liste) => k(G.CS.hull(liste));
const ayna = (k, cs) => birlesim(k, [cs, k(cs.mirror([0, 1]))]);
const tasi = (k, cs, x, y) => k(cs.translate([x, y]));
/** Değişken kalınlıkta çizgi: [[x, y, r], …] daireleri arası zarflar */
function serit(k, noktalar, n = 28) {
  const d = noktalar.map(([x, y, r]) => daire(k, Math.max(0.3, r), x, y, n));
  if (d.length === 1) return d[0];
  const p = [];
  for (let i = 0; i + 1 < d.length; i++) p.push(zarf(k, [d[i], d[i + 1]]));
  return birlesim(k, p);
}
function enUzak(cs, x, y) {
  let r = 0;
  for (const pl of cs.toPolygons()) for (const [a, b] of pl) r = Math.max(r, Math.hypot(a - x, b - y));
  return r;
}
const kutuDikdortgen = (k, x0, y0, x1, y1) => cok(k, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);

// ---------------------------------------------------------------- TERAS (basamaklı katı, 3B boolean'sız)
/*
 * Gövdeler 3B birleşimle kurulunca (iç içe dilimler) her biri ~100 ms
 * sürüyordu. Burada katı doğrudan ağ olarak örülür: her z aralığında
 * kesit = bileşenlerin (gövde, bacak, diken) o yükseklikteki içe çekilmiş
 * dış hatlarının 2B birleşimi, eksi üstten oyulanlar (doku, göz yuvası).
 * Her kat bir alttakinin en az EPS içinde kalır; böylece iki kat arasındaki
 * yatay halka [alt kat, ters çevrilmiş üst kat] olarak üçgenlenir, köşeler
 * duvarlarla birebir ortaktır (kapalı, tek kabuk).
 */
let MOD = null;
geoHazir().then((w) => { MOD = w; });
const EPS = 0.002; // ardışık katlar arası en az içe çekilme (üçgenleme için kesin iç içelik)
const ADIM_D = 0.35; // eğri yüzeyde basamak: yatayda en çok (mm)
const ADIM_Z = 1.0; // dik yanda dikeyde en çok (mm); ekranda normaller yumuşatılır

/**
 * Bileşen profili: tabandan zs'ye dik yan, zs'den h'ye çeyrek elips
 * (yatayda D içe, dikeyde h − zs): kesitte yuvarlak-oval sırt.
 */
const zsOf = (b) => (b.zs !== undefined ? b.zs : b.h - (b.Hd || 0));
function icAt(b, z) {
  const zs = zsOf(b);
  if (z <= zs + 1e-9) return 0;
  const t = Math.min(1, (z - zs) / Math.max(1e-6, b.h - zs));
  return b.D * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
}
/** Y'de ölçeklenmiş kesit: yarım en (yarimEn − içe çekilme), dış hattın içinde kalır */
function yKesit(k, b, z) {
  const d = icAt(b, z);
  if (d <= 1e-6) return b.cs;
  const s = Math.max(0.05, 1 - d / b.yarimEn);
  return k(k(b.cs.scale([1, s])).intersect(b.cs));
}

function profilZ(b, zb) {
  // Örnekler içe çekilmeye göre: her basamakta yatayda ≤ ADIM_D; dik yerlerde dikeyde ≤ ADIM_Z
  const zs = Math.max(zb, zsOf(b)), Hd = b.h - zs;
  const l = [zs, b.h];
  if (Hd <= 0.05 || b.D <= 0.01) return l;
  const n = Math.max(2, Math.ceil(b.D / ADIM_D));
  let zp = zs;
  for (let j = 1; j < n; j++) {
    const u = 1 - j / n;
    const z = zs + Hd * Math.sqrt(1 - u * u);
    const ara = Math.ceil((z - zp) / ADIM_Z);
    for (let q = 1; q < ara; q++) l.push(zp + ((z - zp) * q) / ara);
    l.push(z);
    zp = z;
  }
  return l;
}
const zr = (z) => Math.round(z * 20) / 20; // 0,05 mm ızgara: yakın katlar birleşir
const ofsT = (k, cs, d, n = 20) => k(k(cs.offset(d, "Round", 2, n)).simplify(0.0006));

/**
 * @param bilesen [{ cs, h, zs, D }] — tabandan h'ye; zs'den yukarı yuvarlak sırt
 * @param kesler  [{ cs, z }]        — z'den yukarı oyulur (göz yuvası, plaka yatağı)
 *                [{ cs, deri }]     — yüzeyi izleyen oyma: deri kalınlığında kabuktan (doku)
 * @param taban   true: ilk 0,2 mm 0,25 mm içeride (fil ayağı pahı)
 */
function terasKur(k, bilesen, kesler = [], taban = true, z0 = 0) {
  bilesen = bilesen.filter((b) => b && b.cs && !b.cs.isEmpty() && b.h > 0.1)
    .map((b) => ({ ...b, cs: k(b.cs.simplify(0.03)) })); // her katta taşınan köşe sayısı az olsun
  if (!bilesen.length) return null;
  const zb = taban ? 0.2 : 0;
  const zs = new Set([zr(zb)]);
  for (const b of bilesen) for (const z of profilZ(b, zb)) if (z > zb && z >= (b.zmin || 0)) zs.add(zr(z));
  for (const b of bilesen) if (b.zmin > zb) zs.add(zr(b.zmin));
  const tepe = Math.max(...bilesen.map((b) => b.h));
  for (const c of kesler) if (c.z !== undefined && c.z > zb + 0.01 && c.z < tepe - 0.01) zs.add(zr(c.z));
  const Z0 = [...zs].filter((z) => z <= zr(tepe) + 1e-9).sort((a, b) => a - b);
  // çok yakın katları seyrelt (en az 0,12 mm): bileşen çoksa kat sayısı patlamasın
  const Z = [];
  for (const z of Z0) if (!Z.length || z - Z[Z.length - 1] >= 0.12 || z === Z0[Z0.length - 1]) Z.push(z);
  // 1) Taban kesitleri: bileşenlerin içe çekilmiş dış hatlarının birleşimi
  const onceki = new Map();
  const taban2 = [];
  for (let i = 0; i + 1 < Z.length; i++) {
    const zu = Z[i + 1];
    const parca = [];
    for (const b of bilesen) {
      if (zr(b.h) < zu - 1e-6) continue;
      if (b.zmin && Z[i] < b.zmin - 1e-6) continue; // altta ev sahibi bileşenin içinde: katkısı yok
      if (b.yarimEn) {
        // Gövde boğumu: omurgaya dik kesit oval (yanlar Y'de daralır), boyunca düz; uçlar dik.
        // Bir önceki katın içinde kurulur: kesin iç içelik yapı gereği (sivri uçlarda kıymık olmaz)
        const d = icAt(b, zu), sY = Math.max(0.05, 1 - d / b.yarimEn);
        const onc = onceki.get(b) || b.cs;
        const c = ofsT(k, k(k(b.cs.scale([1, sY])).intersect(onc)), -EPS);
        onceki.set(b, c);
        parca.push(c);
        continue;
      }
      let d = icAt(b, zu);
      if (onceki.has(b)) d = Math.max(d, onceki.get(b) + EPS);
      onceki.set(b, d);
      parca.push(d > 0 ? ofsT(k, b.cs, -d) : b.cs);
    }
    const cs = birlesim(k, parca);
    if (cs.isEmpty() || cs.area() < 0.05) break;
    taban2.push({ cs, z0: Z[i], z1: zu });
  }
  if (!taban2.length) return null;
  // 2) Oymalar: üstten aşağı (z'den yukarı) kesilenler tek birleşimde; her katta EPS büyür
  //    (göz yuvası, burun deliği, plaka yatağı, doku). Doku, yüzey yüksekliği yalnız |y|'ye
  //    bağlı gövdede (Y'de ölçekli kesit) şeritlere bölünür: her şerit kendi yüzeyinin
  //    "deri" kadar altından kesilir, böylece oluk sırt eğrisini izler.
  const gruplar = taban2.map(() => []);
  for (const c of kesler) {
    if (c.yuzey) {
      const { b, deri, zmin } = c.yuzey;
      const w = (z) => (z > b.h + 1e-9 ? 0 : b.yarimEn - icAt(b, z));
      for (let i = 0; i < taban2.length; i++) {
        if (taban2[i].z0 < zmin) continue;
        const yA = w(taban2[i].z1 + deri), yB = w(taban2[i].z0 + deri);
        if (yB - yA < 0.05) continue;
        const serit2 = birlesim(k, [kutuDikdortgen(k, -1e4, yA, 1e4, yB), kutuDikdortgen(k, -1e4, -yB, 1e4, -yA)]);
        const g = k(c.cs.intersect(serit2));
        if (!g.isEmpty()) gruplar[i].push(g);
      }
    } else {
      const i = taban2.findIndex((kt) => kt.z0 >= c.z - 1e-6);
      if (i >= 0) gruplar[i].push(c.cs);
    }
  }
  let etkin = null;
  const katlar = [];
  for (let i = 0; i < taban2.length; i++) {
    const kt = taban2[i];
    if (gruplar[i].length) etkin = birlesim(k, etkin ? [etkin, ...gruplar[i]] : gruplar[i]);
    let cs = kt.cs;
    if (etkin) cs = k(cs.subtract(ofsT(k, etkin, EPS * (i + 1), 12)));
    if (cs.isEmpty() || cs.area() < 0.02) break;
    katlar.push({ cs, z0: kt.z0, z1: kt.z1, buyur: false });
  }
  if (!katlar.length) return null;
  if (globalThis.__EJ_DENETLE) {
    for (let j = 0; j + 1 < katlar.length; j++) {
      const fark = k(katlar[j + 1].cs.subtract(ofsT(k, katlar[j].cs, -0.0005, 8)));
      if (fark.area() > 1e-6) globalThis.__EJ_DENETLE.push({ z: katlar[j].z1, alan: fark.area(), kutu: fark.bounds() });
    }
  }
  if (taban) {
    const alt = ofsT(k, katlar[0].cs, -0.25);
    if (!alt.isEmpty()) {
      katlar.unshift({ cs: alt, z0: 0, z1: zb });
      katlar[1].buyur = true;
    } else katlar[0].z0 = 0;
  }
  return terasAg(k, katlar, z0);
}

/** Halkaların kesitlerine en yakın uzaklık için ızgara (1 mm hücre) */
function halkaIzgara(halkalar) {
  const H = 1.0, harita = new Map();
  for (const r of halkalar) {
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length];
      const x0 = Math.floor(Math.min(a[0], b[0]) / H), x1 = Math.floor(Math.max(a[0], b[0]) / H);
      const y0 = Math.floor(Math.min(a[1], b[1]) / H), y1 = Math.floor(Math.max(a[1], b[1]) / H);
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
        const key = gx * 100003 + gy;
        let l = harita.get(key);
        if (!l) harita.set(key, (l = []));
        l.push(a, b);
      }
    }
  }
  return (x, y, enCok = 2) => {
    const gx = Math.floor(x / H), gy = Math.floor(y / H);
    let en = Infinity;
    for (let dx = -enCok; dx <= enCok; dx++) for (let dy = -enCok; dy <= enCok; dy++) {
      const l = harita.get((gx + dx) * 100003 + gy + dy);
      if (!l) continue;
      for (let i = 0; i < l.length; i += 2) {
        const a = l[i], b = l[i + 1];
        const ex = b[0] - a[0], ey = b[1] - a[1];
        const L2 = ex * ex + ey * ey;
        let t = L2 > 0 ? ((x - a[0]) * ex + (y - a[1]) * ey) / L2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const d = Math.hypot(x - a[0] - t * ex, y - a[1] - t * ey);
        if (d < en) en = d;
      }
    }
    return en;
  };
}

function terasAg(k, katlar, z0) {
  // Köşeler doğrudan dizinlenir: her katın halkası altta (z0) ve üstte (z1) bir kez.
  // Her köşeye ekran normali (özellik 3–5): komşu katın kesitine yatay uzaklık h ve
  // katlar arası yükseklik farkı dz ile n ∝ (yatay dış normal · dz, h). Basamaklar böylece
  // eğri yüzey gibi gölgelenir; oluk ve yuva duvarları (h ≈ 0) dik kalır.
  let n = 0;
  const halka = katlar.map((kt) => kt.cs.toPolygons());
  for (const h of halka) for (const r of h) n += r.length;
  const vp = new Float32Array(n * 12);
  const izgara = halka.map((h) => halkaIzgara(h));
  const orta = katlar.map((kt) => (kt.z0 + kt.z1) / 2);
  const alt = [], ust = [];
  let v = 0;
  const yaz = (x, y, z, nx, ny, nz) => {
    const o = v * 6;
    vp[o] = x; vp[o + 1] = y; vp[o + 2] = z + z0;
    const l = Math.hypot(nx, ny, nz) || 1;
    vp[o + 3] = nx / l; vp[o + 4] = ny / l; vp[o + 5] = nz / l;
    return v++;
  };
  const L = katlar.length;
  katlar.forEach((kt, j) => {
    const a = [], u = [];
    for (const r of halka[j]) {
      const ia = [], iu = [];
      const m = r.length;
      for (let i = 0; i < m; i++) {
        const [x, y] = r[i];
        const p = r[(i + m - 1) % m], q = r[(i + 1) % m];
        let tx = q[0] - p[0], ty = q[1] - p[1];
        const tl = Math.hypot(tx, ty) || 1;
        const hx = ty / tl, hy = -tx / tl; // yatay dış normal
        // alt köşe: bir alttaki katla eğim; üst köşe: bir üstteki katla
        let na = [hx, hy, 0], nu = [hx, hy, 0];
        if (j > 0 && !kt.buyur) {
          const h = Math.min(3, izgara[j - 1](x, y));
          const dz = orta[j] - orta[j - 1];
          na = [hx * dz, hy * dz, h === Infinity ? 3 : h];
        }
        if (j + 1 < L && !katlar[j + 1].buyur) {
          const h = izgara[j + 1](x, y);
          const dz = orta[j + 1] - orta[j];
          nu = [hx * dz, hy * dz, h === Infinity ? 3 : Math.min(3, h)];
        } else if (j + 1 === L) nu = [hx * 0.15, hy * 0.15, 1];
        ia.push(yaz(x, y, kt.z0, ...na));
        iu.push(yaz(x, y, kt.z1, ...nu));
      }
      a.push(ia); u.push(iu);
    }
    alt.push(a); ust.push(u);
  });
  const tv = [];
  katlar.forEach((kt, j) => {
    halka[j].forEach((r, ri) => {
      const ia = alt[j][ri], iu = ust[j][ri], m = r.length;
      for (let i = 0; i < m; i++) {
        const i1 = (i + 1) % m;
        tv.push(ia[i], ia[i1], iu[i1], ia[i], iu[i1], iu[i]);
      }
    });
  });
  const kapak = (posR, posI, negR, negI, yukari) => {
    const pl = [...posR, ...negR.map((r) => r.slice().reverse())];
    const ix = [...posI.flat(), ...negI.map((r) => r.slice().reverse()).flat()];
    for (const [a, b, c] of MOD.triangulate(pl, 1e-6)) {
      if (yukari) tv.push(ix[a], ix[b], ix[c]); else tv.push(ix[a], ix[c], ix[b]);
    }
  };
  kapak(halka[0], alt[0], [], [], false);
  for (let j = 0; j + 1 < L; j++) {
    if (katlar[j + 1].buyur) kapak(halka[j + 1], alt[j + 1], halka[j], ust[j], false);
    else kapak(halka[j], ust[j], halka[j + 1], alt[j + 1], true);
  }
  kapak(halka[L - 1], ust[L - 1], [], [], true);
  const mesh = new MOD.Mesh({ numProp: 6, vertProperties: vp.subarray(0, v * 6), triVerts: new Uint32Array(tv) });
  mesh.merge();
  const m = k(new MOD.Manifold(mesh));
  if (m.status() !== "NoError" && m.status() !== 0) throw new Error("teras ağı kapalı değil: " + m.status());
  return m;
}

/** Tek bileşenli basamaklı katı (z0'a taşınmış) */
function kubbe(k, cs, H, D, Hd, taban = true, z0 = 0, kesler = []) {
  if (!cs || cs.isEmpty()) return null;
  return terasKur(k, [{ cs, h: H, zs: H - Hd, D }], kesler, taban, z0);
}

// ---------------------------------------------------------------- PLAN
function eklemPlan(Hon, Harka) {
  for (let rmax = clamp(0.34 * Harka, 2.4, 4.0); ; rmax = Math.max(2.4, rmax - 0.1)) {
    const r0 = clamp(0.45 * rmax, 1.1, 1.8), rtop = 0.8;
    const zm = rmax - r0;
    const ztMin = zm + 0.4 + (rmax - rtop);
    const ztMax = Math.min(Hon - 2.0, Harka - 0.4);
    if (ztMin <= ztMax + 1e-9 || rmax <= 2.4 + 1e-9) {
      const zt = katUst(clamp(0.62 * Harka, ztMin, Math.max(ztMin, ztMax)));
      const zb = kat(Math.max(1.6, Math.min(0.34 * Harka, zt - 2.0)));
      return { rmax, r0, rtop, zm, zt, zc: zt - (rmax - rtop), zb, wn: clamp(0.75 * rmax, 2.0, 3.0), Ro: rmax + 2.0 };
    }
  }
}

/** Gövde kesit profili: dik yan zs'ye dek, üstte D × (H − zs) çeyrek elips sırt */
const profil = (W, H) => ({ zs: Math.max(1.6, 0.14 * H), D: 0.4 * W });
/** Eklem için "dik" sayılabilecek yükseklik: içe çekilme ≈ 0,05·D */
const eklemH = (pr, H) => pr.zs + 0.3 * (H - pr.zs);

export function planKur(A, N) {
  const T = TURLER[A.tur], s = A.olcek;
  const Wmax = T.W * s;
  const seg = [null];
  for (let i = 1; i <= N; i++) {
    const t = (i - 0.5) / N;
    const W = Wmax * profilOku(T.profil, t);
    seg.push({ i, t, W });
  }
  const kafa = { Lh: T.kafa.L * Wmax, Wh: T.kafa.W * Wmax };
  // genişlik halkayı taşıyacak kadar olmalı; halka da sırt eğrisine göre büyür: iki tur
  let ek = null;
  for (let tur = 0; tur < 2; tur++) {
    for (let i = 1; i <= N; i++) {
      const g = seg[i];
      if (ek) g.W = Math.max(g.W, 2 * (i < N ? ek[i + 1].Ro : 0) + 1.6, 2 * ek[i].Ro);
      g.H = clamp(T.yuk * g.W, 8, 26);
      Object.assign(g, profil(g.W, g.H));
    }
    kafa.H = clamp(T.kafa.H * Wmax, 10, 26);
    Object.assign(kafa, { zs: 0.34 * kafa.H, D: 0.36 * kafa.Wh });
    ek = [null];
    for (let j = 1; j <= N; j++) {
      const on = j === 1 ? kafa : seg[j - 1];
      const E = eklemPlan(eklemH(on, on.H) + 1.6, eklemH(seg[j], seg[j].H));
      // yuva duvarı sırt eğrisinde incelmesin: halka, pimin en geniş yerindeki içe çekilme kadar büyür
      E.Ro = E.rmax + 2.0 + icAt({ h: on.H, zs: on.zs, D: on.D }, E.zc + 0.4);
      ek.push(E);
    }
  }
  kafa.Hd = kafa.H - kafa.zs;
  for (let i = 1; i <= N; i++) seg[i].Hd = seg[i].H - seg[i].zs;
  const J = [null, 0];
  for (let i = 1; i < N; i++) {
    seg[i].p = Math.max(T.adim * seg[i].W, ek[i].Ro + ek[i + 1].rmax + 2.6);
    J.push(J[i] + seg[i].p);
  }
  const sN = seg[N];
  sN.Lb = Math.max(0.9 * sN.W, ek[N].Ro + PAY + 3);
  const kuyrukUz = { maca: 1.75, sivri: 1.6, ince: 2.6 }[T.kuyruk] * sN.W;
  const boy = kafa.Lh + J[N] + sN.Lb + kuyrukUz;
  let bacak = null;
  if (T.bacak) {
    const on = clamp(Math.round(T.bacak[0] * N) + 1, 2, N - 4);
    const arka = clamp(Math.round(T.bacak[1] * N) + 1, on + 2, N - 2);
    bacak = { on, arka };
  }
  return { A, T, N, seg, kafa, ek, J, boy, bacak };
}

// ---------------------------------------------------------------- 2B İZLER
// ---------------------------------------------------------------- YONTU ÖNBELLEĞİ
// Kafa ve boğum yontuları yüzlerce ms sürer: biçimi belirleyen ayar değişmedikçe
// yeniden kurulmaz (isim, renk, göz bebeği değişince hızlı). Manifold'lar izciye
// bağlı değildir; önbellek kendisi bırakır.
const YONTU = new Map();
// ızgara aralığı (mm), boyla büyür: büyük modelde hücre sayısı (süre) artmaz, ayrıntı oranı aynı kalır
const YONTU_H = { kafa: 0.4, bogum: 0.5 };
const izgara = (P, tur) => YONTU_H[tur] * Math.max(1, P.A.olcek);
function yontuAl(anahtar, kur) {
  let v = YONTU.get(anahtar);
  if (!v) {
    if (YONTU.size > 90) {
      for (const [a, x] of YONTU) {
        try { x.man.delete(); } catch { /* */ }
        YONTU.delete(a);
        if (YONTU.size <= 45) break;
      }
    }
    v = kur();
    YONTU.set(anahtar, v);
  } else {
    // Kullanılan kayıt sona geçer: temizlik en eskiden başlar, o an kurulan
    // modelin yontusunu silmesin (en çok 24 boğum + kafa, 45 kayıt kalır)
    YONTU.delete(anahtar);
    YONTU.set(anahtar, v);
  }
  return v;
}
const yuvarla = (v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v);

/** Kafa yontusu ve göz yerleri */
function kafaYontu(P) {
  const E = P.ek[1];
  const anahtar = JSON.stringify(["kafa", P.A.tur, P.A.goz, P.kafa.Lh, P.kafa.Wh, P.kafa.H, E.Ro, E.zt].map(yuvarla));
  return yontuAl(anahtar, () => {
    const alan = kafaAlani(P);
    return { man: yontuKur(alan, alan.kutu, izgara(P, "kafa")), gozler: alan.gozler };
  });
}

/** Boğum yontusu: kırpılmış 2B izin içinde */
function bogumYontu(P, x, izAnahtar) {
  const anahtar = JSON.stringify([izAnahtar, "bogum", x.e, P.A.doku]);
  return yontuAl(anahtar, () => {
    const b = x.iz.bounds();
    const kutu = [b.min[0], b.min[1], b.max[0], b.max[1]];
    const iz = izUzakligi(x.iz.toPolygons(), kutu, 0.25);
    return { man: yontuKur(bogumAlani(P, x.e, iz), kutu, izgara(P, "bogum")) };
  });
}

/** Kafa izi: yontunun tabladaki izdüşümü (boynuz, yanak dikeni, dil dâhil) */
export function kafaIzi(k, P) {
  const y = kafaYontu(P);
  return { ana: k(k(y.man.project()).simplify(0.02)), alcak: [] };
}

/** Boğumun yanındaki diken biçimi (yalnız +Y tarafı; ayna ile iki yana) */
function yanDiken(k, stil, J, p, W) {
  const xa = J + 0.55 * p, ya = W / 2 - 0.2 * W;
  if (stil === "sivri") {
    return ac(k, cok(k, [[xa - 0.2 * p, ya], [xa + 0.16 * p, ya], [xa + 0.3 * p + 0.1 * W, W / 2 + 0.2 * W]]), 0.5);
  }
  if (stil === "yaprak") {
    const e = elips(0, 0, 0.17 * W, 0.08 * W, 40).map(([x, y]) => {
      const a = 35 * RAD;
      return [xa + 0.08 * p + 0.06 * W + x * Math.cos(a) - y * Math.sin(a), W / 2 + 0.07 * W + x * Math.sin(a) + y * Math.cos(a)];
    });
    return birlesim(k, [cok(k, e), serit(k, [[xa, ya, 0.07 * W], [xa + 0.05 * p, W / 2, 0.06 * W]])]);
  }
  if (stil === "yuzgec") {
    const yel = cok(k, [[xa - 0.24 * p, ya], [xa + 0.22 * p, ya], [xa + 0.3 * p + 0.08 * W, W / 2 + 0.17 * W], [xa + 0.06 * p, W / 2 + 0.21 * W], [xa - 0.14 * p, W / 2 + 0.16 * W]]);
    const oyuk = birlesim(k, [daire(k, 0.055 * W, xa + 0.19 * p + 0.04 * W, W / 2 + 0.215 * W, 32), daire(k, 0.055 * W, xa - 0.04 * p, W / 2 + 0.21 * W, 32)]);
    return ac(k, k(yel.subtract(oyuk)), 0.45);
  }
  return null;
}

/** Bacak (+Y tarafı): omuz/kalça şişkin, bacak incelir, pençe ayrık parmaklı ve tırnaklı.
 *  Komşu boğumların dönme yarıçapının dışında kalsın diye çoğu yana açılır.
 *  Dönüş: iz (ayak izi) ve yükseklik bölgeleri (omuz yüksek, bacak orta, pençe alçak). */
function bacakIzi(k, x, yr, W, H, on) {
  const yon = on ? -1 : 1;
  const kok = [x, yr, 0.15 * W];
  const diz = [x + yon * 0.03 * W, W / 2 + 0.2 * W, 0.1 * W];
  const bilek = [diz[0] + yon * 0.09 * W, diz[1] + 0.14 * W, 0.07 * W];
  const omuz = cok(k, elips(x, W / 2 - 0.02 * W, 0.2 * W, 0.2 * W, 48));
  const bacak = serit(k, [kok, diz, bilek]);
  const a0 = Math.atan2(0.18, yon * 0.1) / RAD; // baldır doğrultusu
  const avuc = daire(k, 0.085 * W, bilek[0], bilek[1], 40);
  const parmak = [];
  for (const da of [-36, 0, 36]) {
    const a = (a0 + da) * RAD;
    const L = (da ? 0.15 : 0.18) * W;
    const r = Math.max(0.8, 0.045 * W);
    // parmak + sivri tırnak; parmak araları açık kalır
    parmak.push(serit(k, [[bilek[0] + 0.3 * L * Math.cos(a), bilek[1] + 0.3 * L * Math.sin(a), r], [bilek[0] + 0.8 * L * Math.cos(a), bilek[1] + 0.8 * L * Math.sin(a), r * 0.85], [bilek[0] + L * Math.cos(a), bilek[1] + L * Math.sin(a), 0.35]]));
  }
  const pence = birlesim(k, [avuc, ...parmak]);
  const iz = kapa(k, birlesim(k, [omuz, bacak, pence]), 0.5);
  return {
    iz,
    parcalar: [
      { cs: omuz, h: 0.66 * H, zs: 0.22 * H, D: 0.15 * W },
      { cs: bacak, h: 0.44 * H, zs: 0.16 * H, D: 0.07 * W },
      { cs: pence, h: 0.3 * H, zs: 0.12 * H, D: Math.min(1.2, 0.035 * W) },
    ],
  };
}

/** Boğum ham izi: gövde (süper elips + arka halka) ve alçak ekler (bacak, yan diken) */
export function bogumIzi(k, P, i) {
  const { seg, ek, J, N, A, T } = P;
  const s = seg[i], W = s.W;
  const x0 = J[i] - 0.12 * W;
  if (i < N) {
    const Ror = ek[i + 1].Ro, Jr = J[i + 1];
    const x1 = Jr + 0.25 * Ror;
    const ana = zarf(k, [cok(k, superelips((x0 + x1) / 2, 0, (x1 - x0) / 2, W / 2, 2.4)), daire(k, Ror, Jr, 0, 72)]);
    const alcak = [];
    const bacakVar = P.bacak && (i === P.bacak.on || i === P.bacak.arka);
    const bacakKomsu = P.bacak && [P.bacak.on, P.bacak.arka].some((b) => Math.abs(b - i) === 1);
    if (bacakVar) {
      const b = bacakIzi(k, J[i] + 0.52 * s.p, W / 2 - 0.26 * W, W, s.H, i === P.bacak.on);
      alcak.push({ cs: ayna(k, b.iz), parcalar: b.parcalar.map((q) => ({ ...q, cs: ayna(k, q.cs) })), bacak: true });
    } else if (A.diken !== "yok" && W >= 11 && !bacakKomsu) {
      const d = yanDiken(k, A.diken, J[i], s.p, W);
      if (d) alcak.push({ cs: ayna(k, d), h: Math.max(3, 0.26 * s.H), zs: 0.04 * s.H, D: 0.22 * W });
    }
    return { ana, alcak };
  }
  // Kuyruk ucu
  const xT = J[i] + s.Lb;
  const govde = cok(k, superelips((x0 + xT) / 2, 0, (xT - x0) / 2, W / 2, 2.4));
  let ana;
  if (T.kuyruk === "maca") {
    const sap = serit(k, [[xT - 0.3 * W, 0, 0.3 * W], [xT + 0.5 * W, 0, 0.17 * W]]);
    const xb = xT + 0.42 * W;
    const bicak = ac(k, cok(k, [[xb + 0.12 * W, 0], [xb - 0.05 * W, -0.42 * W], [xb + 0.32 * W, -0.62 * W], [xb + 1.32 * W, 0], [xb + 0.32 * W, 0.62 * W], [xb - 0.05 * W, 0.42 * W]]), 0.6);
    ana = kapa(k, birlesim(k, [govde, sap, bicak]), 0.8);
  } else {
    const uz = T.kuyruk === "sivri" ? 1.6 : 2.6;
    ana = zarf(k, [govde, daire(k, T.kuyruk === "sivri" ? 1.1 : 0.9, xT + uz * W, 0, 32)]);
  }
  return { ana, alcak: [] };
}

/** Öndeki elemanın ±31,5° süpürdüğü alan (PAY kadar büyütülmüş), eklem J etrafında */
function supurme(k, cs, J, rho, aci = ACI_S, rmin = 0) {
  // rmin içi (halka diski) dönmeye göre değişmez: süpürülmez, olduğu gibi eklenir.
  // Ayrık açı adımı: kiriş ≤ 0,48 mm → PAY 0,46 içinde en derin çukur ≈ 0,07 mm (boşluk ≥ 0,39).
  let kes = k(k(ofs(k, cs, PAY, 20).intersect(daire(k, rho + 1, J, 0, 96))).simplify(0.02));
  if (rmin > 0) kes = k(kes.subtract(daire(k, rmin, J, 0, 72)));
  const disk = rmin > 0 ? daire(k, rmin + PAY, J, 0, 72) : null;
  if (kes.isEmpty()) return disk || kes;
  const adim = Math.min(2, ((0.48 / (rho + 1)) * 180) / Math.PI);
  const n = Math.ceil((2 * aci) / adim);
  const merkez = tasi(k, kes, -J, 0);
  const kopya = [];
  for (let i = 0; i <= n; i++) kopya.push(k(merkez.rotate(-aci + (2 * aci * i) / n)));
  const s = tasi(k, k(G.CS.union(kopya)), J, 0);
  return disk ? k(s.add(disk)) : s;
}

/** Boyun izi (eleman i'nin ön eklemi): eksenden gövdeye uzanan şerit */
function boyunIzi(k, P, i) {
  const E = P.ek[i], J = P.J[i];
  return kutuDikdortgen(k, J - 0.2, -E.wn / 2, J + E.Ro + PAY + 1.4, E.wn / 2);
}

/** Bütün elemanların izleri; her eleman öndekinin süpürmesiyle kırpılır */
export function izler(k, P) {
  const el = [];
  const kf = kafaIzi(k, P);
  el.push({ e: 0, ad: "kafa", W: P.kafa.Wh, H: P.kafa.H, zs: P.kafa.zs, D: P.kafa.D, Hd: P.kafa.Hd, J: null, Jr: P.J[1], ...kf });
  for (let i = 1; i <= P.N; i++) {
    const s = P.seg[i];
    el.push({ e: i, ad: i === P.N ? "kuyruk" : "bogum", W: s.W, H: s.H, zs: s.zs, D: s.D, Hd: s.Hd, J: P.J[i], Jr: i < P.N ? P.J[i + 1] : null, ...bogumIzi(k, P, i) });
  }
  el[0].iz = birlesim(k, [el[0].ana, ...el[0].alcak.map((f) => f.cs)]);
  for (let i = 1; i <= P.N; i++) {
    const a = el[i], J = P.J[i];
    const rho = Math.max(enUzak(a.ana, J, 0), ...a.alcak.map((f) => enUzak(f.cs, J, 0)));
    const yasak = supurme(k, el[i - 1].iz, J, rho, ACI_S, P.ek[i].Ro);
    const kirp = (cs, r) => ac(k, k(cs.subtract(yasak)), r);
    a.ana = kirp(a.ana, 0.45);
    if (a.ana.numContour() > 1) {
      // kırpılınca kopan küçük parça kalmasın: en büyüğü
      const p = a.ana.decompose().map(k);
      a.ana = p.reduce((x, y) => (y.area() > x.area() ? y : x));
    }
    const govdeBuyuk = ofs(k, a.ana, 0.05, 16);
    for (const f of a.alcak) {
      f.cs = kirp(f.cs, 0.4);
      // gövdeye değmeyen (kırpmayla kopmuş) parçalar atılır
      const p = f.cs.decompose().map(k).filter((q) => k(q.intersect(govdeBuyuk)).area() > 1.5);
      f.cs = birlesim(k, p);
    }
    a.alcak = a.alcak.filter((f) => f.cs.area() > 2);
    a.iz = birlesim(k, [a.ana, ...a.alcak.map((f) => f.cs)]);
  }
  return el;
}

// ---------------------------------------------------------------- DİZİLİM (tablaya sığdırma)
function dExbuk(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const alt = [], ust = [];
  for (const q of p) { while (alt.length >= 2 && cr(alt[alt.length - 2], alt[alt.length - 1], q) <= 0) alt.pop(); alt.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (ust.length >= 2 && cr(ust[ust.length - 2], ust[ust.length - 1], q) <= 0) ust.pop(); ust.push(q); }
  return alt.slice(0, -1).concat(ust.slice(0, -1));
}

function donusumler(J, phi) {
  const T = [{ a: 0, tx: 0, ty: 0 }];
  for (let e = 1; e < phi.length; e++) {
    const p = T[e - 1], f = phi[e] * RAD, j = J[e];
    const jx = j - Math.cos(f) * j, jy = -Math.sin(f) * j;
    const ca = Math.cos(p.a), sa = Math.sin(p.a);
    T.push({ a: p.a + f, tx: ca * jx - sa * jy + p.tx, ty: sa * jx + ca * jy + p.ty });
  }
  return T;
}

function enIyiKutu(zarflar, T, serbest) {
  const pts = [];
  zarflar.forEach((z, e) => {
    const t = T[e], c = Math.cos(t.a), s = Math.sin(t.a);
    for (const [x, y] of z) pts.push([c * x - s * y + t.tx, s * x + c * y + t.ty]);
  });
  const h = dExbuk(pts);
  const acilar = serbest ? [0] : [0];
  if (serbest) for (let d = 3; d < 90; d += 3) acilar.push(d, -d);
  if (serbest) acilar.push(90);
  let iyi = null;
  for (const d of acilar) {
    const c = Math.cos(d * RAD), s = Math.sin(d * RAD);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of h) {
      const u = c * x - s * y, v = s * x + c * y;
      if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v;
    }
    const w = x1 - x0, hh = y1 - y0, sig = Math.max(w, hh);
    if (!iyi || sig < iyi.sig - 0.5) iyi = { d, w, h: hh, sig, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  }
  return iyi;
}

/** Aday eklem açıları: düz, C (yay), U (dönemeç), S */
function adaylar(N) {
  const l = [{ tur: "duz", phi: new Array(N + 1).fill(0) }];
  for (let a = 3; a <= DIZ_ACI; a++) {
    const phi = new Array(N + 1).fill(a);
    phi[0] = 0; phi[1] = Math.min(a, 12);
    l.push({ tur: "C", phi, a });
  }
  for (let a = 14; a <= DIZ_ACI; a += 2) {
    const n = Math.ceil(178 / a);
    if (n > N - 2) continue;
    for (const merkez of [0.5, 0.42, 0.58, 0.35, 0.65]) {
      const bas = clamp(Math.round(N * merkez - n / 2) + 1, 2, N - n + 1);
      const phi = new Array(N + 1).fill(0);
      for (let j = bas; j < bas + n; j++) phi[j] = a;
      l.push({ tur: "U", phi, a });
    }
  }
  for (let a = 4; a <= DIZ_ACI; a += 2) {
    for (const m of [0.5, 0.4, 0.6]) {
      const mj = Math.round(N * m) + 1;
      const phi = new Array(N + 1).fill(0);
      for (let j = 2; j <= N; j++) phi[j] = j < mj ? a : -a;
      l.push({ tur: "S", phi, a });
    }
  }
  return l;
}

function izZarfi(cs) {
  const pts = [];
  for (const pl of cs.toPolygons()) for (const q of pl) pts.push(q);
  return dExbuk(pts);
}

/** Uygun dizilimi bulur. kesin: izler (kırpılmış CS) verilirse çakışma da denetlenir */
function dizilimBul(k, P, zarflar, izlerCS) {
  const sonuc = [];
  for (const ad of adaylar(P.N)) {
    const T = donusumler(P.J, ad.phi);
    const b = enIyiKutu(zarflar, T, ad.tur !== "duz");
    if (b.w > TABLA || b.h > TABLA) continue;
    const egri = ad.phi.reduce((t, f) => t + Math.abs(f), 0);
    const tercih = { duz: 0, C: 1, U: 2, S: 3 }[ad.tur];
    sonuc.push({ ...ad, T, b, puan: ad.tur === "duz" ? -1 : Math.max(...ad.phi.map(Math.abs)) + tercih * 2 + egri * 0.002 });
  }
  sonuc.sort((x, y) => x.puan - y.puan);
  if (!izlerCS) return sonuc[0] || null;
  for (const ad of sonuc.slice(0, 40)) if (carpismaYok(k, ad.T, izlerCS)) return ad;
  return null;
}

function carpismaYok(k, T, izlerCS) {
  const iz = izlerCS.map((cs, e) => {
    const t = T[e];
    return ofs(k, tasi(k, k(cs.rotate(t.a / RAD)), t.tx, t.ty), DIZ_ARA / 2, 24);
  });
  let top = null;
  for (let e = 2; e < iz.length; e++) {
    top = top ? k(top.add(iz[e - 2])) : iz[e - 2];
    if (k(top.intersect(iz[e])).area() > 0.01) return false;
  }
  return true;
}

// ---------------------------------------------------------------- 3B: EKLEM
function pimProfil(E) {
  const { r0, rmax, rtop, zm, zc, zt } = E;
  return [[0, 0], [r0 - 0.2, 0], [r0 + 0.2, 0.2], [rmax, zm], [rmax, zc], [rtop, zt], [0, zt]];
}
function pimKur(k, E) {
  return k(cok(k, pimProfil(E)).revolve(72));
}
function yuvaKur(k, E) {
  const taban = kutuDikdortgen(k, 0, -3, E.r0 + 0.2, 0.2);
  const b = ofs(k, birlesim(k, [cok(k, pimProfil(E)), taban]), BOSLUK, 48);
  const kes = k(b.intersect(kutuDikdortgen(k, 0, -3, 40, 40)));
  return k(kes.revolve(72));
}

// ---------------------------------------------------------------- 3B: SIRT PLAKASI, HARF, DOKU
function plakaSekli(k, stil, cx, L, Wp) {
  if (stil === "sivri") {
    return ac(k, cok(k, [[cx - L / 2, -Wp * 0.4], [cx + L * 0.02, -Wp / 2], [cx + L / 2, 0], [cx + L * 0.02, Wp / 2], [cx - L / 2, Wp * 0.4], [cx - L * 0.36, 0]]), 0.5);
  }
  if (stil === "yaprak") {
    const p = [];
    for (let i = 0; i <= 40; i++) { const u = -1 + i / 20; p.push([cx + (L / 2) * u, (Wp / 2) * (1 - u * u) ** 0.7 * (1 - 0.12 * u)]); }
    for (let i = 39; i > 0; i--) { const u = -1 + i / 20; p.push([cx + (L / 2) * u, -(Wp / 2) * (1 - u * u) ** 0.7 * (1 - 0.12 * u)]); }
    return ac(k, cok(k, p), 0.4);
  }
  if (stil === "yuzgec") {
    const g = cok(k, [[cx - L / 2, -Wp * 0.34], [cx + L * 0.3, -Wp / 2], [cx + L * 0.3, Wp / 2], [cx - L / 2, Wp * 0.34]]);
    const tarak = [-0.36, 0, 0.36].map((f) => daire(k, L * 0.2, cx + L * 0.3, f * Wp, 40));
    return ac(k, birlesim(k, [g, ...tarak]), 0.5);
  }
  return cok(k, superelips(cx, 0, L / 2, Wp / 2, 2.7, 72));
}
const HARF_KUTU = { yok: [0.74, 0.8, 0], sivri: [0.6, 0.66, -0.04], yaprak: [0.56, 0.62, -0.03], yuzgec: [0.64, 0.66, 0.02] };

/**
 * Boğum plakası: sırtın en yüksek yerine gömülü yer, ölçü ve harf kutusu (düz duruşta).
 * Yer, yontunun tepeden PLAKA_GOM + 0,8 mm aşağıdaki kesitinden çıkar: plaka tepede
 * sırta 0,8 mm gömülür, harfler sırtın en yüksek yerinden yükselir.
 */
export function plakaYeri(k, P, el, yontu) {
  const i = el.e, s = P.seg[i];
  const zTepe = yontu.boundingBox().max[2];
  const zP = kat(zTepe - PLAKA_GOM - 0.8);
  let bolge = ofs(k, k(yontu.slice(zP)), -0.5, 32);
  if (el.Jr == null) bolge = k(bolge.intersect(kutuDikdortgen(k, -1e4, -1e4, el.J + s.Lb * 0.85, 1e4)));
  if (bolge.isEmpty() || bolge.area() < 8) return null;
  if (bolge.numContour() > 1) {
    const p = bolge.decompose().map(k);
    bolge = p.reduce((x, y) => (y.area() > x.area() ? y : x));
  }
  const b = bolge.bounds();
  const L = (b.max[0] - b.min[0]) * 0.96, Wp = (b.max[1] - b.min[1]) * 0.96;
  if (L < 3 || Wp < 4) return null;
  const cx = (b.min[0] + b.max[0]) / 2;
  const sekil = k(plakaSekli(k, P.A.diken, cx, L, Wp).intersect(bolge));
  const plaka = ac(k, sekil, 0.4);
  if (plaka.area() < 10) return null;
  const [fx, fy, dx] = HARF_KUTU[P.A.diken];
  return { plaka, cx: cx + dx * L, L, Wp, bw: fx * L, bh: fy * Wp, zP, zTepe };
}

/** Harf (yazı tipi birimleri; y yukarı) → plakadaki CrossSection */
function harfYerlestir(k, harf, cx, cy, olcek, kalin) {
  const { x0, x1, ref } = harf;
  const mx = (x0 + x1) / 2, my = (ref[0] + ref[1]) / 2;
  const pl = harf.poligonlar.map((p) => p.map(([x, y]) => [cx + (x - mx) * olcek, cy + (y - my) * olcek]));
  let cs = k(new G.CS(pl, "EvenOdd"));
  if (kalin > 0) cs = ofs(k, cs, kalin, 24);
  return cs;
}

// ---------------------------------------------------------------- 2B ÖNBELLEK
const IZ_ONBELLEK = new Map();
const csSakla = (cs) => cs.toPolygons();
const csAc = (k, pl) => (pl.length ? k(new G.CS(pl, "NonZero")) : k(G.CS.square(0)));
function izSakla(el) {
  return el.map((x) => ({
    ...x,
    ana: csSakla(x.ana), iz: csSakla(x.iz),
    anaParcalar: x.anaParcalar && x.anaParcalar.map((q) => ({ ...q, cs: csSakla(q.cs) })),
    alcak: x.alcak.map((f) => ({ ...f, cs: csSakla(f.cs), parcalar: f.parcalar && f.parcalar.map((q) => ({ ...q, cs: csSakla(q.cs) })) })),
  }));
}
function izAc(k, el) {
  return el.map((x) => ({
    ...x,
    ana: csAc(k, x.ana), iz: csAc(k, x.iz),
    anaParcalar: x.anaParcalar && x.anaParcalar.map((q) => ({ ...q, cs: csAc(k, q.cs) })),
    alcak: x.alcak.map((f) => ({ ...f, cs: csAc(k, f.cs), parcalar: f.parcalar && f.parcalar.map((q) => ({ ...q, cs: csAc(k, q.cs) })) })),
  }));
}

// ---------------------------------------------------------------- MODEL
/**
 * @param ayar    tur, N, olcek, diken, doku, goz, renkDuzeni
 * @param harfler isim harfleri sırayla: { poligonlar, x0, x1, ref: [yAlt, yUst] } ya da null (boşluk)
 * @param secenek { test: true } → düz duruştaki eleman katıları ve eklem bilgisi de döner
 */
export function modelKur(ayar, harfler = [], secenek = {}) {
  const t0 = Date.now();
  const A = ayarDuzelt(ayar);
  const k = izci();
  const sakla = new Set();
  const tut = (m) => (sakla.add(m), m);
  try {
    // 1) Sığan en çok boğum: önce ham izlerin zarfıyla hızlı tarama
    let N = A.N, P = null, ad = null, el = null;
    const uyarilar = [];
    // 2B izler ve dizilim yalnız tür, boğum, boy ve dikene bağlı: aynıysa önbellekten (isim, doku, göz değişince hızlı)
    const anahtar = JSON.stringify([A.tur, A.N, A.olcek, A.diken]);
    const ob = IZ_ONBELLEK.get(anahtar);
    if (ob) {
      ({ N, ad } = ob);
      P = { ...ob.P, A }; // doku, göz vb. güncel ayardan
      el = izAc(k, ob.el);
      uyarilar.push(...ob.uyarilar);
    } else {
      for (; N >= SINIR.N[0]; N--) {
        P = planKur(A, N);
        const ham = [kafaIzi(k, P)];
        for (let i = 1; i <= N; i++) ham.push(bogumIzi(k, P, i));
        const zarflar = ham.map((h) => izZarfi(birlesim(k, [h.ana, ...h.alcak.map((f) => f.cs)])));
        if (!dizilimBul(k, P, zarflar, null)) continue;
        el = izler(k, P);
        const izZ = el.map((x) => izZarfi(x.iz));
        ad = dizilimBul(k, P, izZ, el.map((x) => x.iz));
        if (ad) break;
      }
      if (!ad) {
        N = SINIR.N[0];
        P = planKur(A, N);
        el = izler(k, P);
        ad = { tur: "duz", phi: new Array(N + 1).fill(0), T: donusumler(P.J, new Array(N + 1).fill(0)), b: enIyiKutu(el.map((x) => izZarfi(x.iz)), donusumler(P.J, new Array(N + 1).fill(0)), false) };
        uyarilar.push("Bu boy tablaya sığmıyor: boyu küçültün");
      }
      if (IZ_ONBELLEK.size > 6) IZ_ONBELLEK.clear();
      IZ_ONBELLEK.set(anahtar, { N, P, ad, el: izSakla(el), uyarilar: [...uyarilar] });
    }
    if (N < A.N) uyarilar.push(`Bu boyda en çok ${N} boğum tablaya sığar`);

    const evre = { dizilim: Date.now() - t0 };
    // 2) Yontular (önbellekten ya da yeni), plakalar ve harf yerleri
    const yontular = el.map((x) => (x.e === 0 ? kafaYontu(P).man : bogumYontu(P, x, anahtar).man));
    evre.yontu = Date.now() - t0;
    const plakalar = el.map((x) => (x.e >= 1 ? plakaYeri(k, P, x, yontular[x.e]) : null));
    const isim = harfler.length;
    let harfBas = -1, harfSayi = 0, harfOlcek = 0;
    const sigan = (i, h) => {
      const p = plakalar[i];
      if (!p) return 0;
      if (!h) return Math.min(p.bh, p.bw / 0.8);
      const hw = h.x1 - h.x0, hh = h.ref[1] - h.ref[0];
      return Math.min(p.bh, (p.bw / hw) * hh);
    };
    if (isim) {
      for (let L = Math.min(isim, N); L >= 1 && harfBas < 0; L--) {
        let enIyi = -1, enIyiMin = 0;
        for (let bas = 1; bas + L - 1 <= N; bas++) {
          let mn = Infinity;
          for (let j = 0; j < L; j++) mn = Math.min(mn, sigan(bas + j, harfler[j]));
          if (mn >= HARF_MIN && mn > enIyiMin + 0.05) { enIyi = bas; enIyiMin = mn; }
        }
        if (enIyi > 0) { harfBas = enIyi; harfSayi = L; }
      }
      if (harfSayi < isim) uyarilar.push(harfSayi ? `İsmin yalnız ilk ${harfSayi} harfi sığıyor: boğum sayısını ya da boyu artırın` : "İsim bu boyda okunmaz: boyu artırın");
    }

    evre.plaka = Date.now() - t0;
    // 3) Katılar (düz duruşta), sonra dizilime taşınır
    const roller = { govde: [], plaka: [], yazi: [], goz: [] };
    const elemanlar = [];
    const harfBoylari = [];
    evre.eleman = [];
    for (const x of el) {
      const te = Date.now();
      // Yontunun kopyası (önbellektekine dokunulmaz); boğum 2B izine tam kesilir
      let govde = k(yontular[x.e].translate([0, 0, 0]));
      if (x.e >= 1) govde = k(govde.intersect(k(k(x.iz.extrude(80)).translate([0, 0, -1]))));
      const kes = [];
      const ekle = [];
      let gozler = [];
      if (x.e >= 1) {
        const E = P.ek[x.e];
        ekle.push(k(k(boyunIzi(k, P, x.e).extrude(E.zt - E.zb)).translate([0, 0, E.zb])));
        ekle.push(k(pimKur(k, E).translate([x.J, 0, 0])));
      }
      if (x.Jr != null) {
        const E = P.ek[x.e + 1];
        kes.push(k(yuvaKur(k, E).translate([x.Jr, 0, 0])));
        const pen = k(supurme(k, boyunIzi(k, P, x.e + 1), x.Jr, E.Ro + PAY + 2, ACI_S).intersect(daire(k, E.Ro + PAY + 0.3, x.Jr, 0, 96)));
        kes.push(k(k(pen.extrude(E.zt - E.zb + 0.8)).translate([0, 0, E.zb - 0.4])));
      }
      if (x.e === 0) {
        // gözler ayrı renk: küre yuvasından oyulur
        const gk = gozKatilari(k, kafaYontu(P).gozler);
        gozler = gk.goz;
        kes.push(...gk.yuva);
      }
      // Sırt plakası (sırtın tepesine gömülü), harf, diken
      let plakaM = null, harfM = null;
      const pl = plakalar[x.e];
      if (pl) {
        const z = pl.zP, zp = z + PLAKA_H;
        kes.push(k(k(pl.plaka.extrude(pl.zTepe - z + 3)).translate([0, 0, z]))); // plaka yatağı
        const plakaKes = [];
        const plakaEk = [];
        const hi = harfBas > 0 ? x.e - harfBas : -1;
        const harfYeri = hi >= 0 && hi < harfSayi;
        const harf = harfYeri ? harfler[hi] : null;
        if (harf) {
          const hh = harf.ref[1] - harf.ref[0], hw = harf.x1 - harf.x0;
          const olcek = Math.min(pl.bh / hh, (pl.bw / hw) * 0.98);
          const boy = olcek * hh;
          let cs = harfYerlestir(k, harf, pl.cx, 0, olcek, boy < 7 ? 0.15 : 0.08);
          cs = k(cs.intersect(ofs(k, pl.plaka, -0.6, 32)));
          if (!cs.isEmpty()) {
            harfM = k(k(cs.extrude(HARF_H)).translate([0, 0, zp]));
            harfBoylari.push(boy);
          }
        } else if (!harfYeri) {
          // Harfsiz plakada biçime göre süs
          const st = P.A.diken;
          const ic = ofs(k, pl.plaka, -0.8, 32);
          if (st === "sivri") {
            const rb = Math.min(0.26 * Math.min(pl.L, pl.Wp), 3.4), hs = 1.6 * rb;
            const nokta = [];
            for (let t = 0; t < 32; t++) {
              const a = (t / 32) * 2 * Math.PI;
              nokta.push([pl.cx + rb * Math.cos(a), rb * Math.sin(a), zp - 0.3]);
              nokta.push([pl.cx + 0.35 * rb + 0.3 * Math.cos(a), 0.3 * Math.sin(a), zp + hs]);
            }
            if (rb > 1.2) plakaEk.push(k(G.M.hull(nokta)));
          } else if (st === "yaprak") {
            const damar = k(birlesim(k, [
              serit(k, [[pl.cx - 0.36 * pl.L, 0, 0.3], [pl.cx + 0.4 * pl.L, 0, 0.3]]),
              serit(k, [[pl.cx - 0.05 * pl.L, 0, 0.3], [pl.cx + 0.2 * pl.L, 0.26 * pl.Wp, 0.3]]),
              serit(k, [[pl.cx - 0.05 * pl.L, 0, 0.3], [pl.cx + 0.2 * pl.L, -0.26 * pl.Wp, 0.3]]),
            ]).intersect(ic));
            if (!damar.isEmpty()) plakaKes.push({ cs: damar, z: PLAKA_H - 0.4 });
          } else if (st === "yuzgec") {
            const kaburga = k(birlesim(k, [-0.3, 0, 0.3].map((f) => serit(k, [[pl.cx - 0.3 * pl.L, f * 0.4 * pl.Wp, 0.3], [pl.cx + 0.36 * pl.L, f * pl.Wp, 0.3]]))).intersect(ic));
            if (!kaburga.isEmpty()) plakaKes.push({ cs: kaburga, z: PLAKA_H - 0.4 });
          } else {
            const tepe = daire(k, Math.min(1.5, 0.16 * pl.Wp), pl.cx, 0, 40);
            plakaEk.push(kubbe(k, tepe, 1.0, 0.6, 0.8, false, zp - 0.2));
          }
        }
        plakaM = kubbe(k, pl.plaka, PLAKA_H, 0.5, 0.6, false, z, plakaKes);
        if (plakaEk.filter(Boolean).length) plakaM = k(G.M.union([plakaM, ...plakaEk.filter(Boolean)]));
      }
      if (ekle.length) govde = k(G.M.union([govde, ...ekle]));
      if (kes.length) govde = k(govde.subtract(kes.length === 1 ? kes[0] : k(G.M.union(kes))));
      {
        // kesimler kıyıda hacimsiz kıymık bırakabilir: yalnız ana kabuk
        const p = govde.decompose().map(k);
        if (p.length > 1) govde = p.reduce((m, q) => (q.volume() > m.volume() ? q : m));
      }
      govde.numTri(); // tembel işlemler burada biter: süre ölçümü doğru olsun
      evre.eleman.push(Date.now() - te);
      elemanlar.push({ e: x.e, govde, plaka: plakaM, yazi: harfM, goz: gozler.length ? k(G.M.compose(gozler)) : null });
    }

    evre.kati = Date.now() - t0;
    // 4) Dizilim: her eleman kendi dönüşümüyle tablaya
    const b = ad.b;
    const ca = Math.cos(b.d * RAD), sa = Math.sin(b.d * RAD);
    const yerles = (m, e) => {
      const t = ad.T[e];
      const aci = t.a / RAD + b.d;
      const tx = ca * t.tx - sa * t.ty - b.cx, ty = sa * t.tx + ca * t.ty - b.cy;
      return tut(k(m.rotate([0, 0, aci])).translate([tx, ty, 0]));
    };
    const acilar = { govde: [], plaka: [], yazi: [], goz: [] };
    for (const x of elemanlar) {
      for (const rol of ROLLER) if (x[rol]) {
        roller[rol].push(yerles(x[rol], x.e));
        acilar[rol].push(ad.T[x.e].a / RAD + b.d); // ekran normalleri bu açıyla döner
      }
    }
    const parcalar = [];
    const kutu = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (const rol of ROLLER) {
      if (!roller[rol].length) continue;
      for (const m of roller[rol]) {
        const bb = m.boundingBox();
        for (let i = 0; i < 3; i++) { kutu.min[i] = Math.min(kutu.min[i], bb.min[i]); kutu.max[i] = Math.max(kutu.max[i], bb.max[i]); }
      }
      parcalar.push({ ad: rol, rol, renk: rolRengi(A.renkDuzeni, rol), mans: roller[rol], acilar: acilar[rol] });
    }
    const olcu = { x: kutu.max[0] - kutu.min[0], y: kutu.max[1] - kutu.min[1], z: kutu.max[2] };

    const sonuc = {
      A, parcalar, olcu,
      bilgi: {
        N, Nistenen: A.N, dizilim: ad.tur, dizilimAci: ad.a || 0, boyDuz: P.boy,
        harfSayi, isimUzunluk: isim, harfBas, harfBoy: harfBoylari.length ? Math.min(...harfBoylari) : 0,
        eklem: { bosluk: BOSLUK, aci: ACI, pim: P.ek.slice(1).map((E) => ({ cap: 2 * E.rmax, zt: E.zt })) },
        sure: Date.now() - t0, evre,
      },
      uyarilar,
    };
    if (secenek.test) {
      sonuc.test = { P, elemanlar: elemanlar.map((x) => { for (const r of ROLLER) if (x[r]) tut(x[r]); return x; }), dizilim: ad };
    }
    return sonuc;
  } finally {
    k.birak(sakla);
  }
}

/** Tek renk, tek parça: bütün parçaların birleşimi (plaka gövdeye, harf plakaya kaynar) */
export function tekParcaKur(sonuc) {
  return G.M.union(sonuc.parcalar.flatMap((p) => p.mans));
}

/** Sonucun WASM belleğini bırakır */
export function birak(sonuc) {
  if (!sonuc) return;
  for (const p of sonuc.parcalar || []) for (const m of p.mans) try { m.delete(); } catch { /* */ }
  if (sonuc.test) for (const x of sonuc.test.elemanlar) for (const r of ROLLER) if (x[r]) try { x[r].delete(); } catch { /* */ }
}

/** Manifold listesi → tek konum/üçgen dizisi (ağlar art arda); varsa ekran normalleri (açıyla döndürülmüş) */
export function diziler(mans, acilar) {
  let nv = 0, nt = 0, ozellik = false;
  const me = mans.map((m) => { const x = m.getMesh(); nv += x.vertProperties.length / x.numProp; nt += x.triVerts.length; if (x.numProp >= 6) ozellik = true; return x; });
  const pos = new Float32Array(nv * 3), idx = new Uint32Array(nt);
  const nrm = ozellik && acilar ? new Float32Array(nv * 3) : null;
  let ov = 0, ot = 0;
  me.forEach((x, mi) => {
    const np = x.numProp, n = x.vertProperties.length / np, vp = x.vertProperties;
    const c = nrm ? Math.cos(acilar[mi] * RAD) : 1, s = nrm ? Math.sin(acilar[mi] * RAD) : 0;
    for (let i = 0; i < n; i++) {
      pos[(ov + i) * 3] = vp[i * np];
      pos[(ov + i) * 3 + 1] = vp[i * np + 1];
      pos[(ov + i) * 3 + 2] = vp[i * np + 2];
      if (nrm && np >= 6) {
        const a = vp[i * np + 3], b = vp[i * np + 4];
        nrm[(ov + i) * 3] = c * a - s * b;
        nrm[(ov + i) * 3 + 1] = s * a + c * b;
        nrm[(ov + i) * 3 + 2] = vp[i * np + 5];
      }
    }
    for (let i = 0; i < x.triVerts.length; i++) idx[ot + i] = x.triVerts[i] + ov;
    ov += n;
    ot += x.triVerts.length;
  });
  if (nrm) {
    // özelliği olmayan köşeler (pim, boyun, kesik yüzleri): yüz normallerinin ortalaması
    const eksik = new Uint8Array(nv);
    for (let i = 0; i < nv; i++) if (nrm[i * 3] === 0 && nrm[i * 3 + 1] === 0 && nrm[i * 3 + 2] === 0) eksik[i] = 1;
    for (let t = 0; t < nt; t += 3) {
      const a = idx[t], b = idx[t + 1], cc = idx[t + 2];
      if (!(eksik[a] || eksik[b] || eksik[cc])) continue;
      const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2];
      const wx = pos[cc * 3] - pos[a * 3], wy = pos[cc * 3 + 1] - pos[a * 3 + 1], wz = pos[cc * 3 + 2] - pos[a * 3 + 2];
      const fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx;
      for (const q of [a, b, cc]) if (eksik[q]) { nrm[q * 3] += fx; nrm[q * 3 + 1] += fy; nrm[q * 3 + 2] += fz; }
    }
    for (let i = 0; i < nv; i++) if (eksik[i]) {
      const l = Math.hypot(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]) || 1;
      nrm[i * 3] /= l; nrm[i * 3 + 1] /= l; nrm[i * 3 + 2] /= l;
    }
  }
  return { pos, idx, nrm };
}

/** Worker dönüşü: rol başına konum/üçgen dizileri (aktarılır), hacim ve kapalılık */
export function paketle(sonuc) {
  const aktar = [];
  let hacim = 0;
  const parcalar = sonuc.parcalar.map((p) => {
    const d = diziler(p.mans, p.acilar);
    aktar.push(d.pos.buffer, d.idx.buffer);
    if (d.nrm) aktar.push(d.nrm.buffer);
    else delete d.nrm;
    let v = 0, kapali = true;
    for (const m of p.mans) {
      v += m.volume();
      const st = m.status();
      if (!(st === "NoError" || st === 0)) kapali = false;
    }
    hacim += v;
    // her kabuğun yükseklik aralığı: renk değişimi sayımı için
    const araliklar = p.mans.map((m) => { const b = m.boundingBox(); return [b.min[2], b.max[2]]; });
    return { ad: p.ad, rol: p.rol, renk: p.renk, ...d, hacim: v, kabuk: p.mans.length, araliklar, denetim: { kapali } };
  });
  const out = { parcalar, olcu: sonuc.olcu, bilgi: sonuc.bilgi, uyarilar: sonuc.uyarilar, A: sonuc.A, hacim };
  return { sonuc: out, aktar };
}
