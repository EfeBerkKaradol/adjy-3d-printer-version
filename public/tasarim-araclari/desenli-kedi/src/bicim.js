/* ==========================================================================
   DESENLİ KEDİ — BİÇİM (özgün SDF yontusu; DOM'suz)

   Oturan kedi, nominal boyu 182 mm (kulak ucu). Ön yüz −Y, tabla z = 0.
   Gövde (karın, sağrı, göğüs) desenle açılan kabuktur; baş, bacaklar,
   patiler ve kuyruk dolu biçimlerdir.
   ========================================================================== */
import { clamp, ara, yumusak, smin, smax, elip, superElip, egri, ayna, koni, kure } from "../../_adjy/yontu.js";

export const BOY = 182;
export const KUYRUK = ["one", "yana", "yukari"];
export const KULAK = ["dik", "yana", "bukuk"];
export const GOZ = ["acik", "uykulu"];

/** Desenli gövde (kabuğun dış yüzü) */
export function govde() {
  const karin = superElip([0, 20, 31], [40, 43, 53], 2.3), bel = egri([[0, 18, 50, 38], [0, 7, 78, 32], [0, -5, 104, 24], [0, -11, 126, 19.5]]);
  const gogus = elip([0, -14, 86], [23, 20, 36], [-8, 0, 0]);
  const sagri = ayna(elip([27, 13, 28], [20, 33, 37], [0, -8, 8]));
  return (x, y, z) => {
    let d = smin(karin(x, y, z), bel(x, y, z), 14);
    d = smin(d, gogus(x, y, z), 12);
    return smin(d, sagri(x, y, z), 7);
  };
}

/** Gövdeyi başa bağlayan boyun; kesim burada, tasmanın altında kalır */
export const boyun = koni([0, -10, 116], [0, -15, 138], 19.5, 20);

/** Kulak: a tabandan uca; en ve derinlik uca doğru daralır, önü oyuk */
function kulakKur(tur) {
  const [kx, ky, kz, ux, uy, uz, L] = { dik: [14.5, -15, 159, 0.2, 0.04, 1, 27], yana: [17, -14, 156, 0.75, 0.1, 0.8, 26], bukuk: [15, -15, 158, 0.3, -0.12, 1, 17] }[tur];
  const l = Math.hypot(ux, uy, uz), a = [ux / l, uy / l, uz / l];
  // e: enine (x ağırlıklı), n: öne bakan
  let e = [a[2], 0, -a[0]]; const le = Math.hypot(...e); e = e.map((v) => v / le);
  const n = [a[1] * e[2] - a[2] * e[1], a[2] * e[0] - a[0] * e[2], a[0] * e[1] - a[1] * e[0]].map((v) => -v);
  const f = (x, y, z) => {
    x -= kx; y -= ky; z -= kz;
    const t = x * a[0] + y * a[1] + z * a[2], u = x * e[0] + y * e[1] + z * e[2], v = x * n[0] + y * n[1] + z * n[2];
    const s = clamp(t / L, -0.5, 1), k = Math.max(0.03, 1 - s) ** 0.78, en = 14 * k, de = 6.4 * k + 0.6, on = v > 0 ? 1 : 1.15;
    const r = Math.sqrt((u / en) ** 2 + (v / (de * on)) ** 2);
    const d = (r - 1) * Math.min(en, de) * 0.9, oyuk = (Math.sqrt((u / (en * 0.7)) ** 2 + ((v - de) / (de * 1.05)) ** 2 + (Math.max(0, 0.12 - s) * 6) ** 2) - 1) * Math.min(en * 0.7, de);
    return smax(smax(d, t - L * 0.985, 1.5), -oyuk, 1.2);
  };
  return ayna(f);
}

