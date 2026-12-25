import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

// Ürün kareleri ve videoları yenilenince dosya adı aynı kalıyor; tarayıcı
// eskisini günlerce göstermesin diye adrese içerikten hesaplanan sürüm
// eklenir (?v=…, bkz. src/lib/gorselSurumu.ts).
function gorselSurumu(): string {
  const kok = path.join(process.cwd(), "public", "tasarim-araclari", "_gorsel");
  const h = createHash("sha1");
  for (const alt of ["", "hazir"]) {
    for (const d of readdirSync(path.join(kok, alt)).sort()) {
      if (/\.(jpg|mp4|webp)$/.test(d)) h.update(d).update(readFileSync(path.join(kok, alt, d)));
    }
  }
  return h.digest("hex").slice(0, 8);
}

// Tasarım araçlarının kod dosyaları (HTML, JS, CSS, ağ verisi) adlarında
// sürüm taşımıyor. Araç, içerikten hesaplanan sürümlü bir klasörden açılır
// (/tasarim-araclari/s/<sürüm>/…, aşağıdaki rewrites): dosyalar bir yıl
// önbellekte kalır, tek dosya değişince adresin tamamı değişir. Önceden
// 80'e yakın dosya her açılışta sunucuya "değişti mi" diye soruluyordu.
function aracSurumu(): string {
  const kok = path.join(process.cwd(), "public", "tasarim-araclari");
  const h = createHash("sha1");
  for (const d of (readdirSync(kok, { recursive: true }) as string[]).map((d) => d.split(path.sep).join("/")).sort()) {
    if (d.startsWith("_gorsel/") && !d.startsWith("_gorsel/hazir/")) continue;
    if (statSync(path.join(kok, d)).isFile()) h.update(d).update(readFileSync(path.join(kok, d)));
  }
  return h.digest("hex").slice(0, 10);
}

