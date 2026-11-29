/* ==========================================================================
   YILDIZ HARİTASI GECE LAMBASI — GEOMETRİ (saf, DOM'suz; Node'da da çalışır)

   Yalnız manifold-3d (../../_adjy/geo.js) ve gök hesabı (gok.js).
   Yazı konturları dışarıdan gelir (main.js tarayıcı yazı tipiyle tuvale
   çizer; Node testi yer tutucu çokgen verir).

   Sahne (montaj) düzeni: kaide tabanı Z = 0, ışık noktası (LED) Z = Hb'de,
   kubbenin ufuk düzlemi de oradadır. +Y kuzey, +X doğu.

   KUBBE  soğan (ogee) profili (bkz. kubbeBicim): yakadan hafifçe dışa
          şişer, omuzdan 45°'lik kanada döner, iç bükey boğazla ince boyuna
          toplanır; tepede 45° altlı küre tepelik. İç yüz hiçbir yerde
          45°'den yatık değil, dış yüz yalnız şişkinlikte (≤ 0,34 eğim)
          dışa açılır → desteksiz basılır. Et yüzeye dik 1,6–2 mm, kanatta
          dış yüz hafifçe şişirilir (düz koni görünmesin).
          Yıldızlar: ışık noktasından yıldız yönüne giden ışın boyunca
          delik (ekseni ışık noktasına bakar), çapı parlaklıkla 0,8–2,4 mm.
          Ufkun 4° altı delik yok. Takımyıldız çizgileri iç yüzde 90° V
          oluk (kalan et ≥ 1,2 mm; ışık geçmez).
          Altta 8 mm yaka; yakada bayonet tırnakları (biri geniş: tek yönde
          oturur, kuzey hep kaidenin arkasına gelir).
   KAİDE  kubbeye oranlı, önde yazı dili olan yumurta planı; her açıda
          aynı profil: pahlı ayak bandı, iç bükey silme, boncuk kenar, düz
          üst yüz. İçte ince taban + LED kolonu, alttan açık 45° çatılı
          boşluk (malzeme ve süre), kablo kanalı (+Y, arka), dört 45° çatılı
          havalandırma kemeri, yaka yuvasında bayonet ve 45° oturma pahı.
   YAZI   üst yüzde 0,6 mm kabartma, ayrı renk: ön dilde isim ve tarih
          (kubbenin en geniş yerinin dışında, önden tamamı görünür), arkada
          pusula çizgileri, çember yayı ve kuzey oku, yaka çevresinde çerçeve
          halkası. Renk değişimi tek yerde: kaidenin bittiği katman.

   Bütün uzunluklar mm, açılar derece.
   ========================================================================== */
import { G } from "../../_adjy/geo.js";
import { gokyuzu, yon } from "./gok.js";

export const KAT = 0.2;
export const SINIR = { cap: [100, 200], et: [1.6, 2.0], delikMin: [0.8, 1.2] };
export const YOGUNLUK = { sade: 3.5, dengeli: 4.0, yogun: 4.5, cokyogun: 5.0 };
export const YAKA = 8; // kubbe yakası (ufuk düzleminin altı)
export const PAY = 0.25; // geçme boşluğu (yarıçapta)
export const UFUK_MIN = 4; // bu yükseklikten alçak yıldıza delik açılmaz
export const DELIK_MAX = 2.4;
export const OLUK = { derin: 0.6 }; // 90° V: yüzeyde 1,2 mm en (et 1,6'da 0,4 derin / 0,8 en)
export const YAZI_H = 0.6; // kabartma (3 katman)
export const LED = { kart: 20, kartKalin: 1.6, isikUstu: 3.4 }; // 20 mm yıldız kart; ışık, kart altından 3,4 mm yukarıda
const PAH = 1.2; // yaka ve oturma pahı (45°)
const KOL_R = 12.5; // LED kolonu
const TABAN = 2.4; // iç taban kalınlığı
const SEG = 128; // dönel yüzey bölümü (Ø214'te kiriş hatası 0,032 mm)
const OLUK_UST = 84; // bunun üstünde (boğaz ve tepelik) oluk yok
const TIRNAK = [
  { aci: 90, en: 18 }, // kuzey: geniş tırnak
  { aci: 210, en: 10 },
  { aci: 330, en: 10 },
];
const KILIT = 25; // bayonet çevirme açısı (saat yönünde kilitlenir)
const SQ2 = Math.SQRT2;
const R_ = Math.PI / 180;

const kis = (v, a, b) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));
const katla = (v) => +(Math.round(v / KAT + 1e-9) * KAT).toFixed(3);

/** Ayarları sınırlar içine alır (UI dışından gelen değerler de güvenli olsun) */
export function ayarlariDuzenle(A = {}) {
  const cap = Math.round(kis(+A.cap, ...SINIR.cap));
  const gok = A.gok || {};
  return {
    cap,
    et: kis(+A.et || 1.8, ...SINIR.et),
    kadir: YOGUNLUK[A.yogunluk] || kis(+A.kadir || 4.5, 3, 5),
    cizgi: A.cizgi !== false && A.cizgi !== "yok",
    delikMin: kis(+A.delikMin || 0.8, ...SINIR.delikMin),
    gok: {
      tarih: /^\d{4}-\d{2}-\d{2}$/.test(gok.tarih || "") ? gok.tarih : "2020-01-01",
      saat: /^\d{1,2}:\d{2}/.test(gok.saat || "") ? gok.saat.slice(0, 5) : "21:00",
      dilim: gok.dilim || "Europe/Istanbul",
      enlem: kis(+gok.enlem, -89, 89),
      boylam: kis(+gok.boylam, -180, 180),
    },
    yazi: A.yazi && Array.isArray(A.yazi.donguler) ? A.yazi : { donguler: [], acilar: [] },
    renkler: { kubbe: 0x1b2440, kaide: 0x5a3d2b, yazi: 0xc9a24a, ...(A.renkler || {}) },
  };
}

// ---------------------------------------------------------------- YARDIMCILAR
function izleyici() {
  const liste = [];
  const k = (o) => {
    if (o && typeof o.delete === "function") liste.push(o);
    return o;
  };
  k.temizle = (tut) => {
    for (const o of liste) if (!tut.has(o)) try { o.delete(); } catch { /* zaten silinmiş */ }
    liste.length = 0;
  };
  return k;
}

/** (r, z) profil → dönel katı. Profil yönü kendiliğinden düzeltilir. */
function donel(k, nokta, seg = SEG, derece = 360) {
  let alan = 0;
  for (let i = 0; i < nokta.length; i++) {
    const a = nokta[i], b = nokta[(i + 1) % nokta.length];
    alan += a[0] * b[1] - b[0] * a[1];
  }
  const p = alan < 0 ? nokta.slice().reverse() : nokta;
  const cs = k(new G.CS([p], "Positive"));
  return k(G.M.revolve(cs, seg, derece));
}

/** 2B profil (x, z) → +Y boyunca y0'dan y1'e uzanan prizma */
function yProfil(k, p, y0, y1) {
  const cs = k(new G.CS([p], "Positive"));
  const L = y1 - y0;
  // extrude: (x, y2, e) ; X ekseninde +90°: (x, -e, y2) → +L kaydır: y ∈ [0, L]
  return k(k(k(cs.extrude(L)).rotate([90, 0, 0])).translate([0, y1, 0]));
}

