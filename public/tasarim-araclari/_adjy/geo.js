// ==========================================
// ADJY ORTAK SAĞLAM GEOMETRİ (manifold-3d)
//
// Tasarım araçları parçaları üçgen ağı olarak kuruyor. Kesişen,
// birleşen, oyulan parçalarda bu yöntem açık kenar, T-birleşimi
// ve ters yüz bırakabiliyor; dilimleyici de bunları ya düzeltmeye
// çalışıyor ya da yanlış basıyor. manifold-3d her işlemin sonucunu
// kapalı, tek kabuklu bir katı olarak verir.
//
// Kullanım (modül betiğinde):
//   import { geoHazir, G } from "../_adjy/geo.js";
//   await geoHazir();                 // bir kez, açılışta
//   const kutu = G.prizma(profil, 40) // 2B profil → Z'de 40 mm katı
//     .subtract(G.prizma(oyuk, 30));
//   const geom = G.geometri(THREE, kutu);   // three BufferGeometry
//
// Bütün uzunluklar mm. Profiller {x, y} noktaları ya da [x, y] çiftleri.
// ==========================================

import Module from "./vendor/manifold-3.5.5/manifold.js";

let wasm = null;
let soz = null;

/** manifold-3d'yi yükler (bir kez). Sonraki çağrılar aynı sözü döner. */
export function geoHazir() {
  if (!soz) {
    soz = Module().then((w) => {
      w.setup();
      wasm = w;
      return w;
    });
  }
  return soz;
}

const nokta = (p) => (Array.isArray(p) ? p : [p.x, p.y]);

const KABUK_SAY = location.pathname.startsWith("/admin/") || /[?&](denetim|tam)\b/.test(location.search);
export const G = {
  get hazir() {
    return !!wasm;
  },
  get M() {
    if (!wasm) throw new Error("geo.js: önce await geoHazir()");
    return wasm.Manifold;
  },
  get CS() {
    if (!wasm) throw new Error("geo.js: önce await geoHazir()");
    return wasm.CrossSection;
  },

  /** 2B kesit: bir ya da birden çok kapalı çokgen (iç içe olanlar delik sayılır) */
  kesit(poligonlar) {
    const liste = Array.isArray(poligonlar[0]) && !Array.isArray(poligonlar[0][0]) && typeof poligonlar[0][0] === "number"
      ? [poligonlar.map(nokta)]
      : Array.isArray(poligonlar[0]) || poligonlar[0].x === undefined
        ? poligonlar.map((pl) => pl.map(nokta))
        : [poligonlar.map(nokta)];
    return new wasm.CrossSection(liste, "Positive");
  },

  /** 2B profili Z'de W kalınlığında katıya çevirir; z ∈ [z0, z0 + W] (varsayılan ortalı) */
  prizma(profil, W, z0 = -W / 2) {
    const cs = profil instanceof wasm.CrossSection ? profil : G.kesit(profil);
    const m = cs.extrude(W).translate([0, 0, z0]);
    return m;
  },

  /** three BufferGeometry → Manifold (köşeler birleştirilir; ağ kapalı olmalı) */
  manifold(geom, birlesme = 1e-4) {
    const g = geom.index ? geom.toNonIndexed() : geom;
    const p = g.attributes.position;
    const u = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      u[i * 3] = p.getX(i);
      u[i * 3 + 1] = p.getY(i);
      u[i * 3 + 2] = p.getZ(i);
    }
    if (g !== geom) g.dispose();
    return G.ucgendenManifold(u, birlesme);
  },

  /** Üçgen çorbası (STL gibi: üçgen başına 9 sayı) → Manifold */
  ucgendenManifold(u, birlesme = 1e-4) {
    const harita = new Map();
    const koseler = [];
    const ucgen = [];
    const ana = (i) => {
      const x = u[i * 3], y = u[i * 3 + 1], z = u[i * 3 + 2];
      const k = Math.round(x / birlesme) + "," + Math.round(y / birlesme) + "," + Math.round(z / birlesme);
      let n = harita.get(k);
      if (n === undefined) {
        n = koseler.length / 3;
        harita.set(k, n);
        koseler.push(x, y, z);
      }
      return n;
    };
    for (let i = 0; i < u.length / 3; i += 3) {
      const a = ana(i), b = ana(i + 1), c = ana(i + 2);
      if (a === b || b === c || a === c) continue;
      ucgen.push(a, b, c);
    }
    const mesh = new wasm.Mesh({
      numProp: 3,
      vertProperties: new Float32Array(koseler),
      triVerts: new Uint32Array(ucgen)
    });
    mesh.merge();
    return new wasm.Manifold(mesh);
  },

  /** Manifold → three BufferGeometry (indeksli; normaller hesaplanır) */
  geometri(THREE, man) {
    const mesh = man.getMesh();
    const np = mesh.numProp;
    const nv = mesh.vertProperties.length / np;
    const pos = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) {
      pos[i * 3] = mesh.vertProperties[i * np];
      pos[i * 3 + 1] = mesh.vertProperties[i * np + 1];
      pos[i * 3 + 2] = mesh.vertProperties[i * np + 2];
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geom.setIndex(new THREE.BufferAttribute(new Uint32Array(mesh.triVerts), 1));
    geom.computeVertexNormals();
    geom.computeBoundingBox();
    return geom;
  },

  /** Ağ denetimi: kapalı mı, kaç kabuk, hacim (cm³). Girdi: Manifold, BufferGeometry ya da üçgen çorbası (Float32Array) */
  denetle(geomYaDaManifold) {
    let m = geomYaDaManifold;
    let sil = false;
    if (!(m instanceof wasm.Manifold)) {
      try {
        m = m instanceof Float32Array ? G.ucgendenManifold(m) : G.manifold(geomYaDaManifold);
        sil = true;
      } catch (e) {
        return { kapali: false, hata: String(e && e.message || e) };
      }
    }
    const durum = m.status();
    let kabuk = null;
    // Kabuk sayımı en pahalı adım ve yalnız atölyede okunur
    if (KABUK_SAY && m.decompose) {
      const parcalar = m.decompose();
      kabuk = parcalar.length;
      parcalar.forEach((x) => x.delete && x.delete());
    }
    const sonuc = {
      kapali: durum === "NoError" || durum === 0,
      durum: String(durum),
      kabuk,
      hacimCm3: m.volume() / 1000,
      ucgen: m.numTri()
    };
    if (sil) m.delete();
    return sonuc;
  }
};
