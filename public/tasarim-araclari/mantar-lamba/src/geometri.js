/* ==========================================================================
   MANTAR MASA LAMBASI — geometri (saf hesap; katılar manifold-3d ile)

   Üç baskı parçası, hepsi desteksiz:
     şapka : tepesi tablada, ağzı yukarıda. Duvar her yerde en çok ~50°
             sarkar; bu yüzden kubbe ve yassı şapkanın tepesi düzdür.
     gövde : baş aşağı. Üst plakası ve üç kolu tablada; duvar yukarı doğru
             genişler. Kablo içinden geçer.
     kaide : olduğu gibi. Ortasındaki halkaya gövde çevrilip kilitlenir,
             kablo altındaki oluktan arkaya çıkar.

   Duy: tam dişli E14 (gövde Ø28), iki bilezikle gövdenin 5 mm'lik üst
   plakasına sıkışır. Şapka üç kolun ucundaki yuvalara oturur; ampul,
   şapka kaldırılınca değişir.

   Birim mm, Z yukarı. "baskı" çerçevesi tablada, "montaj" çerçevesi masada.
   ========================================================================== */
export const DUY = {
  R: 14, delikR: 14.3, // gövde Ø28, delik payı 0,3
  halkaR: 19, halkaH: 4.5, // bilezikler Ø38
  agiz: 8, // duyun ağzı plakanın üstünden bu kadar yukarıda
  boy: 52,
};
/** Mum ampul C35, E14: duyun ağzından itibaren (r, z). En geniş yeri Ø37, görünen boy 78 */
export const AMPUL = [[13, 0], [13.4, 8], [15.2, 16], [17.6, 27], [18.5, 37], [17.8, 47], [15, 57], [10.5, 66], [5.5, 73], [2.2, 77], [0, 78]];

/** Atölye ayarları (müşteriye kapalı) */
export const VARSAYILAN = { t: 1.2, tg: 2.0, pay: 0.25, ampulPay: 15, egim: 1.15, aci: 20 };
export const SINIR = { D: [130, 235], boy: [180, 340], n: [12, 48] };
export const BICIMLER = ["sivri", "kubbe", "yassi", "can"];
export const YUZEYLER = ["duz", "plise", "dalga", "benek"];
export const GOVDELER = ["konik", "bogum", "bombe"];

const PLAKA = 5; // gövdenin üst plakası ve kollar
const TABAN = 9; // kaidenin tabanı
const KENAR = 17; // kaidenin kenar yüksekliği
const HALKA = 15; // kilit halkası
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const yumusak = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- ŞAPKA
const BOY_ORAN = { sivri: 0.6, kubbe: 0.67, yassi: 0.45, can: 0.62 };

/** Biçimin istenen yarıçapı, 0–1 arası; s: tepeden ağza 0–1 */
const BICIM = {
  sivri: (s) => (s < 0.86 ? 1 - Math.pow(1 - s / 0.86, 1.22) : 1 - 0.55 * (s - 0.86) ** 1.5 / 0.14 ** 0.5),
  kubbe: (s) => (s < 0.88 ? Math.sqrt(1 - (1 - s / 0.88) ** 2) : 1 - 0.5 * (s - 0.88) ** 1.6 / 0.12 ** 0.6),
  yassi: (s) => (s < 0.7 ? Math.sqrt(1 - (1 - s / 0.7) ** 2) : 1 - 0.62 * (s - 0.7) ** 1.8 / 0.3 ** 0.8),
  can: (s) => 0.66 * Math.sqrt(1 - (1 - Math.min(1, s / 0.5)) ** 2) + 0.34 * Math.pow(s, 2.4),
};

