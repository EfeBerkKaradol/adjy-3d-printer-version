/* Süslü hayvanlar: özgün SDF yontu → oyma motif → tek kabuk ağ.
   node scripts/suslu-hayvan/uret.mjs <kurt|ayi|aslan|at|geyik|ceylan> <çıktı klasörü> [aralık mm] [taslak]
   taslak: yalnız gövde yontusu (motifsiz), hızlı bakış */
import { Worker } from "node:worker_threads"; import { writeFileSync } from "node:fs"; import * as Y from "../../public/tasarim-araclari/_adjy/yontu.js";
import { goruntu, bakis, dizi } from "./ciz.mjs";
const [, , ad, cikti, hs = "0.45", kip = "tam", gor] = process.argv, h = +hs, H = await import(`./yontma/${ad}.mjs`), t0 = Date.now(), sure = () => ((Date.now() - t0) / 1e3).toFixed(1) + " sn";
const yakin = kip === "yuz", { c: YC, en: YE } = H.yuz, KU = yakin ? { x: YE / 2, y: [H.kutu.y[0], YC[1] + YE * 0.35], z: [YC[2] - YE / 2, H.kutu.z] } : { ...H.kutu, z: [0, H.kutu.z] };
const PAY = 3, o = [-PAY * h, KU.y[0], KU.z[0] - PAY * h], n = [Math.ceil(KU.x / h) + PAY + 1, Math.ceil((KU.y[1] - KU.y[0]) / h), Math.ceil((KU.z[1] - KU.z[0]) / h) + PAY + 1];
export async function doldur(modul, adet, ek, bant = 0, izg = {}) {
  const sayac = new SharedArrayBuffer(4), son = Array.from({ length: adet }, () => new SharedArrayBuffer((izg.n ?? n).reduce((a, b) => a * b, 4))), W = { n, h, o, hayvan: ad, sayac, cikti: son, ek, bant, modul: new URL(modul, import.meta.url).href, ...izg };
  await Promise.all(Array.from({ length: 12 }, () => new Promise((ok, ret) => { const w = new Worker(new URL("./isci.mjs", import.meta.url), { workerData: W }); w.on("message", ok); w.on("error", ret); })));
  return son.map((b) => new Float32Array(b));
}
/** Yarım ızgara → tam (aynalı) → ağ */
export function aynala(A) {
  const [nx, ny, nz] = n, N = 2 * (nx - PAY) - 1, B = new Float32Array(N * ny * nz), s = nx - PAY - 1;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) { const a = (k * ny + j) * nx + PAY, b = (k * ny + j) * N + s; for (let i = 0; i <= s; i++) { const kenar = i === s || !j || j === ny - 1 || !k || k === nz - 1, d = kenar ? Math.max(0.01, A[a + i]) : A[a + i]; B[b + i] = d; B[b - i] = d; } }
  return { A: B, nx: N, ny, nz, x0: -s * h, y0: o[1], z0: o[2], h };
}
/** Aynasız ek parçayı (kuyruk, yana düşen yele) kendi ızgarasında kurar, tam ızgaraya katar */
export async function ekle(I) {
  if (!H.ekParca) return I; const [a, b, c, d, e, g] = H.ekKutu, { A, nx, ny, x0, y0, z0 } = I, S = (v, s) => Math.max(1, Math.round((v - s) / h)), i0 = S(a, x0), j0 = S(b, y0), k0 = S(c, z0), m = [Math.min(nx - 1, S(d, x0)) - i0, Math.min(ny - 1, S(e, y0)) - j0, Math.min(I.nz - 1, S(g, z0)) - k0];
  const [E] = await doldur("./asama.mjs", 1, { asama: "ek" }, 1, { n: m, o: [x0 + i0 * h, y0 + j0 * h, z0 + k0 * h], aynasiz: true });
  for (let k = 0, u = 0; k < m[2]; k++) for (let j = 0; j < m[1]; j++) for (let i = 0; i < m[0]; i++, u++) { if (E[u] > 2) continue; const q = ((k + k0) * ny + j + j0) * nx + i + i0; A[q] = Math.max(-(z0 + (k + k0) * h), Y.smin(A[q], E[u], 0.8)); }
  return I;
}
console.log(ad, "ızgara", n.join("×"));
if (kip !== "tam") {
  const [D] = await doldur("./asama.mjs", 1, { asama: "taslak" }); console.log("alan", sure());
  const m = Y.yuzey(yakin ? aynala(D) : await ekle(aynala(D))); console.log("üçgen", m.t.length / 3, sure());
  const G = (gor ?? (yakin ? "yuz,yuzcap,yuzyan" : "on,capraz,yan,arka,yuz,yuzcap,yuzyan,ust")).split(","); await dizi(`${cikti}/${ad}-${kip}.png`, yakin ? 660 : 460, G.map((s) => goruntu(m, bakis(s, H.yuz), yakin ? 660 : 460)), yakin ? 3 : 4); console.log("çizim", sure());
} else await (await import("./oya.mjs")).oy({ H, ad, cikti, h, n, o, doldur, ekle, aynala, sure, w: 560 });
