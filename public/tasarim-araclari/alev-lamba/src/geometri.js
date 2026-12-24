/* ==========================================================================
   ALEV MASA LAMBASI — geometri (katılar manifold-3d ile)

   Üç baskı parçası, hepsi desteksiz:
     govde : ışığı süzen biçim, ağzı tablada. İki ailesi var:
             alev ve sarmal → her biri kendi başına ince bir yaprak olan dilimler.
               Dilimin bir kenarı dışta, öteki kenarı komşusunun arkasındadır;
               aradaki yarıktan ampulün aydınlattığı iç yüz görünür.
             damla → nervürlü kabuk; nervürlerin arası ince, ışığı geçirir.
     ayak  : duyu taşıyan boru (_adjy/lamba-ortak.js), baş aşağı.
     kaide : iki kilit halkası, altında kablo oluğu.

   Gövde kaideye çevrilip kilitlenir; ampul gövde kaldırılınca değişir.
   ========================================================================== */
import {
  TAU, clamp, yumusak, karistir, egri, copKur, levha, yigin, enBuyuk, donel, kilitDisi, kilitErkek, duyAyagi, duyKilidi,
  kabloOluk, kaideKenar, ampulUzak, dengeHesap, HALKA, DUY, AMPUL, DUY_ALT,
} from "../../_adjy/lamba-ortak.js";

export const VARSAYILAN = { t: 1.3, pay: 0.25, ampulPay: 15, aci: 15 };
export const SINIR = { boy: [200, 250], en: [100, 140], burgu: [0, 100], sira: [0, 2] };
export const BICIMLER = ["alev", "damla", "sarmal"];
/** Dilim ayarının (az, orta, çok) biçime göre karşılığı */
export const DILIM = { alev: [2, 3, 4], damla: [10, 14, 18], sarmal: [3, 4, 5] };

const KH = 15; // kaidenin üst yüzü
const PLAKA_UST = KH + DUY_ALT - 1; // duy plakasının üstü: altında duy ve kablonun dönüşü

const PROFIL = {
  alev: egri([[0, 0.66], [0.13, 0.86], [0.3, 1], [0.44, 0.93], [0.58, 0.71], [0.72, 0.43], [0.86, 0.2], [1, 0.035]]),
  damla: egri([[0, 0.66], [0.12, 0.86], [0.3, 1], [0.44, 0.94], [0.58, 0.74], [0.72, 0.47], [0.86, 0.2], [0.95, 0.075], [1, 0.03]]),
  sarmal: egri([[0, 0.8], [0.22, 0.98], [0.45, 0.92], [0.7, 0.72], [0.88, 0.48], [1, 0.32]]),
};

/** Gövde çerçevesinde z yüksekliğinde duvarın dış yüzünün inebileceği en küçük yarıçap */
function enIc(z, A) {
  const y = z + KH - PLAKA_UST - DUY.agiz;
  let r = 0;
  for (let i = 0; i < AMPUL.length - 1; i++) for (let j = 0; j < 3; j++) {
    const u = j / 3, ar = karistir(AMPUL[i][0], AMPUL[i + 1][0], u), d = y - karistir(AMPUL[i][1], AMPUL[i + 1][1], u);
    if (Math.abs(d) < A.ampulPay) r = Math.max(r, ar + Math.sqrt(A.ampulPay ** 2 - d * d));
  }
  return r ? r + A.t + 0.6 : 0;
}

const aciFarki = (f) => f - TAU * Math.round(f / TAU);

/** Yaprak ızgarasının satır sayısı; boylar satıra oturtulur ki komşu yaprakların dikişi pürüzsüz olsun */
const satir = (H) => Math.round(H / 1.9);
const oturt = (boylar, H) => boylar.map((b) => Math.round(b * satir(H)) / satir(H));

/**
 * Bir yaprağın ızgaraları. nok(u, t) → [x, y]; et(u, t, yay): duvar kalınlığı.
 * u 0 → 1 saat yönünde ilerler; iç yüz yatay normal boyunca içeridedir.
 */
