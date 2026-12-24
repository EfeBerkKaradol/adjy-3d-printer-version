/* ==========================================================================
   DESENLİ SARKIT ABAJUR — geometri (saf hesap, three'siz)

   Tek parça abajur; E27 duyun abajur dişine alttan geçer, duyun kendi
   bileziği sıkar (ölçüler moduler-sarkit-lamba ile aynı).

   Baskı duruşu: yaka tablada (h = 0), ağız yukarıda. Gövde yukarı doğru
   dışa açılır; dışa açılma her sütunda 45°'yi (egim) geçmez, bu yüzden
   destek yok. Asılı duruş bunun baş aşağısı.

   Dolu desenler: her φ sütunu için kapalı bir yol (yaka altı → dış yüz →
   ağız → iç yüz → yaka üstü → delik). Yol sayısı bütün sütunlarda aynı
   olduğu için ağ kurgudan kapalıdır, CSG gerekmez.
   Kafes: eşkenar dörtgen pencereler; komşu hücreler aynı köşegen
   noktalarını paylaşır, pencere kenarları kapatılır.

   Birim mm, Z yukarı.
   ========================================================================== */
export const DUY = {
  delikR: 20.25, // Ø40,5: E27 dış dişi ≈ Ø40
  flansR: 31, // bileziğin (Ø56) tam bastığı düz halka
  halkaR: 28, halkaIcR: 20, halkaH: 5,
  zHalkaUst: 2.5, // bilezik z ∈ [−2,5, 2,5]; yaka bunun üstünde
  agizZ: -10, disR: 19.8, govdeR: 22,
  ampulZ: -62, ampulR: 30, // A60 LED
};
export const VARSAYILAN = { t: 1.4, F: 2.4, egim: 1.0, ampulPay: 15, rMin: 34 };
export const SINIR = { D: [160, 236], H: [120, 235], S: [0, 100], K: [0, 100], B: [-90, 90] };
export const FORMLAR = ["koni", "kubbe", "can", "fener"];
export const DESENLER = ["elmas", "teras", "burgu", "lamel", "sevron", "yelpaze", "orgu", "pul"];

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, u) => a + (b - a) * u;
const yum = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const kes = (x) => x - Math.floor(x);
const ucgenDalga = (x) => 1 - Math.abs(2 * kes(x) - 1); // 0…1…0

/** Sıklık (0–100) → tekrar sayısı */
export function tekrar(P) {
  const [a, b, adim] = { elmas: [14, 34, 2], teras: [5, 14, 1], burgu: [6, 18, 1], lamel: [18, 44, 2], sevron: [8, 22, 1], yelpaze: [6, 18, 1], orgu: [16, 44, 2], pul: [10, 28, 1] }[P.desen];
  return Math.round(lerp(a, b, P.S / 100) / adim) * adim;
}

/** Desensiz gövde yarıçapı (dış yüz), h = yakadan uzaklık */
function formKur(P, A) {
  const R = P.D / 2, a = A.rMin + 2.5;
  const f = {
    koni: (s) => a + (R - a) * Math.pow(s, 0.92),
    kubbe: (s) => a + (R - a) * Math.pow(Math.sin((s * Math.PI) / 2), 0.86),
    can: (s) => a + (R - a) * (0.62 * (1 - Math.pow(1 - s, 2.4)) + 0.38 * Math.pow(s, 4)),
    fener: (s) => a + (R - a) * Math.pow(Math.sin(Math.min(1, s / 0.68) * (Math.PI / 2)), 0.9) * (s > 0.68 ? 1 - 0.24 * yum((s - 0.68) / 0.32) : 1),
  }[P.form];
  const rho = DUY.ampulR + A.ampulPay, hAmpul = DUY.zHalkaUst + A.F - DUY.ampulZ;
  return (h) => {
    const s = clamp(h / P.H, 0, 1), dz = h - hAmpul;
    const pay = Math.abs(dz) < rho ? Math.sqrt(rho * rho - dz * dz) + A.t * 2 : 0;
    return Math.max(f(s), pay);
  };
}