/** Dönel ana profil: [r, z] dizisi, eğim sınırlı; dibinde küçük yuvarlatma */
function anaProfil(bicim, R, H, k) {
  const n = Math.max(48, Math.round(H / 1.6));
  const r = new Float64Array(n + 1);
  const dz = H / n;
  for (let i = 0; i <= n; i++) r[i] = 7 + (R - 7) * BICIM[bicim](i / n);
  for (let i = n - 1; i >= 0; i--) r[i] = Math.max(r[i], r[i + 1] - k * dz);
  for (let i = 1; i <= n; i++) r[i] = Math.max(r[i], r[i - 1] - 0.9 * dz);
  // Eğim sınırının bıraktığı kırığı yumuşat (ortalama eğimi artırmaz)
  for (let q = 0; q < 6; q++) {
    let o = r[0];
    for (let i = 1; i < n; i++) { const y = (o + 2 * r[i] + r[i + 1]) / 4; o = r[i]; r[i] = y; }
  }
  // Tablaya basan kenar 6 mm yarıçapla yuvarlanır; ilk katman 0,2 mm'deki çapta başlar
  const rho = Math.min(6, r[0] * 0.55), egik = Math.atan2(6 * dz, r[6] - r[0]); // duvarın yatayla açısı
  const te = rho * Math.tan(egik / 2); // teğet boyu
  const p = [];
  const m0 = r[0] - te;
  for (let i = 0; i <= 7; i++) {
    const a = (egik * i) / 7, z = rho * (1 - Math.cos(a));
    if (i && z < 0.2) continue;
    p.push([m0 + (i ? rho * Math.sin(a) : Math.sqrt(2 * rho * 0.2) - 0.35), z]);
  }
  const zs = p[p.length - 1][1];
  for (let i = 1; i <= n; i++) if (i * dz > zs + 0.5 && r[i] > p[p.length - 1][0] - (i * dz > 9 ? 9 : 0)) p.push([r[i], i * dz]);
  return { p, r0: r[0] };
}

/** Yüzey dokusunun açıya göre değeri, −1…1 */
function dilimFn(yuzey, n) {
  if (yuzey === "plise") return (f) => Math.asin(0.96 * Math.cos(n * f)) / Math.asin(0.96);
  if (yuzey === "dalga") return (f) => 2 * Math.pow(Math.abs(Math.cos((n * f) / 2)), 0.9) - 1;
  return () => 0;
}

/** Benek merkezleri: yüzeyde altın açıyla, tepeden ağza; r'si profil boyunca */
function benekler(p) {
  const l = [];
  let s = 0;
  const yol = p.map((q, i) => (s += i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0));
  const top = yol[yol.length - 1];
  const satir = Math.max(3, Math.round((top - 34) / 31));
  for (let j = 0; j < satir; j++) {
    const y = 30 + ((top - 50) * j) / (satir - 1);
    const i = yol.findIndex((v) => v >= y);
    const [r, z] = p[i];
    const adet = Math.max(3, Math.round((TAU * r) / 45));
    for (let q = 0; q < adet; q++) {
      const f = ((q + (j % 2) / 2) / adet) * TAU + j * 0.4;
      l.push({ x: r * Math.cos(f), y: r * Math.sin(f), z, R: 13.5 - 4.5 * (((q * 7 + j * 3) % 5) / 4) });
    }
  }
  return l;
}

/**
 * Şapkanın ızgara yüzeyleri, baskı çerçevesinde. dis / ic / orta: [satır][açı] → [x, y, z]
 */
