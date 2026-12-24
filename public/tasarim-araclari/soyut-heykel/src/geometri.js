/* ==========================================================================
   SOYUT MASA HEYKELİ — geometri (saf hesap; katılar manifold-3d ile)

   Gövde, yatay kesitleri kesintisiz değişen "kol"lardan kurulur: her kol
   tabladan başlayıp yukarı akar, yarı yolda havada başlayan bir yer yoktur.
   Kesitin iki katman arasında ne kadar kayabileceği sınırlı: kurulan yüzeyin
   sarkması ölçülür, sınırı aşarsa kıvrımın genliği küçültülür (kolKur). Bu
   yüzden Sonsuzluk'un tepesi yuvarlak değil sivrilen bir kemerdir ve bütün
   biçimler ayakta, desteksiz basılır.

   Parçalar:
     govde  : ayağı tablada. Ayağın altındaki üç tırnak kaideye çevrilip
              kilitlenir; konik omuz tırnak yuvalarını örter ve ortalar.
     ust    : uzun heykelde gövdenin üst yarısı; kendi kesitinden türeyen
              pimle oturur (dönmez, yalnız doğru yönde girer).
     kaide  : olduğu gibi.
     plaket : yazı varsa; alttan kızakla girer, masa üstünde çıkamaz.

   Birim mm, Z yukarı, ön yüz −Y. Gövde çerçevesinde z = 0 kaidenin üstü.
   ========================================================================== */
export const BICIMLER = ["sonsuz", "alev", "burgu", "kivrim"];
export const YUZEYLER = ["duz", "nervur", "faset"];
export const KAIDELER = ["blok", "basamak", "yuvarlak", "altigen"];
export const SINIR = { boy: [150, 340], burgu: [0, 100] };
/** Atölye ayarları (müşteriye kapalı). aci: kabul edilen en büyük sarkma, tekParca: tek basılan en uzun gövde */
export const VARSAYILAN = { pay: 0.25, aci: 47, tekParca: 225, denge: 15 };

const TAU = Math.PI * 2;
const DER = 180 / Math.PI;
export const DIS = 10.5; // ayağın kaideye giren boyu
const PIM = 10;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const yum = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const ara = (a, b, t) => a + (b - a) * t;
/** Ucun yuvarlanarak kapanması: t son u'luk bölümde 1 → 0 */
const uc = (t, u) => (t < 1 - u ? 1 : Math.sqrt(Math.max(0, 1 - ((t - 1 + u) / u) ** 2)));

// ---------------------------------------------------------------- KESİT
/* Kesit: 2a × 2b, e büyüdükçe kenarları keskinleşen mercek; bel: hilal bükümü */
function kesit(k, M, faz, nerv) {
  const l = new Array(M), c = Math.cos(k.th), s = Math.sin(k.th);
  for (let j = 0; j < M; j++) {
    const u = ((j + faz) / M) * TAU, cu = Math.cos(u), su = Math.sin(u);
    let px = k.a * cu, py = k.b * Math.sign(su) * Math.abs(su) ** k.e;
    if (nerv) {
      // Oluklar kol boyunca akar; kol daraldıkça sığlaşır
      const q = 1 - nerv.d(k) * (0.5 - 0.5 * Math.cos(nerv.n * u));
      py *= q; px *= 1 - (1 - q) * 0.35;
    }
    py += k.bel * k.a * ((px / k.a) ** 2 - 0.35);
    l[j] = [k.x + px * c - py * s, k.y + px * s + py * c, k.z];
  }
  return l;
}

