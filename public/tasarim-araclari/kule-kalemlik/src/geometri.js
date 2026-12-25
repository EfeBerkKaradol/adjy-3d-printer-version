/* ==========================================================================
   TAŞ KULE KALEMLİK — geometri (saf hesap; katılar manifold-3d ile)

   Parçalar:
     kule    : taş örgülü kap, kapı evi ve basamaklarıyla tek parça; olduğu
               gibi basılır (dişler ve konsollar 45° açılır, destek yok).
     zemin   : kulenin ve eşyaların oturduğu toprak; kule 2 mm, her eşya
               1,4 mm gömülür, yeri kaymaz.
     eşyalar : kendi renginde, baskı duruşuna yatırılmış küçük parçalar.
     levha   : ahşap tabela ve kabartma harfleri (tek renk değişimi).

   Taş dokusu duvarın çevresinde (s, z) ızgarasında hesaplanır: her taşın
   kendi çıkıntısı, eğimi, köşe kırığı ve pürüzü var.
   Ön yüz −Y. Birim mm, Z yukarı.
   ========================================================================== */
import {
  TAU, RAD, clamp, yumusak, karis, copKur, copSil, tut, onbellek, halkaKati, agdanKati, kutu, pahKutu, donel, prizma, levhaXZ, birlestir, enBuyuk, cubuk,
  sdfKati, yBir, elips, kapsul, kure, rastgele, karma, gur2, harfKati, tablaDiz,
} from "../../_adjy/kati-ortak.js";
export { copSil };

export const BICIMLER = ["yuvarlak", "sekizgen", "burclu"];
export const TASLAR = ["kesme", "moloz", "tugla"];
export const TACLAR = ["mazgal", "duz", "yikik"];
export const ESYALAR = ["yok", "kitap", "iksir", "fener", "fici", "merdiven", "sarmasik", "mantar", "kedi"];
export const SINIR = { cap: [74, 112], boy: [95, 150] };
export const VARSAYILAN = { pay: 0.22 };
const Z0 = 7; // zeminin üstü
const YUVA = 2; // kulenin zemine gömüldüğü derinlik
const ESYA_YUVA = 1.4;
const KAPI = { w: 31, h: 56, on: 8, ac: 17, yay: 20 }; // kapı evi: en, boy, duvardan çıkıntı; açıklık, kemerin başladığı yer

// ---------------------------------------------------------------- DUVAR HATTI
/** Kapalı eğriyi eşit aralıklı M noktaya böler; dışa normaller */
function esitle(p, M) {
  const n = p.length, yol = [0];
  for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; yol.push(yol[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = yol[n], q = [];
  for (let i = 0, k = 0; i < M; i++) {
    const s = (i * L) / M;
    while (yol[k + 1] < s) k++;
    const t = (s - yol[k]) / (yol[k + 1] - yol[k] || 1), a = p[k % n], b = p[(k + 1) % n];
    q.push([karis(a[0], b[0], t), karis(a[1], b[1], t)]);
  }
  const nor = q.map((_, i) => {
    const a = q[(i + M - 1) % M], b = q[(i + 1) % M], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.hypot(dx, dy) || 1;
    return [dy / u, -dx / u];
  });
  return { p: q, n: nor, L, M };
}
/** Kulenin dış hattı; başlangıç arkada (dikiş görünmesin) */
function hat(bicim, R, adim) {
  const N = 1440, r = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const f = (i / N) * TAU;
    if (bicim === "sekizgen") {
      const a = ((f + Math.PI / 8 + TAU) % (Math.PI / 4)) - Math.PI / 8;
      r[i] = Math.min(R / Math.cos(a), R * 1.055);
    } else if (bicim === "burclu") {
      let u = R;
      for (let k = 0; k < 4; k++) {
        const d = f - (45 + 90 * k) * RAD, c = R * 0.97, rt = R * 0.335, q = rt * rt - (c * Math.sin(d)) ** 2;
        if (q > 0 && Math.cos(d) > 0) u = -yBir(-u, -(c * Math.cos(d) + Math.sqrt(q)), R * 0.07);
      }
      r[i] = u;
    } else r[i] = R;
  }
  if (bicim !== "yuvarlak") for (let t = 0; t < 26; t++) {
    let o = r[N - 1];
    const ilk = r[0];
    for (let i = 0; i < N; i++) { const y = (o + 2 * r[i] + (i === N - 1 ? ilk : r[i + 1])) / 4; o = r[i]; r[i] = y; }
  }
  const p = Array.from(r, (q, i) => { const f = (i / N) * TAU + Math.PI / 2; const k = Math.round(((f / TAU) * N)) % N; return [r[k] * Math.cos(f), r[k] * Math.sin(f)]; });
  const boy = p.reduce((t, a, i) => t + Math.hypot(a[0] - p[(i + 1) % N][0], a[1] - p[(i + 1) % N][1]), 0);
  return esitle(p, Math.round(boy / adim));
}
const kaydir = (h, d) => h.p.map((q, i) => [q[0] + h.n[i][0] * d, q[1] + h.n[i][1] * d]);

// ---------------------------------------------------------------- TAŞ DOKUSU
/** (s, z) → yüzeyin duvardan farkı (mm, −derz … +çıkıntı). L: çevre */
function dokuKur(tur, L, H, tohum) {
  const R = rastgele(tohum);
  if (tur === "moloz") {
    const nx = Math.round(L / 11.5), w = L / nx, h = 8.4;
    const nokta = (i, j) => { const k = ((i % nx) + nx) % nx; return [(i + 0.5 + (karma(k, j, 1) - 0.5) * 0.82 + (j & 1 ? 0.5 : 0)) * w, (j + 0.5 + (karma(k, j, 2) - 0.5) * 0.72) * h, k, j]; };
    return (s, z) => {
      s += 0.5 * gur2(s / w * 2, z / 5, 5, nx * 2); z += 0.45 * gur2(s / w * 2, z / 5, 6, nx * 2);
      const i0 = Math.floor(s / w), j0 = Math.floor(z / h);
      let en = 1e9, a = null;
      const l = [];
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const q = nokta(i0 + i, j0 + j), d = (q[0] - s) ** 2 + (1.25 * (q[1] - z)) ** 2;
        l.push(q);
        if (d < en) { en = d; a = q; }
      }
      let u = 1e9;
      for (const b of l) {
        if (b === a) continue;
        const dx = b[0] - a[0], dy = 1.25 * (b[1] - a[1]), D = Math.hypot(dx, dy);
        u = Math.min(u, ((a[0] + b[0]) / 2 - s) * dx / D + 1.25 * ((a[1] + b[1]) / 2 - z) * dy / D);
      }
      const t = clamp((u - 0.5) / 2.3, 0, 1), y = Math.sqrt(1 - (1 - t) ** 2.2);
      return -1.25 + y * (1.25 + 0.75 * (karma(a[2], a[3], 3) - 0.35)) + 0.2 * y * gur2(s / w * 4.5, z / 2.3, 7, nx * 4.5 | 0);
    };
  }
  const tugla = tur === "tugla", sira = [];
  let z = 0, no = 0;
  while (z < H + 12) {
    const h = tugla ? 5.6 : no === 0 ? 9.5 : 6.8 + 3.4 * R(), tas = [];
    if (tugla) {
      const n = Math.round(L / 13.5);
      for (let i = 0; i < n; i++) tas.push(((i + (no & 1) / 2) * L) / n);
    } else {
      let s = R() * 8;
      const bas = s;
      while (s < bas + L - 7) { tas.push(s); s += Math.min(9 + 10 * R(), bas + L - s); if (bas + L - s < 9) break; }
    }
    sira.push({ z, h, tas });
    z += h;
    no++;
  }
  const derz = tugla ? 0.42 : 0.5, der = tugla ? 0.9 : 1.2, nG = Math.round(L / 2.4), nW = Math.round(L / 9);
  let sonS = 0;
  return (s, z) => {
    const s0 = s;
    if (!tugla) { s += 0.45 * gur2((s0 / L) * nW, z / 7, 8, nW); z += 0.4 * gur2((s0 / L) * nW, z / 9, 9, nW); }
    let k = clamp(sonS, 0, sira.length - 1);
    while (k > 0 && z < sira[k].z) k--;
    while (k < sira.length - 1 && z >= sira[k].z + sira[k].h) k++;
    sonS = k;
    const c = sira[k], n = c.tas.length;
    s = ((s % L) + L) % L;
    let i = n - 1;
    for (let q = 0; q < n; q++) if (s < c.tas[q] % L + (c.tas[q] >= L ? L : 0)) { i = q - 1; break; }
    if (i < 0) { i = n - 1; s += L; }
    const a = c.tas[i], b = i + 1 < n ? c.tas[i + 1] : c.tas[0] + L, hw = (b - a) / 2, hh = c.h / 2;
    const x = s - (a + b) / 2, y = z - c.z - hh, no2 = k * 131 + i;
    // Köşesi yuvarlatılmış dikdörtgene uzaklık; her köşenin kırığı ayrı
    const kose = tugla ? 0.8 : 1 + 2.6 * karma(no2, x > 0 ? 1 : 0, y > 0 ? 1 : 2) ** 3;
    const qx = Math.abs(x) - hw + derz + kose, qy = Math.abs(y) - hh + derz + kose;
    const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - kose;
    const t = clamp(-d / (tugla ? 0.9 : 1.7), 0, 1), u = Math.sqrt(1 - (1 - t) ** 2);
    const cik = (tugla ? 0.3 : 0.95) * (karma(no2, 5) - 0.45), eg = tugla ? 0.1 : 0.32;
    return -der + u * (der + cik + eg * (karma(no2, 6) - 0.5) * (2 * x / hw) + eg * (karma(no2, 7) - 0.5) * (2 * y / hh) + (tugla ? 0.1 : 0.22) * gur2((s0 / L) * nG, z / 2.4, 10, nG));
  };
}
/** Hat + yükseklik satırları → dokulu katı. yer(z, i) → duvarın hattan farkı */
function tasDuvar(G, h, satir, yer, doku, dokuSon = 1e9) {
  const H = satir.map((z) => h.p.map((q, i) => {
    const e = z <= 0.01 || z > dokuSon ? 0 : 1;
    const d = yer(z, i) + e * doku((i * h.L) / h.M, z) * yumusak(z / 1.2);
    return [q[0] + h.n[i][0] * d, q[1] + h.n[i][1] * d, z];
  }));
  return halkaKati(G, H);
}
const satirlar = (z0, z1, adim) => { const n = Math.ceil((z1 - z0) / adim); return Array.from({ length: n + 1 }, (_, i) => z0 + ((z1 - z0) * i) / n); };
/** Sivri kemer: yarı açıklık a, yan duvar h'ye kadar; tepe 50°'den dik */
function kemer(a, h, z0 = 0, n = 12) {
  const R = 2.3 * a, m = R - a, son = Math.acos(m / R), p = [[-a, z0], [a, z0]];
  for (let i = 0; i <= n; i++) { const t = (son * i) / n; p.push([R * Math.cos(t) - m, h + R * Math.sin(t)]); }
  for (let i = n - 1; i >= 0; i--) { const t = (son * i) / n; p.push([-(R * Math.cos(t) - m), h + R * Math.sin(t)]); }
  return p;
}
const kemerTepe = (a, h) => h + Math.sqrt((2.3 * a) ** 2 - (1.3 * a) ** 2);