const yay = (cx, cz, r, a0, a1, n) => {
  const p = [];
  for (let i = 0; i <= n; i++) {
    const a = (a0 + ((a1 - a0) * i) / n) * R_;
    p.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
  }
  return p;
};

/** Yıldız deliği çapı: parlaklığın (akı) 0,24. kuvveti, en sönük = dMin */
export const delikCapi = (mag, kadir, dMin = 0.8) => Math.min(DELIK_MAX, dMin * 10 ** (-0.12 * (mag - kadir)));

// ---------------------------------------------------------------- KUBBE BİÇİMİ (soğan kubbe)
/**
 * Kubbe profili (r, z), ışık noktası orijinde. İç yüz (boşluk) önce kurulur,
 * her parçası desteksiz basılacak biçimde:
 *   1. şişkinlik: yakadan dışa yumuşak taşma (r artar, eğim ≤ 0,34)
 *   2. omuz: dikeyden 45°'ye dönen dış bükey yay
 *   3. kanat: 45° doğru (iç yüzün en yatık yeri, tam 45°)
 *   4. boğaz: 45°'den dikeye dönen iç bükey yay (ince boyuna toplanır)
 *   5. iç tepe: 45° sivri kapanış
 * Dış yüz iç yüzün normal yönünde "et" kadar ötelenmişidir; omuzdan boğaza
 * dek hafifçe dışa şişirilir (en çok 0,025·R): kanat düz koni gibi durmaz.
 * Dış yüz yalnız şişkinlikte dışa açılır (≤ 0,34 eğim), başka yerde içe
 * kapanır: sarkma yok. Tepede ince boyun + 45° altlı küre (tepelik).
 * cap = dış en geniş çap. Ro = yaka (ufuk) dış yarıçapı.
 */
const BICIM_ONB = new Map();
export function kubbeBicim(cap, t) {
  const anahtar = cap + "|" + t;
  if (BICIM_ONB.has(anahtar)) return BICIM_ONB.get(anahtar);
  const SIS = 0.07; // şişkinlik (Ro'ya oran)
  const Ro = cap / 2 / (1 + SIS);
  const Ri = Ro - t;
  const b = SIS * Ro;
  const zm = 0.3 * Ro;
  const rs = 0.5 * Ro; // omuz yarıçapı
  const rt = 0.32 * Ro; // boğaz yarıçapı
  const rn = 1.0; // iç boyun yarıçapı
  const Rim = Ri + b;
  const ic = []; // { p: [r, z], s: parça no }
  const ekle = (r, z, s) => ic.push({ p: [r, z], s });
  // 1. şişkinlik
  const n1 = Math.max(14, Math.ceil(zm / 1.2));
  for (let i = 0; i <= n1; i++) {
    const z = (zm * i) / n1;
    ekle(Ri + (b * (1 - Math.cos((Math.PI * z) / zm))) / 2, z, 1);
  }
  // 2. omuz (merkez (Rim − rs, zm)), 0° → 45°
  const n2 = 24;
  for (let i = 1; i <= n2; i++) {
    const a = ((45 * i) / n2) * R_;
    ekle(Rim - rs + rs * Math.cos(a), zm + rs * Math.sin(a), 2);
  }
  const P2 = ic[ic.length - 1].p;
  // 4. boğaz başlangıcı T0 ve 3. kanat (45° doğru)
  const T0r = rn + rt * (1 - Math.SQRT1_2);
  const dr = P2[0] - T0r;
  const zSon = P2[1] + dr + rt * Math.SQRT1_2; // boğaz sonu (dikey, r = rn)
  const n3 = Math.max(2, Math.ceil((dr * SQ2) / 3));
  for (let i = 1; i <= n3; i++) ekle(P2[0] - (dr * i) / n3, P2[1] + (dr * i) / n3, 3);
  // 4. boğaz: merkez (rn + rt, zSon), açı 225° → 180°
  const n4 = 24;
  for (let i = 1; i <= n4; i++) {
    const a = (225 - (45 * i) / n4) * R_;
    ekle(rn + rt + rt * Math.cos(a), zSon + rt * Math.sin(a), 4);
  }
  // 5. iç tepe
  const icTepe = [0, zSon + rn];

  // Dış yüz: normal yönde öteleme + omuz-boğaz arası hafif şişirme
  const nrm = ic.map((q, i) => {
    const a = ic[Math.max(0, i - 1)].p, c = ic[Math.min(ic.length - 1, i + 1)].p;
    const tr = c[0] - a[0], tz = c[1] - a[1];
    const l = Math.hypot(tr, tz) || 1;
    return [tz / l, -tr / l];
  });
  nrm[0] = [1, 0];
  nrm[nrm.length - 1] = [1, 0];
  const s = [0];
  for (let i = 1; i < ic.length; i++) s.push(s[i - 1] + Math.hypot(ic[i].p[0] - ic[i - 1].p[0], ic[i].p[1] - ic[i - 1].p[1]));
  const sBas = s[n1], sSon = s[s.length - 1];
  const A = 0.025 * Ro;
  const dis = ic.map((q, i) => {
    const u = Math.min(1, Math.max(0, (s[i] - sBas) / (sSon - sBas)));
    const e = t + (i >= n1 ? A * Math.sin(Math.PI * u) ** 2 : 0);
    return [q.p[0] + nrm[i][0] * e, q.p[1] + nrm[i][1] * e];
  });
  // Tepelik: ince boyun, 45° altlı küre
  const rno = rn + t;
  const hn = Math.max(4, 0.07 * Ro);
  const rb = Math.max(4.6, 0.08 * Ro);
  const zn = zSon + hn;
  const zc = zn + (rb * Math.SQRT1_2 - rno) + rb * Math.SQRT1_2;
  const tepelik = [[rno, zn]];
  for (const q of yay(0, zc, rb, -45, 90, 20)) tepelik.push(q);
  const disTam = [...dis, ...tepelik];

  // Işın araması (iç ve dış; tepelik hariç): kutupsal açıyla sıralı kırık çizgi
  const kutup = (pl) => pl.map(([r, z]) => Math.atan2(z, r) / R_);
  const icPl = [...ic.map((q) => q.p), icTepe];
  const disPl = dis;
  const thIc = kutup(icPl), thDis = kutup(disPl);
  const kes = (pl, th, alt) => {
    let lo = 0, hi = th.length - 1;
    if (alt <= th[0]) return { i: 0, r: Math.hypot(...pl[0]) };
    if (alt >= th[hi]) return { i: hi - 1, r: Math.hypot(...pl[hi]) };
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (th[m] <= alt) lo = m; else hi = m; }
    const [ar, az] = pl[lo], [br, bz] = pl[lo + 1];
    const c = Math.cos(alt * R_), sn = Math.sin(alt * R_);
    // ışın (c, sn)·ρ = a + (b − a)·u
    const dr_ = br - ar, dz_ = bz - az;
    const den = c * dz_ - sn * dr_;
    const u = Math.abs(den) > 1e-12 ? (sn * ar - c * az) / den : 0;
    const x = ar + dr_ * u, y = az + dz_ * u;
    return { i: lo, r: Math.hypot(x, y) };
  };
  const B = {
    Ro, Ri, Rmax: Ro + b, t,
    zSon, ust: zc + rb, // en üst nokta (ufuk düzlemine göre)
    altEnCok: thDis[thDis.length - 1] - 0.3, // bunun üstüne delik açılmaz (tepelik)
    profil: [[Ro - PAH, -YAKA], [Ro - PAH, -PAH], ...disTam.slice(0), icTepe, ...ic.map((q) => q.p).reverse(), [Ri - PAH, -PAH], [Ri - PAH, -YAKA]],
    ic: icPl, dis: disTam,
    rhoIc: (alt) => kes(icPl, thIc, alt).r,
    rhoDis: (alt) => kes(disPl, thDis, alt).r,
    /** iç yüzün dışa (et içine) bakan normali (r, z) */
    normalIc: (alt) => {
      const { i } = kes(icPl, thIc, alt);
      const [ar, az] = icPl[i], [br, bz] = icPl[i + 1];
      const l = Math.hypot(br - ar, bz - az) || 1;
      return [(bz - az) / l, -(br - ar) / l];
    },
  };
  // profilde ardışık yinelenen noktaları ayıkla
  B.profil = B.profil.filter((q, i, d) => i === 0 || Math.hypot(q[0] - d[i - 1][0], q[1] - d[i - 1][1]) > 1e-6);
  if (BICIM_ONB.size > 8) BICIM_ONB.clear();
  BICIM_ONB.set(anahtar, B);
  return B;
}

