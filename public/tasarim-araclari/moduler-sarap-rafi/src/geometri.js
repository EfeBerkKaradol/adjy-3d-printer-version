/* ==========================================================================
   MODÜLER ŞARAP RAFI — geometri

   Bir modül yan yana 1–3 şişe yuvası: oluklu (dalgalı kesitli) halkalar tek
   duvarda birleşir, dışı fıstık profili. Üst sıra yarım adım kayar; halkası
   alttaki iki halkanın arasındaki yatağa oturur.

   KİLİT (süngü): üst halkanın altındaki kırlangıç kuyruğu dil, alttaki yatağın
   kanalına girer. Kanalın geniş bölgelerinden düşey iner, "s" kadar öne
   kayınca dar bölgelerin altına girer: sağa, sola, yukarı ve öne kilitli;
   geri dönüşü küçük bir eşik ("tık") tutar.

   Koordinat (profil): x sağa, y yukarı (önden bakınca), z derinlik (0 = ön
   yüz). Baskı: ön yüz tablada, z yukarı; ekstrüzyon desteksiz. x en sonda
   aynalanır: önden okunan yazı tablaya bakan yüzde doğru çıkar.
   Birim mm.
   ========================================================================== */
import { G } from "../../_adjy/geo.js";

export const YOGUNLUK = 1.24;
/** cap: önizlemedeki şişe · yuva: iç çap (şişe payı dâhil) · kg: dolu şişe */
export const SISELER = {
  bordo: { ad: "Bordo", cap: 75, yuva: 79, boy: 300, kg: 1.3 },
  burgonya: { ad: "Burgonya", cap: 83, yuva: 87, boy: 296, kg: 1.4 },
  sampanya: { ad: "Şampanya", cap: 88.5, yuva: 93, boy: 318, kg: 1.65 },
};
export const DOKULAR = { oluklu: "Oluklu", duz: "Düz", dalgali: "Dalgalı", elmas: "Elmas" };
export const TABLA = 240;
const PETEK = { 2: [2], 3: [2, 1], 4: [2, 2], 5: [3, 2], 6: [3, 2, 1], 7: [2, 3, 2], 8: [3, 2, 3], 9: [3, 3, 3] };
const KULE = { 2: [2], 3: [2, 1], 4: [2, 2], 5: [2, 2, 1], 6: [2, 2, 2], 7: [2, 2, 2, 1], 8: [2, 2, 2, 2], 9: [2, 2, 2, 2, 1] };
/** Bundan çok şişede kulp yok: dolu raf kulptan taşınmasın */
export const KULP_EN_COK = 4;
const PLAKET_H = 24; // isimlik yüksekliği
const PLAKET_T = 3.2;
export const YAZI_T = 0.6; // 3 katman: gömme yazı

const kare = (x) => x * x;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const yumusak = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const aciFark = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const RAD = Math.PI / 180;

