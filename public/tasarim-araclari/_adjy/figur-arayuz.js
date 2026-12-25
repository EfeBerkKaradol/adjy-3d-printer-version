/* ==========================================================================
   FİGÜR ARAÇLARI — ortak arayüz (kule kalemlik, sahneli top, taşıyıcı heykel)

   Araç kendi geometrisini ve ayar okuyucusunu verir; sahne, renkler, yazı
   konturu, parçalar görünümü, hazır paketler, STL/CSV ve Blender dışa
   aktarımı burada.

   Parça (geometriden): { ad, grup, m (yerinde), b (baskı duruşunda), ac: [x, y, z] açılma }
   Grup: tek renk, tek tabla. STL baskı duruşunda, yan yana dizilmiş çıkar.
   ========================================================================== */
import {
  THREE, el, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi, maske, konturlar, formBagla, alanlariYaz, tabloYaz, sureYaz,
} from "./arac-ortak.js";
import { geoHazir, G } from "./geo.js";
import { agYap, copSil, tablaDiz, tut, sil } from "./kati-ortak.js";

export { THREE, el, clamp, G };
if (VITRIN) document.documentElement.classList.add("yb-vitrin");

export const RENK = {
  beyaz: ["Beyaz", "#f3f1ea"], krem: ["Krem", "#e6d9bb"], kum: ["Kum", "#c8a283"], tas: ["Taş grisi", "#9b9d9e"], antrasit: ["Antrasit", "#4a4d52"], siyah: ["Siyah", "#1b1b1f"],
  altin: ["Altın (ipek)", "#c9a03c"], bakir: ["Bakır (ipek)", "#b87a58"], gumus: ["Gümüş (ipek)", "#9ea4ac"],
  ceviz: ["Ceviz", "#6d4930"], kahve: ["Kahverengi", "#4f3323"], toprak: ["Pişmiş toprak", "#b9583a"], hardal: ["Hardal", "#dd9f2f"], sari: ["Sarı", "#f2c21a"], turuncu: ["Turuncu", "#ee7a1f"],
  kirmizi: ["Kırmızı", "#bf2830"], bordo: ["Bordo", "#8a1c34"], pembe: ["Toz pembe", "#eba3bd"], mor: ["Mor", "#6b4a9b"], lacivert: ["Lacivert", "#1f2f5c"], mavi: ["Mavi", "#2a6fd6"], buz: ["Buz mavi", "#a9cbe0"],
  adacayi: ["Adaçayı", "#a3bb8e"], yosun: ["Yosun yeşili", "#6c8847"], koyuyesil: ["Koyu yeşil", "#1f5a3c"],
};
export const IPEK = new Set(["altin", "bakir", "gumus"]);
export const YAZI_TIPI = {
  klasik: { aile: '"FG Cormorant"', agirlik: 700, ad: "Klasik" },
  modern: { aile: '"FG Poppins"', agirlik: 700, ad: "Modern" },
  el: { aile: '"Pacifico"', agirlik: 400, ad: "El yazısı" },
  daktilo: { aile: '"FG Zilla"', agirlik: 700, ad: "Daktilo" },
};
export const f1 = (v, n = 1) => v.toFixed(n).replace(".", ",");
export const sec = (id, liste) => (liste.includes(el(id).value) ? el(id).value : liste[0]);
export const renkOku = (id) => (RENK[el(id).value] ? el(id).value : "beyaz");

const olcer = document.createElement("canvas").getContext("2d");
/**
 * Satırların kabartma konturu (mm, ortalı): satir [{ m, h }] büyük harf boyu;
 * enCok'a sığmayan satır küçülür. Döner { dong, w, h } ya da null.
 */
