/* ==========================================================================
   YILDIZ HARİTASI GECE LAMBASI — arayüz, sahne, ışık önizlemesi, çıktılar

   Geometri src/geometri.js'te (manifold-3d, DOM'suz) ve ayrı iş
   parçacığında (src/isci.js) kurulur. Burada:
     - tarih / saat / yer / saat dilimi → gök hesabı işçide (gok.js);
     - kaide yazısı tarayıcı yazı tipiyle tuvale yay boyunca harf harf
       çizilir, kontura çevrilir (Türkçe harfler: Ğ Ş İ Ö Ü Ç) ve
       geometriye çokgen olarak verilir;
     - kubbe, kaide, yazı ayrı renkte üç ağ olarak "model" grubuna konur;
     - "Işığı yak": karanlık oda (baglam-*), kubbedeki deliklerden geçen
       ışığın tavana ve duvarlara düştüğü noktalar;
     - atölye tablosu, STL (baskı yönünde), CSV (lisanslar dahil).
   ========================================================================== */
import {
  THREE, el, sayi, clamp, VITRIN, sahneKur, malzeme, ag, stl, indir, csv, dosyaAdi,
  formBagla, alanlariYaz, tabloYaz, sureYaz, maske, konturlar, yaziTipleriniBekle,
} from "../../_adjy/arac-ortak.js";
import { toCreasedNormals } from "../../_adjy/kirisik.js";
import { kaideOlcu, kubbeBicim, olcumHesap, YOGUNLUK } from "./geometri.js";
import { yon } from "./gok.js";
import { sehirBul, DILIMLER } from "./sehirler.js";
import { KAYNAKLAR } from "./gok-veri.js";

if (VITRIN) document.documentElement.classList.add("yb-vitrin");

const RENK = {
  gece: ["#1b2440", "Gece mavisi"], siyah: ["#1f2023", "Siyah"], antrasit: ["#3a3d42", "Antrasit"],
  bordo: ["#5e1f2a", "Bordo"], yesil: ["#1f3d30", "Orman yeşili"], beyaz: ["#f1efe8", "Beyaz"],
  ceviz: ["#5a3d2b", "Ceviz"], gri: ["#9ea3a8", "Taş grisi"], krem: ["#e9e0c9", "Krem"],
  altin: ["#c9a24a", "Altın sarısı"], gumus: ["#b8bcc2", "Gümüş"], bakir: ["#a8602f", "Bakır"],
  kirmizi: ["#c8242b", "Kırmızı"], mavi: ["#2a6fd6", "Mavi"], mor: ["#6d4aa8", "Mor"],
};
const hex = (ad) => (RENK[ad] || RENK.gece)[0];
const YAZI_TIPI = {
  modern: { aile: '"Geist"', agirlik: 700, ad: "Modern" },
  klasik: { aile: '"Roboto Slab"', agirlik: 700, ad: "Klasik" },
};
const YOGUNLUK_G = { pla: 1.24, petg: 1.27 };
const YOGUNLUK_AD = { sade: "Sade", dengeli: "Dengeli", yogun: "Yoğun", cokyogun: "Çok yoğun" };
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const LED_TANIM = "1 W sıcak beyaz LED, 20 mm alüminyum yıldız kart; 5 V USB kablo (anahtarlı) + 10 Ω direnç";

// ---------------------------------------------------------------- AYARLAR
function oku() {
  const sec = (id, liste, yedek) => (liste.includes(el(id).value) ? el(id).value : yedek);
  const renk = (id, yedek) => (RENK[el(id).value] ? el(id).value : yedek);
  return {
    tarih: /^\d{4}-\d{2}-\d{2}$/.test(el("yh-tarih").value) ? el("yh-tarih").value : "2018-08-25",
    saat: /^\d{1,2}:\d{2}/.test(el("yh-saat").value) ? el("yh-saat").value.slice(0, 5) : "22:00",
    yer: el("yh-yer").value || "ozel",
    enlem: clamp(sayi("yh-enlem", 38.42), -89, 89),
    boylam: clamp(sayi("yh-boylam", 27.14), -180, 180),
    dilim: el("yh-dilim").value || "Europe/Istanbul",
    yogunluk: sec("yh-yogunluk", Object.keys(YOGUNLUK), "yogun"),
    cizgi: el("yh-cizgi").value !== "yok",
    satir1: el("yh-satir1").value.trim().slice(0, 28),
    satir2Tur: sec("yh-satir2-tur", ["tarih", "ozel", "yok"], "tarih"),
    satir2: el("yh-satir2").value.trim().slice(0, 40),
    tip: YAZI_TIPI[el("yh-yazi-tipi").value] ? el("yh-yazi-tipi").value : "modern",
    cap: clamp(Math.round(sayi("yh-cap", 140) / 10) * 10, 100, 200),
    renkKubbe: renk("yh-renk-kubbe", "gece"),
    renkKaide: renk("yh-renk-kaide", "ceviz"),
    renkYazi: renk("yh-renk-yazi", "altin"),
    malzeme: el("yh-malzeme").value === "petg" ? "petg" : "pla",
    et: clamp(Math.round(sayi("yh-et", 1.8) * 5) / 5, 1.6, 2),
    delikMin: clamp(sayi("yh-delik-min", 0.8), 0.8, 1.2),
  };
}