/** Ham ayarlardan ölçüler */
export function ayarlariDuzenle(P) {
  const S = SISELER[P.sise] || SISELER.bordo;
  const R = S.yuva / 2;
  const e = P.doku === "duz" ? 0 : clamp(P.oluk, 0.6, 2.4);
  const adet = clamp(Math.round(P.adet), 2, 9);
  const plaket = !!P.yaziVar;

  const olculer = (satirSayisi) => {
    // Yüksek kulede alt halkalar daha çok yük taşır: et sırayla artar
    const t = clamp(P.et, 2, 5) + (e ? 0 : 0.2) + 0.3 * clamp(satirSayisi - 3, 0, 2);
    const Ro = R + t + e;
    const p = 2 * R + t;
    const h = Math.sqrt(kare(2 * Ro + GAP) - kare(p / 2));
    return { t, Ro, p, h };
  };
  let liste = P.dizilim === "kule" ? KULE[adet] : PETEK[adet];
  let O = olculer(liste.length);
  let ucluOldu = true;
  let ayakPay = 0.95;
  if (liste.includes(3)) {
    // Üçlü modül tablaya çapraz sığmalı; taban ayağı biraz kısalabilir, sığmazsa kule
    ucluOldu = false;
    for (const f of [0.95, 0.85, 0.75, 0.65]) {
      if (tablaAcisi(O, 3, liste[0] === 3, plaket, f).en <= TABLA - 2) { ucluOldu = true; ayakPay = f; break; }
    }
    if (!ucluOldu) { liste = KULE[adet]; O = olculer(liste.length); ayakPay = 0.95; }
  }
  const { t, Ro, p, h } = O;

  // Satırlar: aynı teklikte iki satır yarım adım kayar (sağ, sol), farklıysa ortalı
  const satirlar = [];
  let cx = 0, yon = 1;
  liste.forEach((k, i) => {
    if (i && (k - liste[i - 1]) % 2 === 0) { cx += 0.5 * yon; yon = -yon; }
    satirlar.push({ k, cx: cx * p, i });
  });
  const Y0 = plaket ? PLAKET_H + R + 0.6 : Ro; // ilk sıra şişe ekseninin tabladan yüksekliği
  satirlar.forEach((s, i) => { s.y = Y0 + i * h; });
  const ayakYari = ((liste[0] - 1) / 2) * p + ayakPay * Ro;

  // Derinlik: dolu raf öne ya da arkaya 10° yatınca devrilmesin
  const cogY = satirlar.reduce((a, s) => a + s.k * s.y, 0) / adet;
  const enAzD = Math.max(70, Math.ceil((2 * Math.tan(10 * RAD) * cogY) / 5) * 5);
  const D = clamp(Math.max(Math.round(P.derinlik), enAzD), 70, 160);
  const kulp = !!P.kulp && adet <= KULP_EN_COK;
  return {
    sise: P.sise in SISELER ? P.sise : "bordo", S, R, e, t, Ro, p, h, adet, satirlar, liste, Y0, D, enAzD, ayakYari, ayakPay,
    plaket, kulp, doku: P.doku, c: clamp(P.pay, 0.1, 0.6), ucluOldu, dizilim: P.dizilim,
    s: Math.min(24, (D - 5) / 4),
    plaketW: 2 * ayakYari, plaketH: PLAKET_H,
  };
}
const GAP = 0.2; // üst halka ile yatak arası (çizimde; gerçekte oturur)

/** Modül profilinin tabladaki en dar duruşu: { aci, en } (en: kutunun uzun kenarı) */
function tablaAcisi({ Ro, p, t }, k, taban, plaket, ayakPay, kulp = false) {
  const nok = [];
  for (let i = 0; i < k; i++) for (let j = 0; j < 72; j++) nok.push([(i - (k - 1) / 2) * p + Ro * Math.cos(j * 5 * RAD), Ro * Math.sin(j * 5 * RAD)]);
  if (taban) {
    const yari = ((k - 1) / 2) * p + ayakPay * Ro, y0 = plaket ? PLAKET_H + Ro - t : Ro;
    nok.push([-yari, -y0], [yari, -y0]);
    if (plaket) nok.push([-yari, PLAKET_H - y0], [yari, PLAKET_H - y0]);
  }
  if (kulp) nok.push([-50, Ro + 34], [50, Ro + 34]);
  let en = { aci: 0, en: Infinity };
  for (let a = 0; a < 90; a += 1) {
    const co = Math.cos(a * RAD), si = Math.sin(a * RAD);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of nok) {
      const u = x * co - y * si, v = x * si + y * co;
      x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v);
    }
    const m = Math.max(x1 - x0, y1 - y0);
    if (a === 0 && m <= TABLA - 4) return { aci: 0, en: m };
    if (m < en.en - 0.01) en = { aci: a, en: m };
  }
  return en;
}

// ---------------------------------------------------------------- HALKA YÜZEYİ
/** Oluk sapması δ(φ, z) ∈ [0, e]: 0 dış tepe, e çukur */
function sapma(A, { solKomsu, sagKomsu, dil }) {
  const { e, doku, p, h } = A;
  if (!e) return () => 0;
  const c1 = Math.atan2(h, p / 2); // komşu sıranın değdiği yön
  const duzYon = [c1, Math.PI - c1, -c1, Math.PI + c1];
  if (dil) duzYon.push(-Math.PI / 2);
  const N = doku === "elmas" ? 20 : 28;
  const lz = (2 * Math.PI * A.Ro) / 20;
  const w = doku === "elmas"
    ? (f, z) => {
        const u = (f * N) / (2 * Math.PI), v = z / lz;
        const ucg = (q) => Math.abs((((q % 1) + 1) % 1) - 0.5) * 2;
        return Math.max(ucg(u + v), ucg(u - v));
      }
    : (f, z) => 0.5 + 0.5 * Math.cos(N * (f + (doku === "dalgali" ? 0.085 * Math.sin((2 * Math.PI * z) / 45) : 0)));
  return (f, z) => {
    let m = 1;
    for (const d of duzYon) m = Math.min(m, yumusak((aciFark(f, d) - 8 * RAD) / (8 * RAD)));
    let v = m * w(f, z);
    for (const [var_, d] of [[sagKomsu, 0], [solKomsu, Math.PI]]) {
      if (var_) { const b = 1 - yumusak((aciFark(f, d) - 14 * RAD) / (8 * RAD)); v = v * (1 - b) + b; }
    }
    return e * v;
  };
}