const nextConfig: NextConfig = {
  output: "standalone",
  env: {
    GORSEL_SURUMU: gorselSurumu(),
    // Geliştirmede boş: dosyalar kendi adresinden, her açılışta tazelenerek gelir
    ARAC_SURUMU: process.env.NODE_ENV === "production" ? aracSurumu() : "",
  },
  reactCompiler: true,
  // CSS sayfanın içinde gelir: ilk çizim ayrı bir dosyayı beklemez
  experimental: { inlineCss: true },
  // Alçı kalıp STL'leri public dışında; yönetici rotasıyla birlikte paketlensin
  outputFileTracingIncludes: { "/api/admin/kaliplar/[slug]/[dosya]": ["./ozel/kaliplar/**/*"] },

  images: {
    // Vercel görsel optimizasyonu kotası dolunca /_next/image 402 döndü ve
    // önbellekte olmayan bütün görseller kırıldı. Sunucuda küçültme yok:
    // yükleyici tasarım aracı karelerinin derleme öncesi üretilen WebP
    // kopyalarından ekrana uyanı seçer (scripts/gorsel-webp.mjs), diğer
    // görselleri olduğu gibi sunar.
    loader: "custom",
    loaderFile: "./src/lib/gorselYukleyici.ts",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },

  // Eski bağlantılar, yer imleri ve dış linkler kırılmasın diye
  // kalıcı yönlendirmeler.
  //
  // Ürün adresleri bir kez değişti: adlar ürün brifinginden
  // geliyordu ve teknik terim taşıyordu ("…-coil-…",
  // "…-tealight-lantern", "…-e14-e27"). Adlar sadeleşince
  // adresler de sadeleşti.
  async redirects() {
    return [
      // Birleşen koleksiyonlar ve kapanan kategori (bkz. src/lib/koleksiyonlar.ts)
      ...[
        ["koleksiyon", "koleksiyon-hediye", "koleksiyon=koleksiyon-kisiye-ozel"],
        ["koleksiyon", "koleksiyon-ani", "koleksiyon=koleksiyon-kisiye-ozel"],
        ["koleksiyon", "koleksiyon-heykelsi", "koleksiyon=koleksiyon-figur"],
        ["category", "hobi-boyama", "category=dekorasyon-biblo-heykel"],
        ["category", "hobi-alci-setleri", "category=dekorasyon-biblo-heykel"],
      ].map(([key, value, hedef]) => ({
        source: "/products",
        has: [{ type: "query" as const, key, value }],
        destination: `/products?${hedef}`,
        permanent: true,
      })),
      {
        source: "/customize/:productId",
        destination: "/configure/:productId",
        permanent: true,
      },
      { source: "/products/mantar-formlu-masa-gece-lambasi-kablolu-e14-e27", destination: "/tasarla/mantar-lamba", permanent: true },
      { source: "/products/kisiye-ozel-fotografli-litofan-lamba-kup-silindir", destination: "/tasarla/litofan-lamba", permanent: true },
      { source: "/products/ay-litofan-lamba-standli-dalgali-taban", destination: "/tasarla/litofan-lamba", permanent: true },
      { source: "/products/heykelsi-samdan-ince-mum-icin", destination: "/products/heykelsi-samdan", permanent: true },
      { source: "/products/kul-tutuculu-tutsuluk-2-si-1-arada", destination: "/products?category=dekorasyon-samdan-tutsuluk", permanent: true },
      { source: "/products/isikli-yilbasi-koy-evi-tealight-lantern", destination: "/tasarla/isikli-yilbasi-feneri", permanent: true },
      { source: "/products/cok-renkli-kisisellestirilebilir-yilbasi-susu-seti", destination: "/tasarla/isimli-yilbasi-susu", permanent: true },
      { source: "/products/boyanabilir-alci-figur-seti-coklu-boya-firca-dahil", destination: "/products/boyanabilir-alci-figur-seti", permanent: true },
      { source: "/products/tekli-hediye-kutulu-alci-boyama-kiti-figur-boya-firca", destination: "/products/boyanabilir-alci-figur-seti", permanent: true },
      { source: "/products/minimal-low-poly-kedi-biblo-seti", destination: "/products?category=dekorasyon-biblo-heykel", permanent: true },
      { source: "/products/soyut-sarilan-cift-heykeli", destination: "/products/sarilan-cift-heykeli", permanent: true },
      { source: "/products/kulaklik-standi-telefon-yuvasi-kalemlik-tepsi-birlesik-masa-istasyonu", destination: "/tasarla/masa-istasyonu", permanent: true },
      { source: "/products/oyun-kolu-ps5-xbox-standi-tekli-ciftli", destination: "/tasarla/masa-istasyonu", permanent: true },
      { source: "/products/gizli-hazneli-kendinden-sulamali-saksi", destination: "/tasarla/sulamali-saksi", permanent: true },
      { source: "/products/deney-tuplu-koklendirme-istasyonu", destination: "/products/cam-tuplu-koklendirme-standi", permanent: true },
      { source: "/products/ayakli-saksi-yukseltici-stand", destination: "/tasarla/sulamali-saksi", permanent: true },
      { source: "/products/isikli-vintage-seramik-yilbasi-agaci-masaustu", destination: "/tasarla/burgulu-yilbasi-agaci", permanent: true },
      { source: "/products/findikkiran-asker-figuru-cok-renkli-fdm-boyanabilir-alci-kit", destination: "/tasarla/findikkiran-asker", permanent: true },
      { source: "/products/heykelsi-fiyonk-sus-agac-tepeligi", destination: "/tasarla/kar-tanesi-susu", permanent: true },
      { source: "/products/sirk-cizgili-fun-haus-fistolu-agizli-vazo-saksi", destination: "/tasarla/dalgali-vazo", permanent: true },
      { source: "/products/afrohemian-berberi-motifli-kabartma-saksi", destination: "/tasarla/sulamali-saksi", permanent: true },
      { source: "/products/elde-sarilmis-coil-comlek-dokulu-vazo", destination: "/tasarla/dalgali-vazo", permanent: true },
      // Gizlenen eski ürünler (20261224180000_eski_urunleri_yenile): yerine geçen ürüne
      // Kalıcı değil: ürün panelden yeniden açılabilir
      { source: "/products/sarkit-abajur-elmas", destination: "/tasarla/desenli-sarkit-abajur", permanent: false },
      { source: "/products/sarkit-abajur-teras", destination: "/tasarla/desenli-sarkit-abajur", permanent: false },
      { source: "/products/sarkit-abajur-burgu", destination: "/tasarla/desenli-sarkit-abajur", permanent: false },
      { source: "/products/sarkit-abajur-lamel", destination: "/tasarla/desenli-sarkit-abajur", permanent: false },
      { source: "/products/sarkit-abajur-sevron", destination: "/tasarla/desenli-sarkit-abajur", permanent: false },
      { source: "/products/sarkit-abajur-yelpaze", destination: "/tasarla/desenli-sarkit-abajur", permanent: false },
      { source: "/products/mantar-masa-lambasi", destination: "/tasarla/mantar-lamba", permanent: false },
      { source: "/products/kendinden-sulamali-saksi", destination: "/tasarla/sulamali-saksi", permanent: false },
      { source: "/products/berberi-motifli-kabartma-saksi", destination: "/tasarla/sulamali-saksi", permanent: false },
      { source: "/products/ayakli-saksi", destination: "/tasarla/sulamali-saksi", permanent: false },
      { source: "/products/kulaklik-standli-masa-duzenleyici", destination: "/tasarla/masa-istasyonu", permanent: false },
      { source: "/products/oyun-kolu-standi", destination: "/tasarla/masa-istasyonu", permanent: false },
      { source: "/products/tablet-standi", destination: "/tasarla/masa-istasyonu", permanent: false },
      { source: "/products/comlek-dokulu-vazo", destination: "/tasarla/dalgali-vazo", permanent: false },
      { source: "/products/cizgili-fistolu-vazo", destination: "/tasarla/dalgali-vazo", permanent: false },
      { source: "/products/findikkiran-asker-figuru", destination: "/tasarla/findikkiran-asker", permanent: false },
      { source: "/products/isme-ozel-sus-seti", destination: "/tasarla/isimli-yilbasi-susu", permanent: false },
      { source: "/products/ay-gece-lambasi", destination: "/tasarla/litofan-lamba", permanent: false },
      { source: "/products/fotografli-litofan-gece-lambasi", destination: "/tasarla/litofan-lamba", permanent: false },
      { source: "/products/isikli-masaustu-yilbasi-agaci", destination: "/tasarla/burgulu-yilbasi-agaci", permanent: false },
      { source: "/products/isikli-minyatur-ev", destination: "/tasarla/isikli-yilbasi-feneri", permanent: false },
      { source: "/products/fiyonk-agac-tepeligi", destination: "/tasarla/kar-tanesi-susu", permanent: false },
      { source: "/products/kul-tutuculu-tutsuluk", destination: "/products?category=dekorasyon-samdan-tutsuluk", permanent: false },
      { source: "/products/minimal-kedi-biblo-seti", destination: "/products?category=dekorasyon-biblo-heykel", permanent: false },
      { source: "/products/hediye-kutulu-alci-boyama-seti", destination: "/products/boyanabilir-alci-figur-seti", permanent: false },
      { source: "/products/delikli-duvar-paneli", destination: "/tasarla/organizator", permanent: false },
      { source: "/products/istiflenebilir-depolama-kutusu", destination: "/tasarla/organizator", permanent: false },
      { source: "/products/skadis-ikea-voronoi-duzenleyici", destination: "/tasarla/organizator", permanent: false },
      { source: "/products/kose-rafi", destination: "/tasarla/moduler-dolap", permanent: false },
      { source: "/products/rafa-raf", destination: "/tasarla/moduler-dolap", permanent: false },
      { source: "/products/dekoratif-kup-duvar-rafi", destination: "/tasarla/moduler-dolap", permanent: false },
      { source: "/products/kabartmali-dekoratif-kase", destination: "/tasarla/kum-dalgasi-kase", permanent: false },
      { source: "/products/dekoratif-depolama-tabagi", destination: "/tasarla/kum-dalgasi-kase", permanent: false },
    ];
  },

  // Tasarım araçlarının atölye kipi.
  //
  // Araçlar public/ altında duran sayfalar; müşteri onları
  // /tasarim-araclari adresinden, yalnızca biçim kontrolleriyle
  // görüyor. Aynı dosyalar /admin/uretim-araci adresinden
  // istendiğinde STL, pafta ve maliyet dâhil her şey açılıyor.
  // /admin altındaki her istek middleware'den geçtiği için bu
  // adres yönetici oturumu olmadan hiç sunulmuyor — kip bir
  // sorgu parametresiyle değil, adresin kendisiyle belirleniyor.
  async rewrites() {
    return [
      {
        source: "/admin/uretim-araci/:path*",
        destination: "/tasarim-araclari/:path*",
      },
      // Sürümlü araç klasörü (bkz. aracSurumu)
      { source: "/tasarim-araclari/s/:surum/:path*", destination: "/tasarim-araclari/:path*" },
    ];
  },

  async headers() {
    return [
      // Mağaza listesi filtreye göre sunucuda kurulur ama herkese aynıdır
      // (oturum bilgisi istemcide okunur): yanıtı Vercel'in dağıtım ağı
      // bir dakika tutar, eskiyince eskisini sunup yenisini arkada alır.
      {
        source: "/products",
        headers: [{ key: "Vercel-CDN-Cache-Control", value: "s-maxage=60, stale-while-revalidate=86400" }],
      },
      // Guvenlik basiklari — tum route'lar
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(self), geolocation=()",
          },
        ],
      },
      // Tasarım araçları mağaza sayfasının içinde bir çerçevede
      // açılıyor. Genel kural (DENY) bunu da engellerdi; yalnızca
      // bu iki yol için, yalnızca aynı kökenden çerçevelemeye izin
      // verilir. Sonraki kural öncekini ezer.
      {
        source: "/tasarim-araclari/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // Araçların kendi dosyaları (HTML, JS, CSS) adlarında sürüm
          // taşımıyor. Eskiden 5 dk taze + 1 gün "eski kopyayı göster"
          // veriliyordu: güncellemeden sonra sayfa bir kez yarısı eski,
          // yarısı yeni kodla açılabiliyordu. Artık her açılışta küçük bir
          // "değişti mi" sorgusu (ETag → 304); değişmediyse yeniden inmez.
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
        ],
      },
      // Üçüncü taraf kütüphaneler klasör adında sürüm taşır
      // (_adjy/vendor/three-0.170.0, manifold-3.5.5): hiç değişmez,
      // bir yıl önbellekte kalır.
      ...(process.env.NODE_ENV === "production"
        ? [
            {
              source: "/tasarim-araclari/_adjy/vendor/:path*",
              headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
            },
            // Sürümlü araç klasörü: içerik değişince adres de değişir
            {
              source: "/tasarim-araclari/s/:surum/:path*",
              headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
            },
            // Ürün kareleri: sürümlü adres (?v=) hiç değişmez. Sürümsüz istenen
            // aynı dosya yukarıdaki kurala uyar, her açılışta sorulur.
            {
              source: "/tasarim-araclari/_gorsel/:path*",
              has: [{ type: "query" as const, key: "v" }],
              headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
            },
          ]
        : []),
      {
        source: "/admin/uretim-araci/:path*",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
      },
      // AR model dosyalari /api/ar GET handler uzerinden servis edilir
      // (headers response'a eklenir, static config gerekmez)
    ];
  },
};

export default nextConfig;
