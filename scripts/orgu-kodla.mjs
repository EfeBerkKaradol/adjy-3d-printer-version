// Araçların figür dosyalarını küçük inen biçime çevirir (okuyan: _adjy/orgu.js).
//   node scripts/orgu-kodla.mjs <ham.bin> <çıktı.bin> bocek|kedi
import { readFileSync, writeFileSync } from "node:fs"; import { brotliCompressSync } from "node:zlib";
import { orguAc } from "../public/tasarim-araclari/_adjy/orgu.js";
const [, , girdi, cikti, tur] = process.argv, TAM = 16383, ham = readFileSync(girdi), A = ham.buffer.slice(ham.byteOffset, ham.byteOffset + ham.length);
/** Üçgenleri komşudan komşuya dizer (köşe farkları ve uç kodları küçülür); biçim ve yön değişmez */
function diz(uc) {
  const T = uc.length / 3, kenar = new Map(), N = 2 ** 26, bitti = new Uint8Array(T), o = []; for (let t = 0; t < T; t++) for (let e = 0; e < 3; e++) kenar.set(uc[t * 3 + e] * N + uc[t * 3 + ((e + 1) % 3)], t);
  for (let ilk = 0; ilk < T; ilk++) {
    if (bitti[ilk]) continue; const yigin = [[ilk, 0]];
    while (yigin.length) {
      const [t, d] = yigin.pop(); if (bitti[t]) continue; bitti[t] = 1; const a = [0, 1, 2].map((i) => uc[t * 3 + ((i + d) % 3)]); o.push(...a);
      for (const e of [0, 2, 1]) { const x = a[(e + 1) % 3], y = a[e], k = kenar.get(x * N + y); if (k !== undefined && !bitti[k]) { let r = 0; while (uc[k * 3 + r] !== x || uc[k * 3 + ((r + 1) % 3)] !== y) r++; yigin.push([k, r]); } }
    }
  }
  return Uint32Array.from(o);
}
function kodla(q, uc) { // q: uint16 köşe, uc: üçgen uçları
  const nv = q.length / 3, nt = uc.length, yeni = new Int32Array(nv).fill(-1), sira = [], U = new Uint32Array(nt);
  for (let i = 0; i < nt; i++) { if (yeni[uc[i]] < 0) { yeni[uc[i]] = sira.length; sira.push(uc[i]); } U[i] = yeni[uc[i]]; }
  const n = sira.length, o = Buffer.alloc(n * 6 + nt * 3);
  for (let e = 0; e < 3; e++) { let s = 0; for (let i = 0; i < n; i++) { const v = Math.round((q[sira[i] * 3 + e] / 65535) * TAM), f = v - s, z = f < 0 ? -f * 2 - 1 : f * 2; s = v; o[e * 2 * n + i] = z & 255; o[(e * 2 + 1) * n + i] = z >> 8; } }
  let y = 0; for (let i = 0; i < nt; i++) { const f = y - U[i]; if (!f) y++; for (let b = 0; b < 3; b++) o[n * 6 + b * nt + i] = (f >> (8 * b)) & 255; }
  return { o, n, nt, sira, U };
}
function dogrula(k, q, uc, mn, d) { // açılan ağ hamla aynı mı (yuvarlama payı içinde)
  const g = orguAc(k.o, k.n, k.nt, mn, d); let en = 0;
  for (let i = 0; i < uc.length; i++) for (let e = 0; e < 3; e++) en = Math.max(en, Math.abs(g.kose[g.uc[i] * 3 + e] - (mn[e] + (q[uc[i] * 3 + e] / 65535) * d[e])));
  if (!(en < 0.01)) throw new Error(`fark ${en}`); return en;
}
let son, fark = 0;
if (tur === "kedi") {
  const [n, t] = new Uint32Array(A, 0, 2), kut = [...new Float32Array(A, 8, 6)], q = new Uint16Array(A, 32, n * 3), uc = diz(new Uint32Array(A, 32 + n * 6 + (n & 1 ? 2 : 0), t * 3)), k = kodla(q, uc);
  fark = dogrula(k, q, uc, kut.slice(0, 3), kut.slice(3)); son = Buffer.concat([Buffer.from(Uint32Array.of(k.n, t).buffer), Buffer.from(Float32Array.from(kut).buffer), k.o]);
} else {
  const h = new Uint32Array(A, 0, 1)[0], B = JSON.parse(new TextDecoder().decode(new Uint8Array(A, 4, h))), D = []; let o = 0;
  for (const p of Object.values(B.parca)) {
    const y = 4 + h + p.o, q = new Uint16Array(A, y, p.nv * 3), b = y + Math.ceil((p.nv * 6) / 4) * 4, uc = diz(p.kisa ? new Uint16Array(A, b, p.nt) : new Uint32Array(A, b, p.nt)), k = kodla(q, uc);
    fark = Math.max(fark, dogrula(k, q, uc, p.mn, p.d)); D.push(k.o); Object.assign(p, { o, nv: k.n }); delete p.kisa; o += k.o.length;
  }
  const j = Buffer.from(JSON.stringify(B)); son = Buffer.concat([Buffer.from(Uint32Array.of(j.length).buffer), j, ...D]);
}
writeFileSync(cikti, son); console.log(cikti, `en büyük fark ${fark.toFixed(4)} mm · inen ${(brotliCompressSync(ham).length / 1e3).toFixed(0)} → ${(brotliCompressSync(son).length / 1e3).toFixed(0)} KB`);
