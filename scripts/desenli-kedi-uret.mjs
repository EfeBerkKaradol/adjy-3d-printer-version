// Desenli kedinin parçalarını (kendi SDF yontumuz: desenli-kedi/src/bicim.js) ince
// ızgarada kurar → desenli-kedi/kaynak/
//   bas    kulak × göz = 6 baş                     <kulak>-<göz>.bin
//   govde  kuyruk × desen × sıklık = 36 gövde      <kuyruk>-<desen>-<0..2>.bin, izler.json
//   node scripts/desenli-kedi-uret.mjs bas|govde [ad,…]
import { writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { binYap } from "./yontu-paket.mjs";
import Module from "../public/tasarim-araclari/_adjy/vendor/manifold-3.5.5/manifold.js";
import * as Y from "../public/tasarim-araclari/_adjy/yontu.js";
import { KULAK, GOZ, KUYRUK } from "../public/tasarim-araclari/desenli-kedi/src/bicim.js";
import { DESEN } from "../public/tasarim-araclari/desenli-kedi/src/desen.js";
import { basAlani, BAS, hamKur, govdeKur, govdeKati } from "../public/tasarim-araclari/desenli-kedi/src/geometri.js";

const HEDEF = "public/tasarim-araclari/desenli-kedi/kaynak/", h = 0.55;
mkdirSync(HEDEF, { recursive: true });
const w = await Module(); w.setup();
const [, , is, secim] = process.argv, disla = (ad) => secim && !secim.split(",").includes(ad);
if (is === "bas") for (const kulak of KULAK) for (const goz of GOZ) {
  const ad = `${kulak}-${goz}`;
  if (disla(ad)) continue;
  const b = basAlani(kulak, goz), g0 = (x, y, z) => Math.max(b.dis(x, y, z), BAS - z), f = (x, y, z) => Math.max(g0(x, y, z), b.yuva(x, y, z));
  const I = Y.doldur(Y.izgara(g0, [-52, -56, BAS - 2.5 * h, 52, 20, 190], h, 1.8), 1.0, (x, y, z) => z > BAS);
  // Pim yuvası dolgudan sonra oyulur (tavanı zaten koni)
  for (let k = 0, o = 0; k < I.nz; k++) for (let j = 0; j < I.ny; j++) for (let i = 0; i < I.nx; i++, o++) I.A[o] = Math.max(I.A[o], b.yuva(I.x0 + i * h, I.y0 + j * h, I.z0 + k * h));
  const m = Y.yuzey(I);
  Y.otur(m, f, h * 0.6, (x, y, z) => z > BAS + 0.5);
  Y.yumusat(m, f, h * 0.35, 40, 2, -0.1);
  Y.yumusat(m, () => 9, 1, 2, 0, -0.53);
  for (let i = 2; i < m.v.length; i += 3) if (m.v[i] < BAS + 0.4 * h) m.v[i] = BAS;
  const M = Y.kati(w, m), p = M.decompose().sort((a, c) => c.volume() - a.volume()), k = p[0].simplify(0.02), g = Y.agdan(k), z = binYap(g), s = Y.sarkma(g, 52), q = k.boundingBox();
  writeFileSync(`${HEDEF}${ad}.bin`, z);
  console.log(ad, String(M.status()), "kabuk", p.length, "üçgen", g.t.length / 3, `${(z.length / 1024).toFixed(0)} KB`, q.max.map((v, i) => (v - q.min[i]).toFixed(1)).join("×"), "sarkma>52°", s.alan.toFixed(0), "/", s.top.toFixed(0), "en çok", s.kotu.toFixed(0));
}
if (is === "govde") for (const kuyruk of KUYRUK) {
  let ham = null;
  for (const desen of DESEN) for (const yog of [0, 1, 2]) {
    const ad = `${kuyruk}-${desen}-${yog}`;
    if (disla(ad)) continue;
    ham ||= hamKur(kuyruk, 0.7);
    const R = govdeKati(w, govdeKur(ham, desen, yog)), k = R.m.simplify(0.08).decompose().sort((a, b) => b.volume() - a.volume())[0], g = Y.agdan(k), z = binYap(g), s = Y.sarkma(g, 60), geri = Y.binCoz(((b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length))(gunzipSync(z))), M2 = Y.kati(w, geri);
    writeFileSync(`${HEDEF}${ad}.bin`, z);
    // Taban izi desenden bağımsız: kaide bunu izler
    const yol = `${HEDEF}izler.json`, iz = existsSync(yol) ? JSON.parse(readFileSync(yol, "utf8")) : {}, yuvarla = (d) => d.map((p) => p.map((v) => +v.toFixed(2)));
    iz[kuyruk] = { ayak: yuvarla(w.CrossSection.hull(R.ayak).toPolygons()[0]), ic: yuvarla(w.CrossSection.ofPolygons([R.ic.slice().reverse()]).simplify(0.08).toPolygons()[0]) };
    writeFileSync(yol, JSON.stringify(iz));
    console.log(ad, R.durum, "atılan", R.atilan, "kabuk", k.decompose().length, "üçgen", g.t.length / 3, `${(z.length / 1024).toFixed(0)} KB`, "okunan", String(M2.status()), M2.decompose().length, (M2.volume() / k.volume()).toFixed(4), "sarkma>60°", s.alan.toFixed(0), "/", s.top.toFixed(0));
    R.m.delete(); k.delete();
  }
}
