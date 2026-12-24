/* ==========================================================================
   MODÜLER KATLI SARKIT LAMBA — geometri

   Tek E27 duyun abajur bileziğine 1–3 abajur üst üste takılır. Her abajurun
   merkezinde aynı düz flanş halkası var; flanşlar dişe dizilir, alttaki
   bilezik hepsini duyun omzuna sıkıştırır.

   Birim mm, Z yukarı. İki çerçeve:
     baskı   : flanş tablada (z = 0), abajur kendi açılış yönünde yukarı
               büyür. Her yüzey en çok 45° sarkar (eğim sınırı), delikler
               de 45° kenarlı: destek yok.
     montaj  : orijin alt bileziğin ortası. Flanşlar z = 2,5'ten yukarı
               dizilir; aşağı açılan abajur baskı çerçevesinin aynası.

   Diş boyu: dış dişli E27 duylarda abajur dişi (yaklaşık Ø40, IEC 60238
   E27 abajur halkası) 15–20 mm boyunda; bilezik 5 mm. Üç flanş × 2 mm =
   6 mm + bilezik 5 mm + en az 2 diş (≈ 2 mm) kavrama = 13 mm: kısa dişli
   duyda da sığar. Flanş 2 mm'den kalın olursa üç katta kısa dişe sığmaz.

   Yerleşim kendiliğinden: aşağı açılan katlar alttaki flanşlarda (içteki
   en altta), yukarı açılanlar üsttekilerde (içteki en üstte). Dıştaki
   kat, içindekini her derinlikte en az "pay" kadar boşlukla sarar; aşağı
   açılan katlar ampulün (A60 LED, Ø60) çevresinde "ampulPay" kadar uzak
   durur. Gerekirse kat genişletilir; genişletme de eğim sınırına uyar.
   ========================================================================== */
export const DUY = {
  delikR: 20.25, // flanş deliği Ø40,5: E27 dış dişi ≈ Ø40
  flansR: 33, // flanşın düz kısmı Ø66: bilezik (Ø56) tam bassın
  halkaR: 28, // bilezik dış yarıçapı (Ø56)
  halkaIcR: 20.0,
  halkaH: 5,
  zHalkaUst: 2.5, // bilezik z ∈ [−2,5, 2,5]; flanşlar bunun üstünde
  agizZ: -10, // duyun ağzı
  disR: 19.8, // dişli gövde
  govdeR: 22, // duy gövdesi
  ampulZ: -62, // A60: küre merkezi ağızdan 52 mm aşağıda
  ampulR: 30,
  boyunR: 17,
};

/** Atölye ayarları (müşteriye kapalı) */
export const VARSAYILAN = { t: 1.2, F: 2.0, pay: 3, ampulPay: 15, egim: 0.97, rMin: 34.6, enCokDelik: 2600, kopru: 1.6, halka: 2.4, agiz: 3 };

export const BICIMLER = ["koni", "can", "kase", "tabak", "disk", "silindir"];
export const DESENLER = ["baklava", "damla", "yarik", "yok"];
export const SINIR = { D: [80, 210], H: [15, 200], p: [5, 14], s: [35, 70] };
export const DISK_H = [12, 34]; // disk: yalnız kıvrık kenar

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------------------------------------------------------------- PROFİL
/** Eğim sınırı: komşu iki nokta arasında |dr| ≤ k (yalnız büyüterek) */
function egimMax(r, k) {
  for (let i = r.length - 2; i >= 0; i--) r[i] = Math.max(r[i], r[i + 1] - k);
  for (let i = 1; i < r.length; i++) r[i] = Math.max(r[i], r[i - 1] - k);
}

/**
 * Katın istenen biçimi, baskı çerçevesinde: h = flanştan uzaklık (açılış
 * yönünde), r(h) duvarın orta çizgisi. Ağız çapı korunur; eğimi 45°'yi
 * aşan yer tablada düz halkaya döner (kâse tabanı, tabak göbeği).
 */