/** Yıldız biçimli dolu silindir: r(φ, z), z ∈ [z0, z1]; tek kapalı ağ */
function silindir(rFn, z0, z1, M, nz, cx, cy) {
  const V = [], F = [];
  for (let k = 0; k <= nz; k++) {
    const z = z0 + ((z1 - z0) * k) / nz;
    for (let j = 0; j < M; j++) {
      const f = (j / M) * 2 * Math.PI, r = rFn(f, z);
      V.push(cx + r * Math.cos(f), cy + r * Math.sin(f), z);
    }
  }
  const a0 = V.length / 3; V.push(cx, cy, z0);
  const a1 = a0 + 1; V.push(cx, cy, z1);
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < M; j++) {
      const a = k * M + j, b = k * M + ((j + 1) % M);
      F.push(a, b, b + M, a, b + M, a + M);
    }
  }
  for (let j = 0; j < M; j++) {
    const b = (j + 1) % M;
    F.push(a0, b, j, a1, nz * M + j, nz * M + b);
  }
  return { V: new Float32Array(V), F: new Uint32Array(F) };
}

// ---------------------------------------------------------------- MODÜL
/**
 * Yerel koordinat: x = 0 satırın ortası, y = 0 şişe ekseni, z ∈ [0, D].
 * @returns { man, yazi, bilgi } — aynalanmış (baskı koordinatı), Manifold
 */
