/* ==========================================================================
   KATI ORTAK — saf geometri yardımcıları (manifold-3d; DOM ve three yok)

   Kule kalemlik, sahneli yılbaşı topu ve taşıyıcı heykel kullanır. Node'da
   da çalışır (ölçüm betikleri). Birim mm, Z yukarı.
   ========================================================================== */
export const TAU = Math.PI * 2;
export const RAD = Math.PI / 180;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const yumusak = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const karis = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- BELLEK
// Ara katılar wasm belleğinde kalır; her kurulumdan sonra copSil() ile silinir
let cop = null, MeshSinifi = null;
export function copKur(G) {
  if (cop) return;
  cop = [];
  const M = Object.getPrototypeOf(G.M.cube([1, 1, 1])), C = Object.getPrototypeOf(G.CS.ofPolygons([[[0, 0], [1, 0], [0, 1]]]));
  MeshSinifi = Object.getPrototypeOf(G.M.cube([1, 1, 1]).getMesh()).constructor;
  for (const [sinif, adlar] of [
    [M, ["add", "subtract", "intersect", "translate", "rotate", "scale", "transform", "warp", "slice", "simplify", "trimByPlane", "mirror", "project"]],
    [C, ["extrude", "revolve", "offset", "translate", "rotate", "scale", "add", "subtract", "intersect", "simplify"]],
    [G.M, ["cube", "cylinder", "sphere", "hull", "union", "difference", "levelSet"]],
    [G.CS, ["ofPolygons", "circle", "square", "hull"]],
  ]) {
    for (const ad of adlar) {
      const asil = sinif[ad];
      if (typeof asil !== "function") continue;
      sinif[ad] = function (...a) { const r = asil.apply(this, a); if (r && r.delete) cop.push(r); return r; };
    }
  }
}
export function copSil() {
  for (const m of cop || []) if (!m.isDeleted?.()) m.delete();
  if (cop) cop.length = 0;
}
/** İçindeki katıları copSil'den korur */
export function tut(x) {
  if (!x || typeof x !== "object") return x;
  if (x.delete && x.volume) { x.numTri(); const i = cop.lastIndexOf(x); if (i >= 0) cop.splice(i, 1); }
  else if (!ArrayBuffer.isView(x)) for (const v of Object.values(x)) tut(v);
  return x;
}
export const sil = (m) => { if (!m.isDeleted?.()) m.delete(); };
const sakli = new Map();
/** Ayardan bağımsız parçalar bir kez kurulur: fn() → { …Manifold… } */
export function onbellek(anahtar, fn) {
  if (!sakli.has(anahtar)) sakli.set(anahtar, tut(fn()));
  return sakli.get(anahtar);
}

