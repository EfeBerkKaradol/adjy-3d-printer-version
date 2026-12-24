/* Model işçisi: heykel ayrı iş parçacığında kurulur (bölme araması 0,2–2 sn sürer) */
import { geoHazir, G } from "../../_adjy/geo.js";
import { agDizi, isciBaslat } from "../../_adjy/duvar-ag.js";
import { heykelKur, baskiDurusu, PIM, copSil } from "./geometri.js";

export async function kur({ S, A }) {
  await geoHazir();
  try {
    const R = heykelKur(G, S, A), parcalar = [];
    const ekle = (ad, tur, serit, m, ek) => parcalar.push({ ad, tur, serit, hacim: m.volume(), yuzey: m.surfaceArea(), ...ek, ...agDizi(m) });
    R.seritler.forEach((s, i) => {
      s.parcalar.forEach((p, k) => {
        const y = [s.dx, 0, s.dz], b = baskiDurusu(p);
        ekle(`serit${i + 1}_${k + 1}`, "serit", i, p.m.translate(y), { baski: agDizi(b), sira: k, say: s.parcalar.length });
      });
      s.pimler.forEach((p, k) => ekle(`pim${i + 1}_${k + 1}`, "pim", i, R.pim.translate([0, 0, -PIM.kal / 2 - 0.2]).rotate([90, 0, 0]).transform(p.mat).translate([s.dx, 0, s.dz]), { sira: k + 0.5, say: s.parcalar.length }));
      s.ayaklar.forEach((p, k) => ekle(`ayak${i + 1}_${k + 1}`, "ayak", i, R.ayak.rotate([-90, S.yatay ? 90 : 180, 0]).translate([p.x + s.dx, 0, p.z + s.dz]), { sira: k ? s.parcalar.length - 1 : 0, say: s.parcalar.length }));
    });
    return {
      parcalar, olcu: R.olcu, kontur: R.kontur,
      ayaklar: R.seritler.map((s) => s.ayaklar.map((p) => [p.x + s.dx, p.z + s.dz])),
      tek: { pim: { ...agDizi(R.pim), hacim: R.pim.volume() }, ayak: { ...agDizi(R.ayak), hacim: R.ayak.volume() } },
    };
  } finally { copSil(); }
}
isciBaslat(kur);