function sapkaIzgara(S, A) {
  const R0 = S.D / 2;
  const dilimli = S.yuzey === "plise" || S.yuzey === "dalga";
  const Agen = dilimli ? Math.min(0.062, 1.3 / S.n) : 0;
  const benek = S.yuzey === "benek" ? 1.8 : 0;
  const Rb = R0 / (1 + Agen) - benek * 0.8;
  const k = dilimli ? A.egim * 0.93 : benek ? A.egim * 0.84 : A.egim;
  const { p, r0 } = anaProfil(S.bicim, Rb, S.H, k);
  const g = dilimFn(S.yuzey, S.n);
  const lob = S.etek === "fistolu" ? (dilimli ? S.n : Math.round(S.n / 2) * 1) : 0;
  const lobBoy = lob ? clamp((0.32 * TAU * R0) / lob, 3.5, 10) : 0;
  const M = dilimli ? S.n * 8 : Math.max(benek ? 288 : 192, lob * 10);
  const B = benek ? benekler(p) : [];
  const H = S.H;
  const dis = p.map(([r, z]) => {
    const w = Agen * yumusak((r - r0 * 0.75) / (0.42 * Rb));
    const e = lobBoy * yumusak((z - H * 0.7) / (H * 0.3));
    return Array.from({ length: M }, (_, j) => {
      const f = (j / M) * TAU;
      let q = r * (1 + w * g(f)), zz = z;
      if (lob) zz += e * (Math.pow(Math.abs(Math.cos((lob * f) / 2)), 1.4) - 0.0);
      return [q * Math.cos(f), q * Math.sin(f), zz];
    });
  });
  const N = p.length;
  const son = N - 1;
  // Yüzey normali: komşu noktalardan (dışa)
  const nor = dis.map((h, i) => h.map((_, j) => {
    const a = dis[Math.max(0, i - 1)][j], b = dis[Math.min(son, i + 1)][j];
    const c = h[(j + M - 1) % M], d = h[(j + 1) % M];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
    let n3 = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]];
    if (i === son || i === 0) n3 = i === 0 ? [0, 0, -1] : [n3[0], n3[1], 0];
    const L = Math.hypot(...n3) || 1;
    return n3.map((x) => x / L);
  }));
  const kaydir = (t) => dis.map((h, i) => h.map((q, j) => q.map((x, e) => x - nor[i][j][e] * t)));
  const ic = kaydir(A.t), orta = kaydir(A.t / 2);
  if (benek) {
    dis.forEach((h, i) => h.forEach((q, j) => {
      let y = 0;
      for (const b of B) {
        const d = Math.hypot(q[0] - b.x, q[1] - b.y, q[2] - b.z);
        if (d < b.R) y = Math.max(y, benek * (1 - yumusak((d / b.R - 0.25) / 0.75)));
      }
      if (y > 0) for (let e = 0; e < 3; e++) q[e] += nor[i][j][e] * y;
    }));
  }
  const icR = ic.map((h) => {
    let m = Infinity, z = 0;
    for (const q of h) { m = Math.min(m, Math.hypot(q[0], q[1])); z += q[2]; }
    return [m, z / M];
  });
  return { dis, ic, orta, M, N, r0, icR, lobBoy, B };
}

let MeshSinifi = null;
/** Halka listesinden kapalı ağ. ic verilirse kabuk, verilmezse dolu katı */
function kabuk(G, X, ic) {
  const { M, N } = X, dis = ic ? X.dis : X.orta;
  const kose = [], uc = [];
  const ekle = (q) => { kose.push(q[0], q[1], q[2]); return kose.length / 3 - 1; };
  const halkalar = (l) => l.map((h) => h.map(ekle));
  const serit = (a, b, ters) => {
    for (let j = 0; j < M; j++) {
      const j1 = (j + 1) % M;
      if (ters) uc.push(a[j], b[j1], a[j1], a[j], b[j], b[j1]);
      else uc.push(a[j], a[j1], b[j1], a[j], b[j1], b[j]);
    }
  };
  const orta = (h) => { const c = [0, 0, 0]; for (const q of h) for (let e = 0; e < 3; e++) c[e] += q[e] / M; return ekle([0, 0, c[2]]); };
  const D = halkalar(dis);
  for (let i = 0; i < N - 1; i++) serit(D[i], D[i + 1], false);
  const alt = orta(dis[0]);
  for (let j = 0; j < M; j++) uc.push(alt, D[0][(j + 1) % M], D[0][j]);
  if (ic) {
    const I = halkalar(X.ic);
    for (let i = 0; i < N - 1; i++) serit(I[i], I[i + 1], true);
    const ust = orta(X.ic[0]);
    for (let j = 0; j < M; j++) uc.push(ust, I[0][j], I[0][(j + 1) % M]);
    serit(D[N - 1], I[N - 1], false);
  } else {
    const ust = orta(dis[N - 1]);
    for (let j = 0; j < M; j++) uc.push(ust, D[N - 1][j], D[N - 1][(j + 1) % M]);
  }
  const w = G.M;
  const mesh = new (MeshSinifi ||= Object.getPrototypeOf(w.cube(1).getMesh()).constructor)({ numProp: 3, vertProperties: new Float32Array(kose), triVerts: new Uint32Array(uc) });
  mesh.merge();
  const m = new w(mesh);
  cop.push(m);
  return m;
}

