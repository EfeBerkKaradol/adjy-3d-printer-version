// Object 268 (Thingiverse 7404679, pongespob_paresquants, CC BY-SA 4.0) STL'lerini
// desteksiz basılan parçalara böler; araç bunları ölçekler.
//   node scripts/tank-kesim.mjs <Obj_268_1_100.stl> <Obj_268_Turret_1_100.stl>
// Çıktı: public/tasarim-araclari/tank-maketi/kaynak/parcalar.bin (1:100, mm;
// x ortada, namlu ucu −Y'de, zemin z=0).
import { readFileSync, writeFileSync } from "node:fs";
import Module from "../public/tasarim-araclari/_adjy/vendor/manifold-3.5.5/manifold.js";
const w = await Module(); w.setup();
const { Manifold: M, Mesh, CrossSection: CS } = w;
const KAYMA = [40.49, 0, 0];
function oku(yol) {
  const b = readFileSync(yol), n = b.readUInt32LE(80), h = new Map(), v = [], t = [];
  for (let i = 0; i < n; i++) {
    const u = [];
    for (let k = 0; k < 3; k++) {
      const p = [0, 1, 2].map((a) => b.readFloatLE(84 + i * 50 + 12 + k * 12 + a * 4) + KAYMA[a]);
      const ad = p.map((x) => Math.round(x * 1e4)).join();
      if (!h.has(ad)) { h.set(ad, v.length / 3); v.push(...p); }
      u.push(h.get(ad));
    }
    if (new Set(u).size === 3) t.push(...u);
  }
  const m = new Mesh({ numProp: 3, vertProperties: new Float32Array(v), triVerts: new Uint32Array(t) });
  m.merge();
  return new M(m);
}
const kutu = (x0, x1, y0, y1, z0, z1) => M.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0]);
const enBuyuk = (m, en = 0.05) => M.union(m.decompose().filter((p) => p.volume() > en));
const bilgi = (ad, m) => { const b = m.boundingBox(); console.log(ad.padEnd(8), String(m.status()), "ucgen", m.numTri(), "kabuk", m.decompose().length, "hacim", m.volume().toFixed(1), b.min.map((x) => x.toFixed(2)).join(","), "→", b.max.map((x) => x.toFixed(2)).join(",")); };

const govde = oku(process.argv[2]), mg = oku(process.argv[3]);
bilgi("govde", govde); bilgi("mg", mg);
const [Y0] = [govde.boundingBox().min[1]];
const ZK = 9.0, XP = 9.14, YN = Y0 + 41.1; // yatay kesim, palet kesimi (|x|), namlu kesimi
const tum = kutu(-60, 60, -80, 80, -5, 60);
const namluKutu = kutu(-4.8, 4.8, -80, YN, 14.15, 40);
const namlu = enBuyuk(govde.intersect(namluKutu));
const ustu = enBuyuk(govde.intersect(kutu(-60, 60, -80, 80, ZK, 60)).subtract(namluKutu));
const altta = govde.intersect(kutu(-60, 60, -80, 80, -5, ZK));
// Karın: paletlerin arası; yandaki dar yarıklar pim için dolar
const ka = altta.intersect(kutu(-XP, XP, -80, 80, 4.2, ZK));
const karin = enBuyuk(ka.add(kutu(-XP, -5.5, Y0 + 39, Y0 + 79, 4.27, ZK)).add(kutu(5.5, XP, Y0 + 39, Y0 + 79, 4.27, ZK)));
// Palet takımı: iç yüzü tablaya yatar; tekerlerin arkası ince bir levhayla dolar
const yan = (s) => {
  const p = altta.intersect(s < 0 ? kutu(-60, -XP, -80, 80, -5, ZK) : kutu(XP, 60, -80, 80, -5, ZK));
  // Yandan görünüşün dış hattı (y–z) → 0,9 mm levha
  const iz = p.rotate([0, 90, 0]).project(); // (z, y) düzlemi
  const dolu = CS.ofPolygons(iz.toPolygons().filter((c) => c.reduce((a, q, i) => { const r = c[(i + 1) % c.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0) > 1));
  const levha = dolu.extrude(0.9).rotate([0, -90, 0]);
  const b = levha.boundingBox(), hedef = s < 0 ? -XP : XP + 0.9;
  return enBuyuk(p.add(levha.translate([hedef - b.max[0], 0, 0])));
};
const P = { ust: ustu, karin, sol: yan(-1), sag: yan(1), namlu, mg };
const parca = [];
for (const [ad, m0] of Object.entries(P)) {
  const m = m0.simplify(0.012);
  bilgi(ad, m);
  const g = m.getMesh(), n = g.vertProperties.length / g.numProp;
  if (n > 65535) throw new Error(ad + " çok büyük");
  parca.push({ ad, n, t: g.triVerts.length, g });
}
// Biçim: uint32 başlık boyu, JSON başlık, sonra parça parça int16 xyz (1/500 mm) + uint16 üçgen
const bas = Buffer.from(JSON.stringify({ birim: 500, yn: YN, zk: ZK, xp: XP, parca: parca.map(({ ad, n, t }) => ({ ad, n, t })) }));
const pay = Buffer.alloc((4 - (bas.length % 4)) % 4, 32), govdeB = [];
for (const { n, g } of parca) {
  const v = new Int16Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) v[i * 3 + k] = Math.round(g.vertProperties[i * g.numProp + k] * 500);
  govdeB.push(Buffer.from(v.buffer), Buffer.from(new Uint16Array(g.triVerts).buffer));
}
const uz = Buffer.alloc(4); uz.writeUInt32LE(bas.length + pay.length);
const cikti = Buffer.concat([uz, bas, pay, ...govdeB]);
writeFileSync(new URL("../public/tasarim-araclari/tank-maketi/kaynak/parcalar.bin", import.meta.url), cikti);
console.log("yazildi", cikti.length);
