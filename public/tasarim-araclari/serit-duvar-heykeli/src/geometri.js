/* ==========================================================================
   DALGA DUVAR HEYKELİ — geometri (saf hesap; katılar manifold-3d ile)

   Duvarda duran 1–3 şerit. Her şerit boyu boyunca (t: 0–1)
     x(t) : yana kıvrılır (sinüs), genliği "kıvrım" ayarı;
     φ(t) : iki ucu duvara paralel başlar, arada yarım ya da tam tur burulur;
     y(t) : kesitin duvara en yakın noktası her yükseklikte GAP mm'de kalacak
            kadar öne çıkar. Yan dönen yerde şerit duvardan uzaklaşır.

   Baskı: her parça şeridin ekseni düşeyken basılır; yan eğim ölçülür, 45°'yi
   aşan kıvrım kendiliğinden azaltılır. Destek yok.
   Birleşim: iki ucunda aynı yuva olan parçalar, yatık basılan yassı pimle.
   Askı: iki uçta 10 mm'lik gizli ayak. Ayağın kare dili şeridin sırtındaki
   baklava yuvaya girer (yatay asarken ayak 90° döner), sırtında vida yuvası.

   Birim mm. Şerit çerçevesi: x yana, y duvardan öne, z yukarı; duvar y = 0.
   ========================================================================== */
export const SINIR = { adet: [1, 3], boy: [400, 900], kivrim: [0, 100], burgu: [0, 2], gen: [30, 60] };
/** Atölye ayarları (müşteriye kapalı) */
export const VARSAYILAN = { T: 11, gap: 10, parca: 236, pay: 0.2, egim: 45 };
export const PIM = { kal: 4.4 };
export const DIL = { kenar: 8.4, boy: 6 };
/** Vida yuvası: baş Ø≤8,5, boyun Ø≤4,2 */
export const YUVA = { bas: 9.4, boyun: 4.6, dudak: 2, derin: 5.8, yol: 7 };
export const AYAK_R = 9.6;

const US = 3.4; // kesitin köşe yuvarlaklığı (süper elips üssü)
const M = 56; // kesit nokta sayısı
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const yum = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/** Kesit noktaları birim karede; köşelerde sıklaşır */
const BIRIM = Array.from({ length: M }, (_, i) => {
  const a = (i / M) * TAU, c = Math.cos(a), s = Math.sin(a);
  return [Math.sign(c) * Math.pow(Math.abs(c), 2 / US), Math.sign(s) * Math.pow(Math.abs(s), 2 / US)];
});
/** Kesitin bir yöndeki yarı genişliği (süper elipsin destek değeri) */
const destek = (a, b) => { const q = US / (US - 1); return Math.pow(Math.pow(Math.abs(a), q) + Math.pow(Math.abs(b), q), 1 / q); };

