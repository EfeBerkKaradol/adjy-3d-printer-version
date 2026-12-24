/* ==========================================================================
   MODÜLER MASA İSTASYONU — önizleme eşyaları (basılmaz)

   Markasız, gerçek ölçüde: kulaklık, oyun kolu, telefon, tablet, kalemler,
   anahtar ve gözlük. Modül yerelinde: z = 0 tabanın üstü, x ortalı, mm.
   ========================================================================== */
import { THREE } from "../../_adjy/arac-ortak.js";
import { KULAKLIK, CANAK, EKRAN, KALEM } from "./geometri.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (renk, ek = {}) => new THREE.MeshStandardMaterial({ color: renk, roughness: 0.55, ...ek });
const M = {
  koyu: mat(0x26282c, { roughness: 0.5 }), yumusak: mat(0x17181a, { roughness: 0.9 }), metal: mat(0xb9bcc2, { roughness: 0.32, metalness: 0.75 }),
  kasa: mat(0x2b2d31, { roughness: 0.4 }), cam: mat(0x0c0d10, { roughness: 0.12 }), kol: mat(0xe9e8e4, { roughness: 0.48 }), tus: mat(0x2b2d31, { roughness: 0.5 }),
  ahsap: mat(0xd9b27a, { roughness: 0.7 }), sari: mat(0xe2ab2e), kirmizi: mat(0xb8392f), lacivert: mat(0x2b3f63), yesil: mat(0x4f7a5b), beyaz: mat(0xf1efe9), pirinc: mat(0xc9a04a, { roughness: 0.35, metalness: 0.7 }), deri: mat(0x8a4b2c, { roughness: 0.75 }),
};
const ekle = (g, geo, m, konum, don) => {
  const o = new THREE.Mesh(geo, m);
  if (konum) o.position.copy(konum);
  if (don) o.rotation.set(...don);
  o.castShadow = o.receiveShadow = true;
  g.add(o);
  return o;
};
const boru = (g, noktalar, r, m, n = 64, kes = 12) => ekle(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(noktalar), n, r, kes, false), m);
/** Kenarları yuvarlak kutu (w × h × d, ortalı) */
function kutuY(w, h, d, r) {
  r = Math.min(r, d / 2 - 0.01, w / 2 - 0.01, h / 2 - 0.01);
  const a = w / 2 - r, b = h / 2 - r, k = Math.min(r * 1.6, a, b), s = new THREE.Shape();
  s.moveTo(-a + k, -b); s.lineTo(a - k, -b); s.quadraticCurveTo(a, -b, a, -b + k); s.lineTo(a, b - k); s.quadraticCurveTo(a, b, a - k, b);
  s.lineTo(-a + k, b); s.quadraticCurveTo(-a, b, -a, b - k); s.lineTo(-a, -b + k); s.quadraticCurveTo(-a, -b, -a + k, -b);
  return new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 4, curveSegments: 6 }).translate(0, 0, r - d / 2);
}

function kulaklik() {
  const g = new THREE.Group();
  const ust = KULAKLIK.ustZ + KULAKLIK.yastikH, y = (KULAKLIK.y0 + KULAKLIK.y1) / 2;
  // Bant: yastığın üstünden geçen yay; iç yüzü yumuşak
  const yay = (ek) => {
    const p = [];
    for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI; p.push(V(Math.cos(a) * (66 + ek), 0, ust - 92 + Math.sin(a) ** 0.86 * (92 + ek))); }
    return new THREE.CatmullRomCurve3(p);
  };
  const serit = (ek, en, kal, m) => {
    const s = new THREE.Shape(); s.absellipse(0, 0, kal, en, 0, Math.PI * 2);
    const o = ekle(g, new THREE.ExtrudeGeometry(s, { steps: 60, extrudePath: yay(ek), curveSegments: 20 }), m, V(0, y, 0));
    return o;
  };
  serit(4, 15, 3.6, M.yumusak);
  serit(8.5, 12, 1.8, M.metal);
  const cz = ust - 142;
  for (const s of [-1, 1]) {
    const c = new THREE.Group(); c.position.set(s * 46, y, cz); c.rotation.y = s * 0.05; g.add(c);
    const disk = (r, kal, m, x, yum) => { const o = ekle(c, new THREE.CylinderGeometry(r - yum, r, kal, 56), m, V(s * x, 0, 0), [0, 0, -s * Math.PI / 2]); o.scale.set(1.12, 1, 0.94); return o; };
    disk(37, 20, M.koyu, 11, 6);
    disk(29, 1.6, M.metal, 21.5, 1);
    const ped = ekle(c, new THREE.TorusGeometry(26, 9.5, 20, 56), M.yumusak, V(-s * 7, 0, 0), [0, Math.PI / 2, 0]); ped.scale.set(1.08, 0.98, 1);
    ekle(c, new THREE.CylinderGeometry(24, 24, 3, 40), M.yumusak, V(-s * 2, 0, 0), [0, 0, Math.PI / 2]);
    boru(g, [V(s * 70, y, ust - 86), V(s * 71.5, y, ust - 104), V(s * 69, y, cz + 22), V(s * 66, y, cz + 6)], 4.2, M.metal, 24);
  }
  return g;
}

