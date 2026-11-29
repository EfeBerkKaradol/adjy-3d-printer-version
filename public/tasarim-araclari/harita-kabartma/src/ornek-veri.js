/* ==========================================================================
   GÖMÜLÜ ÖRNEK MAHALLE (ağ yokken önizleme ve Node testi)

   Gerçek bir yer değil: elle yazılmış birkaç sokak, bina, gölet, park ve
   güneyde bir kıyı. Overpass yanıtıyla aynı biçimde (out geom) üretilir,
   böylece osm.js'in bütün yolları (avlulu bina ilişkisi, bozuk/kendini
   kesen çokgen, çok küçük bina, iki parçalı kıyı çizgisi) sınanır.
   ========================================================================== */

/** Metre (x doğu, y kuzey) → Overpass düğümü */
function dugumcu(lat0, lon0) {
  const kx = Math.cos((lat0 * Math.PI) / 180) * 111320;
  const ky = 110540;
  return ([x, y]) => ({ lat: lat0 + y / ky, lon: lon0 + x / kx });
}

const dikdortgen = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];

export function ornekOverpass(lat0 = 41.0, lon0 = 29.0) {
  const D = dugumcu(lat0, lon0);
  const el = [];
  let id = 1000;
  const yol = (pts, tags) => el.push({ type: "way", id: id++, tags, geometry: pts.map(D) });
  const alanEkle = (pts, tags) => el.push({ type: "way", id: id++, tags, geometry: pts.map(D) });

  // Sokak ızgarası (80 m aralık) ve bir çapraz cadde
  for (let k = -240; k <= 240; k += 80) {
    yol([[k, -190], [k, 260]], { highway: k === 0 ? "secondary" : "residential" });
    if (k > -200) yol([[-260, k], [260, k]], { highway: k === 80 ? "tertiary" : "residential" });
  }
  yol([[-260, -170], [-120, -60], [40, 40], [260, 230]], { highway: "primary" });
  yol([[60, 150], [90, 175], [140, 165], [170, 140]], { highway: "footway" });
  yol([[-200, 300], [-200, 340]], { highway: "residential", tunnel: "yes" }); // tünel: atlanır

  // Bloklarda binalar (kat sayısı, yükseklik ya da hiçbiri)
  let n = 0;
  for (let bx = -240; bx < 240; bx += 80) {
    for (let by = -160; by < 240; by += 80) {
      if (bx === 80 && by === 80) continue; // gölet ve park bloğu
      for (const [ox, oy] of [[8, 8], [42, 8], [8, 42], [42, 42]]) {
        n++;
        const w = 22 + (n % 5) * 2, h = 20 + (n % 3) * 4;
        const tags = { building: "yes" };
        if (n % 3 === 0) tags["building:levels"] = String(2 + (n % 6));
        else if (n % 7 === 0) tags.height = String(14 + (n % 4) * 9) + " m";
        alanEkle(dikdortgen(bx + ox, by + oy, Math.min(w, 32), Math.min(h, 32)), tags);
      }
    }
  }
  // L biçimli bina
  alanEkle([[-30, 170], [10, 170], [10, 182], [-18, 182], [-18, 210], [-30, 210], [-30, 170]], { building: "apartments", "building:levels": "7" });
  // Avlulu bina (çokgen ilişki: dış + iç halka, dış iki parçalı yol)
  el.push({
    type: "relation", id: id++, tags: { type: "multipolygon", building: "yes", height: "21" },
    members: [
      { type: "way", ref: 1, role: "outer", geometry: [[-150, 170], [-100, 170], [-100, 220]].map(D) },
      { type: "way", ref: 2, role: "outer", geometry: [[-100, 220], [-150, 220], [-150, 170]].map(D) },
      { type: "way", ref: 3, role: "inner", geometry: dikdortgen(-138, 182, 26, 26).map(D) },
    ],
  });
  // Kendini kesen (papyon) bina ve çok küçük bir kulübe
  alanEkle([[170, -70], [200, -40], [200, -70], [170, -40], [170, -70]], { building: "yes" });
  alanEkle(dikdortgen(-60, -100, 1.2, 1.2), { building: "shed" });
  // Yüksek kule (18 mm sınırına dayanır)
  alanEkle(dikdortgen(-55, 95, 18, 18), { building: "yes", height: "160" });

  // Gölet ve park
  const golet = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    golet.push([120 + 28 * Math.cos(a) + 6 * Math.sin(3 * a), 115 + 20 * Math.sin(a)]);
  }
  golet[golet.length - 1] = golet[0];
  alanEkle(golet, { natural: "water" });
  alanEkle(dikdortgen(84, 84, 72, 72), { leisure: "park" });

  // Kıyı: batıdan doğuya (kara solda = kuzeyde, deniz güneyde), iki parça
  const kiyi = [];
  for (let x = -700; x <= 700; x += 50) kiyi.push([x, -205 + 14 * Math.sin(x / 70)]);
  yol(kiyi.slice(0, 16), { natural: "coastline" });
  yol(kiyi.slice(15), { natural: "coastline" });
  // Dere
  yol([[-260, 120], [-210, 135], [-170, 128], [-125, 140]], { waterway: "stream" });

  return { version: 0.6, generator: "ADJY ornek", elements: el };
}

export const ORNEK_MERKEZ = { lat: 41.0, lon: 29.0, ad: "Örnek mahalle" };
