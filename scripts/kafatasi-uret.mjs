// Kuru kafa standının kafasını (kendi SDF yontumuz: kafatasi-standi/src/bicim.js)
// ince ızgarada kurar ve aracın okuduğu sıkıştırılmış ağları yazar. Ağ dolu katıdır;
// hafifliği dilimleyicinin yıldırım dolgusu sağlar (adjy.js, baski).
//   node scripts/kafatasi-uret.mjs ham   <çalışma klasörü> [yalin0,…]   → ağlar
//   blender … scripts/render/fasetle_blender.py <çalışma klasörü>        → fasetli dış yüz
//   node scripts/kafatasi-uret.mjs paket <çalışma klasörü> [yalin0,…]   → kaynak/<ad>.bin
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { binYap } from "./yontu-paket.mjs";
import Module from "../public/tasarim-araclari/_adjy/vendor/manifold-3.5.5/manifold.js";
import * as Y from "../public/tasarim-araclari/_adjy/yontu.js";
import { kafa, disYer, DIS, ACIK } from "../public/tasarim-araclari/kafatasi-standi/src/bicim.js";
import { PIM } from "../public/tasarim-araclari/kafatasi-standi/src/geometri.js";
import { kolKur } from "../public/tasarim-araclari/kafatasi-standi/src/esya.js";
import { susKur } from "../public/tasarim-araclari/kafatasi-standi/src/sus.js";

const [, , is, K, secim] = process.argv;
const ADLAR = ["yalin0", "yalin1", "faset0", "faset1", "suslu0", "suslu1"].filter((a) => !secim || secim.split(",").includes(a));
const HEDEF = "public/tasarim-araclari/kafatasi-standi/kaynak/";
mkdirSync(HEDEF, { recursive: true }); mkdirSync(K, { recursive: true });
const yaz = (ad, m) => writeFileSync(`${K}/${ad}.ag`, Buffer.concat([Buffer.from(new Uint32Array([m.v.length / 3, m.t.length / 3]).buffer), Buffer.from(m.v.buffer), Buffer.from(m.t.buffer)]));
const oku = (ad) => { const b = readFileSync(`${K}/${ad}.ag`), u = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), [n, t] = new Uint32Array(u, 0, 2); return { v: new Float32Array(u, 8, n * 3), t: new Uint32Array(u, 8 + n * 12, t * 3) }; };
const kutu = (k, h) => [-78, -96, -2 * h, 78, 96, k.H + 6];
const ustu = (x, y, z) => z > 0.4;

function dis(o, h) {
  const k = kafa(o), I = Y.doldur(Y.izgara(k.f, kutu(k, h), h), 1.0), m = Y.yuzey(I);
  Y.otur(m, k.f, h * 0.55, ustu);
  Y.yumusat(m, k.f, h * 0.3, Math.round(22 / h ** 2), 1, -0.1);
  return m;
}
if (is === "ham") {
  for (const ad of ADLAR) {
    const acik = +ad.slice(-1), tur = ad.slice(0, -1), t0 = Date.now();
    if (tur === "yalin") yaz(ad, dis({ acik }, 0.8));
    if (tur === "suslu") yaz(ad, dis({ acik, sus: susKur() }, 0.6));
    if (tur === "faset") yaz(`${ad}-kemik`, dis({ acik, dissiz: true }, 1.4)); // dişler paketlenirken pahlı blok olarak eklenir
    console.log(ad, ((Date.now() - t0) / 1000).toFixed(0), "sn");
  }
} else {
  const w = await Module(); w.setup();
  const { Manifold: M } = w;
  /** Pahlı blok diş: ön yüzü üç düzlem, uçta pah */
  const blokDis = (M, u) => DIS.flatMap((d) => disYer(...d).flatMap((q) => [1, -1].map((s) => {
    const y = q.ust ? -1 : 1, k = q.w / 2 - 0.1, n = [];
    for (const [z, a, on] of [[-y * q.b * 0.5, 0.86, 3.6], [y * q.b * 0.2, 1, 4.8], [y * q.b * 0.42, 0.94, 4.4], [y * q.b * 0.5, 0.78, 3.2]]) n.push([-k * a, 4, z], [k * a, 4, z], [-k * a, -on + 1.6, z], [k * a, -on + 1.6, z], [-k * a * 0.5, -on, z], [k * a * 0.5, -on, z]);
    if (q.ust && u) n.push([-k * 0.8, 9, -q.b * 0.5 - 10], [k * 0.8, 9, -q.b * 0.5 - 10]); // açık ağızda dişin altı içeri 45° iner
    const m = M.hull(n).rotate([0, 0, (q.a * 180) / Math.PI]).translate([q.x, q.y, q.z + (q.ust ? u : 0)]);
    return s > 0 ? m : m.mirror([1, 0, 0]);
  })));
  const enBuyuk = (m) => m.decompose().sort((a, b) => b.volume() - a.volume())[0];
  for (const ad of ADLAR) {
    const tur = ad.slice(0, -1);
    let d;
    if (tur === "faset") d = M.union([Y.kati(w, oku(`${ad}-kemik-f`)), ...blokDis(M, +ad.slice(-1) * ACIK)]);
    else d = Y.kati(w, oku(ad)).simplify(tur === "suslu" ? 0.025 : 0.03);
    // Düz oturma yüzü: tabandan 0,6 mm alınır
    const m = enBuyuk(d.trimByPlane([0, 0, 1], 0.6).translate([0, 0, -0.6]).subtract(M.union(PIM.yer.map(([x, y]) => M.cylinder(PIM.h + 0.6 + 1, PIM.r + 0.2, PIM.r + 0.2, 40).translate([x, y, -1])))));
    const g = Y.agdan(m), b = m.boundingBox(), z = binYap(g);
    writeFileSync(`${HEDEF}${ad}.bin`, z);
    const s = Y.sarkma(g, 52);
    console.log(ad, String(m.status()), "ucgen", m.numTri(), "kabuk", m.decompose().length, "hacim", (m.volume() / 1000).toFixed(1), "alan", (m.surfaceArea() / 100).toFixed(0), "kutu", b.max.map((x, i) => (x - b.min[i]).toFixed(1)).join("x"), "KB", (z.length / 1024).toFixed(0), "sarkma>52", s.alan.toFixed(0));
  }
  if (!secim || secim === "esya") for (const [ad, m] of Object.entries(kolKur(Y))) {
    const k = Y.kati(w, m).simplify(0.05);
    writeFileSync(`${HEDEF}esya-${ad}.bin`, binYap(Y.agdan(k)));
    console.log("esya", ad, String(k.status()), k.numTri());
  }
}