/**
 * Desenin dış yüze eklediği yükseklik. ic: iç yüz deseni izler mi
 * (izlemezse kalınlık değişir ve desen ışıkta gölge olarak belirir).
 * boy: ağız kenarının φ'ye göre kısalması (yelpaze eteği).
 */
function desenKur(P, taban) {
  const N = tekrar(P), k = P.K / 100, H = P.H;
  const burgu = (P.B * Math.PI) / 180;
  const don = (f, h) => f + burgu * (h / H);
  const basla = (h) => yum((h - 5) / 22);
  switch (P.desen) {
    case "teras": {
      const p = H / N;
      return {
        N, ic: true,
        r: (f, h) => {
          const x = clamp(h / p, 0, N), kat = Math.min(N - 1, Math.floor(x)), u = x - kat;
          const a = taban(kat * p), b = taban((kat + 1) * p);
          const dalga = 1 + 0.035 * k * Math.cos(6 * don(f, h));
          return (lerp(a, b, yum(u / 0.55)) + (0.5 + 4.2 * k) * Math.pow(Math.sin(Math.PI * clamp(u, 0, 1)), 0.7) * basla(h)) * (Math.abs(P.B) > 1 ? dalga : 1);
        },
      };
    }
    case "burgu": {
      const g = 0.35 + 0.65 * k;
      return {
        N, ic: true, keskin: true,
        r: (f, h) => {
          const w = TAU / N, a = (kes(don(f, h) / w) - 0.5) * w;
          const cok = Math.cos(w / 2) / Math.cos(a); // çokgen kenarı
          return taban(h) * lerp(1, cok * (1 + 0.012 * g), yum(h / 26) * Math.min(1.6, g * (N > 11 ? 1.6 : 1.1)));
        },
      };
    }
    case "lamel": {
      const d = 6 + 10 * k;
      return {
        N, ic: false, lamel: true,
        r: (f, h) => {
          const x = kes((don(f, h) * N) / TAU) - 0.5; // −0,5 … 0,5
          const kal = clamp((1.1 * N) / (TAU * taban(h)), 0.02, 0.32); // lamel yarı kalınlığı (açı oranı)
          const ince = 1 - yum((Math.abs(x) - kal) / 0.05);
          return taban(h) - d * 0.55 * yum(h / 60) + d * ince * yum((h - 6) / 40);
        },
        icR: (h) => taban(h) - d * 0.55 * yum(h / 60),
      };
    }
    case "sevron": {
      const p = H / (N * 0.8), M = Math.max(6, Math.round(N * 0.75));
      return {
        N: M, ic: false,
        r: (f, h) => {
          const y = h / p + 1.15 * ucgenDalga((don(f, h) * M) / TAU);
          return taban(h) + (0.8 + 2.6 * k) * yum(1.6 * ucgenDalga(y) - 0.3) * basla(h);
        },
        icR: (h) => taban(h),
      };
    }
    case "yelpaze": {
      const d = 0.06 + 0.12 * k;
      return {
        N, ic: true, pile: true,
        r: (f, h) => {
          const x = (don(f, h) * N) / TAU, u = Math.abs(Math.sin(Math.PI * x)), g = yum(h / 70);
          const plise = Math.cos(TAU * x * 7) * (0.5 + 1.0 * k) * g;
          return taban(h) * (1 + d * (Math.pow(u, 0.62) - 0.72) * g) + plise;
        },
        boy: (f) => (7 + 16 * k) * (1 - Math.pow(Math.abs(Math.sin((Math.PI * (don(f, H) * N)) / TAU)), 0.75)),
      };
    }
    case "orgu": {
      const p = clamp(H / Math.round(N * 0.42), 9, 24);
      return {
        N, ic: true,
        r: (f, h) => {
          const x = h / p, sira = Math.floor(x), u = x - sira;
          const ust = 0.5 + 0.5 * Math.cos((don(f, h) * N) / 2 + Math.PI * sira);
          return taban(h) + (1.6 + 4.2 * k) * Math.pow(Math.sin(Math.PI * u), 0.8) * yum(ust * 1.25 - 0.1) * basla(h);
        },
      };
    }
    case "pul": {
      // Karo sırası logaritmik: pul boyu yarıçapla büyür, oranı bozulmaz
      const s0 = 0, n = 64, V = [0];
      for (let i = 1; i <= n; i++) V.push(V[i - 1] + (H / n) / taban(((i - 0.5) * H) / n));
      const v = (h) => { const x = clamp((h / H) * n, s0, n - 1e-6), i = Math.floor(x); return lerp(V[i], V[i + 1], x - i); };
      const w = TAU / N, satir = w * 0.62, kab = 1.2 + 3 * k;
      return {
        N: N * 2, ic: false,
        r: (f, h) => {
          const a = don(f, h), y = v(h) / satir;
          let e = 0;
          for (let j = Math.floor(y) - 2; j <= Math.floor(y) + 1; j++) {
            const x = (kes(a / w + (j % 2 ? 0.5 : 0)) - 0.5) * 2; // −1 … 1
            const uc = j + 2.0 * Math.sqrt(Math.max(0, 1 - x * x * 0.98)); // pulun ucu (aşağı bakar)
            if (y >= j) e = Math.max(e, (0.25 + (0.75 * Math.min(y - j, uc - j)) / 2.0) * (1 - yum((y - uc) / 0.2 + 0.5)));
          }
          return taban(h) + kab * e * basla(h);
        },
        icR: (h) => taban(h) + kab * 0.24 * basla(h),
      };
    }
    default:
      return { N, ic: true, r: (f, h) => taban(h) };
  }
}

