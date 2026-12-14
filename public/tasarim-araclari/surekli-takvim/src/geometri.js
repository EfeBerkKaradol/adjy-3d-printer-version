/* ==========================================================================
   SÜREKLİ MASA TAKVİMİ — GEOMETRİ (saf, DOM'suz)

   Yalnız manifold-3d (../../_adjy/geo.js) kullanır; Node'da da çalışır.
   Yazı konturları dışarıdan gelir (main.js tarayıcı fontuyla tuvale
   çizip kontura çevirir; Node testi yer tutucu çokgen verir).

   Takvim tek parça, yerinde dönen halkalarla basılır (print-in-place):
   arka yüz tablada (Z = 0), yazılar yukarıda. Merkezden dışa:

     madalyon | hafta günü halkası | ay halkası | ara bant | gün halkası | çerçeve
                (isteğe bağlı)                   (hafta varsa)

   Komşu iki parça arasında 0,4 mm yatay boşluk ve V/trapez tutucu dil:
   içteki parçanın dış kenarı dışa doğru 1 mm'lik bir dil, dıştaki
   parçanın iç kenarı ona karşılık oluk taşır. Dil yanakları düşeyle 40°
   (çıkıntı 45°'nin altında, destek gerekmez); halka yukarı da aşağı da
   çıkamaz, yalnız döner. İlk katmanda boşluk 0,4 mm pahla genişler
   (fil ayağı halkayı tablaya yapıştırmasın), üstte 0,8 mm pah.

   Tık: her halkanın komşusu olan sabit parçada (madalyon, ara bant ya da
   çerçeve) iki esnek tırnak var: kenara paralel ince bir yarıkla ayrılmış
   kavisli dil, ucunda 0,8 mm'lik çıkıntı. Halkanın o kenarında her değer
   konumunda bir çentik. Baskıda çıkıntı çentiğin içinde, her yönde
   0,45 mm boşlukla durur; halka dönünce tırnak 0,4 mm esneyip bir sonraki
   çentiğe "tık" diye oturur.

   Madalyon ve ara bant halkaların içinde serbest adacıklardır; arkadaki
   geçmeli stand onları pimleriyle çerçeveye kilitler (her birinin
   arkasında dikdörtgen yuva). Stand yan yatırılıp basılır.

   Bütün uzunluklar mm.
   ========================================================================== */
import { G } from "../../_adjy/geo.js";

export const KAT = 0.2;
// D 195: ayak / kaideyle dış ölçü ≈ 1,21 × D ≤ 240 mm
export const SINIR = { D: [90, 195], aci: [60, 75], kab: [0.4, 1.0], haftaMinD: 130 };
export const BICIMLER = ["daire", "dik"];

/** Mekanizma ölçüleri */
export const MEK = {
  T: 6.6, // takvim kalınlığı
  bos: 0.4, // komşu parçalar arası yatay boşluk
  dil: 1.0, // tutucu dilin derinliği
  yanak: 40, // dil yanağının düşeyle açısı (°)
  zv: 2.4, // dilin altındaki düz bölge (tık bölgesi)
  uc: 0.6, // dil ucunun düz kısmı
  pah: 0.8, // halka üst kenar pahı
  fil: 0.4, // ilk katman pahı
  yuvarlak: 1.2, // madalyon kenar yuvarlaması
  cerceveYuv: 1.6, // çerçeve dış kenar yuvarlaması
  tirtik: 0.6, // tırtık derinliği
  tirtikAdim: 1.6, // tırtık adımı
  tirnakB: 0.8, // tık çıkıntısı
  tirnakY: 1.3, // çıkıntı yarı genişliği (tabanda)
  tirnakPay: 0.45, // çentik payı
  yarik: 0.7, // tırnağı ayıran yarık
  cizgiEn: 0.6, // değer bölme çizgisi
  cizgiDerin: 0.4,
  pimR: 4.4, // stand pimi (takvimin dikey yönünde)
  pimT: 8, // stand kalınlığı = pimin öbür kenarı
  pimPay: 0.2, // yuva payı (her yanda)
  soketDerin: 3.0,
  pimDerin: 2.6,
  ayrik: 1.6, // standın halkaların arkasından uzaklığı
  standCizgi: 7, // stand kollarının eni
};
const HF = MEK.dil / Math.tan((MEK.yanak * Math.PI) / 180); // dil yanağının yüksekliği
export const ZT = MEK.zv + 2 * HF + MEK.uc; // dilin üst ucu

// ---------------------------------------------------------------- ETİKETLER
const AD = {
  tr: {
    ay: {
      tam: ["OCAK", "ŞUBAT", "MART", "NİSAN", "MAYIS", "HAZİRAN", "TEMMUZ", "AĞUSTOS", "EYLÜL", "EKİM", "KASIM", "ARALIK"],
      kisa: ["OCA", "ŞUB", "MAR", "NİS", "MAY", "HAZ", "TEM", "AĞU", "EYL", "EKİ", "KAS", "ARA"],
    },
    hafta: {
      tam: ["PAZARTESİ", "SALI", "ÇARŞAMBA", "PERŞEMBE", "CUMA", "CUMARTESİ", "PAZAR"],
      kisa: ["PZT", "SAL", "ÇAR", "PER", "CUM", "CMT", "PAZ"],
    },
  },
  en: {
    ay: {
      tam: ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"],
      kisa: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"],
    },
    hafta: {
      tam: ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"],
      kisa: ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
    },
  },
};

/** Halkalardaki yazılar (main.js bunları kontura çevirir) */
export function etiketMetinleri(A = {}) {
  const dil = A.dil === "en" ? "en" : "tr";
  const st = A.adStil === "tam" ? "tam" : "kisa";
  return {
    gun: Array.from({ length: 31 }, (_, i) => String(i + 1)),
    ay: AD[dil].ay[st],
    hafta: AD[dil].hafta[st],
  };
}

// ---------------------------------------------------------------- AYARLAR
const kis = (v, a, b) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));
const katla = (v) => Math.round(v / KAT + 1e-9) * KAT;
const rad = (d) => (d * Math.PI) / 180;