export function hedefProfil(kat, A) {
  const R = kat.D / 2, H = kat.bicim === "disk" ? clamp(kat.H, ...DISK_H) : kat.H;
  const n = Math.max(24, Math.ceil(H / 1.0));
  const dh = H / n;
  const rmin = A.rMin;
  let fn;
  switch (kat.bicim) {
    case "koni": { const a = Math.max(rmin, R * 0.24); fn = (s) => a + (R - a) * s; break; }
    case "can": { const a = Math.max(rmin, R * 0.42); fn = (s) => a + (R - a) * (0.55 * (1 - Math.pow(1 - s, 2.5)) + 0.45 * Math.pow(s, 5)); break; }
    case "kase": fn = (s) => rmin + (R - rmin) * Math.sqrt(Math.max(0, 1 - (1 - s) * (1 - s))); break;
    case "tabak": fn = (s) => Math.max(rmin, R - 0.8 * H * (1 - s)); break;
    case "disk": { const c = Math.min(8, H * 0.6); fn = (s) => Math.min(R, R - c + s * H * A.egim); break; }
    default: fn = () => R; // silindir / tüp
  }
  const h = new Float64Array(n + 1), r = new Float64Array(n + 1);
  for (let i = 0; i <= n; i++) { h[i] = i * dh; r[i] = fn(i / n); }
  const k = A.egim * dh;
  for (let i = n - 1; i >= 0; i--) r[i] = clamp(r[i], r[i + 1] - k, r[i + 1] + k);
  for (let i = 0; i <= n; i++) r[i] = Math.max(r[i], rmin);
  egimMax(r, k);
  return { h, r, dh, H, n };
}

/** Profilde h'deki yarıçap (doğrusal ara değer) */
export function profR(P, h) {
  const x = clamp(h / P.dh, 0, P.n);
  const i = Math.min(P.n - 1, Math.floor(x)), u = x - i;
  return P.r[i] * (1 - u) + P.r[i + 1] * u;
}

/**
 * Katları flanşlara dizer, iç içe geçmeyi ve ampul payını profillere
 * işler. Aynı yöne açılanlarda küçük çap içte, büyük çap dışta durur.
 */
export function yerlesimKur(katlar, A) {
  const dar = (a, b) => a.D - b.D || b.H - a.H;
  const asagi = katlar.filter((k) => k.yon !== "yukari").sort(dar);
  const yukari = katlar.filter((k) => k.yon === "yukari").sort(dar);
  const sira = [...asagi, ...yukari.slice().reverse()]; // alttan üste flanş
  sira.forEach((k, f) => {
    k.flans = f;
    k.zAlt = DUY.zHalkaUst + f * A.F;
    k.zUst = k.zAlt + A.F;
    k.isaret = k.yon === "yukari" ? 1 : -1;
    k.zTaban = k.isaret < 0 ? k.zUst : k.zAlt; // baskıda tablaya gelen yüz
  });
  const c = A.t * 1.42 + A.pay;
  const rho = DUY.ampulR + A.ampulPay + A.t * 0.71;
  for (const k of sira) {
    k.hedef = hedefProfil(k, A);
    k.prof = { ...k.hedef, r: k.hedef.r.slice(), h: k.hedef.h };
  }
  for (const grup of [asagi, yukari]) {
    grup.forEach((k, j) => {
      const P = k.prof;
      for (let i = 0; i <= P.n; i++) {
        const z = k.zTaban + k.isaret * P.h[i];
        let e = 0;
        for (let q = 0; q < j; q++) {
          const ic = grup[q];
          const hi = (z - ic.zTaban) * ic.isaret;
          if (hi < -1e-9 || hi > ic.prof.H + A.t) continue;
          e = Math.max(e, profR(ic.prof, Math.min(hi, ic.prof.H)) + c);
        }
        if (k.isaret < 0) {
          const dz = z - DUY.ampulZ;
          if (Math.abs(dz) < rho) e = Math.max(e, Math.sqrt(rho * rho - dz * dz));
        }
        if (e > P.r[i]) P.r[i] = e;
      }
      egimMax(P.r, A.egim * P.dh);
      let fark = 0;
      for (let i = 0; i <= P.n; i++) fark = Math.max(fark, P.r[i] - k.hedef.r[i]);
      k.genisleme = fark;
    });
  }
  const ustZ = DUY.zHalkaUst + sira.length * A.F;
  return { sira, ustZ, asagi, yukari, c, rho };
}