const kolSekli = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(25, 0);
  s.bezierCurveTo(33, -1, 36, -9, 41, -21); s.bezierCurveTo(46, -36, 52, -46, 61, -45);
  s.bezierCurveTo(74, -43, 77, -26, 74, -6); s.bezierCurveTo(71, 18, 66, 40, 59, 50);
  s.bezierCurveTo(54, 57, 42, 58, 32, 54); s.lineTo(0, 53);
  const q = s.getPoints(14), l = q.slice(1, -1).reverse().map((p) => new THREE.Vector2(-p.x, p.y));
  return new THREE.Shape([...q, ...l]);
})();
function oyunKolu(y, z, govdeMat = M.kol) {
  const g = new THREE.Group();
  const b = 9;
  const geo = new THREE.ExtrudeGeometry(kolSekli, { depth: 15, bevelEnabled: true, bevelThickness: b, bevelSize: b - 1, bevelOffset: -(b - 1), bevelSegments: 8, curveSegments: 14 });
  geo.translate(0, 0, -7.5);
  ekle(g, geo, govdeMat);
  const on = 16.4; // ön yüz (+z yerelde öne bakar)
  for (const s of [-1, 1]) {
    ekle(g, new THREE.CylinderGeometry(10.5, 11.5, 3, 40), M.tus, V(s * 23, 15, on), [Math.PI / 2, 0, 0]);
    ekle(g, new THREE.CylinderGeometry(4, 5, 8, 24), M.tus, V(s * 23, 15, on + 5), [Math.PI / 2, 0, 0]);
    ekle(g, new THREE.CylinderGeometry(8.6, 7.6, 3.4, 40), M.yumusak, V(s * 23, 15, on + 9), [Math.PI / 2, 0, 0]);
    ekle(g, kutuY(26, 7, 16, 3), M.tus, V(s * 47, 55, -3));
  }
  ekle(g, kutuY(18, 6, 3, 1.4), M.tus, V(-47, 33, on)); ekle(g, kutuY(6, 18, 3, 1.4), M.tus, V(-47, 33, on));
  for (const [dx, dy] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) ekle(g, new THREE.CylinderGeometry(3.7, 3.9, 3.4, 24), M.tus, V(47 + dx, 33 + dy, on), [Math.PI / 2, 0, 0]);
  ekle(g, kutuY(9, 4, 2, 0.9), M.tus, V(-11, 38, on)); ekle(g, kutuY(9, 4, 2, 0.9), M.tus, V(11, 38, on));
  const e = 0.34;
  g.rotation.set(Math.PI / 2 - e, 0, 0);
  g.position.set(0, y + 2, z + 6);
  const d = new THREE.Group(); d.add(g);
  return d;
}

function ekranDokusu(oran, saat) {
  const t = document.createElement("canvas"); t.width = 360; t.height = Math.round(360 * oran);
  const c = t.getContext("2d"), g = c.createLinearGradient(0, 0, 360, t.height);
  g.addColorStop(0, "#23344f"); g.addColorStop(0.5, "#a35f63"); g.addColorStop(1, "#f0b27a");
  c.fillStyle = g; c.fillRect(0, 0, 360, t.height);
  c.fillStyle = "rgba(20,28,46,.55)"; c.beginPath(); c.moveTo(0, t.height * 0.78); c.bezierCurveTo(90, t.height * 0.62, 150, t.height * 0.8, 220, t.height * 0.7); c.bezierCurveTo(280, t.height * 0.62, 320, t.height * 0.72, 360, t.height * 0.66); c.lineTo(360, t.height); c.lineTo(0, t.height); c.fill();
  if (saat) { c.fillStyle = "#fff"; c.font = "600 88px Geist, sans-serif"; c.textAlign = "center"; c.fillText("08.30", 180, t.height * 0.2); }
  const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace;
  return d;
}
const ekranMat = {};
function ekran(tip) {
  const { zl, egim } = EKRAN[tip], e = THREE.MathUtils.degToRad(egim);
  const [w, h, k] = tip === "telefon" ? [73, 152, 8] : [172, 242, 6.5];
  ekranMat[tip] ||= new THREE.MeshStandardMaterial({ map: ekranDokusu(h / w, tip === "telefon"), roughness: 0.22, emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0 });
  const g = new THREE.Group(), i = new THREE.Group(); g.add(i);
  ekle(i, kutuY(w, h, k, 3.2), M.kasa, V(0, h / 2, 0));
  const s = new THREE.Shape(), a = w / 2 - 3, b = h / 2 - 3, r = tip === "telefon" ? 7 : 5;
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  const sg = new THREE.ShapeGeometry(s, 8), uv = sg.attributes.uv, po = sg.attributes.position;
  for (let q = 0; q < uv.count; q++) uv.setXY(q, (po.getX(q) + a) / (2 * a), (po.getY(q) + b) / (2 * b));
  ekle(i, sg, ekranMat[tip], V(0, h / 2, k / 2 + 0.15)).castShadow = false;
  // Yerel +z öne (−y) bakar; sırta yaslanır: sırtın ön yüzü y0 − 5,4 / cos
  i.rotation.x = Math.PI / 2 - e;
  i.position.set(0, 47 - 5.6 - k / 2 / Math.cos(e) - 1.2, zl + 1.6);
  return g;
}