export function ayarlariDuzenle(A = {}) {
  const P = {
    bicim: BICIMLER.includes(A.bicim) ? A.bicim : "daire",
    D: Math.round(kis(+A.D, ...SINIR.D)),
    aci: Math.round(kis(+A.aci || 68, ...SINIR.aci)),
    hafta: !!A.hafta,
    adStil: A.adStil === "tam" ? "tam" : "kisa",
    dil: A.dil === "en" ? "en" : "tr",
    yaziStil: A.yaziStil === "gomme" ? "gomme" : "kabarik",
    kab: katla(kis(+A.kab || 0.6, ...SINIR.kab)),
    tirtik: A.tirtik !== false,
    tik: A.tik !== false,
    madalyon: ["yil", "logo"].includes(A.madalyon) ? A.madalyon : "yazi",
    secim: A.secim || { gun: 0, ay: 0, hafta: 0 },
  };
  P.uyarilar = [];
  if (P.hafta && P.D < SINIR.haftaMinD) {
    P.hafta = false;
    P.uyarilar.push(`Haftanın günü halkası için çap en az ${SINIR.haftaMinD} mm olmalı`);
  }
  if (P.bicim === "dik") P.aci = 90;
  return P;
}

/** Halka yarıçapları: dıştan içe çerçeve, gün, (bant), ay, (hafta), madalyon */
export function yerlesim(P) {
  const R = P.D / 2;
  const Fw = kis(R * 0.12, 10, 14);
  const w = kis(R * 0.14, 9.5, 15);
  const Bw = 10;
  const elemanlar = [];
  let r = R - Fw;
  elemanlar.push({ ad: "cerceve", tur: "cerceve", ic: r, dis: R });
  const halka = (ad, N, gen) => {
    elemanlar.push({ ad, tur: "halka", N, ic: r - gen, dis: r });
    r -= gen;
  };
  halka("gun", 31, w);
  if (P.hafta) {
    elemanlar.push({ ad: "bant", tur: "bant", ic: r - Bw, dis: r });
    r -= Bw;
  }
  halka("ay", 12, w);
  if (P.hafta) halka("hafta", 7, w * 0.92);
  elemanlar.push({ ad: "madalyon", tur: "madalyon", ic: 0, dis: r });
  // Tık: her halka için komşu sabit parça
  const tik = [];
  const bul = (ad) => elemanlar.find((e) => e.ad === ad);
  tik.push({ halka: "gun", sabit: "cerceve", r: bul("gun").dis, disSabit: true });
  if (P.hafta) {
    tik.push({ halka: "ay", sabit: "bant", r: bul("ay").dis, disSabit: true });
    tik.push({ halka: "hafta", sabit: "madalyon", r: bul("hafta").ic, disSabit: false });
  } else {
    tik.push({ halka: "ay", sabit: "madalyon", r: bul("ay").ic, disSabit: false });
  }
  const Ph = kis(P.D * 0.09, 10, 16); // dik: kaide yüksekliği
  const el = 3; // daire: ayak uzantısı
  const yMin = P.bicim === "dik" ? -R - Ph : -R - el;
  return { R, Fw, w, Bw, Ph, el, yMin, rm: r, elemanlar, tik, T: MEK.T };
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

const bos = (c) => !c || c.isEmpty() || c.area() < 1e-3;
const cs = (k, pts, kural = "EvenOdd") => k(new G.CS([pts.map((q) => (Array.isArray(q) ? q : [q.x, q.y]))], kural));
const ofs = (k, c, d, seg = 48, tur = "Round") => k(k(c.offset(d, tur, 2, seg)).simplify(0.015));
const acma = (k, c, r) => ofs(k, ofs(k, c, -r, 48), r, 48);
const kapama = (k, c, r) => ofs(k, ofs(k, c, r, 48), -r, 48);
const daireCS = (k, r, x = 0, y = 0, n = 0) => k(k(G.CS.circle(r, n || Math.max(48, 4 * Math.ceil((2 * Math.PI * r) / 0.6 / 4)))).translate([x, y]));
const segSay = (r, adim = 0.9) => Math.max(64, 4 * Math.ceil((2 * Math.PI * r) / adim / 4));

/** Kesiti z0'dan z1'e çeker */
const cek = (k, c, z0, z1) => k(k(c.extrude(z1 - z0)).translate([0, 0, z0]));

/** Kutu yolu (merkez, en, boy, açı) */
function kutuCS(k, cx, cy, w, h, aci = 0) {
  const c = Math.cos(aci), s = Math.sin(aci);
  const p = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
  return cs(k, p);
}

// ---------------------------------------------------------------- KESİT PROFİLLERİ
/**
 * Arayüz sınırı (r, z) noktaları, z artan. s = −1: içteki parça (dil),
 * s = +1: dıştaki parça (oluk). ust: { tur: "pah"|"yuvarlak"|"duz", c }
 */
function sinir(r, s, ust) {
  const { bos: g, dil: p, zv, uc, fil, T } = MEK;
  const b = (x) => x + (s * g) / 2;
  const pts = [
    [b(r) + s * fil, 0],
    [b(r), fil],
    [b(r), zv],
    [b(r + p), zv + HF],
    [b(r + p), zv + HF + uc],
    [b(r), ZT],
  ];
  if (ust.tur === "pah") {
    pts.push([b(r), T - ust.c], [b(r) + s * ust.c, T]);
  } else if (ust.tur === "yuvarlak") {
    const rr = ust.c;
    for (let i = 0; i <= 8; i++) {
      const t = (i / 8) * (Math.PI / 2);
      pts.push([b(r) + s * rr - s * rr * Math.cos(t), T - rr + rr * Math.sin(t)]);
    }
  } else pts.push([b(r), T]);
  return pts;
}
const PAH = { tur: "pah", c: MEK.pah };

function halkaProfil(rIc, rDis) {
  const dis = sinir(rDis, -1, PAH);
  const ic = sinir(rIc, +1, PAH).reverse();
  return [...dis, ...ic];
}

// ---------------------------------------------------------------- TIK (tırnak + çentik)
/** Yerel koordinat: x teğet, y sabit parçanın kenarından halkaya doğru, z yukarı */
function tikParcalari(k) {
  const { tirnakB: b, tirnakY: h0, tirnakPay: e, zv } = MEK;
  const zb = zv - 0.4;
  const yA = -0.6; // çıkıntı tabanı sabit parçanın içine gömülür
  const trap = cs(k, [[-(h0 - yA), yA], [h0 - yA, yA], [h0 - b, b], [-(h0 - b), b]]);
  // Çıkıntının üstü 45° pahlı (sarkma yok)
  const serit = (y, yar, z0, z1) => cek(k, kutuCS(k, 0, y, 2 * yar, 0.05), z0, z1);
  const tirnak = k(G.M.hull([cek(k, trap, 0, zb), serit(yA + 0.025, h0 - b, zb, zb + b - yA)]));
  // Çentik: çıkıntının her yönde 0,45 mm büyüğü; tavanı 45° pahlı
  const cTrap = ofs(k, trap, e, 16, "Miter");
  const yDip = b + e;
  const yS = -1.6;
  const centik = k(G.M.hull([cek(k, cTrap, -1, zv), serit(yS + 0.025, h0 - yA + e + 1.2, zv, zv + (yDip - yS))]));
  return { tirnak, centik, zb };
}

/** Yerel parçayı arayüzde φ açısına yerleştirir */
function yerlestir(k, m, phi, rE, disSabit) {
  const psi = disSabit ? phi + 90 : phi - 90;
  const f = rad(phi);
  return k(k(m.rotate([0, 0, psi])).translate([rE * Math.cos(f), rE * Math.sin(f), 0]));
}

/** Değer konumları (ring basılırken 0. değer tepede) */
const konumAci = (N, j) => 90 - (j * 360) / N;

/** Bir halkanın tık düzeni: iki tırnak, yaklaşık 3 ve 9 yönünde, konumlarla hizalı */
function tirnakAcilari(N) {
  const adim = 360 / N;
  const j1 = Math.round(90 / adim); // ≈ 0°
  const j2 = -Math.round(90 / adim); // ≈ 180°
  return [
    { phi: konumAci(N, j1), sigma: +1 },
    { phi: konumAci(N, j2), sigma: -1 },
  ];
}

/** Tırnağı ayıran yarık (2B, global) */
function yarikCS(k, rI, phiB, sigma, disSabit, L, wf) {
  const { bos: g, yarik: ws, dil: p, tirnakY } = MEK;
  const rE = disSabit ? rI + g / 2 : rI - g / 2;
  const rS = disSabit ? rE + wf + ws / 2 : rE - wf - ws / 2;
  const fUc = rad(phiB) - (sigma * (tirnakY + 1.7)) / rE;
  const fKok = rad(phiB) + (sigma * L) / rE;
  const a0 = Math.min(fUc, fKok), a1 = Math.max(fUc, fKok);
  const n = Math.max(12, Math.ceil(((a1 - a0) * rS) / 0.6));
  const dis = [], ic = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    dis.push([(rS + ws / 2) * Math.cos(a), (rS + ws / 2) * Math.sin(a)]);
    ic.push([(rS - ws / 2) * Math.cos(a), (rS - ws / 2) * Math.sin(a)]);
  }
  const yay = cs(k, [...dis, ...ic.reverse()]);
  const kok = daireCS(k, ws / 2, rS * Math.cos(fKok), rS * Math.sin(fKok), 24);
  // serbest uç: kenardan yarığa radyal kesik
  const r0 = disSabit ? rI - 1.5 : rS;
  const r1 = disSabit ? rS : rI + p + 1.5;
  const rm = (r0 + r1) / 2;
  const kesik = kutuCS(k, rm * Math.cos(fUc), rm * Math.sin(fUc), r1 - r0, ws, fUc);
  return k(G.CS.union([yay, kok, kesik]));
}

