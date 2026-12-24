/* ==========================================================================
   KENDİNDEN SULAMALI SAKSI — geometri (three'siz; tarayıcıda ve Node'da aynı)

   Parçalar (birim mm, Z yukarı, saksının ekseni z ekseni, su ağzı −Y'de):

     dis    hazneli dış saksı: dolu taban, kabartmalı duvar. Tabana yakın
            "gaga" biçimli su ağzı duvarla tek parça; hazneye duvardaki
            sivri tepeli yarıkla bağlı (birleşik kap): ağızdaki su, haznedeki
            suyla aynı düzeyde. Doldurma ağzı ve seviye göstergesi aynı yer;
            içindeki çıkıntılı çizgi en yüksek düzey.
     ic     iç saksı: dış saksının ağzındaki 45° pahlı yatağa oturur, tabanı
            suyun üstünde kalır. Tabanda hava/süzme delikleri ve gömme yuva.
     fitil  yarıklı toprak kabı: iç saksının tabanındaki yuvaya üstten
            bırakılır, suya iner. İçindeki toprak suyu yukarı çeker.
     tabla  (ayaklıysa) üç yuvalı tabla; kenarlığı saksının tabanını ve su
            ağzını sarar.
     bacak  (ayaklıysa) dışa açılan üç eş ayak; konik zıvana.

   Hepsi modeldeki duruşuyla, desteksiz basılır: sarkan her yüzey düşeyden
   en çok 45°. Dış duvar en ince yerinde ≥ 2 mm: su tutar (4 çevre).
   ========================================================================== */
export const DESENLER = ["duz", "fitil", "berberi", "elmas", "dalga"];
export const SINIR = { D: [90, 200], H: [90, 200] };
/** Ayak boyu: zeminden tablanın altına */
export const AYAK_BOY = { yok: 0, alcak: 50, yuksek: 110 };

/** Atölye ayarları (müşteriye kapalı) */
export const VARSAYILAN = {
  t: 2.2, // dış duvar, kabartmanın çukurunda
  tic: 1.4, // iç saksı duvarı
  taban: 2.6, // hazne tabanı
  pay: 0.2, // geçme payı (yarıçapta)
  hazne: 30, // en yüksek su düzeyi / saksı boyu (%)
};

/** Desene göre: kabartma yüksekliği, tabanın ağza oranı, iç yüzün kabartmayı izleme oranı */
const DESEN = {
  duz: { a: 0, koni: 0.9, k: 0 },
  fitil: { a: 2.4, koni: 0.84, k: 0.6 },
  berberi: { a: 1.6, koni: 0.84, k: 0 },
  elmas: { a: 2.8, koni: 0.78, k: 0 },
  dalga: { a: 2.6, koni: 0.8, k: 0.65 },
};
const TAU = Math.PI * 2;
const EGIM = (13 * Math.PI) / 180; // ayakların dışa açısı
const TABLA_T = 11;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const yumusak = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- ÖLÇÜLER
export function olculer(P) {
  const A = { ...VARSAYILAN, ...P.A };
  const d = DESEN[P.desen] || DESEN.fitil;
  const D = clamp(P.D, ...SINIR.D), H = clamp(P.H, ...SINIR.H), R = D / 2;
  const kab = d.a * clamp(R / 75, 0.72, 1.15);
  const Rt = R - kab - 0.8; // dış duvarın ağızdaki düz yarıçapı
  const Rb = Rt * d.koni;
  const kenar = 3.4; // iç saksının görünen bandı
  const Hd = H - kab - 1.5 - kenar; // dış saksının boyu
  const hw = clamp((A.hazne / 100) * H, 20, 70); // su derinliği
  const zSu = A.taban + hw;
  const zIc = zSu + 5; // iç saksının altı
  const rBase = (z) => Rb + (Rt - Rb) * (1 - Math.pow(1 - clamp(z / Hd, 0, 1), 1.25));
  const a = clamp(0.155 * R, 8.5, 13); // su ağzının yarı genişliği
  const hp = zSu + 9; // su ağzının üstü
  const rf = clamp(0.34 * Rb, 11.5, 25); // toprak kabının yarıçapı
  const legH = AYAK_BOY[P.ayak] ?? 0;
  return { A, d, desen: P.desen, ayak: P.ayak, D, H, R, kab, Rt, Rb, kenar, Hd, hw, zSu, zIc, rBase, a, hp, rf, legH, zSaksi: legH ? legH + TABLA_T : 0 };
}