/** Ampulün iç yüzeye en kısa uzaklığı; dz: tepeden plakanın üst yüzüne */
function ampulUzak(icR, dz, t) {
  let en = Infinity;
  const L = [[0, t], ...icR];
  for (const [rb, zb] of AMPUL) {
    const z = dz - DUY.agiz - zb;
    for (let i = 0; i < L.length - 1; i++) {
      const [ax, ay] = L[i], [bx, by] = L[i + 1];
      const dx = bx - ax, dy = by - ay;
      const u = clamp(((rb - ax) * dx + (z - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      en = Math.min(en, Math.hypot(rb - ax - u * dx, z - ay - u * dy));
    }
  }
  return en;
}

const icte = (icR, z0, z1) => icR.reduce((m, [r, z]) => (z >= z0 && z <= z1 ? Math.min(m, r) : m), Infinity);

// ---------------------------------------------------------------- GÖVDE
/** Gövdenin dış profili, baskı çerçevesinde: z 0 (üst plaka) … L (kaideye oturan uç) */
function govdeProfil(bicim, L, rAlt) {
  const n = Math.max(24, Math.round(L / (bicim === "bogum" ? 2.2 : 4)));
  const r = [], ust = 22.5;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    let q;
    if (bicim === "bogum") {
      const kat = Math.max(2, Math.round(L / 36));
      q = ust + 0.5 + (rAlt - ust - 3) * t + 4.6 * Math.pow(Math.abs(Math.sin(Math.PI * kat * t)), 0.8);
    } else if (bicim === "bombe") {
      const e = 11 * Math.min(1, L / 110);
      q = ust + (rAlt - 2 - ust) * yumusak(t * 1.1) + e * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.9)), 1.3);
    } else q = ust + (rAlt - ust) * Math.pow(t, 1.25);
    r.push(q);
  }
  const dz = L / n;
  for (let i = n - 1; i >= 0; i--) r[i] = Math.max(r[i], r[i + 1] - dz);
  for (let i = 1; i <= n; i++) r[i] = Math.max(r[i], r[i - 1] - dz);
  return r.map((q, i) => [q, i * dz]);
}