// ---------------------------------------------------------------- ŞERİT
/** Bir şeridin eğri fonksiyonları; genlik: kıvrımın mm'si */
function serit(S, A, i, genlik) {
  const L = S.boy, a = S.burgu > 1 ? 0.12 : 0.19, dalga = clamp(L / 430, 0.95, 1.8), faz = 0.35 + i * 0.62, yon = i % 2 ? -1 : 1;
  const uc = (t) => yum(Math.min(t, 1 - t) / 0.3);
  // Uçtaki genişlik: şerit askı ayağının üstünde ondan geniş kalır, ayak yandan görünmez
  const ua = uc(a * 0.7), e = clamp(((2 * AYAK_R + 8) / S.gen - ua) / (1 - ua), 0.42, 0.88);
  const f = {
    L, i, askiT: [a * 0.7, 1 - a * 0.7],
    w: (t) => S.gen * (e + (1 - e) * uc(t)),
    T: (t) => A.T * (0.86 + 0.14 * uc(t)),
    fi: (t) => yon * Math.PI * S.burgu * yum((t - a) / (1 - 2 * a)),
    x: (t) => genlik * Math.sin(TAU * dalga * t + faz),
  };
  f.y = (t) => A.gap + destek((f.w(t) / 2) * Math.sin(f.fi(t)), (f.T(t) / 2) * Math.cos(f.fi(t)));
  f.ex = (t) => destek((f.w(t) / 2) * Math.cos(f.fi(t)), (f.T(t) / 2) * Math.sin(f.fi(t)));
  f.denge = dengeOlcer(f, A.gap);
  /** z'deki kesit: noktalar [x, y, z] */
  f.kesit = (z) => {
    const t = z / L, u = Math.min(z, L - z), k = u < 5 ? 0.72 + 0.28 * Math.sqrt(1 - (1 - u / 5) ** 2) : 1; // uçlar yuvarlak
    const c = Math.cos(f.fi(t)), s = Math.sin(f.fi(t)), w = (f.w(t) / 2) * (u < 5 ? 1 - (1 - k) * 0.35 : 1), h = (f.T(t) / 2) * k, x = f.x(t), y = f.y(t);
    return BIRIM.map(([p, q]) => [x + p * w * c - q * h * s, y + p * w * s + q * h * c, z]);
  };
  return f;
}
/** En dik sarkma (düşeyden derece): iki yönde de, çünkü parça ters de basılabilir */
function enEgim(f) {
  const n = Math.round(f.L / 6);
  let en = 0, o = f.kesit(6);
  for (let i = 1; i < n; i++) {
    const h = f.kesit(6 + ((f.L - 12) * i) / (n - 1));
    for (let j = 0; j < M; j++) {
      const j1 = (j + 1) % M, a = o[j], b = o[j1], c = h[j];
      const u = [b[0] - a[0], b[1] - a[1], 0], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const nx = u[1] * v[2], ny = -u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
      en = Math.max(en, Math.abs(nz) / Math.hypot(nx, ny, nz));
    }
    o = h;
  }
  return (Math.asin(en) * 180) / Math.PI;
}

// ---------------------------------------------------------------- BELLEK
let cop = null, MeshSinifi = null;
function copKur(G) {
  if (cop) return;
  cop = [];
  const Mo = Object.getPrototypeOf(G.M.cube([1, 1, 1])), C = Object.getPrototypeOf(G.CS.ofPolygons([[[0, 0], [1, 0], [0, 1]]]));
  for (const [sinif, adlar] of [[Mo, ["add", "subtract", "intersect", "translate", "rotate", "transform"]], [C, ["extrude", "revolve"]], [G.M, ["cube", "cylinder"]], [G.CS, ["ofPolygons"]]]) {
    for (const ad of adlar) {
      const asil = sinif[ad];
      sinif[ad] = function (...a) { const r = asil.apply(this, a); cop.push(r); return r; };
    }
  }
}
export function copSil() {
  for (const m of cop || []) if (!m.isDeleted?.()) m.delete();
  if (cop) cop.length = 0;
}
const topla = (L) => { let r = null; for (const m of L) r = r ? r.add(m) : m; return r; };

/** Şeridin z0…z1 arası, kapalı katı */
function dilimKati(G, f, z0, z1) {
  const zs = [z0];
  const ara = (a, b, d) => { const n = Math.max(1, Math.round((b - a) / d)); for (let i = 1; i <= n; i++) zs.push(a + ((b - a) * i) / n); };
  const u0 = z0 < 0.01 ? 5 : 0, u1 = z1 > f.L - 0.01 ? 5 : 0;
  if (u0) for (const u of [0.12, 0.45, 1, 1.8, 3, 5]) zs.push(z0 + u);
  ara(z0 + u0, z1 - u1, 2.6);
  if (u1) for (const u of [3, 1.8, 1, 0.45, 0.12, 0]) zs.push(z1 - u);
  const kose = [], uc = [], n = zs.length;
  for (const z of zs) for (const p of f.kesit(z)) kose.push(...p);
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < M; j++) {
    const a = i * M + j, b = i * M + ((j + 1) % M), c = b + M, d = a + M;
    uc.push(a, b, c, a, c, d);
  }
  for (const [i, ters] of [[0, true], [n - 1, false]]) {
    const m = kose.length / 3, t = zs[i] / f.L;
    kose.push(f.x(t), f.y(t), zs[i]);
    for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + ((j + 1) % M); if (ters) uc.push(m, b, a); else uc.push(m, a, b); }
  }
  const mesh = new (MeshSinifi ||= Object.getPrototypeOf(G.M.cube(1).getMesh()).constructor)({ numProp: 3, vertProperties: new Float32Array(kose), triVerts: new Uint32Array(uc) });
  const r = new G.M(mesh);
  cop.push(r);
  return r;
}