export function bas(kulak = "dik", goz = "acik") {
  const kafa = elip([0, -18, 145], [27, 25.5, 22]), alin = elip([0, -24, 151], [19, 18, 14]);
  const yanak = ayna(elip([13, -31, 138], [13.5, 12, 11]));
  const bur = ayna(elip([5.2, -42, 134.6], [7, 6.4, 5.6])), cene = elip([0, -39, 129.6], [6.4, 6.4, 4.6]);
  const kopru = egri([[0, -38, 152, 6], [0, -43, 145, 4.8], [0, -46, 139.5, 3.6]]);
  const burun = superElip([0, -47.6, 138.6], [3.6, 2.4, 2.4], 2.4, [18, 0, 0]);
  const kul = kulakKur(kulak);
  // Göz: badem çukur ve ortasında dikey göz bebeği; uykuluda kapalı kapak çizgisi
  const c = [11.6, 0, 146.4], eg = 0.2;
  const gozF = (x, y, z) => {
    if (y > -24) return 9;
    const u = (Math.abs(x) - c[0]) * Math.cos(eg) + (z - c[2]) * Math.sin(eg), v = -(Math.abs(x) - c[0]) * Math.sin(eg) + (z - c[2]) * Math.cos(eg);
    if (goz === "uykulu") return Math.max(Math.abs(v + 2.4 - 0.05 * u * u) - 0.95, Math.abs(u) - 7);
    const R = 8.6, h = 4.9; // iki yayın kesişimi: badem
    return Math.max(Math.hypot(u, v + R - h) - R, Math.hypot(u, v - R + h) - R);
  };
  const bebek = (x, z) => { const u = Math.abs(x) - c[0], v = z - c[2]; return Math.hypot(u * 2.3, v * 0.95) - 3.7; };
  const agiz = (x, z) => { const X = Math.abs(x); return X < 9 && z < 137 ? Math.min(Math.max(Math.abs(z - (130.9 + 0.075 * (X - 4.6) ** 2)) - 0.7, X - 9), Math.max(X - 0.7, Math.abs(z - 134) - 3)) : 9; };
  return (x, y, z) => {
    let d = smin(kafa(x, y, z), alin(x, y, z), 8);
    d = smin(d, yanak(x, y, z), 9);
    d = smin(d, kopru(x, y, z), 7);
    d = smin(d, bur(x, y, z), 3.2);
    d = smin(d, cene(x, y, z), 3);
    d = smin(d, kul(x, y, z), 4.5);
    if (d > -3 && d < 3) {
      const g = gozF(x, y, z);
      const der = goz === "uykulu" ? 1.3 : 1.7;
      let o = der * (1 - yumusak(-0.7, 0.5, g));
      if (goz !== "uykulu") o *= yumusak(-0.2, 0.9, bebek(x, z));
      if (y < -34) o = Math.max(o, 1.1 * (1 - yumusak(-0.3, 0.5, agiz(x, z))));
      d += o;
    }
    return smin(d, burun(x, y, z), 0.8);
  };
}

export function bacaklar() {
  const on = ayna(egri([[11, -20, 84, 10], [12.5, -27, 60, 11], [12.6, -31, 34, 9.2], [12.4, -33, 10, 9.4]])), pati = ayna(superElip([12.6, -39, 5.5], [9.6, 13.5, 8.6], 2.3));
  const arka = ayna(superElip([31, -17, 5], [9.8, 21, 8.8], 2.3, [0, 0, 6]));
  // Parmak araları
  const parmak = (x, y, z) => { const X = Math.abs(x); let o = 0; for (const [cx, y0] of [[12.6, -45], [29.6, -30]]) for (const s of [-3.1, 3.1]) { const e = Math.abs(X - cx - s); if (e < 1.6 && y < y0 + 4) o = Math.max(o, 1.3 * (1 - e / 1.6) * yumusak(y0 + 4, y0, y)); } return z < 13 ? o : 0; };
  return (x, y, z) => {
    let d = smin(on(x, y, z), pati(x, y, z), 5);
    d = Math.min(d, arka(x, y, z));
    return d < 3 && d > -3 ? d + parmak(x, y, z) : d;
  };
}
export function kuyrukKur(tur) {
  if (tur === "yukari") return egri([[0, 52, 10, 9], [0, 72, 11, 8.8], [0, 86, 24, 8.4], [0, 89, 46, 8], [0, 82, 70, 7.6], [0, 78, 90, 7.4], [0, 84, 108, 7], [0, 96, 121, 6]], 8);
  if (tur === "yana") return egri([[0, 52, 10, 9], [22, 64, 9.5, 9], [48, 62, 9, 8.6], [70, 46, 9, 8.2], [80, 24, 12, 7.8], [80, 8, 25, 7.2], [76, 2, 40, 6]], 8);
  return egri([[6, 54, 10, 9], [32, 58, 9.5, 9], [53, 40, 9, 8.7], [59, 12, 8.6, 8.4], [51, -18, 8.2, 8], [34, -42, 7.8, 7.6], [10, -56, 7.4, 7], [-8, -57, 7, 6]], 8);
}