// ---------------------------------------------------------------- KABARTMA
/** Berberi kilimi esinli kuşaklar: her biri { h: göreli yükseklik, f(x, y, W, H) → işaretli uzaklık (içeride +) } */
const ucgenDalga = (x, W) => 1 - 4 * Math.abs(((((x / W) % 1) + 1) % 1) - 0.5); // −1 … 1
const cizgi = (c) => (x, y) => c - Math.abs(y);
const baklava = (x, y, bx, by) => (1 - Math.abs(x) / bx - Math.abs(y) / by) * ((bx * by) / Math.hypot(bx, by));
const mod = (x, W) => ((((x + W / 2) % W) + W) % W) - W / 2;
const KUSAK = [
  { h: 0.32, f: cizgi(0.95) },
  { h: 1.05, f: (x, y, W, H) => { // tabandan yükselen üçgenler
    const w = W / 2, u = Math.abs(mod(x, w));
    const e = (H * 0.44 - y) * (w * 0.46) / H - u; // yan kenar
    return Math.min(e * 0.9, y + H * 0.44);
  } },
  { h: 0.32, f: cizgi(0.95) },
  { h: 1.0, f: (x, y, W, H) => 1.05 - Math.abs(y - ucgenDalga(x, W / 2) * H * 0.3) * 0.72 }, // zikzak
  { h: 0.32, f: cizgi(0.95) },
  { h: 2.5, f: (x, y, W, H) => { // iç içe baklava, aralarında yarım üçgenler
    const X = mod(x, W), bx = W * 0.47, by = H * 0.47;
    const s = baklava(X, y, bx, by);
    const halka = 1.15 - Math.abs(s - 1.15), ic = baklava(X, y, bx * 0.42, by * 0.42);
    const Y = Math.abs(y) - H * 0.5, Q = mod(x + W / 2, W);
    return Math.max(halka, ic, baklava(Q, Y, W * 0.27, H * 0.27));
  } },
  { h: 0.32, f: cizgi(0.95) },
  { h: 1.0, f: (x, y, W, H) => baklava(mod(x, W / 2), y, W * 0.2, H * 0.42) }, // baklava dizisi
  { h: 0.32, f: cizgi(0.95) },
  { h: 1.25, f: (x, y, W, H) => { // çift zikzak
    const z = ucgenDalga(x + W / 4, W / 2) * H * 0.2;
    return Math.max(0.95 - Math.abs(y - z - H * 0.17) * 0.76, 0.95 - Math.abs(y - z + H * 0.17) * 0.76);
  } },
  { h: 0.32, f: cizgi(0.95) },
  { h: 0.35, f: () => -9 },
];
const KUSAK_T = KUSAK.reduce((t, k) => t + k.h, 0);