// ---------------------------------------------------------------- BÖLME
const birim3 = (a) => { const l = Math.hypot(...a); return a.map((q) => q / l); };
const carp = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Ek yerinde pimin çerçevesi: e3 şeridin gidişi, e1 genişliği, e2 kalınlığı yönünde */
function pimCerceve(f, z) {
  const t = z / f.L, e = 1 / f.L;
  const e3 = birim3([f.x(t + e) - f.x(t - e), f.y(t + e) - f.y(t - e), 2]);
  const u = [Math.cos(f.fi(t)), Math.sin(f.fi(t)), 0], n = u[0] * e3[0] + u[1] * e3[1];
  const e1 = birim3(u.map((q, i) => q - n * e3[i]));
  return { o: [f.x(t), f.y(t), z], e1, e2: carp(e3, e1), e3 };
}
/** Pim yuvasının çevresinde kalan en ince et (mm); iki yana derinlik boyunca */
function pimEti(f, zc, [kw, derin], A) {
  const C = pimCerceve(f, zc);
  let en = 1e9;
  for (let q = -3; q <= 3; q++) {    for (const [sp, sq] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1]]) {
      const p = sp * (kw / 2 + A.pay), r = sq * (PIM.kal / 2 + A.pay);
      const P = [0, 1, 2].map((e) => C.o[e] + C.e3[e] * ((q / 3) * (derin + 0.4)) + C.e1[e] * p + C.e2[e] * r);
      const t = P[2] / f.L, c1 = Math.cos(f.fi(t)), s1 = Math.sin(f.fi(t)), w = f.w(t) / 2, h = f.T(t) / 2, dx = P[0] - f.x(t), dy = P[1] - f.y(t);
      const u = Math.abs(dx * c1 + dy * s1), v = Math.abs(-dx * s1 + dy * c1);
      let m0 = -6, m1 = h;
      for (let k = 0; k < 14; k++) { const m = (m0 + m1) / 2; if (Math.pow(u / (w - m), US) + Math.pow(v / (h - m), US) <= 1) m0 = m; else m1 = m; }
      en = Math.min(en, m0);
    }
  }
  return en;
}
/** Çerçeve → 4×4 dönüşüm (sütun sütun) */
const cerceveMat = (C) => [...C.e1, 0, ...C.e2, 0, ...C.e3, 0, ...C.o, 1];
/**
 * Parçanın tabladaki devrilme payı (derece, 8 mm kenarlıkla): ağırlık merkezinden taban kenarına.
 * Döner: (z0, z1, ters, pim) → derece; ters: parça baş aşağı basılır. Pim ve ayak yuvaları ağırlıktan düşülür.
 */
function dengeOlcer(f, gap) {
  const h = 2, n = Math.round(f.L / h), T = [[0, 0, 0, 0]], taban = new Map(), bellek = new Map();
  for (let i = 0; i < n; i++) { const z = (i + 0.5) * h, t = z / f.L, a = f.w(t) * f.T(t) * 0.92 * h, o = T[i]; T.push([o[0] + a, o[1] + a * f.x(t), o[2] + a * f.y(t), o[3] + a * z]); }
  const top = (z) => T[clamp(Math.round(z / h), 0, n)];
  const kenar = (z) => {
    if (!taban.has(z)) {
      const K = f.kesit(z);
      taban.set(z, K.map((a, j) => { const b = K[(j + 1) % M], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [-dy / l, dx / l, (a[0] * dy - a[1] * dx) / l, l]; }).filter((q) => q[3] > 0.05));
    }
    return taban.get(z);
  };
  return (z0, z1, ters, [kw, derin]) => {
    const ad = z0 + "_" + z1 + ters + kw;
    if (bellek.has(ad)) return bellek.get(ad);
    const a = top(z0), q = top(z1).map((v, i) => v - a[i]); // hacim ve momentleri
    const eksi = (v, x, y, z) => { q[0] -= v; q[1] -= v * x; q[2] -= v * y; q[3] -= v * z; };
    const vp = (kw + 0.4) * (PIM.kal + 0.4) * (derin + 0.4);
    for (const [z, y] of [[z0, 1], [z1, -1]]) if (z > 0 && z < f.L) { const zc = z + (y * derin) / 2; eksi(vp, f.x(zc / f.L), f.y(zc / f.L), zc); }
    for (const t of f.askiT) if (t * f.L > z0 && t * f.L < z1) eksi((DIL.kenar + 0.3) ** 2 * (DIL.boy + 0.3), f.x(t), gap + DIL.boy / 2, t * f.L);
    const m = q[0], X = q[1] / m, Y = q[2] / m, zm = q[3] / m;
    let en = 1e9;
    for (const [nx, ny, c] of kenar(ters ? z1 : z0)) en = Math.min(en, X * nx + Y * ny + c + 8);
    const d = (Math.atan2(en, ters ? z1 - zm : zm - z0) * 180) / Math.PI;
    bellek.set(ad, d);
    return d;
  };
}
/** Uç parçanın geniş kesiti, ortadakinin dengeli yanı tablaya gelir */
const tersMi = (f, z0, z1, pim) => (z0 === 0 && z1 < f.L ? true : z1 === f.L ? false : f.denge(z0, z1, true, pim) > f.denge(z0, z1, false, pim));
/**
 * Ek yerleri: en az parça; her parça tablada en az DENGE derece paylı durur, pim yuvasının çevresinde
 * en az ET mm et kalır ve ek askı ayağından uzaktır. Eşitlikte payı en geniş olan. Olmuyorsa null.
 */