/** Halka dizisinin en büyük sarkması (derece); düşey = 0, yatay tavan = 90 */
function sarkma(H, faset) {
  let en = -1;
  const f = (p, q, r) => {
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], wx = r[0] - p[0], wy = r[1] - p[1], wz = r[2] - p[2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, L = Math.hypot(nx, ny, nz);
    if (L > 1e-6) en = Math.max(en, -nz / L);
  };
  const M = H[0].length;
  for (let i = 0; i < H.length - 1; i++) for (let j = 0; j < M; j++) ucgenler(H, i, j, M, faset, f);
  return Math.asin(clamp(en, -1, 1)) * DER;
}
/** i. halka ile i+1. halka arasındaki j. gözün iki üçgeni */
function ucgenler(H, i, j, M, faset, f) {
  const A = H[i], B = H[i + 1], j1 = (j + 1) % M;
  if (faset) { // B halkası yarım adım kaymış: tek/çift satır
    if (i % 2 === 0) { f(A[j], A[j1], B[j]); f(A[j1], B[j1], B[j]); } else { f(A[j], A[j1], B[j1]); f(A[j], B[j1], B[j]); }
  } else { f(A[j], A[j1], B[j1]); f(A[j], B[j1], B[j]); }
}

let MeshSinifi = null;
function loft(G, H, faset) {
  const M = H[0].length, N = H.length, kose = [], uclar = [];
  const no = new Map();
  H.forEach((h, i) => h.forEach((p, j) => { no.set(p, i * M + j); kose.push(p[0], p[1], p[2]); }));
  const f = (a, b, c) => uclar.push(no.get(a), no.get(b), no.get(c));
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) ucgenler(H, i, j, M, faset, f);
  for (const [i, ters] of [[0, true], [N - 1, false]]) { // kapaklar
    const o = [0, 0, H[i][0][2]];
    for (const p of H[i]) { o[0] += p[0] / M; o[1] += p[1] / M; }
    kose.push(...o);
    const m = kose.length / 3 - 1;
    for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + ((j + 1) % M); ters ? uclar.push(m, b, a) : uclar.push(m, a, b); }
  }
  MeshSinifi ||= Object.getPrototypeOf(G.M.cube(1).getMesh()).constructor;
  return new G.M(new MeshSinifi({ numProp: 3, vertProperties: new Float32Array(kose), triVerts: new Uint32Array(uclar) }));
}

// ---------------------------------------------------------------- BİÇİMLER
/* Yana açılma: sinüse benzer ama eğimi daha düz, aynı sarkmayla daha geniş
   halka verir. s: 0…1 bir yay, 1…2 ters yönde. Tepe değeri 1 */
const YAY = (() => {
  const n = 256, l = [0];
  for (let i = 0; i < n; i++) { const c = Math.cos((Math.PI / 2) * ((i + 0.5) / n)); l.push(l[i] + c / Math.sqrt(c * c + 1.5)); }
  return l.map((v) => v / l[n]);
})();
function yay(s) {
  const k = Math.floor(s) % 2 ? -1 : 1, f = s - Math.floor(s), u = (f < 0.5 ? f : 1 - f) * 2 * (YAY.length - 1), i = Math.min(YAY.length - 2, Math.floor(u));
  return k * ara(YAY[i], YAY[i + 1], u - i);
}

/* Her biçim kol listesi döner: { h: kolun boyu, f(t, g) → kesit }; g kıvrım
   genliği (1 = istenen, sarkma sınırı için küçülebilir). t: 0 dip … 1 uç. */
