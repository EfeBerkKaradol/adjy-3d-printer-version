/* ==========================================================================
   OPENSTREETMAP VERİSİ → YEREL HARİTA (metre)

   Overpass yanıtını (out geom) merkezin çevresinde düz bir metre ızgarasına
   çevirir: x doğu, y kuzey. Saf işlev: DOM yok, ağ yok (Node'da da çalışır).

     binalar   [{ halkalar: [[x,y]…][], yM }]   dış halka saat yönü tersine (+),
                                                avlu delikleri saat yönünde (−)
     yollar    [{ cizgi: [[x,y]…], gM, yaya }]  orta çizgi ve gerçek genişlik
     su        halkalar (aynı yön kuralı); deniz kıyı çizgisinden kurulur
     suCizgi   [{ cizgi, gM }]                  dere, ırmak, kanal
     parklar   halkalar

   Halkalar "Positive" dolgu kuralıyla birleşsin diye yönlendirilir: hepsi
   tek kesitte toplanınca dışlar birleşir, delikler yalnız kendi dışından
   düşer.
   ========================================================================== */

export const OVERPASS = "https://overpass-api.de/api/interpreter";
export const NOMINATIM = "https://nominatim.openstreetmap.org/search";

/** Haritanın köşelerine kadar veri gelsin: kare levhanın köşesi yarıçapın √2 katı */
export const SORGU_KAT = 1.42;

const YOL = {
  motorway: 16, trunk: 14, primary: 12, secondary: 10, tertiary: 9,
  motorway_link: 8, trunk_link: 8, primary_link: 7, secondary_link: 7, tertiary_link: 6,
  unclassified: 7, residential: 7, road: 6, busway: 6, living_street: 5,
  pedestrian: 6, service: 4.5, track: 3.5,
};
const YAYA = { footway: 2.5, path: 2.5, cycleway: 2.5, steps: 2.5, bridleway: 2.5 };
const SU_CIZGI = { river: 18, canal: 10, stream: 3 };
const PARK = /^(park|garden|playground)$/;
const YESIL = /^(grass|forest|recreation_ground|village_green|meadow)$/;

/** Overpass sorgusu: merkez çevresinde r metre */
export function overpassSorgusu(lat, lon, r) {
  const a = `(around:${Math.round(r)},${lat.toFixed(6)},${lon.toFixed(6)})`;
  return `[out:json][timeout:90];
(
  way["building"]${a};
  relation["building"]["type"="multipolygon"]${a};
  way["highway"]${a};
  way["natural"="water"]${a};
  relation["natural"="water"]${a};
  way["waterway"~"^(riverbank|river|canal|stream)$"]${a};
  relation["waterway"="riverbank"]${a};
  way["natural"="coastline"]${a};
  way["leisure"~"^(park|garden|playground)$"]${a};
  relation["leisure"="park"]${a};
  way["landuse"~"^(grass|forest|recreation_ground|village_green|meadow)$"]${a};
  way["natural"="wood"]${a};
);
out geom;`;
}

// ---------------------------------------------------------------- YARDIMCILAR
export function alan(h) {
  let a = 0;
  for (let i = 0, j = h.length - 1; i < h.length; j = i++) a += (h[j][0] - h[i][0]) * (h[j][1] + h[i][1]);
  return a / 2; // saat yönü tersine pozitif
}
function yonle(h, pozitif) {
  const a = alan(h);
  return (a > 0) === pozitif ? h : h.slice().reverse();
}
const anahtar = (p) => Math.round(p[0] * 1000) + "," + Math.round(p[1] * 1000);
const kapaliMi = (c) => c.length > 3 && anahtar(c[0]) === anahtar(c[c.length - 1]);
const acik = (c) => (kapaliMi(c) ? c.slice(0, -1) : c);

/** Parça parça çizgileri uç uca ekleyip kapalı halkalara çevirir (yön serbest) */
export function halkalaraBirlestir(cizgiler) {
  const kalan = cizgiler.filter((c) => c && c.length >= 2).map((c) => c.slice());
  const halkalar = [];
  while (kalan.length) {
    let c = kalan.pop();
    let ilerledi = true;
    while (!kapaliMi(c) && ilerledi) {
      ilerledi = false;
      const son = anahtar(c[c.length - 1]);
      for (let i = 0; i < kalan.length; i++) {
        const d = kalan[i];
        if (anahtar(d[0]) === son) c = c.concat(d.slice(1));
        else if (anahtar(d[d.length - 1]) === son) c = c.concat(d.slice(0, -1).reverse());
        else continue;
        kalan.splice(i, 1);
        ilerledi = true;
        break;
      }
    }
    if (kapaliMi(c)) halkalar.push(acik(c));
  }
  return halkalar.filter((h) => h.length >= 3);
}

function sayiOku(s) {
  if (s == null) return NaN;
  const m = String(s).replace(",", ".").match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : NaN;
}