function kalemler() {
  const g = new THREE.Group(), { y } = KALEM;
  const kalem = (x, dy, ex, ey, boy, r, m, uc) => {
    const k = new THREE.Group(); k.position.set(x, y + dy, 4); k.rotation.set(ex, ey, 0); g.add(k);
    ekle(k, new THREE.CylinderGeometry(r, r, boy, uc ? 6 : 24), m, V(0, 0, boy / 2), [Math.PI / 2, 0, 0]);
    if (uc) { ekle(k, new THREE.CylinderGeometry(0.8, r, 13, 18), M.ahsap, V(0, 0, boy + 6.5), [Math.PI / 2, 0, 0]); ekle(k, new THREE.CylinderGeometry(0.1, 0.8, 3, 12), M.yumusak, V(0, 0, boy + 14.4), [Math.PI / 2, 0, 0]); }
    else { ekle(k, new THREE.CylinderGeometry(r * 0.96, r * 1.06, 3, 24), M.metal, V(0, 0, boy - 26), [Math.PI / 2, 0, 0]); ekle(k, new THREE.CylinderGeometry(r * 0.72, r * 0.8, 6, 20), M.metal, V(0, 0, boy + 3), [Math.PI / 2, 0, 0]); ekle(k, kutuY(1.6, 34, 3, 0.7), M.metal, V(r + 1, 0, boy - 18), [Math.PI / 2, 0, 0]); }
  };
  kalem(-14, 6, -0.12, -0.13, 152, 3.7, M.sari, true);
  kalem(12, 10, -0.1, 0.16, 138, 3.7, M.kirmizi, true);
  kalem(2, 14, -0.17, 0.02, 160, 3.7, M.yesil, true);
  kalem(16, -8, 0.1, 0.1, 134, 5, M.lacivert, false);
  kalem(-8, -10, 0.13, -0.08, 128, 5, M.koyu, false);
  const c = ekle(g, kutuY(26, 2, 170, 0.6), M.ahsap, V(-3, y - 1, 90)); c.rotation.set(0.02, -0.04, 0.3);
  return g;
}

function anahtar() {
  const g = new THREE.Group(), z = 5.4;
  const an = (x, y, a, m, ek) => {
    const k = new THREE.Group(); k.position.set(x, y, z + ek); k.rotation.z = a; g.add(k);
    ekle(k, new THREE.TorusGeometry(8, 3.2, 10, 32), m).scale.z = 0.35;
    ekle(k, kutuY(6, 32, 2.2, 0.7), m, V(0, 25, 0));
    ekle(k, kutuY(4, 5, 2.2, 0.6), m, V(4, 37, 0)); ekle(k, kutuY(4, 4, 2.2, 0.6), m, V(4, 30, 0));
  };
  ekle(g, new THREE.TorusGeometry(11, 1, 10, 48), M.metal, V(-6, 84, z + 2.4));
  an(-13, 72, 2.7, M.metal, 0.4); an(-2, 70, -2.9, M.pirinc, 2.8);
  ekle(g, kutuY(17, 30, 5, 2.4), M.deri, V(10, 84, z + 1.4), [0, 0, 1.2]);
  // Gözlük: tepsinin önünde katlı durur
  const gz = new THREE.Group(); gz.position.set(0, 32, z + 1.6); gz.rotation.z = 0.06; g.add(gz);
  for (const s of [-1, 1]) {
    const c = ekle(gz, new THREE.TorusGeometry(17, 1.5, 12, 48), M.deri, V(s * 20, 0, 9), [0.35, 0, 0]); c.scale.set(0.98, 0.82, 1);
    boru(gz, [V(s * 37, 4, 11), V(s * 36, 8, 6), V(0, 12 + s * 2, 4), V(-s * 26, 12 + s * 2, 3.4)], 1.4, M.deri, 32, 10);
  }
  boru(gz, [V(-4, 1, 11), V(0, 1.5, 12.4), V(4, 1, 11)], 1.4, M.deri, 12, 10);
  return g;
}

const YAP = {
  kulaklik, telefon: () => ekran("telefon"), tablet: () => ekran("tablet"), kalemlik: kalemler, tepsi: anahtar,
  kol: () => oyunKolu(...CANAK.kol[0]),
  kolcift: () => { const g = new THREE.Group(); g.add(oyunKolu(...CANAK.kolcift[0]), oyunKolu(...CANAK.kolcift[1], M.koyu)); return g; },
};
const bellek = {};
/** Modülün üstünde duran eşya (her çağrıda yeni kopya, geometri ortak) */
export function esya(ad) {
  bellek[ad] ||= YAP[ad]();
  return bellek[ad].clone();
}