/** Kabartma yüksekliği d(φ, z) ve ızgarası */
function kabartma(o, kaba) {
  const { desen, kab, rBase, Hd, a, hp } = o;
  const q = kaba ? 2 : 1; // sürüklerken seyrek ızgara
  const Rm = rBase(Hd * 0.55);
  // Su ağzının çevresinde kabartma 45° ile söner
  const maske = (f, z) => {
    let u = f + Math.PI / 2;
    u -= TAU * Math.round(u / TAU);
    const yan = (Math.abs(u) * rBase(z) - (a * 1.45 + 2.4)) / 3.2, ust = (z - hp - 1) / 3.2;
    return clamp(Math.max(yan, ust), 0, 1);
  };
  const alt = (z) => clamp((z - 2.5) / Math.max(1, kab * 1.6), 0, 1); // tabanda sıfırdan başlar
  const basamak = (n) => Array.from({ length: n + 1 }, (_, i) => (i / n) * Hd);
  if (desen === "fitil") {
    const N = Math.max(18, Math.round((TAU * Rm) / 13));
    return { M: (N * 12) / q, zler: basamak(Math.ceil(Hd / 4 / q)), d: (f, z) => {
      const u = mod((f / TAU) * N, 1) * 2; // −1 … 1
      return kab * (1 - u * u) * alt(z) * maske(f, z);
    } };
  }
  if (desen === "dalga") {
    const N = Math.max(12, Math.round((TAU * Rm) / 19));
    return { M: (N * 14) / q, zler: basamak(Math.ceil(Hd / 3 / q)), d: (f, z) => kab * (0.5 + 0.5 * Math.cos(N * f + 1.75 * Math.sin((TAU * z) / Hd + 0.4))) * alt(z) * maske(f, z) };
  }
  if (desen === "elmas") {
    const N = Math.max(12, Math.round((TAU * Rm) / 19)), w = (TAU * Rm) / N;
    const n = Math.max(3, Math.round((Hd - 2.5) / (w * 0.62)));
    // Izgara noktaları baklavanın tepesi ve köşeleri: yüzeyler tam düz çıkar
    const zler = [0, ...Array.from({ length: n + 1 }, (_, i) => 2.5 + ((Hd - 2.5) * i) / n)];
    return { M: N * 2, zler, elmas: true, d: (f, z, i, j) => (j < 1 ? 0 : (i + j) % 2 ? 0 : j === 1 ? 0 : kab * maske(f, z)) };
  }
  if (desen === "berberi") {
    const N = Math.max(10, Math.round((TAU * Rm) / 25)), W = (TAU * Rm) / N;
    const z0 = 4.5, hT = Hd - z0;
    const kusak = [];
    let z = z0;
    for (const k of KUSAK) { const h = (k.h / KUSAK_T) * hT; kusak.push({ z0: z, z1: z + h, h, f: k.f }); z += h; }
    const kenar = kab * 1.5; // yumuşak geçişte en dik yer 45°
    return { M: (N * 32) / q, zler: basamak(Math.ceil(Hd / 0.7 / q)), d: (f, zz) => {
      const k = kusak.find((q) => zz < q.z1 && zz >= q.z0);
      if (!k) return 0;
      const s = k.f((f / TAU) * N * W, zz - (k.z0 + k.z1) / 2, W, k.h);
      return kab * yumusak(s / kenar + 0.46) * maske(f, zz);
    } };
  }
  return { M: 180, zler: basamak(24), d: () => 0 };
}

// ---------------------------------------------------------------- YARDIMCILAR
/**
 * Halka dizisinden kapalı katı: ilk halkanın ortasından son halkanın ortasına
 * kesintisiz kabuk (dış yüzden yukarı, ağızdan içeri, iç yüzden aşağı).
 * Halka: { M, z, r(φ, i) }. Komşu halkaların nokta sayısı farklı olabilir.
 * elmas: eş sayılı ilk "elmas" halkada köşegen, iki çukur köşeyi birleştirir.
 */