/** Ağ yazıcı: üçgen çorbası + köşe başına kalınlık; komşu yüzlerle normal yumuşatma sonradan */
function yazici() {
  const pos = [], kal = [];
  return {
    pos, kal,
    tri(a, b, c) { pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); kal.push(a[3] || 9, b[3] || 9, c[3] || 9); },
  };
}

/** Izgara sütunlarında eğim sınırı: dışa açılma ≤ k; içe dönüş (iç yüz izliyorsa) ≤ k */
function egimSinirla(r, n, k, ice) {
  for (let i = 1; i <= n; i++) {
    if (r[i] > r[i - 1] + k) r[i] = r[i - 1] + k;
    if (ice && r[i] < r[i - 1] - k) r[i] = r[i - 1] - k;
  }
}

/**
 * Abajurun kapalı ağı, baskı duruşunda.
 * @param P { form, desen, D, H, S, K, B }  @param A atölye ayarları
 * @param kalite "ekran" | "uretim"
 * @returns { pos, nor, kal, ucgen, hacim, alan, rMax, hMax, egimEnCok }
 */
export function abajurAgi(P, A, kalite = "ekran") {
  const W = P.desen === "elmas" ? kafes(P, A, kalite) : dolu(P, A, kalite);
  return bitir(W);
}

/** En dış nokta tam D/2'ye gelsin: desen payı gövdeden düşülür */
function olcekli(P, A) {
  let pay = 0, B, D;
  for (let i = 0; i < 4; i++) {
    B = formKur({ ...P, D: P.D - 2 * pay }, A);
    D = desenKur(P, B);
    let e = 0;
    for (let j = 0; j <= 40; j++) for (let q = 0; q < 24; q++) e = Math.max(e, D.r((q / 24 / D.N) * TAU, (j / 40) * P.H));
    if (Math.abs(e - P.D / 2) < 0.15) break;
    pay += e - P.D / 2;
  }
  return { B, D };
}