function yaprak(H, hk, nok, et) {
  const NV = Math.round(hk * satir(H)), NU = 40, dis = [], ic = [];
  for (let i = 0; i <= NV; i++) {
    const t = (i / NV) * hk, z = t * H, d = [], q = [];
    const P = Array.from({ length: NU + 1 }, (_, j) => nok(j / NU, t));
    let yol = 0;
    const y = P.map((p, j) => (yol += j ? Math.hypot(p[0] - P[j - 1][0], p[1] - P[j - 1][1]) : 0));
    for (let j = 0; j <= NU; j++) {
      const a = P[Math.max(0, j - 1)], b = P[Math.min(NU, j + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      // Kenar yuvarlanır: son 1,2 mm'de kalınlık incelir
      const kalan = Math.min(y[j], yol - y[j]), e = et(j / NU, t, y[j], yol) * Math.sqrt(clamp(kalan / 1.2 + 0.4, 0.4, 1));
      d.push([P[j][0], P[j][1], z]);
      q.push([P[j][0] + ((b[1] - a[1]) / L) * e, P[j][1] - ((b[0] - a[0]) / L) * e, z]);
    }
    dis.push(d);
    ic.push(q);
  }
  return { dis, ic };
}

/**
 * Alev: her dilimin bir kenarı dışta, öteki komşusunun arkasında. Yarık dipte
 * kapalı, ortada en geniş; bir dilim uca çıkar, ötekiler yolda sivrilir.
 */
function alev(S, A, H, W, n) {
  const yr = W / 2, burgu = S.burgu / 100, R = PROFIL.alev;
  const don = 0.55 + 1.5 * burgu;
  const teta = (t) => don * (Math.pow(t, 0.9) - 0.42);
  const g0 = 0.3 * yr;
  const aralik = egri([[0, 0], [0.06, 0], [0.22, g0 * 0.8], [0.42, g0], [0.62, g0 * 0.75], [0.85, g0 * 0.3], [1, 0]]);
  const ort = egri([[0, 1.22], [0.07, 1.2], [0.26, 0.98], [0.42, 0.93], [0.6, 1.0], [0.8, 1.15], [1, 1.2]]);
  const ex = egri([[0, 0], [0.3, -0.02 * W], [0.58, -0.075 * W], [0.8, 0.0], [1, 0.17 * W]]);
  const ey = egri([[0, 0], [0.5, 0], [0.8, -0.03 * W], [1, 0.02 * W]]);
  const boylar = oturt([1, 0.84, 0.74, 0.66], H);
  // İç kenar ampule payından fazla yaklaşmaz; sınır az noktalı yumuşak bir eğridir (yüzeyde bant kalmasın)
  const DN = 10, tepe = Array.from({ length: DN + 1 }, (_, i) => {
    let m = 0;
    for (let q = -10; q <= 10; q++) { const t = clamp((i + q / 10) / DN, 0, 1), c = enIc(t * H, A); if (c) m = Math.max(m, c + Math.hypot(ex(t), ey(t))); }
    return m;
  });
  const ic = egri(tepe.map((_, i) => [i / DN, Math.max(...tepe.map((m, j) => m - 11 * Math.abs(i - j)), 0)]));
  const yarik = (t, r0) => { const a = aralik(t), b = Math.max(0, r0 - ic(t)); return a > 0 && b > 0 ? (a * b) / Math.cbrt(a ** 3 + b ** 3) : 0; };
  const l = [];
  for (let k = 0; k < n; k++) {
    const hk = boylar[k];
    l.push(yaprak(H, hk, (u, t) => {
      const s = t / hk;
      const uc = k ? 1 - 0.994 * Math.pow(clamp((s - 0.36) / 0.64, 0, 1), 1.5) : 1 - 0.7 * Math.pow(clamp((s - 0.72) / 0.28, 0, 1), 1.6);
      const yay = ((TAU / n) * ort(t) + (k ? 0 : (1.9 - TAU / n * 0.55) * yumusak((t - 0.5) / 0.32))) * uc;
      // Birinci dilimin dış kenarı önden, biraz soldan geçer
      const orta = -Math.PI / 2 - 0.5 + teta(t) - ((TAU / n) * ort(t) * 0.5) + (TAU * k) / n;
      const f = orta + (0.5 - u) * yay, r0 = yr * R(t) + (k ? 0.07 * W * clamp((s - 0.6) / 0.4, 0, 1) ** 2 : 0);
      const g = yarik(t, yr * R(t)) * (k ? Math.sqrt(uc) : 1); // uç sivri bitsin
      const r = Math.max(0.8, r0 - g * yumusak((u - 0.1) / 0.9) + 0.16 * g * (1 - yumusak(u / 0.35)));
      return [ex(t) + r * Math.cos(f), ey(t) + r * Math.sin(f)];
    }, (u, t, y) => A.t + 1.0 * (1 - yumusak(y / 5)) * yumusak(t * 12) * yumusak((hk - t) * 6)));
  }
  return { l, r0: yr * R(0) };
}

/** Sarmal: komşu şeritler ters yönde salınır; değdikleri yerde birleşir, arada mercek biçimli açıklık kalır */
function sarmal(S, A, H, W, n) {
  const yr = W / 2, R = PROFIL.sarmal, burgu = S.burgu / 100, adim = TAU / n;
  const dal = 2.3; // boy boyunca salınım
  const teta = (t) => (0.15 + 1.5 * burgu * Math.min(1, H / W / 1.6)) * t;
  const faz = (k) => (n % 2 ? (TAU * k * ((n - 1) / 2)) / n : Math.PI * k);
  const boylar = oturt([1, 0.92, 0.97, 0.9, 0.95], H);
  const l = [];
  for (let k = 0; k < n; k++) {
    const hk = boylar[k];
    l.push(yaprak(H, hk, (u, t) => {
      const s = t / hk, ac = yumusak((t - 0.12) / 0.14), sal = TAU * dal * t + faz(k) - 0.6;
      const uc = 1 - 0.97 * Math.pow(clamp((s - 0.74) / 0.26, 0, 1), 1.6);
      const gen = adim * (1.12 - 0.24 * ac) * uc, orta = -Math.PI / 2 + adim * k + teta(t) + ac * adim * 0.15 * Math.sin(sal);
      const v = 2 * u - 1, f = orta - (v / 2) * gen;
      // Şerit ortada kabarık, kenarları içeri kıvrık
      const r = yr * R(t) * (1 + 0.05 * ac * Math.cos(sal)) * (1 - 0.2 * ac * uc * Math.pow(Math.abs(v), 2.2));
      return [r * Math.cos(f), r * Math.sin(f)];
    }, (u, t, y, yol) => A.t + 0.8 * (1 - yumusak(Math.min(y, yol - y) / 4)) * yumusak(t * 12)));
  }
  return { l, r0: yr * R(0) };
}

/** Nervürlü damla: dış yüz nervürlü, iç yüz düz dönel */
function damla(S, A, H, W, n) {
  const R = PROFIL.damla, yr = W / 2, der = clamp(W * 0.062, 6.5, 9);
  const teta = (t) => (S.burgu / 100) * 2.1 * Math.pow(t, 0.9);
  const e = egri([[0, 0], [0.45, 0], [0.75, 0.012 * W], [1, 0.07 * W]]);
  const NV = Math.round(H / 1.9), M = n * 20;
  const ince = Math.max(0.9, A.t - 0.35);
  const dis = [], ic = [];
  const dalga = (f) => Math.pow(Math.max(0, Math.cos(n * f)), 1370 / (n * n));
  for (let i = 0; i <= NV; i++) {
    const t = i / NV, z = t * H, r = yr * R(t) - der * yumusak(t * 6) * yumusak((1 - t) * 5) * 0.55, cx = e(t);
    const d = der * yumusak((t - 0.02) * 7) * Math.min(1, r / (yr * 0.42));
    const eg = Math.hypot(1, (yr * (R(Math.min(1, t + 0.01)) - R(Math.max(0, t - 0.01)))) / (0.02 * H));
    const a = [], b = [];
    for (let j = 0; j < M; j++) {
      const f = (j / M) * TAU + teta(t);
      const q = Math.max(1.2, r + d * dalga(j / M * TAU));
      a.push([cx + q * Math.cos(f), q * Math.sin(f), z]);
      const iq = Math.max(0.05, r - ince * eg);
      b.push([cx + iq * Math.cos(f), iq * Math.sin(f), z]);
    }
    dis.push(a);
    ic.push(b);
  }
  // İç boşluk, duvar 0,9 mm'nin altına inmeden biter
  let son = NV;
  while (son > 2 && Math.hypot(ic[son][0][0] - e(son / NV), ic[son][0][1]) < 1.4) son--;
  return { dis, ic: ic.slice(0, son + 1), r0: yr * R(0), teta, e, dalga, H };
}

const KUR = { alev, damla, sarmal };

/**
 * Bütün lamba. S: { bicim, sira (0 az, 1 orta, 2 çok), burgu 0–100, boy, en }
 * Manifold'lar bir sonraki copSil()'e kadar geçerlidir.
 */
export function lambaKur(G, S, A) {
  copKur(G);
  const n = DILIM[S.bicim][S.sira], H = S.boy - KH, za = PLAKA_UST + DUY.agiz;
  let W = S.en, X, bosluk;
  for (let k = 0; k < 6; k++) {
    X = KUR[S.bicim](S, A, H, W, n);
    bosluk = Infinity;
    for (const l of X.l || [X]) for (const s of l.ic) for (const p of s) if (p[2] + KH > za - 4) bosluk = Math.min(bosluk, ampulUzak(p[0], p[1], p[2] + KH, za));
    if (bosluk >= A.ampulPay) break;
    W += 2.4 * (A.ampulPay - bosluk) + 0.4;
  }
  // --- gövde: dilimler + dipteki kilit bileziği
  const rb = X.r0, rc = rb - 3.2;
  let govde = null;
  if (X.l) {
    for (const l of X.l) { const m = levha(G, l.ic, l.dis); govde = govde ? govde.add(m) : m; }
  } else {
    const dolu = yigin(G, X.dis);
    const alt = X.ic[0].map((p) => [p[0], p[1], -1]);
    govde = dolu.subtract(yigin(G, [alt, ...X.ic]));
  }
  // Bilezik, yüzeyin içine doğru incelerek biter
  const ustB = HALKA + 9, dz = 1, br = [];
  const disR = (z) => {
    let m = Infinity;
    const h = (X.l || [X])[0].dis, i = Math.min(h.length - 1, Math.round((z / H) * (h.length - 1)));
    for (const l of X.l || [X]) for (const p of l.dis[Math.min(l.dis.length - 1, i)]) m = Math.min(m, Math.hypot(p[0], p[1]));
    return m;
  };
  for (let z = 0; z <= ustB; z += dz) br.push([Math.max(rc + 0.9, disR(z) - 0.7), z]);
  const son = br[br.length - 1];
  govde = govde.add(donel(G, [[rc, 0], ...br, [son[0] - 1.0, ustB], [rc, HALKA]], 160)).add(kilitDisi(G, rc, 0, 10));
  govde = enBuyuk(govde.trimByPlane([0, 0, 1], 0));

  // --- duy ayağı
  const ayak = duyAyagi(G, KH, PLAKA_UST);

  // --- kaide
  const g = (m, o = 1) => (m.volume() / 1000) * 1.24 * o;
  const mG = g(govde), mA = g(ayak);
  const p = (Rk) => [[mG, 0, 0, KH + H * 0.42], [mA, 0, 0, KH + 25], [0.00124 * 0.3 * Math.PI * Rk * Rk * KH, 0, 0, 7], [32, 0, 0, za + 36], [38, 0, 0, PLAKA_UST - 14]];
  let Rk = Math.max(rb + 9, 48);
  while (Rk < 100 && dengeHesap(p(Rk), Rk).aci < A.aci) Rk += 1;
  const denge = dengeHesap(p(Rk), Rk);
  let kaide = donel(G, [...kaideKenar(Rk, KH, 6), [0, KH]], 192);
  for (const h of [kilitErkek(G, A, rc, rc - 6.2, KH, 10), duyKilidi(G, A, KH)]) kaide = kaide.add(h.halka).subtract(h.oyuk).add(h.tumsek);
  kaide = kaide.subtract(G.M.cylinder(KH + 2, 8, 8, 48).translate([0, 0, -1])).subtract(kabloOluk(G, Rk));

  const montaj = { govde: govde.translate([0, 0, KH]), ayak, kaide };
  return {
    montaj, baski: { govde, ayak: ayak.translate([0, 0, -PLAKA_UST]).rotate([180, 0, 0]), kaide },
    // Işık az geçen yerler (nervür): 0–1, baskı çerçevesinde
    kalin: X.dalga ? (x, y, z) => { const t = clamp(z / H, 0, 1); return X.dalga(aciFarki(Math.atan2(y, x - X.e(t)) - X.teta(t))) * yumusak((t - 0.02) * 7); } : null,
    isikliZ: KH,
    olcu: { boy: S.boy, en: W, n, kaideR: Rk, kaideH: KH, rb, plakaUst: PLAKA_UST, ampulZ: za, ampulBosluk: bosluk, govdeBoy: H, genis: W > S.en + 0.5 },
    denge,
  };
}

/**
 * Filament (g) ve süre (sa); h: parça hacimleri, mm³. Katsayılar Anycubic Slicer
 * Next çıktısına oturtuldu (Kobra S1, 0,2 mm; 6 gövde, 4 kaide): sapma %3'ün altında.
 */
export function olcumHesap(h, o, S) {
  const g = (x) => x * 0.00124;
  const govde = g(h.govde) * { alev: 0.828, damla: 0.84, sarmal: 0.902 }[S.bicim];
  const ayak = g(h.ayak) * 0.753, kaide = 4.5 + g(h.kaide) * 0.2335;
  const saat = govde * (S.bicim === "damla" ? 0.0296 + 0.0011 * o.n : 0.0344) + 0.59 + 0.24 + g(h.kaide) * 0.00484;
  return { kutleG: govde + ayak + kaide, sureSaat: saat, govde, ayak, kaide };
}