// ---------------------------------------------------------------- YAZI YERLEŞTİRME
/** Kontur döngülerini sıklaştırır (eğriye sarılırken düz kenarlar bükülsün) */
function sik(d, adim) {
  const q = [];
  for (let i = 0; i < d.length; i++) {
    const a = d[i], b = d[(i + 1) % d.length];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / adim));
    for (let j = 0; j < n; j++) q.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  }
  return q;
}

/**
 * Etiketi (donguler + kutu) yükseklik h'ye ölçekler, ortalar ve f(u, v)
 * dönüşümüyle yerleştirir. u: sağa, v: yukarı (mm, kutu ortası 0).
 */
function etiketKesit(k, et, h, f) {
  const { kutu } = et;
  const s = h / (kutu.y1 - kutu.y0);
  const cx = (kutu.x0 + kutu.x1) / 2, cy = (kutu.y0 + kutu.y1) / 2;
  const dong = [];
  for (const d0 of et.donguler) {
    const d = d0.map((q) => (Array.isArray(q) ? q : [q.x, q.y])).map(([x, y]) => [(x - cx) * s, (y - cy) * s]);
    if (d.length < 3) continue;
    dong.push(sik(d, 0.35).map(([u, v]) => f(u, v)));
  }
  if (!dong.length) return null;
  return k(new G.CS(dong, "EvenOdd"));
}
const etiketOran = (et) => (et.kutu.x1 - et.kutu.x0) / (et.kutu.y1 - et.kutu.y0);

/** Halka etiketlerini yay boyunca dizer: değer j, açı 90° − j·adım'da, tepede düz okunur */
function halkaYazilari(k, etiketler, N, rc, hMax, yayPay) {
  const adim = (2 * Math.PI) / N;
  const enGen = rc * adim * yayPay;
  let h = hMax;
  for (const et of etiketler) if (et) h = Math.min(h, enGen / etiketOran(et));
  const parca = [];
  etiketler.forEach((et, j) => {
    if (!et) return;
    const th = Math.PI / 2 - j * adim;
    const c = etiketKesit(k, et, h, (u, v) => {
      const r = rc + v, a = th - u / rc;
      return [r * Math.cos(a), r * Math.sin(a)];
    });
    if (c) parca.push(c);
  });
  return { cs: parca.length ? k(G.CS.union(parca)) : null, h };
}

/** Değer bölme çizgileri (oyma) */
function bolmeCizgileri(k, N, r0, r1) {
  const adim = (2 * Math.PI) / N;
  const parca = [];
  for (let j = 0; j < N; j++) {
    const a = Math.PI / 2 - (j + 0.5) * adim;
    const rm = (r0 + r1) / 2;
    parca.push(kutuCS(k, rm * Math.cos(a), rm * Math.sin(a), r1 - r0, MEK.cizgiEn, a));
  }
  return k(G.CS.union(parca));
}

/**
 * Madalyon yazısı: 1–2 satır (ya da logo + bir satır), daireye sığar.
 * yer { x, y, s }: 2B yerleşim (mm kaydırma, sığan boya göre oran); varsayılan
 * (0, 0, 1) eski yerleşimin aynısı. Blok daireden ve ▲ işaretinden taşmaz.
 */
