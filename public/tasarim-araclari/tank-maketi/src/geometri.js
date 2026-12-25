/* ==========================================================================
   TANK MAKETİ — geometri

   Tank: kaynak/parcalar.bin (scripts/tank-kesim.mjs; Object 268,
   pongespob_paresquants, CC BY-SA 4.0). 1:100, mm; x ortada, namlu −Y'ye
   bakar, zemin z = 0. Burada ölçeklenir, pim yuvaları açılır, kule numarası
   eklenir. Kaide bizim: düz, arazi ya da kaldırım taşı.
   ========================================================================== */
import { clamp, yuzeyKur } from "../../_adjy/arac-ortak.js";

export const OLCEK = { 72: 100 / 72, 50: 2, 35: 100 / 35 };
export const PIM = { boy: 8, derin: 4.2 };
export const KAIDE_TABAN = 4;
const pimCap = (s) => (s < 1.8 ? 3 : 4);
let HAM = null, BILGI = null;

export async function tankYukle(G) {
  const b = await (await fetch(new URL("../kaynak/parcalar.bin?s=1", import.meta.url))).arrayBuffer();
  const n = new DataView(b).getUint32(0, true);
  BILGI = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  let o = 4 + n;
  HAM = {};
  for (const p of BILGI.parca) {
    const v = new Int16Array(b, o, p.n * 3);
    o += p.n * 6;
    const t = new Uint16Array(b.slice(o, o + p.t * 2));
    o += p.t * 2;
    const vf = new Float32Array(v.length);
    for (let i = 0; i < v.length; i++) vf[i] = v[i] / BILGI.birim;
    HAM[p.ad] = { v: vf, t: new Uint32Array(t) };
  }
  return G;
}

/** Numaranın durduğu sağ kule yanı: y −4…7,5 arası düz; normal (0,94; 0; 0,35) */
const YAN = { n: [0.9383, 0, 0.3458], d: 17.97, y: 1.7, z: 18.1 };
export const NO_ALAN = { w: 9.6, h: 4.6 };

export function tankKur(G, wasmMesh, { s, mg, noKontur }) {
  const M = G.M, kati = (ad) => {
    const m = new wasmMesh({ numProp: 3, vertProperties: HAM[ad].v, triVerts: HAM[ad].t });
    m.merge();
    const h = new M(m), k = h.scale(s);
    h.delete();
    return k;
  };
  const r = pimCap(s) / 2, { yn, zk } = BILGI, delik = (p) => M.cylinder(PIM.derin, r, r, 28).translate(p);
  let ust = kati("ust"), karin = kati("karin"), namlu = kati("namlu");
  for (const y of [-6, 24]) {
    ust = ust.subtract(delik([0, y * s, zk * s - 0.001]));
    karin = karin.subtract(delik([0, y * s, zk * s - PIM.derin + 0.001]));
  }
  const nz = 17.9 * s, yatay = (y) => M.cylinder(PIM.derin, r, r, 28).rotate([-90, 0, 0]).translate([0, y, nz]);
  ust = ust.subtract(yatay(yn * s - 0.001));
  namlu = namlu.subtract(yatay(yn * s - PIM.derin + 0.001));
  if (noKontur) {
    // Yazı düzlemi: sağ = +Y, yukarı = (−0,34; 0; 0,94)
    const [a, , c] = YAN.n, x0 = (YAN.d - YAN.z * c) / a, k = 0.55;
    const h = G.prizma(new G.CS(noKontur, "EvenOdd"), 1.6 + k, -1.6);
    const m = [0, 1, 0, 0, -c, 0, a, 0, a, 0, c, 0, x0 * s, YAN.y * s, YAN.z * s, 1];
    ust = ust.add(h.transform(m));
  }
  const cik = { ust, karin, sol: kati("sol"), sag: kati("sag"), namlu };
  if (mg) cik.mg = kati("mg");
  // Üç pim: iki gövde, bir namlu
  const p = r - 0.12;
  cik.pim = M.union([0, 1, 2].map((i) => M.cylinder(PIM.boy, p, p, 28).translate([(i - 1) * 12, 0, 0])));
  return cik;
}

// ---------------------------------------------------------------- KAİDE
const kar = (i, j) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return q - Math.floor(q); };
const yum = (t) => t * t * (3 - 2 * t);
function gurultu(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = yum(x - i), v = yum(y - j);
  return (kar(i, j) * (1 - u) + kar(i + 1, j) * u) * (1 - v) + (kar(i, j + 1) * (1 - u) + kar(i + 1, j + 1) * u) * v;
}
/** Kaide ölçüsü (mm); y0 ön kenar. Yazı varsa önde 17 mm şerit */
export function kaideOlcu(s, yazili) {
  const serit = yazili ? 17 : 0, w = 33.4 * s + 22, y1 = 38.65 * s + 9, y0 = -28 * s - 9 - serit;
  return { w, y0, y1, d: y1 - y0, serit };
}
export function kaideKur(tur, s, yazili) {
  const o = kaideOlcu(s, yazili), orta = (o.y0 + o.y1) / 2, zt = tur === "duz" ? 0 : 1.6, kenar = tur === "duz" ? 0 : 0.8;
  const h = (x, yy) => {
    if (tur === "duz") return 0;
    const y = yy + orta, k = Math.min(o.w / 2 - Math.abs(x), o.y1 - y, y - o.y0 - o.serit);
    if (k < 1.6) return kenar;
    const ax = Math.abs(x);
    let z;
    if (tur === "arazi") {
      z = 0.5 + 3.6 * (0.6 * gurultu(x / 17 + 9, y / 17) + 0.28 * gurultu(x / 6, y / 6 + 40) + 0.12 * gurultu(x / 2.2 + 70, y / 2.2));
      // Palet izi: tankın altı düz, arkasında diş diş
      const iz = clamp((3.1 * s - Math.abs(ax - 12.2 * s)) / 1.4, 0, 1) * clamp((y + 24 * s) / 5, 0, 1);
      const dis = y > 27 * s ? zt - 0.5 + (((y / (1.27 * s)) % 1 + 1) % 1 < 0.45 ? 0.5 : 0) : zt;
      z += (dis - z) * yum(iz);
    } else {
      const b = 11, e = 7.5, sat = Math.floor(y / e), u = x / b + (sat & 1) / 2, su = Math.floor(u);
      const kx = Math.min(u - su, 1 - u + su) * b, ky = Math.min(y / e - sat, 1 - y / e + sat) * e;
      z = zt - 0.9 * (1 - yum(clamp((Math.min(kx, ky) - 0.35) / 0.8, 0, 1)));
    }
    return kenar + (z - kenar) * clamp((k - 1.6) / 1.2, 0, 1);
  };
  const g = yuzeyKur({ W: o.w, D: o.d, adim: tur === "duz" ? 20 : 0.75, h, taban: KAIDE_TABAN });
  g.translate(0, orta, 0);
  return { geo: g, o, zt: KAIDE_TABAN + zt, seritZ: KAIDE_TABAN + kenar };
}