/** Işın yönündeki iç yüz normali (3B, et içine) */
function normal3(B, u) {
  const alt = Math.asin(Math.max(-1, Math.min(1, u[2]))) / R_;
  const [nr, nz] = B.normalIc(alt);
  const h = Math.hypot(u[0], u[1]) || 1;
  return [(u[0] / h) * nr, (u[1] / h) * nr, nz];
}

// ---------------------------------------------------------------- KAİDE ÖLÇÜLERİ
/**
 * Kaide planı: kubbeye oranlı yuvarlak gövde, önde yazı için yumuşakça
 * dışa taşan bir dil (yumurta planı). Profil her açıda aynı:
 * altta pahlı ayak bandı, ortada iç bükey silme (cove), üstte ince boncuk
 * kenar, düz üst yüz. Yazı ve pusula çizgileri üst yüzde, kubbenin en geniş
 * yerinin dışında (kubbenin altında kalmaz, önden tamamı görünür).
 *   δ(z): plan çizgisine göre yatay öteleme (− içe)
 */
export const PROFIL_UST = -5.7; // üst yüz kenarı (plan çizgisinden içe)
const ON_ACI = 60; // dilin tam genişlikte kaldığı yarım açı (önden)
const ON_GECIS = 45; // dilin gövdeye yumuşakça indiği açı
export function kaideOlcu(cap) {
  const B = kubbeBicim(cap, 1.8);
  const Rmax = B.Rmax;
  const Hb = katla(24 + (cap - 100) * 0.04);
  const cizgiBant = [Rmax + 1.6, Rmax + 5.3]; // pusula çizgileri ve çember (arka)
  const yaziBant = [Rmax + 1.6, Rmax + 16.2]; // ön dil: iki satır (5 + 3,5 mm büyük harf, Ğ/Ç payıyla)
  const R0 = cizgiBant[1] + 0.7 - PROFIL_UST; // arka/yan ayak yarıçapı
  const Ron = yaziBant[1] + 0.6 - PROFIL_UST; // ön dilin ayak yarıçapı
  /** plan yarıçapı; fi: kutupsal açı (rad, +X'ten saat yönü tersine), ön = −Y (270°) */
  const planR = (fi) => {
    let d = Math.abs(((fi / R_ - 270) % 360 + 540) % 360 - 180); // önden açısal uzaklık
    let g = 0;
    if (d <= ON_ACI) g = 1;
    else if (d < ON_ACI + ON_GECIS) g = 0.5 + 0.5 * Math.cos((Math.PI * (d - ON_ACI)) / ON_GECIS);
    return R0 + (Ron - R0) * g;
  };
  // Dış ölçü (plan sınır kutusu)
  let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  for (let i = 0; i < 720; i++) {
    const f = (i / 720) * Math.PI * 2, r = planR(f);
    x0 = Math.min(x0, r * Math.cos(f)); x1 = Math.max(x1, r * Math.cos(f));
    y0 = Math.min(y0, r * Math.sin(f)); y1 = Math.max(y1, r * Math.sin(f));
  }
  return {
    Ro: B.Ro, Rmax, Hb, R0, Ron, planR, cizgiBant, yaziBant,
    yaziYarimAci: ON_ACI - 4, // yazının yayılabileceği en geniş yarım açı (önden, °)
    kutu: { x: x1 - x0, y: y1 - y0, y0, y1 },
  };
}

/** δ(z) profili: [δ, z] noktaları, alttan üste */
function kaideProfili(H) {
  const p = [[-1.0, 0], [0, 1.0], [0, 5.4], [-0.8, 6.2]];
  const rc = 4.5; // iç bükey silme: merkez (−0,8, 6,2 + rc), −90° → −180°
  for (let i = 1; i <= 16; i++) {
    const a = (-90 - (90 * i) / 16) * R_;
    p.push([-0.8 + rc * Math.cos(a), 6.2 + rc + rc * Math.sin(a)]);
  }
  const dGovde = -0.8 - rc; // −5,3
  p.push([dGovde, H - 4.0]);
  p.push([dGovde + 1.8, H - 2.2]); // boncuğun altı: 45° dışa
  const rbn = 1.2; // boncuk yuvarlağı: merkez (δ − 1,2, H − 2,2)
  for (let i = 1; i <= 10; i++) {
    const a = ((90 * i) / 10) * R_;
    p.push([dGovde + 1.8 - rbn + rbn * Math.cos(a), H - 2.2 + rbn * Math.sin(a)]);
  }
  p.push([PROFIL_UST, H]); // üst yüze 45° iç pah
  return p;
}

/** Plan × profil → kapalı katı (yıldız biçimli plan; yatay öteleme ışınsal) */
function kaideGovdesi(o) {
  const M = 360;
  const prof = kaideProfili(o.Hb);
  const K = prof.length;
  const P = [];
  for (let j = 0; j < M; j++) {
    const f = (j / M) * Math.PI * 2, R = o.planR(f), c = Math.cos(f), s = Math.sin(f);
    P.push(prof.map(([d, z]) => [(R + d) * c, (R + d) * s, z]));
  }
  const tri = [];
  const T = (a, b, c) => tri.push(...a, ...b, ...c);
  for (let j = 0; j < M; j++) {
    const A = P[j], Bj = P[(j + 1) % M];
    for (let k = 0; k < K - 1; k++) {
      T(A[k], Bj[k], Bj[k + 1]);
      T(A[k], Bj[k + 1], A[k + 1]);
    }
    T([0, 0, 0], Bj[0], A[0]); // alt
    T([0, 0, o.Hb], A[K - 1], Bj[K - 1]); // üst
  }
  let hac = 0;
  for (let i = 0; i < tri.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = tri.slice(i, i + 9);
    hac += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }
  if (hac < 0) for (let i = 0; i < tri.length; i += 9) for (let q = 0; q < 3; q++) { const x = tri[i + 3 + q]; tri[i + 3 + q] = tri[i + 6 + q]; tri[i + 6 + q] = x; }
  return G.ucgendenManifold(new Float32Array(tri), 1e-5);
}