const DENGE = 6, ET = 1.4, KISA = 36, ADIM = 4;
function bol(f, olc, A) {
  const L = f.L, ASKI = f.askiT.map((t) => t * L), Z = [{ z: 0, et: 99 }];
  for (let z = KISA; z <= L - KISA; z += ADIM) {
    if (ASKI.some((h) => Math.abs(h - z) < 20)) continue; // yuva derinliği 11,4 + dil 6,2 + et
    const et = pimEti(f, z, olc, A);
    if (et >= ET) Z.push({ z, et });
  }
  Z.push({ z: L, et: 99 });
  // En kısa yol: Z[i]'ye varan en iyi bölme { say, et, d, once }
  Z[0].yol = { say: 0, et: 99, d: 99 };
  for (let i = 1; i < Z.length; i++) {
    const b = Z[i];
    for (let k = i - 1; k >= 0 && b.z - Z[k].z <= A.parca; k--) {
      const a = Z[k], y = a.yol;
      if (!y || b.z - a.z < KISA || (b.yol && y.say + 1 > b.yol.say)) continue;
      const d = f.denge(a.z, b.z, tersMi(f, a.z, b.z, olc), olc);
      if (d < DENGE) continue;
      const c = { say: y.say + 1, et: Math.min(y.et, b.et), d: Math.min(y.d, d), once: a };
      if (!b.yol || c.say < b.yol.say || Math.min(c.d, 14) + c.et > Math.min(b.yol.d, 14) + b.yol.et) b.yol = c;
    }
  }
  const son = Z[Z.length - 1];
  if (!son.yol) return null;
  const z = [];
  for (let q = son; q; q = q.yol.once) z.unshift(q.z);
  return { z, et: son.yol.et, denge: son.yol.d };
}

// ---------------------------------------------------------------- HEYKEL
/**
 * @param S { adet, boy, kivrim (0–100), burgu (0–2 yarım tur), gen }
 * Döner: seritler [{ dx, dz, f, parcalar: [{ m, z0, z1, ters }], ayaklar: [{ x, z }], m }], pim, ayak
 */