export function yaziKontur(satir, tipAd, enCok, { ara = 1.4, kalin = 0.3 } = {}) {
  const l = satir.filter((s) => s.m).map((s) => ({ ...s, m: tipAd === "klasik" ? s.m.replace(/i/g, "i̇") : s.m }));
  if (!l.length) return null;
  const tip = YAZI_TIPI[tipAd] || YAZI_TIPI.klasik, font = (b) => `${tip.agirlik} ${b}px ${tip.aile}, "Geist", sans-serif`;
  for (const s of l) {
    olcer.font = font(100);
    const o = olcer.measureText(s.m), r = olcer.measureText("H");
    const gen = o.width / 100, ust = o.actualBoundingBoxAscent / 100, alt = o.actualBoundingBoxDescent / 100;
    s.boy = Math.min(s.h / (r.actualBoundingBoxAscent / 100), (enCok - 1) / gen, (s.h * 1.45) / (ust + alt));
    s.ust = ust * s.boy; s.alt = alt * s.boy; s.w = gen * s.boy;
  }
  const H = l.reduce((t, s) => t + s.ust + s.alt, 0) + ara * (l.length - 1), W = Math.max(...l.map((s) => s.w));
  const m = maske(W + 6, H + 6, 24, (c) => {
    c.scale(1, -1);
    c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round"; c.lineWidth = kalin;
    let y = -H / 2;
    for (const s of l) { c.font = font(s.boy); y += s.ust; c.fillText(s.m, 0, y); c.strokeText(s.m, 0, y); y += s.alt + ara; }
  });
  const dong = konturlar(m, 0.02).map((d) => d.map((p) => [p.x, p.y]));
  if (!dong.length) return null;
  let x0 = 1e9, x1 = -1e9;
  for (const d of dong) for (const [x] of d) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  return { dong: dong.map((d) => d.map(([x, y]) => [x - (x0 + x1) / 2, y])), w: x1 - x0, h: H };
}

/** Müşterinin yazdığı yazı paketle değişmez; yalnız boş ya da örnek yazı değişir */
export function yaziKoru(HAZIR, alanlar) {
  const ornek = new Set(Object.values(HAZIR).flatMap((h) => alanlar.map((a) => h[a])).filter(Boolean));
  return (h) => (alanlar.every((a) => { const v = el(a).value.trim(); return !v || ornek.has(v); }) ? h : Object.fromEntries(Object.entries(h).filter(([k]) => !alanlar.includes(k))));
}

/**
 * @param T { on, genel ("__ADJY_KK"), dosya, gruplar: { grup: ad }, oku() → P { renk: { grup: renkAnahtarı ya da "#…" } }, imza(P),
 *   kur(P) → { parca, olcu }, olcu(SON) → yazı, olcum(grup, { V, A, h, n }) → { g, sa }, tablo(SON) → satırlar, bilgi(SON) → csv satırları,
 *   ust: { yazıGrubu: altındakiGrup } (tek nesne, renk değişimiyle basılır), HAZIR, yaziAlan: [], ilk, bakis, esik(grup), ekSahne(SON), altBosluk }
 */