function dolu(P, A, kalite) {
  const { B, D } = olcekli(P, A);
  const ince = kalite === "uretim";
  const bol = Math.max(D.pile ? 42 : 6, Math.round((ince ? 760 : 380) / D.N)); // pile: 7 kıvrıma en az altışar nokta
  const cok = D.lamel ? Math.max(bol, 14) : bol;
  // Lamel: örnekler lamel kenarına sıklaşır; ötekilerde eşit
  const M = D.N * cok;
  const acilar = new Float64Array(M);
  for (let j = 0; j < M; j++) {
    let u = (j % cok) / cok;
    if (D.lamel) { const x = u * 2 - 1; u = 0.5 + 0.5 * Math.sign(x) * Math.pow(Math.abs(x), 1.9); }
    acilar[j] = ((Math.floor(j / cok) + u) / D.N) * TAU;
  }
  const n = Math.round(P.H / (ince ? 1.1 : D.pile ? 2.6 : 2.0));
  const F = A.F;
  const hAra = P.H / n;
  // Dış yüz
  const dis = [], boylar = new Float64Array(M);
  for (let j = 0; j < M; j++) {
    const f = acilar[j], hj = P.H - (D.boy ? D.boy(f) : 0);
    boylar[j] = hj;
    const r = new Float64Array(n + 1);
    for (let i = 0; i <= n; i++) r[i] = Math.max(D.r(f, (i * hj) / n), A.rMin);
    r[0] = Math.max(A.rMin, Math.min(r[0], B(0) + 1));
    egimSinirla(r, n, (A.egim * hj) / n, D.ic);
    dis.push(r);
  }
  // İç yüz: deseni izleyen gövdede yüzey dikine et kalınlığı, ötekinde düz gövde
  const ic = [];
  const icDuz = D.icR ? Array.from({ length: n + 1 }, (_, i) => D.icR(i * hAra)) : null;
  if (icDuz) egimSinirla(icDuz, n, A.egim * hAra, true);
  for (let j = 0; j < M; j++) {
    const r = dis[j], R1 = dis[(j + 1) % M], R0 = dis[(j - 1 + M) % M], hj = boylar[j];
    const da = kes((acilar[(j + 1) % M] - acilar[(j - 1 + M) % M]) / TAU) * TAU || 1e-6;
    const q = new Float64Array(n + 1);
    for (let i = 0; i <= n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n, i + 1);
      const rh = (r[b] - r[a]) / (((b - a) * hj) / n), rf = (R1[i] - R0[i]) / da / r[i];
      const kat = Math.min(1.75, Math.sqrt(1 + rh * rh + (D.ic ? rf * rf : 0)));
      const w = A.t * kat;
      q[i] = icDuz ? Math.min(icDuz[i], r[i]) - A.t * Math.sqrt(1 + Math.pow((icDuz[b] - icDuz[a]) / (((b - a) * hj) / n), 2)) : r[i] - w;
      q[i] = Math.max(q[i], DUY.halkaR + 1.2);
    }
    ic.push(q);
  }
  const ort = (q, h, hj) => { const x = clamp((h / hj) * n, 0, n), i = Math.min(n - 1, Math.floor(x)); return lerp(q[i], q[i + 1], x - i); };
  // Yol: yaka deliği (alt) → dış → ağız → iç → yaka üstü → delik (üst)
  const ni = n;
  const K = 1 + (n + 1) + (ni + 1) + 1;
  const sutun = [];
  for (let j = 0; j < M; j++) {
    const c = Math.cos(acilar[j]), s = Math.sin(acilar[j]), hj = boylar[j], S = [];
    const nk = (r, h, k) => S.push([r * c, r * s, h, k]);
    nk(DUY.delikR, 0, 9);
    for (let i = 0; i <= n; i++) { const h = (i * hj) / n; nk(dis[j][i], h, h < F ? 9 : (dis[j][i] - ort(ic[j], h, hj))); }
    for (let i = ni; i >= 0; i--) { const h = F + ((hj - F) * i) / ni; const r = ort(ic[j], h, hj); nk(r, h, ort(dis[j], h, hj) - r); }
    nk(DUY.delikR, F, 9);
    sutun.push(S);
  }
  const W = yazici();
  for (let j = 0; j < M; j++) {
    const a = sutun[j], b = sutun[(j + 1) % M];
    for (let i = 0; i < K; i++) {
      const i1 = (i + 1) % K;
      // Kısa köşegen: eğik desen kenarı basamak yapmaz
      const u = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
      if (u(a[i], b[i1]) <= u(b[i], a[i1])) { W.tri(a[i], b[i], b[i1]); W.tri(a[i], b[i1], a[i1]); }
      else { W.tri(a[i], b[i], a[i1]); W.tri(b[i], b[i1], a[i1]); }
    }
  }
  W.M = M; W.K = K; W.keskin = D.keskin ? 0.94 : 0.8;
  return W;
}

