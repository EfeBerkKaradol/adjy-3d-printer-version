// Yüzeyi oluklardan geçen sınırlarla etiketler: ağırlıklı en kısa yol (oluk = pahalı)
import { readFileSync, writeFileSync } from "node:fs";
const [, , ad, yol] = process.argv;
const b = readFileSync(yol), nt = b.readUInt32LE(80), H = new Map(), V = [], T = [];
for (let i = 0; i < nt; i++) { const u = []; for (let k = 0; k < 3; k++) { const p = [0, 1, 2].map((a) => b.readFloatLE(84 + i * 50 + 12 + k * 12 + a * 4)), s = p.map((x) => Math.round(x * 1e4)).join(); if (!H.has(s)) { H.set(s, V.length / 3); V.push(...p); } u.push(H.get(s)); } if (new Set(u).size === 3) T.push(...u); }
const n = V.length / 3, P = Float32Array.from(V), N = new Float32Array(n * 3);
for (let i = 0; i < T.length; i += 3) { const [a, c, d] = [T[i] * 3, T[i + 1] * 3, T[i + 2] * 3], u = [0, 1, 2].map((k) => P[c + k] - P[a + k]), v = [0, 1, 2].map((k) => P[d + k] - P[a + k]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, c, d]) for (let k = 0; k < 3; k++) N[q + k] += x[k]; }
for (let i = 0; i < n; i++) { const L = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] /= L; }
// komşuluk
const say = new Uint32Array(n + 1); for (const t of T) say[t + 1] += 2; for (let i = 0; i < n; i++) say[i + 1] += say[i]; const K = new Uint32Array(say[n]), d0 = say.slice();
for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) { const a = T[i + k]; K[d0[a]++] = T[i + ((k + 1) % 3)]; K[d0[a]++] = T[i + ((k + 2) % 3)]; }
// ortalama eğrilik: + dışbükey, − oluk
let h = new Float32Array(n);
for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let q = say[i]; q < say[i + 1]; q++) { const j = K[q], d = [0, 1, 2].map((k) => P[i * 3 + k] - P[j * 3 + k]), L2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; if (L2 < 1e-10) continue; s += (2 * (d[0] * N[i * 3] + d[1] * N[i * 3 + 1] + d[2] * N[i * 3 + 2])) / L2; w++; } h[i] = w ? Math.max(-6, Math.min(6, s / w)) : 0; }
const duz = (f, t) => { for (let r = 0; r < t; r++) { const g = new Float32Array(n); for (let i = 0; i < n; i++) { let s = f[i], w = 1; for (let q = say[i]; q < say[i + 1]; q++) { s += f[K[q]]; w++; } g[i] = s / w; } f = g; } return f; };
const h2 = duz(h, 2), hG = duz(h.map((x) => Math.max(x, -1)), 14);
const { tohum, etiket, son } = (await import(`./tohum-${ad}.mjs`)).default({ P, N, h: h2, hG, n });
const mal = new Float64Array(n).fill(Infinity), E = new Int8Array(n).fill(-1), Q = [];
const it = (d, i) => { let k = Q.length; Q.push([d, i]); while (k) { const p = (k - 1) >> 1; if (Q[p][0] <= d) break; Q[k] = Q[p]; k = p; } Q[k] = [d, i]; };
const cek = () => { const r = Q[0], s = Q.pop(); if (Q.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= Q.length) break; if (c + 1 < Q.length && Q[c + 1][0] < Q[c][0]) c++; if (Q[c][0] >= s[0]) break; Q[k] = Q[c]; k = c; } Q[k] = s; } return r; };
for (const [i, e] of tohum) if (mal[i] > 0) { mal[i] = 0; E[i] = e; it(0, i); }
while (Q.length) { const [d, i] = cek(); if (d > mal[i]) continue; for (let q = say[i]; q < say[i + 1]; q++) { const j = K[q], L = Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]), o = Math.max(0, -(h2[i] + h2[j]) / 2 - 0.15), y = d + L * (1 + 60 * o); if (y < mal[j]) { mal[j] = y; E[j] = E[i]; it(y, j); } } }
son?.(E);
// küçük adacıkları ve dişli sınırı çoğunlukla düzelt
for (let r = 0; r < 6; r++) { const F = E.slice(); for (let i = 0; i < n; i++) { const s = {}; for (let q = say[i]; q < say[i + 1]; q++) s[E[K[q]]] = (s[E[K[q]]] || 0) + 1; const [e, c] = Object.entries(s).sort((x, y) => y[1] - x[1])[0]; if (c > (say[i + 1] - say[i]) * 0.55) F[i] = +e; } E.set(F); }
const R = [[139, 90, 60], [60, 35, 25], [235, 80, 150], [240, 240, 235], [200, 30, 40], [230, 170, 40], [70, 140, 200], [90, 180, 90]];
console.log(ad, n, Object.fromEntries(etiket.map((e, k) => [e, E.reduce((t, x) => t + (x === k), 0)])));
writeFileSync(`${ad}-etiket.bin`, Buffer.concat([Buffer.from(Uint32Array.of(n, T.length).buffer), Buffer.from(P.buffer), Buffer.from(Uint32Array.from(T).buffer), Buffer.from(E.buffer)])); writeFileSync(`${ad}-etiket.json`, JSON.stringify(etiket));
const bas = `ply\nformat binary_little_endian 1.0\nelement vertex ${n}\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nelement face ${T.length / 3}\nproperty list uchar int vertex_indices\nend_header\n`;
const vb = Buffer.alloc(n * 15), fb = Buffer.alloc((T.length / 3) * 13);
for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { vb.writeFloatLE(P[i * 3 + k], i * 15 + k * 4); vb[i * 15 + 12 + k] = R[E[i]]?.[k] ?? 0; } }
for (let i = 0; i < T.length / 3; i++) { fb[i * 13] = 3; for (let k = 0; k < 3; k++) fb.writeInt32LE(T[i * 3 + k], i * 13 + 1 + k * 4); }
writeFileSync(`${ad}.ply`, Buffer.concat([Buffer.from(bas), vb, fb]));
