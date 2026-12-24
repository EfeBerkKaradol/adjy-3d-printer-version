/* ==========================================================================
   DUVAR ÜRÜNLERİ — ağ ve işçi yardımcıları (three yok: Web Worker'da çalışır)

   agDizi     : Manifold → konum + normal dizileri; 34°'den yumuşak kenarlar
                ortalanır, keskin kenar keskin kalır.
   isciBaslat : aynı modül hem işçi hem yedek. İşçide yalnız en son istek
                kurulur; aradaki istekler atlanır.
   ========================================================================== */
/** Manifold → { pos, nor } (üçgen çorbası, 9 sayı/üçgen) */
export function agDizi(m) {
  const M = m.getMesh(), np = M.numProp, V = M.vertProperties, T = M.triVerts;
  const n = T.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), fn = new Float32Array(n);
  const say = new Uint32Array(V.length / np + 1);
  for (let i = 0; i < n; i++) {
    const v = T[i] * np;
    pos[i * 3] = V[v]; pos[i * 3 + 1] = V[v + 1]; pos[i * 3 + 2] = V[v + 2];
    say[T[i] + 1]++;
  }
  for (let i = 1; i < say.length; i++) say[i] += say[i - 1];
  const kom = new Uint32Array(n), dolu = say.slice();
  for (let i = 0; i < n; i++) kom[dolu[T[i]]++] = (i / 3) | 0;
  for (let t = 0; t < n; t += 3) {
    const a = t * 3;
    const ux = pos[a + 3] - pos[a], uy = pos[a + 4] - pos[a + 1], uz = pos[a + 5] - pos[a + 2];
    const wx = pos[a + 6] - pos[a], wy = pos[a + 7] - pos[a + 1], wz = pos[a + 8] - pos[a + 2];
    fn[t] = uy * wz - uz * wy; fn[t + 1] = uz * wx - ux * wz; fn[t + 2] = ux * wy - uy * wx;
  }
  for (let i = 0; i < n; i++) {
    const t = ((i / 3) | 0) * 3, L0 = Math.hypot(fn[t], fn[t + 1], fn[t + 2]) || 1;
    let x = 0, y = 0, z = 0;
    for (let q = say[T[i]]; q < say[T[i] + 1]; q++) {
      const u = kom[q] * 3, L = Math.hypot(fn[u], fn[u + 1], fn[u + 2]);
      if (fn[u] * fn[t] + fn[u + 1] * fn[t + 1] + fn[u + 2] * fn[t + 2] >= 0.83 * L * L0) { x += fn[u]; y += fn[u + 1]; z += fn[u + 2]; }
    }
    const L = Math.hypot(x, y, z) || 1;
    nor[i * 3] = x / L; nor[i * 3 + 1] = y / L; nor[i * 3 + 2] = z / L;
  }
  return { pos, nor };
}

const nefes = () => new Promise((r) => setTimeout(r, 0));
/**
 * İşçi iş parçacığında çalışıyorsa istekleri dinler.
 * kur(istek, ara, devam) → sonuç | null; ara(x): ara sonuç (taslak) gönderir,
 * await devam(): daha yeni istek geldiyse false döner.
 */
export function isciBaslat(kur) {
  if (typeof document !== "undefined") return;
  let bekleyen = null, mesgul = false;
  const aktar = (x) => (x.parcalar || []).flatMap((p) => [p.pos.buffer, p.nor.buffer]);
  const don = async () => {
    mesgul = true;
    while (bekleyen) {
      const m = bekleyen;
      bekleyen = null;
      try {
        const r = await kur(m, (x) => self.postMessage({ no: m.no, taslak: true, ...x }, aktar(x)), async () => { await nefes(); return !bekleyen; });
        if (r) self.postMessage({ no: m.no, ...r }, aktar(r));
      } catch (h) {
        self.postMessage({ no: m.no, hata: String(h?.message || h) });
      }
      await nefes();
    }
    mesgul = false;
  };
  self.onmessage = (e) => { bekleyen = e.data; if (!mesgul) don(); };
}