function kabukKati(w, H, elmas = 0) {
  const v = [], t = [], bas = [], rr = [];
  for (const h of H) {
    bas.push(v.length / 3);
    for (let i = 0; i < h.M; i++) { const f = (i / h.M) * TAU, r = h.r(f, i); rr.push(r); v.push(r * Math.cos(f), r * Math.sin(f), h.z); }
  }
  for (let j = 0; j < H.length - 1; j++) {
    const na = H[j].M, nb = H[j + 1].M, A = bas[j], B = bas[j + 1];
    if (na === nb) {
      for (let i = 0; i < na; i++) {
        const k = (i + 1) % na, a = A + i, b = A + k, c = B + i, d = B + k;
        // Elmasta köşegen sabit; ötekilerde yarıçapı birbirine yakın iki köşeyi bağlar (eğik kabartma kenarı tırtıklanmaz)
        if (j < elmas ? (i + j) % 2 === 0 : Math.abs(rr[b] - rr[c]) < Math.abs(rr[a] - rr[d]) - 1e-4) t.push(a, b, c, b, d, c); else t.push(a, b, d, a, d, c);
      }
      continue;
    }
    for (let i = 0, k = 0; i < na || k < nb;) {
      if (k >= nb || (i < na && (i + 1) * nb <= (k + 1) * na)) { t.push(A + i, A + ((i + 1) % na), B + (k % nb)); i++; } else { t.push(A + (i % na), B + ((k + 1) % nb), B + k); k++; }
    }
  }
  const uc = [[0, 1], [H.length - 1, -1]];
  for (const [j, yon] of uc) {
    const m = v.length / 3;
    v.push(0, 0, H[j].z);
    for (let i = 0; i < H[j].M; i++) { const a = bas[j] + i, b = bas[j] + ((i + 1) % H[j].M); if (yon > 0) t.push(m, b, a); else t.push(m, a, b); }
  }
  return new w.Manifold(new w.Mesh({ numProp: 3, vertProperties: new Float32Array(v), triVerts: new Uint32Array(t) }));
}

/** Eş nokta sayılı kesitler arası düz örgü; uçlar üçgenlenerek kapanır. Kesit: { z, l: [[x, y], …] } saat yönünün tersine */
function katLoft(w, K) {
  const n = K[0].l.length, v = [], t = [];
  for (const k of K) for (const [x, y] of k.l) v.push(x, y, k.z);
  for (let j = 0; j < K.length - 1; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + ((i + 1) % n);
    t.push(a, b, b + n, a, b + n, a + n);
  }
  for (const [x, y, z] of w.triangulate([K[0].l])) t.push(x, z, y);
  const u = (K.length - 1) * n;
  for (const [x, y, z] of w.triangulate([K[K.length - 1].l])) t.push(u + x, u + y, u + z);
  return new w.Manifold(new w.Mesh({ numProp: 3, vertProperties: new Float32Array(v), triVerts: new Uint32Array(t) }));
}

/** Üçgen başına köşe normalleri (kırılma açısının altında yumuşak): { pos, nor } */
export function gorunum(man, kirilma = 38) {
  const me = man.getMesh(), np = me.numProp, vp = me.vertProperties, tv = me.triVerts;
  const nt = tv.length / 3, nv = vp.length / np;
  const fn = new Float32Array(nt * 3), pos = new Float32Array(nt * 9), nor = new Float32Array(nt * 9);
  const say = new Uint32Array(nv + 1);
  for (let i = 0; i < nt; i++) {
    for (let k = 0; k < 3; k++) {
      const a = tv[i * 3 + k];
      say[a + 1]++;
      for (let q = 0; q < 3; q++) pos[i * 9 + k * 3 + q] = vp[a * np + q];
    }
    const o = i * 9;
    const ux = pos[o + 3] - pos[o], uy = pos[o + 4] - pos[o + 1], uz = pos[o + 5] - pos[o + 2];
    const wx = pos[o + 6] - pos[o], wy = pos[o + 7] - pos[o + 1], wz = pos[o + 8] - pos[o + 2];
    fn[i * 3] = uy * wz - uz * wy; fn[i * 3 + 1] = uz * wx - ux * wz; fn[i * 3 + 2] = ux * wy - uy * wx; // alan ağırlıklı
  }
  for (let i = 0; i < nv; i++) say[i + 1] += say[i];
  const yer = say.slice(), kom = new Uint32Array(nt * 3);
  for (let i = 0; i < nt * 3; i++) kom[yer[tv[i]]++] = (i / 3) | 0;
  const boy = new Float32Array(nt);
  for (let i = 0; i < nt; i++) boy[i] = Math.hypot(fn[i * 3], fn[i * 3 + 1], fn[i * 3 + 2]) || 1e-9;
  const cosK = Math.cos((kirilma * Math.PI) / 180);
  for (let i = 0; i < nt; i++) for (let k = 0; k < 3; k++) {
    const a = tv[i * 3 + k];
    let x = 0, y = 0, z = 0;
    for (let q = say[a]; q < say[a + 1]; q++) {
      const f = kom[q];
      if (fn[f * 3] * fn[i * 3] + fn[f * 3 + 1] * fn[i * 3 + 1] + fn[f * 3 + 2] * fn[i * 3 + 2] < cosK * boy[f] * boy[i]) continue;
      x += fn[f * 3]; y += fn[f * 3 + 1]; z += fn[f * 3 + 2];
    }
    const L = Math.hypot(x, y, z) || 1, o = i * 9 + k * 3;
    nor[o] = x / L; nor[o + 1] = y / L; nor[o + 2] = z / L;
  }
  return { pos, nor };
}