function madalyonYazisi(k, satirlar, rho, yUst, logo = false, yer = null) {
  const sat = satirlar.filter(Boolean);
  if (!sat.length) return { cs: null, h: 0 };
  const tek = sat.length === 1;
  const oran2 = logo ? 0.3 : 0.62, ara = logo ? 0.14 : 0.28;
  const hTavan = logo ? (tek ? rho * 1.2 : rho * 0.95) : tek ? rho * 0.45 : rho * 0.34;
  const yerles = (h1) => {
    const hs = tek ? [h1] : [h1, h1 * oran2];
    const H = hs.reduce((t, x) => t + x, 0) + (tek ? 0 : h1 * ara);
    let yc = 0;
    if (yc + H / 2 > yUst) yc = yUst - H / 2;
    let y = yc + H / 2;
    const kutu = [];
    for (let i = 0; i < hs.length; i++) {
      kutu.push({ y0: y - hs[i], y1: y, h: hs[i], gen: etiketOran(sat[i]) * hs[i] });
      y -= hs[i] + h1 * ara;
    }
    return kutu;
  };
  const sigar = (h1, dx = 0, dy = 0) => yerles(h1).every((b) => {
    if (b.y1 + dy > yUst + 1e-6) return false;
    const yu = Math.max(Math.abs(b.y0 + dy), Math.abs(b.y1 + dy));
    if (yu >= rho) return false;
    return Math.abs(dx) + b.gen / 2 <= Math.sqrt(rho * rho - yu * yu) - 0.5;
  });
  const enBuyuk = (tavan) => {
    let lo = 0, hi = tavan;
    for (let i = 0; i < 30; i++) {
      const m = (lo + hi) / 2;
      if (sigar(m)) lo = m; else hi = m;
    }
    return lo;
  };
  const h0 = enBuyuk(hTavan);
  if (h0 < 1.5) return { cs: null, h: h0 };
  // 2B yerleşim: boy önce sığan en büyüğe, kaydırma sonra sığdığı kadara sınırlanır
  const ys = yer ? Math.max(0.3, Number(yer.s) || 1) : 1;
  let lo = ys <= 1 ? Math.max(Math.min(h0, 1.5), h0 * ys) : Math.max(h0, Math.min(h0 * ys, enBuyuk(rho * 2)));
  let dx = yer ? Number(yer.x) || 0 : 0, dy = yer ? Number(yer.y) || 0 : 0;
  if ((dx || dy) && !sigar(lo, dx, dy)) {
    let a = 0, b = 1;
    for (let i = 0; i < 24; i++) {
      const m = (a + b) / 2;
      if (sigar(lo, dx * m, dy * m)) a = m; else b = m;
    }
    dx *= a;
    dy *= a;
  }
  const kutular = yerles(lo);
  const parca = [];
  kutular.forEach((b, i) => {
    const yc = (b.y0 + b.y1) / 2 + dy;
    const c = etiketKesit(k, sat[i], b.h, (u, v) => [u + dx, yc + v]);
    if (c) parca.push(c);
  });
  const gen = Math.max(...kutular.map((b) => b.gen));
  const y0 = Math.min(...kutular.map((b) => b.y0)) + dy, y1 = Math.max(...kutular.map((b) => b.y1)) + dy;
  return {
    cs: parca.length ? k(G.CS.union(parca)) : null, h: lo, h2: kutular[1]?.h || 0,
    yer: { x: dx, y: dy, s: lo / h0, kutu: { cx: dx, cy: (y0 + y1) / 2, w: gen, h: y1 - y0 } },
  };
}

/**
 * Küçük yazı: harfler önce 0,15 mm kalınlaştırılır (ş, ç, ğ işaretleri
 * kalsın), sonra 0,64 mm'den ince kalan uçlar ayıklanır (basılmaz).
 */
const inceAyikla = (k, c) => (c ? ofs(k, ofs(k, ofs(k, c, 0.15, 24), -0.32, 24), 0.32, 24) : null);

// ---------------------------------------------------------------- ÇERÇEVE DIŞ HATTI
function cerceveHatti(k, P, L) {
  const { R } = L;
  const daire = daireCS(k, R, 0, 0, segSay(R, 0.8));
  if (P.bicim === "dik") {
    const yB = -R - L.Ph;
    const kaide = cs(k, [[-0.5 * R, yB], [0.5 * R, yB], [0.3 * R, -0.55 * R], [-0.3 * R, -0.55 * R]]);
    let h = kapama(k, k(daire.add(kaide)), 0.18 * R);
    h = acma(k, h, 2.5);
    return h;
  }
  // daire: iki küçük ayak (masada eğik dururken bunlara basar)
  const xL = 0.45 * R;
  const yc = -Math.sqrt(R * R - xL * xL);
  const wL = kis(0.15 * R, 9, 16);
  const yAlt = L.yMin;
  const ayak = (x) => kutuCS(k, x, (yAlt + yc + 4) / 2, wL, yc + 4 - yAlt);
  let h = k(G.CS.union([daire, ayak(-xL), ayak(xL)]));
  h = kapama(k, h, 5);
  h = acma(k, h, 2);
  return h;
}

/**
 * 2B hattan pahlı/yuvarlak kenarlı katı: altta 0,4 mm pah (fil ayağı),
 * üstte rUst yarıçaplı yuvarlama; 0,2 mm'lik katlar üst üste (her kat
 * bir alttakinin içinde ya da onunla aynı: sarkma yok). Katlar 0,01 mm
 * bindirilir; iç içe tam boy dilimlerden çok daha hızlı birleşir.
 * kirp: her katı bu kesitle sınırla (çerçevede yalnız ayak/kaide parçası).
 */
function kenarliKati(k, hat, T, rUst, alt = MEK.fil, kirp = null) {
  const adim = KAT, e = 0.01;
  const kat = (d) => {
    let c = d > 1e-6 ? ofs(k, hat, -d, 48) : hat;
    if (kirp && !bos(c)) c = k(c.intersect(kirp));
    return c;
  };
  const dilim = [];
  const nAlt = Math.round(alt / adim);
  for (let i = 0; i < nAlt; i++) dilim.push({ d: alt - i * adim, z0: i * adim, z1: (i + 1) * adim });
  const zUst0 = T - rUst;
  dilim.push({ d: 0, z0: alt, z1: zUst0 });
  const nUst = Math.round(rUst / adim);
  for (let i = 1; i <= nUst; i++) {
    const zm = (i - 0.5) * adim;
    dilim.push({ d: rUst - Math.sqrt(Math.max(0, rUst * rUst - zm * zm)), z0: zUst0 + (i - 1) * adim, z1: zUst0 + i * adim });
  }
  const parca = [];
  dilim.forEach((q, i) => {
    const c = kat(q.d);
    if (bos(c)) return;
    parca.push(cek(k, c, q.z0, q.z1 + (i < dilim.length - 1 ? e : 0)));
  });
  return k(G.M.union(parca));
}

