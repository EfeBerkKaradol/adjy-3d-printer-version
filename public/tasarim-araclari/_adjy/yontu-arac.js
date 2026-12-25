/* ==========================================================================
   YONTU ARAÇLARI — ortak arayüz (ejderha-lamba, ejderha-telefon-standi)

   Geometri aracın kendi src/geometri.js'inde, Web Worker'da kurulur.
     müşteri : iri ızgarayla önizleme (≈ 1 sn); iç geçmeler görünmediği için yok
     atölye  : ince ızgara, bütün geçmeler; ekrandaki ağ = STL
   ?tam=1 müşteri adresinde de atölye ağını kurar (görsel betikleri).

   yontuArac(cfg) — cfg:
     ek, dosya          öğe kimliği öneki · dosya adı kökü
     isci, modul        Worker adresi · () => import("./geometri.js") → { kur, copSil }
     oku(id)            { S, renk: { rol: [ad, hex] }, yazi }  (yazi: levhaya basılacak metin)
     malzeme(THREE)     { rol: ek malzeme ayarı }
     olcumHesap(son)    { kutleG, sureSaat }
     olcuYazi(son), tablo(son), csv(son), not(son)
     stl                [{ id, ad, parcalar: [[kat, ayna?, adet?]] , renk: rol }]
     gorunumler         ["gunduz", "gece", "parca"]; ilk olan açılışta
     kay(son, o, i)     parçalar görünümünde kayma [x, y, z]
     sahne(S_, api)     → { kurulunca(son), gorunum(ad, son) }
     hazir, ilk         hazır paketler: { ad: alan değerleri }
   ========================================================================== */
import {
  THREE, el, clamp, sayi, VITRIN, sahneKur, malzeme, stl, indir, csv, dosyaAdi, formBagla, alanlariYaz, tabloYaz, sureYaz, maske, konturlar, yaziTipleriniBekle,
} from "./arac-ortak.js";
export { THREE, el, clamp, sayi, sureYaz };

export const RENK = {
  zumrut: ["Zümrüt", "#1f6b45"], yesil: ["Yosun yeşili", "#66803f"], turkuaz: ["Turkuaz", "#1f8f8a"], mavi: ["Mavi", "#2a6fd6"], lacivert: ["Lacivert", "#22305c"], mor: ["Mor", "#5b3f8f"],
  bordo: ["Bordo", "#7a1c22"], kirmizi: ["Kırmızı", "#b3262e"], bakir: ["Bakır", "#a85c32"], altin: ["Altın", "#c99a3c"], kahve: ["Kahve", "#5b3d2b"], kemik: ["Kemik", "#e6dabb"],
  beyaz: ["Beyaz", "#efede6"], acikgri: ["Taş grisi", "#a3a19b"], antrasit: ["Antrasit", "#45484d"], siyah: ["Siyah", "#1d1d20"],
  sari: ["Sarı", "#f2c21a"],
};
export const GOZ_RENK = { kehribar: ["Sarı", "#f2c21a"], kizil: ["Kırmızı", "#c8242b"], yesil: ["Yeşil", "#9fd637"], buz: ["Mavi", "#2a6fd6"], mor: ["Mor", "#6d4aa8"] };
export const f1 = (v, n = 1) => v.toFixed(n).replace(".", ",");
export const sec = (id, liste) => (liste.includes(el(id).value) ? el(id).value : liste[0]);
export const TIPLER = {
  destan: { aile: '"Cinzel"', agirlik: 800 },
  kalin: { aile: '"Baloo 2"', agirlik: 700 },
  el: { aile: '"Lobster"', agirlik: 400 },
};

/** Yazıyı tarayıcının yazı tipiyle çizip konturlara çevirir: { p: poligonlar, kutu: [en, boy] } (orta orijin) */
export function yaziKontur(metin, tipAd) {
  metin = (metin || "").replace(/\s+/g, " ").trim();
  if (!metin) return null;
  const tip = TIPLER[tipAd] || TIPLER.destan, B = 10, o = document.createElement("canvas").getContext("2d");
  const font = `${tip.agirlik} ${B}px ${tip.aile}, sans-serif`;
  o.font = font;
  const en = o.measureText(metin).width;
  const m = maske(en + 8, B * 2.4, 22, (c) => {
    c.scale(1, -1); c.font = font; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 0.35;
    c.fillText(metin, 0, 0); c.strokeText(metin, 0, 0);
  });
  const p = konturlar(m, 0.025).map((d) => d.map((v) => [v.x, v.y]));
  if (!p.length) return null;
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const q of p) for (const [x, y] of q) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  return { p: p.map((q) => q.map(([x, y]) => [x - (a + c) / 2, y - (b + d) / 2])), kutu: [c - a, d - b] };
}