/** Plan çizgisinin içe ötelenmişi (2B kesit) */
function planKesit(k, o, d, n = 360) {
  const p = [];
  for (let j = 0; j < n; j++) {
    const f = (j / n) * Math.PI * 2, R = o.planR(f) + d;
    p.push([R * Math.cos(f), R * Math.sin(f)]);
  }
  return k(new G.CS([p], "Positive"));
}

// ---------------------------------------------------------------- KUBBE
/** Bayonet tırnağı kesiti (r, z) — yaka dışında, üstü 45° pahlı */
function tirnakProfil(Ro) {
  const r0 = Ro - PAH - 0.3, r1 = Ro - 0.15; // 0,3 mm yakanın içine gömülü
  const z0 = -YAKA;
  return [[r0, z0], [r1, z0], [r1, z0 + 1.4], [r0, z0 + 1.4 + (r1 - r0)]];
}

/** acı: kutupsal (+X'ten saat yönünün tersine) merkez, en: açısal genişlik */
function dilim(k, profil, aci, en, seg) {
  const m = donel(k, profil, Math.max(2, Math.ceil((en * seg) / 360)), en); // revolve bölümü yayın kendisi için sayar
  return k(m.rotate([0, 0, aci - en / 2]));
}

/** Delik ve oluk gövdeleri (kubbe yerel: ışık noktası orijinde) */
function kesiciler(k, P, B, gok) {
  const Ri = B.Ri;
  const parca = [];
  const ARA = 0.8; // iki kesik (delik/oluk) arasında kalacak en ince et: daha incesi katmanda "yüzen ada" olur
  const capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const birim = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const ic = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const aci = (a, b) => Math.acos(Math.max(-1, Math.min(1, ic(a, b))));

  // ---- Delikler: parlaktan sönüğe; öncekine 0,8 mm'den yakın düşen sönük yıldız atlanır
  const delikler = [];
  for (const y of gok.yildizlar) {
    if (y.alt < UFUK_MIN || y.alt > B.altEnCok) continue;
    const d = delikCapi(y.mag, P.kadir, P.delikMin);
    const v = yon(y.alt, y.az);
    const r = B.rhoIc(y.alt);
    if (delikler.some((q) => aci(q.v, v) * r < (q.d + d) / 2 + ARA)) continue;
    delikler.push({ alt: y.alt, az: y.az, d, mag: y.mag, v });
  }
  for (const q of delikler) {
    const r0 = B.rhoIc(q.alt) - 1.0;
    const r1 = B.rhoDis(q.alt) + 1.5;
    const cyl = k(G.M.cylinder(r1 - r0, q.d / 2, q.d / 2, q.d > 1.6 ? 20 : 16));
    parca.push(k(k(cyl.translate([0, 0, r0])).rotate([-(90 - q.alt), 0, -q.az])));
  }

  // ---- Takımyıldız olukları
  // Her çizgi iki yıldız arasında büyük daire yayıdır. Oluk, yay boyunca
  // süpürülen dikdörtgen kesittir (iç yüzün 0,5 mm içinden yüzeye dik
  // 0,6 mm derine, 0,8 mm en); ağ elle kurulur, koni bölgesinde köşeler ışın
  // boyunca gerçek iç yüze oturur. Sönük yıldızda geniş açıyla (≥ 150°)
  // kırılan çizgiler tek parça (gönye birleşimli) süpürülür: uç uca eklenen
  // düz uçlar eğik katmanlarda kırıntı ada bırakıyordu. Delikli yıldızın
  // 0,8 mm önünde, dar açılı buluşmada aralarında 0,8 mm et kalacak yerde
  // oluk kesilir; ufkun 5° altında oluk yok.
  let olukParca = 0;
  if (P.cizgi && gok.kenarlar.length) {
    // 90° V oluk: derinlik et − 1,2 mm'yi geçmez (kalan et ≥ 1,2), yüzeydeki yarı en = derinlik
    const derin = Math.min(OLUK.derin, Math.max(0.4, P.et - 1.2));
    const w = derin;
    const esik = UFUK_MIN + 1;
    const altOf = (v) => Math.asin(Math.max(-1, Math.min(1, v[2]))) / R_;
    const dAnahtar = (v) => v.map((q) => Math.round(q * 2000)).join(",");
    // Kenarlar ve düğümler
    const kenarlar = [];
    const dugumler = new Map();
    for (const [pa, pb] of gok.kenarlar) {
      if (pa[0] < esik && pb[0] < esik) continue;
      const a = yon(...pa), b = yon(...pb);
      const th = aci(a, b);
      if (th < 0.3 * R_) continue;
      const n = birim(capraz(a, b));
      const m = capraz(n, a);
      const kn = { a, b, n, m, th, ka: dAnahtar(a), kb: dAnahtar(b), araliklar: [] };
      kenarlar.push(kn);
      for (const [key, u, tg] of [[kn.ka, a, m], [kn.kb, b, capraz(b, n)]]) {
        if (!dugumler.has(key)) dugumler.set(key, { u, uclar: [] });
        dugumler.get(key).uclar.push({ kn, tg });
      }
    }
    const delikYakin = (u, pay) => delikler.some((q) => aci(q.v, u) * Ri < q.d / 2 + pay);
    // Geçiş düğümü: iki çizgi, aradaki açı ≥ 150°, yakında delik yok → tek parça süpürülür
    for (const d of dugumler.values()) {
      d.gecis = d.uclar.length === 2 && d.uclar[0].kn !== d.uclar[1].kn &&
        aci(d.uclar[0].tg, d.uclar[1].tg) >= 150 * R_ && !delikYakin(d.u, w + ARA);
    }
    const nokta = (kn, tt) => {
      const { a, m } = kn;
      return [a[0] * Math.cos(tt) + m[0] * Math.sin(tt), a[1] * Math.cos(tt) + m[1] * Math.sin(tt), a[2] * Math.cos(tt) + m[2] * Math.sin(tt)];
    };
    // Her kenarın oluk aralıkları [t0, t1]
    for (const kn of kenarlar) {
      const { a, b, n, m, th } = kn;
      const geri = (key, tg) => {
        const d = dugumler.get(key);
        if (d.gecis) return 0;
        let beta = Math.PI;
        for (const q of d.uclar) { const x = aci(q.tg, tg); if (x > 1e-6) beta = Math.min(beta, x); }
        return beta < 150 * R_ ? (2 * w + ARA) / (2 * Math.sin(beta / 2)) / Ri : 0;
      };
      const lo = geri(kn.ka, m), hi = th - geri(kn.kb, capraz(b, n));
      if (hi - lo < 0.3 * R_) continue;
      const dis = [];
      // Ufkun altı ve basılamayan yer (1°'lik örnek, sınır ikiye bölmeyle inceltilir).
      // Basılamayan: V'nin tavan kanadı 84°'den yatık (koni bölgesinde yataya
      // çok yakın giden çizgi) — orada oluk kesilir; 0,85 mm'lik yatay tavan köprü
      // olarak basılır ama tam yatay uzun parça bırakılmaz.
      const N = Math.max(2, Math.ceil((hi - lo) / R_));
      const ust = (tt) => {
        const u = nokta(kn, tt);
        const alt = altOf(u);
        if (alt < esik || alt > OLUK_UST) return false;
        const tg = [-a[0] * Math.sin(tt) + m[0] * Math.cos(tt), -a[1] * Math.sin(tt) + m[1] * Math.cos(tt), -a[2] * Math.sin(tt) + m[2] * Math.cos(tt)];
        const Nn = normal3(B, u);
        // yanal yön yüzeyin teğet düzleminde (koni bölgesinde ışına dik olan n eğik kalır)
        const nl = birim([n[0] - ic(n, Nn) * Nn[0], n[1] - ic(n, Nn) * Nn[1], n[2] - ic(n, Nn) * Nn[2]]);
        for (const sg of [-1, 1]) {
          const kanat = [Nn[0] - sg * nl[0], Nn[1] - sg * nl[1], Nn[2] - sg * nl[2]]; // kenardan V tepesine
          let f = birim(capraz(tg, kanat));
          const ic_ = [Nn[0] * 0.5 - sg * nl[0], Nn[1] * 0.5 - sg * nl[1], Nn[2] * 0.5 - sg * nl[2]]; // kenardan oluk içine
          if (ic(f, ic_) < 0) f = f.map((x) => -x);
          if (f[2] < -Math.sin(84 * R_)) return false;
        }
        return true;
      };
      const sinir = (x0, x1) => {
        let p = x0, q = x1;
        const s0 = ust(p);
        for (let i = 0; i < 20; i++) { const o = (p + q) / 2; if (ust(o) === s0) p = o; else q = o; }
        return (p + q) / 2;
      };
      let onceki = lo, oUst = ust(lo), basAlt = oUst ? null : lo - 1;
      for (let i = 1; i <= N; i++) {
        const tt = lo + ((hi - lo) * i) / N;
        const u = ust(tt);
        if (u !== oUst) {
          const sb = sinir(onceki, tt);
          if (!u) basAlt = sb;
          else { dis.push([basAlt, sb]); basAlt = null; }
        }
        onceki = tt;
        oUst = u;
      }
      if (basAlt !== null) dis.push([basAlt, hi + 1]);
      // Yakından geçtiği delikler
      for (const q of delikler) {
        const yan = Math.asin(Math.max(-1, Math.min(1, ic(q.v, n))));
        const sn = (q.d / 2 + w + ARA) / Ri;
        if (Math.abs(yan) >= sn) continue;
        const t0 = Math.atan2(ic(q.v, m), ic(q.v, a));
        const del = Math.sqrt(sn * sn - yan * yan);
        if (t0 + del < lo || t0 - del > hi) continue;
        dis.push([t0 - del, t0 + del]);
      }
      dis.sort((x, y) => x[0] - y[0]);
      let bas = lo;
      for (const [d0, d1] of dis) {
        if (d0 > bas) kn.araliklar.push([bas, Math.min(d0, hi)]);
        bas = Math.max(bas, d1);
        if (bas >= hi) break;
      }
      if (bas < hi) kn.araliklar.push([bas, hi]);
      kn.araliklar = kn.araliklar.filter(([x, y]) => y - x >= 0.3 * R_);
    }
    // Zincirler: geçiş düğümünde biri sonda, öteki başta biten aralıklar birleşir
    const bitisik = (kn, ar, key) => {
      // ar, kn'nin key ucuna dayanıyor mu
      return key === kn.ka ? ar[0] < 1e-9 : Math.abs(ar[1] - kn.th) < 1e-9;
    };
    const komsu = (kn, key) => {
      const d = dugumler.get(key);
      if (!d || !d.gecis) return null;
      const diger = d.uclar.find((q) => q.kn !== kn);
      if (!diger) return null;
      const ok = diger.kn;
      const ar = key === ok.ka ? ok.araliklar[0] : ok.araliklar[ok.araliklar.length - 1];
      if (!ar || !bitisik(ok, ar, key)) return null;
      // ters: zincir yönü kenarın b→a yönünde mi
      return { kn: ok, ar, ters: key !== ok.ka };
    };
    const ad = (p) => kenarlar.indexOf(p.kn) + ":" + p.kn.araliklar.indexOf(p.ar);
    const kullan = new Set();
    const zincirler = [];
    for (const kn of kenarlar) {
      for (const ar of kn.araliklar) {
        if (kullan.has(ad({ kn, ar }))) continue;
        // Geriye doğru zincirin başı (döngüde başa dönünce durur)
        let bas = { kn, ar, ters: false };
        const gorulen = new Set([ad(bas)]);
        for (;;) {
          const key = bas.ters ? bas.kn.kb : bas.kn.ka; // zincir yönünde başlangıç ucu
          if (!bitisik(bas.kn, bas.ar, key)) break;
          const o = komsu(bas.kn, key);
          if (!o || gorulen.has(ad(o))) break;
          gorulen.add(ad(o));
          // o, key düğümünden uzaklaşıyor; geriye yürürken yönü ters çevrilir
          bas = { kn: o.kn, ar: o.ar, ters: !o.ters };
        }
        const z = [];
        let cur = bas;
        for (;;) {
          if (kullan.has(ad(cur))) break;
          kullan.add(ad(cur));
          z.push(cur);
          const key = cur.ters ? cur.kn.ka : cur.kn.kb; // zincir yönünde bitiş ucu
          if (!bitisik(cur.kn, cur.ar, key)) break;
          const o = komsu(cur.kn, key);
          if (!o) break;
          cur = o;
        }
        if (z.length) zincirler.push(z);
      }
    }
    // Ağ: her zincir ≤ 2,5°'de örneklenir. Kesit 90° V: yüzeyde 2·derin en,
    // yüzeye dik derin kadar; kanatlar yüzey normaline 45° (iç yüz ≤ 45°
    // sarkık olduğundan kanatlar da en çok 45° sarkar, oluk tavanı havada
    // kalmaz). Uçlarda V rampayla yüzeye çıkar (aşağıda).
    // Yanal yön kenar normali; düğümde gönye.
    const yanal = (p) => (p.ters ? p.kn.n.map((x) => -x) : p.kn.n);
    for (const z of zincirler) {
      const orn = [];
      z.forEach((p, i) => {
        const [t0, t1] = p.ar;
        const nn = yanal(p);
        const N = Math.max(1, Math.ceil((t1 - t0) / (2.5 * R_)));
        for (let j = 0; j <= N; j++) {
          if (i > 0 && j === 0) continue; // düğüm, önceki parçanın son örneği
          const tt = p.ters ? t1 - ((t1 - t0) * j) / N : t0 + ((t1 - t0) * j) / N;
          let L = nn;
          if (j === N && i < z.length - 1) {
            const sn = yanal(z[i + 1]);
            const ort = birim([nn[0] + sn[0], nn[1] + sn[1], nn[2] + sn[2]]);
            const c = Math.max(0.5, ic(ort, nn));
            L = ort.map((x) => x / c);
          }
          orn.push({ u: nokta(p.kn, tt), L });
        }
      });
      if (orn.length < 2) continue;
      // Yay boyu (mm) ve uç rampaları için ek örnekler
      const s = [0];
      for (let i = 1; i < orn.length; i++) s.push(s[i - 1] + aci(orn[i - 1].u, orn[i].u) * Ri);
      const boy = s[s.length - 1];
      if (boy < 2 * derin + 0.2) continue;
      const ekle = (hedef) => {
        let i = 1;
        while (i < s.length && s[i] < hedef) i++;
        if (i >= s.length || Math.abs(s[i] - hedef) < 0.05 || Math.abs(s[i - 1] - hedef) < 0.05) return;
        const f = (hedef - s[i - 1]) / (s[i] - s[i - 1]);
        const A = orn[i - 1], B = orn[i];
        const u = birim(A.u.map((x, q) => x + (B.u[q] - x) * f));
        // ara örneğin yanal yönü: düz parça içinde (gönyesiz) olanınki
        const L = (ic(A.L, A.L) < ic(B.L, B.L) ? A.L : B.L);
        orn.splice(i, 0, { u, L });
        s.splice(i, 0, hedef);
      };
      // Uç rampası: V, uçta yüzeye çıkar. Yukarı giden oluğun tepe ucunda rampa
      // tavan olur; tavan 45°'den yatık kalmayana dek rampa uzatılır
      // (dik duvarda 1×derin, 30° sarkıkta ~4×, koni bölgesinde en çok 16×).
      const yuzN = (o) => normal3(B, o.u);
      const yuzP = (o) => { const r = B.rhoIc(altOf(o.u)); return o.u.map((x) => x * r); };
      const rampa = (iu, ik) => {
        const SE = yuzP(orn[iu]);
        const K = yuzP(orn[ik]);
        const tt = birim([SE[0] - K[0], SE[1] - K[1], SE[2] - K[2]]);
        const NE = yuzN(orn[iu]);
        const LE = birim(orn[iu].L);
        const sinirBoy = boy * 0.45;
        for (const kat of [1, 2, 4, 8, 16]) {
          const Lr = derin * kat;
          if (Lr > sinirBoy) return Math.max(Math.min(derin, sinirBoy), sinirBoy);
          const v = [0, 1, 2].map((q) => SE[q] - (SE[q] - tt[q] * Lr + NE[q] * derin));
          let f = birim(capraz(v, LE));
          if (ic(f, [tt[0] + NE[0], tt[1] + NE[1], tt[2] + NE[2]]) > 0) f = f.map((x) => -x);
          if (f[2] >= -0.72) return Lr;
        }
        return Math.min(16 * derin, sinirBoy);
      };
      const Lb = rampa(0, 1);
      const Le = rampa(orn.length - 1, orn.length - 2);
      ekle(Lb);
      ekle(boy - Le);
      const kose = orn.map((o, i) => {
        const { u } = o;
        const ri = B.rhoIc(altOf(u));
        const Nn = yuzN(o); // iç yüzün et içine bakan normali (profilden)
        // yanal yön yüzeyin teğet düzlemine izdüşürülür (gönye boyu korunur)
        const L0 = o.L, l0 = Math.hypot(...L0), ln = ic(L0, Nn);
        const L = birim([L0[0] - ln * Nn[0], L0[1] - ln * Nn[1], L0[2] - ln * Nn[2]]).map((x) => x * l0);
        const d = Math.max(0.05, derin * Math.min(1, s[i] / Lb, (boy - s[i]) / Le));
        const S = [u[0] * ri, u[1] * ri, u[2] * ri];
        const Pk = (nf, lf) => [S[0] + Nn[0] * nf + L[0] * lf, S[1] + Nn[1] * nf + L[1] * lf, S[2] + Nn[2] * nf + L[2] * lf];
        return [Pk(-0.5, -d), Pk(-0.5, d), Pk(0, d), Pk(d, 0), Pk(0, -d)];
      });
      const tri = [];
      const T = (p, q, r) => tri.push(...p, ...q, ...r);
      const K = 5;
      for (let i = 0; i < kose.length - 1; i++) {
        const A = kose[i], B = kose[i + 1];
        for (let c = 0; c < K; c++) {
          const c1 = (c + 1) % K;
          T(A[c], B[c], B[c1]);
          T(A[c], B[c1], A[c1]);
        }
      }
      const K0 = kose[0], K1 = kose[kose.length - 1];
      for (let c = 1; c < K - 1; c++) {
        T(K0[0], K0[c], K0[c + 1]);
        T(K1[0], K1[c + 1], K1[c]);
      }
      // Yön: işaretli hacim negatifse üçgenler ters çevrilir
      let hac = 0;
      for (let i = 0; i < tri.length; i += 9) {
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = tri.slice(i, i + 9);
        hac += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
      }
      if (hac < 0) {
        for (let i = 0; i < tri.length; i += 9) {
          for (let j = 0; j < 3; j++) { const x = tri[i + 3 + j]; tri[i + 3 + j] = tri[i + 6 + j]; tri[i + 6 + j] = x; }
        }
      }
      try {
        parca.push(k(G.ucgendenManifold(new Float32Array(tri), 1e-5)));
        olukParca++;
      } catch { /* bozuk zincir atlanır */ }
    }
  }
  return { parca, delikler: delikler.map(({ v, ...q }) => q), olukParca };
}

