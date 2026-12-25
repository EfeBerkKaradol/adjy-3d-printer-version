// Çıktısı ham biçimdir; siteye koymadan önce scripts/orgu-kodla.mjs ile küçültülür.
// parca/*.bin → tarayıcı paketi: [uint32 başlık boyu][JSON][uint16 köşe, uint32/uint16 uç]
import { readFileSync, writeFileSync, existsSync } from "node:fs"; import Module from "../../public/tasarim-araclari/_adjy/vendor/manifold-3.5.5/manifold.js";
const w = await Module(); w.setup(); const { Manifold: M, Mesh } = w, [, , girdi, cikti, ...sec] = process.argv;
const mesh = (V, T) => { const m = new Mesh({ numProp: 3, vertProperties: V, triVerts: T }); m.merge(); return new M(m); };
const LISTE = { duktur: ["govde", "kanat", "kapuson", "goz", "bebek", "formaOn", "formaArka", "onlukSag", "onlukSol", "onlukArka", "stetoskop", "ayna"], diva: ["govde", "kanat", "kapuson", "bas", "dudak", "boaOn", "boaArka", "tac"] };
for (const ad of sec.length ? sec : ["duktur", "diva"]) {
  const B = { parca: {}, anten: JSON.parse(readFileSync(`${girdi}/${ad}-anten.json`)) }, D = []; let o = 0, tt = 0;
  if (existsSync(`${girdi}/${ad}-yatak.json`)) B.yatak = JSON.parse(readFileSync(`${girdi}/${ad}-yatak.json`));
  for (const p of LISTE[ad]) {
    const b = readFileSync(`${girdi}/${ad}-${p}.bin`), A = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), [n, t] = new Uint32Array(A, 0, 2), ham = mesh(new Float32Array(A, 8, n * 3), new Uint32Array(A, 8 + n * 12, t));
    let m = ham.simplify(p === "govde" || p.startsWith("boa") ? 0.045 : 0.035); m = M.union(m.decompose().filter((x) => x.volume() > (p.startsWith("boa") ? 30 : 3)));
    const g = m.getMesh(), nv = g.vertProperties.length / g.numProp, bb = m.boundingBox(), d = bb.max.map((v, k) => v - bb.min[k]), q = new Uint16Array(nv * 3), V = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { q[i * 3 + k] = Math.round(((g.vertProperties[i * g.numProp + k] - bb.min[k]) / d[k]) * 65535); V[i * 3 + k] = bb.min[k] + (q[i * 3 + k] / 65535) * d[k]; }
    const kisa = nv < 65536, T = kisa ? Uint16Array.from(g.triVerts) : Uint32Array.from(g.triVerts), k = mesh(V, Uint32Array.from(g.triVerts));
    console.log(ad, p, "ucgen", m.numTri(), String(k.status()), "kabuk", k.decompose().length, "V", ham.volume().toFixed(0), "→", k.volume().toFixed(0));
    B.parca[p] = { o, nv, nt: T.length, kisa, mn: bb.min, d }; tt += m.numTri();
    for (const x of [q, T]) { const u = Buffer.from(x.buffer, x.byteOffset, x.byteLength), e = (4 - (u.length % 4)) % 4; D.push(u, Buffer.alloc(e)); o += u.length + e; }
  }
  let h = Buffer.from(JSON.stringify(B)); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]); const c = Buffer.concat([Buffer.from(Uint32Array.of(h.length).buffer), h, ...D]); writeFileSync(`${cikti}/${ad}.bin`, c); console.log(ad, "toplam ucgen", tt, (c.length / 1e6).toFixed(2), "MB");
}
