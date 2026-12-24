/* ==========================================================================
   MASA LAMBALARI — ortak geometri (manifold-3d)

   alev-lamba ve ay-kureli-lamba kullanır. Duy ve ampul mantar-lamba'daki
   parçaların aynısı: tam dişli E14 (Ø28), iki bilezik, C35 LED mum ampul.

     duyAyagi  : duyu taşıyan boru. Baş aşağı basılır (plakası tablada),
                 kaideye çevrilip kilitlenir. Boyu, ampulün yüksekliğini verir.
     kilitErkek: oluklu halka (kaide tarafı) · kilitDisi: üç tırnak (üst parça).
                 Tırnağın iki yüzü de 45°: parça hangi yönde basılırsa basılsın
                 desteksiz çıkar.

   Birim mm, Z yukarı, kablo arkaya (+y) çıkar, ön yüz −y.
   ========================================================================== */
import { DUY, AMPUL, duyProfil } from "../mantar-lamba/src/geometri.js";
export { DUY, AMPUL, duyProfil };

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const yumusak = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const karistir = (a, b, t) => a + (b - a) * t;

/** Denetim noktalarından [[t, v], …] yumuşak (tekdüze kübik) eğri */
export function egri(n) {
  const m = n.map((_, i) => {
    if (i === 0 || i === n.length - 1) { const j = i ? i - 1 : 0; return (n[j + 1][1] - n[j][1]) / (n[j + 1][0] - n[j][0]); }
    const a = (n[i][1] - n[i - 1][1]) / (n[i][0] - n[i - 1][0]), b = (n[i + 1][1] - n[i][1]) / (n[i + 1][0] - n[i][0]);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (t) => {
    t = clamp(t, n[0][0], n[n.length - 1][0]);
    let i = 0;
    while (i < n.length - 2 && t > n[i + 1][0]) i++;
    const h = n[i + 1][0] - n[i][0], s = (t - n[i][0]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * n[i][1] + (s3 - 2 * s2 + s) * h * m[i] + (3 * s2 - 2 * s3) * n[i + 1][1] + (s3 - s2) * h * m[i + 1];
  };
}

// ---------------------------------------------------------------- BELLEK
// Ara katılar wasm belleğinde kalır; her kurulumdan sonra topluca silinir
let cop = null;
export function copKur(G) {
  if (cop) return;
  cop = [];
  const M = Object.getPrototypeOf(G.M.cube([1, 1, 1])), C = Object.getPrototypeOf(G.CS.ofPolygons([[[0, 0], [1, 0], [0, 1]]]));
  for (const [sinif, adlar] of [[M, ["add", "subtract", "intersect", "translate", "rotate", "warp", "trimByPlane", "refineToLength"]], [C, ["extrude", "revolve"]], [G.M, ["cube", "cylinder", "sphere", "levelSet", "union"]], [G.CS, ["ofPolygons"]]]) {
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

// ---------------------------------------------------------------- KATI YAPICILAR
let MeshSinifi = null;
/** Köşe ve üçgen listesinden katı */
export function agdan(G, kose, uc) {
  const mesh = new (MeshSinifi ||= Object.getPrototypeOf(G.M.cube(1).getMesh()).constructor)({ numProp: 3, vertProperties: new Float32Array(kose), triVerts: new Uint32Array(uc) });
  mesh.merge();
  const m = new G.M(mesh), r = m.translate([0, 0, 0]);
  m.delete();
  return r;
}

/** Yaprak: dış ve iç ızgara [satır z][sütun u] → [x, y, z]; dört kenarı kapalı levha */
export function levha(G, dis, ic) {
  const nv = dis.length, nu = dis[0].length, kose = [], uc = [];
  for (const g of [dis, ic]) for (const s of g) for (const p of s) kose.push(p[0], p[1], p[2]);
  const D = (i, j) => i * nu + j, I = (i, j) => nv * nu + i * nu + j;
  const dort = (a, b, c, d) => uc.push(a, b, c, a, c, d);
  for (let i = 0; i < nv - 1; i++) for (let j = 0; j < nu - 1; j++) {
    dort(D(i, j), D(i, j + 1), D(i + 1, j + 1), D(i + 1, j));
    dort(I(i, j), I(i + 1, j), I(i + 1, j + 1), I(i, j + 1));
  }
  for (let j = 0; j < nu - 1; j++) {
    dort(D(0, j), I(0, j), I(0, j + 1), D(0, j + 1));
    dort(D(nv - 1, j), D(nv - 1, j + 1), I(nv - 1, j + 1), I(nv - 1, j));
  }
  for (let i = 0; i < nv - 1; i++) {
    dort(D(i, 0), D(i + 1, 0), I(i + 1, 0), I(i, 0));
    dort(D(i, nu - 1), I(i, nu - 1), I(i + 1, nu - 1), D(i + 1, nu - 1));
  }
  return agdan(G, kose, uc);
}

/** Kapalı halkaların üst üste dizilmesiyle dolu katı (halka: saat yönünün tersine) */
export function yigin(G, halkalar) {
  const M = halkalar[0].length, N = halkalar.length, kose = [], uc = [];
  for (const h of halkalar) for (const p of h) kose.push(p[0], p[1], p[2]);
  const orta = (h) => { const c = [0, 0, 0]; for (const p of h) for (let e = 0; e < 3; e++) c[e] += p[e] / M; kose.push(...c); return kose.length / 3 - 1; };
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) {
    const j1 = (j + 1) % M, a = i * M + j, b = i * M + j1, c = (i + 1) * M + j1, d = (i + 1) * M + j;
    uc.push(a, b, c, a, c, d);
  }
  const alt = orta(halkalar[0]), ust = orta(halkalar[N - 1]);
  for (let j = 0; j < M; j++) {
    const j1 = (j + 1) % M;
    uc.push(alt, j1, j, ust, (N - 1) * M + j, (N - 1) * M + j1);
  }
  return agdan(G, kose, uc);
}

/** Birleşimden kalan kırıntı ve kapalı boşlukları atar: en büyük tek katı */
export function enBuyuk(m) {
  const l = m.decompose();
  if (l.length === 1) { l[0].delete(); return m; }
  // Yalnız kırıntı atılır; ayrık gerçek parça kalır ki ölçüm hatayı görsün
  const r = l.filter((x) => x.volume() > 100).reduce((a, x) => (a ? a.add(x) : x.translate([0, 0, 0])), null);
  l.forEach((x) => x.delete());
  return r || m;
}

export const donel = (G, pts, n = 128, aci = 360) => G.CS.ofPolygons([pts], "NonZero").revolve(n, aci);

// ---------------------------------------------------------------- ÇEVİR-KİLİTLE
export const HALKA = 12; // oluklu halkanın boyu
const DON = 30; // kilitlenene kadar dönüş, derece
const KILIT = [90, 210, 330];
const DIS = 2; // tırnağın çıkıntısı
const pay_ = (A) => A.pay + 0.05;

/** Üst parçanın iç yüzündeki üç tırnak (montaj çerçevesi, oturma düzlemi z0). rc: iç yarıçap */
export function kilitDisi(G, rc, z0, dil = 8) {
  let t = null;
  const tir = [[rc + 0.8, 3.2], [rc - DIS, 3.2 + DIS + 0.8], [rc - DIS, 4 + DIS + 0.8], [rc + 0.8, 4 + 2 * DIS + 1.6]];
  for (const a of KILIT) {
    const b = G.CS.ofPolygons([tir.map(([r, h]) => [r, z0 + h])], "NonZero").extrude(dil).translate([0, 0, -dil / 2]).rotate([90, 0, 0]).rotate([0, 0, a]);
    t = t ? t.add(b) : b;
  }
  return t;
}

/** Alt parçadaki oluklu halka: dış yarıçap rc − pay, iç yarıçap ri. Döner: { halka, oyuk, tumsek } */
export function kilitErkek(G, A, rc, ri, z0, dil = 8) {
  const rj = rc - pay_(A), yg = rc - DIS - 0.35, ust = z0 + HALKA;
  const halka = donel(G, [[ri, z0 - 1], [rj, z0 - 1], [rj, ust - 1.2], [rj - 1.2, ust], [ri, ust]]);
  const z1 = z0 + 2.8, tavan = z0 + 4 + DIS + 0.8 + 0.25;
  const oluk = [[rj + 1, z1], [yg, z1], [yg, tavan], [rj + 1, tavan + rj + 1 - yg]];
  const giris = [[yg, z1], [rj + 1, z1], [rj + 1, ust + 1], [yg, ust + 1]];
  const yarim = (Math.asin((dil / 2 + 0.5) / (rc - DIS)) * 180) / Math.PI;
  let oyuk = null, tumsek = null;
  for (const a of KILIT) {
    const o = donel(G, giris, 128, 2 * yarim).rotate([0, 0, a - DON - yarim]).add(donel(G, oluk, 128, 2 * yarim + DON).rotate([0, 0, a - DON - yarim]));
    oyuk = oyuk ? oyuk.add(o) : o;
    // Takılma tümseği: parça kendiliğinden geri dönmez
    const ba = ((a - yarim - 2.4 * (20 / rc)) * Math.PI) / 180;
    const t = G.M.cylinder(tavan - z1 + 0.4, 0.9, 0.9, 20).translate([(yg - 0.35) * Math.cos(ba), (yg - 0.35) * Math.sin(ba), z1 - 0.1]);
    tumsek = tumsek ? tumsek.add(t) : t;
  }
  return { halka, oyuk, tumsek, rj };
}

// ---------------------------------------------------------------- DUY AYAĞI
export const PLAKA = 5;
export const AYAK = { dis: 22.5, ic: 20.2, enAz: 24 };
/** Duyun plakanın altında kalan boyu: gövde, bağlantı ucu ve kablonun dönüşü */
export const DUY_ALT = 44;

/** z0'a oturan, plakasının üstü ust'te olan boru; montaj çerçevesinde */
export function duyAyagi(G, z0, ust) {
  const L = ust - z0;
  return donel(G, [[DUY.delikR, L], [AYAK.dis - 0.6, L], [AYAK.dis, L - 0.6], [AYAK.dis, 0], [AYAK.ic, 0], [AYAK.ic, L - PLAKA], [DUY.delikR, L - PLAKA]], 128)
    .translate([0, 0, z0]).add(kilitDisi(G, AYAK.ic, z0));
}
/** Duy ayağının oturduğu oluklu halka */
export const duyKilidi = (G, A, z0) => kilitErkek(G, A, AYAK.ic, 14.9, z0);

/** Kaidenin altındaki kablo yolu: (x, y)'den arkaya, sırtı 45° çatılı oluk */
export function kabloOluk(G, Rk, x = 0, y = 0) {
  return G.CS.ofPolygons([[[-3.5, -1], [3.5, -1], [3.5, 3.4], [0, 6.9], [-3.5, 3.4]]], "NonZero").extrude(Rk + 5 - y).rotate([90, 0, 0]).rotate([0, 0, 180]).translate([x, y, 0]);
}

/** Eğri boyunca yuvarlak kanal (kablo yolu). yol: [[x, y, z], …] */
export function kanal(G, yol, r, n = 24) {
  const cik = (a, b) => a.map((v, i) => v - b[i]), birim = (a) => { const L = Math.hypot(...a) || 1; return a.map((v) => v / L); };
  const capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  return yigin(G, yol.map((p, i) => {
    const t = birim(cik(yol[Math.min(yol.length - 1, i + 1)], yol[Math.max(0, i - 1)]));
    const u = birim(capraz([0, 1, 0], t)), v = capraz(t, u);
    return Array.from({ length: n }, (_, j) => { const a = (j / n) * TAU, c = r * Math.cos(a), s = r * Math.sin(a); return [0, 1, 2].map((e) => p[e] + u[e] * c + v[e] * s); });
  }));
}

/** Kaidenin yuvarlak kenarlı dış kesiti: [r, z] listesi, dış kenardan üst yüze */
export function kaideKenar(R, H, ust = 5) {
  const p = [[0, 0], [R - 1.2, 0], [R, 1.2]];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); p.push([R - ust + ust * Math.cos(a), H - ust + ust * Math.sin(a)]); }
  return p;
}

// ---------------------------------------------------------------- ÖLÇÜM
/** Bir noktanın ampul yüzeyine uzaklığı; za: duy ağzının yüksekliği */
export function ampulUzak(x, y, z, za) {
  const r = Math.hypot(x, y);
  let en = Infinity;
  for (let i = 0; i < AMPUL.length - 1; i++) {
    const [ax, ay] = AMPUL[i], [bx, by] = AMPUL[i + 1], dx = bx - ax, dy = by - ay;
    const u = clamp(((r - ax) * dx + (z - za - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    en = Math.min(en, Math.hypot(r - ax - u * dx, z - za - ay - u * dy));
  }
  return en;
}
/** Kaide yarıçapı Rk iken devrilme açısı. p: [[gram, x, y, z], …] */
export function dengeHesap(p, Rk) {
  const m = p.reduce((t, a) => t + a[0], 0), o = (e) => p.reduce((t, a) => t + a[0] * a[e], 0) / m;
  const z = o(3), kay = Math.hypot(o(1), o(2));
  return { kutle: m, z, kay, aci: (Math.atan((Rk - 1.2 - kay) / z) * 180) / Math.PI };
}
