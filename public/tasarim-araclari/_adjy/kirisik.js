// three/addons toCreasedNormals'ın hızlısı: aynı sonuç. Asıl sürüm her köşe
// için metin anahtar ve nesne açıyordu; telefonda modelin açılışını yarım
// saniyeye yakın geciktiriyordu. Burada köşeler tamsayı ızgarada, tipli
// dizilerle eşleşir.
import { BufferAttribute } from "three";

export function toCreasedNormals(geometry, creaseAngle = Math.PI / 3) {
  const esik = Math.cos(creaseAngle);
  const CARP = (1 + 1e-10) * 1e2;
  const sonuc = geometry.index ? geometry.toNonIndexed() : geometry;
  const oz = sonuc.attributes.position;
  const n = oz.count;
  let p = oz.array;
  if (oz.isInterleavedBufferAttribute || oz.normalized || oz.itemSize !== 3) {
    p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p[i * 3] = oz.getX(i); p[i * 3 + 1] = oz.getY(i); p[i * 3 + 2] = oz.getZ(i); }
  }

  const ucgen = Math.floor(n / 3);
  const yuz = new Float64Array(ucgen * 3);
  for (let i = 0; i < ucgen; i++) {
    const a = i * 9;
    const bx = p[a + 3], by = p[a + 4], bz = p[a + 5];
    const ux = p[a + 6] - bx, uy = p[a + 7] - by, uz = p[a + 8] - bz;
    const vx = p[a] - bx, vy = p[a + 1] - by, vz = p[a + 2] - bz;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    const b = Math.sqrt(x * x + y * y + z * z) || 1;
    yuz[i * 3] = x / b; yuz[i * 3 + 1] = y / b; yuz[i * 3 + 2] = z / b;
  }

  // Aynı yerdeki köşeler tek halkada: bas[yuva] → sonraki[köşe] → …
  const boy = 2 ** Math.ceil(Math.log2(Math.max(16, n * 2)));
  const maske = boy - 1;
  const bas = new Int32Array(boy).fill(-1);
  const sonraki = new Int32Array(n);
  const yuva = new Int32Array(n);
  const kx = new Int32Array(n), ky = new Int32Array(n), kz = new Int32Array(n);
  for (let i = 0; i < ucgen * 3; i++) {
    const x = (kx[i] = ~~(p[i * 3] * CARP)), y = (ky[i] = ~~(p[i * 3 + 1] * CARP)), z = (kz[i] = ~~(p[i * 3 + 2] * CARP));
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791);
    h = (h ^ (h >>> 15)) & maske;
    while (bas[h] !== -1 && (kx[bas[h]] !== x || ky[bas[h]] !== y || kz[bas[h]] !== z)) h = (h + 1) & maske;
    sonraki[i] = bas[h];
    bas[h] = i;
    yuva[i] = h;
  }

  const normal = new Float32Array(n * 3);
  for (let i = 0; i < ucgen * 3; i++) {
    const f = Math.floor(i / 3) * 3;
    const nx = yuz[f], ny = yuz[f + 1], nz = yuz[f + 2];
    let x = 0, y = 0, z = 0;
    for (let j = bas[yuva[i]]; j !== -1; j = sonraki[j]) {
      const g = Math.floor(j / 3) * 3;
      if (nx * yuz[g] + ny * yuz[g + 1] + nz * yuz[g + 2] > esik) { x += yuz[g]; y += yuz[g + 1]; z += yuz[g + 2]; }
    }
    const b = Math.sqrt(x * x + y * y + z * z) || 1;
    normal[i * 3] = x / b; normal[i * 3 + 1] = y / b; normal[i * 3 + 2] = z / b;
  }
  sonuc.setAttribute("normal", new BufferAttribute(normal, 3));
  return sonuc;
}
