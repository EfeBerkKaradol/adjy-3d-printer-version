/* ==========================================================================
   ADRES KABARTMA HARİTA — GEOMETRİ (saf; DOM yok, Node'da da çalışır)

   Harita verisi (osm.js, metre) → levha üstünde renk renk ayrı katılar:

     taban   levha (3 mm) + çevre çerçevesi ve yazı bandı (+1,6 mm)
             + yollar (+0,6 mm şerit); su yerinde 1,2 mm cep
     binalar OSM çokgenleri, yüksekliğe göre gruplanır: her grup tek
             kesitte birleşir (bozuk/kendini kesen çokgen düzelir),
             levhaya kırpılır, tek seferde yükselir; gruplar tek boolean
             birleşimle toplanır (binlerce bina donmadan)
     su      cebin içinde 0,6 mm katman: yüzü tabandan 0,6 mm aşağıda
     park    isteğe bağlı, tabandan 0,4 mm yüksek
     işaret  ortada kalp / yıldız / iğne ve bantta kabartma yazı (aynı renk)

   Bütün katılar manifold-3d işlemlerinden çıkar (kapalı). Renkler üst üste
   binmez: her renk ötekilerinin izdüşümünden düşülür. Z = 0 tabla, mm.
   ========================================================================== */
import { G } from "../../_adjy/geo.js";

export const OLCU = {
  taban: 3, // levha kalınlığı
  cerceve: 4, // çevre çerçevesinin genişliği
  kenarYuk: 1.6, // çerçeve ve bant, tabanın üstünde
  yolYuk: 0.6,
  suCukur: 0.6, // su yüzü tabanın bu kadar altında
  suKalin: 0.6,
  parkYuk: 0.4,
  yaziYuk: 0.8,
  binaMin: 1.2,
  binaMax: 18,
  binaAdim: 0.4, // yükseklik grupları (0,2 mm katmanın katı)
  isaretPay: 1.0, // işaretin çevresinde boşluk
  enInce: 0.8, // yol şeridi en az bu kadar geniş
  enKucuk: 2, // mm²: bundan küçük bina ve su parçası atılır
};
export const SINIR = {
  kenar: [100, 200], yaricap: [150, 600], abartma: [0.5, 3],
  yayaSinir: 350, // m: bu yarıçapa kadar yaya yolları ve dereler de çizilir
};
const TABLA = 236;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const kat = (v, adim = 0.2) => Math.round(v / adim) * adim;

// ---------------------------------------------------------------- YERLEŞİM
export function yerlesim(a) {
  const L = clamp(Number(a.kenar) || 150, SINIR.kenar[0], Math.min(SINIR.kenar[1], TABLA));
  const R = L / 2;
  const ic = R - OLCU.cerceve;
  const r = clamp(Number(a.yaricap) || 300, SINIR.yaricap[0], SINIR.yaricap[1]);
  const daire = a.bicim === "daire";
  const yaziVar = !!(String(a.yazi1 || "").trim() || String(a.yazi2 || "").trim());
  // Yazı bandı: karede alt kenar şeridi, dairede alttaki daire kesimi
  const bant = !yaziVar ? OLCU.cerceve : daire ? clamp(kat(L * 0.22, 0.5), 22, 44) : clamp(kat(L * 0.15, 0.5), 16, 30);
  const altY = -R + bant;
  // Seçilen yer görünen harita alanının ortasına gelir (karede bant altı keser,
  // merkez yukarı kayar; daire simetrik kalsın diye levha ortasında)
  const yc = daire ? 0 : (altY + ic) / 2;
  return { L, R, ic, r, s: ic / r, daire, bant, altY, yc, yaziVar };
}