const BICIM = {
  /* Dipte ayrılan, tepede sivri kemerle birleşen burulan şerit. Birden çok
     halkada kollar birbirinin önünden geçip kaynaşır: iki halka = dikey ∞ */
  sonsuz({ H, adet, q }) {
    const n = adet, A = n === 1 ? Math.min(0.292 * H, 107 - 0.0755 * H) : (0.3 / n) * H; // tablaya sığacak en
    const en = 0.1 * H * (n === 1 ? 1 : n === 2 ? 0.86 : 0.7), kal = Math.max(3.6, 0.0265 * H);
    const kol = (yon) => ({
      h: H,
      f(t, g) {
        const z = Math.sin(Math.PI * t);
        const x = yon * A * g * yay(n * Math.min(1, t * 1.02));
        const y = yon * g * (n === 1 ? 0.035 * H * q * Math.sin(TAU * t) : -kal * 0.8 * Math.cos(Math.PI * n * t) * yum(t * 4) * yum((1 - t) * 4));
        const dar = 0.46 + 0.54 * Math.pow(z, 0.8);
        return { x, y, a: en * dar * uc(t, 0.03), b: kal * (0.82 + 0.18 * z) * uc(t, 0.03), e: 1.25, bel: 0, th: (0.5 - 1.05 * q * t) * Math.PI };
      },
    });
    return [kol(1), kol(-1)];
  },
  /* Kıvrılan diller: ortadaki en uzun, yandakiler dışa açılıp ucu yukarı döner */
  alev({ H, adet, q }) {
    //        boy   dip x  dip y  dışa   dalga  en     faz
    const D = [
      [1.0, -0.006, 0.012, 0.0, 0.092, 0.118, 0.0],
      [0.615, 0.044, 0.004, 0.120, -0.052, 0.096, 0.6],
      [0.48, -0.044, -0.026, -0.160, 0.030, 0.080, 0.3],
      [0.36, 0.012, -0.052, 0.040, 0.040, 0.064, 1.1],
    ].slice(0, adet);
    return D.map(([boy, x0, y0, acil, dalga, en, faz]) => {
      const h = boy * H, yon = Math.sign(acil) || 1;
      return {
        h,
        f(t, g) {
          const x = x0 * H + g * (acil * H * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2) ** 1.3 - dalga * H * Math.sin(TAU * (0.92 * t)) * yum(t * 3));
          const y = y0 * H + g * 0.03 * H * q * Math.sin(Math.PI * (1.3 * t + faz)) * yum(t * 3);
          const p = (0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, t * 1.75))) * Math.pow(1 - t ** 2.1, 0.8);
          const a = Math.max(1.5, en * H * p) * uc(t, 0.015);
          return { x, y, a, b: Math.min(a, Math.max(1.4, 0.46 * en * H * p) * uc(t, 0.015)), e: 1.55, bel: 0.16 * yon * q, th: g * (0.10 * yon + q * 0.55 * yon * t) * Math.PI };
        },
      };
    });
  },
  /* Ortak eksene sarılan kollar: dipte ve tepede birleşir, ortada açılır */
  burgu({ H, adet, q }) {
    const tur = 0.3 + 0.95 * q, R = (adet === 2 ? 0.1 : 0.105) * H, en = (adet === 2 ? 0.088 : adet === 3 ? 0.07 : 0.058) * H;
    return Array.from({ length: adet }, (_, i) => ({
      h: H,
      f(t, g) {
        const fi = (i / adet) * TAU + 0.5 + tur * g * TAU * (t - 0.06 * Math.sin(TAU * t));
        const z = Math.sin(Math.PI * Math.min(1, 1.03 * Math.pow(t, 0.86))), r = R * g * Math.pow(z, 1.15);
        const a = en * (0.52 + 0.48 * z) * (1 - 0.35 * t) * uc(t, 0.03);
        return { x: r * Math.cos(fi), y: r * Math.sin(fi), a, b: Math.max(3.3, 0.36 * en) * (1 - 0.2 * t) * uc(t, 0.03), e: 1.35, bel: -0.3 * z, th: fi + Math.PI / 2 };
      },
    }));
  },
  /* Yükselirken dönen, genişleyip daralan tek şerit */
  kivrim({ H, adet, q }) {
    const tur = 0.5 + 0.8 * q;
    return [{
      h: H,
      f(t, g) {
        // Geniş yerde ağır, boğumda hızlı döner
        const fi = -0.5 + tur * g * (TAU * t - (0.6 / adet) * (Math.sin(TAU * (adet * t - 0.22)) + Math.sin(TAU * 0.22))), z = Math.sin(Math.PI * Math.min(1, t * 1.04));
        const nab = 0.5 + 0.5 * Math.cos(TAU * (adet * t - 0.22));
        const en = H * (0.082 + 0.088 * nab) * (1 - 0.5 * t) * (0.72 + 0.28 * yum(t * 6));
        const r = 0.062 * H * g * z * (1 - 0.3 * t);
        const a = Math.max(3, en * Math.pow(1 - t ** 5, 0.7)) * uc(t, 0.02);
        return { x: r * Math.cos(fi + 1.2), y: r * Math.sin(fi + 1.2), a, b: Math.min(a, Math.max(3.6, 0.034 * H) * (1 - 0.35 * t)) * uc(t, 0.02), e: 1.2, bel: 0.42 * yum(t * 4) * (1 - 0.5 * t), th: fi };
      },
    }];
  },
};
export const ADET = { sonsuz: [1, 3], alev: [2, 4], burgu: [2, 4], kivrim: [1, 3] };

