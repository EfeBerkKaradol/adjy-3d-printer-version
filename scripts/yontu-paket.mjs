// { v, t } ağını sıkıştırılmış .bin yapar. Üçgenler komşudan komşuya gezilir: ilk iki
// köşe geçilen kenardır, yalnız üçüncüsü ve hangi kenardan devam edildiği yazılır;
// konumlar önceki köşeden farktır (adim mm). Sonuç gzip'lenir.
// Okuyan: public/tasarim-araclari/_adjy/yontu.js binOku()
import { gzipSync } from "node:zlib";
export function binYap({ v, t }, adim = 0.01) {
  const F = t.length / 3, n = v.length / 3, kenar = new Map(), an = (a, b) => a * n + b;
  for (let i = 0; i < t.length; i++) kenar.set(an(t[i], t[i - (i % 3) + ((i + 1) % 3)]), i);
  const gorulen = new Uint8Array(F), yer = new Int32Array(n).fill(-1), sira = [], K = [], M = [];
  const yaz = (q) => { if (yer[q] < 0) { yer[q] = sira.length; sira.push(q); K.push(0); } else K.push(sira.length - yer[q]); };
  for (let s = 0; s < F; s++) {
    if (gorulen[s]) continue;
    gorulen[s] = 1;
    const y = [s * 3];
    for (let ilk = true; y.length; ilk = false) {
      const i = y.pop(), f = i - (i % 3), a = [0, 1, 2].map((k) => t[f + ((i + k) % 3)]);
      if (ilk) { yaz(a[0]); yaz(a[1]); }
      yaz(a[2]);
      let m = 0;
      for (let k = 0; k < 3; k++) {
        const c = kenar.get(an(a[(k + 1) % 3], a[k])), g = c === undefined ? -1 : (c / 3) | 0;
        if (g >= 0 && !gorulen[g]) { gorulen[g] = 1; y.push(c); m |= 1 << k; }
      }
      M.push(m);
    }
  }
  const P = [[], [], []], on = [0, 0, 0];
  for (const q of sira) for (let e = 0; e < 3; e++) { const x = Math.round(v[q * 3 + e] / adim), d = x - on[e]; on[e] = x; P[e].push((d << 1) ^ (d >> 31)); }
  const kisa = (a) => { const b = []; for (let x of a) { while (x > 127) { b.push((x & 127) | 128); x >>>= 7; } b.push(x); } return Buffer.from(b); };
  const B = [...P.map(kisa), kisa(K), Buffer.from(M)], bas = Buffer.alloc(32);
  bas.writeUInt32LE(sira.length, 0); bas.writeUInt32LE(F, 4); bas.writeFloatLE(adim, 8);
  B.slice(0, 4).forEach((b, i) => bas.writeUInt32LE(b.length, 12 + i * 4));
  return gzipSync(Buffer.concat([bas, ...B]), { level: 9 });
}