/** Bina yüksekliği (m): height → kat × 3 m → 6–9 m (kimliğe göre sabit) */
export function binaYuksekligi(tags, id) {
  const h = sayiOku(tags.height);
  if (h > 1 && h < 1000) return h;
  const k = sayiOku(tags["building:levels"]);
  if (k > 0 && k < 300) return k * 3 + (sayiOku(tags["roof:levels"]) > 0 ? 1.5 : 0);
  return 6 + ((Number(id) || 0) % 7) / 2;
}

// ---------------------------------------------------------------- KIYI ÇİZGİSİ
/**
 * Kıyı çizgileri (karada solda, deniz sağda) → kutu [−B, B]² içinde deniz
 * çokgenleri. Uç uca eklenen zincirler kutuya kırpılır; her parça kutu
 * kenarına çıktığı yerden, kenar boyunca saat yönünde bir sonraki parçanın
 * girişine yürünerek kapatılır. Kapalı halkalar adadır (delik).
 */
export function denizKur(kiyilar, B) {
  // Yönlü birleştirme: son nokta → bir sonrakinin ilk noktası
  const kalan = kiyilar.filter((c) => c.length >= 2).map((c) => c.slice());
  const zincir = [];
  const adalar = [];
  while (kalan.length) {
    let c = kalan.pop();
    for (let ilerledi = true; ilerledi && !kapaliMi(c);) {
      ilerledi = false;
      const son = anahtar(c[c.length - 1]);
      const bas = anahtar(c[0]);
      for (let i = 0; i < kalan.length; i++) {
        const d = kalan[i];
        if (anahtar(d[0]) === son) c = c.concat(d.slice(1));
        else if (anahtar(d[d.length - 1]) === bas) c = d.concat(c.slice(1));
        else continue;
        kalan.splice(i, 1);
        ilerledi = true;
        break;
      }
    }
    if (kapaliMi(c)) adalar.push(acik(c));
    else zincir.push(c);
  }

  // Kutuya kırp (Liang–Barsky); her parçanın kutudan giriş ve çıkış noktası
  const parcalar = [];
  const kenarda = (p) => Math.abs(Math.abs(p[0]) - B) < 1e-9 || Math.abs(Math.abs(p[1]) - B) < 1e-9;
  for (const c of zincir) {
    let p = null;
    for (let i = 0; i + 1 < c.length; i++) {
      const a = c[i], b = c[i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      let t0 = 0, t1 = 1;
      let tamam = true;
      for (const [pp, qq] of [[-dx, a[0] + B], [dx, B - a[0]], [-dy, a[1] + B], [dy, B - a[1]]]) {
        if (Math.abs(pp) < 1e-12) {
          if (qq < 0) { tamam = false; break; }
        } else {
          const r = qq / pp;
          if (pp < 0) { if (r > t1) { tamam = false; break; } if (r > t0) t0 = r; }
          else { if (r < t0) { tamam = false; break; } if (r < t1) t1 = r; }
        }
      }
      if (!tamam) {
        if (p) { parcalar.push(p); p = null; }
        continue;
      }
      const P0 = [a[0] + t0 * dx, a[1] + t0 * dy];
      const P1 = [a[0] + t1 * dx, a[1] + t1 * dy];
      // Parça ya kenardan girer (t0 > 0) ya da zincirin kutu içindeki ilk noktasında başlar
      if (!p) p = { n: [P0], giris: t0 > 0 || kenarda(a), cikis: false };
      p.n.push(P1);
      if (t1 < 1) { p.cikis = true; parcalar.push(p); p = null; }
    }
    if (p) parcalar.push(p);
  }
  const gecerli = parcalar.filter((p) => p.giris && p.cikis && p.n.length >= 2);

  const T = 8 * B;
  const cevre = (q) => {
    const [x, y] = q;
    if (Math.abs(y) >= Math.abs(x)) return y < 0 ? x + B : 4 * B + (B - x);
    return x > 0 ? 2 * B + (y + B) : 6 * B + (B - y);
  };
  const KOSE = [[0, [-B, -B]], [2 * B, [B, -B]], [4 * B, [B, B]], [6 * B, [-B, B]]];
  for (const p of gecerli) {
    p.tg = cevre(p.n[0]);
    p.tc = cevre(p.n[p.n.length - 1]);
  }
  const deniz = [];
  const kullanildi = new Set();
  for (const ilk of gecerli) {
    if (kullanildi.has(ilk)) continue;
    const poli = [];
    let simdi = ilk;
    for (let guvenlik = 0; guvenlik <= gecerli.length; guvenlik++) {
      kullanildi.add(simdi);
      poli.push(...simdi.n);
      // Çıkıştan saat yönünde (çevre değeri azalarak) ilk giriş
      let en = null, enD = Infinity;
      for (const q of gecerli) {
        if (kullanildi.has(q) && q !== ilk) continue;
        let d = (simdi.tc - q.tg + T) % T;
        if (q === simdi && d < 1e-9) d = T; // kendine tam tur
        if (d < enD) { enD = d; en = q; }
      }
      if (!en) break;
      const koseler = KOSE.map(([t, k]) => [((simdi.tc - t + T) % T) || T, k]).filter(([d]) => d < enD).sort((a, b) => a[0] - b[0]);
      for (const [, k] of koseler) poli.push(k);
      if (en === ilk) break;
      simdi = en;
    }
    if (poli.length >= 3) deniz.push(yonle(poli, true));
  }
  const halkalar = deniz.slice();
  // Açık kıyı yok ama ada var: çevresi denizdir
  if (!gecerli.length && adalar.length) halkalar.push([[-B, -B], [B, -B], [B, B], [-B, B]]);
  for (const a of adalar) halkalar.push(yonle(a, false));
  return halkalar;
}

// ---------------------------------------------------------------- AYRIŞTIRMA
/**
 * @param json   Overpass yanıtı ({ elements })
 * @param lat0   merkez enlemi
 * @param lon0   merkez boylamı
 * @param B      kıyı denizinin kurulacağı kutunun yarı kenarı (m)
 */
export function osmCoz(json, lat0, lon0, B) {
  const kx = Math.cos((lat0 * Math.PI) / 180) * 111320;
  const ky = 110540;
  const izdus = (g) => (g || []).filter((n) => n && Number.isFinite(n.lat)).map((n) => [(n.lon - lon0) * kx, (n.lat - lat0) * ky]);

  const v = { binalar: [], yollar: [], su: [], suCizgi: [], parklar: [] };
  const kiyilar = [];

  /** İlişki üyelerinden dış ve iç halkalar */
  function iliskiHalkalari(el) {
    const dis = [], ic = [];
    for (const m of el.members || []) {
      if (m.type !== "way" || !m.geometry) continue;
      (m.role === "inner" ? ic : dis).push(izdus(m.geometry));
    }
    return [
      ...halkalaraBirlestir(dis).map((h) => yonle(h, true)),
      ...halkalaraBirlestir(ic).map((h) => yonle(h, false)),
    ];
  }

  for (const el of json.elements || []) {
    const t = el.tags || {};
    if (el.type === "way") {
      const c = izdus(el.geometry);
      if (c.length < 2) continue;
      const kapali = kapaliMi(c);
      if (t.building && t.building !== "no") {
        if (kapali) v.binalar.push({ halkalar: [yonle(acik(c), true)], yM: binaYuksekligi(t, el.id) });
        continue;
      }
      if (t.highway) {
        if (t.tunnel && t.tunnel !== "no") continue;
        if (t.covered === "yes" || Number(t.layer) < 0) continue;
        if (t.area === "yes" && kapali) continue;
        const g = YOL[t.highway] ?? YAYA[t.highway];
        if (g == null) continue;
        const gEtiket = sayiOku(t.width);
        v.yollar.push({ cizgi: c, gM: gEtiket > 1 && gEtiket < 60 ? gEtiket : g, yaya: t.highway in YAYA });
        continue;
      }
      if (t.natural === "coastline") { kiyilar.push(c); continue; }
      if ((t.natural === "water" || t.waterway === "riverbank") && kapali) {
        v.su.push(yonle(acik(c), true));
        continue;
      }
      if (t.waterway in SU_CIZGI) {
        const gEtiket = sayiOku(t.width);
        v.suCizgi.push({ cizgi: c, gM: gEtiket > 1 && gEtiket < 300 ? gEtiket : SU_CIZGI[t.waterway], dere: t.waterway === "stream" });
        continue;
      }
      if (kapali && (PARK.test(t.leisure || "") || YESIL.test(t.landuse || "") || t.natural === "wood")) {
        v.parklar.push(yonle(acik(c), true));
      }
    } else if (el.type === "relation") {
      if (t.building) {
        const h = iliskiHalkalari(el);
        if (h.length) v.binalar.push({ halkalar: h, yM: binaYuksekligi(t, el.id) });
      } else if (t.natural === "water" || t.waterway === "riverbank") {
        v.su.push(...iliskiHalkalari(el));
      } else if (t.leisure === "park") {
        v.parklar.push(...iliskiHalkalari(el));
      }
    }
  }
  if (kiyilar.length) v.su.push(...denizKur(kiyilar, B));
  return v;
}

/** Nominatim sonucu → kısa yer adı (ilk iki parça) */
export function kisaAd(sonuc) {
  const a = sonuc.address || {};
  const ilk = sonuc.name || String(sonuc.display_name || "").split(",")[0].trim();
  const sehir = a.city || a.town || a.province || a.state || "";
  return sehir && sehir !== ilk ? `${ilk}, ${sehir}` : ilk;
}