/** Kolun halkaları; sarkma sınırı aşılırsa genlik küçülür. Döner: { H, aci, g } */
function kolKur(K, yuzey, sinir) {
  const faset = yuzey === "faset";
  const N = faset ? Math.max(7, Math.round(K.h / 14)) : Math.max(60, Math.round(K.h / (yuzey === "nervur" ? 2.1 : 1.6)));
  let nerv = null, M = 72;
  if (yuzey === "nervur") {
    let en = 0;
    for (let i = 0; i <= 40; i++) en = Math.max(en, K.f(i / 40, 1).a);
    const n = clamp(Math.round((en * 4.2) / 3.4), 12, 34); // oluk aralığı ~3,4 mm
    M = n * 6;
    // Derinlik en çok 0,9 mm ve aralığın dörtte biri
    nerv = { n, d: (k) => Math.min(0.24, Math.min(0.9, (k.a * 4.2) / n / 3.6) / k.b) };
  }
  if (faset) M = 8;
  const halkalar = (g) => {
    const H = [];
    for (let i = 0; i <= N; i++) {
      // Uca doğru sık halka: yuvarlak kapanış basamaksız
      const s = i / N, t = faset ? s : s < 0.9 ? (s / 0.9) * 0.94 : 0.94 + 0.0595 * (1 - (1 - (s - 0.9) / 0.1) ** 1.8);
      const k = K.f(faset ? Math.min(t, 0.985) : t, g);
      k.z = t * K.h;
      H.push(kesit(k, M, faset ? (i % 2) / 2 : 0, nerv));
    }
    return H;
  };
  let g = 1, H, aci;
  for (let d = 0; d < 14; d++) {
    H = halkalar(g);
    aci = sarkma(H, faset);
    if (aci <= sinir) break;
    g *= 0.95;
  }
  return { H, aci, g };
}

// ---------------------------------------------------------------- BELLEK
let cop = null;
function copKur(G) {
  if (cop) return;
  cop = [];
  const M = Object.getPrototypeOf(G.M.cube([1, 1, 1])), C = Object.getPrototypeOf(G.CS.ofPolygons([[[0, 0], [1, 0], [0, 1]]]));
  for (const [sinif, adlar] of [[M, ["add", "subtract", "intersect", "translate", "rotate", "slice", "simplify", "transform"]], [C, ["extrude", "revolve", "offset", "intersect", "add", "simplify", "translate"]], [G.M, ["cube", "cylinder", "union", "hull"]], [G.CS, ["ofPolygons", "circle"]]]) {
    for (const ad of adlar) {
      const asil = sinif[ad];
      sinif[ad] = function (...a) { const r = asil.apply(this, a); cop.push(r); return r; };
    }
  }
}
/** Ara katılar wasm belleğinde kalır; her kurulumdan sonra topluca silinir */
export function copSil() {
  for (const m of cop || []) if (!m.isDeleted?.()) m.delete();
  if (cop) cop.length = 0;
}

