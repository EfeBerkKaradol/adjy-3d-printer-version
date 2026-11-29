// ==========================================
// ADRES KABARTMA HARİTA — OSM VERİSİ (önbellekli)
//
// Harita aracı bina, yol ve su verisini OpenStreetMap'in Overpass
// sunucusundan alıyor. Kamu sunucusu tek sorguya 14–40 sn yanıt
// veriyordu ve her müşteri aynı yeri yeniden soruyordu.
//
// Bu yol aynı sorguyu sunucudan yapar:
//   - konum 4 ondalığa (~10 m), alan 10 m'ye yuvarlanır: aynı yer
//     aynı adres olur, yanıt Vercel CDN'inde 30 gün kalır; ikinci
//     açılış ve atölyenin siparişi yeniden kurması anında
//   - yanıttan aracın kullanmadığı alanlar (düğüm kimlikleri, sınır
//     kutuları) atılır: ~%40 daha küçük
//   - birincil sunucu 8 sn içinde dönmezse yedek sunucu da sorulur,
//     önce gelen kullanılır
//
// Veri © OpenStreetMap katkıcıları, ODbL. Kamu sunucularının kullanım
// kuralları gereği istekler uygulamayı tanıtan bir başlık taşır ve
// önbellekte olmayan sorgular IP başına sınırlanır.
// ==========================================

import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";

export const maxDuration = 60;

const SUNUCULAR = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];
const YEDEGE_GECIS_MS = 8_000;
const ZAMAN_ASIMI_MS = 55_000;
const TANITIM = "ADJY-harita-kabartma/1.0 (+https://adjy.com.tr)";

/** Haritanın köşelerine kadar veri: kare levhanın köşesi yarıçapın √2 katı (osm.js SORGU_KAT) */
const SORGU_KAT = 1.42;

/** public/tasarim-araclari/harita-kabartma/src/osm.js → overpassSorgusu ile aynı sorgu */
function sorgu(lat: number, lon: number, r: number): string {
  const a = `(around:${Math.round(r)},${lat.toFixed(6)},${lon.toFixed(6)})`;
  return `[out:json][timeout:50];
(
  way["building"]${a};
  relation["building"]["type"="multipolygon"]${a};
  way["highway"]${a};
  way["natural"="water"]${a};
  relation["natural"="water"]${a};
  way["waterway"~"^(riverbank|river|canal|stream)$"]${a};
  relation["waterway"="riverbank"]${a};
  way["natural"="coastline"]${a};
  way["leisure"~"^(park|garden|playground)$"]${a};
  relation["leisure"="park"]${a};
  way["landuse"~"^(grass|forest|recreation_ground|village_green|meadow)$"]${a};
  way["natural"="wood"]${a};
);
out geom;`;
}

interface Nokta { lat: number; lon: number }
interface Uye { type: string; role?: string; geometry?: Nokta[] }
interface Oge { type: string; tags?: Record<string, string>; geometry?: Nokta[]; members?: Uye[] }

/** Aracın kullandığı alanlar: type, tags, geometry, members (type, role, geometry) */
function sadelestir(json: { elements?: Oge[] }) {
  const noktalar = (g?: Nokta[]) => g?.map((p) => ({ lat: p.lat, lon: p.lon }));
  return {
    elements: (json.elements ?? []).map((e) =>
      e.type === "relation"
        ? {
            type: e.type,
            tags: e.tags,
            members: (e.members ?? [])
              .filter((m) => m.type === "way" && m.geometry)
              .map((m) => ({ type: m.type, role: m.role, geometry: noktalar(m.geometry) })),
          }
        : { type: e.type, tags: e.tags, geometry: noktalar(e.geometry) }
    ),
  };
}

async function sor(url: string, govde: string, sinyal: AbortSignal): Promise<{ elements?: Oge[] }> {
  const yanit = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      "User-Agent": TANITIM,
    },
    body: govde,
    signal: sinyal,
    cache: "no-store",
  });
  if (!yanit.ok) throw Object.assign(new Error(`overpass ${yanit.status}`), { durum: yanit.status });
  return yanit.json();
}

/** Birincil sunucu; geç kalırsa yedek de sorulur, önce başarılı olan döner */
async function getir(govde: string): Promise<{ elements?: Oge[] }> {
  const denetci = new AbortController();
  const zaman = setTimeout(() => denetci.abort(), ZAMAN_ASIMI_MS);
  try {
    return await new Promise((coz, red) => {
      let kalan = SUNUCULAR.length;
      let sonHata: unknown = null;
      let yedekBasladi = false;
      const bitti = (hata: unknown) => {
        sonHata = hata;
        kalan -= 1;
        if (!yedekBasladi) baslatYedek();
        if (kalan === 0) red(sonHata);
      };
      const baslat = (url: string) => sor(url, govde, denetci.signal).then(coz, bitti);
      const baslatYedek = () => {
        if (yedekBasladi) return;
        yedekBasladi = true;
        SUNUCULAR.slice(1).forEach(baslat);
      };
      baslat(SUNUCULAR[0]);
      setTimeout(baslatYedek, YEDEGE_GECIS_MS);
    });
  } finally {
    clearTimeout(zaman);
    denetci.abort();
  }
}

export async function GET(istek: NextRequest) {
  const p = istek.nextUrl.searchParams;
  const lat = Number(p.get("lat"));
  const lon = Number(p.get("lon"));
  const r = Number(p.get("r"));
  // Araç 300–600 m kapsamla sorar (küçük alanlarda da 300 m)
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180 || !(r >= 300 && r <= 600)) {
    return NextResponse.json({ hata: "Geçersiz konum ya da alan" }, { status: 400 });
  }
  const yLat = Math.round(lat * 1e4) / 1e4;
  const yLon = Math.round(lon * 1e4) / 1e4;
  const yR = Math.round(r / 10) * 10;
  // Yuvarlanmamış adres önbelleği bölmesin: kanonik adrese yönlendir
  if (p.get("lat") !== String(yLat) || p.get("lon") !== String(yLon) || p.get("r") !== String(yR)) {
    const hedef = new URL(istek.nextUrl);
    hedef.search = `?lat=${yLat}&lon=${yLon}&r=${yR}`;
    return NextResponse.redirect(hedef, 308);
  }

  // Önbellekte olmayan sorgu kamu sunucusuna gider: IP başına sınırlı
  const ip = istek.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "yerel";
  const { success } = await rateLimit(`harita:${ip}`, { windowMs: 60_000, max: 12 });
  if (!success) {
    return NextResponse.json({ hata: "Çok sık istek" }, { status: 429, headers: { "Retry-After": "30" } });
  }

  try {
    const veri = sadelestir(await getir("data=" + encodeURIComponent(sorgu(yLat, yLon, yR * SORGU_KAT))));
    return NextResponse.json(veri, {
      headers: {
        // Tarayıcıda 1 gün, CDN'de 30 gün; süre dolunca eski kopya gösterilip arkada yenilenir
        "Cache-Control": "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800",
        "X-Harita-Atif": "OpenStreetMap contributors, ODbL",
      },
    });
  } catch (e) {
    const durum = (e as { durum?: number })?.durum;
    return NextResponse.json(
      { hata: durum === 429 ? "Harita sunucusu yoğun" : "Harita verisi alınamadı" },
      { status: durum === 429 ? 429 : 504, headers: { "Cache-Control": "no-store" } }
    );
  }
}