export function modulKur(A, m) {
  const { R, e, t, Ro, p, h, D, c, s } = A;
  const { k, diller, yatak, taban, kulp, sira, yazi } = m;
  const cop = [];
  const T = (o) => { cop.push(o); return o; };
  const M_ = G.M, CS = G.CS;
  const wasmMesh = (o) => T(M_.ofMesh({ numProp: 3, vertProperties: o.V, triVerts: o.F }));
  const daire = (x, y, r, n = 160) => T(T(CS.circle(r, n)).translate([x, y]));
  const kutu = (x0, y0, x1, y1) => T(T(CS.square([x1 - x0, y1 - y0])).translate([x0, y0]));
  const cokgen = (nok) => T(new CS([nok], "EvenOdd"));
  const cek = (cs, z0, z1) => T(T(cs.extrude(z1 - z0)).translate([0, 0, z0]));
  const topla = (l) => (l.length === 1 ? l[0] : T(CS.union(l)));
  const kapat = (cs, r) => T(T(cs.offset(r, "Round", 2, 64)).offset(-r, "Round", 2, 64));
  const xs = Array.from({ length: k }, (_, i) => (i - (k - 1) / 2) * p);
  const vadi = xs.slice(1).map((x) => x - p / 2);

  // Halkalar
  const zDegisir = e && (A.doku === "dalgali" || A.doku === "elmas");
  const Mdis = A.doku === "elmas" ? 200 : e ? (zDegisir ? 224 : 336) : 180;
  const nz = zDegisir ? Math.max(12, Math.round(D / (A.doku === "elmas" ? 1.75 : 3))) : 1;
  const dis = [], ic = [];
  xs.forEach((x, i) => {
    const d = sapma(A, { solKomsu: i > 0, sagKomsu: i < k - 1, dil: diller[i] });
    dis.push(wasmMesh(silindir((f, z) => Ro - d(f, z), 0, D, Mdis, nz, x, 0)));
    // İç yüz olukla birlikte dalgalanır (et sabit); elmasta düz. Parça numarası
    // kenar sayısına işlenir: eş biçimli modüller renk eşlemesinde karışmaz.
    const icFn = A.doku === "elmas" || !e ? () => R : (f, z) => Ro - t - d(f, clamp(z, 0, D));
    const inz = A.doku === "dalgali" ? nz : 1;
    ic.push(wasmMesh(silindir(icFn, -1, D + 1, (A.doku === "elmas" || !e ? 160 : Mdis) + 2 * sira, inz, x, 0)));
  });

  // Dolgular (2B): alt vadi, ayak, yatak
  const diskler = topla(xs.map((x) => daire(x, 0, Ro)));
  const parca3 = [...dis];
  const y0 = -(taban ? A.Y0 : 0);
  let govde = diskler;
  const ek = [];
  if (taban) {
    const yari = ((k - 1) / 2) * p + A.ayakPay * Ro;
    xs.forEach((x, i) => {
      const sol = i === 0 ? -yari : x - 15, sag = i === k - 1 ? yari : x + 15;
      ek.push(kutu(sol, y0, sag, y0 + 3));
    });
    govde = topla([diskler, ...ek]);
  }
  let dolgu = kapat(govde, taban && !A.plaket ? 9 : 5);
  if (taban && A.plaket) {
    // İsimlik katı: halka altında içi boş bacaklar
    const yu = -Ro + 7;
    const bacak = xs.map((x) => {
      const dT = cokgen([[x - 17, y0], [x + 17, y0], [x + 13, yu], [x - 13, yu]]);
      const iT = cokgen([[x - 14.2, y0 + 3], [x + 14.2, y0 + 3], [x + 10.6, yu], [x - 10.6, yu]]);
      return T(dT.subtract(iT));
    });
    dolgu = topla([dolgu, ...bacak]);
  }
  // Yalnız alt yarı; halka dokusu görünür kalsın diye dolgu halkaya e + 0,8 kadar girer
  const altYari = kutu(-400, y0 - 1, 400, -2);
  let kama = T(T(dolgu.subtract(diskler)).intersect(altYari));
  if (!kama.isEmpty()) {
    kama = T(T(kama.offset(e + 0.8, "Round", 2, 32)).intersect(topla([dolgu, diskler])));
    kama = T(kama.intersect(kutu(-400, y0, 400, 0)));
    // alttaki modülün halkasına değmesin
    if (!taban) for (const x of vadi) kama = T(kama.subtract(daire(x, -h, Ro + GAP + 0.3)));
    parca3.push(cek(kama, 0, D));
  }

  // Yatak: iki halkanın üst vadisi, üstteki halkanın çemberine uyar
  if (yatak) {
    for (const x of vadi) {
      const yb = T(kutu(x - p / 4 + 2.5, 2, x + p / 4 - 2.5, h).subtract(daire(x, h, Ro + GAP, 220)));
      parca3.push(cek(yb, 0, D));
    }
  }

  // Kulp: iki halkanın (ya da tek halkanın) üstünde yuvarlak köşeli kemer
  if (kulp) {
    const yari = k > 1 ? p / 2 + 7 : Ro - 1, yUst = Ro + 34, yAlt = k > 1 ? Ro * 0.6 : 8, kal = 5.6;
    const yuvarlak = (a, y1, r) => T(kutu(-a + r, -r - 60, a - r, y1 - r).offset(r, "Round", 2, 96));
    const kemer = T(yuvarlak(yari, yUst, 24).subtract(yuvarlak(yari - kal, yUst - kal, 24 - kal)));
    const kes = T(kemer.intersect(kutu(-200, yAlt, 200, yUst + 1)));
    const birlesik = T(kapat(topla([kes, diskler]), 4).intersect(kutu(-200, yAlt, 200, yUst + 1)));
    let kl = T(birlesik.subtract(diskler));
    kl = T(T(kl.offset(e + 0.8, "Round", 2, 32)).intersect(birlesik));
    parca3.push(cek(kl, 0, Math.min(D, D / 2 + 16)));
  }

  if (taban && A.plaket) {
    const pl = T(kutu(-A.ayakYari + 3, y0 + 3, A.ayakYari - 3, y0 + PLAKET_H - 3).offset(3, "Round", 2, 48));
    // Ayak köşesi dik kalsın (tablaya oturan kenar)
    parca3.push(cek(pl, 0, PLAKET_T));
  }

  let man = T(M_.union(parca3));
  man = T(man.subtract(T(M_.union(ic))));

  // Kilit: dil (altta) ve kanal (üstte). v aşağı, kök yüzeyden.
  const dilP = (kok) => [[-3, kok], [-3, -3.4], [-5.6, -6], [-5.6, -7.8], [-5, -8.4], [5, -8.4], [5.6, -7.8], [5.6, -6], [3, -3.4], [3, kok]];
  if (yatak) {
    const ys = h - Ro - GAP; // yatağın dibi
    for (const x of vadi) {
      const dar = T(T(cokgen(dilP(6)).offset(c, "Miter", 2, 0)).translate([x, ys]));
      const genis = kutu(x - 5.8 - c, ys - 8.4 - c, x + 5.8 + c, ys + 6);
      const kanal = [cek(dar, -1, s), cek(genis, s - 0.01, 2 * s), cek(dar, D - 2 * s, D - s + 0.01), cek(genis, D - s, D + 1)];
      man = T(man.subtract(T(M_.union(kanal))));
      // "Tık" eşiği: dilin arkasında 0,25 mm geçme
      const esik = cokgen([[-5, 0], [5, 0], [5, c + 0.25], [-5, c + 0.25]].map(([a, b]) => [a + x, ys - 8.4 - c + b]));
      man = T(man.add(cek(T(esik.add(kutu(x - 5, ys - 9.4 - c, x + 5, ys - 8.4 - c))), s, s + 1.2)));
    }
  }
  xs.forEach((x, i) => {
    if (!diller[i]) return;
    const pr = T(cokgen(dilP(1.4)).translate([x, -Ro]));
    man = T(man.add(cek(pr, 0, s - 0.6)));
    const z0 = D - 2 * s + 0.3;
    // İkinci dil havada başlar: 45° eğimle açılır, destek istemez
    const d2 = T(cek(pr, z0 - 1.4, D - s - 0.3).trimByPlane([0, Math.SQRT1_2, Math.SQRT1_2], (z0 - Ro) * Math.SQRT1_2));
    man = T(man.add(d2));
  });

  // Gömme yazı: ön yüz (tabla) tarafında 0,6 mm, ayrı renk
  let yaziMan = null;
  if (taban && A.plaket && yazi && yazi.length) {
    const cs = T(T(new CS(yazi, "EvenOdd").translate([0, y0 + PLAKET_H / 2])).intersect(
      kutu(-A.ayakYari + 2, y0 + 1.6, A.ayakYari - 2, y0 + PLAKET_H - 1.6)));
    if (!cs.isEmpty()) {
      man = T(man.subtract(cek(cs, -1, YAZI_T)));
      yaziMan = cek(cs, 0, YAZI_T);
    }
  }

  // Oluk çukurunda kalan kırıntı kabuklar (< 0,5 mm³) atılır
  const kabuk = man.decompose();
  kabuk.forEach(T);
  man = kabuk.reduce((x, y) => (y.volume() > x.volume() ? y : x));
  const sonuc = man.mirror([1, 0, 0]);
  const yaziSon = yaziMan ? yaziMan.mirror([1, 0, 0]) : null;

  // Filament: kesit başına 3 çevre dolu, içi %15
  let dolu = 0;
  const zler = [0.11, 0.31, 0.49, 0.71, 0.91];
  for (const q of zler) {
    const kes = T(sonuc.slice(q * D)), iceri = T(kes.offset(-1.26, "Miter", 2, 0));
    dolu += (kes.area() - 0.85 * iceri.area()) / zler.length;
  }
  const hacim = sonuc.volume();
  const plastik = Math.min(hacim, dolu * D + (taban && A.plaket ? 2 * A.ayakYari * PLAKET_H * PLAKET_T * 0.8 : 0));
  for (const o of cop) if (o !== sonuc && o !== yaziSon) o.delete?.();
  const tab = tablaAcisi(A, k, taban, A.plaket, A.ayakPay, kulp);
  return { man: sonuc, yazi: yaziSon, hacim, plastik, tablaAci: tab.aci };
}