// ---------------------------------------------------------------- AYAK VE KİLİT
const TIRNAK = [90, 210, 330], TG = 38, DONUS = 52; // derece
const lathe = (G, p, aci = 360, n = 96) => G.CS.ofPolygons([p], "Positive").revolve(n, aci);
const saatTersi = (p) => { let a = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }); return a < 0 ? p.slice().reverse() : p; };
const don = (G, p, aci = 360, n = 96) => lathe(G, saatTersi(p), aci, n);

/** Omuz yarıçapı: her biçimin dibi bunun içinde başlar */
const ayakR = (boy) => Math.max(18, 0.107 * boy);
/** Ayak: tablaya basan yüz z = −DIS. Ra: omuz yarıçapı */
function ayak(G, Ra, boyun) {
  const rc = Ra - 5, rl = rc + 2.6, z = -DIS;
  const yaka = [];
  // Omuzdan boyuna içbükey akış
  for (let i = 0; i <= 14; i++) { const t = i / 14; yaka.push([ara(Ra, Ra * 0.5, Math.sin((t * Math.PI) / 2)), 1.4 + boyun * (1 - Math.cos((t * Math.PI) / 2))]); }
  let m = don(G, [[0, z], [rc - 0.4, z], [rc, z + 0.4], [rc, -5], [Ra, 0], [Ra, 1.0], ...yaka, [0, 1.4 + boyun]]);
  for (const a of TIRNAK) m = m.add(don(G, [[rc - 2, z], [rl - 0.4, z], [rl, z + 0.4], [rl, z + 2], [rc, z + 4.6], [rc - 2, z + 4.6]], TG).rotate([0, 0, a - TG / 2]));
  return m;
}
/** Kaidedeki yuva: girişler tırnaktan DONUS kadar geride, tavan 45° */
function yuva(G, Ra, c) {
  const rc = Ra - 5, rl = rc + 2.6, z = -DIS - 0.4, ek = 1.3;
  let m = don(G, [[0, z], [rc + c, z], [rc + c, -5 - c - 0.1], [Ra + 0.6, 0.5 - 0.1], [Ra + 0.6, 1], [0, 1]]);
  for (const a of TIRNAK) {
    const b0 = a - TG / 2 - ek - DONUS;
    m = m.add(don(G, [[rc - 1, z], [rl + c, z], [rl + c, 1], [rc - 1, 1]], TG + 2 * ek).rotate([0, 0, b0]));
    m = m.add(don(G, [[rc - 1, z], [rl + c, z], [rl + c, -DIS + 2 + c], [rc - 1, -DIS + 2 + c + (rl + c - rc + 1)]], TG + 2 * ek + DONUS).rotate([0, 0, b0]));
    // Takılma tümseği: kendiliğinden geri dönmez
    const ba = (a - TG / 2 - 2.6) / DER;
    m = m.subtract(G.M.cylinder(2.1, 0.8, 0.8, 20).translate([(rl + c + 0.35) * Math.cos(ba), (rl + c + 0.35) * Math.sin(ba), z]));
  }
  return m;
}

