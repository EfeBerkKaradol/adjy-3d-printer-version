/* ==========================================================================
   EJDERHA TELEFON STANDI — yontu (DOM'suz)

   Ejderha telefon yuvasının çevresine dolanır: gövdesi arkada, boynu soldan
   öne, kuyruğu sağdan öne gelir. Karnı düz yüzüyle tablada basılır.
   Çerçeve: x sağ, y arka, z yukarı; z = 0 ejderhanın yattığı düzlem.
   Telefonun arka alt kenarı y = 0'da; kanatlar sırtındaki yuvalara girer.
   ========================================================================== */
import { egri, elipsoit, kure, boru, yolNokta, boylam, smax, yum, clamp, RAD } from "../../_adjy/yontu-sdf.js";
import { pulYukseklik, zirhYukseklik, tasYukseklik } from "../../ejderha-lamba/src/yontu.js";

/** Eğri boyunca incelen yuvarlak kabartı */
const yol = (P, n = 4) => boru(yolNokta(P, (P.length - 1) * n).map((p) => [p[0], p[1], p[2], Math.max(0.6, p[3])]));

/** Baş çerçevesi: J kök noktası, yaw (x'ten saat tersine), egim (burun yukarı +), derece */
export function cerceve(J, yaw, egim) {
  const a = yaw * RAD, b = egim * RAD, U = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)], W = [-Math.sin(a), Math.cos(a), 0];
  const V = [-Math.cos(a) * Math.sin(b), -Math.sin(a) * Math.sin(b), Math.cos(b)];
  return {
    U, W, V, J,
    ic: (f) => (x, y, z) => { const p = x - J[0], q = y - J[1], r = z - J[2]; return f(p * U[0] + q * U[1] + r * U[2], p * W[0] + q * W[1], p * V[0] + q * V[1] + r * V[2]); },
    dis: (p) => [0, 1, 2].map((i) => J[i] + p[0] * U[i] + p[1] * W[i] + p[2] * V[i]),
    yon: (p) => [0, 1, 2].map((i) => p[0] * U[i] + p[1] * W[i] + p[2] * V[i]),
  };
}

export const GOZ = { u: 21.5, w: 9.2, v: 15.6, r: 3.6 };
export const BOYNUZ_YERI = { p: [4, 7.4, 20.5], t: [-0.62, 0.36, 0.7], b: [-0.78, 0.1, -0.62] };

/** Duruş: telefonun çevresindeki halka. K yuva yarı genişliği, yF yuvanın ön yüzü (z = 0'da) */
export function durus(S) {
  const K = S.yon === "yatay" ? 46 : 36, yF = -(S.kalin + 15.5), bekci = S.poz === "bekci" && S.yon !== "yatay";
  const bx = K + 3; // yan geçişlerde iç açıklık
  // Düğümler [x, y, r]; merkez yüksekliği 0,78 r: karın düz basar, yanlar 50°'den dik iner
  const yer = (P) => P.map(([x, y, r, z]) => [x, y, z ?? 0.78 * r, r]);
  const kuyruk = yer([[22, 17, 14.8], [K + 5, 13.5, 12.6], [bx + 12, 0, 10], [bx + 11.5, -14, 8.4], [bx + 7, yF - 3, 7.2], [K + 1, yF - 13, 6.1], [K - 1, yF - 23, 4.8], [K + 8, yF - 28, 3.6], [K + 18, yF - 22, 2.4]]);
  const govde = yer([[22, 17, 14.8], [0, 17.5, 14.6], [-20, 17, 15]]);
  const boyun = yer(bekci
    ? [[-20, 17, 15], [-K - 3, 14, 12.6], [-bx - 13, 4, 10.8, 13], [-bx - 17, -7, 9.4, 22], [-bx - 17.5, -11, 8.4, 34], [-bx - 17, -11, 8, 45], [-bx - 17, -12, 8, 52]]
    : [[-20, 17, 15], [-K - 3, 13, 12.6], [-bx - 11, 0, 10.6], [-bx - 11, -14, 9.6], [-bx - 4, yF - 5, 9], [-K + 6, yF - 12, 8.8, 8]]);
  const bas = bekci ? cerceve([-bx - 17, -9.5, 48], -76, -14) : cerceve([-K + 6, yF - 12.5, 0], -26, 0);
  return { K, yF, bekci, kuyruk, govde, boyun, bas };
}