// ---------------------------------------------------------------- KULE
function kuleKur(G, S, h, H) {
  const adim = 0.75, Hk = H - 25; // konsolların başladığı yer
  const tac = S.tac === "yikik" ? 0 : 4.6;
  const doku = dokuKur(S.tas, h.L, H, 7);
  const kn = Math.max(12, Math.round(h.L / 12)), kw = h.L / kn;
  const yer = (z, i) => {
    let d = 3.4 * Math.max(0, 1 - z / 17) ** 2 - 0.8 * (z / H);
    if (tac) {
      // Konsollar: aralarında küçük sivri kemer, her yer 45°
      const x = Math.abs(((((i * h.L) / h.M / kw) % 1) + 1) % 1 - 0.5) * kw;
      const bas = S.tac === "duz" ? Hk + 9 : Hk + 1 + 6.5 * clamp(1 - (kw / 2 - x < kw * 0.24 ? 0 : 1 - ((x / (kw * 0.27)) ** 2)) , 0, 1) * 0 + (x < kw * 0.27 ? 7.2 * Math.sqrt(1 - (x / (kw * 0.27)) ** 2) : 0);
      d += clamp((z - bas) * 0.95, 0, tac);
      if (S.tac === "duz" && z > H - 3.5) d -= 0.9 * (z - H + 3.5) * 0.6;
    }
    return d;
  };
  let m = tasDuvar(G, h, satirlar(0, H, adim), yer, doku);
  // İç boşluk: dış hatla aynı biçimde; üstte 45° ile gezinti payı açılır
  const cs = (d) => G.CS.ofPolygons([kaydir(h, d)], "NonZero");
  const icD = -3.5;
  const oyuk = [];
  const ic = cs(icD);
  let bosluk = ic;
  if (S.bolme === "iki" || S.bolme === "uc") {
    const t = 0.8, dv = [];
    const kol = S.bolme === "iki" ? [0, 180] : [90, 210, 330];
    for (const a of kol) dv.push(G.CS.square([200, 2 * t]).translate([-0.8, -t]).rotate(a));
    for (const q of dv) bosluk = bosluk.subtract(q);
    oyuk.push(ic.extrude(60).translate([0, 0, H - 30]));
  }
  oyuk.push(bosluk.extrude(H).translate([0, 0, 2.4]));
  if (tac) for (let i = 0; i < 8; i++) oyuk.push(cs(icD + 0.45 * (i + 1)).extrude(30).translate([0, 0, H - 12.6 + 0.5 * i]));
  // Mazgal dişleri / yıkık tepe
  if (S.tac === "mazgal") {
    const n = Math.max(8, Math.round(h.L / 21)), w = h.L / n;
    for (let k = 0; k < n; k++) {
      const i = Math.round(((k + 0.5) * w * h.M) / h.L) % h.M, a = Math.atan2(h.n[i][1], h.n[i][0]) / RAD, g = w * 0.44;
      oyuk.push(G.CS.ofPolygons([[[-g / 2, 0], [g / 2, 0], [g / 2, 7.4], [g / 2 + 0.9, 8.4], [g / 2 + 0.9, 12], [-g / 2 - 0.9, 12], [-g / 2 - 0.9, 8.4], [-g / 2, 7.4]]], "NonZero").extrude(24).rotate([90, 0, 90]).translate([-12, 0, H - 8])
        .rotate([0, 0, a]).translate([h.p[i][0], h.p[i][1], 0]));
    }
  } else if (S.tac === "yikik") {
    const n = Math.round(h.L / 7.5);
    for (let k = 0; k < n; k++) {
      const i = Math.round(((k + 0.5) * h.M) / n) % h.M, f = Math.atan2(h.p[i][1], h.p[i][0]);
      // Yıkık sağ önde derinleşir; taş taş basamaklanır
      const de = Math.max(0, Math.cos(f + 0.62)) ** 1.6 * 34 + 9 * karma(k, 3) ** 1.5;
      const zk = Math.max(KAPI.h + 14, H - Math.round(de / 4.3) * 4.3);
      if (zk > H - 1) continue;
      const g = h.L / n + 0.1;
      oyuk.push(kutu(G, -14, 14, -g / 2, g / 2, zk, H + 5).rotate([0, 0, Math.atan2(h.n[i][1], h.n[i][0]) / RAD]).translate([h.p[i][0], h.p[i][1], 0]));
    }
  }
  // Pencereler: içi açık sivri kemer, taş söve
  const pen = [];
  const penZ = Math.min(Hk - 25, S.tac === "yikik" ? H - 62 : 1e9);
  const penYer = S.bicim === "burclu" ? [90] : [-38, 38, 90, 218];
  if (penZ > KAPI.h + 7) penYer.push(-90);
  const on = h.p.reduce((k, q, i) => (q[1] < h.p[k][1] - 1e-6 || (Math.abs(q[1] - h.p[k][1]) < 0.02 && Math.abs(q[0]) < Math.abs(h.p[k][0])) ? i : k), 0);
  const bul = (derece) => { let en = 9, k = 0; h.p.forEach((q, i) => { const d = Math.abs(((Math.atan2(q[1], q[0]) - derece * RAD + 3 * Math.PI) % TAU) - Math.PI); if (d < en) { en = d; k = i; } }); return k; };
  const penH = 9.5;
  if (penZ > KAPI.h - 14) for (const a of penYer) {
    const i = bul(a), don = Math.atan2(h.n[i][1], h.n[i][0]) / RAD + 90;
    const yerles = (q) => q.rotate([0, 0, don]).translate([h.p[i][0], h.p[i][1], penZ]);
    const sove = levhaXZ(G, kemer(5.7, penH, -1.8), 5, -1.5).add(kutu(G, -6.6, 6.6, -2.2, 3, -3.4, -1.4));
    const egik = levhaXZ(G, [[-6.6, -3.4], [6.6, -3.4], [6.6, -6], [-6.6, -6]], 6, -2.4); // denizliğin altı 45°
    pen.push(yerles(sove), yerles(G.M.hull([[-6.6, -2.2, -3.3], [6.6, -2.2, -3.3], [-6.6, 1.5, -3.3], [6.6, 1.5, -3.3], [-6.6, 1.5, -7], [6.6, 1.5, -7]])));
    void egik;
    oyuk.push(yerles(levhaXZ(G, kemer(3.4, penH), 14, -5)));
  }

  // Kapı evi
  const gy = -h.p[on][1]; // duvarın ön yüzü
  const kw2 = KAPI.w / 2, ky = gy + KAPI.on;
  const kose = 1.6, kp = [];
  for (const [x, y, a0] of [[kw2, -gy + 12, 0], [-kw2, -gy + 12, 90], [-kw2, -ky, 180], [kw2, -ky, 270]])
    for (let i = 0; i <= 4; i++) { const a = (a0 + i * 22.5) * RAD; kp.push([x - Math.sign(x) * kose + kose * Math.cos(a), y - Math.sign(y + gy - 1) * kose + kose * Math.sin(a)]); }
  const kh = esitle(kp, Math.round((2 * (KAPI.w + KAPI.on + 12)) / 0.66));
  const kd = dokuKur(S.tas, kh.L, KAPI.h, 23);
  const zt = KAPI.h - 7;
  const ev = tasDuvar(G, kh, satirlar(0, zt, 0.62), (z) => 1.6 * Math.max(0, 1 - z / 10) ** 2, kd).add(G.M.hull([
    ...[-1, 1].flatMap((s) => [[s * (kw2 - 0.6), -ky + 0.6, zt - 1.2], [s * (kw2 + 1), -ky - 0.6, zt], [s * (kw2 + 1), -ky - 0.6, zt + 1.6], [s * (kw2 - 4.4), -ky + 5, zt + 7], [s * (kw2 - 0.6), -gy + 8, zt - 1.2], [s * (kw2 + 1), -gy + 8, zt], [s * (kw2 - 4.4), -gy + 8, zt + 7]])]));
  const ka = KAPI.ac / 2, kt = kemerTepe(ka, KAPI.yay);
  const ekle = [ev, ...pen], kes = [levhaXZ(G, kemer(ka, KAPI.yay, -1), 4.6 + 6, -ky - 6)];
  // Kemer taşları: sövede dikey dizi, kemerde ışınsal kama
  const R = 2.3 * ka, mr = R - ka, son = Math.acos(mr / R);
  const tasla = (pts, y) => { const c = pts.reduce((t, q) => [t[0] + q[0] / pts.length, t[1] + q[1] / pts.length], [0, 0]); const n = [];
    for (const [x, z] of pts) { const u = [x + (c[0] - x) * 0.13, z + (c[1] - z) * 0.13]; n.push([x + (c[0] - x) * 0.03, -ky + 2.4, z + (c[1] - z) * 0.03], [x + (c[0] - x) * 0.03, -y + 0.7, z + (c[1] - z) * 0.03], [u[0], -y, u[1]]); }
    return G.M.hull(n); };
  const kal = 4.3;
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) { const a = (KAPI.yay * k) / 4, b = (KAPI.yay * (k + 1)) / 4, w = kal + (k & 1 ? 0 : 1.3); ekle.push(tasla([[s * ka, a], [s * (ka + w), a], [s * (ka + w), b], [s * ka, b]], ky + 1.2 + (k & 1 ? 0 : 0.35))); }
    for (let k = 0; k < 4; k++) {
      const t0 = (son * k) / 4, t1 = (son * (k + 1)) / 4, q = (t, r) => [s * Math.max(0.01, r * Math.cos(t) - mr), KAPI.yay + r * Math.sin(t)];
      ekle.push(tasla([q(t0, R), q(t0, R + kal), q((t0 + t1) / 2, R + kal), q(t1, R + kal), q(t1, R)], ky + 1.2 + (k & 1 ? 0.35 : 0)));
    }
  }
  ekle.push(tasla([[-2.2, kt - 1.5], [2.2, kt - 1.5], [3.2, kt + 5], [-3.2, kt + 5]], ky + 1.9)); // kilit taşı
  // Tabela yuvası: düz, öne pahlı yastık
  if (S.levha) ekle.push(G.M.hull([[-13, -ky - 1, 44], [13, -ky - 1, 44], [-13, -ky - 1, 52], [13, -ky - 1, 52], [-13, -ky + 2, 41], [13, -ky + 2, 41], [-13, -ky + 6, 54], [13, -ky + 6, 54]]));
  // İki basamak
  for (const [w, d, z] of [[23, 7.5, YUVA + 5.6], [29, 13.5, YUVA + 2.8]]) ekle.push(G.M.hull([[-w / 2 + 1, -ky - d + 1, 0], [w / 2 - 1, -ky - d + 1, 0], [-w / 2, -ky, 0], [w / 2, -ky, 0], [-w / 2, -ky - d + 1.6, z - 0.6], [-w / 2 + 1.6, -ky - d, z - 0.6], [w / 2 - 1.6, -ky - d, z - 0.6], [w / 2, -ky - d + 1.6, z - 0.6],
    [-w / 2 + 0.6, -ky - d + 2, z], [w / 2 - 0.6, -ky - d + 2, z], [-w / 2 + 2, -ky - d + 0.6, z], [w / 2 - 2, -ky - d + 0.6, z], [-w / 2, -ky + 3, z], [w / 2, -ky + 3, z]].map((q) => [q[0], q[1], q[2]])));
  const govde = enBuyuk(birlestir(G, [m, ...ekle]).subtract(birlestir(G, [...oyuk, ...kes])));
  return { m: govde, on, gy, ky, kt, Hk, icD };
}