// ---------------------------------------------------------------- KAİDE
/** Kaidenin planı (dışbükey çokgen), r: köşe payı kadar içeride */
function plan(tur, W, D, ic) {
  const p = [];
  if (tur === "yuvarlak") for (let i = 0; i < 160; i++) p.push([(D / 2 - ic) * Math.cos((i / 160) * TAU), (D / 2 - ic) * Math.sin((i / 160) * TAU)]);
  else if (tur === "altigen") {
    const R = (D / 2) / Math.cos(Math.PI / 6), r = 3;
    for (let i = 0; i < 6; i++) for (let j = 0; j <= 4; j++) { const a = (i * TAU) / 6, b = a - Math.PI / 6 + (j / 4) * (Math.PI / 3); const o = R - r / Math.cos(Math.PI / 6); p.push([o * Math.cos(a) + (r - ic) * Math.cos(b), o * Math.sin(a) + (r - ic) * Math.sin(b)]); }
  } else {
    const r = 4;
    for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let j = 0; j <= 8; j++) { const b = (a0 + j / 8) * (Math.PI / 2); p.push([sx * (W / 2 - r) + (r - ic) * Math.cos(b), sy * (D / 2 - r) + (r - ic) * Math.sin(b)]); }
  }
  return p;
}
/** Üstü ve altı pahlı blok, z0…z1 */
function blok(G, tur, W, D, z0, z1, altPah = 0.6) {
  const n = [], pah = 1.6;
  for (const [ic, z] of [[altPah, z0], [0, z0 + altPah], [0, z1 - pah], [pah * 0.3, z1 - pah * 0.35], [pah, z1]]) for (const [x, y] of plan(tur, W, D, ic)) n.push([x, y, z]);
  return G.M.hull(n);
}
export const PLAKET = { t: 2.6, kabart: 0.8 };
/** Plaket: arkası geniş kızak, üstü 45°; kaidenin altından girer. y = 0 ön yüz, arkaya +y */
function plaketKati(G, w, h, c) {
  const { t } = PLAKET, a = w / 2 + c, b = a + 1.6, z0 = c ? -1 : 0.4, y1 = t + c, n = [];
  for (const s of [-1, 1]) n.push([s * a, 0, z0], [s * b, y1, z0], [s * a, 0, h + c], [s * b, y1, h + c - y1]);
  const g = G.M.hull(n);
  if (!c) return g;
  const o = [];
  for (const s of [-1, 1]) for (const y of [0.01, -3]) o.push([s * a, y, z0], [s * a, y, h + c]);
  return g.add(G.M.hull(o));
}

/** Kaidenin ölçüleri. ek: denge için derinlik eklenir */
function kaideOlcu(tur, boy, Ra, yaziW, ek) {
  const k = clamp(boy, 150, 340) / 210;
  let D = Math.max(62 * k ** 0.75, 2 * Ra + 14) + ek, W = Math.max(D * 1.42, yaziW + 14), Hk = 27 * k ** 0.45;
  if (tur === "basamak") { Hk = 38 * k ** 0.45; D += 12; W = Math.max(D * 1.3, yaziW + 16); }
  if (tur === "yuvarlak") { D = Math.max(D * 1.2, yaziW * 1.12 + 12); W = D; }
  if (tur === "altigen") { D = Math.max(D * 1.14, yaziW ? (yaziW + 7) * 1.7321 : 0); W = D / Math.cos(Math.PI / 6); }
  // Ön yüz: plaketin durduğu düzlem ve yüksekliği
  const onH = tur === "basamak" ? Hk * 0.62 : Hk;
  let on = D / 2;
  if (tur === "yuvarlak" && yaziW) on = Math.sqrt((D / 2) ** 2 - ((yaziW + 7) / 2) ** 2);
  return { D, W, Hk, onH, on, plakH: onH - 3.4 };
}
function kaideKur(G, tur, o, Ra, plakW, pay) {
  let m;
  if (tur === "basamak") m = blok(G, "blok", o.W, o.D, 0, o.onH).add(blok(G, "blok", o.W - 20, o.D - 20, o.onH - 3, o.Hk));
  else m = blok(G, tur, o.W, o.D, 0, o.Hk);
  if (plakW && tur === "yuvarlak") m = m.subtract(G.M.cube([o.W, 60, o.Hk + 4]).translate([-o.W / 2, -o.on - 60, -2]));
  if (plakW) m = m.subtract(plaketKati(G, plakW, o.plakH, 0.2).translate([0, -o.on, 0]));
  return m.subtract(yuva(G, Ra, pay).translate([0, 0, o.Hk]));
}
/** Kabartma harfler: kontur (x, yukarı) → ön yüzde, plaketin ortasında. d: mm */
export function harfKur(G, donguler, o) {
  copKur(G);
  const c = G.CS.ofPolygons(donguler, "EvenOdd").extrude(PLAKET.kabart + 0.01);
  return c.rotate([90, 0, 0]).translate([0, 0.01 - o.on, (o.plakH + 0.4) / 2 + 0.5]);
}

