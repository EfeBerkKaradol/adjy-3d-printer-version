/* ==========================================================================
   YILDIZ HARİTASI — GÖK HESABI (saf, DOM'suz, ağsız)

   Seçilen yerel tarih + saat + saat dilimi → evrensel zaman (UTC) →
   Jülyen günü → Greenwich yıldız zamanı → yerel yıldız zamanı.
   Katalog konumları (J2000) o tarihe presesyonla taşınır, sonra
   ekvator koordinatı → ufuk koordinatı (yükseklik, azimut).

   Azimut kuzeyden doğuya ölçülür (K = 0°, D = 90°, G = 180°, B = 270°).
   Lamba yönü: +Y kuzey, +X doğu, +Z yukarı (sağ el, ENU).
   Doğruluk: yıldız başına ~0,1° (sapınç, nütasyon, kırılma ve öz hareket
   yok sayılır; lambada 1 mm'den az kayma).
   ========================================================================== */
import { YILDIZLAR, CIZGILER } from "./gok-veri.js";

const R = Math.PI / 180;
const mod = (a, b) => ((a % b) + b) % b;

// ---------------------------------------------------------------- ZAMAN
const bicimler = new Map();
/** tz diliminin ms anındaki UTC farkı (ms); Intl yoksa Türkiye +3 */
function dilimFarki(ms, tz) {
  try {
    let f = bicimler.get(tz);
    if (!f) {
      f = new Intl.DateTimeFormat("en-US", {
        timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit",
      });
      bicimler.set(tz, f);
    }
    const p = {};
    for (const x of f.formatToParts(new Date(ms))) p[x.type] = x.value;
    const yerel = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    return yerel - Math.floor(ms / 1000) * 1000;
  } catch {
    return tz === "UTC" ? 0 : 3 * 3600e3;
  }
}

/** "YYYY-MM-DD" + "HH:MM" yerel saat (tz) → UTC ms */
export function utcZaman(tarih, saat, tz) {
  const [y, a, g] = String(tarih).split("-").map(Number);
  const [s, d] = String(saat || "00:00").split(":").map(Number);
  const yerel = Date.UTC(y, (a || 1) - 1, g || 1, s || 0, d || 0, 0);
  const f1 = dilimFarki(yerel, tz);
  const f2 = dilimFarki(yerel - f1, tz);
  return { ms: yerel - f2, farkSaat: f2 / 3600e3 };
}

export const julyenGunu = (ms) => ms / 86400000 + 2440587.5;

/** Greenwich ortalama yıldız zamanı (°) */
export function gmst(jd) {
  const d = jd - 2451545.0;
  const T = d / 36525;
  return mod(280.46061837 + 360.98564736629 * d + 0.000387933 * T * T - (T * T * T) / 38710000, 360);
}

// ---------------------------------------------------------------- KOORDİNAT
/** J2000 → tarihin ekinoksu (IAU 1976 presesyonu); girdi/çıktı radyan */
function presesyon(T) {
  const s = R / 3600;
  const zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T ** 3) * s;
  const z = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T ** 3) * s;
  const th = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T ** 3) * s;
  const ct = Math.cos(th), st = Math.sin(th);
  return (ra, dec) => {
    const cd = Math.cos(dec), sd = Math.sin(dec);
    const a = ra + zeta;
    const A = cd * Math.sin(a);
    const B = ct * cd * Math.cos(a) - st * sd;
    const C = st * cd * Math.cos(a) + ct * sd;
    return [Math.atan2(A, B) + z, Math.asin(Math.max(-1, Math.min(1, C)))];
  };
}

/** Ekvator (ra, dec, rad) → ufuk { alt, az } derece; lst ve enlem radyan */
function ufuk(ra, dec, lst, fi) {
  const H = lst - ra;
  const sa = Math.sin(fi) * Math.sin(dec) + Math.cos(fi) * Math.cos(dec) * Math.cos(H);
  const alt = Math.asin(Math.max(-1, Math.min(1, sa)));
  const az = Math.atan2(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.cos(fi) - Math.cos(dec) * Math.sin(fi) * Math.cos(H));
  return { alt: alt / R, az: mod(az / R, 360) };
}

/** Ufuk (alt, az, °) → lamba yönü birim vektörü [x doğu, y kuzey, z yukarı] */
export function yon(alt, az) {
  const a = alt * R, z = az * R;
  return [Math.cos(a) * Math.sin(z), Math.cos(a) * Math.cos(z), Math.sin(a)];
}

/**
 * Gökyüzü: o = { tarih, saat, dilim, enlem, boylam, kadir }
 * → { yildizlar: [{ alt, az, mag }] (tümü, ufkun altı dahil),
 *     kenarlar: [[[alt, az], [alt, az]]] (takımyıldız çizgisinin yıldız çiftleri),
 *     utcMs, farkSaat, lstDerece, jd }
 */
export function gokyuzu(o) {
  const { ms, farkSaat } = utcZaman(o.tarih, o.saat, o.dilim || "Europe/Istanbul");
  const jd = julyenGunu(ms);
  const lstD = mod(gmst(jd) + (+o.boylam || 0), 360);
  const lst = lstD * R;
  const fi = Math.max(-89.9, Math.min(89.9, +o.enlem || 0)) * R;
  const tasi = presesyon((jd - 2451545.0) / 36525);
  const kadir = +o.kadir || 4.5;

  const yildizlar = [];
  for (let i = 0; i < YILDIZLAR.length; i += 3) {
    const mag = YILDIZLAR[i + 2];
    if (mag > kadir) break; // parlaktan sönüğe sıralı
    const [ra, dec] = tasi(YILDIZLAR[i] * R, YILDIZLAR[i + 1] * R);
    const u = ufuk(ra, dec, lst, fi);
    yildizlar.push({ alt: u.alt, az: u.az, mag });
  }

  // Takımyıldız çizgileri: komşu yıldız çiftleri (kenarlar). Kenar, gökte
  // iki yıldızı birleştiren büyük daire yayıdır; geometri onu yay olarak süpürür.
  const kenarlar = [];
  if (o.cizgiler !== false) {
    for (const yollar of Object.values(CIZGILER)) {
      for (const yol of yollar) {
        let onceki = null;
        for (const [ra0, de0] of yol) {
          const [ra, dec] = tasi(ra0 * R, de0 * R);
          const p = ufukNokta(ra, dec);
          if (onceki) kenarlar.push([onceki, p]);
          onceki = p;
        }
      }
    }
  }
  function ufukNokta(ra, dec) {
    const u = ufuk(ra, dec, lst, fi);
    return [u.alt, u.az];
  }
  return { yildizlar, kenarlar, utcMs: ms, farkSaat, lstDerece: lstD, jd };
}