let kuleSon = null;
function sonKule(G, S, h, H) {
  const im = [S.cap, H, S.bicim, S.tas, S.tac, S.bolme, S.levha].join();
  if (kuleSon?.im !== im) { kuleSon?.K.m.delete(); kuleSon = { im, K: tut(kuleKur(G, S, h, H)) }; }
  return kuleSon.K;
}

// ---------------------------------------------------------------- KAPI KANADI VE LEVHA
/** Ahşap kapı, sırtüstü (yüzü +Z): dikme tahtalar, iki demir kuşak, halka kulp */
function kapiKur(G) {
  const a = KAPI.ac / 2 - 0.3, h = KAPI.yay - 0.2;
  const govde = prizma(G, kemer(a, h, 0.3), 2.2);
  const l = [govde], yarik = [];
  for (const x of [-a / 2, 0, a / 2]) yarik.push(kutu(G, x - 0.35, x + 0.35, -2, 60, 1.5, 4));
  const g = govde.subtract(birlestir(G, yarik)), kus = [];
  for (const z of [6, 21]) {
    kus.push(kutu(G, -a + 0.2, a - 2.6, z - 1.3, z + 1.3, 1.4, 2.9));
    for (const x of [-a + 2, -a / 4, a / 3]) kus.push(G.M.cylinder(1, 0.95, 0.6, 10).translate([x, z, 2.7]));
  }
  const halka = donel(G, [[2.0, 0], [3.4, 0], [3.4, 0.7], [3, 1.3], [2.4, 1.3], [2.0, 0.7]], 24).translate([a - 3.9, 13.5, 2.0]);
  void l;
  return birlestir(G, [g, ...kus, halka]);
}
export const LEVHA = { h: 11.6, t: 2.4, kabart: 0.8, enAz: 36, enCok: 62 };
/** Tabela, sırtüstü: uçları kırık tahta, iki çivi, damar çizgileri */
function levhaKur(G, w) {
  const h = LEVHA.h, p = [[-w / 2 + 1.2, -h / 2], [w / 2 - 0.4, -h / 2 + 0.3], [w / 2 - 1.8, -h / 6], [w / 2, h / 7], [w / 2 - 1.2, h / 2], [-w / 2 + 0.3, h / 2 - 0.4], [-w / 2 + 1.9, h / 5], [-w / 2, -h / 8]];
  let m = prizma(G, p, LEVHA.t - 0.6);
  m = m.add(G.CS.ofPolygons([p], "NonZero").offset(-0.5, "Miter").extrude(0.6).translate([0, 0, LEVHA.t - 0.6]));
  const c = [];
  for (const [x0, x1, y] of [[-w / 2 + 4, -w / 2 + 12, h / 2 - 1.6], [w / 2 - 14, w / 2 - 4, -h / 2 + 1.5]]) c.push(kutu(G, x0, x1, y - 0.2, y + 0.2, LEVHA.t - 0.3, 9));
  m = m.subtract(birlestir(G, c));
  for (const s of [-1, 1]) m = m.add(G.M.cylinder(0.9, 1.1, 0.7, 12).translate([s * (w / 2 - 3.2), 0, LEVHA.t - 0.1]));
  return m;
}