// ---------------------------------------------------------------- HEYKEL
const kutuBoy = (m) => { const b = m.boundingBox(); return [0, 1, 2].map((i) => b.max[i] - b.min[i]); };
/** Hacim merkezi */
function merkez(m) {
  const M = m.getMesh(), v = M.vertProperties, t = M.triVerts, n = M.numProp;
  let V = 0, x = 0, y = 0, z = 0;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * n, b = t[i + 1] * n, c = t[i + 2] * n;
    const h = (v[a] * (v[b + 1] * v[c + 2] - v[b + 2] * v[c + 1]) + v[a + 1] * (v[b + 2] * v[c] - v[b] * v[c + 2]) + v[a + 2] * (v[b] * v[c + 1] - v[b + 1] * v[c])) / 6;
    V += h; x += (h * (v[a] + v[b] + v[c])) / 4; y += (h * (v[a + 1] + v[b + 1] + v[c + 1])) / 4; z += (h * (v[a + 2] + v[b + 2] + v[c + 2])) / 4;
  }
  return [x / V, y / V, z / V];
}

/** Kolların arasında kalan kapalı boşluklar (ayrı, eksi hacimli kabuk) dolar, kırıntı atılır */
function temizle(G, m) {
  const d = m.decompose();
  cop.push(...d);
  if (d.length < 2) return m;
  const iyi = d.filter((x) => x.volume() > 40);
  return iyi.length === 1 ? iyi[0] : G.M.union(iyi);
}

/** Uzun heykelin bölünme yeri: en az parça, en kalın kesit */
function bolmeYeri(m, H, A) {
  const enAz = Math.max(60, H - A.tekParca - DIS), enCok = Math.min(A.tekParca - PIM, H - 60);
  let en = -Infinity, yer = (enAz + enCok) / 2;
  for (let z = enAz; z <= enCok; z += 5) {
    const d = m.slice(z).decompose();
    const alan = Math.min(...d.map((c) => c.area()));
    d.forEach((c) => c.delete());
    const p = Math.min(alan, 260) - 0.35 * Math.abs(z - H / 2) - 250 * (d.length - 1);
    if (p > en) { en = p; yer = z; }
  }
  return yer;
}

/** Her kolun pimi: en az 2 mm et payı, en çok 9 mm geniş (deliğin tavanı kısa köprü) */
function pimKesiti(P) {
  let T = null;
  for (const c of P.decompose()) {
    cop.push(c);
    let r = 0; // kesite sığan dairenin yarıçapı
    while (r < 40 && c.offset(-(r + 0.5), "Round", 2, 24).area() > 0.5) r += 0.5;
    if (r < 3.4) continue;
    const q = c.offset(-Math.max(2, r - 4.5) - 0.6, "Round", 2, 32).offset(0.6, "Round", 2, 32).simplify(0.02);
    T = T ? T.add(q) : q;
  }
  return T;
}

/**
 * Bütün heykel. Manifold'lar bir sonraki copSil()'e kadar geçerlidir.
 * @param S { bicim, boy, adet, burgu (0–100), yuzey, kaide, yaziW }  yaziW: plaketin eni, 0 = yazı yok
 */
