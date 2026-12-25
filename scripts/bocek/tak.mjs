// node tak.mjs parça engel1+engel2 [zmin zmax]
import { readFileSync } from "node:fs"; import Module from "../../public/tasarim-araclari/_adjy/vendor/manifold-3.5.5/manifold.js";
const w = await Module(); w.setup(); const { Manifold: M, Mesh } = w, [, , pa, en, z0, z1] = process.argv;
const al = (a) => { const b = readFileSync(`parca/${a}.bin`), A = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), [n, t] = new Uint32Array(A, 0, 2), m = new Mesh({ numProp: 3, vertProperties: new Float32Array(A, 8, n * 3), triVerts: new Uint32Array(A, 8 + n * 12, t) }); m.merge(); const x = new M(m), y = x.simplify(0.05); x.delete(); return y; };
let p = al(pa); if (z0) { const ek = process.argv[6] === "y" ? [0, 1, 0] : process.argv[6] === "x" ? [1, 0, 0] : [0, 0, 1]; p = p.trimByPlane(ek, +z0).trimByPlane(ek.map((v) => -v), -z1); }
const E = en.split("+").map(al), cak = (v) => { const t = p.translate(v); let s = 0; for (const e of E) { const i = t.intersect(e); s += i.volume(); i.delete(); } t.delete(); return s; };
const Y = []; for (const x of [-1, 0, 1]) for (const y of [-2, -1, 0, 1, 2]) for (const z of [-2, -1, 0, 1, 2]) if (x || y || z) Y.push([x * 0.6, y, z]);
const s = Y.map((d) => { const L = Math.hypot(...d), v = [1, 2, 4, 7, 12, 20, 35].map((k) => cak(d.map((x) => (x / L) * k))); return [Math.max(...v), d.join(), v.map((x) => x.toFixed(0)).join(" ")]; }).sort((a, b) => a[0] - b[0]);
console.log(pa, z0 ?? "", z1 ?? "", "V", p.volume().toFixed(0), "yerinde", cak([0, 0, 0]).toFixed(2), "|", s.slice(0, 3).map((x) => `[${x[1]}] ${x[2]}`).join("  "));