/** Yazı satırlarının kutuları (mm, levha merkezli): [{ satir, metin, cx, cy, w, h }] */
export function yaziKutulari(a) {
  const Y = yerlesim(a);
  const m1 = String(a.yazi1 || "").trim(), m2 = String(a.yazi2 || "").trim();
  if (!m1 && !m2) return [];
  const y0 = Y.daire ? -Y.R + Y.bant * 0.24 : -Y.R + 2.6;
  const y1 = Y.altY - 1.8;
  const H = y1 - y0;
  const gen = (alt) => {
    if (!Y.daire) return Y.L - 12;
    const rr = Y.R - 2.5;
    return Math.max(10, 2 * Math.sqrt(Math.max(0, rr * rr - alt * alt)) - 4);
  };
  const kutu = (satir, metin, alt, h) => ({ satir, metin, cx: 0, cy: alt + h / 2, w: gen(alt), h });
  const k = [];
  if (m1 && m2) {
    const h2 = H * 0.3, h1 = H * 0.56;
    k.push(kutu(1, m1, y1 - h1, h1));
    k.push(kutu(2, m2, y0, h2));
  } else {
    const h = H * 0.62;
    k.push(kutu(m1 ? 1 : 2, m1 || m2, y0 + (H - h) / 2, h));
  }
  return k;
}

// ---------------------------------------------------------------- İŞARET
/** İşaretin 2B çizgisi (mm, konum orijinde) */
export function isaretCizgisi(tur, S) {
  const p = [];
  if (tur === "kalp") {
    const k = S / 32;
    for (let i = 0; i < 72; i++) {
      const t = (i / 72) * Math.PI * 2;
      const x = 16 * Math.sin(t) ** 3;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      p.push([x * k, (y + 2.5) * k]);
    }
    return [p];
  }
  if (tur === "yildiz") {
    const R = S / 2, r = R * 0.45;
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const q = i % 2 ? r : R;
      p.push([q * Math.cos(a), q * Math.sin(a)]);
    }
    return [p];
  }
  if (tur === "igne") {
    // Damla biçimli konum iğnesi: ucu tam seçilen yerde, başında delik
    const a = S * 0.32, h0 = S - a;
    const al = Math.acos(a / h0);
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const t = -Math.PI / 2 + al + (i / n) * (2 * Math.PI - 2 * al);
      p.push([a * Math.cos(t), h0 + a * Math.sin(t)]);
    }
    p.push([0, 0]);
    const delik = [];
    for (let i = 0; i < 32; i++) {
      const t = -(i / 32) * Math.PI * 2;
      delik.push([a * 0.42 * Math.cos(t), h0 + a * 0.42 * Math.sin(t)]);
    }
    return [p, delik];
  }
  return [];
}

// ---------------------------------------------------------------- MODEL
/**
 * @param a ayarlar:
 *   bicim "kare"|"daire", kenar mm, yaricap m, abartma, isaret "yok"|"kalp"|"yildiz"|"igne",
 *   park bool, yazi1, yazi2, yaziKontur: [[x,y]…][] (mm, levha merkezli; tarayıcıda
 *   tuvalden çıkarılır), renkler { taban, bina, su, isaret, park }
 * @param veri osm.js çıktısı (metre)
 * @returns { parcalar: [{ ad, anahtar, renk, man, baskiYonu }], olcu, istatistik }
 */