const yerAdi = (P) => {
  const s = P.yer !== "ozel" ? sehirBul(P.yer) : null;
  if (s) return s[1];
  const f = (v, a, b) => `${Math.abs(v).toFixed(2).replace(".", ",")}° ${v >= 0 ? a : b}`;
  return `${f(P.enlem, "K", "G")} ${f(P.boylam, "D", "B")}`;
};
const tarihMetni = (P) => {
  const [y, a, g] = P.tarih.split("-").map(Number);
  return `${g} ${AYLAR[(a || 1) - 1]} ${y}`;
};
function satir2Metni(P) {
  if (P.satir2Tur === "yok") return "";
  if (P.satir2Tur === "ozel") return P.satir2;
  return `${tarihMetni(P)} · ${yerAdi(P)}`;
}

// ---------------------------------------------------------------- YAZI → KONTUR (yay boyunca)
const yaziOnbellek = new Map();
const olcer = document.createElement("canvas").getContext("2d");

/**
 * Kaidenin ön dilindeki düz üst yüze 1–2 satır, yay boyunca. Harfler
 * okuyana dönük: tepesi kubbeye bakar, satır soldan sağa okunur. Büyük harf
 * yüksekliği isim satırında 5,1 mm (tek satırda 6,5), ikinci satırda 3,6 mm;
 * yazı uzunsa önce harf aralığı daralır, sonra en çok 5 / 3,5 mm'ye dek küçülür.
 * Dönüş: { donguler: [[x, y]...][] (mm, lamba ekseni orijin),
 * acilar: [[az0, az1]] (yazının kapladığı pusula açısı), boylar, kucultme, sigmadi }
 */
function yaziKonturu(P) {
  const olc = kaideOlcu(P.cap);
  const satirlar = [P.satir1, satir2Metni(P)].map((s) => (s || "").trim().toLocaleUpperCase("tr-TR")).filter(Boolean);
  const anahtar = JSON.stringify([P.cap, P.tip, satirlar]);
  if (yaziOnbellek.has(anahtar)) return yaziOnbellek.get(anahtar);
  const tip = YAZI_TIPI[P.tip];
  const [b0, b1] = olc.yaziBant;
  const W = b1 - b0;
  olcer.font = `${tip.agirlik} 100px ${tip.aile}`;
  const capOran = (olcer.measureText("H").actualBoundingBoxAscent || 72) / 100;
  // Satır yerleri (içten dışa): üstte Ğ/İ noktası (0,3·c), altta Ç/Ş çengeli (0,25·c) payı
  let yer = [];
  if (satirlar.length === 2) {
    yer = [{ r: b0 + 0.8 * 5.1, c: 5.1, enAz: 5.0 }, { r: b0 + 1.55 * 5.1 + 1.0 + 0.8 * 3.6, c: 3.6, enAz: 3.5 }];
  } else if (satirlar.length === 1) {
    yer = [{ r: b0 + W / 2 + 0.025 * 6.5, c: 6.5, enAz: 5.0 }];
  }
  const ENCOK = (2 * olc.yaziYarimAci * Math.PI) / 180;
  let kucultme = 1;
  let sigmadi = false;
  const plan = satirlar.map((metin, i) => {
    let { r, c, enAz } = yer[i];
    const harfler = [...metin];
    const olc1 = (cc, izOran) => {
      const px = cc / capOran;
      olcer.font = `${tip.agirlik} ${px}px ${tip.aile}`;
      const iz = px * izOran;
      const g = harfler.map((h) => olcer.measureText(h).width);
      return { px, iz, g, top: g.reduce((a, b) => a + b, 0) + iz * (harfler.length - 1) };
    };
    let o = olc1(c, 0.12);
    if (o.top / r > ENCOK) o = olc1(c, 0.04); // önce harf aralığı
    if (o.top / r > ENCOK) {
      const f = Math.max(enAz / c, (ENCOK * r) / o.top);
      kucultme = Math.min(kucultme, f);
      c *= f;
      o = olc1(c, 0.04);
      if (o.top / r > ENCOK * 1.001) sigmadi = true;
    }
    return { harfler, r, c, ...o };
  });
  const Rd = olc.Ron + 2;
  const pxMm = Rd > 100 ? 7 : 8;
  const m = maske(2 * Rd, 2 * Rd, pxMm, (x) => {
    x.textAlign = "center";
    x.textBaseline = "alphabetic";
    x.lineJoin = "round";
    for (const s of plan) {
      x.font = `${tip.agirlik} ${s.px}px ${tip.aile}`;
      x.lineWidth = s.c < 4 ? 0.22 : 0.14; // küçük satırda harf çizgisi ≥ 0,8 mm kalsın
      const rTaban = s.r + s.c / 2; // taban çizgisi dışta, harf tepesi kubbeye bakar
      let yol = -s.top / 2;
      s.harfler.forEach((h, i) => {
        const orta = yol + s.g[i] / 2;
        const fi = (3 * Math.PI) / 2 + orta / s.r;
        x.save();
        x.translate(rTaban * Math.cos(fi), rTaban * Math.sin(fi));
        x.rotate(fi + Math.PI / 2);
        x.scale(1, -1);
        x.fillText(h, 0, 0);
        x.strokeText(h, 0, 0);
        x.restore();
        yol += s.g[i] + s.iz;
      });
    }
  });
  const dong = konturlar(m, 0.02).map((d) => d.map((p) => [p.x, p.y]));
  const yarim = plan.reduce((a, s) => Math.max(a, ((s.top / s.r) * 180) / Math.PI / 2), 0);
  const sonuc = {
    donguler: dong,
    acilar: plan.length ? [[180 - yarim, 180 + yarim]] : [],
    boylar: plan.map((s) => s.c),
    kucultme,
    sigmadi,
  };
  if (yaziOnbellek.size > 30) yaziOnbellek.clear();
  yaziOnbellek.set(anahtar, sonuc);
  return sonuc;
}