// ---------------------------------------------------------------- KATILAR
export function agdanKati(G, kose, uc) {
  const mesh = new MeshSinifi({ numProp: 3, vertProperties: Float32Array.from(kose), triVerts: Uint32Array.from(uc) });
  mesh.merge();
  const m = new G.M(mesh);
  cop.push(m);
  return m;
}
/** Alttan üste halkalar (her biri saat yönünün tersine, aynı sayıda nokta) → kapalı katı */
export function halkaKati(G, H, altOrta, ustOrta) {
  const M = H[0].length, kose = [], uc = [];
  for (const h of H) for (const q of h) kose.push(q[0], q[1], q[2]);
  for (let i = 0; i < H.length - 1; i++) for (let j = 0; j < M; j++) {
    const j1 = (j + 1) % M, a = i * M + j, b = i * M + j1, c = (i + 1) * M + j1, d = (i + 1) * M + j;
    if ((i + j) & 1) uc.push(a, b, c, a, c, d); else uc.push(a, b, d, b, c, d);
  }
  const orta = (h) => h.reduce((t, q) => [t[0] + q[0] / M, t[1] + q[1] / M, t[2] + q[2] / M], [0, 0, 0]);
  const A = altOrta || orta(H[0]), U = ustOrta || orta(H[H.length - 1]), n = kose.length / 3, s = (H.length - 1) * M;
  kose.push(...A, ...U);
  for (let j = 0; j < M; j++) { const j1 = (j + 1) % M; uc.push(n, j1, j, n + 1, s + j, s + j1); }
  return agdanKati(G, kose, uc);
}
export const kutu = (G, x0, x1, y0, y1, z0, z1) => G.M.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0]);
/** Kenarları pahlı kutu; merkez x, y; taban z = 0 */
export function pahKutu(G, w, d, h, p = 0.6, pAlt = p) {
  const n = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x = (sx * w) / 2, y = (sy * d) / 2;
    n.push([x - sx * p, y, pAlt], [x, y - sy * p, pAlt], [x - sx * p, y, h - p], [x, y - sy * p, h - p]);
    n.push([x - sx * (p + pAlt * 0.99), y - sy * (p + pAlt * 0.99) * 0.5, 0], [x - sx * (p + pAlt * 0.99) * 0.5, y - sy * (p + pAlt * 0.99), 0], [x - sx * p * 2, y - sy * p, h], [x - sx * p, y - sy * p * 2, h]);
  }
  return G.M.hull(n);
}
export const donel = (G, prof, n = 64) => G.CS.ofPolygons([prof], "NonZero").revolve(n);
export const prizma = (G, cokgen, h, z0 = 0) => G.CS.ofPolygons([cokgen], "NonZero").extrude(h).translate([0, 0, z0]);
/** x–z düzlemindeki çokgen → y boyunca kalınlık (y0 … y0 + t) */
export const levhaXZ = (G, cokgen, t, y0 = 0) => G.CS.ofPolygons([cokgen], "NonZero").extrude(t).rotate([90, 0, 0]).translate([0, y0 + t, 0]);
export const birlestir = (G, l) => (l.length === 1 ? l[0] : G.M.union(l));
/** CSG'nin bıraktığı kopuk kırıntıları atar: hacmi en büyük gövde */
export function enBuyuk(m) {
  const l = m.decompose();
  let e = l[0];
  for (const q of l) { cop.push(q); if (q.volume() > e.volume()) e = q; }
  return e;
}
/** İki nokta arası çubuk; r0, r1 uç yarıçapları, uçlar yuvarlak */
export function cubuk(G, a, b, r0, r1 = r0, n = 20) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d);
  const yat = Math.hypot(d[0], d[1]);
  return donel(G, [[0, -r0 * 0.6], [r0 * 0.7, -r0 * 0.45], [r0, 0], [r1, L], [r1 * 0.7, L + r1 * 0.45], [0, L + r1 * 0.6]], n)
    .rotate([0, Math.atan2(yat, d[2]) / RAD, Math.atan2(d[1], d[0]) / RAD]).translate(a);
}

// ---------------------------------------------------------------- SDF
/** f(x, y, z): içeride pozitif */
export function sdfKati(G, f, [mn, mx], adim) {
  return G.M.levelSet((p) => f(p[0], p[1], p[2]), { min: mn, max: mx }, adim, 0);
}
/** Yumuşak birleşim (uzaklık: içeride negatif) */
export const yBir = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const yKes = (a, b, k) => -yBir(-a, -b, k);
export const kure = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;
export function elips(x, y, z, cx, cy, cz, rx, ry, rz) {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / rx, b / ry, c / rz);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}
/** Uçları farklı kalınlıkta kapsül (düz doğrusal yarıçap) */
export function kapsul(x, y, z, a, b, r0, r1 = r0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1);
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - (r0 + (r1 - r0) * t);
}

