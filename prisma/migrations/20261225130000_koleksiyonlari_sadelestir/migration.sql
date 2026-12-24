-- Koleksiyonlar sadeleşti: benzer olanlar birleşti, Figür & Heykel açıldı.
--   Hediye Fikirleri + Anı  → Kişiye Özel Hediye
--   Heykelsi                → Figür & Heykel
-- Eski etiketler silinmez; slug'ları "eski-" ile başlar, mağazada görünmez.
UPDATE "tags" SET "slug" = 'eski-' || "slug", "name" = "name" || ' (eski)'
WHERE "slug" IN ('koleksiyon-hediye', 'koleksiyon-ani', 'koleksiyon-heykelsi');

INSERT INTO "tags" ("id", "name", "slug")
VALUES ('tag-koleksiyon-figur', 'Figür & Heykel', 'koleksiyon-figur')
ON CONFLICT DO NOTHING;

-- Kısa adlar: şeritte "Koleksiyonu" sözü her düğmede yineleniyordu
UPDATE "tags" AS t SET "name" = v.ad
FROM (VALUES
  ('koleksiyon-yilbasi', 'Yılbaşı'),
  ('koleksiyon-kisiye-ozel', 'Kişiye Özel Hediye'),
  ('koleksiyon-alci', 'Alçı'),
  ('koleksiyon-kum-tepesi', 'Kum Tepesi'),
  ('koleksiyon-oyun-odasi', 'Oyun Odası')
) AS v(slug, ad)
WHERE t."slug" = v.slug AND t."name" <> v.ad
  AND NOT EXISTS (SELECT 1 FROM "tags" AS d WHERE d."name" = v.ad AND d."slug" <> v.slug);

INSERT INTO "product_tags" ("productId", "tagId")
SELECT p."id", t."id"
FROM (VALUES
  ('sarilan-cift-heykeli', 'koleksiyon-figur'),
  ('boyanabilir-alci-figur-seti', 'koleksiyon-figur'),
  ('tasarla-findikkiran-asker', 'koleksiyon-figur'),
  ('tasarla-eklemli-ejderha', 'koleksiyon-figur'),
  ('tasarla-col-kurdu-kalemlik', 'koleksiyon-figur'),
  ('sarilan-cift-heykeli', 'koleksiyon-kisiye-ozel'),
  ('tasarla-foto-yapboz', 'koleksiyon-kisiye-ozel'),
  ('tasarla-foto-duvar-panosu', 'koleksiyon-kisiye-ozel'),
  ('tasarla-foto-kutu', 'koleksiyon-kisiye-ozel'),
  ('tasarla-ses-dalgasi-plaketi', 'koleksiyon-kisiye-ozel'),
  ('tasarla-litofan-lamba', 'koleksiyon-kisiye-ozel'),
  ('tasarla-isimli-anahtarlik', 'koleksiyon-kisiye-ozel'),
  ('tasarla-yildiz-haritasi-lamba', 'koleksiyon-kisiye-ozel'),
  ('tasarla-masa-istasyonu', 'koleksiyon-oyun-odasi'),
  ('tasarla-hotwheels-yol', 'koleksiyon-oyun-odasi'),
  ('tasarla-araba-yolu', 'koleksiyon-oyun-odasi')
) AS v(urun, etiket)
JOIN "products" AS p ON p."slug" = v.urun
JOIN "tags" AS t ON t."slug" = v.etiket
ON CONFLICT DO NOTHING;

-- Tek ürünlük "Hobi & Boyama" kategorisi: set, benzerlerinin yanına
UPDATE "products" AS p
SET "categoryId" = c."id", "updatedAt" = NOW()
FROM "categories" AS c
WHERE p."slug" = 'boyanabilir-alci-figur-seti'
  AND c."slug" = 'dekorasyon-biblo-heykel' AND c."isActive" = true;