// ---------------------------------------------------------------- SAHNE
const S_ = sahneKur({ tuval: el("yh-tuval"), kutu: document.querySelector(".yb-sahne") });
S_.bakis.set(-0.38, -0.92, 0.52);
const mat = {
  kubbe: malzeme(0x1b2440, { roughness: 0.55, emissiveIntensity: 0.5 }),
  kaide: malzeme(0x5a3d2b, { roughness: 0.62 }),
  yazi: malzeme(0xc9a24a, { roughness: 0.32, metalness: 0.35 }),
};
const isiklar = [];
S_.sahne.traverse((o) => { if (o.isLight) isiklar.push([o, o.intensity]); });

// ---- Karanlık oda (bağlam, basılmaz): tavan + dört duvar + komodin
const ODA = { tavan: 1900, kuzey: 420, guney: -2600, dogu: 1700, bati: -1500, zemin: -560 };
const odaGrup = new THREE.Group();
odaGrup.name = "baglam-oda";
odaGrup.visible = false;
S_.sahne.add(odaGrup);
{
  const duzlem = (w, h, renk, ad) => {
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: renk, side: THREE.DoubleSide }));
    me.name = ad;
    odaGrup.add(me);
    return me;
  };
  const gx = ODA.dogu - ODA.bati, gy = ODA.kuzey - ODA.guney, gz = ODA.tavan - ODA.zemin;
  const cx = (ODA.dogu + ODA.bati) / 2, cy = (ODA.kuzey + ODA.guney) / 2, cz = (ODA.tavan + ODA.zemin) / 2;
  const tv = duzlem(gx, gy, 0x10131d, "baglam-tavan");
  tv.position.set(cx, cy, ODA.tavan);
  const kz = duzlem(gx, gz, 0x0d1019, "baglam-duvar-kuzey");
  kz.rotation.x = Math.PI / 2;
  kz.position.set(cx, ODA.kuzey, cz);
  const gn = duzlem(gx, gz, 0x0d1019, "baglam-duvar-guney");
  gn.rotation.x = Math.PI / 2;
  gn.position.set(cx, ODA.guney, cz);
  const dg = duzlem(gy, gz, 0x0b0e16, "baglam-duvar-dogu");
  dg.rotation.set(Math.PI / 2, Math.PI / 2, 0);
  dg.position.set(ODA.dogu, cy, cz);
  const bt = duzlem(gy, gz, 0x0b0e16, "baglam-duvar-bati");
  bt.rotation.set(Math.PI / 2, Math.PI / 2, 0);
  bt.position.set(ODA.bati, cy, cz);
  const zm = duzlem(gx, gy, 0x0a0b10, "baglam-zemin");
  zm.position.set(cx, cy, ODA.zemin);
  const komodin = new THREE.Mesh(new THREE.BoxGeometry(460, 400, -ODA.zemin - 2), new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.8 }));
  komodin.name = "baglam-komodin";
  komodin.position.set(0, 120, ODA.zemin / 2 - 1);
  komodin.receiveShadow = true;
  odaGrup.add(komodin);
}