// ---------------------------------------------------------------- ZEMİN
function zeminKur(G, yerler, kuleAyak, ky, doldur, kuleR) {
  const daire = [[0, 0, kuleR + 7], [0, -ky - 9, 19], ...yerler.map((y) => [y.x, y.y, y.r])];
  const f = (x, y) => { let d = 1e9; for (const c of daire) d = yBir(d, Math.hypot(x - c[0], y - c[1]) - c[2], 20); return d; };
  const M = 420, R = [];
  for (let i = 0; i < M; i++) {
    const a = (i / M) * TAU, c = Math.cos(a), s = Math.sin(a);
    let r = 170;
    for (let k = 0; k < 60; k++) { const d = f(r * c, r * s); if (d < 0.05) break; r -= d * 0.8; }
    R.push(r);
  }
  const nG = 96, H = [];
  // Yan yüz: üst üste iki kaya sırası; altı hafif içeride
  const L = R.reduce((t, r) => t + (r * TAU) / M, 0), doku = dokuKur("moloz", L, Z0, 31);
  const halka = (z, icer, k) => R.map((r, i) => {
    const a = (i / M) * TAU, d = r - icer + k * doku((i * L) / M, z * 1.25 + 1);
    return [d * Math.cos(a), d * Math.sin(a), z];
  });
  H.push(halka(0, 1.6, 0), halka(0.6, 0.9, 0.3));
  for (let z = 1.2; z <= Z0 - 1.6; z += 0.6) H.push(halka(z, 0.2 + 0.05 * z, 1));
  // Üst yüz: yosun kümeleri ve kapıya giden taş yol
  const yol = (x, y) => clamp((11.5 + 1.2 * gur2(y / 6, 2, 41) - Math.abs(x - 2.2 * Math.sin(y / 14))) / 1.2, 0, 1) * clamp((-ky - 8 - y) / 1.5, 0, 1);
  const vor = (x, y, w, t) => {
    const i0 = Math.floor(x / w), j0 = Math.floor(y / w);
    let a = 1e9, b = 1e9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const u = (i0 + i + 0.15 + 0.7 * karma(i0 + i, j0 + j, t)) * w, v = (j0 + j + 0.15 + 0.7 * karma(i0 + i, j0 + j, t + 1)) * w, d = Math.hypot(x - u, y - v);
      if (d < a) { b = a; a = d; id = karma(i0 + i, j0 + j, t + 2); } else if (d < b) b = d;
    }
    return [b - a, id];
  };
  const ust = (x, y) => {
    const p = yol(x, y);
    let z = Z0 - 0.35 + 0.5 * gur2(x / 17, y / 17, 44);
    if (p < 1) { const [d, id] = vor(x, y, 3.1, 45); z = karis(z + 0.25 + 0.85 * Math.sqrt(clamp(d / 2.2, 0, 1)) * (0.45 + 0.75 * id), z, p); }
    if (p > 0) { const [d, id] = vor(x, y, 6.4, 48); z = karis(z, Z0 - 0.7 + (1.0 + 0.5 * id) * Math.sqrt(clamp((d - 0.55) / 1.9, 0, 1)), p); }
    return z;
  };
  const son = H[H.length - 1], n2 = 105;
  for (let k = 1; k <= n2; k++) {
    const t = k / n2, e = 1 - t;
    H.push(R.map((r, i) => {
      const a = (i / M) * TAU, d = karis(Math.hypot(son[i][0], son[i][1]), 1, t), x = d * Math.cos(a), y = d * Math.sin(a), ic = r - d;
      return [x, y, karis(Z0 - 1.6, ust(x, y), Math.sqrt(1 - (1 - clamp((ic - 0.4) / 2.4, 0, 1)) ** 2))];
    }));
    void e;
  }
  void nG;
  let m = halkaKati(G, H);
  // Kulenin altı görünmez: içi boşaltılır, üstü 45° çatı yerine yuva tabanı
  m = m.subtract(kuleAyak.extrude(20).translate([0, 0, Z0 - YUVA]));
  if (doldur.length) m = m.subtract(birlestir(G, doldur));
  return m;
}

// ---------------------------------------------------------------- EŞYALAR
/* Her eşya kendi yerinde: −Y dışa (öne), +Y kuleye, z = 0 zeminin yuvası.
   Parça: { g: renk grubu, m: yerindeki katı, y: baskı duruşuna çeviren işlev } */
