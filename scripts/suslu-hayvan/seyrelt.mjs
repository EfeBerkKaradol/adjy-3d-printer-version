/* Kapalı ağı seyreltir: dörtlü (quadric) hata ölçütlü kenar çökertme. Bağ koşulu denetlendiğinden ağ
   manifold kalır. seyrelt(Float32Array köşe, Uint32Array üçgen, hedef üçgen sayısı) → { v, t } */
export function seyrelt(v, t, hedef) {
  const nv = v.length / 3; let nt = t.length / 3; const P = Float64Array.from(v), Q = new Float64Array(nv * 10), T = Uint32Array.from(t), sil = new Uint8Array(nt), kir = new Uint8Array(nt), E = new Float32Array(nt * 4), S = new Uint32Array(nv), C = new Uint32Array(nv), N = new Float32Array(nt * 3); let R, son = 0, canli = nt;
  const normal = (a, b, c) => { a *= 3; b *= 3; c *= 3; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = Math.sqrt(x * x + y * y + z * z) || 1; return [x / l, y / l, z / l]; };
  for (let i = 0; i < nt; i++) { const [x, y, z] = normal(T[i * 3], T[i * 3 + 1], T[i * 3 + 2]), a = T[i * 3] * 3, d = -(x * P[a] + y * P[a + 1] + z * P[a + 2]), q = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d]; N.set([x, y, z], i * 3); for (let e = 0; e < 3; e++) { const o = T[i * 3 + e] * 10; for (let k = 0; k < 10; k++) Q[o + k] += q[k]; } }
  const s = new Float64Array(10), p = [0, 0, 0], hata = (x, y, z) => s[0] * x * x + 2 * s[1] * x * y + 2 * s[2] * x * z + 2 * s[3] * x + s[4] * y * y + 2 * s[5] * y * z + 2 * s[6] * y + s[7] * z * z + 2 * s[8] * z + s[9];
  const bedel = (a, b) => {
    for (let k = 0; k < 10; k++) s[k] = Q[a * 10 + k] + Q[b * 10 + k]; a *= 3; b *= 3; const L = (P[a] - P[b]) ** 2 + (P[a + 1] - P[b + 1]) ** 2 + (P[a + 2] - P[b + 2]) ** 2, D = s[0] * (s[4] * s[7] - s[5] * s[5]) - s[1] * (s[1] * s[7] - s[5] * s[2]) + s[2] * (s[1] * s[5] - s[4] * s[2]);
    if (Math.abs(D) > 1e-3) { const x = -(s[3] * (s[4] * s[7] - s[5] * s[5]) - s[1] * (s[6] * s[7] - s[5] * s[8]) + s[2] * (s[6] * s[5] - s[4] * s[8])) / D, y = -(s[0] * (s[6] * s[7] - s[8] * s[5]) - s[3] * (s[1] * s[7] - s[5] * s[2]) + s[2] * (s[1] * s[8] - s[6] * s[2])) / D, z = -(s[0] * (s[4] * s[8] - s[5] * s[6]) - s[1] * (s[1] * s[8] - s[6] * s[2]) + s[3] * (s[1] * s[5] - s[4] * s[2])) / D; const mx = (P[a] + P[b]) / 2, my = (P[a + 1] + P[b + 1]) / 2, mz = (P[a + 2] + P[b + 2]) / 2; if ((x - mx) ** 2 + (y - my) ** 2 + (z - mz) ** 2 < 2 * L) { p[0] = x; p[1] = y; p[2] = z; return Math.max(0, hata(x, y, z)) + L * 2e-4; } }
    let en = 1e30; for (const [x, y, z] of [[(P[a] + P[b]) / 2, (P[a + 1] + P[b + 1]) / 2, (P[a + 2] + P[b + 2]) / 2], [P[a], P[a + 1], P[a + 2]], [P[b], P[b + 1], P[b + 2]]]) { const h = hata(x, y, z); if (h < en) { en = h; p[0] = x; p[1] = y; p[2] = z; } } return Math.max(0, en) + L * 2e-4;
  };
  const olc = (i) => { let m = 1e30; for (let e = 0; e < 3; e++) { const h = bedel(T[i * 3 + e], T[i * 3 + ((e + 1) % 3)]); E[i * 4 + e] = h; if (h < m) m = h; } E[i * 4 + 3] = m; }; for (let i = 0; i < nt; i++) olc(i);
  const komsu = (a) => { const k = new Set(); for (let q = S[a]; q < S[a] + C[a]; q++) { const i = R[q]; if (sil[i]) continue; for (let e = 0; e < 3; e++) if (T[i * 3 + e] !== a) k.add(T[i * 3 + e]); } return k; };
  const doner = (a, b) => { for (let q = S[a]; q < S[a] + C[a]; q++) { const i = R[q]; if (sil[i]) continue; const e = T[i * 3] === a ? 0 : T[i * 3 + 1] === a ? 1 : 2, u = T[i * 3 + ((e + 1) % 3)], w = T[i * 3 + ((e + 2) % 3)]; if (u === b || w === b) continue; const ux = P[u * 3] - p[0], uy = P[u * 3 + 1] - p[1], uz = P[u * 3 + 2] - p[2], wx = P[w * 3] - p[0], wy = P[w * 3 + 1] - p[1], wz = P[w * 3 + 2] - p[2], l1 = Math.sqrt(ux * ux + uy * uy + uz * uz), l2 = Math.sqrt(wx * wx + wy * wy + wz * wz); if (Math.abs(ux * wx + uy * wy + uz * wz) > 0.997 * l1 * l2) return true; const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = Math.sqrt(x * x + y * y + z * z); if (x * N[i * 3] + y * N[i * 3 + 1] + z * N[i * 3 + 2] < 0.35 * l) return true; } return false; };
  for (let tur = 0; tur < 90 && canli > hedef; tur++) {
    if (tur % 4 === 0) { // sıkıştır, köşe → üçgen dizinini yenile
      let j = 0; for (let i = 0; i < nt; i++) if (!sil[i]) { if (i !== j) { T.copyWithin(j * 3, i * 3, i * 3 + 3); E.copyWithin(j * 4, i * 4, i * 4 + 4); N.copyWithin(j * 3, i * 3, i * 3 + 3); } j++; } nt = j; sil.fill(0);
      C.fill(0); for (let i = 0; i < nt * 3; i++) C[T[i]]++; let o = 0; for (let i = 0; i < nv; i++) { S[i] = o; o += C[i]; C[i] = 0; } R = new Uint32Array(o * 4); for (let i = 0; i < nt; i++) for (let e = 0; e < 3; e++) { const a = T[i * 3 + e]; R[S[a] + C[a]++] = i; } son = o;
    }
    kir.fill(0); const esik = 2e-5 * 1.3 ** tur;
    for (let i = 0; i < nt && canli > hedef; i++) {
      if (sil[i] || kir[i] || E[i * 4 + 3] > esik) continue;
      for (let e = 0; e < 3; e++) {
        if (E[i * 4 + e] > esik) continue; const a = T[i * 3 + e], b = T[i * 3 + ((e + 1) % 3)]; bedel(a, b); const A = komsu(a); let ort = 0; for (const k of komsu(b)) if (A.has(k)) ort++; if (ort !== 2 || doner(a, b) || doner(b, a) || son + C[a] + C[b] > R.length) continue;
        P[a * 3] = p[0]; P[a * 3 + 1] = p[1]; P[a * 3 + 2] = p[2]; for (let k = 0; k < 10; k++) Q[a * 10 + k] += Q[b * 10 + k]; const y = son;
        for (const c of [a, b]) for (let q = S[c]; q < S[c] + C[c]; q++) { const j = R[q]; if (sil[j]) continue; const o = j * 3, u = T[o] === a || T[o + 1] === a || T[o + 2] === a, w = T[o] === b || T[o + 1] === b || T[o + 2] === b; if (u && w) { sil[j] = 1; canli--; continue; } if (w) for (let g = 0; g < 3; g++) if (T[o + g] === b) T[o + g] = a; kir[j] = 1; N.set(normal(T[o], T[o + 1], T[o + 2]), o); olc(j); R[son++] = j; }
        S[a] = y; C[a] = son - y; C[b] = 0; break;
      }
    }
  }
  const yeni = new Int32Array(nv).fill(-1), V = [], U = []; for (let i = 0; i < nt; i++) if (!sil[i]) for (let e = 0; e < 3; e++) { const a = T[i * 3 + e]; if (yeni[a] < 0) { yeni[a] = V.length / 3; V.push(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]); } U.push(yeni[a]); }
  return { v: Float32Array.from(V), t: Uint32Array.from(U) };
}
