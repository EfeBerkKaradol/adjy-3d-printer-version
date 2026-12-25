/* ==========================================================================
   YONTU ARAÇLARI — Web Worker gövdesi (ejderha-lamba, ejderha-telefon-standi)

   isciBaslat(kur, copSil): kur(G, S, A) → { baski, montaj, hacim, adet, olcu }.
   Aynı paketleme ana iş parçacığında da kullanılır (Worker yoksa ya da
   atölye bir STL'i model hazır olmadan isterse).
   ========================================================================== */
import { geoHazir, G } from "./geo.js";

/** Manifold ya da ham ağ → { pos, nor, idx? }; keskin kenarlar köşeli, organik yüzey yumuşak kalır */
export function agPaketi(m) {
  if (!m.getMesh) {
    const { pos, idx } = m, nor = new Float32Array(pos.length);
    let alan = 0;
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      alan += Math.hypot(x, y, z) / 2;
      // Tabladaki düz kesik yan yüzlere bulaşmasın: düz yüzün katkısı küçük tutulur
      const w = pos[a + 2] === pos[b + 2] && pos[b + 2] === pos[c + 2] && z < 0 ? 0.02 : 1;
      for (const v of [a, b, c]) { nor[v] += x * w; nor[v + 1] += y * w; nor[v + 2] += z * w; }
    }
    for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
    return { pos, nor, idx, alan };
  }
  const M = m.getMesh(), np = M.numProp, V = M.vertProperties, T = M.triVerts, n = T.length, nk = V.length / np;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), fn = new Float32Array(n), say = new Uint32Array(nk + 1);
  for (let i = 0; i < n; i++) { const v = T[i] * np; pos[i * 3] = V[v]; pos[i * 3 + 1] = V[v + 1]; pos[i * 3 + 2] = V[v + 2]; say[T[i] + 1]++; }
  for (let i = 1; i < say.length; i++) say[i] += say[i - 1];
  const kom = new Uint32Array(n), dolu = say.slice();
  for (let i = 0; i < n; i++) kom[dolu[T[i]]++] = (i / 3) | 0;
  let alan = 0;
  for (let t = 0; t < n; t += 3) {
    const a = t * 3, ux = pos[a + 3] - pos[a], uy = pos[a + 4] - pos[a + 1], uz = pos[a + 5] - pos[a + 2], wx = pos[a + 6] - pos[a], wy = pos[a + 7] - pos[a + 1], wz = pos[a + 8] - pos[a + 2];
    fn[t] = uy * wz - uz * wy; fn[t + 1] = uz * wx - ux * wz; fn[t + 2] = ux * wy - uy * wx;
    alan += Math.hypot(fn[t], fn[t + 1], fn[t + 2]) / 2;
  }
  for (let i = 0; i < n; i++) {
    const t = ((i / 3) | 0) * 3, L0 = Math.hypot(fn[t], fn[t + 1], fn[t + 2]) || 1;
    let x = 0, y = 0, z = 0;
    for (let q = say[T[i]]; q < say[T[i] + 1]; q++) {
      const u = kom[q] * 3, L = Math.hypot(fn[u], fn[u + 1], fn[u + 2]);
      if (fn[u] * fn[t] + fn[u + 1] * fn[t + 1] + fn[u + 2] * fn[t + 2] >= 0.78 * L * L0) { x += fn[u]; y += fn[u + 1]; z += fn[u + 2]; }
    }
    const L = Math.hypot(x, y, z) || 1;
    nor[i * 3] = x / L; nor[i * 3 + 1] = y / L; nor[i * 3 + 2] = z / L;
  }
  return { pos, nor, idx: null, alan };
}

/** kur sonucunu aktarılabilir hâle getirir; katıları bırakır */
export function paketle(R, copSil) {
  const parca = {}, aktar = [];
  for (const [ad, m] of Object.entries(R.baski)) {
    const a = agPaketi(m);
    if (m.getMesh) { const b = m.boundingBox(); a.kutu = [...b.min, ...b.max]; }
    parca[ad] = a;
    aktar.push(a.pos.buffer, a.nor.buffer);
    if (a.idx) aktar.push(a.idx.buffer);
  }
  copSil();
  return { sonuc: { parca, montaj: R.montaj, hacim: R.hacim, adet: R.adet, olcu: R.olcu }, aktar };
}

export function isciBaslat(kur, copSil) {
  const hazir = geoHazir();
  self.onmessage = async (e) => {
    const m = e.data;
    try {
      await hazir;
      const t = performance.now(), { sonuc, aktar } = paketle(kur(G, m.S, m.A), copSil);
      self.postMessage({ no: m.no, sure: performance.now() - t, ...sonuc }, aktar);
    } catch (h) {
      copSil();
      self.postMessage({ no: m.no, hata: String((h && h.message) || h) });
    }
  };
}