function kubbeKur(k, P, B, gok) {
  let govde = donel(k, B.profil);
  const { parca, delikler, olukParca } = kesiciler(k, P, B, gok);
  if (parca.length) govde = k(govde.subtract(k(G.M.union(parca))));
  const tirnaklar = TIRNAK.map((q) => dilim(k, tirnakProfil(B.Ro), q.aci, q.en, SEG));
  govde = k(G.M.union([govde, ...tirnaklar]));
  return { govde, delikler, olukParca };
}

// ---------------------------------------------------------------- KAİDE
function kaideKur(k, o, t) {
  const { Ro, Hb } = o;
  const Ri = Ro - t;
  const rCav = Ri - PAH + 0.4; // yakanın oturduğu basamak: 1,4 mm temas
  const rPk = Ro - PAH + PAY; // yaka yuvası
  const zBas = Hb - YAKA - 0.1; // basamak (yaka altı 0,1 mm boşluk)

  let g = k(kaideGovdesi(o));

  // İç boşluk: taban üstünden yaka basamağına, yaka yuvası, 45° oturma pahı
  const ic = [[0, TABAN], [rCav, TABAN], [rCav, zBas], [rPk, zBas], [rPk, Hb - PAH], [Ro + PAY, Hb], [Ro + PAY, Hb + 2], [0, Hb + 2]];
  g = k(g.subtract(donel(k, ic)));

  // Gövde içinde alttan açık boşluk: yaka duvarının dışından plan çizgisinin
  // 8,3 mm içine dek; üstü her açıda 45° çatı (tepe çizgisi açıyla değişir,
  // köprü yok). Işınsal kesit beşgen: (ra, −1) (rb, −1) (rb, hv) tepe (ra, hv)
  const ra = rCav + 2.4;
  const rbF = (f) => o.planR(f) + PROFIL_UST - 2.6;
  const enGenis = o.Ron + PROFIL_UST - 2.6 - ra;
  const hv = Math.max(TABAN + 7, Hb - 3 - enGenis / 2);
  {
    const M = 240;
    const halka = [];
    for (let j = 0; j < M; j++) {
      const f = (j / M) * Math.PI * 2, c = Math.cos(f), sn = Math.sin(f), rb = rbF(f);
      const P = (r, z) => [r * c, r * sn, z];
      halka.push([P(ra, -1), P(rb, -1), P(rb, hv), P((ra + rb) / 2, hv + (rb - ra) / 2), P(ra, hv)]);
    }
    const tri = [];
    const T = (x, y, z) => tri.push(...x, ...y, ...z);
    for (let j = 0; j < M; j++) {
      const A = halka[j], Bj = halka[(j + 1) % M];
      for (let q = 0; q < 5; q++) {
        const q1 = (q + 1) % 5;
        T(A[q], Bj[q], Bj[q1]);
        T(A[q], Bj[q1], A[q1]);
      }
    }
    let hac = 0;
    for (let i = 0; i < tri.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = tri.slice(i, i + 9);
      hac += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
    }
    if (hac < 0) for (let i = 0; i < tri.length; i += 9) for (let q = 0; q < 3; q++) { const x = tri[i + 3 + q]; tri[i + 3 + q] = tri[i + 6 + q]; tri[i + 6 + q] = x; }
    g = k(g.subtract(k(G.ucgendenManifold(new Float32Array(tri), 1e-5))));
  }

  // LED kolonu
  const zUst = Hb - LED.isikUstu + 1.0; // kart 1 mm gömülür
  const kol = donel(k, [[0, 0], [KOL_R, 0], [KOL_R, zUst - 0.6], [KOL_R - 0.6, zUst], [0, zUst]], 96);
  // Kablo kanalının üst örtüsü: kolondan halkaya, +Y boyunca
  const ortu = yProfil(k, [[-5.3, 0], [5.3, 0], [5.3, 5.1], [1.8, 8.6], [-1.8, 8.6], [-5.3, 5.1]], KOL_R - 2, rCav + 0.6);
  g = k(G.M.union([g, kol, ortu]));

  const kes = [];
  // LED yuvası (yıldız kart), kablo deliği ve kablo yarığı
  kes.push(k(k(G.M.cylinder(4, LED.kart / 2 + 0.3, LED.kart / 2 + 0.3, 96)).translate([0, 0, zUst - 1.0])));
  kes.push(k(k(G.M.cylinder(zUst + 2, 3, 3, 32)).translate([0, 0, -1])));
  kes.push(k(k(G.M.cube([4, KOL_R + 2, zUst + 2])).translate([-2, 0, -1])));
  // Kablo tüneli: tabanın altında, merkezden arkaya (alttan açık, 45° çatı)
  kes.push(yProfil(k, [[-3.5, -1], [3.5, -1], [3.5, 3.5], [0, 7], [-3.5, 3.5]], -3, o.R0 + 2));
  // Havalandırma kemerleri: tabana bitişik, 45° çatılı
  const hava = [[-2.5, TABAN], [2.5, TABAN], [2.5, TABAN + 3], [0, TABAN + 5.5], [-2.5, TABAN + 3]];
  for (const az of [60, 120, 240, 300]) {
    const tunel = yProfil(k, hava, rCav - 1, o.Ron + 1);
    kes.push(k(tunel.rotate([0, 0, -az]))); // +Y'den saat yönünde az
  }
  // Bayonet: dikey giriş yarığı + 45° tavanlı kilit kanalı
  const yr0 = rPk - 0.1, yr1 = Ro + 0.15;
  const yarik = [[yr0, zBas - 0.01], [yr1, zBas - 0.01], [yr1, Hb + 1], [yr0, Hb + 1]];
  const kanalB = [[yr0, zBas - 0.01], [yr1, zBas - 0.01], [yr1, zBas + 1.75], [yr0, zBas + 1.75 + (yr1 - yr0)]];
  for (const q of TIRNAK) {
    const ye = q.en + 3;
    kes.push(dilim(k, yarik, q.aci + KILIT, ye, SEG));
    const bas = q.aci - q.en / 2 - 1;
    const son = q.aci + KILIT + ye / 2;
    kes.push(dilim(k, kanalB, (bas + son) / 2, son - bas, SEG));
  }
  g = k(g.subtract(k(G.M.union(kes))));
  return { govde: g, rCav, zBas, zUst };
}