// ---------------------------------------------------------------- KAFES
function kafes(P, A, kalite) {
  const N = tekrar(P); // çevredeki pencere sayısı
  const ince = kalite === "uretim";
  const q = Math.max(ince ? 6 : 4, Math.ceil(220 / N)); // köşegen başına bölme
  const w = A.t + 0.9; // çıta kalınlığı
  const B = formKur(P, A);
  const M = 2 * N * q; // çevre noktası
  // Burgu çıtaları yatırır: desteksiz kalması için kayma oranı sınırlı
  const enCok = (0.3 * P.H) / (P.D / 2), burgu = clamp((P.B * Math.PI) / 180, -enCok, enCok);
  const nh = 240, r = new Float64Array(nh + 1), dh = P.H / nh;
  for (let i = 0; i <= nh; i++) r[i] = B(i * dh);
  egimSinirla(r, nh, A.egim * dh, true);
  const rAl = (h) => { const x = clamp(h / dh, 0, nh), i = Math.min(nh - 1, Math.floor(x)); return lerp(r[i], r[i + 1], x - i); };
  const egimAl = (h) => (rAl(h + 1) - rAl(h - 1)) / (Math.min(P.H, h + 1) - Math.max(0, h - 1));
  // Açı koruyan boy v: pencereler yarıçapla orantılı büyür
  const v = new Float64Array(nh + 1);
  for (let i = 1; i <= nh; i++) v[i] = v[i - 1] + Math.hypot(dh, r[i] - r[i - 1]) / ((r[i] + r[i - 1]) / 2);
  const vh = (y) => { let a = 0, b = nh; while (b - a > 1) { const o = (a + b) >> 1; if (v[o] <= y) a = o; else b = o; } return dh * (a + clamp((y - v[a]) / Math.max(1e-12, v[b] - v[a]), 0, 1)); };
  const hv = (h) => { const x = clamp(h / dh, 0, nh), i = Math.min(nh - 1, Math.floor(x)); return lerp(v[i], v[i + 1], x - i); };
  const v0 = hv(16), v1 = hv(P.H - 9), yari = Math.PI / N; // hücre yarı eni (açı)
  const oran = 1.3; // hücre boy/en
  const J = Math.max(4, Math.round((v1 - v0) / (yari * oran)));
  const satir = (v1 - v0) / J;
  const nk = (f, h, icMi) => {
    const R = rAl(h), k = icMi ? w * Math.sqrt(1 + Math.pow(egimAl(h), 2)) : 0;
    const a = f + burgu * (h / P.H), rr = icMi ? Math.max(R - k, DUY.halkaR + 1.2) : R;
    return [rr * Math.cos(a), rr * Math.sin(a), h, w];
  };
  const cift = (f, h) => ({ d: nk(f, h, false), i: nk(f, h, true) });
  const W = yazici();
  const yuz = (a, b, c) => { W.tri(a.d, b.d, c.d); W.tri(a.i, c.i, b.i); };
  const duvar = (a, b) => { W.tri(a.d, b.d, b.i); W.tri(a.d, b.i, a.i); }; // pencere kenarı
  const halka = (h) => Array.from({ length: M }, (_, j) => cift((j / q) * yari, h));
  const serit = (X, Y) => { for (let j = 0; j < M; j++) { const j1 = (j + 1) % M; yuz(X[j], X[j1], Y[j1]); yuz(X[j], Y[j1], Y[j]); } };

  // Yaka: delik → düz halka → dış köşe; üst yüz F'de iç duvara değer
  const h0 = vh(v0), h1 = vh(v1);
  const duz = (rr, h) => Array.from({ length: M }, (_, j) => { const a = (j / M) * TAU; return [rr * Math.cos(a), rr * Math.sin(a), h, 9]; });
  const bagla = (X, Y) => { for (let j = 0; j < M; j++) { const j1 = (j + 1) % M; W.tri(X[j], X[j1], Y[j1]); W.tri(X[j], Y[j1], Y[j]); } };
  const alt = duz(DUY.delikR, 0), ust = duz(DUY.delikR, A.F);
  const ilk = halka(0), Fh = halka(A.F);
  bagla(alt, ilk.map((x) => x.d)); // alt yüz
  bagla(ilk.map((x) => x.d), Fh.map((x) => x.d)); // yaka kenarı
  bagla(Fh.map((x) => x.i), ust); // üst yüz (iç)
  bagla(ust, alt); // delik
  let son = Fh;
  const kac0 = Math.max(2, Math.ceil((h0 - A.F) / 3));
  for (let i = 1; i <= kac0; i++) { const y = halka(lerp(A.F, h0, i / kac0)); serit(son, y); son = y; }

  // Pencereler. Köşegen noktası: (i ± s/q) · yari, satır j + s/q
  const P_ = (x, y) => cift(x * yari, vh(v0 + y * satir)); // x: yarı hücre, y: satır
  const bellek = new Map();
  const nokta = (xi, yi) => { // tam bölme: xi, yi q'nun katı cinsinden
    const xx = ((xi % M) + M) % M, a = `${xx},${yi}`;
    let n = bellek.get(a);
    if (!n) { n = P_(xx / q, yi / q); bellek.set(a, n); }
    return n;
  };
  const doluluk = (y) => { // pencere oranı: yakaya doğru küçülür
    const t = y / J, enKucuk = clamp(1 - (2.6 * Math.SQRT2) / (yari * rAl(vh(v0 + y * satir)) * 1.0) / 1.0, 0.25, 0.86);
    return Math.min(enKucuk, lerp(0.5, 0.9, P.K / 100) * lerp(0.72, 1, yum(t * 1.4)));
  };
  for (let j = 0; j <= J; j++) {
    for (let i = 0; i < 2 * N; i++) {
      if ((i + j) % 2 === 0) continue; // köşe noktaları; tek olanlar hücre ortası
      if (j === 0 || j === J) {
        // Yarım hücre: dolu üçgen
        const yon = j === 0 ? 1 : -1;
        for (let s = 0; s < q; s++) {
          const a = [], b = [];
          for (let x = -(q - s); x <= q - s; x++) a.push(nokta(i * q + x, j * q + yon * s));
          for (let x = -(q - s - 1); x <= q - s - 1; x++) b.push(nokta(i * q + x, j * q + yon * (s + 1)));
          for (let x = 0; x < a.length - 1; x++) {
            // a: uzun kenar, b: iki nokta kısa
            const A1 = a[x], A2 = a[x + 1], B1 = b[clamp(x - 1, 0, b.length - 1)], B2 = b[clamp(x, 0, b.length - 1)];
            if (yon > 0) { yuz(A1, A2, B2); if (B1 !== B2) yuz(A1, B2, B1); }
            else { yuz(A2, A1, B2); if (B1 !== B2) yuz(B2, A1, B1); }
          }
        }
        continue;
      }
      const c = doluluk(j), dis = [], icH = [];
      const kose = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      for (let e = 0; e < 4; e++) {
        const [ax, ay] = kose[e], [bx, by] = kose[(e + 1) % 4];
        for (let s = 0; s < q; s++) {
          const x = ax * (q - s) + bx * s, y = ay * (q - s) + by * s;
          dis.push(nokta(i * q + x, j * q + y));
          // Pencere köşeleri hafif yuvarlak: baskıda temiz döner, gerilme toplanmaz
          const u = x / q, z = y / q, L = Math.pow(Math.pow(Math.abs(u), 1.14) + Math.pow(Math.abs(z), 1.14), 1 / 1.14);
          icH.push(P_(i + (u / L) * c, j + (z / L) * c));
        }
      }
      const m = dis.length;
      for (let s = 0; s < m; s++) {
        const s1 = (s + 1) % m;
        yuz(dis[s], dis[s1], icH[s1]);
        yuz(dis[s], icH[s1], icH[s]);
        duvar(icH[s], icH[s1]);
      }
    }
  }
  // Ağız halkası
  son = Array.from({ length: M }, (_, j) => nokta(j, J * q));
  const kac1 = Math.max(2, Math.ceil((P.H - h1) / 3));
  for (let i = 1; i <= kac1; i++) { const y = halka(lerp(h1, P.H, i / kac1)); serit(son, y); son = y; }
  bagla(son.map((x) => x.d), son.map((x) => x.i));
  W.keskin = 0.72;
  // Alt şeridin h0 halkası ile ilk satır aynı noktalar: φ = j/M, h = h0
  return W;
}