// ---------------------------------------------------------------- KESİT
/**
 * Duvarın orta çizgisi, flanş deliğinden ağza. Her istasyonda iki yüzün
 * noktası: B (tablaya / dışa bakan) ve T (iç yüz). Flanş T yüzünde kalın,
 * dışına doğru et kalınlığına iner. v: açı koruyan boy (∫ ds / r); delikler
 * (φ, v) düzleminde eşit adımla dizilir, yüzeyde yarıçapla orantılı büyür
 * ve açıları (45°) bozulmaz.
 */
function kesitKur(k, A) {
  const P = k.prof, w = A.t / 2;
  const orta = [];
  const rb = profR(P, w); // duvar orta çizgisi köşede h = w: eğim köşede de korunur
  const f0 = DUY.flansR + 0.8;
  for (let r = f0; r < rb - 0.3; r += 1.5) orta.push([r, w]);
  const kose0 = orta.length;
  orta.push([Math.max(rb, f0 + 0.2), w]);
  for (let i = 1; i <= P.n; i++) if (P.h[i] > w + 0.05) orta.push([Math.max(P.r[i], f0 + 0.2), P.h[i]]);
  const n = orta.length;
  const nor = [];
  for (let i = 0; i < n - 1; i++) {
    const dr = orta[i + 1][0] - orta[i][0], dh = orta[i + 1][1] - orta[i][1], L = Math.hypot(dr, dh);
    nor.push([dh / L, -dr / L]);
  }
  const ist = []; // { s, v, r, B, T, n, kose }
  let s = 0, v = 0;
  for (let i = 0; i < n; i++) {
    const a = nor[Math.max(0, i - 1)], b = nor[Math.min(n - 2, i)];
    let mx = a[0] + b[0], my = a[1] + b[1];
    const L = Math.hypot(mx, my);
    mx /= L; my /= L;
    const uz = w / Math.max(0.5, mx * a[0] + my * a[1]);
    if (i > 0) {
      const ds = Math.hypot(orta[i][0] - orta[i - 1][0], orta[i][1] - orta[i - 1][1]);
      s += ds;
      v += ds / ((orta[i][0] + orta[i - 1][0]) / 2);
    }
    ist.push({
      s, v, r: orta[i][0], n: [mx, my],
      B: [orta[i][0] + mx * uz, orta[i][1] + my * uz], T: [orta[i][0] - mx * uz, orta[i][1] - my * uz],
      kose: i > 0 && i < n - 1 && a[0] * b[0] + a[1] * b[1] < 0.94,
    });
  }
  if (kose0 > 0 && kose0 < n - 1 && !ist[kose0].kose && nor[kose0 - 1] && nor[kose0][0] > 0.3) ist[kose0].kose = true;
  return ist;
}

const ara = (a, b, u) => a + (b - a) * u;
/** İstasyonlar arasında: alan "s" ya da "v" değerine göre nokta */
function istasyonda(ist, alan, x) {
  let a = 0, b = ist.length - 1;
  while (b - a > 1) { const o = (a + b) >> 1; if (ist[o][alan] <= x) a = o; else b = o; }
  const p = ist[a], q = ist[b];
  const u = clamp((x - p[alan]) / Math.max(1e-12, q[alan] - p[alan]), 0, 1);
  const n = [ara(p.n[0], q.n[0], u), ara(p.n[1], q.n[1], u)], L = Math.hypot(n[0], n[1]) || 1;
  return {
    s: ara(p.s, q.s, u), v: ara(p.v, q.v, u), r: ara(p.r, q.r, u), n: [n[0] / L, n[1] / L],
    B: [ara(p.B[0], q.B[0], u), ara(p.B[1], q.B[1], u)], T: [ara(p.T[0], q.T[0], u), ara(p.T[1], q.T[1], u)],
  };
}

// ---------------------------------------------------------------- DELİKLER
/** Delik çokgeni (u yatay, v duvar boyunca), saat yönünün tersine; kenarlar ≥ 45° */
function delikSekli(desen, a, L, K = 2) {
  if (desen === "baklava") return { pts: [[a, 0], [0, 1.15 * a], [-a, 0], [0, -1.15 * a]], ust: 1.15 * a, alt: 1.15 * a };
  if (desen === "damla") {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = ((135 + (i * 270) / 8) * Math.PI) / 180;
      pts.push([a * Math.cos(t), a * Math.sin(t)]);
    }
    pts.push([0, a * Math.SQRT2]);
    return { pts, ust: a * Math.SQRT2, alt: a };
  }
  // Yarık: yan kenarlar K parçaya bölünür, duvarın eğrisini izlesin
  const yan = Array.from({ length: K + 1 }, (_, i) => -L + (2 * L * i) / K);
  return { pts: [...yan.map((y) => [a, y]), [0, L + a], ...yan.slice().reverse().map((y) => [-a, y]), [0, -L - a]], ust: L + a, alt: L + a, yan };
}