// ---------------------------------------------------------------- YAZI VE PUSULA
/**
 * Üst yüzde 0,6 mm kabartma, ayrı renk (renk değişimi tek kez, kaidenin
 * bittiği katmanda): ön dilde isim ve tarih (main.js yay boyunca dizer),
 * arka ve yanlarda pusula çizgileri + dış çember yayı + kuzey oku, kubbe
 * yakasının çevresinde ince çerçeve halkası.
 */
function yaziKur(k, A, o) {
  const { Hb, Rmax, Ro, cizgiBant } = o;
  const parcalar = [];
  const d = (A.yazi.donguler || []).filter((q) => q.length >= 3);
  if (d.length) parcalar.push(k(new G.CS(d.map((q) => q.map((p) => (Array.isArray(p) ? p : [p.x, p.y]))), "EvenOdd")));
  // Yazının kapladığı pusula açıları (azimut, °)
  const dolu = (A.yazi.acilar || []).map(([a0, a1]) => [a0 - 5, a1 + 5]);
  const icinde = (az) => dolu.some(([a0, a1]) => [az, az + 360, az - 360].some((x) => x >= a0 && x <= a1));
  const [c0, c1] = cizgiBant;
  const cember = [c1 - 0.7, c1]; // dış çember yayı
  const cubuk = (az, L, en) => k(k(k(G.CS.square([en, L + 0.1], false)).translate([-en / 2, cember[0] - L])).rotate(-az));
  let cizgiSay = 0;
  for (let az = 0; az < 360; az += 10) {
    if (az === 0 || icinde(az)) continue;
    const buyuk = az % 90 === 0, orta = az % 30 === 0;
    const L = Math.min(cember[0] - c0, buyuk ? 3.2 : orta ? 2.4 : 1.5);
    parcalar.push(cubuk(az, L, buyuk ? 1.1 : 0.9));
    cizgiSay++;
  }
  // Çember yayı: yazının olmadığı açılarda (arka)
  const halka = k(k(G.CS.circle(cember[1], 240)).subtract(k(G.CS.circle(cember[0], 240))));
  if (dolu.length) {
    // yazı açılarını (ön) dışarıda bırakan kama
    const [a0, a1] = dolu[0];
    const kama = [[0, 0]];
    for (let i = 0; i <= 24; i++) {
      const az = a0 + ((a1 - a0) * i) / 24, f = (90 - az) * R_;
      kama.push([Math.cos(f) * (c1 + 30), Math.sin(f) * (c1 + 30)]);
    }
    parcalar.push(k(halka.subtract(k(new G.CS([kama], "EvenOdd"))))); // yön ne olursa olsun
  } else parcalar.push(halka);
  // Kuzey: dışa bakan ok
  parcalar.push(k(new G.CS([[[-1.9, c0], [1.9, c0], [0, cember[0] + 0.05]]], "Positive")));
  // Kırpma: üst yüzün içi (kenar pahından 0,5 mm içeride), kubbenin en geniş yerinin dışı
  const ustYuz = k(planKesit(k, o, PROFIL_UST - 0.5).subtract(k(G.CS.circle(Rmax + 1.0, 240))));
  let birlesik = k(k(G.CS.union(parcalar)).intersect(ustYuz));
  // Yaka çerçevesi: oturma pahının hemen dışında ince halka
  const cerceve = k(k(G.CS.circle(Ro + PAY + 1.7, 240)).subtract(k(G.CS.circle(Ro + PAY + 0.5, 240))));
  birlesik = k(birlesik.add(cerceve));
  if (birlesik.isEmpty()) return { govde: null, cizgiSay };
  return { govde: k(k(birlesik.extrude(YAZI_H)).translate([0, 0, Hb])), cizgiSay };
}