/** Omurga üstündeki konum: en yakın nokta, yay uzunluğu ve çevre açısı (0 = tepe) */
function omurga(P) {
  const n = P.length - 1, L = [0];
  for (let i = 0; i < n; i++) L.push(L[i] + Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1], P[i + 1][2] - P[i][2]));
  return {
    L,
    bul(x, y, z) {
      let en = 1e9, s = 0, r = 1, px = 0, py = 0, pz = 0, tx = 1, ty = 0;
      for (let i = 0; i < n; i++) {
        const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz;
        const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l2, 0, 1), qx = x - a[0] - t * dx, qy = y - a[1] - t * dy, qz = z - a[2] - t * dz, e = Math.hypot(qx, qy, qz) - a[3] - t * (b[3] - a[3]);
        if (e < en) { en = e; s = L[i] + t * (L[i + 1] - L[i]); r = a[3] + t * (b[3] - a[3]); px = qx; py = qy; pz = qz; const l = Math.hypot(dx, dy) || 1; tx = dx / l; ty = dy / l; }
      }
      return { s, r, a: Math.atan2(px * -ty + py * tx, pz) };
    },
  };
}

/** Ejderha: işlem listesi (tabla z = 0) */
export function ejderAlani(S) {
  const D = durus(S), L = [], { K, bas, bekci } = D;
  const ek = (f, k) => L.push(["ek", f, k]), cik = (f, k) => L.push(["cik", f, k]);
  const kuy = yolNokta(D.kuyruk, 40), boy = yolNokta(D.boyun, 34), gov = yolNokta(D.govde, 10);
  const hepsi = [...kuy.slice().reverse(), ...gov.slice(1), ...boy.slice(1)], om = omurga(hepsi), top = om.L[om.L.length - 1];
  ek(boru(hepsi.map((p) => [p[0], p[1], p[2], p[3]])), 0);
  // Omuz ve kalça kasları
  ek(elipsoit([-28, 19, 13], [14, 12.5, 14], [1, -0.25, 0]), 6);
  ek(elipsoit([K - 6, 17, 13], [17, 13, 14.5], [1, -0.3, 0.05]), 6);

  // Pullar: karından uzakta, kuyruğa doğru küçülmeden söner
  const doku = S.pul === "zirh" ? zirhYukseklik(9.5, 8) : S.pul === "tas" ? tasYukseklik(5.2) : pulYukseklik(6.4, 4.6), gen = { pul: 1.25, zirh: 1.6, tas: 1.1 }[S.pul] || 1.2;
  L.push(["sekil", (d, x, y, z) => {
    if (d > 2.5 || d < -2.5 || z < 1) return d;
    const o = om.bul(x, y, z), v = yum((z - 1) / 5) * yum((o.r - 3) / 3) * yum((top - o.s - 3) / 10);
    return v > 0.02 ? d - gen * v * (doku(o.a * o.r * 0.95 + 200, 600 - o.s) - 0.12) : d;
  }, 1.7]);

  // Bacaklar: ön ayak boynun dışında, arka ayak kalçanın önünde
  const ayak = (kok, dirsek, bilek, yon, r) => {
    ek(yol([[...kok, r], [...dirsek, r * 0.86], [...bilek, r * 0.62]]), 4);
    const l = Math.hypot(yon[0], yon[1]), u = [yon[0] / l, yon[1] / l], w = [-u[1], u[0]];
    for (const [a, q] of [[-1, 0.86], [0, 1], [1, 0.86]]) {
      const n = (m, yan, z, R) => [bilek[0] + u[0] * m + w[0] * yan * a, bilek[1] + u[1] * m + w[1] * yan * a, z, R];
      ek(yol([n(-1, 1.6, 2.7, 3.6), n(6 * q, 3.6, 2.3, 3.1), n(10 * q, 4.6, 2, 2.7)]), 1.6);
      ek(yol([n(10 * q, 4.6, 2.2, 2.1), n(13.5 * q, 5, 1.3, 1.6), n(17 * q, 5.2, 0.3, 0.8)]), 0.5); // tırnak
    }
  };
  ayak([-30, 22, 12], [-K - 22, bekci ? 19 : 16, 10], [-K - (bekci ? 34 : 30), bekci ? 6 : 2, 4], [bekci ? -0.35 : -0.12, -1], 8.6);
  ayak([K, 20, 13], [K + 21, 20, 11], [K + 29, 5, 4], [0.1, -1], 9.6);

  // Sırt dikenleri: gövde ortasında kanatların arkasında kalır, uçlara doğru küçülür
  if (S.sirt !== "yok") {
    const yelken = S.sirt === "yelken", ara = yelken ? 8.2 : 9.6, bas0 = 14, son0 = top - (bekci ? 6 : 9);
    let onceki = null;
    for (let s = bas0; s < son0; s += ara) {
      let i = 0;
      while (i < om.L.length - 2 && om.L[i + 1] < s) i++;
      const t = (s - om.L[i]) / (om.L[i + 1] - om.L[i]), a = hepsi[i], b = hepsi[i + 1], p = a.map((v, q) => v + (b[q] - v) * t), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const T = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; // başa doğru
      let N = [-T[0] * T[2], -T[1] * T[2], 1 - T[2] * T[2]]; const ln = Math.hypot(...N); N = N.map((v) => v / ln);
      if (bekci && s > top - 45) { const g = yum((s - top + 45) / 25); N = [N[0] * (1 - g), N[1] * (1 - g) + 0.82 * g, N[2] * (1 - g) + 0.57 * g]; const l2 = Math.hypot(...N); N = N.map((v) => v / l2); } // dik boyunda ense arkada
      const hy = (yelken ? 0.72 : 0.62) * p[3] + 2.4, arka = 0.55, nk = (h, k, r) => [p[0] + N[0] * h - T[0] * k, p[1] + N[1] * h - T[1] * k, p[2] + N[2] * h - T[2] * k, r];
      ek(yol([nk(p[3] - 2.4, -0.6, 0.3 * p[3] + 1), nk(p[3] + hy * 0.45, hy * arka * 0.35, 0.17 * p[3] + 0.8), nk(p[3] + hy, hy * arka, 0.65)], 3), 1.4);
      const tepe = nk(p[3] + hy * 0.72, hy * arka * 0.6, 0), dip = nk(p[3] - 2, 0, 0);
      if (yelken && onceki) { // dikenler arasında ince zar
        const [t0, d0] = onceki, P4 = [d0, t0, tepe, dip];
        ek(zar(P4, 0.85), 0.5);
      }
      onceki = [tepe, dip];
    }
  }
  // Kuyruk ucu: yaprak
  {
    const a = hepsi[0], b = hepsi[3], l = Math.hypot(a[0] - b[0], a[1] - b[1]), u = [(a[0] - b[0]) / l, (a[1] - b[1]) / l, 0], c = [a[0] + u[0] * 5, a[1] + u[1] * 5, 2.2];
    ek((x, y, z) => {
      const p = (x - c[0]) * u[0] + (y - c[1]) * u[1], q = Math.abs(-(x - c[0]) * u[1] + (y - c[1]) * u[0]);
      const en = p < -3 ? 7.4 * yum((p + 9) / 6) : 7.4 * (1 - ((p + 3) / 15)) ;
      return smax(smax((q - en) * 0.8, z - 2.6 - 1.8 * Math.max(0, 1 - q / 3), 1.4), p - 11.5, 1.4);
    }, 1);
  }

  if (bekci) { // baş ayrı basılır: boyun çene düzleminde biter, üstünde geçme mili
    const mil = bas.ic((u, w, v) => Math.max(Math.hypot(u - 2, w) - MIL.r, v - MIL.boy, -v - 6));
    L.push(["kes", bas.ic((u, w, v) => v), 0.4]);
    ek(mil, 0);
  } else basAlani(ek, cik, L, bas, S);
  // Telefon yuvası: kayanın girdiği boşluk
  cik((x, y, z) => Math.max(Math.abs(x) - K - 1.2, y - 1.2, (z < 18 ? D.yF : -S.kalin - 8.5) - 1.2 - y), 0);
  return { L, D, om, kutu: [-K - (bekci ? 52 : 48), D.yF - 40, 0, K + 48, 38, bekci ? 82 : 46] };
}
/** Dört noktalı düzlemsel ince zar (t: yarı kalınlık) */
function zar(P, t) {
  const c = [0, 1, 2].map((i) => (P[0][i] + P[1][i] + P[2][i] + P[3][i]) / 4), a = P[3].map((v, i) => v - P[0][i]).slice(0, 3), b = P[1].map((v, i) => v - P[0][i]).slice(0, 3);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
  const kn = P.map((p, i) => { const q = P[(i + 1) % 4], e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; let m = [e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]]; const u = Math.hypot(...m) || 1; m = m.map((v) => v / u); const y = (c[0] - p[0]) * m[0] + (c[1] - p[1]) * m[1] + (c[2] - p[2]) * m[2] > 0 ? -1 : 1; return [m[0] * y, m[1] * y, m[2] * y, p]; });
  return (x, y, z) => { let d = Math.abs((x - c[0]) * n[0] + (y - c[1]) * n[1] + (z - c[2]) * n[2]) - t; for (const [p, q, r, o] of kn) d = Math.max(d, (x - o[0]) * p + (y - o[1]) * q + (z - o[2]) * r); return d; };
}

