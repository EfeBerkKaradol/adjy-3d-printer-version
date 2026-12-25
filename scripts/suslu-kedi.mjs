/* Süslü kedi: OverdoseCreative "Ornate Cat" STL'si → tarayıcı ağı.
   node --max-old-space-size=6000 scripts/suslu-kedi.mjs <Ornate_Cat.stl> [sadeleştirme mm]
   Çıktı ham biçimdir; ardından: node scripts/orgu-kodla.mjs <ham> <figur/kedi.bin> kedi
   Kaynak dosya depoya girmez; satış hakkı kullanıcının OverdoseCreative ticari üyeliğine bağlıdır. */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"; import Module from "../public/tasarim-araclari/_adjy/vendor/manifold-3.5.5/manifold.js";
const w = await Module(); w.setup(); const { Manifold: M, Mesh } = w, [, , yol, tol = "0.05"] = process.argv, b = readFileSync(yol), nt = b.readUInt32LE(80);
const V = new Float32Array(nt * 9), T = new Uint32Array(nt * 3); for (let i = 0; i < nt; i++) for (let k = 0; k < 9; k++) V[i * 9 + k] = b.readFloatLE(84 + i * 50 + 12 + k * 4); for (let i = 0; i < T.length; i++) T[i] = i;
// köşe birleştirme
const H = new Map(), kv = [], R = new Uint32Array(nt * 3); for (let i = 0; i < nt * 3; i++) { const s = `${Math.round(V[i * 3] * 1e4)},${Math.round(V[i * 3 + 1] * 1e4)},${Math.round(V[i * 3 + 2] * 1e4)}`; let j = H.get(s); if (j === undefined) { j = kv.length / 3; H.set(s, j); kv.push(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]); } R[i] = j; }
const uc = []; for (let i = 0; i < R.length; i += 3) if (R[i] !== R[i + 1] && R[i + 1] !== R[i + 2] && R[i] !== R[i + 2]) uc.push(R[i], R[i + 1], R[i + 2]);
const kat = (v, t) => { const m = new Mesh({ numProp: 3, vertProperties: v, triVerts: t }); m.merge(); return new M(m); };
let m = kat(Float32Array.from(kv), Uint32Array.from(uc)); console.log(String(m.status()), m.numTri(), m.volume().toFixed(0), JSON.stringify(m.boundingBox()));
const a = m.boundingBox(); m = m.translate([-(a.min[0] + a.max[0]) / 2, -(a.min[1] + a.max[1]) / 2, -a.min[2]]); for (const z of [0.1, 0.5, 2, 5]) { const s = m.slice(z), q = s.bounds(); console.log("z", z, "alan", s.area().toFixed(0), "ada", s.decompose().length, q.min.map((x) => x.toFixed(1)).join(), q.max.map((x) => x.toFixed(1)).join()); }
const V0 = m.volume(); m = m.simplify(+tol); const g = m.getMesh(), n = g.vertProperties.length / g.numProp, bb = m.boundingBox(), d = bb.max.map((v, k) => v - bb.min[k]), q = new Uint16Array(n * 3);
for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) q[i * 3 + k] = Math.round(((g.vertProperties[i * g.numProp + k] - bb.min[k]) / d[k]) * 65535);
const geri = kat(Float32Array.from(q, (x, i) => bb.min[i % 3] + (x / 65535) * d[i % 3]), Uint32Array.from(g.triVerts)); console.log("sade", m.numTri(), String(geri.status()), "kabuk", geri.decompose().length, "V", V0.toFixed(0), "→", geri.volume().toFixed(0));
const c = new URL("../public/tasarim-araclari/suslu-kedi/figur/", import.meta.url); mkdirSync(c, { recursive: true });
const o = Buffer.concat([Buffer.from(Uint32Array.of(n, g.triVerts.length / 3).buffer), Buffer.from(Float32Array.from([...bb.min, ...d]).buffer), Buffer.from(q.buffer), Buffer.alloc(n & 1 ? 2 : 0), Buffer.from(Uint32Array.from(g.triVerts).buffer)]); writeFileSync(new URL("kedi.bin", c), o); console.log((o.length / 1e6).toFixed(2), "MB");