// ---------------------------------------------------------------- MODEL
/** Parça başına hangi ayarlara bağlı (işçi önbelleği bu anahtarlarla çalışır) */
export function parcaAnahtari(ad, A0) {
  const A = ayarlariDuzenle(A0);
  if (ad === "kubbe") return JSON.stringify([A.cap, A.et, A.kadir, A.cizgi, A.delikMin, A.gok]);
  if (ad === "kaide") return JSON.stringify([A.cap, A.et]);
  return JSON.stringify([A.cap, A.yazi]);
}

/**
 * A: { cap, et, yogunluk|kadir, cizgi, delikMin, gok: {tarih, saat, dilim, enlem, boylam},
 *      yazi: { donguler: [[x,y]...][], acilar: [[az0, az1]] }, renkler }
 * yap: kurulacak parçalar (vars. hepsi)
 * → { parcalar: [{ ad, renk, man, baski: [dx,dy,dz] }], olcu, bilgi }
 *   man montaj konumunda; baskı yönü için man.translate(baski).
 */
export function modelKur(A0, yap = ["kubbe", "kaide", "yazi"]) {
  const A = ayarlariDuzenle(A0);
  const k = izleyici();
  const olc = kaideOlcu(A.cap);
  const B = kubbeBicim(A.cap, A.et);
  const { Ro, Hb } = olc;
  const parcalar = [];
  const tut = new Set();
  const bilgi = { Ro, Rmax: B.Rmax, R0: olc.R0, Ron: olc.Ron, Hb, et: A.et, kadir: A.kadir, isikZ: Hb, kilit: KILIT };

  if (yap.includes("kubbe")) {
    const gok = gokyuzu({ ...A.gok, kadir: A.kadir, cizgiler: A.cizgi });
    const kubbe = kubbeKur(k, A, B, gok);
    const man = k(kubbe.govde.translate([0, 0, Hb]));
    tut.add(man);
    parcalar.push({ ad: "kubbe", renk: A.renkler.kubbe, man, baski: [0, 0, -(Hb - YAKA)] });
    Object.assign(bilgi, {
      delikler: kubbe.delikler,
      yildizToplam: gok.yildizlar.length,
      yildizGorunur: gok.yildizlar.filter((y) => y.alt >= UFUK_MIN).length,
      olukParca: kubbe.olukParca,
      utcMs: gok.utcMs,
      farkSaat: gok.farkSaat,
      lst: gok.lstDerece,
    });
  }
  if (yap.includes("kaide")) {
    const kaide = kaideKur(k, olc, A.et);
    tut.add(kaide.govde);
    parcalar.push({ ad: "kaide", renk: A.renkler.kaide, man: kaide.govde, baski: [0, 0, 0] });
    bilgi.ledKartZ = kaide.zUst - 1.0;
  }
  if (yap.includes("yazi")) {
    const yazi = yaziKur(k, A, olc);
    if (yazi.govde) {
      tut.add(yazi.govde);
      parcalar.push({ ad: "yazi", renk: A.renkler.yazi, man: yazi.govde, baski: [0, 0, 0] });
    }
    bilgi.cizgiSay = yazi.cizgiSay;
  }
  k.temizle(tut);
  const ust = Hb + B.ust;
  return {
    parcalar,
    olcu: { x: olc.kutu.x, y: olc.kutu.y, z: ust, kubbeYuk: ust - (Hb - YAKA), kubbeCap: 2 * B.Rmax },
    bilgi,
  };
}