export function heykelKur(G, S, A) {
  copKur(G);
  const H = S.boy, Ra = ayakR(H);
  const kollar = BICIM[S.bicim]({ H, adet: S.adet, q: S.burgu / 100 }).map((k) => kolKur(k, S.yuzey, A.aci));
  let govde = ayak(G, Ra, 0.05 * H);
  const kati = [];
  for (const k of kollar) { const m = loft(G, k.H, S.yuzey === "faset"); cop.push(m); kati.push(m); }
  govde = temizle(G, G.M.union([govde, ...kati]).simplify(0.01));

  let ust = null, bolme = 0;
  if (H > A.tekParca) {
    bolme = bolmeYeri(govde, H, A);
    const e = 600, yari = (z0, z1) => G.M.cube([e, e, z1 - z0]).translate([-e / 2, -e / 2, z0]);
    let alt = govde.intersect(yari(-DIS - 1, bolme));
    let u = govde.intersect(yari(bolme, H + 1));
    // Pim: kesitin, pim boyunca her yükseklikte et payı kalan ortak bölümü
    let P = govde.slice(bolme + 0.01);
    for (const d of [0.35, 0.7, 1.05]) P = P.intersect(govde.slice(bolme + d * PIM));
    P = pimKesiti(P);
    if (P) alt = alt.add(P.extrude(PIM - 0.6 + 0.2).translate([0, 0, bolme - 0.2]));
    if (P) u = u.subtract(P.offset(0.2, "Round", 2, 32).extrude(PIM + 1).translate([0, 0, bolme - 1]));
    govde = temizle(G, alt); ust = temizle(G, u);
  }

  // Kaide: heykel A.denge dereceye kadar devrilmeyecek derinlikte
  const yogun = { govde: 0.34, kaide: 0.18 }; // baskının ortalama doluluğu (dilimlenerek ölçüldü)
  const mg = [[govde, merkez(govde)], ...(ust ? [[ust, merkez(ust)]] : [])].map(([m, c]) => [m.volume() * 0.00124 * yogun.govde, c]);
  let ko, dg;
  for (let ek = 0; ek <= 60; ek += 2) {
    ko = kaideOlcu(S.kaide, H, Ra, S.yaziW, ek);
    const al = S.kaide === "yuvarlak" ? 0.785 : S.kaide === "altigen" ? 0.75 : S.kaide === "basamak" ? 0.85 : 1;
    const l = [...mg.map(([m, c]) => [m, [c[0], c[1], c[2] + ko.Hk]]), [ko.W * ko.D * ko.Hk * al * 0.00124 * yogun.kaide, [0, 0, ko.Hk * 0.46]]];
    const m = l.reduce((t, q) => t + q[0], 0), c = [0, 1, 2].map((e) => l.reduce((t, q) => t + q[0] * q[1][e], 0) / m);
    const cok = plan(S.kaide === "basamak" ? "blok" : S.kaide, ko.W, ko.D, 0.6).filter(([, y]) => y > -ko.on + 0.5 || S.kaide !== "yuvarlak");
    let r = S.kaide === "yuvarlak" && S.yaziW ? c[1] + ko.on - 0.6 : Infinity;
    for (let i = 0; i < cok.length; i++) {
      const p = cok[i], q = cok[(i + 1) % cok.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L > 1e-3) r = Math.min(r, Math.abs((c[0] - p[0]) * (q[1] - p[1]) - (c[1] - p[1]) * (q[0] - p[0])) / L);
    }
    dg = { aci: Math.atan(r / c[2]) * DER, z: c[2], kaydi: Math.hypot(c[0], c[1]), kutle: m };
    if (dg.aci >= A.denge) break;
  }
  const kaide = kaideKur(G, S.kaide, ko, Ra, S.yaziW, A.pay);
  const plaket = S.yaziW ? plaketKati(G, S.yaziW, ko.plakH, 0).translate([0, -ko.on, 0]) : null;
  const olc = { govde: kutuBoy(govde), ust: ust ? kutuBoy(ust) : null, kaide: kutuBoy(kaide) };
  return {
    parca: { govde, ust, kaide, plaket },
    olcu: { boy: H, toplam: H + ko.Hk, Ra, bolme, ...ko, parca: olc, genlik: kollar.map((k) => k.g), sarkma: Math.max(...kollar.map((k) => k.aci)) },
    denge: dg,
  };
}
/** Yazının sığacağı en geniş plaket (kaide yazıya göre büyür) ve yüksekliği */
export function plaketYeri(S) {
  const Ra = ayakR(S.boy), o = kaideOlcu(S.kaide, S.boy, Ra, 0, 0);
  return { enCok: S.kaide === "yuvarlak" ? 84 : S.kaide === "altigen" ? 62 : 120, h: o.plakH };
}