// ---------------------------------------------------------------- STAND
/**
 * Stand profili yan görünüşte (q: masada geriye, v: yukarı). Takvimin arka
 * yüzü q-v düzleminde a·d çizgisi (d = (cos α, sin α)); n = (−sin α, cos α)
 * öne. Pim/destek yastığı her yuvanın a uzaklığında.
 */
function standKur(k, P, L, soketA) {
  const al = rad(P.aci);
  const ca = Math.cos(al), sa = Math.sin(al);
  const n = [-sa, ca];
  const pl = (a, o) => [a * ca + o * n[0], a * sa + o * n[1]];
  const w = MEK.standCizgi, s = MEK.ayrik;
  const oRib = -(s + w / 2);
  const aB = (w / 2 - oRib * ca) / sa;
  const aC = Math.max(...soketA);
  const aT = aC + 8;
  const Pb = pl(aB, oRib), Pt = pl(aT, oRib);
  const qBack = Math.max(Pt[0] + 0.32 * aC, Pb[0] + 42);
  const Pf = [qBack, w / 2];
  const ucgen = cs(k, [Pb, Pf, Pt]);
  const dis = ofs(k, ucgen, w / 2, 64);
  let prof = dis;
  const pen = ofs(k, ofs(k, ucgen, -(w / 2 + 5), 48, "Miter"), 5, 64);
  if (!bos(pen)) prof = k(prof.subtract(pen));
  // yastık + pim
  const parca = [prof];
  const pw = MEK.pimR + 2.8;
  const hp = MEK.pimR / 2, dp = MEK.pimDerin, pc = 0.6;
  for (const a of soketA) {
    parca.push(cs(k, [pl(a - pw / 2, -s - 1), pl(a + pw / 2, -s - 1), pl(a + pw / 2, 0), pl(a - pw / 2, 0)]));
    parca.push(cs(k, [pl(a - hp, -0.1), pl(a + hp, -0.1), pl(a + hp, dp - pc), pl(a + hp - pc, dp), pl(a - hp + pc, dp), pl(a - hp, dp - pc)]));
  }
  prof = k(G.CS.union(parca));
  // tabanda düz: v ≥ 0
  const b = prof.bounds();
  const yarim = kutuCS(k, (b.min[0] + b.max[0]) / 2, (b.max[1] + 50) / 2, b.max[0] - b.min[0] + 40, b.max[1] + 50 + 1e-3);
  prof = k(prof.intersect(k(yarim.translate([0, 0]))));
  // yan yatırılıp basılır: kalınlık Z'de, iki yüz kenarı pahlı
  const t = MEK.pimT;
  const kati = kenarliKati(k, prof, t, 0.8);
  return { kati, prof, pl, ca, sa, qBack };
}

// ---------------------------------------------------------------- MODEL
/**
 * @param {object} A  ayarlar (bkz. ayarlariDuzenle) +
 *   yazilar: { gun: [et×31], ay: [et×12], hafta: [et×7], madalyon: [et, et?], alt: et|null }
 *     et: { donguler: [[[x,y]...]...], kutu: {x0,y0,x1,y1} } (her birim; kutu ölçeklenir)
 * @returns {{ P, L, elemanlar, parcalar, montaj, olcu, bilgi }}
 */