/**
 * Desen, bir yatay adıma (Δ) göre: s delik oranı, m en az köprü / Δ.
 * h1: hücrenin delik ekseninde yarı boyu, h2: komşu eksende. Köprü
 * incelirse oran küçülür.
 */
function desenBirim(desen, s, m) {
  if (desen === "yarik") {
    // Adım yarığın kendisinde dar: yatay köprü = Δ − 2a
    const a = Math.min(s * 0.42, (1 - m) / 2);
    const g = Math.max(0.5 * m, 0.2);
    return a > 0.08 ? { a, L: 0.9, h1: 0.9 + a + g, h2: 0.9 + a + g, uzar: true } : null;
  }
  for (let q = s; q > 0.24; q -= 0.02) {
    const a = q / 2, pv = desen === "baklava" ? 0.6 : 0.88;
    const sk = delikSekli(desen, a);
    let en = 1 - 2 * a; // aynı satırda
    // komşu satırdaki deliğe en yakın uzaklık (köşe–kenar, iki yönde)
    for (const kom of [[0.5, pv], [-0.5, pv]]) {
      const Q = sk.pts.map(([x, y]) => [x + kom[0], y + kom[1]]);
      en = Math.min(en, cokgenUzak(sk.pts, Q));
    }
    if (en < m) continue;
    const hucre = desen === "baklava" ? 0.08 : 0.14;
    const h1 = clamp(Math.max(sk.ust, sk.alt) + hucre * 0.5 + 0.02, pv / 2, pv - 0.02);
    return { a, L: 0, h1, h2: pv - h1, uzar: false };
  }
  return null;
}
function cokgenUzak(P, Q) {
  const nk = (p, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy), 0, 1);
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  };
  let en = Infinity;
  for (const [X, Y] of [[P, Q], [Q, P]]) for (const p of X) for (let i = 0; i < Y.length; i++) en = Math.min(en, nk(p, Y[i], Y[(i + 1) % Y.length]));
  return en;
}

/**
 * Delikli bölgeler: köşeler arası her parça, yarıçapı çok büyüyorsa birden
 * çok kuşağa bölünür (delik adımı p civarında kalsın); aralarda dolu halka.
 */
