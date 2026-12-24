-- Mağaza ürünlerini tek çizgiye getirir.
--
-- 1) Eski, ayarlanamayan ürünler gizlenir (silinmez). Çoğunun yerine müşterinin
--    ölçü, desen ve renk seçtiği bir "Kendin Tasarla" ürünü var; eski adresler
--    next.config.ts'teki yönlendirmelerle oraya gider. Geri almak için yeni bir
--    göçte ya da yönetim panelinde isActive = true yapılır.
UPDATE "products"
SET "isActive" = false, "featured" = false, "updatedAt" = NOW()
WHERE "slug" IN (
  'sarkit-abajur-elmas',
  'sarkit-abajur-teras',
  'sarkit-abajur-burgu',
  'sarkit-abajur-lamel',
  'sarkit-abajur-sevron',
  'sarkit-abajur-yelpaze',
  'mantar-masa-lambasi',
  'kendinden-sulamali-saksi',
  'berberi-motifli-kabartma-saksi',
  'ayakli-saksi',
  'kulaklik-standli-masa-duzenleyici',
  'oyun-kolu-standi',
  'tablet-standi',
  'comlek-dokulu-vazo',
  'cizgili-fistolu-vazo',
  'findikkiran-asker-figuru',
  'isme-ozel-sus-seti',
  'ay-gece-lambasi',
  'fotografli-litofan-gece-lambasi',
  'isikli-masaustu-yilbasi-agaci',
  'isikli-minyatur-ev',
  'fiyonk-agac-tepeligi',
  'kul-tutuculu-tutsuluk',
  'minimal-kedi-biblo-seti',
  'hediye-kutulu-alci-boyama-seti',
  'delikli-duvar-paneli',
  'istiflenebilir-depolama-kutusu',
  'skadis-ikea-voronoi-duzenleyici',
  'kose-rafi',
  'rafa-raf',
  'dekoratif-kup-duvar-rafi',
  'kabartmali-dekoratif-kase',
  'dekoratif-depolama-tabagi'
);

-- 2) Kalan dokuz ürünün görselleri kendi üretim modellerinden yeniden çizildi
--    (scripts/render/alci_blender.py).
UPDATE "products" AS p
SET "thumbnailUrl" = '/tasarim-araclari/_gorsel/urun-' || v.slug || '.jpg',
    "gallery" = jsonb_build_array(
      '/tasarim-araclari/_gorsel/urun-' || v.slug || '.jpg',
      '/tasarim-araclari/_gorsel/urun-' || v.slug || '-2.jpg'
    ),
    "updatedAt" = NOW()
FROM (VALUES
  ('sandik-tutsuluk'),
  ('besik-palo-santo-tablasi'),
  ('mantar-tutsuluk'),
  ('peri-bacasi-geri-akis-tutsuluk'),
  ('amfi-cubuk-tutsuluk'),
  ('heykelsi-samdan'),
  ('sarilan-cift-heykeli'),
  ('boyanabilir-alci-figur-seti'),
  ('cam-tuplu-koklendirme-standi')
) AS v(slug)
WHERE p."slug" = v.slug;

-- 3) Bu ürünlerde hiçbir ölçü 24 cm'yi geçmesin (tabla sınırı).
UPDATE "parameters" AS r
SET "maxValue" = 240
FROM "products" AS p
WHERE r."productId" = p."id"
  AND p."slug" IN ('cam-tuplu-koklendirme-standi', 'sarilan-cift-heykeli', 'heykelsi-samdan')
  AND r."name" IN ('width', 'height')
  AND r."maxValue" > 240;

-- 4) Ürünler kendi raflarına: kategori yoksa satıra dokunulmaz.
UPDATE "products" AS p
SET "categoryId" = c."id", "updatedAt" = NOW()
FROM (VALUES
  ('tasarla-avize', 'aydinlatma-sarkit'),
  ('tasarla-moduler-sarkit-lamba', 'aydinlatma-sarkit'),
  ('tasarla-dalgali-vazo', 'vazo-saksi-vazolar'),
  ('tasarla-isimli-yilbasi-susu', 'dekorasyon-susler'),
  ('tasarla-kar-tanesi-susu', 'dekorasyon-susler')
) AS v(slug, kategori)
JOIN "categories" AS c ON c."slug" = v.kategori AND c."isActive" = true
WHERE p."slug" = v.slug;