export function modelKur(a, veri) {
  const Y = yerlesim(a);
  const { L, R, ic, s, daire, altY, yc } = Y;
  const k = clamp(Number(a.abartma) || 1.5, SINIR.abartma[0], SINIR.abartma[1]);
  const T = OLCU.taban;
  const CS = G.CS, M = G.M;

  // manifold nesneleri WASM belleğinde: ara sonuçlar sonda silinir
  const cop = [];
  const t = (x) => (cop.push(x), x);
  const bos = () => t(CS.square(0));
  // İsteğe bağlı süre ölçümü (geliştirici): globalThis.__HK_ZAMAN = {}
  const Z = globalThis.__HK_ZAMAN;
  let zOnce = Date.now();
  const olc = (ad) => { if (Z) { const n = Date.now(); Z[ad] = (Z[ad] || 0) + n - zOnce; zOnce = n; } };
  const ac = (cs, d) => t(t(cs.offset(-d, "Miter", 2)).offset(d, "Miter", 2));
  const kucukAt = (cs, en) => {
    const p = cs.decompose();
    const kal = p.filter((q) => q.area() >= en);
    const sonuc = t(CS.compose(kal));
    p.forEach((q) => q.delete());
    return sonuc;
  };
  const mm = (h) => h.map(([x, y]) => [x * s, y * s + yc]);
  const disarida = (h) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of h) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < -R || x0 > R || y1 < -R || y0 > R;
  };

  // Levha ve harita alanı
  const DS = 160;
  const plaka = t(daire ? CS.circle(R, DS) : CS.square([L, L], true));
  const altKutu = [[-R - 1, altY], [R + 1, altY], [R + 1, R + 1], [-R - 1, R + 1]];
  const harita = daire
    ? t(t(CS.circle(ic, DS)).intersect(altKutu))
    : t(new CS([[[-ic, altY], [ic, altY], [ic, ic], [-ic, ic]]], "Positive"));
  const kenar = t(plaka.subtract(harita));

  // İşaret (ortada) ve çevresindeki boşluk
  const S = clamp(L * 0.12, 12, 24);
  const isaretH = isaretCizgisi(a.isaret, S);
  const isaret = isaretH.length ? t(t(new CS(isaretH, "NonZero")).translate([0, yc])) : bos();
  const isaretPay = isaretH.length ? t(isaret.offset(OLCU.isaretPay, "Round", 2, 32)) : bos();

  // ---- Binalar: yükseklik gruplarına ayır
  const gruplar = new Map();
  let binaSay = 0;
  for (const b of veri.binalar || []) {
    const dis = b.halkalar[0];
    if (!dis || dis.length < 3 || disarida(mm(dis))) continue;
    const h = clamp(kat(b.yM * s * k, OLCU.binaAdim), OLCU.binaMin, OLCU.binaMax);
    const anahtar = h.toFixed(1);
    if (!gruplar.has(anahtar)) gruplar.set(anahtar, { h, halkalar: [] });
    gruplar.get(anahtar).halkalar.push(...b.halkalar.map(mm));
    binaSay++;
  }
  // En yüksek gruptan başlanır; her grup kendinden yüksekleri (0,02 mm payla)
  // düşer. Gruplar böylece birbirine değmez ve 3B boolean birleşim yerine
  // ucuz bir "compose" ile tek gövdeye toplanır: binlerce bina donmadan kurulur.
  const binaKes = [];
  let binaEnYuk = 0;
  let binaAyak = bos(); // kurulan binaların izdüşümü (+ pay)
  for (const g of [...gruplar.values()].sort((x, y) => y.h - x.h)) {
    let cs = t(new CS(g.halkalar, "Positive")); // birleşim + bozuk çokgen düzeltme
    cs = t(cs.intersect(harita));
    cs = t(cs.subtract(isaretPay));
    if (binaKes.length) cs = t(cs.subtract(binaAyak));
    cs = ac(cs, 0.3);
    cs = kucukAt(cs, OLCU.enKucuk);
    if (cs.isEmpty()) continue;
    binaKes.push({ h: g.h, cs });
    binaAyak = t(binaAyak.add(t(cs.offset(0.02, "Miter", 2))));
    binaEnYuk = Math.max(binaEnYuk, g.h);
  }
  olc("bina2B");

  // ---- Yollar: orta çizgi → genişlikli şerit (parça dikdörtgenleri + eklem daireleri)
  const yayaDa = Y.r <= SINIR.yayaSinir;
  const daireP = (cx, cy, r) => {
    const p = [];
    for (let i = 0; i < 10; i++) { const u = (i / 10) * Math.PI * 2; p.push([cx + r * Math.cos(u), cy + r * Math.sin(u)]); }
    return p;
  };
  function serit(cizgiler) {
    const poly = [];
    for (const { cizgi, w } of cizgiler) {
      const c = mm(cizgi);
      const r = w / 2;
      for (let i = 0; i + 1 < c.length; i++) {
        const [ax, ay] = c[i], [bx, by] = c[i + 1];
        if (Math.max(ax, bx) < -R - r || Math.min(ax, bx) > R + r || Math.max(ay, by) < -R - r || Math.min(ay, by) > R + r) continue;
        const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy);
        if (l < 1e-6) continue;
        const nx = (-dy / l) * r, ny = (dx / l) * r;
        poly.push([[ax - nx, ay - ny], [bx - nx, by - ny], [bx + nx, by + ny], [ax + nx, ay + ny]]);
        poly.push(daireP(bx, by, r));
        if (i === 0) poly.push(daireP(ax, ay, r));
      }
    }
    return poly.length ? t(new CS(poly, "Positive")) : bos();
  }
  const yolListe = (veri.yollar || []).filter((y) => yayaDa || !y.yaya).map((y) => ({ cizgi: y.cizgi, w: Math.max(OLCU.enInce, y.gM * s) }));
  let yol = serit(yolListe);
  yol = t(yol.intersect(harita));
  yol = t(yol.subtract(binaAyak));
  yol = t(yol.subtract(isaretPay));
  yol = ac(yol, 0.3);

  olc("yol2B");
  // ---- Su: göl/deniz halkaları + ırmak şeritleri
  const suCizgi = (veri.suCizgi || []).filter((c) => yayaDa || !c.dere).map((c) => ({ cizgi: c.cizgi, w: Math.max(1.2, c.gM * s) }));
  const suHalka = (veri.su || []).map(mm);
  let su = t(CS.union([suHalka.length ? t(new CS(suHalka, "Positive")) : bos(), serit(suCizgi)]));
  su = t(su.intersect(harita));
  for (const d of [yol, binaAyak, isaretPay]) su = t(su.subtract(d));
  su = ac(su, 0.4);
  su = kucukAt(su, OLCU.enKucuk);

  olc("su2B");
  // ---- Park (isteğe bağlı)
  let park = bos();
  if (a.park && (veri.parklar || []).length) {
    park = t(new CS((veri.parklar || []).map(mm), "Positive"));
    park = t(park.intersect(harita));
    for (const d of [yol, binaAyak, su, isaretPay]) park = t(park.subtract(d));
    park = ac(park, 0.4);
    park = kucukAt(park, OLCU.enKucuk * 2);
  }

  // ---- Yazı (tarayıcıda tuvalden gelen konturlar)
  let yazi = bos();
  if (Array.isArray(a.yaziKontur) && a.yaziKontur.length) {
    yazi = t(new CS(a.yaziKontur, "EvenOdd"));
    yazi = t(yazi.intersect(t(plaka.offset(-1.5, "Round"))));
    yazi = t(yazi.subtract(t(harita.offset(1.0, "Miter", 2))));
    yazi = kucukAt(yazi, 0.3);
  }

  // ================================================================ KATILAR
  const zKenar = T + OLCU.kenarYuk;
  const suTaban = T - OLCU.suCukur - OLCU.suKalin;
  const yukari = (cs, h, z) => t(t(cs.extrude(h)).translate([0, 0, z]));

  let taban = t(M.union([
    yukari(plaka, T, 0),
    yukari(kenar, zKenar, 0),
    ...(yol.isEmpty() ? [] : [yukari(yol, OLCU.yolYuk, T)]),
  ]));
  if (!su.isEmpty()) taban = t(taban.subtract(yukari(su, T - suTaban + 1, suTaban)));

  if (Z) taban.numTri(); // tembel değerlendirmeyi zorla
  olc("taban3B");
  const binaMan = binaKes.length ? t(M.compose(binaKes.map((b) => yukari(b.cs, b.h, T)))) : null;
  if (Z && binaMan) binaMan.numTri();
  olc("bina3B");
  const suMan = su.isEmpty() ? null : yukari(su, OLCU.suKalin, suTaban);
  const parkMan = park.isEmpty() ? null : yukari(park, OLCU.parkYuk, T);
  const isaretYuk = clamp(kat(binaEnYuk + 2.4, 0.2), 6, 20);
  const isIsaret = isaret.isEmpty() ? [] : [yukari(isaret, isaretYuk, T)];
  const isYazi = yazi.isEmpty() ? [] : [yukari(yazi, OLCU.yaziYuk, zKenar)];
  const isaretMan = isIsaret.length + isYazi.length ? t(M.union([...isIsaret, ...isYazi])) : null;

  const r = a.renkler || {};
  const parcalar = [
    { ad: "Taban, çerçeve ve yollar", anahtar: "taban", renk: r.taban, man: taban },
    binaMan && { ad: "Binalar", anahtar: "bina", renk: r.bina, man: binaMan },
    suMan && { ad: "Su", anahtar: "su", renk: r.su, man: suMan },
    parkMan && { ad: "Yeşil alan", anahtar: "park", renk: r.park, man: parkMan },
    isaretMan && { ad: isIsaret.length ? (isYazi.length ? "İşaret ve yazı" : "İşaret") : "Yazı", anahtar: "isaret", renk: r.isaret, man: isaretMan },
  ].filter(Boolean).map((p) => ({ ...p, baskiYonu: "Levha tablada düz, Z yukarı; parçalar yerinde (çok renkli tek nesne)" }));

  if (Z) parcalar.forEach((p) => p.man.numTri());
  olc("digerleri3B");
  const sakla = new Set(parcalar.map((p) => p.man));
  let enZ = 0;
  for (const p of parcalar) enZ = Math.max(enZ, p.man.boundingBox().max[2]);
  const istatistik = {
    bina: binaSay,
    binaGrup: binaKes.length,
    yol: yolListe.length,
    suAlanCm2: su.area() / 100,
    parkAlanCm2: park.area() / 100,
    binaEnYuk,
    isaretYuk: isIsaret.length ? isaretYuk : 0,
    olcek: s, // mm / m
  };
  for (const x of cop) if (!sakla.has(x)) x.delete();
  return { parcalar, olcu: { x: L, y: L, z: enZ }, yerlesim: Y, istatistik };
}

