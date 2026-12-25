// Diva'nın göz kürelerini yüzden ayırır: beyaz göz + siyah göz bebeği. Yüz gövde renginde basılınca
// gözler de kahverengi kalıyordu. diva-goz.json: önden görünen göz sınırı (x, z) ve kürenin y aralığı.
//   node scripts/bocek/diva-goz.mjs <diva.bin (orgu)> <ham çıktı.bin>   → ardından scripts/orgu-kodla.mjs
import { readFileSync, writeFileSync } from "node:fs"; import Module from "../../public/tasarim-araclari/_adjy/vendor/manifold-3.5.5/manifold.js"; import { figurOku } from "../../public/tasarim-araclari/duktur-bocek/src/geometri.js";
const w = await Module(); w.setup(); const { Manifold: M, Mesh, CrossSection: CS } = w, b = readFileSync(process.argv[2]), F = figurOku(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), GOZ = JSON.parse(readFileSync(new URL("diva-goz.json", import.meta.url)));
const kati = (p) => { const m = new Mesh({ numProp: 3, vertProperties: p.kose, triVerts: p.uc }); m.merge(); return new M(m); }, PAY = 0.09, ONDE = -40;
// (x, z) kesiti → y boyunca prizma: [y0, y1]
const prizma = (cs, y0, y1) => cs.extrude(y1 - y0).rotate([90, 0, 0]).translate([0, y1, 0]);
let bas = kati(F.parca.bas); const goz = [], bebek = [], V0 = bas.volume();
for (const g of GOZ) {
  const cs = CS.ofPolygons([g.h], "NonZero").offset(-0.03, "Round"), k = cs.bounds(), m = [(k.min[0] + k.max[0]) / 2, (k.min[1] + k.max[1]) / 2 + 0.08], dip = g.y[1] + 1.3, bc = CS.circle(0.7, 40).translate(m).intersect(cs.offset(-0.12, "Round")), bdip = g.y[0] + 1.25;
  let e = bas.intersect(prizma(cs, ONDE, dip)); const p = e.intersect(prizma(bc, ONDE, bdip)); e = e.subtract(prizma(bc.offset(0.07, "Round"), ONDE, bdip + 0.05));
  bas = bas.subtract(prizma(cs.offset(PAY, "Round"), ONDE, dip + 0.1)); goz.push(e); bebek.push(p);
}
const buyuk = (m) => M.union(m.decompose().filter((x) => x.volume() > 0.3)), P = { ...F.parca }, B = { parca: {}, anten: F.anten }, D = []; let o = 0; if (F.yatak) B.yatak = F.yatak;
for (const [ad, m] of [["bas", buyuk(bas)], ["goz", buyuk(M.union(goz))], ["bebek", buyuk(M.union(bebek))]]) { const g = m.getMesh(), n = g.vertProperties.length / g.numProp, k = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) k[i * 3 + e] = g.vertProperties[i * g.numProp + e]; P[ad] = { kose: k, uc: Uint32Array.from(g.triVerts) }; const q = m.boundingBox(); console.log(ad, "V", m.volume().toFixed(2), "kabuk", m.decompose().length, "ucgen", m.numTri(), "kutu", q.max.map((v, i) => (v - q.min[i]).toFixed(2)).join("×")); }
console.log("bas önce", V0.toFixed(2));
for (const [ad, p] of Object.entries(P)) {
  const nv = p.kose.length / 3, mn = [9e9, 9e9, 9e9], mx = [-9e9, -9e9, -9e9]; p.kose.forEach((v, i) => { mn[i % 3] = Math.min(mn[i % 3], v); mx[i % 3] = Math.max(mx[i % 3], v); });
  const d = mx.map((v, i) => v - mn[i]), q = Uint16Array.from(p.kose, (v, i) => Math.round(((v - mn[i % 3]) / d[i % 3]) * 65535)); B.parca[ad] = { o, nv, nt: p.uc.length, mn, d };
  for (const x of [q, p.uc]) { const u = Buffer.from(x.buffer, x.byteOffset, x.byteLength), e = (4 - (u.length % 4)) % 4; D.push(u, Buffer.alloc(e)); o += u.length + e; }
}
let h = Buffer.from(JSON.stringify(B)); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]); writeFileSync(process.argv[3], Buffer.concat([Buffer.from(Uint32Array.of(h.length).buffer), h, ...D]));