// ---------------------------------------------------------------- BİTİR
/** Aynı noktadaki yüzlerin normallerini, aralarındaki açı küçükse ortalar */
function bitir(W) {
  const pos = new Float32Array(W.pos), n = pos.length / 9;
  const yn = new Float32Array(n * 3);
  let hacim = 0, alan = 0, rMax = 0, hMax = 0, egimEnCok = 0;
  const kovalar = new Map();
  const an = (i) => Math.round(pos[i] * 500) * 73856093 ^ Math.round(pos[i + 1] * 500) * 19349663 ^ Math.round(pos[i + 2] * 500) * 83492791;
  for (let f = 0; f < n; f++) {
    const i = f * 9;
    const ax = pos[i], ay = pos[i + 1], az = pos[i + 2], ux = pos[i + 3] - ax, uy = pos[i + 4] - ay, uz = pos[i + 5] - az, vx = pos[i + 6] - ax, vy = pos[i + 7] - ay, vz = pos[i + 8] - az;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, L = Math.hypot(x, y, z);
    alan += L / 2;
    hacim += (ax * (pos[i + 4] * pos[i + 8] - pos[i + 5] * pos[i + 7]) + ay * (pos[i + 5] * pos[i + 6] - pos[i + 3] * pos[i + 8]) + az * (pos[i + 3] * pos[i + 7] - pos[i + 4] * pos[i + 6])) / 6;
    if (L > 1e-9) { yn[f * 3] = x / L; yn[f * 3 + 1] = y / L; yn[f * 3 + 2] = z / L; }
    for (let k = 0; k < 3; k++) {
      const o = i + k * 3, a = an(o);
      let l = kovalar.get(a);
      if (!l) kovalar.set(a, (l = []));
      l.push(f, L);
      rMax = Math.max(rMax, Math.hypot(pos[o], pos[o + 1]));
      hMax = Math.max(hMax, pos[o + 2]);
    }
    // Sarkma: tabla üstündeki aşağı bakan yüzün dikeyden açısı
    if (L > 1e-4 && az > 0.3 && z / L < 0) egimEnCok = Math.max(egimEnCok, (Math.asin(-z / L) * 180) / Math.PI * (L > 0.02 ? 1 : 0));
  }
  const nor = new Float32Array(pos.length), esik = W.keskin ?? 0.8;
  for (let f = 0; f < n; f++) {
    const nx = yn[f * 3], ny = yn[f * 3 + 1], nz = yn[f * 3 + 2];
    for (let k = 0; k < 3; k++) {
      const l = kovalar.get(an(f * 9 + k * 3));
      let x = 0, y = 0, z = 0;
      for (let q = 0; q < l.length; q += 2) {
        const g = l[q] * 3;
        if (yn[g] * nx + yn[g + 1] * ny + yn[g + 2] * nz > esik) { x += yn[g] * l[q + 1]; y += yn[g + 1] * l[q + 1]; z += yn[g + 2] * l[q + 1]; }
      }
      const L = Math.hypot(x, y, z) || 1, o = f * 9 + k * 3;
      nor[o] = x / L; nor[o + 1] = y / L; nor[o + 2] = z / L;
    }
  }
  return { pos, nor, kal: new Float32Array(W.kal), ucgen: n, hacim, alan, rMax, hMax, egimEnCok };
}

/** Asılı duruş: X ekseni çevresinde 180°, yaka bileziğin üstünde */
export function asiliAg(ag, A) {
  const pos = new Float32Array(ag.pos.length), nor = new Float32Array(ag.nor.length), z0 = DUY.zHalkaUst + A.F;
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = ag.pos[i]; pos[i + 1] = -ag.pos[i + 1]; pos[i + 2] = z0 - ag.pos[i + 2];
    nor[i] = ag.nor[i]; nor[i + 1] = -ag.nor[i + 1]; nor[i + 2] = -ag.nor[i + 2];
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