/**
 * Kütle ve süre (Kobra S1, 0,2 mm, %15 dolgu). Anycubic Slicer Next ile
 * Ø100 / Ø120 / Ø140 / Ø200 kurulumlarında dilimlenip ayarlandı (±%6):
 *   kubbe: et çoğunlukla çevre; büyük kubbede kalınlaşan kanat ve tepelik
 *          dolgulu → hacmin %(98,5 − 0,053·V)'i; ~29,5 g/sa
 *   kaide + yazı: dolgulu gövde → hacmin %62,4'ü; ~43 g/sa + 0,14 sa
 *   yazı rengi: tek renk değişimi + 3 katman ≈ 0,15 sa
 */
export function olcumHesap(parcalar, yogunluk = 1.24) {
  const h = {};
  for (const p of parcalar) h[p.ad] = (p.hacimCm3 ?? p.man.volume() / 1000);
  const kubbe = h.kubbe || 0, kaide = h.kaide || 0, yazi = h.yazi || 0;
  const kubbeG = kubbe * Math.max(0.8, 0.985 - 0.00053 * kubbe) * yogunluk;
  const kaideG = (kaide + yazi) * 0.624 * yogunluk;
  const kutleG = kubbeG + kaideG;
  const sureSaat = kubbeG / 29.5 + kaideG / 43 + 0.14 + (yazi > 0 ? 0.15 : 0);
  return { hacimCm3: kubbe + kaide + yazi, kutleG, sureSaat, kubbeG, kaideG };
}

/** Worker dönüşü: Manifold → aktarılabilir diziler */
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
    const d = G.denetle(p.man);
    const kutu = p.man.boundingBox();
    p.man.delete();
    aktar.push(pos.buffer, idx.buffer);
    return { ad: p.ad, renk: p.renk, baski: p.baski, pos, idx, denetim: d, hacimCm3: d.hacimCm3, kutu: { min: [...kutu.min], max: [...kutu.max] } };
  });
  return { sonuc: { parcalar, olcu: sonuc.olcu, bilgi: sonuc.bilgi }, aktar };
}

/**
 * Önbellekli kurulum (işçi ve yedek yol): yalnız ayarı değişen parça yeniden
 * kurulur. Renk ve yazı değişince kubbe (en pahalısı) hazırdan gelir.
 * ob: kalıcı nesne { kubbe, kaide, yazi: { anahtar, p }, bilgi, olcu }
 */
export function onbellekliKur(ob, A) {
  const adlar = ["kubbe", "kaide", "yazi"];
  const yap = adlar.filter((ad) => !ob[ad] || ob[ad].anahtar !== parcaAnahtari(ad, A));
  if (yap.length) {
    const { sonuc } = paketle(modelKur(A, yap));
    for (const ad of yap) ob[ad] = { anahtar: parcaAnahtari(ad, A), p: sonuc.parcalar.find((p) => p.ad === ad) || null };
    ob.bilgi = { ...(ob.bilgi || {}), ...sonuc.bilgi };
    ob.olcu = sonuc.olcu;
  }
  return { parcalar: adlar.map((ad) => ob[ad].p).filter(Boolean), bilgi: ob.bilgi, olcu: ob.olcu, yeni: yap };
}
