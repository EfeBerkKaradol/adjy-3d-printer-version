-- İki yeni koleksiyon: alçı dökümler ve heykelsi parçalar.
-- Heykelsi araçlar (alev lamba, ay küreli lamba, duvar panosu…) etiketi satırları
-- ilk açılırken katalogdan alır; burada yalnız hazır ürünler bağlanır.
INSERT INTO "tags" ("id", "name", "slug")
VALUES
  ('tag-koleksiyon-alci', 'Alçı Koleksiyonu', 'koleksiyon-alci'),
  ('tag-koleksiyon-heykelsi', 'Heykelsi Koleksiyon', 'koleksiyon-heykelsi')
ON CONFLICT DO NOTHING;

INSERT INTO "product_tags" ("productId", "tagId")
SELECT p."id", t."id"
FROM (VALUES
  ('sandik-tutsuluk', 'koleksiyon-alci'),
  ('besik-palo-santo-tablasi', 'koleksiyon-alci'),
  ('mantar-tutsuluk', 'koleksiyon-alci'),
  ('peri-bacasi-geri-akis-tutsuluk', 'koleksiyon-alci'),
  ('amfi-cubuk-tutsuluk', 'koleksiyon-alci'),
  ('heykelsi-samdan', 'koleksiyon-alci'),
  ('sarilan-cift-heykeli', 'koleksiyon-alci'),
  ('boyanabilir-alci-figur-seti', 'koleksiyon-alci'),
  ('heykelsi-samdan', 'koleksiyon-heykelsi'),
  ('sarilan-cift-heykeli', 'koleksiyon-heykelsi')
) AS v(urun, etiket)
JOIN "products" AS p ON p."slug" = v.urun
JOIN "tags" AS t ON t."slug" = v.etiket
ON CONFLICT DO NOTHING;

-- Piyasadaki çubuk tütsü 20–21 cm; görsel de bu boyla yeniden çizildi.
UPDATE "products"
SET "description" = REPLACE("description", '24 cm''lik çubuğun külü', '20–21 cm''lik çubuğun külü'), "updatedAt" = NOW()
WHERE "slug" = 'amfi-cubuk-tutsuluk' AND "description" LIKE '%24 cm''lik çubuğun külü%';