// ---- Işık lekeleri: yumuşak, toplanan (additive) noktalar; boyut dünya biriminde (mm)
const lekeMat = new THREE.ShaderMaterial({
  uniforms: { olcek: { value: 800 }, renk: { value: new THREE.Color(0xffe3b5) } },
  vertexShader: `
    attribute float boyut; attribute float parlak; uniform float olcek; varying float vP;
    void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = max(1.5, boyut * olcek / -mv.z); gl_Position = projectionMatrix * mv; vP = parlak; }`,
  fragmentShader: `
    uniform vec3 renk; varying float vP;
    void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; float a = exp(-r * 2.6) * vP; gl_FragColor = vec4(renk * a, a); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const lekeler = new THREE.Points(new THREE.BufferGeometry(), lekeMat);
lekeler.name = "baglam-yildiz-lekeleri";
lekeler.frustumCulled = false;
odaGrup.add(lekeler);
const delikIsigi = new THREE.Points(new THREE.BufferGeometry(), lekeMat);
delikIsigi.name = "baglam-delik-isigi";
delikIsigi.frustumCulled = false;
delikIsigi.visible = false;
S_.sahne.add(delikIsigi);

let isikAcik = false;
const asilOrtala = S_.ortala;
S_.ortala = () => (isikAcik ? odaBakisi() : asilOrtala());
function odaBakisi() {
  const k = S_.kamera;
  k.fov = 62;
  k.near = 5;
  k.far = 12000;
  k.position.set(-520, -1250, 140);
  S_.kontrol.target.set(-80, -60, 640);
  k.updateProjectionMatrix();
  S_.kontrol.update();
  S_.kirli = true;
}

function lekeleriKur() {
  if (!SON) return;
  const b = SON.bilgi;
  const Lz = b.Hb;
  const KB = kubbeBicim(SON.P.cap, b.et);
  const p = [], bo = [], pa = [];
  const dp = [], dbo = [], dpa = [];
  for (const d of b.delikler || []) {
    const v = yon(d.alt, d.az);
    let t = Infinity;
    if (v[2] > 1e-6) t = Math.min(t, (ODA.tavan - Lz) / v[2]);
    if (v[1] > 1e-6) t = Math.min(t, ODA.kuzey / v[1]);
    if (v[1] < -1e-6) t = Math.min(t, ODA.guney / v[1]);
    if (v[0] > 1e-6) t = Math.min(t, ODA.dogu / v[0]);
    if (v[0] < -1e-6) t = Math.min(t, ODA.bati / v[0]);
    if (!Number.isFinite(t)) continue;
    const r = KB.rhoIc(d.alt);
    // İğne deliği izdüşümü: leke çapı ≈ uzaklık × (delik + LED yayıcı ~1,2 mm) / delik uzaklığı
    p.push(v[0] * t, v[1] * t, Lz + v[2] * t);
    bo.push(Math.min(260, (t * (d.d + 1.2)) / r) * 1.6);
    pa.push(Math.min(1, 0.22 + (d.d / 2.4) ** 1.5 * 0.9));
    const rd = KB.rhoDis(d.alt) + 0.4;
    dp.push(v[0] * rd, v[1] * rd, Lz + v[2] * rd);
    dbo.push(d.d * 2.2);
    dpa.push(1);
  }
  const yaz = (pt, P, B, A) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("boyut", new THREE.Float32BufferAttribute(B, 1));
    g.setAttribute("parlak", new THREE.Float32BufferAttribute(A, 1));
    pt.geometry.dispose();
    pt.geometry = g;
  };
  yaz(lekeler, p, bo, pa);
  yaz(delikIsigi, dp, dbo, dpa);
}

function isikUygula() {
  const P = oku();
  odaGrup.visible = isikAcik;
  delikIsigi.visible = isikAcik;
  document.querySelector(".yb-sahne").classList.toggle("yh-karanlik", isikAcik);
  S_.sahne.background = isikAcik ? new THREE.Color(0x07080d) : null;
  S_.izgara.visible = !isikAcik && !VITRIN;
  for (const [o, i0] of isiklar) o.intensity = isikAcik ? i0 * (o.isHemisphereLight ? 0.12 : 0.05) : i0;
  renkleriUygula(P);
  const b = el("yh-isik");
  b.classList.toggle("on", isikAcik);
  b.textContent = isikAcik ? "Işığı söndür" : "Işığı yak";
  el("yh-isik-not").textContent = isikAcik
    ? "Lamba arkası kuzeye bakacak biçimde konunca yıldızlar gerçek yerlerine düşer"
    : "Odada yıldızların tavana ve duvarlara düşüşünü görün";
  S_.kontrol.maxPolarAngle = isikAcik ? Math.PI * 0.97 : Math.PI * 0.495;
  if (isikAcik) lekeleriKur();
  S_.elleOynandi = false;
  if (!isikAcik) S_.kamera.fov = 32;
  S_.ortala();
  S_.kirli = true;
}
el("yh-isik").addEventListener("click", () => {
  isikAcik = !isikAcik;
  isikUygula();
});

function renkleriUygula(P) {
  const k = 0.32; // ışık açıkken karanlık odada malzeme rengi
  mat.kubbe.color.set(hex(P.renkKubbe));
  mat.kaide.color.set(hex(P.renkKaide));
  mat.yazi.color.set(hex(P.renkYazi));
  mat.kubbe.emissive.set(0x000000);
  if (isikAcik) {
    mat.kubbe.color.multiplyScalar(k);
    mat.kaide.color.multiplyScalar(k);
    mat.yazi.color.multiplyScalar(0.5);
    // Açık renk kubbe ışığı geçirir: kendisi de parlar
    // (yoğunluk 0,5: renkli baskı paketi bunu "ışık kaynağı" sayıp dışarıda bırakmasın)
    if (P.renkKubbe === "beyaz") mat.kubbe.emissive.set(0xc9a874);
  }
  el("yh-kubbe-not").textContent = P.renkKubbe === "beyaz"
    ? "Beyaz kubbe ışığı geçirir: lamba yanınca kendisi de parlar, duvardaki yıldızlar daha soluk olur. En net gökyüzü koyu renklerde."
    : "";
  S_.kirli = true;
}

// ---------------------------------------------------------------- MODEL İŞÇİSİ
let SON = null;
let isci = null;
let yedek = null;
let calisiyor = false, bekleyen = null, kurNo = 0, kuruluyorZaman = null, giden = null;
try {
  isci = new Worker(new URL("./isci.js", import.meta.url), { type: "module" });
  isci.onmessage = (e) => sonucGeldi(e.data);
  isci.onerror = (e) => {
    e.preventDefault?.();
    isci = null;
    calisiyor = false;
    kurIste();
  };
} catch {
  isci = null;
}

async function yedekKur(a, no) {
  try {
    if (!yedek) {
      const [geo, gm] = await Promise.all([import("../../_adjy/geo.js"), import("./geometri.js")]);
      await geo.geoHazir();
      yedek = { gm, ob: {} };
    }
    const s = yedek.gm.onbellekliKur(yedek.ob, a);
    sonucGeldi({ tur: "sonuc", no, ...s });
  } catch (err) {
    sonucGeldi({ tur: "hata", no, mesaj: String((err && err.message) || err) });
  }
}

function gonder(a, P) {
  if (window.__ADJY_YH) window.__ADJY_YH.hazir = false;
  if (calisiyor) {
    bekleyen = [a, P];
    return;
  }
  calisiyor = true;
  giden = P;
  const no = ++kurNo;
  clearTimeout(kuruluyorZaman);
  kuruluyorZaman = setTimeout(() => { el("yh-kuruluyor").hidden = false; }, 300);
  if (isci) isci.postMessage({ tur: "kur", no, ayarlar: a });
  else setTimeout(() => yedekKur(a, no), 0);
}

function sonucGeldi(m) {
  calisiyor = false;
  if (m.no === kurNo) {
    if (m.tur === "hata") uyari("Model kurulamadı: " + m.mesaj);
    else uygula(m, giden);
  }
  if (bekleyen) {
    const [a, P] = bekleyen;
    bekleyen = null;
    gonder(a, P);
  } else {
    clearTimeout(kuruluyorZaman);
    el("yh-kuruluyor").hidden = true;
    if (window.__ADJY_YH && SON) window.__ADJY_YH.hazir = true;
  }
}

function uyari(metin) {
  const u = el("yh-uyari");
  u.hidden = !metin;
  u.textContent = metin || "";
}

/** Ayar değişti: model kurulsun (kare döngüsünden bağımsız) */
function kurIste() {
  const P = oku();
  const yazi = yaziKonturu(P);
  const a = {
    cap: P.cap, et: P.et, yogunluk: P.yogunluk, cizgi: P.cizgi, delikMin: P.delikMin,
    gok: { tarih: P.tarih, saat: P.saat, dilim: P.dilim, enlem: P.enlem, boylam: P.boylam },
    yazi: { donguler: yazi.donguler, acilar: yazi.acilar },
  };
  gonder(a, { ...P, yaziBilgi: yazi });
}

// ---------------------------------------------------------------- SONUÇ
function uygula(m, P) {
  const aglar = [];
  const parcalar = m.parcalar.map((p) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p.pos, 3));
    g.setIndex(new THREE.BufferAttribute(p.idx, 1));
    // Ekranda: 35°'den keskin kenarlar keskin, kubbe yüzeyi yumuşak
    const ekran = toCreasedNormals(g, (35 * Math.PI) / 180);
    aglar.push(ag(ekran, mat[p.ad], p.ad));
    return { ...p, geom: g };
  });
  S_.modeliYaz(aglar);
  renkleriUygula(oku());
  const olcum = olcumHesap(parcalar, YOGUNLUK_G[P.malzeme]);
  if (SON) SON.parcalar.forEach((p) => p.geom.dispose());
  SON = { P, parcalar, bilgi: m.bilgi, olcu: m.olcu, olcum };
  if (isikAcik) lekeleriKur();
  if (!S_.elleOynandi) S_.ortala();
  const o = m.olcu;
  window.__ADJY_YH = {
    hazir: !bekleyen,
    olcum: { kutleG: olcum.kutleG, sureSaat: olcum.sureSaat },
    olcu: `${o.x.toFixed(0)} × ${o.y.toFixed(0)} × ${o.z.toFixed(0)} mm (kubbe Ø ${P.cap})`,
  };
  bilgiYaz();
}

function bilgiYaz() {
  if (!SON) return;
  const { P, bilgi: b, olcu: o, olcum, parcalar } = SON;
  el("yh-olcu").textContent = `Kubbe Ø ${P.cap} mm · lamba ${o.z.toFixed(0)} mm yüksek · kaide ${o.x.toFixed(0)} × ${o.y.toFixed(0)} mm`;
  el("yh-olcu-not").textContent = `Kubbe en geniş yerinde ${P.cap} mm, lamba ${o.z.toFixed(0)} mm yüksekliğinde; kaide ${o.x.toFixed(0)} × ${o.y.toFixed(0)} mm. Büyük kubbede yıldızlar duvarda daha keskin düşer.`;
  const fark = b.farkSaat ?? 3;
  const utc = `UTC${fark >= 0 ? "+" : "−"}${Math.abs(fark).toString().replace(".", ",")}`;
  el("yh-gok-not").textContent = b.delikler
    ? `${tarihMetni(P)}, ${P.saat} (${utc}), ${yerAdi(P)}: ufkun üstünde kubbeye ${b.delikler.length} yıldız işlendi.`
    : "";
  el("yh-yildiz-not").textContent = {
    sade: "En parlak yıldızlar: Büyükayı, Orion gibi tanıdık şekiller öne çıkar.",
    dengeli: "Şehir ışıklarından uzak bir akşamın gökyüzü.",
    yogun: "Kırda, açık bir gecede çıplak gözle görülenlere yakın.",
    cokyogun: "Karanlık bir dağ başındaki gökyüzü; küçük kubbede yıldızlar sıklaşır.",
  }[P.yogunluk];
  const yb = P.yaziBilgi;
  el("yh-yazi-not").textContent = yb && yb.sigmadi ? "Yazı bu ölçüye sığmıyor: uçları kesilir, lütfen kısaltın." : yb && yb.kucultme < 0.999 ? "Yazı uzun olduğu için harfler biraz küçültüldü." : "";
  el("yh-satir2-satir").hidden = P.satir2Tur !== "ozel";
  el("yh-dilim-satir").hidden = P.yer !== "ozel";
  el("yh-satir2").placeholder = `${tarihMetni(P)} · ${yerAdi(P)}`;

  const den = (ad) => parcalar.find((p) => p.ad === ad)?.denetim;
  const satir = (ad) => {
    const d = den(ad);
    return d ? `${d.hacimCm3.toFixed(1)} cm³ · ${d.kapali ? "kapalı" : "AÇIK"} · ${d.kabuk} ${ad === "yazi" ? "parça" : "kabuk"}` : "—";
  };
  const capR = (b.delikler || []).map((d) => d.d);
  tabloYaz(el("yh-tablo"), [
    ["Dış ölçü", `${o.x.toFixed(1)} × ${o.y.toFixed(1)} × ${o.z.toFixed(1)} mm`],
    ["Kubbe", `Ø ${P.cap} × ${o.kubbeYuk.toFixed(1)} mm (yaka dahil) · et ${b.et.toFixed(1)} mm`],
    ["Yıldız deliği", capR.length ? `${capR.length} adet · Ø ${Math.min(...capR).toFixed(2)}–${Math.max(...capR).toFixed(2)} mm` : "—"],
    ["Takımyıldız oluğu", P.cizgi ? `${b.olukParca ?? 0} parça, 90° V` : "yok"],
    ["Kaide", `${o.x.toFixed(0)} × ${o.y.toFixed(0)} × ${b.Hb.toFixed(1)} mm · ışık noktası z = ${b.Hb.toFixed(1)}`],
    ["Bayonet", `3 tırnak (1 geniş) · ${b.kilit}° saat yönü`],
    ["LED", LED_TANIM],
    ["Kubbe", satir("kubbe")],
    ["Kaide", satir("kaide")],
    ["Yazı", satir("yazi")],
    [`Filament (${P.malzeme.toUpperCase()})`, `${olcum.kutleG.toFixed(0)} g`],
    ["Baskı süresi ≈", sureYaz(olcum.sureSaat)],
    ["Gök zamanı", b.utcMs ? `${new Date(b.utcMs).toISOString().slice(0, 16).replace("T", " ")} UTC · yerel yıldız zamanı ${(b.lst / 15).toFixed(2)} sa` : "—"],
  ]);
}

// ---------------------------------------------------------------- ÇIKTILAR
function onEk() {
  const P = SON.P;
  return `YILDIZ_HARITASI_${dosyaAdi(P.satir1 || "lamba")}_${P.tarih}_${P.cap}`;
}
function parcaGeom(ad, montaj) {
  const p = SON.parcalar.find((q) => q.ad === ad);
  if (!p) return null;
  const g = p.geom.clone();
  if (!montaj) g.translate(...p.baski);
  return g;
}
function stlIndir(adlar, ek, montaj = false) {
  if (!SON) return;
  const geos = adlar.map((a) => parcaGeom(a, montaj)).filter(Boolean);
  if (!geos.length) return;
  indir(stl(geos, `${onEk()} ${ek}`), `${onEk()}_${ek}.stl`, "model/stl");
  geos.forEach((g) => g.dispose());
}
el("yh-stl-kubbe").addEventListener("click", () => stlIndir(["kubbe"], "kubbe"));
el("yh-stl-kaide").addEventListener("click", () => stlIndir(["kaide"], "kaide"));
el("yh-stl-yazi").addEventListener("click", () => stlIndir(["yazi"], "kaide_yazi"));
el("yh-stl-tum").addEventListener("click", () => stlIndir(["kubbe", "kaide", "yazi"], "tum_montajli", true));

const lisansMetni = () => KAYNAKLAR.map((k) => `${k.ad}: ${k.eser} — ${k.kaynak} — ${k.lisans}${k.metin ? "\n\n" + k.metin : ""}`).join("\n\n");
el("yh-lisans").textContent = lisansMetni();

el("yh-csv").addEventListener("click", () => {
  if (!SON) return;
  const { P, bilgi: b, olcu: o, olcum } = SON;
  const capR = (b.delikler || []).map((d) => d.d);
  indir(csv([
    ["Alan", "Deger"],
    ["Tarih", P.tarih], ["Saat", P.saat],
    ["Saat_dilimi", `${P.dilim} (UTC${(b.farkSaat ?? 0) >= 0 ? "+" : ""}${b.farkSaat})`],
    ["UTC", b.utcMs ? new Date(b.utcMs).toISOString() : ""],
    ["Yer", yerAdi(P)], ["Enlem", P.enlem.toFixed(4)], ["Boylam", P.boylam.toFixed(4)],
    ["Yerel_yildiz_zamani_sa", (b.lst / 15).toFixed(4)],
    ["Yildiz_yogunlugu", `${YOGUNLUK_AD[P.yogunluk]} (kadir <= ${YOGUNLUK[P.yogunluk]})`],
    ["Yildiz_sayisi_delik", capR.length],
    ["Delik_cap_mm", capR.length ? `${Math.min(...capR).toFixed(2)}-${Math.max(...capR).toFixed(2)}` : ""],
    ["Takimyildiz_cizgileri", P.cizgi ? `ic yuzde 90 derece V oluk (${b.olukParca} parca)` : "yok"],
    ["Kubbe_cap_mm", P.cap], ["Kubbe_et_mm", b.et.toFixed(1)],
    ["Olcu_mm", `${o.x.toFixed(1)} x ${o.y.toFixed(1)} x ${o.z.toFixed(1)}`],
    ["Kaide_yazisi_1", P.satir1], ["Kaide_yazisi_2", satir2Metni(P)], ["Yazi_tipi", YAZI_TIPI[P.tip].ad],
    ["Kubbe_rengi", RENK[P.renkKubbe][1]], ["Kaide_rengi", RENK[P.renkKaide][1]], ["Yazi_rengi", RENK[P.renkYazi][1]],
    ["LED", LED_TANIM], ["Isik_noktasi_z_mm", b.Hb.toFixed(1)],
    ["Malzeme", P.malzeme.toUpperCase()], ["Kutle_g", olcum.kutleG.toFixed(0)], ["Sure_sa", olcum.sureSaat.toFixed(2)],
    ...KAYNAKLAR.map((k, i) => [`Kaynak_${i + 1}`, `${k.ad}: ${k.eser}; ${k.kaynak}; lisans: ${k.lisans}`]),
    ["Lisans_metni_d3_celestial", KAYNAKLAR.find((k) => k.metin)?.metin || ""],
  ]), `${onEk()}_bilgi.csv`, "text/csv;charset=utf-8");
});

// ---------------------------------------------------------------- YER ↔ ENLEM/BOYLAM
let sehirYaziyor = false;
function sehirUygula() {
  const s = sehirBul(el("yh-yer").value);
  if (!s) return;
  sehirYaziyor = true;
  alanlariYaz({ "yh-enlem": s[2], "yh-boylam": s[3], "yh-dilim": DILIMLER.some((d) => d[0] === s[4]) ? s[4] : "UTC" });
  // Listede olmayan dilim (ör. Lefkoşa): seçim kutusuna eklenir
  if (el("yh-dilim").value !== s[4] && !DILIMLER.some((d) => d[0] === s[4])) {
    const o = document.createElement("option");
    o.value = s[4];
    o.textContent = s[1];
    el("yh-dilim").appendChild(o);
    alanlariYaz({ "yh-dilim": s[4] });
  }
  sehirYaziyor = false;
}
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "yh-yer") sehirUygula();
  if ((t.id === "yh-enlem" || t.id === "yh-boylam") && !sehirYaziyor) {
    const s = sehirBul(el("yh-yer").value);
    if (s && (Math.abs(sayi("yh-enlem", 0) - s[2]) > 0.005 || Math.abs(sayi("yh-boylam", 0) - s[3]) > 0.005)) {
      el("yh-yer").value = "ozel";
      el("yh-yer").dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
});

// ---------------------------------------------------------------- HAZIR LAMBALAR
const HAZIR = {
  evlilik: { "yh-tarih": "2018-08-25", "yh-saat": "21:40", "yh-yer": "izmir", "yh-satir1": "Ayşe & Kerem", "yh-satir2-tur": "tarih", "yh-yogunluk": "yogun", "yh-cizgi": "oluk", "yh-yazi-tipi": "modern", "yh-cap": 140, "yh-renk-kubbe": "siyah", "yh-renk-kaide": "siyah", "yh-renk-yazi": "altin" },
  dogum: { "yh-tarih": "2024-03-14", "yh-saat": "04:10", "yh-yer": "istanbul", "yh-satir1": "Deniz", "yh-satir2-tur": "tarih", "yh-yogunluk": "dengeli", "yh-cizgi": "oluk", "yh-yazi-tipi": "klasik", "yh-cap": 120, "yh-renk-kubbe": "siyah", "yh-renk-kaide": "beyaz", "yh-renk-yazi": "siyah" },
  ilk: { "yh-tarih": "2021-02-14", "yh-saat": "20:00", "yh-yer": "ankara", "yh-satir1": "Seni ilk gördüğüm gece", "yh-satir2-tur": "tarih", "yh-yogunluk": "yogun", "yh-cizgi": "oluk", "yh-yazi-tipi": "klasik", "yh-cap": 160, "yh-renk-kubbe": "kirmizi", "yh-renk-kaide": "siyah", "yh-renk-yazi": "beyaz" },
  cocuk: { "yh-tarih": "2020-06-21", "yh-saat": "22:30", "yh-yer": "trabzon", "yh-satir1": "Elif'in gökyüzü", "yh-satir2-tur": "yok", "yh-yogunluk": "sade", "yh-cizgi": "oluk", "yh-yazi-tipi": "modern", "yh-cap": 200, "yh-renk-kubbe": "mavi", "yh-renk-kaide": "beyaz", "yh-renk-yazi": "siyah" },
};
document.querySelectorAll("[data-hazir]").forEach((b) => {
  b.addEventListener("click", () => {
    const h = HAZIR[b.dataset.hazir] || {};
    const { "yh-yer": yer, ...digeri } = h;
    if (yer) {
      alanlariYaz({ "yh-yer": yer });
      sehirUygula();
    }
    alanlariYaz(digeri);
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
  });
});

// ---------------------------------------------------------------- BAĞLA
let gecikme = null;
formBagla((t) => {
  if (t && t.id && t.id.startsWith("yh-renk")) {
    renkleriUygula(oku());
    return;
  }
  if (t && t.id === "yh-cap") S_.elleOynandi = false;
  clearTimeout(gecikme);
  gecikme = setTimeout(kurIste, 120);
});
yaziTipleriniBekle(YAZI_TIPI, () => {
  yaziOnbellek.clear();
  kurIste();
});
// Kare döngüsü yalnız çizer; model işçide kurulur
S_.dongu(() => {}, () => {
  if (!isikAcik) return false;
  const yuk = S_.renderer.getDrawingBufferSize(new THREE.Vector2()).y;
  const o = yuk / (2 * Math.tan((S_.kamera.fov * Math.PI) / 360));
  if (Math.abs(lekeMat.uniforms.olcek.value - o) > 0.5) {
    lekeMat.uniforms.olcek.value = o;
    return true;
  }
  return false;
});
if (el("yh-yer").value !== "ozel") sehirUygula();
kurIste();
