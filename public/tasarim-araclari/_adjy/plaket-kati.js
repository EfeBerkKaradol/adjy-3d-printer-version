/* Kaide plaketinin katıları (DOM'suz; Worker'da ve Node'da çalışır) — bkz. plaket.js */
export const PLAKET = { t: 2.6, kabart: 0.8 };
/** Plaket (c = 0) ya da yuvası (c: geçme payı). y = 0 ön yüz, arkaya +y; z = 0 alt */
export function plaketKati(M, w, h, c = 0) {
  const { t } = PLAKET, a = w / 2 + c, b = a + 1.6, z0 = c ? -1 : 0.4, y1 = t + c, n = [];
  for (const s of [-1, 1]) n.push([s * a, 0, z0], [s * b, y1, z0], [s * a, 0, h + c], [s * b, y1, h + c - y1]);
  const g = M.hull(n);
  if (!c) return g;
  const o = [];
  for (const s of [-1, 1]) for (const y of [0.01, -3]) o.push([s * a, y, z0], [s * a, y, h + c]);
  return g.add(M.hull(o));
}
/** Harfler: plaketin ön yüzünde (y = 0'dan −0,8'e), dikeyde ortada */
export const harfKati = (CS, dong, h) => CS.ofPolygons(dong, "EvenOdd").extrude(PLAKET.kabart + 0.01).rotate([90, 0, 0]).translate([0, 0.01, h / 2 + 0.2]);