function kusaklar(k, A, ist) {
  if (k.desen === "yok") return [];
  let p = clamp(k.p, SINIR.p[0], SINIR.p[1]);
  const oran = clamp(k.s, SINIR.s[0], SINIR.s[1]) / 100;
  if (k.desen === "yarik") p *= 0.75;
  const kos = [0, ...ist.map((x, i) => (x.kose ? i : -1)).filter((i) => i > 0), ist.length - 1];
  const kur = (p) => {
    const l = [];
    let adet = 0;
    for (let q = 0; q < kos.length - 1; q++) {
      const A0 = ist[kos[q]], B0 = ist[kos[q + 1]];
      const s0 = A0.s + (q === 0 ? 2.2 : A.halka), s1 = B0.s - (q === kos.length - 2 ? A.agiz : A.halka);
      if (s1 - s0 < 5) continue;
      const pa = istasyonda(ist, "s", s0), pb = istasyonda(ist, "s", s1);
      const R = Math.max(pb.r / pa.r, pa.r / pb.r);
      const kac = Math.max(1, Math.ceil(Math.log2(R) / 1.12));
      const dv = (pb.v - pa.v) / kac;
      for (let z = 0; z < kac; z++) {
        const v0 = pa.v + dv * z, v1 = v0 + dv;
        const a = istasyonda(ist, "v", v0), b = istasyonda(ist, "v", v1);
        const hs = z < kac - 1 ? A.halka / b.r : 0;
        const V = v1 - hs - v0;
        const rg = Math.sqrt(a.r * b.r);
        const N = Math.max(8, Math.round((2 * Math.PI * rg) / p));
        const D = (2 * Math.PI) / N;
        const kopru = A.kopru / (Math.min(a.r, b.r) * D);
        const B = desenBirim(k.desen, oran, kopru);
        if (!B) continue;
        const satir = B.h1 + B.h2;
        const pay = 0.06;
        let m = Math.floor((V / D - 2 * pay - 2 * B.h1) / satir) + 1;
        let L = B.L, h1 = B.h1, h2 = B.h2, f = 1;
        if (B.uzar) {
          m = Math.max(1, Math.round((V / D - 2 * pay) / satir));
          const h = (V / D - 2 * pay) / (2 * m);
          L += h - h1;
          if (L < 0.12) continue;
          h1 = h2 = h;
        } else {
          if (m < 1) continue;
          f = Math.min(1.22, (V / D - 2 * pay) / ((m - 1) * satir + 2 * h1));
          h1 *= f; h2 *= f;
        }
        const boy = ((m - 1) * (h1 + h2) + 2 * h1) * D;
        const ilk = v0 + (V - boy) / 2 + h1 * D;
        const sk = delikSekli(k.desen, B.a, L, Math.max(2, Math.ceil((2 * L * D * Math.max(a.r, b.r)) / 5)));
        l.push({ v0, v1: v1 - hs, N, D, m, h1: h1 * D, h2: h2 * D, ilk, pts: sk.pts.map(([x, y]) => [x * D, y * f * D]), yan: (sk.yan || []).map((y) => y * D) });
        adet += N * m;
      }
    }
    return { l, adet };
  };
  let S = kur(p);
  for (let i = 0; i < 4 && S.adet > A.enCokDelik; i++) { p *= Math.sqrt(S.adet / A.enCokDelik) * 1.03; S = kur(p); }
  return S.l;
}

// ---------------------------------------------------------------- AĞ
/**
 * Katın kapalı ağı, baskı çerçevesinde (flanş tablada). Yüzey (φ, v)
 * düzleminde üçgenlenir; her üçgen iki yüze taşınır, delik kenarları ve
 * iki uç kapatılır. CSG yok: milisaniyelerde kurulur, kapalılığı
 * kurgudan gelir (ortak noktalar aynı sayıdan).
 * @returns {{ pos: Float32Array, nor: Float32Array, delik, rMax, hMax, hacim, alan }}
 */
