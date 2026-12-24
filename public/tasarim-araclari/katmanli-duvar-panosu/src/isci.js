/* Model işçisi: pano ayrı iş parçacığında kurulur; önce taslak, sonra basılacak parçalar */
import { geoHazir, G } from "../../_adjy/geo.js";
import { agDizi, isciBaslat } from "../../_adjy/duvar-ag.js";
import { panoKur, copSil } from "./geometri.js";

function paketle(R) {
  const parcalar = [];
  R.katmanlar.forEach((k, j) => k.parcalar.forEach((p, e) => parcalar.push({ ad: `kat${j + 1}_${e + 1}`, kat: j, z: k.z, aci: p.aci, en: p.en, hacim: p.m.volume(), yuzey: p.m.surfaceArea(), ...agDizi(p.m) })));
  R.cember.forEach((p, e) => parcalar.push({ ad: `cember_${e + 1}`, kat: -1, z: 0, aci: p.aci, en: p.en, hacim: p.m.volume(), yuzey: p.m.surfaceArea(), ...agDizi(p.m) }));
  return { parcalar, aski: R.aski, olcu: R.olcu };
}
export async function kur({ S, A }, ara, devam) {
  await geoHazir();
  try {
    ara(paketle(panoKur(G, S, { ...A, taslak: true })));
    copSil();
    if (!(await devam())) return null;
    return paketle(panoKur(G, S, A));
  } finally { copSil(); }
}
isciBaslat(kur);