export function modelKur(A) {
  const P = ayarlariDuzenle(A);
  const L = yerlesim(P);
  const k = izleyici();
  const { T, bos: g, pah: c } = MEK;
  const yz = A.yazilar || {};
  const uyari = P.uyarilar;
  const tut = new Set();
  const sakla = (m) => { tut.add(m); return m; };
  const tp = P.tik ? tikParcalari(k) : null;
  const bilgi = { yaziMm: {}, uyarilar: uyari, tikSayisi: 0 };

  const yaziParca = []; // { eleman, cs (2B) }
  const elemanlar = [];
  const elAd = (ad) => L.elemanlar.find((e) => e.ad === ad);

  // ---- tırnak yarıkları ve çıkıntılar (sabit parçalarda), çentikler (halkalarda)
  const sabitEk = {}; // ad → { yarik: [CS], tirnak: [M] }
  const halkaCentik = {}; // ad → M (birleşik kesici)
  if (tp) {
    for (const t of L.tik) {
      const h = elAd(t.halka);
      const rE = t.disSabit ? t.r + g / 2 : t.r - g / 2;
      const wf = t.disSabit ? 2.6 : 1.9;
      const Lf = kis(0.7 * rE, 12, 22);
      const ek = (sabitEk[t.sabit] = sabitEk[t.sabit] || { yarik: [], tirnak: [] });
      for (const { phi, sigma } of tirnakAcilari(h.N)) {
        ek.yarik.push(yarikCS(k, t.r, phi, sigma, t.disSabit, Lf, wf));
        ek.tirnak.push(yerlestir(k, tp.tirnak, phi, rE, t.disSabit));
        bilgi.tikSayisi++;
      }
      const ct = [];
      for (let j = 0; j < h.N; j++) ct.push(yerlestir(k, tp.centik, konumAci(h.N, j), rE, t.disSabit));
      halkaCentik[t.halka] = k(G.M.union(ct));
    }
  }

  // ---- halkalar
  for (const e of L.elemanlar.filter((x) => x.tur === "halka")) {
    const prof = cs(k, halkaProfil(e.ic, e.dis));
    const N = segSay(e.dis, P.tirtik ? MEK.tirtikAdim / 2 : 0.9);
    let m = k(prof.revolve(N));
    const rOt = e.dis - g / 2 - c; // üst yüzün dış kenarı
    if (P.tirtik) {
      const ad = (2 * Math.PI) / N;
      m = k(m.warp((v) => {
        if (Math.abs(v[2] - T) > 1e-5) return;
        const r = Math.hypot(v[0], v[1]);
        if (Math.abs(r - rOt) > 1e-4) return;
        const j = Math.round(Math.atan2(v[1], v[0]) / ad);
        if (((j % 2) + 2) % 2 === 1) {
          const f = (r - MEK.tirtik) / r;
          v[0] *= f; v[1] *= f;
        }
      }));
    }
    if (halkaCentik[e.ad]) m = k(m.subtract(halkaCentik[e.ad]));
    // üst yüz: yazı ve bölme çizgileri
    const r0 = e.ic + g / 2 + c + 0.5;
    const r1 = rOt - (P.tirtik ? MEK.tirtik : 0) - 0.5;
    const cizgi = bolmeCizgileri(k, e.N, r0 + 0.2, r1 - 0.2);
    m = k(m.subtract(cek(k, cizgi, T - MEK.cizgiDerin, T + 1)));
    const rc = (r0 + r1) / 2;
    const hMax = Math.min((r1 - r0) * 0.72, 9);
    const yazilar = yz[e.ad] || [];
    const { cs: ycs, h } = halkaYazilari(k, yazilar, e.N, rc, hMax, 0.8);
    bilgi.yaziMm[e.ad] = h;
    if (ycs && h < 3.2) uyari.push(`${{ gun: "Gün", ay: "Ay", hafta: "Gün adı" }[e.ad]} yazıları çok küçük kaldı (${h.toFixed(1)} mm): kısa adları seçin ya da takvimi büyütün`);
    if (ycs) {
      const bolge = k(daireCS(k, r1 + 0.3).subtract(daireCS(k, r0 - 0.3)));
      yaziParca.push({ eleman: e.ad, cs: k(inceAyikla(k, ycs).intersect(bolge)) });
    }
    elemanlar.push({ ad: e.ad, tur: "halka", N: e.N, man: m, ic: e.ic, dis: e.dis });
  }

  // ---- madalyon
  const rm = L.rm;
  {
    const prof = cs(k, [[0, 0], ...sinir(rm, -1, { tur: "yuvarlak", c: MEK.yuvarlak }), [0, T]]);
    let m = k(prof.revolve(segSay(rm, 0.6)));
    const ek = sabitEk.madalyon;
    if (ek) {
      m = k(m.subtract(cek(k, k(G.CS.union(ek.yarik)), -1, T + 1)));
      m = k(m.add(k(G.M.union(ek.tirnak))));
    }
    elemanlar.push({ ad: "madalyon", tur: "madalyon", man: m, ic: 0, dis: rm });
  }

  // ---- ara bant
  const bantE = elAd("bant");
  if (bantE) {
    let m = k(cs(k, halkaProfil(bantE.ic, bantE.dis)).revolve(segSay(bantE.dis, 0.9)));
    const ek = sabitEk.bant;
    if (ek) {
      m = k(m.subtract(cek(k, k(G.CS.union(ek.yarik)), -1, T + 1)));
      m = k(m.add(k(G.M.union(ek.tirnak))));
    }
    elemanlar.push({ ad: "bant", tur: "bant", man: m, ic: bantE.ic, dis: bantE.dis });
  }

  // ---- çerçeve
  const cE = elAd("cerceve");
  const hat = cerceveHatti(k, P, L);
  {
    // daire bölümü: döndürülmüş kesit (iç kenarda oluk, dışta yuvarlama)
    const rU = MEK.cerceveYuv, R = L.R;
    const dis = [[R - MEK.fil, 0], [R, MEK.fil], [R, T - rU]];
    for (let i = 1; i <= 8; i++) {
      const t = (i / 8) * (Math.PI / 2);
      dis.push([R - rU + rU * Math.cos(t), T - rU + rU * Math.sin(t)]);
    }
    const ic = sinir(cE.ic, +1, PAH).reverse();
    let m = k(cs(k, [...dis, ...ic]).revolve(segSay(R, 0.8)));
    // ayaklar (daire) ya da kaide (dik): dış hattın daireden taşan kısmı
    const tasan = k(hat.subtract(daireCS(k, R + 0.3)));
    if (!bos(tasan)) {
      const kirp = k(ofs(k, tasan, 4, 32).subtract(daireCS(k, R - 1.8)));
      m = k(m.add(kenarliKati(k, hat, T, rU, MEK.fil, kirp)));
    }
    const ek = sabitEk.cerceve;
    if (ek) {
      m = k(m.subtract(cek(k, k(G.CS.union(ek.yarik)), -1, T + 1)));
      m = k(m.add(k(G.M.union(ek.tirnak))));
    }
    elemanlar.push({ ad: "cerceve", tur: "cerceve", man: m, ic: cE.ic, dis: cE.dis });
  }

  // ---- stand yuvaları (arka yüzde): çerçeve altta, bant altta, madalyon ortada
  const soketler = []; // { eleman, y }
  const ySoketC = P.bicim === "dik" ? -(cE.ic + L.R + L.Ph) / 2 : -((cE.ic + L.R) / 2 + 0.3);
  soketler.push({ eleman: "cerceve", y: ySoketC });
  if (bantE) soketler.push({ eleman: "bant", y: -((bantE.ic + bantE.dis) / 2 + 0.25) });
  soketler.push({ eleman: "madalyon", y: 0 });
  {
    const { pimR, pimT, pimPay, soketDerin, fil } = MEK;
    const sw = pimT + 2 * pimPay, sh = pimR + 2 * pimPay;
    for (const s of soketler) {
      const ic = cek(k, kutuCS(k, 0, s.y, sw, sh), fil, soketDerin);
      // ağız: 45° pah (z = 0'da her yanda fil kadar geniş)
      const agiz = cek(k, kutuCS(k, 0, s.y, sw + 2 * (fil + 1), sh + 2 * (fil + 1)), -1.01, -1);
      const kesici = k(G.M.hull([ic, agiz]));
      const e = elemanlar.find((x) => x.ad === s.eleman);
      e.man = k(e.man.subtract(kesici));
    }
  }

  // ---- işaretler (okuma hizası): çerçevede ▼, madalyonda ▲, bantta ◆
  {
    const rF = cE.ic + g / 2 + c + 0.7;
    const hM = Math.min(L.Fw - 3.4, 7.5);
    const ucg = (yTepe, yon, h, gen) => acma(k, cs(k, [[0, yTepe], [gen / 2, yTepe + yon * h], [-gen / 2, yTepe + yon * h]]), 0.5);
    yaziParca.push({ eleman: "cerceve", cs: ucg(rF, +1, hM, hM * 1.15) });
    const rM = rm - g / 2 - MEK.yuvarlak - 0.7;
    const hMm = Math.min(rm * 0.22, 6);
    yaziParca.push({ eleman: "madalyon", cs: ucg(rM, -1, hMm, hMm * 1.15) });
    bilgi.madalyonIsaretAlt = rM - hMm;
    if (bantE) {
      const yc = (bantE.ic + bantE.dis) / 2;
      const yh = (L.Bw - 2 * c - g - 2.4) / 2;
      yaziParca.push({ eleman: "bant", cs: acma(k, cs(k, [[0, yc - yh], [yh * 0.62, yc], [0, yc + yh], [-yh * 0.62, yc]]), 0.4) });
    }
  }

  // ---- madalyon yazısı
  {
    const wfM = 1.9;
    const rho = rm - g / 2 - (P.tik ? wfM + MEK.yarik : MEK.yuvarlak) - 1.6;
    const yUst = bilgi.madalyonIsaretAlt - 1.2;
    const sat = P.madalyon === "yil" ? [(yz.madalyon || [])[0]] : (yz.madalyon || []).slice(0, 2);
    const { cs: mcs, h, h2, yer } = madalyonYazisi(k, sat, rho, yUst, P.madalyon === "logo" && !!sat[0], A.yer);
    bilgi.madalyonYer = { r: rm - g / 2, rho, yUst, ...(yer || {}) };
    bilgi.yaziMm.madalyon = h;
    bilgi.yaziMm.madalyon2 = h2 || 0;
    if (mcs) {
      let bolge = daireCS(k, rm - g / 2 - MEK.yuvarlak - 0.4);
      if (sabitEk.madalyon) bolge = k(bolge.subtract(ofs(k, k(G.CS.union(sabitEk.madalyon.yarik)), 0.9, 24)));
      yaziParca.push({ eleman: "madalyon", cs: k(inceAyikla(k, mcs).intersect(bolge)) });
      if (h < 3.5 || (h2 && h2 < 3)) uyari.push(P.madalyon === "logo" ? "Logonun altındaki yazı çok küçük kaldı: kısaltın" : "Ortadaki yazı çok küçük kaldı: kısaltın ya da takvimi büyütün");
    }
  }

  // ---- alt yazı (çerçevenin alt kenarında / kaidede)
  if (yz.alt) {
    const rI = cE.ic + g / 2 + c + 0.6, rO = L.R - MEK.cerceveYuv - 0.6;
    let acs = null, h = 0;
    if (P.bicim === "dik") {
      const yTop = -(cE.ic + g / 2 + c + 0.8);
      const yBot = -L.R - L.Ph + MEK.cerceveYuv + 1.2;
      const yc = (yTop + yBot) / 2;
      h = Math.min(8, (yTop - yBot) * 0.55);
      const genMax = L.R * 0.62;
      h = Math.min(h, genMax / etiketOran(yz.alt));
      acs = etiketKesit(k, yz.alt, h, (u, v) => [u, yc + v]);
      if (acs) acs = k(acs.intersect(ofs(k, hat, -(MEK.cerceveYuv + 0.6), 48)));
    } else {
      const rc = (rI + rO) / 2;
      h = Math.min((rO - rI) * 0.7, 6.5);
      const yay = rc * rad(110);
      h = Math.min(h, yay / etiketOran(yz.alt));
      acs = etiketKesit(k, yz.alt, h, (u, v) => {
        const r = rc - v, a = -Math.PI / 2 + u / rc;
        return [r * Math.cos(a), r * Math.sin(a)];
      });
    }
    bilgi.yaziMm.alt = h;
    if (acs && !bos(acs)) {
      const bolge = k(ofs(k, hat, -(MEK.cerceveYuv + 0.3), 48).subtract(daireCS(k, cE.ic + g / 2 + c + 0.3)));
      yaziParca.push({ eleman: "cerceve", cs: k(inceAyikla(k, acs).intersect(bolge)) });
      if (h < 3.5) uyari.push("Alt kenar yazısı çok küçük kaldı: kısaltın");
    }
  }

  // ---- yazı gövdeleri: kabarık (z = T'den yukarı) ya da gömme (yüzle bir)
  const gomme = P.yaziStil === "gomme";
  const kab = P.kab;
  for (const e of elemanlar) {
    const liste = yaziParca.filter((y) => y.eleman === e.ad && y.cs && !bos(y.cs)).map((y) => y.cs);
    if (!liste.length) { e.yazi = null; continue; }
    const ycs = k(G.CS.union(liste));
    if (gomme) {
      const pr = cek(k, ycs, T - kab, T);
      e.man = k(e.man.subtract(cek(k, ycs, T - kab, T + 1)));
      e.yazi = pr;
    } else {
      e.yazi = cek(k, ycs, T, T + kab);
    }
  }
  for (const e of elemanlar) { sakla(e.man); if (e.yazi) sakla(e.yazi); }

  // ---- stand
  const soketA = soketler.map((s) => s.y - L.yMin);
  const st = standKur(k, P, L, soketA);
  const stand = sakla(st.kati);

  // ---- parçalar (renk başına; baskı yönünde). Gövde ve yazı birden çok
  // ayrık kabuktan oluşur: her biri ayrı Manifold (birleştirmek gereksiz ve
  // yavaş); STL'de art arda yazılır. man: istenirse birleşik (test).
  const parca = (ad, renk, mans, baskiYonu) => {
    let birlesik = null;
    return {
      ad, renk, mans, baskiYonu,
      get man() { return (birlesik = birlesik || (mans.length === 1 ? mans[0] : G.M.compose(mans))); },
      birak() { if (birlesik && mans.length > 1) birlesik.delete(); birlesik = null; },
    };
  };
  const govdeL = elemanlar.map((e) => e.man);
  const yaziL = elemanlar.filter((e) => e.yazi).map((e) => e.yazi);
  const parcalar = [parca("govde", "govde", govdeL, "Arka yüz tablada; halkalar yerinde dönecek şekilde tek seferde basılır")];
  if (yaziL.length) parcalar.push(parca("yazi", "yazi", yaziL, gomme ? `Gömme: z = ${(T - kab).toFixed(1)}–${T.toFixed(1)} mm` : `Kabarık: z = ${T.toFixed(1)} mm'den başlar`));
  parcalar.push(parca("stand", "govde", [stand], "Yan yatırılmış, profil tablada"));

  // ---- montaj (ekran): takvim eğik/dik, stand arkasında. Dünya: X sağa, −Y öne, Z yukarı
  const al = rad(P.aci), ca = Math.cos(al), sa = Math.sin(al);
  // yerel (x, y, z) → X = x; Y = (y − yMin)·cos α − z·sin α; Z = (y − yMin)·sin α + z·cos α
  const takvimM = [1, 0, 0, 0, 0, ca, sa, 0, 0, -sa, ca, 0, 0, -L.yMin * ca, -L.yMin * sa, 1];
  // stand: baskı (x=q, y=v, z=kalınlık) → X = z − t/2, Y = q, Z = v
  const standM = [0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, -MEK.pimT / 2, 0, 0, 1];
  const kutuBirlesik = (liste) => {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const m of liste) {
      const b = m.boundingBox();
      for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], b.min[i]); mx[i] = Math.max(mx[i], b.max[i]); }
    }
    return { min: mn, max: mx };
  };
  const yerel = kutuBirlesik([...govdeL, ...yaziL]);
  const uygula = (Mx, p) => [0, 1, 2].map((i) => Mx[i] * p[0] + Mx[4 + i] * p[1] + Mx[8 + i] * p[2] + Mx[12 + i]);
  const dunya = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  const ekle = (Mx, b) => {
    for (const x of [b.min[0], b.max[0]]) for (const y of [b.min[1], b.max[1]]) for (const z of [b.min[2], b.max[2]]) {
      const q = uygula(Mx, [x, y, z]);
      for (let i = 0; i < 3; i++) { dunya.min[i] = Math.min(dunya.min[i], q[i]); dunya.max[i] = Math.max(dunya.max[i], q[i]); }
    }
  };
  ekle(takvimM, yerel);
  const sb = stand.boundingBox();
  ekle(standM, sb);
  const olcu = { x: dunya.max[0] - dunya.min[0], y: dunya.max[1] - dunya.min[1], z: dunya.max[2] - dunya.min[2] };

  bilgi.takvimBaski = [yerel.max[0] - yerel.min[0], yerel.max[1] - yerel.min[1], yerel.max[2]];
  bilgi.standBaski = [sb.max[0] - sb.min[0], sb.max[1] - sb.min[1], sb.max[2] - sb.min[2]];
  bilgi.soketler = soketler;
  bilgi.renkDegisimZ = gomme ? T - kab : T;

  k.temizle(tut);
  return { P, L, elemanlar, parcalar, montaj: { takvim: takvimM, stand: standM }, olcu, bilgi };
}