// ---------------------------------------------------------------- PARÇALAR
/**
 * Bütün parçaları montaj duruşunda kurar. Döner:
 *   { o: ölçüler, parca: { dis, ic, fitil, tabla?, bacak? }, su, toprak, suMl }
 * parca.* Manifold'dur (bırakılması çağırana kalır: birak(k)). Saksı
 * parçaları z = 0'da oturur; ayaklıysa montajda o.zSaksi kadar yükselir.
 */
export function saksiKur(w, P, kaba = false) {
  const o = olculer(P);
  const { A, R, Rt, Rb, Hd, H, rBase, a, hp, zSu, zIc, kab, rf } = o;
  const cop = new Set();
  const T = (x) => { cop.add(x); return x; };
  const M = w.Manifold, CS = w.CrossSection;
  const fark = (x, ...y) => y.reduce((t, k) => T(t.subtract(k)), x);
  const topla = (l) => T(M.union(l));
  const donel = (pr, n = 168) => T(T(new CS([pr], "Positive")).revolve(n));
  const daire = (r, n = 64) => T(CS.circle(r, n));
  const tasi = (m, x, y, z) => T(m.translate([x, y, z]));
  const profil = (fn, z0, z1, n) => Array.from({ length: n + 1 }, (_, i) => { const z = z0 + ((z1 - z0) * i) / n; return [fn(z), z]; });

  // ---- dış saksı
  const K = kabartma(o, kaba);
  const pah = 1.6;
  const disYuz = (f, z, i, j) => rBase(z) - (z < 1 ? 1 - z : 0) + K.d(f, z, i, j);
  const zBag = Hd - pah, kIz = o.d.k;
  // İç yüz: kabartmayı izleyen desende aynı sütunlar; ağızda ve tabanda yuvarlağa döner
  const Mi = kIz > 0 ? K.M : K.M * Math.max(1, Math.ceil(168 / K.M)) / (K.M > 500 && K.M % 3 === 0 ? 3 : 1);
  const nz = kIz > 0 ? Math.ceil((zBag - A.taban) / 4.5) : 16;
  const halkalar = K.zler.map((z, j) => ({ M: K.M, z, r: (f, i) => disYuz(f, z, i, j) }));
  halkalar.push({ M: Mi, z: Hd, r: () => Rt - A.t + pah });
  for (let i = nz; i >= 0; i--) {
    const z = A.taban + 1.2 + ((zBag - A.taban - 1.2) * i) / nz, s = kIz * yumusak((z - A.taban) / 8) * yumusak((zBag - z) / 9);
    halkalar.push({ M: Mi, z, r: s > 0 ? (f) => rBase(z) - A.t + s * K.d(f, z) : () => rBase(z) - A.t });
  }
  halkalar.push({ M: Mi, z: A.taban, r: () => rBase(A.taban) - A.t - 1.2 });
  const govde = T(kabukKati(w, halkalar, K.elmas ? K.zler.length - 1 : 0));
  // Su ağzı: tabanda dar, yukarıda dışa açılan gaga
  const w0 = A.t, fil = a * 0.45, kc = (z) => rBase(z) + a * (0.12 + 0.62 * (z / hp)); // halkanın merkezi, dışa yatar
  /** ek: halkanın dışa payı; yanlar duvara çeyrek daireyle karışır (kol) ya da düz iner */
  const agiz = (ek, kol, z0, z1) => katLoft(w, Array.from({ length: 13 }, (_, j) => {
    const z = z0 + ((z1 - z0) * j) / 12, u = z / hp, r = a * (0.86 + 0.14 * u) + ek, c = kc(z), l = [];
    for (let i = 0; i <= 32; i++) { const f = -(i / 32) * Math.PI; l.push([r * Math.cos(f), -c + r * Math.sin(f)]); } // öndeki yarım daire, sağdan sola
    const b = r + (kol ? fil : 0), y = -Math.sqrt(rBase(z) ** 2 - b * b) + (kol ? 0.35 : 3);
    const yan = (s) => (kol ? Array.from({ length: 9 }, (_, i) => { const t = ((i + 1) / 9) * (Math.PI / 2); return [s * (r + fil * (1 - Math.cos(t))), y - fil + fil * Math.sin(t)]; }) : [[s * r, y]]);
    l.push(...yan(-1), ...yan(1).reverse());
    return { z, l: l.reverse() };
  }));
  const n0 = 24;
  const icDolu = (kay, ust) => donel([[0, -1], [rBase(0) + kay, -1], ...profil((z) => rBase(z) + kay, 0, ust, n0), [0, ust]]);
  const gagaDis = fark(T(agiz(w0, true, 0, hp)), icDolu(-A.t * 0.5, hp + 2));
  const gagaIc = fark(T(agiz(0, false, A.taban, hp + 0.5)), icDolu(0.12, hp + 2)); // duvara 0,12 mm kala: kıymık kalmaz
  const yw = clamp(a * 0.42, 4, 6);
  const yarik = T(T(T(new CS([[[-yw, A.taban], [yw, A.taban], [yw, zSu + 1], [0, zSu + 1 + yw], [-yw, zSu + 1]]], "Positive")).extrude(rBase(zSu) + a * 0.5 - (Rb - 14))).rotate([90, 0, 0]));
  const yarikY = tasi(yarik, 0, -(Rb - 14), 0);
  // En yüksek su çizgisi: ağzın içinde 0,9 mm çıkıntı, altı 45°
  const kesit = T(gagaIc.slice(zSu - 0.9)), kb = kesit.bounds();
  const mx = 0, my = (kb.min[1] + kb.max[1]) / 2, gy = kb.max[1] - kb.min[1], gx = kb.max[0] - kb.min[0];
  const orta = T(kesit.translate([-mx, -my]));
  const s2 = [1 - 1.8 / gx, 1 - 1.8 / gy];
  const huni = T(orta.extrude(0.9, 0, 0, s2)), dik = T(T(orta.scale(s2)).extrude(0.7));
  const cizgiBos = topla([tasi(huni, mx, my, zSu - 0.9), tasi(dik, mx, my, zSu - 0.01)]);
  const dilimAg = tasi(T(T(kesit.offset(0.5, "Round", 2, 32)).extrude(1.5)), 0, 0, zSu - 0.89); // duvara 0,5 mm gömülü
  const cizgiKati = fark(dilimAg, cizgiBos, yarikY);
  const gaga = topla([fark(gagaDis, gagaIc, yarikY), cizgiKati]);
  const dis = topla([fark(govde, yarikY), gaga]).simplify(kaba ? 0.03 : 0.008);

  // ---- iç saksı
  const g = 1.8, tf = 2;
  const icR = (z) => rBase(z) - A.t - g;
  const zc = Hd - (A.t - pah + g + 0.05); // konik oturma yüzeyi: ağız pahına 0,05 mm kala
  const rTop = icR(zc), zR = zc + (R - rTop);
  const ic1 = [[0, zIc], [icR(zIc) - 1, zIc], ...profil(icR, zIc + 1, zc, 22), [R, zR], [R, H - 0.7], [R - 0.7, H]];
  const rK = R - 2.4, kay = A.tic * 1.12;
  const ic2 = [[rK + 0.5, H], [rK, H - 0.5], [rK, zR + 0.4], [rTop - A.tic, zR + 0.4 - (rK - rTop + A.tic)]];
  const icIn = profil((z) => icR(z) - kay, zIc + tf + 1.4, Math.min(ic2[3][1] - 1, zc - 1), 20).reverse();
  let ic = donel([...ic1, ...ic2, ...icIn, [icR(zIc) - kay - 1.4, zIc + tf], [0, zIc + tf]]);
  const rh = rf + A.pay; // gömme yuva: üste doğru açılır
  const yuva = donel([[0, zIc - 1], [rh, zIc - 1], [rh, zIc], [rh + tf, zIc + tf], [rh + tf, zIc + tf + 1], [0, zIc + tf + 1]], 96);
  const delikler = [];
  const rd = (rf + tf + icR(zIc)) / 2 + 0.5, nd = Math.max(6, Math.round((TAU * rd) / 26));
  for (let i = 0; i < nd; i++) {
    const f = ((i + 0.5) / nd) * TAU;
    delikler.push(tasi(T(M.cylinder(tf + 2, 1.6, 1.6, 20)), rd * Math.cos(f), rd * Math.sin(f), zIc - 1));
  }
  ic = fark(ic, yuva, topla(delikler)).translate([0, 0, 0]);

  // ---- toprak kabı (fitil)
  const zf = A.taban + 2.2, tk = 1.5, rf0 = rf * 0.88;
  let fitil = donel([[0, zf], [rf0 - 0.8, zf], [rf0, zf + 0.8], [rf, zIc], [rf + tf, zIc + tf], [rf + tf - tk * 1.3, zIc + tf], [rf - tk, zIc + 0.5], [rf0 - tk, zf + tk], [0, zf + tk]], 96);
  const nk = Math.max(8, Math.round((TAU * rf) / 8.5)), yG = 1.15;
  const zy0 = zf + tk + 1.2, zy1 = zIc - 2.6;
  const yarikK = T(T(T(new CS([[[0, zy0], [yG, zy0 + yG], [yG, zy1 - yG], [0, zy1], [-yG, zy1 - yG], [-yG, zy0 + yG]]], "Positive")).extrude(rf + 2)).rotate([90, 0, 0]));
  const yariklar = Array.from({ length: nk }, (_, i) => T(yarikK.rotate([0, 0, (i / nk) * 360])));
  const altDelik = Array.from({ length: 5 }, (_, i) => tasi(T(M.cylinder(tk + 2, 1.3, 1.3, 16)), rf0 * 0.52 * Math.cos((i / 5) * TAU), rf0 * 0.52 * Math.sin((i / 5) * TAU), zf - 1));
  fitil = fark(fitil, topla([...yariklar, ...altDelik])).translate([0, 0, 0]);

  // ---- ayak
  const parca = { dis, ic, fitil };
  if (o.legH) {
    const pt = 0.6; // saksı ile kenarlık arası pay
    const oturan = T(T(gagaDis.trimByPlane([0, 0, -1], -7)).project()); // ağzın ilk 7 mm'si
    const taban2 = T(T(daire(rBase(6) + kab, 180)).add(oturan));
    const ic0 = T(taban2.offset(pt, "Round", 2, 48)), dis0 = T(ic0.offset(2.6, "Round", 2, 48));
    const delikR = Math.max(6, Rb - 30);
    let tabla = topla([T(dis0.extrude(TABLA_T)), T(T(T(dis0.subtract(ic0)).extrude(5.01)).translate([0, 0, TABLA_T - 0.01]))]);
    const rs = Rb - 10.5; // yuvaların tabla altındaki merkezi
    o.rs = rs;
    const zivana = (pay, ek) => T(T(T(M.cylinder(TABLA_T + 8, 6.6 + pay, 5.7 + pay, 48)).translate([0, 0, -4 + ek])).rotate([0, (-EGIM * 180) / Math.PI, 0]));
    const yuvaD = zivana(A.pay, 0);
    const acilar = [90, 210, 330];
    const yuvalar = acilar.map((f) => T(tasi(yuvaD, rs, 0, 0).rotate([0, 0, f])));
    tabla = fark(tabla, T(M.cylinder(TABLA_T * 3, delikR, delikR, 96, true)), ...yuvalar);
    // Alt ve orta kenar pahı yerine: tablanın alt köşesi 0,8 mm
    parca.tabla = tabla.translate([0, 0, 0]);
    // Ayak: modeldeki eğik duruşuyla basılır, tabanı yere düz
    const L = o.legH, uz = L / Math.cos(EGIM) + 12;
    const govdeB = T(T(T(M.cylinder(uz, 7.2, 10.6, 64)).translate([0, 0, -uz + 6])).rotate([0, (-EGIM * 180) / Math.PI, 0]));
    const kes = T(T(govdeB.trimByPlane([0, 0, -1], 0)).trimByPlane([0, 0, 1], -L));
    const zv = T(T(zivana(0, 0).trimByPlane([0, 0, 1], -1)).trimByPlane([0, 0, -1], -(TABLA_T - 0.6)));
    parca.bacak = T(topla([kes, zv]).translate([rs, 0, L])).rotate([0, 0, 0]); // +X yönünde; z = 0 yer
    o.acilar = acilar;
    o.ayakR = rs + L * Math.tan(EGIM) + 7;
  }

  // ---- su ve toprak (önizleme; basılmaz)
  const suIc = donel([[0, A.taban], [rBase(A.taban) - A.t - 1.2, A.taban], ...profil((z) => rBase(z) - A.t, A.taban + 1.2, zSu + 1, 12), [0, zSu + 1]], 120);
  const topUst = H - 13;
  const toprakP = donel([[0, zf + tk + 0.05], [rf0 - tk - 0.05, zf + tk + 0.05], [rf - tk - 0.05, zIc + 0.5], [rf + tf - tk * 1.3 - 0.05, zIc + tf + 0.05], [icR(zIc) - kay - 1.5, zIc + tf + 0.05],
    ...profil((z) => Math.min(icR(z) - kay - 0.05, rK), zIc + tf + 1.5, topUst, 16), [Rt * 0.5, topUst + 2.5], [0, topUst + 3.2]], 96);
  const kapDolu = donel([[0, zf], [rf0 - 0.8, zf], [rf0, zf + 0.8], [rf, zIc], [0, zIc]], 96);
  const suK = fark(T(topla([suIc, gagaIc, yarikY]).trimByPlane([0, 0, -1], -zSu)), kapDolu);
  const suMl = suK.volume() / 1000;
  const sonuc = { o, parca, su: suK.translate([0, 0, 0]), toprak: toprakP.translate([0, 0, 0]), suMl };
  const tut = new Set([...Object.values(parca), sonuc.su, sonuc.toprak]);
  // Tembel değerlendirme: ara katılar bırakılmadan önce sonuçlar hesaplansın
  for (const k of tut) k?.numTri();
  for (const x of cop) if (!tut.has(x)) x.delete?.();
  return sonuc;
}

/** Sonuçtaki katıları bellekten bırakır */
export function birak(k) {
  if (!k) return;
  for (const x of [...Object.values(k.parca), k.su, k.toprak]) x?.delete?.();
}