/** Rafın bütün modülleri için tarif (geometri kurulmadan) */
export function modulTarifleri(A, yazi) {
  const son = A.satirlar.length - 1;
  return A.satirlar.map((s, i) => {
    const alt = A.satirlar[i - 1];
    const xs = Array.from({ length: s.k }, (_, j) => s.cx + (j - (s.k - 1) / 2) * A.p);
    const altVadi = alt ? Array.from({ length: alt.k - 1 }, (_, j) => alt.cx + (j - (alt.k - 2) / 2) * A.p) : [];
    return {
      k: s.k, sira: i, taban: i === 0, kulp: A.kulp && i === son,
      // Kulplu üst modülde kanal yok: üstüne modül gelmez
      yatak: s.k > 1 && !(A.kulp && i === son),
      diller: xs.map((x) => altVadi.some((v) => Math.abs(v - x) < 0.5)),
      yazi: i === 0 ? yazi : null,
    };
  });
}

// ---------------------------------------------------------------- ŞİŞE
/** Şişe dönel profili: [yarıçap, dipten yükseklik] (mm) */
export function siseProfili(tip) {
  const S = SISELER[tip], r = S.cap / 2, L = S.boy;
  const B = { bordo: [186, 226, 14.2], burgonya: [138, 238, 14.4], sampanya: [128, 246, 14.8] }[tip];
  const n = [[0, 14], [r * 0.35, 12], [r * 0.62, 5], [r * 0.8, 0.4], [r - 3.5, 0], [r - 1, 1.2], [r, 4.5]];
  const [b0, b1, rb] = B;
  n.push([r, b0]);
  for (let i = 1; i <= 22; i++) {
    const q = i / 22;
    // Bordo omzu dolgun ve kısa; diğerleri uzun eğimli
    const g = tip === "bordo" ? 0.5 + 0.5 * Math.cos(Math.PI * Math.pow(q, 1.25)) : 0.5 + 0.5 * Math.cos(Math.PI * Math.pow(q, 0.92));
    n.push([rb + (r - rb) * g, b0 + (b1 - b0) * q]);
  }
  if (tip === "sampanya") {
    n.push([rb - 0.3, L - 46], [rb + 2.2, L - 42], [rb + 2.2, L - 34], [rb + 0.4, L - 31], [rb + 1.6, L - 26], [rb + 2.8, L - 12], [rb + 1.8, L - 4], [rb - 3, L - 0.6], [0, L]);
  } else {
    n.push([rb - 0.4, L - 24], [rb + 0.9, L - 22], [rb + 0.9, L - 9], [rb - 0.2, L - 7.5], [rb - 0.2, L - 1.5], [rb - 1.2, L], [0, L]);
  }
  return n;
}
/** Dolu şişenin ağırlık merkezi (dipten, mm): profil hacminin merkezi */
export function siseMerkezi(tip) {
  const n = siseProfili(tip);
  let V = 0, M = 0;
  for (let i = 1; i < n.length; i++) {
    const dv = ((kare(n[i][0]) + kare(n[i - 1][0])) / 2) * (n[i][1] - n[i - 1][1]);
    V += dv; M += (dv * (n[i][1] + n[i - 1][1])) / 2;
  }
  return M / V;
}
export function siseYerleri(A) {
  const l = [];
  for (const s of A.satirlar) for (let j = 0; j < s.k; j++) l.push({ x: s.cx + (j - (s.k - 1) / 2) * A.p, y: s.y - (A.R - A.S.cap / 2) + 0.15, satir: s.i });
  return l;
}