/** Bekçinin başı ayrı parça: kendi çerçevesinde, çenesi tablada */
export const MIL = { r: 3.6, boy: 9 };
export function basParcasi(S) {
  const L = [], B = { ic: (f) => f, dis: (p) => p };
  basAlani((f, k) => L.push(["ek", f, k]), (f, k) => L.push(["cik", f, k]), L, B, S);
  L.push(["cik", (u, w, v) => Math.max(Math.hypot(u - 2, w) - MIL.r - 0.2, v - MIL.boy - 0.5), 0]);
  return { L, kutu: [-20, -24, 0, 50, 24, 36] };
}

/** Baş: u ileri, w yana, v yukarı; çene altı v = 0. Boyu ≈ 47 mm */
function basAlani(ek, cik, L, B, S) {
  const U = (f) => B.ic((u, w, v) => f(u, Math.abs(w), v));
  const kafa = boylam({
    u0: -8, u1: 45, uc: 5,
    c: egri([[-8, 10], [6, 11.5], [22, 10.5], [36, 9], [45, 8]]),
    ust: egri([[-8, 7], [2, 11], [12, 12.4], [21, 10], [29, 6.8], [38, 6.4], [45, 4]]),
    alt: egri([[-8, 9], [6, 12.2], [22, 11.2], [36, 9.4], [45, 6]]),
    en: egri([[-8, 7.5], [2, 11.5], [11, 13.4], [21, 11.6], [30, 8.6], [38, 8], [42.5, 6.6], [45, 3.4]]),
    kare: egri([[-8, 0], [20, 0.4], [36, 0.45], [45, 0.2]]),
  });
  ek(U(kafa), 5);
  // Kaş, elmacık, çene dikenleri
  ek(U(yol([[33, 5, 14.6, 1.3], [26, 8.6, 18.4, 2.5], [17, 11.2, 21, 3.1], [8, 13.4, 23.4, 2.5], [0, 16, 26, 0.8]])), 1.8);
  ek(U(yol([[34, 7.6, 8.6, 1.4], [24, 11, 9.4, 2.6], [12, 14, 9.6, 3.4], [0, 16.4, 9.4, 2.5], [-11, 20.6, 9.4, 0.8]])), 2);
  ek(U(yol([[18, 11, 3.4, 2.6], [7, 13.5, 2.6, 3], [-6, 17.6, 1.4, 1]])), 1.8);
  // Burun: delikli kabartılar, sırtta boğumlar
  ek(U(kure([39.5, 4.2, 13], 3.1)), 2);
  cik(U(elipsoit([42.4, 5.4, 13.8], [2.2, 1.2, 1.3], [1, 0.5, 0.4])), 0.4);
  for (let i = 0; i < 4; i++) ek(U(elipsoit([34 - i * 5.6, 0, 15.6 + i * 1.7], [3.4, 2.8 + i * 0.3, 2.3], [1, 0, -0.3])), 0.7);
  // Tepede iki sıra küçük diken
  for (const [u, v, r] of [[12, 23, 2.4], [5, 22.6, 2.2]]) ek(U(yol([[u, 0, v - 2, r], [u - 2.4, 0, v + 2.6, r * 0.55], [u - 5.4, 0, v + 6, 0.6]])), 1);
  // Ağız çizgisi: burundan yanağa kıvrılan oluk, iki köpek dişi
  const agiz = egri([[8, 9.4], [16, 6.6], [26, 5.8], [36, 6.6], [45, 5.6]]);
  L.push(["sekil", B.ic ? (d, x, y, z) => (d > 1.6 || d < -1.8 ? d : d + 1.35 * B.ic((u, w, v) => (u < 9 ? 0 : yum((u - 9) / 5) * Math.exp(-(((v - agiz(u)) / 0.95) ** 2))))(x, y, z)) : null, 1.4, (x, y, z, R) => Math.hypot(x - B.dis([27, 0, 7])[0], y - B.dis([27, 0, 7])[1], z - B.dis([27, 0, 7])[2]) < R + 25]);
  ek(U(yol([[37.5, 6.6, 7.4, 1.5], [37.2, 7.2, 5.2, 1.1], [36.8, 7.3, 3.2, 0.6]])), 0.4);
  ek(U(yol([[30, 7.9, 7, 1.2], [29.6, 8.4, 5, 0.85], [29.2, 8.4, 3.6, 0.6]])), 0.4);
  // Göz: uyuyanda kapalı kapak ve çizgi, bekçide ayrı parça için yuva
  const { u: gu, w: gw, v: gv, r } = GOZ;
  if (S.poz === "uyuyan") {
    ek(U(elipsoit([gu, gw + 0.5, gv - 0.4], [5.6, 4.7, 4.3], [1, -0.3, 0])), 0.5);
    cik(U(yol([[gu + 5.6, gw + 2, gv - 0.6, 0.8], [gu + 1.8, gw + 4.6, gv - 2.3, 1], [gu - 2, gw + 5.4, gv - 2.2, 1], [gu - 5.4, gw + 5, gv + 0.2, 0.8]])), 0.2);
  } else {
    ek(U(kure([gu, gw - 1, gv], r + 1.5)), 1.4);
    cik(U((u, w, v) => { const g = GOZ_YON, x = u - gu, y = w - gw, q = v - gv, e = x * g[0] + y * g[1] + q * g[2], h = Math.sqrt(Math.max(0, x * x + y * y + q * q - e * e)); return Math.max(h - r - 0.2, -1.4 - e); }), 0);
  }
}
/** Gözün baktığı yön (baş çerçevesi, w > 0 yarısı) */
export const GOZ_YON = (() => { const v = [0.42, 0.88, 0.2], l = Math.hypot(...v); return v.map((q) => q / l); })();