const duz = (m) => m;
function kitapKur(G) {
  const l = [];
  let z = 0;
  for (const [w, d, h, a, g, k] of [[31, 23, 8.2, -9, "vurgu", 0], [27, 20, 7, 11, "vurgu2", 1], [23, 16.5, 6, -4, "ahsap", 2]]) {
    const t = 1.3, r = h / 2;
    // Kapak: sırtı yuvarlak U; dik basılır. Sırt solda (−X)
    const p = [];
    for (const [x, zz] of [[1.9, 1], [1.1, 0.97], [0.45, 0.86], [0, 0.6], [0, -0.6], [0.45, -0.86], [1.1, -0.97], [1.9, -1]]) p.push([-w / 2 + x, h / 2 + r * zz]);
    p.push([w / 2, 0], [w / 2, t], [-w / 2 + 3, t], [-w / 2 + 3, h - t], [w / 2, h - t], [w / 2, h]);
    let kap = levhaXZ(G, p, d, -d / 2);
    const oluk = [], ds = G.CS.ofPolygons([p.slice(0, 8).concat([[-w / 2 + 12, 0], [-w / 2 + 12, h]])], "NonZero");
    const cevre = ds.subtract(ds.offset(-0.5, "Miter")).intersect(G.CS.ofPolygons([[[-w, -1], [-w / 2 + 3, -1], [-w / 2 + 3, h + 1], [-w, h + 1]]], "NonZero"));
    for (const y of [-0.36, -0.12, 0.12, 0.36]) for (const u of [-0.9, 0.9]) oluk.push(cevre.extrude(0.7).rotate([90, 0, 0]).translate([0, y * d + u + 0.35, 0]));
    kap = kap.subtract(birlestir(G, oluk));
    // Üst kapakta çerçeve ve baklava
    const sus = G.CS.ofPolygons([[[-w / 2 + 5, -d / 2 + 1.8], [w / 2 - 1.8, -d / 2 + 1.8], [w / 2 - 1.8, d / 2 - 1.8], [-w / 2 + 5, d / 2 - 1.8]]], "NonZero");
    const cer = sus.subtract(sus.offset(-0.7)).extrude(1).translate([0, 0, h - 0.45]);
    const bk = prizma(G, [[1.6 - 3.6, 0], [1.6, -3.6], [1.6 + 3.6, 0], [1.6, 3.6]], 1, h - 0.45);
    if (k === 2) kap = kap.subtract(cer).subtract(bk);
    const S = kutu(G, -w / 2 + 3.15, w / 2 - 1.1, -d / 2 + 1.1, d / 2 - 1.1, t + 0.1, h - t - 0.1), cz = [];
    for (let q = t + 0.9; q < h - t - 0.5; q += 0.8) for (const [x0, x1, y0, y1] of [[-w, w, -d / 2, -d / 2 + 1.35], [-w, w, d / 2 - 1.35, d / 2], [w / 2 - 1.35, w, -d, d]]) cz.push(kutu(G, x0, x1, y0, y1, q - 0.2, q));
    const sayfa = S.subtract(birlestir(G, cz));
    const yer = (m) => m.rotate([0, 0, a]).translate([k === 1 ? 1 : 0, k * 0.8 - 1, z]);
    l.push({ g, m: yer(kap), y: (m) => m.translate([0, 0, -z]).rotate([0, 0, -a]).rotate([0, -90, 0]) });
    l.push({ g: "krem", m: yer(sayfa), y: duz });
    z += h;
  }
  return { p: l, r: 20 };
}
function iksirKur(G) {
  const l = [], N = 48;
  const sise = (x, y, g, prof, agiz, mantar, etiket) => {
    const ust = prof[prof.length - 1][1];
    let m = donel(G, [[0, 0], ...prof, [0, ust]], N).subtract(G.M.cylinder(4, agiz, agiz, 24).translate([0, 0, ust - 3.2]));
    if (etiket) m = etiket(m);
    l.push({ g, m: m.translate([x, y, 0]), y: duz });
    const c = donel(G, [[0, 0], [agiz - 0.3, 0], [agiz - 0.15, 3.1], [agiz + 0.7, 3.4], [agiz + 0.9, 5.6], [agiz + 0.4, 6.2], [0, 6.2]], 24).translate([x, y, ust - 3.1]);
    l.push({ g: mantar, m: c, y: duz });
  };
  const yuv = (r, z0, z1, n = 14) => { const p = [], c = (z0 + z1) / 2; const a0 = Math.asin((z0 - c) / r), a1 = Math.asin((z1 - c) / r); for (let i = 0; i <= n; i++) { const a = karis(a0, a1, i / n); p.push([r * Math.cos(a), c + r * Math.sin(a)]); } return p; };
  // Yuvarlak karınlı: göbeğinde halka
  const kar = 9.6, dip = 6.8;
  const karin = yuv(kar, 0, 2 * dip);
  sise(-6.6, 2.4, "vurgu", [...karin.slice(0, -2), [5, 2 * dip + 0.8], [3.4, 2 * dip + 2.6], [3.2, 2 * dip + 6.6], [4.3, 2 * dip + 7.7], [4.3, 2 * dip + 9.4]], 2.3, "ahsap",
    (m) => m.add(donel(G, [[kar - 1, dip - 1.6], [kar + 0.1, dip - 1.6], [kar + 0.55, dip - 1.1], [kar + 0.55, dip + 1.1], [kar + 0.1, dip + 1.6], [kar - 1, dip + 1.6]], N)));
  // Konik: yatay ölçü çizgileri
  sise(10.2, 1.8, "vurgu2", [[7.2, 0], [8, 0.9], [8, 2.6], [3.2, 14.6], [3.0, 19], [4, 20], [4, 21.6]], 2.2, "ahsap", (m) => {
    const c = [];
    for (const z of [5, 7.4, 9.8]) c.push(donel(G, [[8.0 - (z - 2.6) * 0.4 - 0.45, z - 0.3], [20, z - 0.3], [20, z + 0.3], [8.0 - (z - 2.6) * 0.4 - 0.45, z + 0.3]], N).intersect(kutu(G, -4, 20, -20, 0, 0, 40)));
    return m.subtract(birlestir(G, c));
  });
  // Küçük tüp, önde
  sise(1.6, -9.6, "vurgu2", [[3.6, 0], [4.2, 0.7], [4.2, 8.2], [2.6, 10.4], [2.6, 11.6], [3.4, 12.4], [3.4, 13.6]], 1.8, "ahsap");
  return { p: l, r: 19 };
}
function fenerKur(G, ayna = 1) {
  // Direk ve kol: yatık basılan 6 mm'lik kereste
  const t = 6, y0 = -t / 2;
  const direk = levhaXZ(G, [[-3.2, 0], [3.2, 0], [2.7, 58], [0, 60.5], [-2.7, 58]], t, y0);
  const kol = levhaXZ(G, [[-4.6, 47.6], [21, 47.6], [22.4, 49.8], [21, 52], [-4.6, 52]], t - 1.4, y0 + 1.4);
  const pay = levhaXZ(G, [[2.4, 33.5], [4.4, 33.5], [17, 47.8], [12.6, 47.8], [2.4, 37.4]], t - 2.4, y0 + 2.4);
  const kaz = [];
  for (const [x, a, b] of [[-1.1, 6, 26], [0.9, 14, 44], [-0.6, 34, 55]]) for (const s of [y0, -y0]) kaz.push(kutu(G, x - 0.2, x + 0.2, s - 0.4, s + 0.4, a, b));
  const agac = birlestir(G, [direk, kol, pay]).subtract(birlestir(G, kaz)).subtract(kutu(G, 14.6, 17.4, -9, 9, 50.6, 60));
  // Fener: kolun ucunda asılı; altıgen kafes, içinde ışık
  const x = 16, zu = 45.4, H = 17, alt = zu - H;
  const altg = (r, h, z, r2 = r) => G.M.cylinder(h, r, r2, 6).translate([0, 0, z]);
  let kaf = altg(6.4, 1.6, 0).add(altg(5.4, 8.8, 1.5)).add(altg(6.6, 3.6, 10.2, 2.4)).add(altg(2.4, 1.6, 13.7, 1.8));
  // Işığın yuvası alttan açık; tavanı 45°
  kaf = kaf.subtract(G.M.cylinder(10.4, 3.7, 3.7, 32).translate([0, 0, -0.1])).subtract(G.M.cylinder(3.4, 3.7, 0.2, 32).translate([0, 0, 10.2]));
  const cam = [];
  for (let k = 0; k < 6; k++) cam.push(G.M.hull([[-1.75, -9, 2.6], [1.75, -9, 2.6], [-1.75, -9, 7.4], [1.75, -9, 7.4], [0, -9, 9.4], [-1.75, 0, 2.6], [1.75, 0, 2.6], [-1.75, 0, 7.4], [1.75, 0, 7.4], [0, 0, 9.4]]).rotate([0, 0, 30 + 60 * k]));
  kaf = kaf.subtract(birlestir(G, cam));
  // Askı: koldaki çentiğe oturan kulp (yatık basılmaz: 45° üçgen)
  const kulp = levhaXZ(G, [[-1.6, 14.6], [1.6, 14.6], [3.9, 17.4], [3.9, 24.6], [-3.9, 24.6], [-3.9, 17.4]], 2.4, -1.2);
  void kulp;
  const tel = levhaXZ(G, [[-1.3, 14.6], [1.3, 14.6], [1.3, 23.6], [-1.3, 23.6]], 2.6, -1.3);
  const govde = kaf.add(tel);
  const isik = donel(G, [[0, 0], [3.5, 0], [3.5, 9.6], [0.5, 12.6], [0, 12.6]], 32);
  const yer = (m) => m.translate([x, 0, alt]);
  const E = {
    p: [
      { g: "ahsap", m: agac.subtract(kutu(G, x - 1.55, x + 1.55, -1.55, 1.55, 40, 60)), y: (m) => m.rotate([-90, 0, 0]) },
      { g: "ahsap", m: yer(govde), y: duz },
      { g: "vurgu2", m: yer(isik), y: duz },
    ],
    // Direk yerin solunda, kol sağa uzanır
    kay: [-8, 2], r: 15,
  };
  if (ayna < 0) { E.kay[0] = 8; for (const p of E.p) p.m = p.m.mirror([1, 0, 0]); }
  return E;
}
function ficiKur(G) {
  const H = 29, n = 14, M = 168, sat = satirlar(0, H, 0.6);
  const r = (z) => 9.6 + 3.4 * Math.sin((Math.PI * (z + 1)) / (H + 2)) ** 0.9;
  const dis = halkaKati(G, sat.map((z) => Array.from({ length: M }, (_, i) => {
    const a = (i / M) * TAU, k = Math.abs(((i * n) / M) % 1 - 0.5) * 2, d = r(z) - 0.75 * clamp((k - 0.82) / 0.12, 0, 1) + 0.12 * gur2(i / 3, z / 9, 3);
    return [d * Math.cos(a), d * Math.sin(a), z];
  })));
  const cem = [];
  for (const [a, b] of [[2.2, 5], [9, 11.4], [H - 11.4, H - 9], [H - 5, H - 2.2]]) cem.push(donel(G, [[5, a], [r(a) + 0.05, a], [r(a + 0.6) + 0.7, a + 0.7], [r(b - 0.6) + 0.7, b - 0.6], [r(b) + 0.05, b], [5, b]], 72));
  const m = birlestir(G, [dis, ...cem]).subtract(donel(G, [[0, 2], [7.4, 2], [10.6, H * 0.5], [8.2, H - 1.6], [8.2, H + 1], [0, H + 1]], 64));
  return { p: [{ g: "ahsap", m, y: duz }], r: 16 };
}
function merdivenKur(G, L, egim) {
  const w = 7.4, l = [];
  for (const s of [-1, 1]) l.push(G.M.hull([[s * w - 1.6, -1.7, 0], [s * w + 1.6, -1.7, 0], [s * w - 1.6, 1.7, 0], [s * w + 1.6, 1.7, 0], [s * (w - 1.2) - 1.4, -1.5, L], [s * (w - 1.2) + 1.4, -1.5, L], [s * (w - 1.2) - 1.4, 1.5, L], [s * (w - 1.2) + 1.4, 1.5, L]]));
  const n = Math.max(4, Math.round((L - 10) / 9.4));
  for (let k = 0; k < n; k++) {
    const z = 8 + ((L - 14) * k) / (n - 1), u = w + 2.4 - (1.2 * z) / L;
    l.push(kutu(G, -u, u, -1.3, 1.1, -1.3, 1.3).rotate([0, (karma(k, 9) - 0.5) * 7, 0]).translate([0, 0, z]));
  }
  const m = birlestir(G, l);
  return { m: m.rotate([-egim, 0, 0]), y: (q) => q.rotate([egim, 0, 0]).rotate([90, 0, 0]) };
}
function mantarKur(G) {
  const l = [], tek = (x, y, h, R, egik) => {
    const sap = donel(G, [[0, 0], [R * 0.42, 0], [R * 0.36, h * 0.3], [R * 0.27, h * 0.75], [R * 0.27, h], [1.7, h], [1.7, h + 2.6], [0, h + 2.6]], 32);
    const p = [[0, 0], [R * 0.86, 0], [R, 1.1]];
    for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 0.5; p.push([R * Math.cos(a) ** 0.85, 1.1 + R * 0.74 * Math.sin(a)]); }
    let sap2 = donel(G, p, 56);
    const b = [];
    for (let i = 0; i < 9; i++) {
      const f = i * 2.4 + R, v = i === 0 ? 0.12 : 0.35 + 0.42 * (i % 2) + 0.1 * karma(i, 4), rr = R * Math.sin(v * 1.45), zz = 1.1 + R * 0.74 * Math.cos(v * 1.45);
      b.push(G.M.sphere(R * (0.12 + 0.07 * karma(i, 5)), 18).translate([rr * Math.cos(f), rr * Math.sin(f), zz]));
    }
    sap2 = birlestir(G, [sap2, ...b]).subtract(G.M.cylinder(3.2, 1.95, 1.95, 24).translate([0, 0, -0.2])).trimByPlane([0, 0, 1], 0);
    const yer = (m) => m.rotate([egik, 0, 0]).translate([x, y, 0]);
    void yer;
    l.push({ g: "krem", m: sap.translate([x, y, 0]), y: duz }, { g: "vurgu", m: sap2.translate([x, y, h]), y: duz });
  };
  tek(-5.6, 3.4, 17, 9.8); tek(8.2, 4.6, 10, 7.4); tek(3.4, -8.2, 6, 5.4);
  return { p: l, r: 19 };
}
function kediKur(G) {
  // Oturan kedi: kuyruğu ön patilerine dolanmış
  const kuy = [[1, 9.5, 2.3], [8.5, 8.6, 2.2], [12.2, 2.2, 2.2], [10.2, -4.6, 2.1], [4.8, -8.3, 1.9]];
  const f = (x, y, z) => {
    const ax = Math.abs(x);
    let d = kapsul(x, y, z, [0, 3.4, 6.6], [0, 0.4, 17.5], 8.1, 5.0);
    d = yBir(d, elips(ax, y, z, 6.1, 1.0, 5.2, 4.3, 7.4, 5.6), 2.4);
    d = yBir(d, kapsul(ax, y, z, [2.7, -5.4, 1.7], [2.5, -2.6, 14.5], 1.9, 2.7), 1.5);
    d = yBir(d, elips(ax, y, z, 2.8, -6.7, 1.5, 2.0, 2.6, 1.7), 0.8);
    for (let i = 0; i < 4; i++) d = yBir(d, kapsul(x, y, z, kuy[i], kuy[i + 1], 2.3 - 0.12 * i, 2.18 - 0.12 * i), 0.9);
    // Baş: yanakları geniş, alnı düz
    let b = elips(x, y, z, 0, -2.2, 23.4, 6.5, 5.3, 5.1);
    b = yBir(b, elips(ax, y, z, 3.1, -4.2, 21.7, 3.1, 3.2, 2.7), 2);
    b = yBir(b, elips(x, y, z, 0, -6.8, 21.5, 2.1, 1.5, 1.4), 1.2);
    b = yBir(b, kapsul(ax, y, z, [4.0, -1.6, 26.2], [5.3, -1.3, 31.4], 2.5, 0.5), 0.9);
    d = yBir(d, b, 1.8);
    return -d;
  };
  let m = sdfKati(G, f, [[-13, -12, -1], [16, 14, 34]], 0.72).trimByPlane([0, 0, 1], 0.5).translate([0, 0, -0.5]);
  const c = [];
  for (const s of [-1, 1]) {
    // Kapalı göz: aşağı bakan yay
    for (let k = 0; k < 6; k++) { const a = (200 + 28 * k) * RAD, b = (200 + 28 * (k + 1)) * RAD, q = (t) => [s * 3.05 + 1.55 * Math.cos(t), -7.2, 23.6 + 1.25 * Math.sin(t)]; c.push(cubuk(G, q(a), q(b), 0.42, 0.42, 10).scale([1, 2.2, 1]).translate([0, 9.4, 0])); }
    c.push(G.M.hull([[s * 4.5, -4.4, 26.4], [s * 5.9, -4.4, 26.6], [s * 5.25, -4.4, 29.4], [s * 4.6, -2.1, 26.6], [s * 5.6, -2.1, 26.8], [s * 5.2, -2.1, 28.8]])); // kulak içi
  }
  m = m.subtract(birlestir(G, c));
  m = m.add(G.M.hull([[-0.8, -8.0, 22.3], [0.8, -8.0, 22.3], [0, -8.2, 21.3], [-0.6, -6.5, 22.6], [0.6, -6.5, 22.6], [0, -6.5, 21]]));
  return { p: [{ g: "vurgu2", m, y: duz }], r: 18 };
}
/** Sarmaşık: kulenin duvarına uyan dallar ve yapraklar; dik basılır */
function sarmasikKur(G, h, i0, zUst, yer, tohum) {
  const R = rastgele(tohum), l = [], nk = (u, z, d) => {
    const s = i0 + (u * h.M) / h.L, k = Math.floor(s), t = s - k, a = ((k % h.M) + h.M) % h.M, b = (a + 1) % h.M;
    const n = [karis(h.n[a][0], h.n[b][0], t), karis(h.n[a][1], h.n[b][1], t)], e = yer(z, a) + d;
    return { p: [karis(h.p[a][0], h.p[b][0], t) + n[0] * e, karis(h.p[a][1], h.p[b][1], t) + n[1] * e, z], n };
  };
  const yaprak = (u, z, b, don) => {
    // Üç dilimli sarmaşık yaprağı, ucu aşağıda; orta damardan hafif katlı
    const yari = [[0, -1.1], [0.42, -0.42], [1.0, -0.12], [0.86, 0.34], [0.42, 0.66], [0, 0.5]].map(([x, y]) => [x * b, y * b]);
    const { p, n } = nk(u, z, 1.75);
    const sag = levhaXZ(G, yari, 1.5, -0.75), sol = levhaXZ(G, yari.map(([x, y]) => [-x, y]).reverse(), 1.5, -0.75);
    const m = sag.rotate([0, 0, 15]).add(sol.rotate([0, 0, -15])).subtract(kutu(G, -0.25, 0.25, -2, -0.35, -0.75 * b, b));
    l.push(m.rotate([0, don, 0]).rotate([0, 0, Math.atan2(n[1], n[0]) / RAD + 90]).translate(p));
  };
  const dal = (f, z0, z1, r0, r1) => {
    let o = null;
    for (let z = z0; ; z = Math.min(z1, z + 2.6)) { const q = nk(f(z), z, 0.7 + r0).p; if (o) l.push(cubuk(G, o, q, karis(r0, r1, (z - z0) / (z1 - z0)), karis(r0, r1, (z - z0) / (z1 - z0)) * 0.98, 12)); o = q; if (z >= z1) break; }
  };
  const ana = (z) => 3.4 * Math.sin(z / 10) * Math.min(1, z / 14);
  dal(ana, 0, zUst, 1.9, 1.0);
  const kollar = [[4, 1, 21], [8, -1, 22], [zUst * 0.3, 1, 18], [zUst * 0.4, -1, 17], [zUst * 0.58, 1, 13], [zUst * 0.68, -1, 9]];
  for (const [z0, y, g] of kollar) {
    const z1 = Math.min(zUst - 3, z0 + g * 1.5);
    if (z1 < z0 + 8) continue;
    const f = (z) => ana(z0) + y * g * ((z - z0) / (g * 1.5)) ** 0.92;
    dal(f, z0, z1, 1.15, 0.9);
    for (let z = z0 + 9, k = 0; z <= z1 + 1; z += 7, k++) yaprak(f(z) + (k & 1 ? -2 : 2), z + 1.6, 4.2 + 1.2 * R(), y * (4 + 22 * R()));
  }
  let y = 1;
  for (let z = 12; z <= zUst; z += 8.2, y = -y) yaprak(ana(z) + y * 2, z + 1.8, karis(6, 4.2, z / zUst) + 0.8 * R(), y * (4 + 20 * R()));
  // Dibinde küçük öbek: ayağı genişler, dik baskıda tutunur
  const d = nk(0, 0, 2.6).p;
  const obek = [];
  for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 1.6 * Math.sqrt(k); const q = nk(r * Math.cos(a) * 1.5, 0, 2.4 + Math.abs(r * Math.sin(a)) * 0.8).p; const b = 3.3 - 0.1 * k; obek.push(donel(G, [[0, 0], [b * 0.92, 0], [b, 1.2], [b * 0.72, 3.4 + (k % 3)], [b * 0.2, 4.8 + (k % 3)], [0, 4.9 + (k % 3)]], 9).rotate([0, 0, k * 33]).translate([q[0], q[1], 0])); }
  void d;
  return birlestir(G, [...l, ...obek]).trimByPlane([0, 0, 1], 0);
}