/** Modelin bütün Manifold nesnelerini bırakır (WASM belleği) */
export function modelBirak(M) {
  if (!M) return;
  const set = new Set();
  for (const e of M.elemanlar) { set.add(e.man); if (e.yazi) set.add(e.yazi); }
  for (const p of M.parcalar) { p.birak(); for (const m of p.mans) set.add(m); }
  for (const m of set) try { m.delete(); } catch { /* */ }
}

/**
 * Ölçüm: hacim (cm³) → gram ve süre. Kobra S1 dilimleyicisiyle ayarlandı
 * (Anycubic Slicer Next, 0,2 mm, 3 çevre, %20 dolgu; D = 90/150/160/200):
 * takvim gövdesi ≈ hacim × 0,55 (dar halkalarda duvarlar baskın), stand
 * ≈ hacim × 0,56; süre takvim ≈ g/33 + 0,08 sa, stand ≈ g/40 + 0,05 sa,
 * yazı katmanları + renk değişimi ≈ 0,22 sa (gömmede 0,35 sa). Sapma ±%10.
 */
export const OLCUM = { govdeDol: 0.55, standDol: 0.56, hizTakvim: 33, sabitTakvim: 0.08, hizStand: 40, sabitStand: 0.05, yaziKabarik: 0.22, yaziGomme: 0.35 };
export function olcumHesap(M, yogunluk = 1.24) {
  const v = (p) => (p ? p.mans.reduce((t, m) => t + m.volume(), 0) / 1000 : 0);
  const pg = M.parcalar.find((p) => p.ad === "govde");
  const py = M.parcalar.find((p) => p.ad === "yazi");
  const ps = M.parcalar.find((p) => p.ad === "stand");
  const hacim = v(pg) + v(py) + v(ps);
  const kutleGovde = v(pg) * OLCUM.govdeDol * yogunluk;
  const kutleYazi = v(py) * yogunluk;
  const kutleStand = v(ps) * OLCUM.standDol * yogunluk;
  const kutleTakvim = kutleGovde + kutleYazi;
  const kutleG = kutleTakvim + kutleStand;
  const sureTakvim = kutleGovde / OLCUM.hizTakvim + OLCUM.sabitTakvim + (py ? (M.P.yaziStil === "gomme" ? OLCUM.yaziGomme : OLCUM.yaziKabarik) : 0);
  const sureStand = kutleStand / OLCUM.hizStand + OLCUM.sabitStand;
  return { hacimCm3: hacim, kutleG, sureSaat: sureTakvim + sureStand, kutleTakvim, kutleStand, sureTakvim, sureStand };
}

