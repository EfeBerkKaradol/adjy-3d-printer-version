// Izgara dilimlerini dolduran işçi (uret.mjs çalıştırır)
import { parentPort, workerData as W } from "node:worker_threads";
const { n: [nx, ny, nz], h, o: [x0, y0, z0], modul, ek } = W, B = 4, kat = nx * ny, sayac = new Int32Array(W.sayac);
const X = W.aynasiz ? (x) => x : Math.abs;
const { alanlar } = await import(modul), F = await alanlar(W, ek), C = W.cikti.map((b) => new Float32Array(b));
for (;;) {
  const k = Atomics.add(sayac, 0, B); if (k >= nz) break; const k1 = Math.min(nz, k + B);
  F.forEach(({ f, g = 1.4, bant = 1e9 }, a) => {
    const A = C[a], esik = ((B * h * Math.sqrt(3)) / 2) * g + 1.8 * h;
    for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const c = f(X(x0 + (i + 1.5) * h), y0 + (j + 1.5) * h, z0 + (k + 1.5) * h), uzak = Math.abs(c) > Math.min(esik + (W.bant ?? 0), bant), i1 = Math.min(nx, i + B), j1 = Math.min(ny, j + B);
      for (let kk = k; kk < k1; kk++) for (let jj = j; jj < j1; jj++) { const o = kk * kat + jj * nx; for (let ii = i; ii < i1; ii++) A[o + ii] = uzak ? c : f(X(x0 + ii * h), y0 + jj * h, z0 + kk * h); }
    }
  });
}
parentPort.postMessage("bitti");