// ---------------------------------------------------------------- DENGE
/** Dolu rafın ağırlık merkezi, tabanın içindeki payı ve devrilme açıları */
export function denge(A, kutleG) {
  const y = siseYerleri(A);
  const parca = [...y.map((q) => [q.x, q.y, A.S.kg])];
  A.satirlar.forEach((s, i) => parca.push([s.cx, s.y, (kutleG[i] || 0) / 1000]));
  const m = parca.reduce((a, q) => a + q[2], 0);
  const x = parca.reduce((a, q) => a + q[0] * q[2], 0) / m, z = parca.reduce((a, q) => a + q[1] * q[2], 0) / m;
  // En kötü eksik yük: yalnız tabanın dışına taşan şişeler takılı
  const kotu = [1, -1].map((yon) => {
    const l = [...parca.slice(y.length), ...parca.slice(0, y.length).filter((q) => q[0] * yon > A.ayakYari)];
    const mm = l.reduce((a, q) => a + q[2], 0);
    return A.ayakYari - (yon * l.reduce((a, q) => a + q[0] * q[2], 0)) / mm;
  });
  return {
    x, z, yari: A.ayakYari, kg: m,
    yanPay: A.ayakYari - Math.abs(x), yanAci: Math.atan2(A.ayakYari - Math.abs(x), z) / RAD,
    onAci: Math.atan2(A.D / 2, z) / RAD, eksikPay: Math.min(...kotu),
  };
}