// ---------------------------------------------------------------- KANAT
export const KANAT_KOK = { x0: 7, x1: 29, dip: 17 }; // sırttaki yuvaya giren dil
/**
 * Kanat levhası: X dışa, Y yukarı (0 = sırt), Z kabartma (0 tabla). ust: bilek yüksekliği.
 * Döner: (x, y) → [işaretli uzaklık, kalınlık]
 */
export function kanatYuzeyi(tur, ust) {
  const q = ust / 84, B = [21, ust], P = [];
  const uz = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); return [Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t), t]; };
  const cokgen = (x, y, p) => {
    let d = 1e9, ic = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[i], b = p[j], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), e = (x - a[0] - dx * t) ** 2 + (y - a[1] - dy * t) ** 2;
      if (e < d) d = e;
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) ic = !ic;
    }
    return ic ? -Math.sqrt(d) : Math.sqrt(d);
  };
  // Bileğin üstünde kabartma incelir: kanat telefondan dik durduğu için orada öne geçmesin
  const tavan = (y, t) => (y > ust ? Math.max(1.8, Math.min(t, 4.4 - 0.22 * (y - ust))) : t);
  const kokler = [[KANAT_KOK.x0, -KANAT_KOK.dip], [KANAT_KOK.x1, -KANAT_KOK.dip], [KANAT_KOK.x1, 1], [KANAT_KOK.x0, 1]];
  if (tur === "tuylu") {
    // Kol kemiği boyunca dizilmiş, üst üste binen telekler: iki sıra
    const kol = egri([[0, 8], [0.45, 9.5], [0.8, 13], [1, 20]]), kolY = (t) => ust * (0.02 + 0.84 * t), tel = [];
    const N = 9;
    for (let i = 0; i < N; i++) { const t = 0.12 + (0.88 * i) / (N - 1), a = [kol(t), kolY(t)], f = (-24 + 60 * (i / (N - 1)) ** 1.05) * RAD, l = (40 + 34 * Math.sin(Math.PI * Math.min(1, 0.28 + 0.6 * (i / (N - 1))))) * (0.55 + 0.45 * q); tel.push({ a, b: [a[0] + l * Math.cos(f), a[1] + l * Math.sin(f)], r: 7.2, k: 0 }); }
    for (let i = 0; i < 7; i++) { const t = 0.1 + (0.86 * i) / 6, a = [kol(t), kolY(t)], f = (-18 + 58 * (i / 6)) * RAD, l = 27 * (0.6 + 0.4 * q); tel.push({ a, b: [a[0] + l * Math.cos(f), a[1] + l * Math.sin(f)], r: 6.2, k: 1 }); }
    return (x, y) => {
      let d = cokgen(x, y, kokler), t = d < 0 ? 4 : 0;
      tel.forEach((e, i) => {
        const [h, s] = uz(x, y, e.a, e.b), r = e.r * (s < 0.72 ? 0.62 + 0.38 * yum(s / 0.45) : Math.sqrt(Math.max(0, 1 - ((s - 0.72) / 0.3) ** 2))), g = h - r;
        if (g < d) d = g;
        if (g < 0.3) t = Math.max(t, 1.7 + e.k * 1.15 + 0.55 * (i % 2) + 0.55 * yum(-g / 1.6) + 0.7 * Math.max(0, 1 - h / 1.1));
      });
      let kk = 1e9; for (let i = 0; i < 8; i++) { const a = [kol(i / 8), kolY(i / 8)], b = [kol((i + 1) / 8), kolY((i + 1) / 8)]; kk = Math.min(kk, uz(x, y, a, b)[0] - 4.6 + 0.12 * i); }
      if (kk < d) d = kk;
      if (kk < 0) t = Math.max(t, 2.6 + Math.sqrt(Math.max(0, 9 - (kk + 3) ** 2)) * 0.62);
      return [d, tavan(y, clamp(t || 1.8, 1.8, 4.6))];
    };
  }
  if (tur === "kristal") {
    // Keskin camsı parçalar: her biri ortadan sırtlı kesik uçurtma
    const K = [[[8, -2], [19, ust * 1.06], 9.5], [[13, 0], [45, ust * 1.12], 9], [[17, 0], [68, ust * 0.92], 9.5], [[20, -1], [82, ust * 0.62], 9], [[21, -2], [80, ust * 0.27], 8], [[20, -4], [62, ust * 0.03], 6.6]];
    return (x, y) => {
      let d = cokgen(x, y, kokler), t = d < 0 ? 4 : 0;
      for (const [a, b, r] of K) {
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), p = ((x - a[0]) * dx + (y - a[1]) * dy) / l, h = Math.abs(-(x - a[0]) * dy + (y - a[1]) * dx) / l;
        const m = l * 0.62, en = p < m ? r * (0.42 + (0.58 * p) / m) : (r * (l - p)) / (l - m), g = Math.max((h - en) * 0.95, -p - 3);
        if (g < d) d = g;
        if (g < 0.2) t = Math.max(t, 1.8 + Math.min(2.7, Math.max(0, -g) * 0.42));
      }
      return [d, tavan(y, clamp(t || 1.8, 1.8, 4.5))];
    };
  }
  // Yarasa: bilekten açılan dört parmak, aralarında içbükey zar
  const uc = [[60, ust + 10], [86, ust * 0.7], [86, ust * 0.3], [62, -2]], sinir = [[7, -3], [6.5, ust * 0.42], [14, ust * 0.8], [15.5, ust + 3], [B[0] + 4, ust + 5]];
  P.push(...sinir);
  const yay = (a, b, k, n = 9) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = B[0] - 2 - mx, dy = B[1] * 0.45 - my, l = Math.hypot(dx, dy), c = [mx + (dx / l) * k, my + (dy / l) * k]; for (let i = 1; i <= n; i++) { const t = i / n; P.push([(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]]); } };
  yay([B[0] + 4, ust + 5], uc[0], -7, 7);
  yay(uc[0], uc[1], 17); yay(uc[1], uc[2], 16); yay(uc[2], uc[3], 17); yay(uc[3], [29, -4], 10);
  const parmak = uc.map((u, i) => { const b = i === 3 ? [B[0] - 3, ust * 0.62] : [B[0] - 1, ust - 1], c = [(b[0] + u[0]) / 2 + (u[1] - b[1]) * -0.1, (b[1] + u[1]) / 2 + Math.abs(u[0] - b[0]) * 0.12], N = []; for (let k = 0; k <= 10; k++) { const t = k / 10; N.push([(1 - t) ** 2 * b[0] + 2 * t * (1 - t) * c[0] + t * t * u[0], (1 - t) ** 2 * b[1] + 2 * t * (1 - t) * c[1] + t * t * u[1]]); } return N; });
  const kol = [[13, -10], [10.5, ust * 0.4], [17, ust * 0.8], [B[0], ust]], tirnak = [[B[0] - 2, ust], [B[0] - 4, ust + 8], [B[0] - 9, ust + 14]];
  return (x, y) => {
    let d = Math.min(cokgen(x, y, P), cokgen(x, y, kokler)), t = y < 2 && x < 29.5 ? 1.8 + 2.2 * yum((2 - y) / 5) : 1.8;
    for (const N of parmak) for (let i = 0; i < 10; i++) { const [h, s] = uz(x, y, N[i], N[i + 1]), r = 2.7 - 0.17 * (i + s); if (h - r < d) d = h - r; if (h < r + 0.6) t = Math.max(t, 1.8 + 2.5 * Math.sqrt(Math.max(0, 1 - (h / (r + 0.6)) ** 2)) * (1 - 0.05 * i)); }
    for (let i = 0; i < 3; i++) { const [h] = uz(x, y, kol[i], kol[i + 1]), r = 5.2 - 0.4 * i; if (h - r < d) d = h - r; if (h < r) t = Math.max(t, 1.8 + 2.8 * Math.sqrt(1 - (h / r) ** 2)); }
    for (let i = 0; i < 2; i++) { const [h, s] = uz(x, y, tirnak[i], tirnak[i + 1]), r = 2.9 - 1.1 * (i + s); if (h - r < d) d = h - r; if (h < r) t = Math.max(t, 1.8 + 1.9 * Math.sqrt(1 - (h / r) ** 2)); }
    return [d, tavan(y, Math.min(t, 4.5))];
  };
}