export async function yontuArac(cfg) {
  if (VITRIN) document.documentElement.classList.add("yb-vitrin");
  const sorgu = new URLSearchParams(location.search);
  const TAM = location.pathname.startsWith("/admin/") || sorgu.has("tam");
  const id = (s) => el(`${cfg.ek}-${s}`);
  const S_ = sahneKur({ tuval: id("tuval"), kutu: document.querySelector(".yb-sahne") });
  S_.bakis.set(...(cfg.bakis || [0.75, -0.95, 0.24]));
  S_.izgara.visible = false;
  const ekMalzeme = cfg.malzeme?.(THREE) || {}, MAT = {};
  const mat = (rol) => (MAT[rol] ||= malzeme(0xffffff, { roughness: 0.52, ...ekMalzeme[rol] }));

  let SON = null, P = null, imza = "", giden = "", no = 0, bekleyen = false, gorunum = cfg.gorunumler[0], sahneEk = null, isci = null;

  // ------------------------------------------------------------- KURULUM
  function oku() {
    const q = cfg.oku(id), k = q.yazi ? yaziKontur(q.yazi.metin, q.yazi.tip) : null;
    q.S.harf = k ? k.p : null;
    q.S.harfKutu = k ? k.kutu : null;
    return q;
  }
  const A = () => ({ ...(cfg.atolye?.(id) || {}), tam: TAM });
  function isciAc() {
    try {
      isci = new Worker(cfg.isci, { type: "module" });
      isci.onmessage = (e) => geldi(e.data);
      isci.onerror = (e) => { e.preventDefault?.(); isci = null; bekleyen = false; esZamanli().then(renkVe); };
    } catch { isci = null; }
  }
  /** Worker'sız kurulum; atölye STL'i model hazır olmadan isterse de bu */
  let modul = null;
  async function modulAc() {
    const [g, y, m] = await Promise.all([import("./geo.js"), import("./yontu-isci.js"), cfg.modul()]);
    await g.geoHazir();
    modul = { G: g.G, paketle: y.paketle, ...m };
  }
  function simdiKur() {
    P = oku();
    const i = JSON.stringify([P.S, A()]), r = modul.paketle(modul.kur(modul.G, P.S, { ...modul.VARSAYILAN, ...A() }), modul.copSil).sonuc;
    imza = giden = i;
    uygula({ ...r, no: ++no });
  }
  async function esZamanli() { if (!modul) await modulAc(); simdiKur(); }
  function renkVe() { renkle(); }

  function kur() {
    P = oku();
    cfg.alan?.(P, id);
    renkle();
    const i = JSON.stringify([P.S, A()]);
    if (i === imza) { if (SON) { SON.P = P; yayinla(); } return; }
    if (window.__ADJY_YONTU) window.__ADJY_YONTU.hazir = false;
    if (!isci) { esZamanli(); return; }
    if (bekleyen) return; // dönen sonuçtan sonra yeniden bakılır
    bekleyen = true;
    giden = i;
    clearTimeout(kur.z);
    kur.z = setTimeout(() => { if (bekleyen) id("kuruluyor").hidden = false; }, 350);
    isci.postMessage({ no: ++no, S: P.S, A: { ...cfg.varsayilan, ...A() } });
  }
  function geldi(m) {
    bekleyen = false;
    clearTimeout(kur.z);
    id("kuruluyor").hidden = true;
    if (m.hata) { console.error("Model kurulamadı:", m.hata); imza = giden; return; }
    imza = giden;
    P = oku();
    uygula(m);
    if (JSON.stringify([P.S, A()]) !== imza) kur();
  }

  /** Parçayı montaj yerine taşır; ayna gerekiyorsa üçgen yönü çevrilir */
  function yerlesik(p, o) {
    const n = p.pos.length, pos = new Float32Array(n), nor = new Float32Array(n), m = o.mat, t = o.ters ? -1 : 1;
    for (let i = 0; i < n; i += 3) {
      const x = p.pos[i], y = t * p.pos[i + 1], z = p.pos[i + 2], u = p.nor[i], v = t * p.nor[i + 1], w = p.nor[i + 2];
      for (let e = 0; e < 3; e++) { pos[i + e] = m[e] * x + m[4 + e] * y + m[8 + e] * z + m[12 + e]; nor[i + e] = m[e] * u + m[4 + e] * v + m[8 + e] * w; }
    }
    const g = new THREE.BufferGeometry();
    let idx = p.idx;
    if (o.ters) {
      if (idx) { idx = idx.slice(); for (let i = 0; i < idx.length; i += 3) { const q = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = q; } }
      else for (let i = 0; i < n; i += 9) for (let e = 0; e < 3; e++) for (const d of [pos, nor]) { const q = d[i + e]; d[i + e] = d[i + 3 + e]; d[i + 3 + e] = q; }
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    if (idx) g.setIndex(new THREE.BufferAttribute(idx, 1));
    return g;
  }
  function uygula(m) {
    S_.modeliYaz(m.montaj.map((o) => {
      const k = new THREE.Mesh(yerlesik(m.parca[o.kat], o), mat(o.rol));
      k.castShadow = k.receiveShadow = true;
      k.name = o.kat;
      k.userData.rol = o.rol;
      return k;
    }));
    SON = { ...m, P };
    SON.olcum = cfg.olcumHesap(SON);
    renkle();
    const n = id("not"), y = cfg.not?.(SON) || "";
    if (n) { n.hidden = !y; n.textContent = y; }
    sahneEk?.kurulunca?.(SON);
    yerlestir();
    yayinla();
  }
  function renkle() {
    for (const [rol, r] of Object.entries(P.renk)) mat(rol).color.set(r[1]);
    sahneEk?.renk?.(P);
    S_.kirli = true;
  }

  // ------------------------------------------------------------- GÖRÜNÜM
  let tazele = 0;
  function yerlestir() {
    if (!SON) return;
    const parca = gorunum === "parca", say = {};
    S_.model.children.forEach((k, i) => {
      const o = SON.montaj[i], n = (say[o.kat] = (say[o.kat] || 0) + 1) - 1;
      k.position.set(...(parca ? cfg.kay(SON, o, n) || [0, 0, 0] : [0, 0, 0]));
    });
    S_.model.updateMatrixWorld(true);
    S_.kutu.setFromObject(S_.model);
    sahneEk?.gorunum?.(gorunum, SON);
    S_.isik(S_.kutu);
    // Alttaki düğmeler modeli örtmesin: kadraj biraz aşağıdan ortalanır
    const boy = S_.kutu.max.z - S_.kutu.min.z;
    if (!VITRIN) S_.kutu.min.z -= (parca ? 0.1 : innerWidth < 760 ? 0.24 : 0.14) * boy;
    if (!S_.elleOynandi) S_.ortala();
    S_.kirli = true;
    clearTimeout(tazele); // ölçü çizgileri kutuyu kısa süre saklar
    tazele = setTimeout(() => { S_.kirli = true; }, 320);
  }
  function gorunumSec(g) {
    gorunum = g;
    for (const k of cfg.gorunumler) id(`gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false");
    S_.elleOynandi = false;
    yerlestir();
  }
  for (const k of cfg.gorunumler) id(`gor-${k}`).addEventListener("click", () => gorunumSec(k));

  // ------------------------------------------------------------- BİLGİ VE ÇIKTI
  function yayinla() {
    const { olcum } = SON;
    id("olcu-yazi").textContent = cfg.olcuYazi(SON);
    tabloYaz(id("tablo"), [...cfg.tablo(SON), ["Filament (PLA)", `${f1(olcum.kutleG)} g`], ["Baskı süresi ≈", sureYaz(olcum.sureSaat)], ["Ağ", TAM ? "baskı (ince, geçmeli)" : "önizleme"]]);
    window.__ADJY_YONTU = {
      hazir: JSON.stringify([P.S, A()]) === imza,
      olcum: { kutleG: olcum.kutleG, sureSaat: olcum.sureSaat },
      olcu: cfg.olcuYazi(SON),
      durum: () => ({ ...SON.olcu, hacim: SON.hacim, alan: Object.fromEntries(Object.entries(SON.parca).map(([k, p]) => [k, p.alan])), adet: SON.adet, olcum: SON.olcum, sure: SON.sure }),
      blender: blenderPaketi,
      gorunum: gorunumSec,
    };
  }

  /** Baskı duruşunda tek geometri; birden çok parça yan yana dizilir */
  function dizilim(liste) {
    const gs = [];
    let x = 0;
    for (const [katlar, ayna, adet = 1] of liste) {
      // "levha+yazi": üst üste basılan iki renk, birlikte kalır
      const [kat, ust] = katlar.split("+"), p = SON.parca[kat];
      if (!p) continue;
      if (ust) { for (const k of [kat, ust]) gs.push(yerlesik(SON.parca[k], { mat: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] })); continue; }
      for (let q = 0; q < adet; q++) {
        const g = yerlesik(p, { ters: !!ayna, mat: ayna ? [-1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] });
        if (liste.length > 1 || adet > 1) { g.computeBoundingBox(); const b = g.boundingBox; g.translate(x - b.min.x, -(b.min.y + b.max.y) / 2, 0); x += b.max.x - b.min.x + 5; }
        gs.push(g);
      }
    }
    return gs;
  }
  for (const d of cfg.stl) {
    id(`stl-${d.id}`).addEventListener("click", () => {
      // Model güncel değilse burada kurulur: dosya her zaman ekrandaki ayarın dosyası
      if (modul && TAM && (!SON || JSON.stringify([oku().S, A()]) !== imza)) simdiKur();
      if (!SON) return;
      const gs = dizilim(d.parcalar);
      if (!gs.length) return;
      const ad = `${cfg.dosya}_${dosyaAdi(d.ad)}_${dosyaAdi(SON.P.renk[d.renk][0])}`;
      indir(stl(gs, ad), `${ad}.stl`, "model/stl");
    });
  }
  id("csv").addEventListener("click", () => {
    if (!SON) return;
    const o = SON.olcum;
    indir(csv([["Alan", "Deger"], ...cfg.csv(SON), ...cfg.renkAdlari.map(([rol, ad]) => [ad, SON.P.renk[rol][0]]), ["Kutle_g", o.kutleG.toFixed(1)], ["Sure_sa", o.sureSaat.toFixed(2)]]), `${cfg.dosya}_bilgi.csv`, "text/csv;charset=utf-8");
  });

  /** Blender için: montaj duruşundaki basılan parçalar; STL'ler base64 */
  function blenderPaketi() {
    if (!SON) return null;
    const b64 = (g) => {
      const u = new Uint8Array(stl([g], cfg.dosya));
      let s = "";
      for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      return btoa(s);
    };
    const say = {}, parcalar = SON.montaj.map((o, i) => {
      const n = (say[o.kat] = (say[o.kat] || 0) + 1);
      return { ad: `${o.kat}${n}`, kat: o.kat, rol: o.rol, stl: b64(S_.model.children[i].geometry), kay: cfg.kay(SON, o, n - 1) || [0, 0, 0] };
    });
    return { bilgi: { ...SON.olcu, S: { ...SON.P.S, harf: undefined }, renk: Object.fromEntries(Object.entries(SON.P.renk).map(([k, r]) => [k, r[1]])) }, parcalar };
  }

  // ------------------------------------------------------------- HAZIR PAKETLER
  document.querySelectorAll("[data-hazir]").forEach((b) => {
    b.addEventListener("click", () => {
      alanlariYaz(Object.fromEntries(Object.entries(cfg.hazir[b.dataset.hazir] || {}).map(([k, v]) => [`${cfg.ek}-${k}`, v])));
      document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
      S_.elleOynandi = false;
      kur();
    });
  });
  let gecikme = null;
  formBagla((t) => {
    if (window.__ADJY_YONTU && t?.id) window.__ADJY_YONTU.hazir = false;
    clearTimeout(gecikme);
    gecikme = setTimeout(kur, 90);
  });
  // "Sepete ekle" önce bunu bekler: model arka planda kurulurken basılırsa
  // eski ölçü ve fiyat sepete gitmesin
  const yukle = window.ADJY?.dosyalariYukle;
  if (yukle) window.ADJY.dosyalariYukle = async () => {
    for (const son = Date.now() + 20000; !window.__ADJY_YONTU?.hazir;) {
      if (Date.now() > son) throw new Error("Model hâlâ hazırlanıyor. Lütfen birazdan yeniden deneyin.");
      await new Promise((r) => setTimeout(r, 60));
    }
    return yukle();
  };
  document.querySelector(`[data-hazir="${cfg.ilk}"]`)?.classList.add("on");
  sahneEk = cfg.sahne?.(S_, { THREE, mat, malzeme }) || null;
  if (TAM) modulAc();
  isciAc();
  S_.dongu(() => {});
  kur();
  yaziTipleriniBekle(TIPLER, () => kur());
  return S_;
}