// ---------------------------------------------------------------- RASTGELE
export function rastgele(tohum) {
  let a = (tohum * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const karma = (i, j, t = 0) => {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(t, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** 2B değer gürültüsü −1…1; nx > 0 ise x'te nx hücrede bir döner */
export function gur2(x, y, t = 0, nx = 0) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = yumusak(x - x0), fy = yumusak(y - y0);
  const s = nx ? (i) => ((i % nx) + nx) % nx : (i) => i;
  const a = karma(s(x0), y0, t), b = karma(s(x0 + 1), y0, t), c = karma(s(x0), y0 + 1, t), d = karma(s(x0 + 1), y0 + 1, t);
  return 2 * (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy) - 1;
}

// ---------------------------------------------------------------- YAZI
/** Dış hatlar (maskeden) → kabartma harfler, z0'dan h kadar */
export const harfKati = (G, donguler, h, z0 = 0) => G.CS.ofPolygons(donguler, "EvenOdd").extrude(h).translate([0, 0, z0]);

// ---------------------------------------------------------------- TABLA
/** Katıları tablaya yan yana dizer (raf düzeni), taban z = 0 */
export function tablaDiz(G, l, en = 170, ara = 4) {
  const k = l.map((m) => ({ m, b: m.boundingBox() })).sort((a, b) => (b.b.max[1] - b.b.min[1]) - (a.b.max[1] - a.b.min[1]));
  let x = 0, y = 0, sira = 0;
  const c = [];
  for (const { m, b } of k) {
    const w = b.max[0] - b.min[0], d = b.max[1] - b.min[1];
    if (x > 0 && x + w > en) { x = 0; y += sira + ara; sira = 0; }
    c.push(m.translate([x - b.min[0], y - b.min[1], -b.min[2]]));
    x += w + ara;
    sira = Math.max(sira, d);
  }
  return c;
}
export function boyut(m) {
  const b = m.boundingBox();
  return [0, 1, 2].map((i) => b.max[i] - b.min[i]);
}

// ---------------------------------------------------------------- AĞ
/** Manifold → üçgen çorbası; açısı esik°'den yumuşak kenarlarda normaller ortalanır. ince: köşe birleştirme için birden çok katı da olur */
export function agYap(m, esik = 34) {
  const M = m.getMesh(), np = M.numProp, V = M.vertProperties, T = M.triVerts, cs = Math.cos(esik * RAD);
  const n = T.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), fn = new Float32Array(n);
  // CSG'den kalan eş köşeler birleşik sayılsın
  const ana = new Uint32Array(V.length / np);
  for (let i = 0; i < ana.length; i++) ana[i] = i;
  if (M.mergeFromVert) for (let i = 0; i < M.mergeFromVert.length; i++) ana[M.mergeFromVert[i]] = M.mergeToVert[i];
  const say = new Uint32Array(ana.length + 1);
  for (let i = 0; i < n; i++) {
    const v = T[i] * np;
    pos[i * 3] = V[v]; pos[i * 3 + 1] = V[v + 1]; pos[i * 3 + 2] = V[v + 2];
    say[ana[T[i]] + 1]++;
  }
  for (let i = 1; i < say.length; i++) say[i] += say[i - 1];
  const kom = new Uint32Array(n), dolu = say.slice();
  for (let i = 0; i < n; i++) kom[dolu[ana[T[i]]]++] = (i / 3) | 0;
  for (let t = 0; t < n; t += 3) {
    const a = t * 3;
    const ux = pos[a + 3] - pos[a], uy = pos[a + 4] - pos[a + 1], uz = pos[a + 5] - pos[a + 2];
    const wx = pos[a + 6] - pos[a], wy = pos[a + 7] - pos[a + 1], wz = pos[a + 8] - pos[a + 2];
    fn[t] = uy * wz - uz * wy; fn[t + 1] = uz * wx - ux * wz; fn[t + 2] = ux * wy - uy * wx;
  }
  for (let i = 0; i < n; i++) {
    const t = ((i / 3) | 0) * 3, L0 = Math.hypot(fn[t], fn[t + 1], fn[t + 2]) || 1, k = ana[T[i]];
    let x = 0, y = 0, z = 0;
    for (let q = say[k]; q < say[k + 1]; q++) {
      const u = kom[q] * 3, L = Math.hypot(fn[u], fn[u + 1], fn[u + 2]);
      if (fn[u] * fn[t] + fn[u + 1] * fn[t + 1] + fn[u + 2] * fn[t + 2] >= cs * L * L0) { x += fn[u]; y += fn[u + 1]; z += fn[u + 2]; }
    }
    const L = Math.hypot(x, y, z) || 1;
    nor[i * 3] = x / L; nor[i * 3 + 1] = y / L; nor[i * 3 + 2] = z / L;
  }
  return { pos, nor };
}