export function heykelKur(G, S, A) {
  copKur(G);
  // Kıvrım: %100 = eğimin izin verdiği en büyük genlik
  const enGenlik = Math.min(0.075 * S.boy, 58);
  let g = (enGenlik * S.kivrim) / 100;
  const dene = (q) => Math.max(...Array.from({ length: S.adet }, (_, i) => enEgim(serit(S, A, i, q))));
  let egim = dene(0);
  // Kısa boyda tam tur geniş şeridi çok eğer: genişlik eğimin izin verdiği kadar
  const istenenGen = S.gen;
  while (egim > A.egim - 2 && S.gen > 24) { S = { ...S, gen: S.gen - 1 }; egim = dene(0); }
  egim = dene(g);
  if (egim > A.egim) {
    let a = 0, b = g;
    for (let k = 0; k < 9; k++) { const m = (a + b) / 2; if (dene(m) > A.egim) b = m; else a = m; }
    g = a;
    egim = dene(g);
  }
  // Bölme: pim ölçüsü en az parça veren, eşitlikte en büyüğü. Kıvrım parçaları tablada dengesiz
  // ya da ortalama 11 cm'den kısa bırakıyorsa, dengeli bölünene kadar azar azar düzelir.
  const pimler = [[clamp(S.gen * 0.4, 12, 18), 11], [clamp(S.gen * 0.33, 10, 15), 10.5], [clamp(S.gen * 0.28, 9, 12), 10], [9, 9], [8, 8]];
  const enCok = Math.ceil(S.boy / 110);
  let F, B0, olc;
  for (;;) {
    F = Array.from({ length: S.adet }, (_, i) => serit(S, A, i, g));
    let en = Infinity;
    for (const q of pimler) {
      const b = [];
      for (const f of F) { const x = bol(f, q, A); if (!x || x.z.length - 1 > enCok) break; b.push(x); }
      const say = b.reduce((t, x) => t + x.z.length, 0);
      if (b.length === F.length && say < en) { en = say; B0 = b; olc = q; }
    }
    if (B0 || g < 0.5) break;
    g *= 0.95;
  }
  egim = dene(g);
  // Şeritler arası: aynı yükseklikte en dar yerde 9 mm; komşular yukarı aşağı kayık
  const dz = F.map((_, i) => (S.adet === 1 ? 0 : (i % 2 ? -1 : 1) * 0.03 * S.boy));
  const dx = [0];
  for (let i = 1; i < F.length; i++) {
    let en = 0;
    for (let q = 0; q <= 200; q++) {
      const z = -0.05 * S.boy + (1.1 * S.boy * q) / 200, t0 = (z - dz[i - 1]) / S.boy, t1 = (z - dz[i]) / S.boy;
      if (t0 < 0 || t0 > 1 || t1 < 0 || t1 > 1) continue;
      en = Math.max(en, F[i - 1].x(t0) + F[i - 1].ex(t0) - (F[i].x(t1) - F[i].ex(t1)) + 9);
    }
    dx.push(dx[i - 1] + en);
  }
  const orta = (dx[0] + dx[dx.length - 1]) / 2;

  const p = { kal: PIM.kal, derin: olc[1] }, pw = olc[0];
  // Pim: yatık basılır; iki yüzünde ince sıkma kaburgası
  const ince = 0.12;
  let pim = G.CS.ofPolygons([[[-pw / 2 + 0.6, -p.derin], [pw / 2 - 0.6, -p.derin], [pw / 2, -p.derin + 1.4], [pw / 2, p.derin - 1.4], [pw / 2 - 0.6, p.derin], [-pw / 2 + 0.6, p.derin], [-pw / 2, p.derin - 1.4], [-pw / 2, -p.derin + 1.4]]], "NonZero").extrude(p.kal);
  pim = topla([pim, ...[-1, 1].map((s) => G.M.cube([1, 2 * p.derin - 5, A.pay * 2 + ince]).translate([s * pw * 0.28 - 0.5, -p.derin + 2.5, p.kal - 0.01]))]);
  // Ayak: duvar yüzü tablada; vida yuvası sırtında, kare dil üstte
  const v = YUVA, dil = DIL;
  const yarik = (r, z0, z1) => topla([...[-1, 1].map((s) => G.M.cylinder(z1 - z0, r, r, 40).translate([0, (s * v.yol) / 2, z0])), G.M.cube([2 * r, v.yol, z1 - z0]).translate([-r, -v.yol / 2, z0])]);
  const kare = (k, h, z, pah) => G.M.cylinder(h, k / Math.SQRT2, (k - pah) / Math.SQRT2, 4).translate([0, 0, z]); // köşesi x ve y yönünde: baklava
  const ayak = topla([G.M.cylinder(A.gap - 1, AYAK_R, AYAK_R, 72), G.M.cylinder(1, AYAK_R, AYAK_R - 1, 72).translate([0, 0, A.gap - 1]), kare(dil.kenar, dil.boy + 0.5, A.gap - 0.5, 0.5)])
    .subtract(topla([yarik(v.boyun / 2, -1, v.dudak + 0.1), yarik(v.bas / 2, v.dudak, v.derin), G.M.cylinder(v.dudak + 1.1, v.bas / 2, v.bas / 2, 40).translate([0, -v.yol / 2, -1])]));

  let et = 99, denge = 99, enBoy = 0;
  const seritler = F.map((f, i) => {
    const B = B0[i];
    et = Math.min(et, B.et);
    const ayaklar = f.askiT.map((t) => ({ x: f.x(t), z: t * f.L }));
    // Sırttan (−y) giren baklava yuva
    const delikler = topla(ayaklar.map((q) => kare(dil.kenar + 2 * 0.15, dil.boy + 0.3 + 5, -5, 0).rotate([-90, 0, 0]).translate([q.x, A.gap, q.z])));
    const parcalar = [];
    for (let k = 0; k < B.z.length - 1; k++) {
      const z0 = B.z[k], z1 = B.z[k + 1];
      let m = dilimKati(G, f, z0, z1).subtract(delikler);
      const yuvalar = [];
      for (const [z, var_] of [[z0, k > 0], [z1, k < B.z.length - 2]]) {
        if (!var_) continue;
        const d = p.derin + 0.4, C = pimCerceve(f, z);
        yuvalar.push(G.M.cube([pw + 2 * A.pay, p.kal + 2 * A.pay, 2 * d]).translate([-pw / 2 - A.pay, -p.kal / 2 - A.pay, -d]).transform(cerceveMat(C)));
      }
      if (yuvalar.length) m = m.subtract(topla(yuvalar));
      const ters = tersMi(f, z0, z1, olc);
      denge = Math.min(denge, f.denge(z0, z1, ters, olc));
      enBoy = Math.max(enBoy, z1 - z0);
      parcalar.push({ m, z0, z1, ters });
    }
    return {
      i, dx: dx[i] - orta, dz: dz[i], parcalar, ayaklar,
      pimler: B.z.slice(1, -1).map((z) => ({ z, mat: cerceveMat(pimCerceve(f, z)) })),
    };
  });
  const eksen = F.map((f) => (t) => [f.x(t), f.y(t), t * f.L]);
  let x0 = 1e9, x1 = -1e9, y1 = 0;
  F.forEach((f, i) => { for (let q = 0; q <= 100; q++) { const t = q / 100; x0 = Math.min(x0, seritler[i].dx + f.x(t) - f.ex(t)); x1 = Math.max(x1, seritler[i].dx + f.x(t) + f.ex(t)); y1 = Math.max(y1, 2 * f.y(t) - A.gap); } });
  return {
    seritler, pim, ayak, eksen, kontur: F.map((f, i) => Array.from({ length: 61 }, (_, q) => { const t = q / 60; return [seritler[i].dx + f.x(t), seritler[i].dz + t * f.L, f.ex(t)]; })),
    olcu: { boy: S.boy + (S.adet > 1 ? 0.06 * S.boy : 0), en: x1 - x0, derin: y1, gen: S.gen, istenenGen, genlik: g, istenen: (enGenlik * S.kivrim) / 100, egim, pimEti: et, denge, enBoy, kw: pw, pimBoy: 2 * p.derin, parca: seritler.reduce((t, s) => t + s.parcalar.length, 0), pimAdet: seritler.reduce((t, s) => t + s.pimler.length, 0), ayakAdet: 2 * S.adet },
  };
}
/** Parçayı baskı duruşuna getirir: tablada, gerekiyorsa baş aşağı */
export function baskiDurusu(p) {
  const m = p.ters ? p.m.translate([0, 0, -p.z1]).rotate([180, 0, 0]) : p.m.translate([0, 0, -p.z0]);
  const b = m.boundingBox();
  return m.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2, 0]);
}

/** Kütle ve süre: 9 düzenin gerçek diliminden uyduruldu (kütle ±%2, süre ±%8); her şerit rengi ayrı tabla */
export function olcumHesap(parcalar) {
  let V = 0, Y = 0, k = 0;
  const renk = new Set();
  for (const p of parcalar) { if (p.tur === "serit") { V += p.hacim / 1000; Y += p.yuzey / 100; renk.add(p.serit); } else k += p.hacim / 1000; }
  return { kutleG: 0.1492 * V + 0.1236 * Y + 0.556 * k, sureSaat: 0.0042 * Y + 1.159 * renk.size + 0.0136 * parcalar.length };
}