// ---------------------------------------------------------------- LAMBA
// Ara katılar wasm belleğinde kalır; her kurulumdan sonra topluca silinir
let cop = null;
function copKur(G) {
  if (cop) return;
  cop = [];
  // Yöntemler gömülü sınıfın öz prototipinde: G.M.prototype sarmalayıcınınki
  const M = Object.getPrototypeOf(G.M.cube([1, 1, 1])), C = Object.getPrototypeOf(G.CS.ofPolygons([[[0, 0], [1, 0], [0, 1]]]));
  for (const [sinif, adlar] of [[M, ["add", "subtract", "intersect", "translate", "rotate"]], [C, ["extrude", "revolve"]], [G.M, ["cube", "cylinder"]], [G.CS, ["ofPolygons"]]]) {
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

/**
 * Bütün lamba. Manifold'lar bir sonraki copSil()'e kadar geçerlidir. Döner: parçalar (Manifold, baskı ve montaj), ölçüler, denge.
 * @param S { D, boy, bicim, yuzey, n, etek, govde }
 */
export function lambaKur(G, S, A) {
  copKur(G);
  // --- şapka boyu: ampul payı sağlanana kadar
  let H = S.D * BOY_ORAN[S.bicim], X, dz;
  for (let deneme = 0; deneme < 6; deneme++) {
    X = sapkaIzgara({ ...S, H }, A);
    dz = 80;
    while (ampulUzak(X.icR, dz, A.t) < A.ampulPay + 0.3 && dz < 220) dz += 0.5;
    const gerek = dz + PLAKA + 3;
    if (gerek <= H + 0.01) break;
    H = gerek + 0.2;
  }
  // Şapka uzunsa duy tepeye yakın kalır: ışık şapkanın ortasından gelir
  const ampulBosluk = ampulUzak(X.icR, dz, A.t);

  // --- kollar ve yuvalar
  const icEnAz = icte(X.icR, dz - 1.5, 1e9);
  const kolR = icEnAz - 0.9;
  const kolG = 9;
  const derin = 6.5; // kol ucunun yuvadaki boyu
  const parmak = 2.2;
  let yuva = null, oyuk = null;
  const kut = (x0, x1, y0, y1, z0, z1) => G.M.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0]);
  const kollar = [30, 150, 270]; // montajda biri arkada, önden bakınca gölgesi görünmez
  const KILIT = [90, 210, 330];
  for (const a of kollar) {
    const ri = kolR - derin;
    // Yan profil (x: yarıçap, y: z) → teğet yönünde kalınlık
    const pr = G.CS.ofPolygons([[[ri, dz - 1.6], [ri + 60, dz - 61.6], [ri + 60, dz + PLAKA], [ri, dz + PLAKA]]], "NonZero");
    const g = kolG + 2 * (parmak + A.pay);
    const blok = pr.extrude(g).translate([0, 0, -g / 2]).rotate([90, 0, 0]).rotate([0, 0, a]);
    const bos = kut(ri - 1, kolR + 0.3, -kolG / 2 - A.pay, kolG / 2 + A.pay, dz, dz + 40).rotate([0, 0, a]);
    yuva = yuva ? yuva.add(blok) : blok;
    oyuk = oyuk ? oyuk.add(bos) : bos;
  }
  const kati = kabuk(G, X, false);
  const kabukM = kabuk(G, X, true);
  const sapka = kabukM.add(yuva.subtract(oyuk).intersect(kati));

  // --- gövde
  const boyEnAz = H + X.lobBoy + KENAR + 42;
  const boy = Math.max(S.boy, boyEnAz);
  const plakaUst = boy - dz;
  const L = plakaUst - TABAN;
  const rAlt = clamp(S.D * 0.155, 27, 36);
  const P = govdeProfil(S.govde, L, rAlt);
  const kilitH = HALKA + 2;
  const rc = P.reduce((m, [r, z]) => (z >= L - kilitH ? Math.min(m, r) : m), Infinity) - 2.2;
  const yari = 96;
  const lathe = (pts, aci = 360) => G.CS.ofPolygons([pts], "NonZero").revolve(yari, aci);
  const icP = P.filter(([, z]) => z > PLAKA + 0.01 && z < L - kilitH - 3).map(([r, z]) => [Math.max(20.2, r - A.tg), z]);
  // Kilit bölümüne 45° ile geçilir
  const sonIc = icP[icP.length - 1];
  const gz = L - kilitH - Math.max(0, sonIc[0] - rc) * 1.05;
  const icProf = [[0, PLAKA], [20.2, PLAKA], ...icP.filter(([, z]) => z < gz), [rc, L - kilitH], [rc, L + 1], [0, L + 1]];
  let govde = lathe([[0, 0], ...P, [0, L]]).subtract(lathe(icProf)).subtract(G.M.cylinder(PLAKA + 2, DUY.delikR, DUY.delikR, 96).translate([0, 0, -1]));
  // Kolların ucu ağza doğru 0,5 mm pahlı: şapka kolay iner
  for (const a of kollar) {
    const kol = G.CS.ofPolygons([[[DUY.delikR + 2, -6.5], [kolR - 12, -kolG / 2], [kolR, -kolG / 2], [kolR, kolG / 2], [kolR - 12, kolG / 2], [DUY.delikR + 2, 6.5]]], "NonZero").extrude(PLAKA);
    // Şapka da gövde de montajda X ekseninde 180° döner: açılar ortak
    govde = govde.add(kol.rotate([0, 0, a]));
  }
  // Kilit tırnakları (montaj yüksekliği h → baskı z = L − h)
  const DIL = 8;
  const tir = [[rc + 0.8, 4], [rc - 2.2, 4], [rc - 2.2, 7], [rc + 0.8, 10]];
  for (const a of KILIT) {
    const t = G.CS.ofPolygons([tir.map(([r, h]) => [r, L - h])], "NonZero").extrude(DIL).translate([0, 0, -DIL / 2]).rotate([90, 0, 0]).rotate([0, 0, -a]);
    govde = govde.add(t);
  }

  // --- kaide: önce yarıçap (denge), sonra katı
  const mSapka = (sapka.volume() / 1000) * 1.24, mGovde = (govde.volume() / 1000) * 1.24;
  const kutle = (Rk) => 0.00124 * 0.42 * Math.PI * Rk * Rk * (TABAN + 2.4);
  const agirlik = (Rk) => {
    const p = [[mSapka, boy - H * 0.55], [mGovde, TABAN + L * 0.52], [kutle(Rk), 6], [32, plakaUst + DUY.agiz + 36], [38, plakaUst - 14], [12, plakaUst / 2]];
    const m = p.reduce((t, [a]) => t + a, 0);
    return { kutle: m, z: p.reduce((t, [a, z]) => t + a * z, 0) / m };
  };
  let Rk = clamp(S.D * 0.335, rc + 22, 95);
  while (Rk < 105 && (Math.atan((Rk - 1.2) / agirlik(Rk).z) * 180) / Math.PI < A.aci) Rk += 1;
  const denge = agirlik(Rk);
  denge.aci = (Math.atan((Rk - 1.2) / denge.z) * 180) / Math.PI;

  const rj = rc - A.pay - 0.05;
  const kesit = [[0, 0], [Rk - 1.4, 0], [Rk, 1.4], [Rk + 0.0, KENAR - 2.2], [Rk - 0.6, KENAR - 0.7], [Rk - 2, KENAR], [Rk - 3.4, KENAR - 0.7], [Rk - 4.2, KENAR - 2.4],
    [Rk - 5.4, TABAN + 3.4], [Rk - 7.2, TABAN + 1.1], [Rk - 10, TABAN], [rj, TABAN], [rj, TABAN + HALKA - 1], [rj - 1, TABAN + HALKA], [rj - 5, TABAN + HALKA], [rj - 5, TABAN], [0, TABAN]];
  let kaide = lathe(kesit);
  // Çevir-kilitle yuvaları: giriş dik, oluk 34° döner; tavanı 45°
  const yg = rc - 2.2 - 0.35;
  const oluk = [[rj + 1, TABAN + 3.6], [yg, TABAN + 3.6], [yg, TABAN + 7.4 - 0.35 + 0.05], [rj + 1, TABAN + 7.1 + (rj + 1 - yg)]];
  const giris = [[yg, TABAN + 3.6], [rj + 1, TABAN + 3.6], [rj + 1, TABAN + HALKA + 1], [yg, TABAN + HALKA + 1]];
  const DON = 34;
  const yarim = (Math.asin((DIL / 2 + 0.5) / (rc - 2.2)) * 180) / Math.PI;
  for (const a of KILIT) {
    kaide = kaide.subtract(lathe(giris, 2 * yarim).rotate([0, 0, a - DON - yarim]));
    kaide = kaide.subtract(lathe(oluk, 2 * yarim + DON).rotate([0, 0, a - DON - yarim]));
    // Takılma tümseği: gövde kendiliğinden geri dönmez
    const ba = ((a - yarim - 2.2) * Math.PI) / 180;
    kaide = kaide.add(G.M.cylinder(3.6, 0.9, 0.9, 20).translate([(yg - 0.35) * Math.cos(ba), (yg - 0.35) * Math.sin(ba), TABAN + 3.5]));
  }
  // Kablo: ortadaki delik ve alttaki, sırtı 45° çatılı oluk (arkaya)
  kaide = kaide.subtract(G.M.cylinder(TABAN + 2, 8, 8, 48).translate([0, 0, -1]));
  const cati = G.CS.ofPolygons([[[-3.5, -1], [3.5, -1], [3.5, 3.4], [0, 6.9], [-3.5, 3.4]]], "NonZero").extrude(Rk + 5).rotate([90, 0, 0]).rotate([0, 0, 180]);
  kaide = kaide.subtract(cati);

  // --- montaj duruşları
  const montaj = {
    sapka: sapka.rotate([180, 0, 0]).translate([0, 0, boy]),
    govde: govde.rotate([180, 0, 0]).translate([0, 0, plakaUst]),
    kaide,
  };
  return {
    baski: { sapka, govde, kaide }, montaj,
    benekler: X.B,
    olcu: {
      D: S.D, boy, H: H + X.lobBoy, dz, plakaUst, govdeBoy: L, kaideR: Rk, kolR, ampulBosluk, r0: X.r0, rc,
      ampulZ: plakaUst + DUY.agiz, uzadi: boy > S.boy + 0.5, agiz: boy - H - X.lobBoy,
    },
    denge, kutle: { sapka: mSapka, govde: mGovde, kaide: kutle(Rk) },
  };
}