export function katAgi(k, A) {
  const ist = kesitKur(k, A);
  const kus = kusaklar(k, A, ist);
  const pos = [], nor = [];
  const TAU = Math.PI * 2;
  let rMax = 0, hMax = 0;
  const nk = (phi, K) => {
    const c = Math.cos(phi), s = Math.sin(phi);
    if (K.B[0] > rMax) rMax = K.B[0];
    if (K.B[1] > hMax) hMax = K.B[1];
    if (K.T[1] > hMax) hMax = K.T[1];
    return {
      phi, B: [K.B[0] * c, K.B[0] * s, K.B[1]], T: [K.T[0] * c, K.T[0] * s, K.T[1]],
      nB: K.nB ? [K.nB[0] * c, K.nB[0] * s, K.nB[1]] : [K.n[0] * c, K.n[0] * s, K.n[1]],
      nT: K.nT ? [K.nT[0] * c, K.nT[0] * s, K.nT[1]] : [-K.n[0] * c, -K.n[0] * s, -K.n[1]],
    };
  };
  const yaz = (a, b, c, na, nb, nc) => { pos.push(...a, ...b, ...c); nor.push(...na, ...nb, ...nc); };
  const tri = (a, b, c) => { yaz(a.B, b.B, c.B, a.nB, b.nB, c.nB); yaz(a.T, c.T, b.T, a.nT, c.nT, b.nT); };
  const yan = (a, b) => { // B a→b, dışarısı sağda
    const u = [b.B[0] - a.B[0], b.B[1] - a.B[1], b.B[2] - a.B[2]], w = [a.T[0] - a.B[0], a.T[1] - a.B[1], a.T[2] - a.B[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const L = Math.hypot(...n) || 1;
    n[0] /= L; n[1] /= L; n[2] /= L;
    yaz(a.B, b.B, b.T, n, n, n);
    yaz(a.B, b.T, a.T, n, n, n);
  };
  const halka = (K, n) => Array.from({ length: n }, (_, j) => nk((j / n) * TAU, K));
  const serit = (A0, B0) => { // eşit açılı iki halka, nokta sayısı ayrı olabilir
    const na = A0.length, nb = B0.length;
    let i = 0, j = 0;
    while (i < na || j < nb) {
      const a = A0[i % na], b = B0[j % nb];
      if (j >= nb || (i < na && (i + 1) / na <= (j + 1) / nb)) { tri(a, A0[(i + 1) % na], b); i++; }
      else { tri(a, B0[(j + 1) % nb], b); j++; }
    }
  };
  const V = (v) => istasyonda(ist, "v", v);
  const dolu = 96;

  // Flanş: delikten dış kenara kalın, sonra et kalınlığına iner
  const duz = { nB: [0, -1], nT: [0, 1] };
  let son = halka({ B: [DUY.delikR, 0], T: [DUY.delikR, A.F], ...duz }, dolu);
  for (let j = 0; j < dolu; j++) yan(son[(j + 1) % dolu], son[j]);
  let yeni = halka({ B: [DUY.flansR, 0], T: [DUY.flansR, A.F], ...duz }, dolu);
  serit(son, yeni);
  son = halka({ ...ist[0], n: ist[0].n }, dolu);
  serit(yeni, son);
  let vSon = 0, delik = 0;

  /** vSon'dan v'ye dolu yüzey: ara istasyonlar, son halka n noktalı */
  const doldur = (v, n) => {
    const aralar = [];
    let o = vSon;
    const vN = ist[ist.length - 1].v;
    let oncekiN = null;
    for (const x of ist) {
      if (x.v <= vSon + 1e-9) { oncekiN = x.n; continue; }
      if (x.v >= v - 1e-9) break;
      const yol = (x.v - o) * x.r;
      const don = oncekiN ? 1 - (x.n[0] * oncekiN[0] + x.n[1] * oncekiN[1]) : 0;
      if (x.kose || yol > 9 || (yol > 1.2 && don > 0.0006)) { aralar.push(x); o = x.v; oncekiN = x.n; }
    }
    for (const x of aralar) {
      const h = halka(x, Math.max(son.length > n ? n : son.length, 96));
      serit(son, h);
      son = h;
    }
    const h = halka(v >= vN - 1e-9 ? ist[ist.length - 1] : V(v), n);
    serit(son, h);
    son = h;
    vSon = v;
  };

  for (const z of kus) {
    const n2 = z.N * 2, yari = z.D / 2;
    doldur(z.v0, n2);
    // Zincirler: satır j'nin altı (j = 0) … son satırın üstü (j = m)
    const eks = (q, j) => (q + j) % 2 === 0; // q, j. satırda delik ekseni mi
    const zincir = [];
    for (let j = 0; j <= z.m; j++) {
      const vj = z.ilk + j * (z.h1 + z.h2);
      const ek = V(vj - z.h1), ko = V(vj - z.h2);
      zincir.push(Array.from({ length: n2 }, (_, q) => {
        if (j < z.m) return nk(q * yari, eks(q, j) ? ek : ko);
        const vu = z.ilk + (z.m - 1) * (z.h1 + z.h2);
        return nk(q * yari, V(vu + (eks(q, z.m - 1) ? z.h1 : z.h2)));
      }));
    }
    serit(son, zincir[0]);
    for (let j = 0; j < z.m; j++) {
      const vj = z.ilk + j * (z.h1 + z.h2);
      const KN = z.pts.map(([, y]) => V(vj + y));
      const nn = z.pts.length;
      // Hücre halkası, delik merkezine göre yerel (u, v)
      const yerel = [[-yari, -z.h2], [0, -z.h1], [yari, -z.h2], ...z.yan.map((y) => [yari, y]), [yari, z.h2], [0, z.h1], [-yari, z.h2], ...z.yan.map((y) => [-yari, -y])];
      const no = yerel.length, YN = z.yan.map((y) => V(vj + y));
      const aci = (p) => { let t = Math.atan2(p[1], p[0]); if (t < 0) t += TAU; return t; };
      const Oa = yerel.map(aci), Ia = z.pts.map(aci);
      const oSira = yerel.map((_, i) => i).sort((x, y) => Oa[x] - Oa[y]);
      const iSira = z.pts.map((_, i) => i).sort((x, y) => Ia[x] - Ia[y]);
      for (let c = 0; c < z.N; c++) {
        const q = c * 2 + (j % 2);
        const phi = q * yari;
        const Al = zincir[j], Us = zincir[j + 1];
        const O = [Al[(q - 1 + n2) % n2], Al[q % n2], Al[(q + 1) % n2], ...YN.map((K) => nk(((q + 1) % n2) * yari, K)),
          Us[(q + 1) % n2], Us[q % n2], Us[(q - 1 + n2) % n2], ...YN.slice().reverse().map((K) => nk(((q - 1 + n2) % n2) * yari, K))];
        const I = z.pts.map(([x], i) => nk(phi + x, KN[i]));
        let a = 0, b = 0;
        while (a < no || b < nn) {
          const o0 = O[oSira[a % no]], i0 = I[iSira[b % nn]];
          const o1 = a + 1 < no ? Oa[oSira[a + 1]] : Oa[oSira[0]] + TAU, i1 = b + 1 < nn ? Ia[iSira[b + 1]] : Ia[iSira[0]] + TAU;
          if (b >= nn || (a < no && o1 <= i1)) { tri(o0, O[oSira[(a + 1) % no]], i0); a++; }
          else { tri(o0, I[iSira[(b + 1) % nn]], i0); b++; }
        }
        for (let i = 0; i < nn; i++) yan(I[i], I[(i + 1) % nn]);
      }
      delik += z.N;
    }
    const cizgi = halka(V(z.v1), n2);
    serit(zincir[z.m], cizgi);
    son = cizgi;
    vSon = z.v1;
  }
  doldur(ist[ist.length - 1].v, Math.max(son.length, dolu));
  for (let j = 0; j < son.length; j++) yan(son[j], son[(j + 1) % son.length]);

  let hacim = 0, alan = 0;
  for (let i = 0; i < pos.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = pos.slice(i, i + 9);
    hacim += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
    alan += Math.hypot((by - ay) * (cz - az) - (bz - az) * (cy - ay), (bz - az) * (cx - ax) - (bx - ax) * (cz - az), (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / 2;
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), delik, kusak: kus.length, rMax, hMax, hacim, alan };
}

/** Baskı çerçevesinden montaj çerçevesine; aşağı açılan kat aynalanır (kat eksen simetrik) */
export function montajAgi(ag, k) {
  const pos = new Float32Array(ag.pos.length), nor = new Float32Array(ag.nor.length);
  const asagi = k.isaret < 0;
  for (let i = 0; i < ag.pos.length; i += 3) {
    // Aşağı açılan kat X ekseni çevresinde 180° döner: basılan parça aynen budur
    pos[i] = ag.pos[i]; pos[i + 1] = asagi ? -ag.pos[i + 1] : ag.pos[i + 1]; pos[i + 2] = k.zTaban + k.isaret * ag.pos[i + 2];
    nor[i] = ag.nor[i]; nor[i + 1] = asagi ? -ag.nor[i + 1] : ag.nor[i + 1]; nor[i + 2] = k.isaret * ag.nor[i + 2];
  }
  return { pos, nor };
}

/** E27 duyun ve bileziğinin kapalı dönel kesitleri (r, z), montaj çerçevesi. Basılmaz. */
export function duyProfil(ustZ) {
  const h = DUY.halkaH / 2, u = ustZ;
  return {
    kabloZ: u + 50,
    bilezik: [[DUY.disR + 0.1, -h], [DUY.halkaR - 0.8, -h], [DUY.halkaR, -h + 0.8], [DUY.halkaR, h - 0.8], [DUY.halkaR - 0.8, h], [DUY.disR + 0.1, h]],
    govde: [[15, DUY.agizZ], [DUY.disR, DUY.agizZ], [DUY.disR, u], [25.2, u], [26, u + 0.8], [26, u + 3.2], [25.2, u + 4], [DUY.govdeR, u + 4], [DUY.govdeR, u + 34],
      [20.5, u + 40], [15, u + 45], [7, u + 48], [6, u + 52], [0, u + 52], [0, u + 20], [15, u + 20]],
  };
}