// ---------------------------------------------------------------- AKTARIM
/** modelKur sonucu → düz diziler (Worker'dan aktarılabilir); manifold nesneleri silinir */
export function paketle(sonuc) {
  const aktar = [];
  const parcalar = sonuc.parcalar.map((p) => {
    const mesh = p.man.getMesh();
    const np = mesh.numProp;
    const nv = mesh.vertProperties.length / np;
    const pos = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) {
      pos[i * 3] = mesh.vertProperties[i * np];
      pos[i * 3 + 1] = mesh.vertProperties[i * np + 1];
      pos[i * 3 + 2] = mesh.vertProperties[i * np + 2];
    }
    const idx = new Uint32Array(mesh.triVerts);
    const durum = p.man.status();
    const denetim = { kapali: durum === "NoError" || durum === 0, hacimCm3: p.man.volume() / 1000, ucgen: p.man.numTri() };
    const kutu = p.man.boundingBox();
    p.man.delete();
    aktar.push(pos.buffer, idx.buffer);
    return { ad: p.ad, anahtar: p.anahtar, renk: p.renk, pos, idx, denetim, kutu: { min: [...kutu.min], max: [...kutu.max] } };
  });
  return { sonuc: { parcalar, olcu: sonuc.olcu, yerlesim: sonuc.yerlesim, istatistik: sonuc.istatistik }, aktar };
}