/**
 * İşçiden ana iş parçacığına: her eleman (ve yazısı) için konum/üçgen
 * dizileri (aktarılır, kopyalanmaz), ölçüm ve bilgiler. Manifoldlar bırakılır.
 */
export function paketle(M, yogunluk = 1.24) {
  const aktar = [];
  const ag = (man) => {
    const mesh = man.getMesh();
    const np = mesh.numProp;
    const nv = mesh.vertProperties.length / np;
    const pos = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) {
      pos[i * 3] = mesh.vertProperties[i * np];
      pos[i * 3 + 1] = mesh.vertProperties[i * np + 1];
      pos[i * 3 + 2] = mesh.vertProperties[i * np + 2];
    }
    const idx = new Uint32Array(mesh.triVerts);
    aktar.push(pos.buffer, idx.buffer);
    const d = man.status();
    return { pos, idx, kapali: d === "NoError" || d === 0, hacimCm3: man.volume() / 1000 };
  };
  const olcum = olcumHesap(M, yogunluk);
  const elemanlar = M.elemanlar.map((e) => ({ ad: e.ad, tur: e.tur, N: e.N || 0, ic: e.ic, dis: e.dis, govde: ag(e.man), yazi: e.yazi ? ag(e.yazi) : null }));
  const stand = ag(M.parcalar.find((p) => p.ad === "stand").mans[0]);
  const sonuc = { P: M.P, L: M.L, elemanlar, stand, montaj: M.montaj, olcu: M.olcu, bilgi: M.bilgi, olcum };
  modelBirak(M);
  return { sonuc, aktar };
}