export async function aracKur(T) {
  const { on, gruplar } = T, $ = (id) => el(`${on}-${id}`), GR = Object.keys(gruplar);
  const S_ = sahneKur({ tuval: $("tuval"), kutu: document.querySelector(".yb-sahne") });
  S_.bakis.set(...(T.bakis || [-0.32, -1, 0.34]));
  S_.izgara.visible = false;
  const MAT = Object.fromEntries(GR.map((k) => [k, malzeme(0xffffff)]));
  const boya = (P) => {
    for (const k of GR) {
      const r = P.renk[k] || "beyaz", ipek = IPEK.has(r);
      MAT[k].color.set(RENK[r]?.[1] || r);
      MAT[k].roughness = ipek ? 0.34 : 0.6;
      MAT[k].metalness = ipek ? 0.22 : 0;
    }
  };
  const UST = new Set(Object.entries(T.ust || {}).flat());
  function birlikte(parca, k) {
    const alt = T.ust[k] || k, b = parca.filter((p) => p.grup === alt).map((p) => p.b.boundingBox()), s = [0, 1, 2].map((i) => -Math.min(...b.map((q) => q.min[i])));
    return parca.filter((p) => p.grup === k).map((p) => p.b.translate(s));
  }
  let SON = null, imza = "", gorunum = "montaj";

  function kur() {
    const P = T.oku();
    boya(P);
    S_.kirli = true;
    const yeni = T.imza(P);
    if (!SON || yeni !== imza) {
      imza = yeni;
      const R = T.kur(P), geo = [], kati = {}, tabla = {}, boyutlar = {};
      for (const p of R.parca) {
        const { pos, nor } = agYap(p.m, T.esik?.(p.grup, P) ?? 34), g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
        geo.push({ ad: p.ad, grup: p.grup, ac: p.ac || [0, 0, 0], g });
      }
      for (const k of GR) {
        const l = R.parca.filter((p) => p.grup === k).map((p) => p.b);
        if (!l.length) continue;
        kati[k] = { V: 0, A: 0, h: 0, n: l.length };
        for (const m of l) { const b = m.boundingBox(); kati[k].V += m.volume(); kati[k].A += m.surfaceArea(); kati[k].h = Math.max(kati[k].h, b.max[2] - b.min[2]); }
        // Tabla düzeni hemen, ağı STL istenince: katılar bir sonraki kuruluma kadar saklanır
        // (kabartma yazı ile altındaki parça dizilmez: aynı orijinde kalır)
        tabla[k] = tut(UST.has(k) ? birlikte(R.parca, k) : tablaDiz(G, l, 200));
        boyutlar[k] = [0, 1, 2].map((i) => Math.max(...tabla[k].map((m) => m.boundingBox().max[i])));
      }
      if (SON) for (const l of Object.values(SON.tabla)) for (const m of l) sil(m);
      copSil();
      S_.modeliYaz(geo.map((p) => { const m = ag(p.g, MAT[p.grup], p.ad); m.userData.ac = p.ac; m.userData.grup = p.grup; return m; }));
      const kutle = Object.fromEntries(Object.entries(kati).map(([k, v]) => [k, T.olcum(k, v, P)]));
      SON = { P, o: R.olcu, geo, kati, tabla, boyutlar, kutle, olcum: { kutleG: Object.values(kutle).reduce((t, x) => t + x.g, 0), sureSaat: Object.values(kutle).reduce((t, x) => t + x.sa, 0) } };
      yerlestir();
    } else SON.P = P;
    bilgiYaz();
    window[T.genel] = {
      hazir: true, olcum: SON.olcum, olcu: T.olcu(SON), blender: blenderPaketi, gorunum: gorunumSec, sahne: S_,
      durum: () => ({ ...SON.o, kati: SON.kati, kutle: SON.kutle, olcum: SON.olcum, boyutlar: SON.boyutlar, parca: SON.geo.map((p) => p.ad) }),
      stl: () => Object.fromEntries(Object.keys(SON.tabla).map((k) => [k, b64(tablaGeo(k))])),
    };
  }

  // ---------- görünüm
  let taze = 0;
  function yerlestir() {
    if (!SON) return;
    const a = gorunum === "parca" ? 1 : 0;
    for (const m of S_.model.children) m.position.set(...m.userData.ac.map((v) => v * a));
    S_.model.updateMatrixWorld(true);
    S_.kutu.setFromObject(S_.model);
    S_.isik(S_.kutu);
    // Alttaki görünüm düğmeleri modeli örtmesin
    S_.kutu.min.z -= (innerWidth < 760 ? 0.26 : 0.16) * (S_.kutu.max.z - S_.kutu.min.z);
    if (!S_.elleOynandi) S_.ortala();
    S_.kirli = true;
    clearTimeout(taze);
    taze = setTimeout(() => { S_.kirli = true; }, 320);
  }
  function gorunumSec(g) {
    gorunum = g;
    for (const k of ["montaj", "parca"]) $(`gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
    S_.elleOynandi = false;
    yerlestir();
  }
  for (const k of ["montaj", "parca"]) $(`gor-${k}`).addEventListener("click", () => gorunumSec(k));

  // ---------- bilgi ve çıktı
  const renkAdi = (k) => RENK[SON.P.renk[k]]?.[0] || "Krem";
  function bilgiYaz() {
    $("olcu-yazi").textContent = T.olcu(SON);
    for (const k of GR) $(`stl-${k}`).hidden = !SON.tabla[k];
    tabloYaz($("tablo"), [
      ...T.tablo(SON),
      ...GR.filter((k) => SON.kati[k]).map((k) => [gruplar[k], `${SON.kati[k].n} parça · ${f1(SON.kutle[k].g, 0)} g · ${sureYaz(SON.kutle[k].sa)} · ${renkAdi(k)}`]),
      ["Filament (PLA)", `${f1(SON.olcum.kutleG, 0)} g`], ["Baskı süresi ≈", sureYaz(SON.olcum.sureSaat)],
    ]);
  }
  function tablaGeo(k) {
    const l = SON.tabla[k].map((m) => agYap(m).pos), n = l.reduce((t, p) => t + p.length, 0), pos = new Float32Array(n);
    let i = 0;
    for (const p of l) { pos.set(p, i); i += p.length; }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }
  const ad = (k) => `${T.dosya}_${dosyaAdi(gruplar[k])}_${dosyaAdi(renkAdi(k))}`;
  for (const k of GR) $(`stl-${k}`).addEventListener("click", () => { if (SON?.tabla[k]) indir(stl([tablaGeo(k)], ad(k)), `${ad(k)}.stl`, "model/stl"); });
  $("csv").addEventListener("click", () => {
    if (SON) indir(csv([["Alan", "Deger"], ["Olcu", T.olcu(SON)], ...T.bilgi(SON), ...GR.filter((k) => SON.kati[k]).map((k) => [`${dosyaAdi(gruplar[k])}_rengi`, renkAdi(k)]),
      ["Kutle_g", SON.olcum.kutleG.toFixed(1)], ["Sure_sa", SON.olcum.sureSaat.toFixed(2)]]), `${T.dosya}_bilgi.csv`, "text/csv;charset=utf-8");
  });
  function b64(g) {
    const u = new Uint8Array(stl([g], T.dosya));
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  }
  /** Blender için: her parça yerinde; renk ve açılma bilgisiyle */
  function blenderPaketi() {
    return {
      bilgi: { ...SON.o, parca: SON.geo.map((p) => ({ ad: p.ad, grup: p.grup, ac: p.ac, renk: RENK[SON.P.renk[p.grup]]?.[1] || SON.P.renk[p.grup], ipek: IPEK.has(SON.P.renk[p.grup]) })) },
      stl: Object.fromEntries(SON.geo.map((p) => [p.ad, b64(p.g)])),
    };
  }

  // ---------- hazır paketler ve bağlantılar
  const koru = yaziKoru(T.HAZIR, T.yaziAlan || []);
  document.querySelectorAll("[data-hazir]").forEach((b) => b.addEventListener("click", () => {
    alanlariYaz(koru(T.HAZIR[b.dataset.hazir]));
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
    S_.elleOynandi = false;
    S_.yenile?.();
  }));
  let gecikme = null;
  formBagla(() => { T.formDegisti?.(); clearTimeout(gecikme); gecikme = setTimeout(() => S_.yenile?.(), 90); });
  T.formDegisti?.();
  document.querySelector(`[data-hazir="${T.ilk}"]`)?.classList.add("on");
  await geoHazir();
  if (document.fonts) {
    const yukle = Object.values(YAZI_TIPI).map((t) => document.fonts.load(`${t.agirlik} 40px ${t.aile}`, "ĞğŞşİıÖöÜüÇç&2027"));
    const geldi = await Promise.race([Promise.allSettled(yukle).then(() => true), new Promise((r) => setTimeout(r, 2500))]);
    if (!geldi) document.fonts.addEventListener?.("loadingdone", () => { imza = ""; S_.yenile?.(); });
  }
  S_.dongu(kur);
  return S_;
}