/**
 * Filament (g) ve süre (sa). Anycubic Slicer Next, Kobra S1, 0,2 mm ile
 * dilimlenen 7 lambanın 22 parçasına oturtuldu (sapma en çok ~%10).
 * h: parça hacimleri, mm³
 */
export function olcumHesap(h, o, S) {
  const g = (x) => x * 0.00124;
  const sapka = g(h.sapka) * 0.92, govde = g(h.govde) * 0.8, kaide = g(h.kaide) * 0.4 + 4;
  const yavas = S.yuzey === "plise" || S.yuzey === "dalga" ? 60 : S.yuzey === "benek" ? 20 : 0;
  const sn = sapka * (76 + yavas) + 1900 + govde * 30 + o.govdeBoy * 31.4 + 504 + kaide * 71 + 600;
  return { kutleG: sapka + govde + kaide, sureSaat: sn / 3600, sapka, govde, kaide };
}

/** Duyun ve bileziklerinin dönel kesiti (r, z), montaj. Basılmaz. */
export function duyProfil(plakaUst) {
  const u = plakaUst, a = plakaUst - PLAKA;
  return {
    govde: [[11.5, u + DUY.agiz - 4], [11.5, u + DUY.agiz], [DUY.R - 0.6, u + DUY.agiz], [DUY.R, u + DUY.agiz - 0.6], [DUY.R, a - 12], [12.5, a - 14], [12.5, a - 32], [9, a - 38], [4, a - 39], [0, a - 39]],
    ust: [[DUY.R, u], [DUY.halkaR - 0.7, u], [DUY.halkaR, u + 0.7], [DUY.halkaR, u + DUY.halkaH - 0.7], [DUY.halkaR - 0.7, u + DUY.halkaH], [DUY.R, u + DUY.halkaH]],
    alt: [[DUY.R, a - DUY.halkaH], [DUY.halkaR - 0.7, a - DUY.halkaH], [DUY.halkaR, a - DUY.halkaH + 0.7], [DUY.halkaR, a - 0.7], [DUY.halkaR - 0.7, a], [DUY.R, a]],
  };
}