// ---------------------------------------------------------------- HEPSİ
export const YERLER = [-52, -128, -4, -176, 90]; // sağ ön, sol ön, sağ, sol, arka (derece)
/**
 * S { cap, boy, bicim, tas, tac, bolme, esya: [5], levhaW (0 = isimsiz) }, yazi: dış hatlar.
 * Döner: parcalar [{ ad, grup, m (yerinde), b (baskı duruşunda) }], ölçüler.
 */
export function kuleKalemlik(G, S, A = VARSAYILAN, yazi = null) {
  copKur(G);
  const R = S.cap / 2, H = S.boy, h = hat(S.bicim, R - 0.6, 0.75);
  const K = sonKule(G, { ...S, levha: !!S.levhaW }, h, H);
  const yerFn = (z) => 3.4 * Math.max(0, 1 - z / 17) ** 2 - 0.8 * (z / H);
  const kuleZ = Z0 - YUVA;
  const parca = [], doldur = [], yerler = [];
  const ekle = (ad, grup, m, y, ac = [0, 0, 0]) => parca.push({ ad, grup, m, y, ac });
  ekle("kule", "tas", K.m.translate([0, 0, kuleZ]), (m) => m.translate([0, 0, -kuleZ]), [0, 0, 34]);

  // Kapı ve tabela
  const kapi = onbellek("kapi", () => ({ m: kapiKur(G) })).m;
  const dik = (m, y, z) => m.rotate([90, 0, 0]).translate([0, y, z]);
  ekle("kapi", "ahsap", dik(kapi, -K.ky + 4.55, kuleZ), (m) => m.translate([0, K.ky - 4.55, -kuleZ]).rotate([-90, 0, 0]), [0, -34, 34]);
  // Kapı eşiğe oturur: basamağın üstünden yukarısı görünür
  if (S.levhaW) {
    const y = -K.ky - 1.02, z = kuleZ + 47.6, geri = (m) => m.translate([0, -y, -z]).rotate([-90, 0, 0]);
    ekle("levha", "tabela", dik(levhaKur(G, S.levhaW), y, z), geri, [0, -34, 40]);
    if (yazi?.length) ekle("harf", "yazi", dik(harfKati(G, yazi, LEVHA.kabart + 0.01, LEVHA.t - 0.01), y, z), geri, [0, -34, 40]);
  }

  // Eşyalar
  const zb = Z0 - ESYA_YUVA;
  S.esya.forEach((tur, no) => {
    if (!tur || tur === "yok") return;
    let a = YERLER[no] * RAD;
    const yon = [Math.cos(a), Math.sin(a)], yan = [-yon[1], yon[0]];
    // Eşyanın genişliğinde duvarın en çok çıktığı yer (ayaktaki genişleme dâhil)
    const dis = (yari) => h.p.reduce((t, q, i) => { const u = q[0] * yon[0] + q[1] * yon[1], v = q[0] * yan[0] + q[1] * yan[1]; return Math.abs(v) < yari && u > 0 ? Math.max(t, u + 3.6 * Math.max(0, h.n[i][0] * yon[0] + h.n[i][1] * yon[1])) : t; }, 0);
    const don = YERLER[no] + 90; // yerel −Y dışa
    const koy = (E, uz) => {
      const [kx, ky] = E.kay || [0, 0], c = Math.cos(don * RAD), s = Math.sin(don * RAD);
      const yx = yon[0] * uz, yy = yon[1] * uz;
      const yerles = (m) => m.translate([kx, ky, 0]).rotate([0, 0, don]).translate([yx, yy, zb]);
      const geri = (m) => m.translate([-yx, -yy, -zb]).rotate([0, 0, -don]).translate([-kx, -ky, 0]);
      E.p.forEach((p, i) => ekle(`${tur}-${no + 1}-${i + 1}`, p.g, yerles(p.m), (m) => p.y(geri(m)), [yon[0] * 30, yon[1] * 30, 8 + 7 * i]));
      for (const p of E.p) for (const z of [0.05, 0.7, ESYA_YUVA]) { const q = p.m.slice(z); if (q.area() > 0.5) doldur.push(yerles(q.offset(A.pay, "Round").extrude(20))); }
      const kX = kx + (E.orta || 0);
      yerler.push({ x: yx + kX * c * 0.4, y: yy + kX * s * 0.4, r: E.r, no });
    };
    if (tur === "sarmasik") {
      let i0 = 0, en = 9;
      h.p.forEach((q, i) => { const d = Math.abs(((Math.atan2(q[1], q[0]) - a + 3 * Math.PI) % TAU) - Math.PI); if (d < en) { en = d; i0 = i; } });
      const zu = Math.min(H * 0.8, K.Hk - 3);
      let m = sarmasikKur(G, h, i0, zu, (z) => yerFn(Math.max(0, z - YUVA + ESYA_YUVA)), 11 + no).translate([0, 0, zb]).subtract(K.m.translate([yon[0] * 0.25, yon[1] * 0.25, kuleZ]));
      m = enBuyuk(m);
      ekle(`sarmasik-${no + 1}-1`, "yesil", m, (q) => q.translate([0, 0, -zb]), [yon[0] * 26, yon[1] * 26, 20]);
      doldur.push(m.slice(zb + 0.1).add(m.slice(Z0 - 0.1)).offset(A.pay, "Round").extrude(20).translate([0, 0, zb]));
      yerler.push({ x: yon[0] * (R - 2), y: yon[1] * (R - 2), r: 17, no });
      return;
    }
    if (tur === "merdiven") {
      const egim = 13, L = Math.min(76, (K.Hk - 4) / Math.cos(egim * RAD)), d = dis(9), M = merdivenKur(G, L, egim);
      // Üst ucu duvara değer: ayaktaki genişleme yukarıda yok
      const uz = d - 3.6 + 1.6 + L * Math.sin(egim * RAD) + 0.35;
      const m = M.m.trimByPlane([0, 0, 1], 0);
      koy({ p: [{ g: "ahsap", m, y: M.y }], r: 12, kay: [0, 0] }, uz);
      return;
    }
    const ayna = tur === "fener" && (no === 1 || no === 3) ? -1 : 1;
    const E = onbellek(tur + ayna, () => ({ kitap: kitapKur, iksir: iksirKur, fener: fenerKur, fici: ficiKur, mantar: mantarKur, kedi: kediKur })[tur](G, ayna));
    const yari = { kitap: 17, iksir: 16, fener: 17, fici: 13, mantar: 15, kedi: 14 }[tur], ic = { kitap: 14.5, iksir: 12.5, fener: 7, fici: 13.6, mantar: 14, kedi: 13.5 }[tur];
    koy(E, dis(yari) + ic);
  });

  // Zemin: kulenin ayak izi
  const iz = [0.8, 1.2, 1.6, YUVA - 0.05].reduce((t, z) => t.add(K.m.slice(z)), K.m.slice(0.3)), dolu = iz.toPolygons().filter((p) => { let t = 0; p.forEach((q, i) => { const n = p[(i + 1) % p.length]; t += q[0] * n[1] - n[0] * q[1]; }); return t > 0; });
  const ayak = G.CS.ofPolygons(dolu, "NonZero").offset(A.pay, "Round");
  let kr = 0;
  for (const q of h.p) kr = Math.max(kr, Math.hypot(q[0], q[1]));
  ekle("arazi", "zemin", zeminKur(G, yerler, ayak, K.ky, doldur, kr + 3), duz);

  for (const p of parca) p.b = p.y(p.m);
  // İçine sığan kalem: iç boşluğun alanından (Ø8 mm, %72 doluluk)
  const icAlan = Math.abs(G.CS.ofPolygons([kaydir(h, K.icD)], "NonZero").area());
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const p of parca) { const b = p.m.boundingBox(); x0 = Math.min(x0, b.min[0]); x1 = Math.max(x1, b.max[0]); y0 = Math.min(y0, b.min[1]); y1 = Math.max(y1, b.max[1]); }
  return { parca, olcu: { en: x1 - x0, derin: y1 - y0, boy: H + kuleZ, icDerin: H - 2.4, icCap: 2 * Math.sqrt(icAlan / Math.PI), kalem: Math.floor((0.72 * icAlan) / (Math.PI * 16.8)) } };
}

/** Renk grubundaki parçaları tek tablaya dizer (kule ve zemin tek başına) */
export const tabla = (G, parca, grup) => tablaDiz(G, parca.filter((p) => p.grup === grup).map((p) => p.b));
